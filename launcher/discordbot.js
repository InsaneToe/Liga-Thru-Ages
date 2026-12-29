'use strict';
/**
 * The world's Discord bot. It runs inside the app while the app is open: it signs in to Discord's gateway (an outgoing
 * connection, so no port forwarding, VPN or firewall rule is needed) with the bot token you paste in, registers slash
 * commands in your server, and passes each command to the game, which answers it (rankings, teams, matches, fake-money bets
 * and pick'em). It never reads messages: it only gets the commands people send it.
 *
 * The token stays on this PC (the app keeps it in its local storage, never in a save) and is only sent to Discord.
 */
const { EventEmitter } = require('node:events');

const API = 'https://discord.com/api/v10';
const GATEWAY = 'wss://gateway.discord.gg/?v=10&encoding=json';
const ANSWER_MS = 2500; // Discord wants an answer within 3 seconds
const DEFER_MS = 1200; // a command the game hasn't answered by then gets "thinking…", and the answer follows when it comes
const LATE_MS = 60000; // after a minute of no answer (the game is stuck or closed), say so
const PRIVATE = new Set(['pick', 'balance', 'mybets', 'claim', 'create', 'me', 'request', 'train', 'chat', 'unlink', 'offers']); // answers only the person who asked sees

/** The slash commands. Option types: 3 string, 4 integer. */
const COMMANDS = [
  { name: 'matches', description: 'Upcoming matches with prices and pick counts' },
  {
    name: 'bet',
    description: 'Bet fake credits on a match',
    options: [
      { type: 3, name: 'match', description: 'The match', required: true, autocomplete: true },
      { type: 3, name: 'team', description: 'The team you back', required: true, autocomplete: true },
      { type: 4, name: 'amount', description: 'Credits to stake', required: true, min_value: 1 },
    ],
  },
  {
    name: 'pick',
    description: "Free pick'em pick: who wins a match",
    options: [
      { type: 3, name: 'match', description: 'The match', required: true, autocomplete: true },
      { type: 3, name: 'team', description: 'The winner', required: true, autocomplete: true },
    ],
  },
  {
    name: 'pickem',
    description: "Major Pick'Em: your picks for the open stage, making them, and the table",
    options: [
      { type: 3, name: 'action', description: 'What to do (leave out to see your picks)', choices: [['View my picks', 'view'], ['3-0', '3-0'], ['0-3', '0-3'], ['Advance', 'advance'], ['Group winner', 'group'], ['Bracket winner', 'winner'], ['Remove', 'remove'], ['Auto-fill', 'auto'], ['Table', 'table']].map(([n, v]) => ({ name: n, value: v })) },
      { type: 3, name: 'team', description: 'The team', autocomplete: true },
    ],
  },
  { name: 'balance', description: 'Your credits, open bets and pick record' },
  { name: 'mybets', description: 'Your recent bets' },
  { name: 'leaderboard', description: "Richest bettors and the pick'em table" },
  { name: 'rankings', description: 'The world ranking with team tiers', options: [{ type: 4, name: 'top', description: 'How many teams (5-30)', min_value: 5, max_value: 30 }] },
  { name: 'team', description: 'A team: rank, tier, roster and ratings', options: [{ type: 3, name: 'name', description: 'The team', required: true, autocomplete: true }] },
  { name: 'results', description: 'Recent results' },
  { name: 'world', description: 'Where the world is: date, era and what is on' },
  { name: 'claim', description: 'Ask the host to make an existing player yours', options: [{ type: 3, name: 'player', description: 'The player', required: true, autocomplete: true }] },
  {
    name: 'create',
    description: 'Ask the host to create a new player for you',
    options: [
      { type: 3, name: 'nick', description: 'Nickname (2-16 letters, numbers, - _ .)', required: true, min_length: 2, max_length: 16 },
      { type: 3, name: 'country', description: 'Country', required: true, autocomplete: true },
      { type: 3, name: 'role', description: 'Role', required: true, choices: ['Rifler', 'AWPer', 'Entry', 'Support', 'IGL', 'Lurker'].map((r) => ({ name: r, value: r })) },
      { type: 4, name: 'age', description: 'Age (15-35)', required: true, min_value: 15, max_value: 35 },
    ],
  },
  { name: 'me', description: 'Your player: team, form, skill, next match and your activity bonus' },
  { name: 'offers', description: 'Offers and decisions waiting for your player: accept or decline them' },
  {
    name: 'request',
    description: 'Make a decision for your player (the host approves it in the game)',
    options: [
      {
        type: 3,
        name: 'what',
        description: 'What you want',
        required: true,
        choices: [
          ['Hand in a transfer request', 'list'],
          ['Leave my team (become a free agent)', 'leave'],
          ['Move to a team', 'join'],
          ['Bench me', 'bench'],
          ['Put me in the starting lineup', 'play'],
          ['Change my role', 'role'],
          ['Retire', 'retire'],
          ['Something else', 'other'],
        ].map(([name, value]) => ({ name, value })),
      },
      { type: 3, name: 'team', description: 'For "Move to a team": which team', autocomplete: true },
      { type: 3, name: 'details', description: 'Anything to add (for a role change: the new role)', max_length: 300 },
    ],
  },
  {
    name: 'train',
    description: "Set your player's training focus for the week",
    options: [{ type: 3, name: 'focus', description: 'Focus', required: true, choices: ['Aim', 'Utility', 'Teamplay', 'Mental', 'Rest'].map((r) => ({ name: r, value: r.toLowerCase() })) }],
  },
  { name: 'chat', description: 'Send a message to the host', options: [{ type: 3, name: 'message', description: 'Your message', required: true, max_length: 1000 }] },
  { name: 'unlink', description: 'Stop playing as your player' },
];

/** What matters about a command list, to tell whether Discord's copy is the same as ours. */
function cmdSig(list) {
  const opt = (o) => ({
    type: o.type,
    name: o.name,
    description: o.description,
    required: !!o.required,
    autocomplete: !!o.autocomplete,
    choices: (o.choices || []).map((c) => [c.name, c.value]),
    min_value: o.min_value ?? null,
    max_value: o.max_value ?? null,
    min_length: o.min_length ?? null,
    max_length: o.max_length ?? null,
  });
  return JSON.stringify(
    (Array.isArray(list) ? list : [])
      .map((c) => ({ name: c.name, description: c.description, options: (c.options || []).map(opt) }))
      .sort((a, b) => (a.name < b.name ? -1 : 1))
  );
}

class DiscordBot extends EventEmitter {
  constructor() {
    super();
    this.token = null;
    this.guild = null;
    this.ws = null;
    this.hb = null;
    this.seq = null;
    this.appId = null;
    this.user = null;
    this.state = 'off';
    this.why = '';
    this.retry = 0;
    this.timer = null;
    this.wait = new Map();
    this.WS = globalThis.WebSocket;
    this.dms = new Map(); // user id -> DM channel id
    this.seen = new Map(); // user id -> last counted message time
  }
  status(state, why) {
    this.state = state;
    this.why = why || '';
    this.emit('status', this.info());
  }
  info() {
    return { state: this.state, why: this.why, appId: this.appId, user: this.user, guild: this.guild };
  }
  /** A call to Discord's API. When Discord says "slow down" (429), it waits as long as Discord asks (up to 30 seconds, twice)
   *  and tries again, instead of failing. */
  async rest(method, path, body, tries = 0) {
    const r = await fetch(API + path, {
      method,
      headers: { Authorization: 'Bot ' + this.token, 'Content-Type': 'application/json', 'User-Agent': 'DiscordBot (https://github.com/InsaneToe/Liga-Thru-Ages, 1)' },
      body: body == null ? undefined : JSON.stringify(body),
    });
    if (r.status === 204) return null;
    const t = await r.text();
    let j = null;
    try {
      j = t ? JSON.parse(t) : null;
    } catch (e) {}
    if (r.status === 429) {
      const wait = Math.ceil(((j && +j.retry_after) || +r.headers.get('retry-after') || 1) * 1000) + 250;
      if (tries < 2 && wait <= 30000) {
        await new Promise((res) => setTimeout(res, wait));
        return this.rest(method, path, body, tries + 1);
      }
      const e = new Error(`Discord is rate limiting this bot for about ${Math.ceil(wait / 1000)} seconds`);
      e.status = 429;
      e.wait = wait;
      throw e;
    }
    if (!r.ok) {
      const e = new Error((j && j.message) || 'HTTP ' + r.status);
      e.status = r.status;
      e.body = j;
      throw e;
    }
    return j;
  }
  /** Starts the bot (or restarts it with new settings). */
  async start({ token, guild }) {
    this.stop(true);
    this.token = String(token || '').trim().replace(/^Bot\s+/i, '');
    this.guild = /^\d{15,22}$/.test(String(guild || '').trim()) ? String(guild).trim() : null;
    if (!/^[\w-]{20,}\.[\w-]{4,}\.[\w-]{20,}$/.test(this.token)) return this.status('error', "That doesn't look like a bot token (three parts with dots, from the Bot page of your Discord application).");
    if (!this.WS) return this.status('error', 'This version of the app has no WebSocket support.');
    this.status('connecting');
    try {
      const me = await this.rest('GET', '/users/@me');
      this.user = me && me.username;
      this.userId = me && me.id;
      const app = await this.rest('GET', '/oauth2/applications/@me');
      this.appId = app && app.id;
    } catch (e) {
      return this.status('error', e.status === 401 ? 'Discord refused the token. Reset it on the Bot page and paste the new one.' : 'Could not reach Discord: ' + e.message);
    }
    // the commands are only sent when they differ from what Discord already has: Discord limits how often a bot may
    // (re)register them, so sending them on every start (each launch, each settings change) ran into that limit
    const where = this.guild ? `/applications/${this.appId}/guilds/${this.guild}/commands` : `/applications/${this.appId}/commands`;
    let warn = '';
    try {
      const have = await this.rest('GET', where);
      if (cmdSig(have) !== cmdSig(COMMANDS)) await this.rest('PUT', where, COMMANDS);
    } catch (e) {
      const code = e.body && e.body.code;
      if (code === 50001 || code === 10004) return this.status('error', "Could not set up the commands: the bot isn't in that server, or it was added without the commands permission. Press Invite the bot to your server and add it again (that link has everything it needs), check the server ID, then press Stop and Start.");
      if (e.status === 403) return this.status('error', `Could not set up the commands: Discord says "${e.message}". Press Invite the bot to your server and add it again with the link (it asks for every permission the bot needs), then press Stop and Start.`);
      if (e.status === 401) return this.status('error', 'Discord refused the token. Reset it on the Bot page and paste the new one.');
      // rate limited or a hiccup: the commands from last time are still there, so go online anyway and try again later
      warn = e.status === 429 ? `${e.message}, so the command list wasn't updated this time. The bot is online with the commands it already had; it tries again in a few minutes.` : `Couldn't check the command list (${e.message}). The bot is online with the commands it already had.`;
      clearTimeout(this.cmdTimer);
      this.cmdTimer = setTimeout(() => this.syncCommands(where), Math.max(e.wait || 0, 5 * 60000));
    }
    this.warn = warn;
    this.connect();
  }
  /** Tries the command list again later (after a rate limit). */
  async syncCommands(where) {
    if (!this.token) return;
    try {
      const have = await this.rest('GET', where);
      if (cmdSig(have) !== cmdSig(COMMANDS)) await this.rest('PUT', where, COMMANDS);
      this.warn = '';
      if (this.state === 'on') this.status('on');
    } catch (e) {
      clearTimeout(this.cmdTimer);
      this.cmdTimer = setTimeout(() => this.syncCommands(where), Math.max(e.wait || 0, 10 * 60000));
    }
  }
  connect() {
    if (!this.token) return;
    let ws;
    try {
      ws = new this.WS(GATEWAY);
    } catch (e) {
      return this.again('Could not open the connection: ' + e.message);
    }
    this.ws = ws;
    ws.onmessage = (ev) => {
      let m;
      try {
        m = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString('utf8'));
      } catch (e) {
        return;
      }
      if (m.s != null) this.seq = m.s;
      if (m.op === 10) {
        clearInterval(this.hb);
        const iv = m.d.heartbeat_interval;
        setTimeout(() => this.beat(), Math.floor(iv * Math.random()));
        this.hb = setInterval(() => this.beat(), iv);
        this.send({ op: 2, d: { token: this.token, intents: this.guild ? 512 : 0, properties: { os: process.platform, browser: 'liga-thru-ages', device: 'liga-thru-ages' } } });
      } else if (m.op === 1) this.beat();
      else if (m.op === 7) ws.close(4000, 'reconnect');
      else if (m.op === 9) setTimeout(() => ws.close(4000, 'invalid session'), 2000);
      else if (m.op === 0 && m.t === 'READY') {
        this.retry = 0;
        this.status('on', this.warn || '');
      } else if (m.op === 0 && m.t === 'INTERACTION_CREATE') this.interaction(m.d);
      else if (m.op === 0 && m.t === 'MESSAGE_CREATE') this.message(m.d);
    };
    ws.onclose = (ev) => {
      clearInterval(this.hb);
      if (this.ws !== ws) return;
      this.ws = null;
      const code = ev && ev.code;
      if (code === 4004) return this.status('error', 'Discord refused the token. Reset it on the Bot page and paste the new one.');
      if (code === 4013 || code === 4014) return this.status('error', 'Discord refused the connection settings (' + code + ').');
      this.again('Connection lost');
    };
    ws.onerror = () => {};
  }
  again(why) {
    if (!this.token) return;
    this.status('connecting', why + ', retrying…');
    const ms = Math.min(60000, 2000 * 2 ** Math.min(this.retry++, 5));
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.connect(), ms);
  }
  beat() {
    this.send({ op: 1, d: this.seq });
  }
  send(o) {
    try {
      if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o));
    } catch (e) {}
  }
  stop(quiet) {
    clearInterval(this.hb);
    clearTimeout(this.cmdTimer);
    clearTimeout(this.timer);
    const ws = this.ws;
    this.ws = null;
    if (ws)
      try {
        ws.close(1000);
      } catch (e) {}
    this.token = null;
    for (const [, w] of this.wait) clearTimeout(w.timer);
    this.wait.clear();
    if (!quiet) this.status('off');
  }
  /** A slash command (type 2) or an autocomplete request (type 4): handed to the game, answered with what it says. */
  interaction(d) {
    // 2: a command, 4: autocomplete, 3: a button pressed (an offer accepted or declined)
    if (!d || (d.type !== 2 && d.type !== 4 && d.type !== 3)) return;
    const u = (d.member && d.member.user) || d.user || {};
    const opts = {};
    let focused = null;
    for (const o of (d.data && d.data.options) || []) {
      opts[o.name] = o.value;
      if (o.focused) focused = o.name;
    }
    const a = { iid: d.id, kind: d.type === 4 ? 'auto' : d.type === 3 ? 'btn' : 'cmd', name: d.data && (d.type === 3 ? d.data.custom_id : d.data.name), opts, focused, user: { id: String(u.id || ''), name: String(u.global_name || u.username || 'someone').slice(0, 32) } };
    const w = { d, a, timer: null, deferred: false };
    if (a.kind === 'auto')
      w.timer = setTimeout(() => {
        if (!this.wait.has(d.id)) return;
        this.wait.delete(d.id);
        this.answer(d, { choices: [] });
      }, ANSWER_MS);
    else
      w.timer = setTimeout(() => {
        if (!this.wait.has(d.id)) return;
        // the game is busy (simulating a day, say): tell Discord we're on it, then send the answer when it comes
        w.deferred = true;
        this.rest('POST', `/interactions/${d.id}/${d.token}/callback`, d.type === 3 ? { type: 6 } : { type: 5, data: { flags: PRIVATE.has(a.name) ? 64 : undefined } }).catch((e) => this.emit('log', 'defer failed: ' + e.message));
        w.timer = setTimeout(() => {
          if (!this.wait.has(d.id)) return;
          this.wait.delete(d.id);
          this.followUp(d, { content: "The game didn't answer (is it still open on the world?). Try again in a moment." });
        }, LATE_MS);
      }, DEFER_MS);
    this.wait.set(d.id, w);
    this.emit('cmd', a);
  }
  /** Someone wrote in the server. Only who wrote is used (the bot can't read what was written): it counts towards a linked
   *  player's activity, at most once every 30 seconds per person so spamming doesn't count. */
  message(d) {
    if (!d || !d.author || d.author.bot || (this.guild && d.guild_id !== this.guild) || !d.guild_id) return;
    const id = String(d.author.id),
      now = Date.now();
    if (now - (this.seen.get(id) || 0) < 30000) return;
    this.seen.set(id, now);
    if (this.seen.size > 5000) this.seen.clear();
    this.emit('msg', { uid: id, name: String((d.member && d.member.nick) || d.author.global_name || d.author.username || '').slice(0, 32) });
  }
  /** A private message to one person (their notifications and the host's replies). Falls back to nothing if they don't take DMs. */
  async dm(uid, msg) {
    if (!this.token || !/^\d{15,22}$/.test(String(uid || ''))) return { ok: false };
    try {
      let ch = this.dms.get(uid);
      if (!ch) {
        const c = await this.rest('POST', '/users/@me/channels', { recipient_id: uid });
        ch = c && c.id;
        if (ch) this.dms.set(uid, ch);
      }
      if (!ch) return { ok: false };
      await this.rest('POST', `/channels/${ch}/messages`, { content: msg.content ? String(msg.content).slice(0, 2000) : undefined, embeds: msg.embeds, components: msg.components, allowed_mentions: { parse: [] } });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }
  /** The game's answer to an interaction. */
  reply(iid, res) {
    const w = this.wait.get(iid);
    if (!w) return;
    clearTimeout(w.timer);
    this.wait.delete(iid);
    if (w.deferred) this.followUp(w.d, res || {});
    else this.answer(w.d, res || {});
  }
  /** Fills in a "thinking…" answer. */
  followUp(d, res) {
    if (!this.appId) return;
    this.rest('PATCH', `/webhooks/${this.appId}/${d.token}/messages/@original`, {
      content: res.content ? String(res.content).slice(0, 2000) : '',
      embeds: res.embeds ? res.embeds.slice(0, 10) : [],
      components: res.components || [],
      allowed_mentions: { parse: [] },
    }).catch((e) => this.emit('log', 'answer failed: ' + e.message));
  }
  answer(d, res) {
    const body =
      d.type === 4
        ? { type: 8, data: { choices: (res.choices || []).slice(0, 25).map((c) => ({ name: String(c.name).slice(0, 100), value: String(c.value).slice(0, 100) })) } }
        : d.type === 3 && !res.ephemeral
          ? // a button: the offer's message is updated in place (the buttons go once it's answered)
            { type: 7, data: { content: res.content ? String(res.content).slice(0, 2000) : undefined, embeds: res.embeds ? res.embeds.slice(0, 10) : undefined, components: res.components || [], allowed_mentions: { parse: [] } } }
          : {
              type: 4,
              data: {
                content: res.content ? String(res.content).slice(0, 2000) : undefined,
                embeds: res.embeds ? res.embeds.slice(0, 10) : undefined,
                components: res.components || undefined,
                flags: res.ephemeral ? 64 : undefined,
                allowed_mentions: { parse: [] },
              },
            };
    this.rest('POST', `/interactions/${d.id}/${d.token}/callback`, body).catch((e) => this.emit('log', 'answer failed: ' + e.message));
  }
  /** Posts to a channel (results, big wins). Mentions are switched off. A refusal comes back with exactly what's missing. */
  async post(channel, msg) {
    if (!this.token || !/^\d{15,22}$/.test(String(channel || ''))) return { ok: false, error: 'No channel ID set' };
    try {
      await this.rest('POST', `/channels/${channel}/messages`, { content: msg.content ? String(msg.content).slice(0, 2000) : undefined, embeds: msg.embeds, allowed_mentions: { parse: [] } });
      return { ok: true };
    } catch (e) {
      const code = e.body && e.body.code;
      if (code === 50013 || code === 50001 || e.status === 403) {
        const c = await this.check(channel).catch(() => null);
        return { ok: false, error: c && !c.ok ? c.why : e.message, missing: c && c.missing };
      }
      if (code === 10003) return { ok: false, error: "There's no channel with that ID (or it's in another server). Right-click the channel → Copy Channel ID." };
      return { ok: false, error: e.message };
    }
  }
  /** What the bot may do in a channel, worked out the way Discord does it: the server's roles, then the channel's own
   *  permission settings (@everyone, the bot's roles, the bot itself). Returns the missing permissions by name. */
  async check(channel) {
    if (!this.token) return { ok: false, why: 'The bot is not running.' };
    if (!/^\d{15,22}$/.test(String(channel || ''))) return { ok: false, why: 'No channel ID set.' };
    const P = { VIEW: 1n << 10n, SEND: 1n << 11n, EMBED: 1n << 14n, HISTORY: 1n << 16n, ADMIN: 1n << 3n, THREAD_SEND: 1n << 38n };
    const NAME = { VIEW: 'View Channel', SEND: 'Send Messages', EMBED: 'Embed Links', HISTORY: 'Read Message History', THREAD_SEND: 'Send Messages in Threads' };
    let ch;
    try {
      ch = await this.rest('GET', `/channels/${channel}`);
    } catch (e) {
      const code = e.body && e.body.code;
      if (code === 10003) return { ok: false, why: "There's no channel with that ID. Right-click the channel → Copy Channel ID.", missing: [] };
      if (code === 50001 || e.status === 403) return { ok: false, missing: [NAME.VIEW], why: "The bot can't see that channel. In the channel's settings → Permissions, add the bot (or its role) and allow View Channel, Send Messages and Embed Links." };
      return { ok: false, why: e.message, missing: [] };
    }
    if (!ch.guild_id) return { ok: true, missing: [] };
    if (this.guild && ch.guild_id !== this.guild) return { ok: false, missing: [], why: "That channel is in a different server from the server ID above." };
    const thread = [10, 11, 12].includes(ch.type);
    const src = thread && ch.parent_id ? await this.rest('GET', `/channels/${ch.parent_id}`).catch(() => ch) : ch;
    const [g, mem] = await Promise.all([this.rest('GET', `/guilds/${ch.guild_id}`), this.rest('GET', `/guilds/${ch.guild_id}/members/${this.userId}`)]);
    if (g.owner_id === this.userId) return { ok: true, missing: [] };
    const roles = new Map((g.roles || []).map((r) => [r.id, BigInt(r.permissions || '0')]));
    let perm = roles.get(g.id) || 0n;
    for (const r of mem.roles || []) perm |= roles.get(r) || 0n;
    if (!(perm & P.ADMIN)) {
      const ow = src.permission_overwrites || [], get = (id) => ow.find((o) => o.id === id);
      const ev = get(g.id);
      if (ev) perm = (perm & ~BigInt(ev.deny)) | BigInt(ev.allow);
      let al = 0n, de = 0n;
      for (const r of mem.roles || []) { const o = get(r); if (o) { al |= BigInt(o.allow); de |= BigInt(o.deny); } }
      perm = (perm & ~de) | al;
      const mo = get(this.userId);
      if (mo) perm = (perm & ~BigInt(mo.deny)) | BigInt(mo.allow);
    } else perm = ~0n;
    const need = ['VIEW', thread ? 'THREAD_SEND' : 'SEND', 'EMBED'];
    const missing = need.filter((k) => !(perm & P[k])).map((k) => NAME[k]);
    if (!missing.length) return { ok: true, missing };
    return { ok: false, missing, why: `The bot is missing ${missing.join(', ')} in #${ch.name || 'that channel'}. Open the channel's settings → Permissions, add the bot's role (or the bot) and allow ${missing.join(', ')}. Or invite it again with the button: that link asks for everything it needs.` };
  }
}

module.exports = { DiscordBot, COMMANDS };
