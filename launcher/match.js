/**
 * Prepares a game install for one map, launches it with the right bots,
 * listens to the live server log and returns the full log when the map is over.
 *
 * Flow and launch arguments follow LIGA Esports Manager's game server
 * (src/backend/lib/game.ts) so LIGA's plugin package works unchanged.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
/** The last "dotnet --list-sdks" answer (the CS2 skins plugin is built with the .NET SDK). */
let SDK_CHECK = null;
const { dotnetExe } = require('./dotnet');
/** After the .NET SDK was installed from the app: ask again. */
function resetSdkCheck() {
  SDK_CHECK = null;
}
const { EventEmitter } = require('node:events');
const Sqrl = require('squirrelly');
const { GAMES, LOG_PORT, RCON_PASSWORD, GAMEOVER_DELAY } = require('./games');
const Rcon = require('./rcon');
const Steam = require('./steam');
const Plugins = require('./plugins');
const { Backup, installTree, writeProtected, retryFs, busyMessage, copyOver, forceRm, sameStamp, yieldNow, walk } = require('./files');
const { createVPK } = require('./vpk');
const { LogReceiver } = require('./logs');
const { installLogos, motdLogos } = require('./logos');
const BotPlugins = require('./botplugins');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cvar = (s) => String(s == null ? '' : s).replace(/["\r\n;]/g, '').slice(0, 63);

/** Copies a downloaded bot pack into the game folder: originals it overwrites are backed up, files it adds are listed for removal. */
/** Puts a bot pack over the game folder for the match. Fast: originals it replaces are renamed aside (not copied), files
 *  already identical (same size and stamp, from the last time) are left alone, copies are stamped with their source's time,
 *  and it pauses every few files so the window stays responsive. Returns { files, copied }. */
async function overlayTree(from, to, backup, removeAfter, skip = () => false) {
  const out = [];
  const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const r = rel ? rel + '/' + e.name : e.name;
      if (skip(r)) continue;
      if (e.isDirectory()) walk(path.join(dir, e.name), r);
      else out.push(r);
    }
  };
  walk(from, '');
  let n = 0,
    copied = 0;
  for (const r of out) {
    if (++n % 40 === 0) await yieldNow();
    const src = path.join(from, r),
      dst = path.join(to, r);
    if (!fs.existsSync(dst)) {
      // a file we add: remembered on disk, so it goes again after the match even if the game or the app crashes
      backup.protectNew(dst, false);
      removeAfter.push(dst);
    } else {
      if (sameStamp(src, dst)) continue;
      backup.protect(dst, false, true);
    }
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    try {
      retryFs(() => copyOver(src, dst));
      try {
        const st = fs.statSync(src);
        fs.utimesSync(dst, st.atime, st.mtime);
      } catch (_) {}
      copied++;
    } catch (e) {
      backup.persist();
      throw new Error(busyMessage(dst, e));
    }
  }
  backup.persist();
  return { files: out.length, copied };
}
function sameFile(a, b) {
  try {
    const sa = fs.statSync(a),
      sb = fs.statSync(b);
    if (sa.size !== sb.size) return false;
    if (sa.size > 64 * 1024 * 1024) return true;
    return fs.readFileSync(a).equals(fs.readFileSync(b));
  } catch (_) {
    return false;
  }
}
/** Removes bot-pack files an older version of the app left in the game folder after a crash (identical to the pack's). */
function purgePackLeftovers(packDir, gameDir, onlyUnder, log) {
  if (!packDir || !fs.existsSync(packDir)) return 0;
  let n = 0,
    stuck = 0;
  const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const r = rel ? rel + '/' + e.name : e.name;
      if (e.isDirectory()) walk(path.join(dir, e.name), r);
      else if (onlyUnder.some((u) => r.startsWith(u))) {
        const g = path.join(gameDir, r);
        for (const f of [g + '.cslm.bak', g])
          if (fs.existsSync(f) && sameFile(path.join(dir, e.name), f))
            try {
              retryFs(() => forceRm(f), 3, 300);
              n++;
            } catch (err) {
              stuck++;
            }
      }
    }
  };
  walk(packDir, '');
  // harmless where they are (nothing loads them without the pack's .vdf files); tried again next time, one line only
  if (stuck) log(stuck + ' leftover bot-pack file' + (stuck > 1 ? 's' : '') + ' could not be deleted yet. They do no harm and will be tried again next time.');
  return n;
}
function localIP() {
  const all = [];
  for (const list of Object.values(os.networkInterfaces()))
    for (const n of list || []) if (n.family === 'IPv4' || n.family === 4) all.push(n.address);
  const [ip] = [...new Set(all)].sort().filter((x) => x !== '127.0.0.1');
  return ip || '127.0.0.1';
}

function render(file, data, encoding = 'utf8') {
  if (!fs.existsSync(file)) return false;
  const tpl = fs.readFileSync(file, encoding);
  if (!tpl.includes('{{')) return false;
  fs.writeFileSync(file, Sqrl.render(tpl, data, { autoEscape: false }), encoding);
  return true;
}

/** Who has won a map at A:B ('A', 'B', 'draw' or null): first to half+1, then overtime blocks. Same rule as the app's mapDecided. */
function mapDecided(A, B, mr, ot) {
  const half = mr / 2;
  let need = half + 1,
    lim = mr;
  while (A + B > lim && ot > 0) {
    need += ot / 2;
    lim += ot;
  }
  if (A >= need && A > B) return 'A';
  if (B >= need && B > A) return 'B';
  if (!ot && A + B >= mr && A === B) return 'draw';
  return null;
}

/** Games whose LIGA plugin plays halftime and overtime as a restart: it swaps the teams, restarts the round (which zeroes the
 * game's own scoreboard), waits for .ready and restarts three more times. The plugin keeps the real score itself. */
const PLUGIN_HALVES = new Set(['cs16', 'czero', 'css']);
const READY_RE = /"[^"]*<-?\d+><[^>]*><[^>]*>" say(?:_team)? "\s*[.!/]?ready\s*"/i;
const RESTART_RE = /World triggered "(Match_Start|Game_Commencing|Restart_Round[^"]*)"/;

/**
 * Keeps the real score of a map from the live log. Used for a map taken over from a broadcast (adds every in-game round to the
 * broadcast's score and says when the combined score decides the map) and, in 1.6, CZ and Source, for every match, because the
 * game's own score starts again from 0 after the halftime restart. Team A's side each round comes from where its players are in
 * the log (so halftime and overtime swaps don't matter), with the starting side as a fallback when no A player has shown up yet.
 * In 1.6, CZ and Source it follows the plugin: rounds count from the .ready restarts on; a restart while live is halftime or
 * overtime, and the rounds the bots play until the next .ready are warmup.
 */
class ContTracker {
  constructor(cont, bots, game) {
    const norm = (n) => String(n).replace(/^BOT\s+/i, '').trim().toLowerCase();
    this.c = cont;
    this.norm = norm;
    this.aNames = new Set((bots || []).filter((b) => b.team === cont.aTeam).map((b) => norm(b.name)));
    this.bNames = new Set((bots || []).filter((b) => b.team !== cont.aTeam).map((b) => norm(b.name)));
    this.side = {};
    // humans (a real Steam ID in the log, not BOT): which side they're on, and which team they play for
    this.hside = {};
    this.hTeam = cont.hA && !cont.hB ? 'A' : cont.hB && !cont.hA ? 'B' : null;
    this.restored = false;
    this.ga = 0;
    this.gb = 0;
    this.n = 0;
    this.decided = null;
    this.ph = PLUGIN_HALVES.has(game);
    this.live = false;
    this.pend = false;
    this.held = false;
    // each player's numbers in the rounds that count (kills land in the round's buffer and count when the round does)
    this.ps = {};
    this.rk = {};
  }
  /** Clears the counted numbers (a fresh start of the in-game part). */
  zero() {
    this.ga = this.gb = this.n = 0;
    this.ps = {};
    this.rk = {};
  }
  /** One player's line in the round buffer, by the name the log uses. */
  pb(name) {
    const k = this.norm(name);
    return this.rk[k] || (this.rk[k] = { name: String(name).replace(/^BOT\s+/i, '').trim(), k: 0, d: 0, a: 0, hs: 0 });
  }
  /** The players' numbers so far, plus the score: what the app shows live. */
  snapshot() {
    return { A: this.c.a + this.ga, B: this.c.b + this.gb, ga: this.ga, gb: this.gb, n: this.n, won: this.decided, ps: Object.values(this.ps).map((x) => ({ ...x })) };
  }
  /** Feeds one log line; returns {A, B, won} after a round that counts, {halftime, A, B} when the plugin's halftime or
   * overtime restart comes, {resumed, A, B} when the next half goes live, else null. */
  line(line) {
    if (this.decided) return null;
    // LIGA's plugins hold back the round-end and kill lines (in 1.6 and CZ, every line) while the match isn't live, so the
    // .ready chat line and the plugin's own restarts often never reach the app. Every round end that does arrive is a live
    // round. If the first .ready and a restart after it do come through, anything counted before them was warmup.
    if (this.ph && READY_RE.test(line)) {
      if (!this.readySeen) this.zeroNext = true;
      this.readySeen = true;
      return null;
    }
    if (RESTART_RE.test(line)) {
      this.tot = 0;
      this.rk = {};
      if (!this.ph || this.zeroNext) this.zero();
      this.zeroNext = false;
      return null;
    }
    const sw = line.match(/"(.*?)<-?\d+><[^>]*>(?:<[^>]*>)?" switched (?:from )?team (?:from )?<([^>]*)> to <([^>]*)>/);
    const jn = !sw && line.match(/"(.*?)<-?\d+><[^>]*><[^>]*>" joined team "([^"]+)"/);
    const sd = (x) => (/^CT$/i.test(x) ? 'CT' : /^(TERRORIST|T)$/i.test(x) ? 'TERRORIST' : x);
    if (sw) {
      this.side[this.norm(sw[1])] = sd(sw[3]);
      const id = line.match(/"(?:.*?)<-?\d+><([^>]*)>/);
      if (id && !/^BOT$/i.test(id[1])) this.hside[id[1]] = sd(sw[3]);
    } else if (jn) {
      this.side[this.norm(jn[1])] = sd(jn[2]);
      const id = line.match(/"(?:.*?)<-?\d+><([^>]*)>/);
      if (id && !/^BOT$/i.test(id[1])) this.hside[id[1]] = sd(jn[2]);
    } else
      for (const k of line.matchAll(/"([^"<]*)<-?\d+><([^>]*)><([^>]*)>"/g))
        if (/^(CT|TERRORIST|T)$/.test(k[3])) {
          this.side[this.norm(k[1])] = sd(k[3]);
          if (!/^BOT$/i.test(k[2]) && k[2] !== '') this.hside[k[2]] = sd(k[3]);
        }
    const kl = line.match(/"(.+?)<-?\d+><[^>]*><[^>]*>"(?: \[[^\]]*\])? killed "(.+?)<-?\d+><[^>]*><[^>]*>"(?: \[[^\]]*\])? with "[^"]*"(.*)$/);
    if (kl) {
      const K = this.pb(kl[1]);
      if (this.norm(kl[1]) !== this.norm(kl[2])) {
        K.k++;
        if (/headshot/.test(kl[3])) K.hs++;
      }
      this.pb(kl[2]).d++;
      return null;
    }
    const as = line.match(/"(.+?)<-?\d+><[^>]*><[^>]*>" assisted killing "(.+?)<-?\d+>/);
    if (as) {
      this.pb(as[1]).a++;
      return null;
    }
    const r = line.match(/Team "(CT|TERRORIST)" triggered "[^"]+" \(CT "(\d+)"\) \(T "(\d+)"\)/);
    if (!r) return null;
    let resumed = false;
    if (this.ph) {
      this.zeroNext = false;
      resumed = this.held;
      this.live = true;
      this.held = false;
    }
    // a round restore (exec cslm_resume) makes the game's own round total jump: only rounds after it count, and from then on
    // the game's own score is the real one
    const sCT = +r[2],
      sT = +r[3],
      tot = sCT + sT;
    if (!this.ph && ((this.tot != null && tot > this.tot + 1) || (this.tot == null && tot > 1))) {
      const keep = this.rk;
      this.zero();
      this.rk = keep;
      this.restored = true;
      this.post = [];
      this.swapSeen = false;
    }
    this.tot = tot;
    // where team A is: its bots, the other team's bots, and the humans (who count double: they're never renamed)
    let ct = 0,
      t = 0;
    for (const n of this.aNames) {
      if (this.side[n] === 'CT') ct++;
      else if (this.side[n] === 'TERRORIST') t++;
    }
    for (const n of this.bNames) {
      if (this.side[n] === 'CT') t++;
      else if (this.side[n] === 'TERRORIST') ct++;
    }
    if (this.hTeam)
      for (const k in this.hside) {
        const onCT = this.hside[k] === 'CT',
          onT = this.hside[k] === 'TERRORIST';
        if (!onCT && !onT) continue;
        if ((this.hTeam === 'A') === onCT) ct += 2;
        else t += 2;
      }
    let aSide = ct !== t ? (ct > t ? 'CT' : 'TERRORIST') : this.c.aTeam === 'ct' ? 'CT' : 'TERRORIST';
    const pa = this.c.a + this.ga,
      pb = this.c.b + this.gb;
    // after a restore the scoreboard holds the whole map's score: the side whose score is exactly one round on from team A's
    // is team A's, whatever the names say
    let swapped = false;
    if (this.restored) {
      const fit = (A, B) => A >= pa && B >= pb && A - pa + (B - pb) === 1;
      const ctA = fit(sCT, sT),
        tA = fit(sT, sCT),
        named = ct !== t;
      // where the players are says which side team A is on; the scoreboard only decides when the names can't. If the
      // scoreboard fits the other way round, the game put the restored score on the wrong teams.
      if (named) {
        if ((aSide === 'CT' && tA && !ctA) || (aSide === 'TERRORIST' && ctA && !tA)) swapped = !this.swapSeen;
      } else if (ctA && !tA) aSide = 'CT';
      else if (tA && !ctA) aSide = 'TERRORIST';
    }
    if (swapped) this.swapSeen = true;
    this.n++;
    if (r[1] === aSide) this.ga++;
    else this.gb++;
    (this.post = this.post || []).push(r[1] === aSide ? 'A' : 'B');
    for (const k in this.rk) {
      const x = this.rk[k],
        y = this.ps[k] || (this.ps[k] = { name: x.name, k: 0, d: 0, a: 0, hs: 0 });
      y.k += x.k;
      y.d += x.d;
      y.a += x.a;
      y.hs += x.hs;
    }
    this.rk = {};
    const A = this.c.a + this.ga,
      B = this.c.b + this.gb;
    this.decided = mapDecided(A, B, this.c.mr, this.c.ot);
    // the plugin's own halftime (and overtime halves) come after a set number of in-game rounds: the sides swap and it waits
    // for .ready again
    if (this.ph && !this.decided) {
      const mr = this.pmr || this.c.mr,
        ot = this.pot != null ? this.pot : this.c.ot,
        n = this.n;
      if (n === mr / 2 || (ot && n > mr && (n - mr) % (ot / 2) === 0)) {
        this.held = true;
        return { A, B, won: null, halftime: true };
      }
    }
    return { A, B, won: this.decided, resumed, swapped };
  }
}

/* ---------- round restore (CS:GO and CS2) ----------
 * The game writes a round backup (Valve KeyValues) at the start of every round and can load one with mp_backup_restore_load_file.
 * We never write that file from scratch: we take the game's own first backup of the map as the template (so the layout always
 * matches the installed game version) and change only the round number, the half scores, the loss streak and each player's
 * money and scoreboard. */
function kvParse(text) {
  const toks = [];
  const re = /"((?:[^"\\]|\\.)*)"|([{}])|\/\/[^\n]*|([^\s{}"]+)/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[1] != null) toks.push({ s: m[1] });
    else if (m[2]) toks.push({ b: m[2] });
    else if (m[3] != null) toks.push({ s: m[3] });
  }
  let i = 0;
  const block = () => {
    const out = [];
    while (i < toks.length) {
      const t = toks[i++];
      if (t.b === '}') return out;
      if (t.s == null) continue;
      const v = toks[i++];
      if (!v) break;
      if (v.b === '{') out.push([t.s, block()]);
      else out.push([t.s, v.s]);
    }
    return out;
  };
  return block();
}
function kvStr(kv, depth = 0) {
  const ind = '\t'.repeat(depth);
  return kv
    .map(([k, v]) => (Array.isArray(v) ? `${ind}"${k}"\n${ind}{\n${kvStr(v, depth + 1)}${ind}}\n` : `${ind}"${k}"\t\t"${v}"\n`))
    .join('');
}
const kvGet = (kv, key) => {
  const e = kv.find(([k]) => k.toLowerCase() === key.toLowerCase());
  return e ? e[1] : undefined;
};
function kvSet(kv, key, val) {
  const e = kv.find(([k]) => k.toLowerCase() === key.toLowerCase());
  if (e) e[1] = val;
  else kv.push([key, val]);
}
/** Builds the resume file from the game's own backup. r: {round, first:{A,B}, second:{A,B}, lossT, lossBonus, players:{name:{team,cash,k,d,a}}}. */
function buildRestore(template, r) {
  const root = kvParse(template);
  const sf = root.length === 1 && Array.isArray(root[0][1]) ? root[0][1] : root;
  const norm = (n) => String(n).replace(/^BOT\s+/i, '').trim().toLowerCase();
  const P = {};
  for (const n in r.players) P[norm(n)] = r.players[n];
  // which logical team (team1 / team2) is ours: by the players listed under it
  const teamOfBlock = (blk) => {
    const c = { A: 0, B: 0 };
    if (Array.isArray(blk))
      for (const [, pl] of blk) {
        const nm = Array.isArray(pl) ? kvGet(pl, 'name') : null;
        const p = nm && P[norm(nm)];
        if (p) c[p.team]++;
      }
    return c.A || c.B ? (c.A >= c.B ? 'A' : 'B') : null;
  };
  const t1 = teamOfBlock(kvGet(sf, 'PlayersOnTeam1')),
    t2 = teamOfBlock(kvGet(sf, 'PlayersOnTeam2'));
  let team1 = t1 || (t2 ? (t2 === 'A' ? 'B' : 'A') : null);
  if (!team1) throw new Error('could not tell the teams apart in the game\'s backup');
  // the game showed the restored score on the wrong teams last time: put it the other way round
  if (r.swap) team1 = team1 === 'A' ? 'B' : 'A';
  const team2 = team1 === 'A' ? 'B' : 'A';
  kvSet(sf, 'round', String(r.round));
  const half = (key, sc) => {
    let b = kvGet(sf, key);
    if (!Array.isArray(b)) {
      b = [];
      kvSet(sf, key, b);
    }
    kvSet(b, 'team1', String(sc[team1]));
    kvSet(b, 'team2', String(sc[team2]));
  };
  half('FirstHalfScore', r.first);
  half('SecondHalfScore', r.second);
  const hist = kvGet(sf, 'History');
  if (Array.isArray(hist))
    for (const e of hist) {
      if (/ConsecutiveTerroristLoses/i.test(e[0])) e[1] = String(r.lossT);
      else if (/LoserBonus/i.test(e[0])) e[1] = String(r.lossBonus);
    }
  // The game matches each saved player to a live one by Steam account ID. Bots (and, on an offline listen server, the
  // host) all share account ID 0, so every "0" entry lands on the same player: that player collects everyone's kills and
  // deaths and is moved to whichever team the last entry says (a 4v6). So entries with a shared ID are left out: the
  // score, round and sides still restore, and the app keeps every player's real stats itself.
  const seen = {};
  for (const key of ['PlayersOnTeam1', 'PlayersOnTeam2']) {
    const blk = kvGet(sf, key);
    if (Array.isArray(blk)) for (const [id] of blk) seen[id] = (seen[id] || 0) + 1;
  }
  const shared = (id) => !/^\d+$/.test(id) || +id === 0 || seen[id] > 1;
  let dropped = 0;
  for (const key of ['PlayersOnTeam1', 'PlayersOnTeam2']) {
    const blk = kvGet(sf, key);
    if (!Array.isArray(blk)) continue;
    for (let i = blk.length - 1; i >= 0; i--) {
      const [id, pl] = blk[i];
      if (!Array.isArray(pl)) continue;
      if (shared(id)) {
        blk.splice(i, 1);
        dropped++;
        continue;
      }
      const p = P[norm(kvGet(pl, 'name') || '')];
      if (!p) continue;
      for (const [k, v] of [['cash', p.cash], ['kills', p.k], ['deaths', p.d], ['assists', p.a]]) if (kvGet(pl, k) != null) kvSet(pl, k, String(v));
    }
  }
  return { text: kvStr(root), team1, dropped };
}

class Match extends EventEmitter {
  /**
   * @param {object} payload   built by the renderer (see app/index.html → launchPayload)
   * @param {object} opts      { userData, pluginsOverride }
   */
  constructor(payload, opts) {
    super();
    this.p = payload;
    this.opts = opts;
    this.g = GAMES[payload.game];
    if (!this.g) throw new Error('Unknown game: ' + payload.game);
    this.lines = [];
    this.proc = null;
    this.receiver = null;
    this.aborted = false;
    this.backup = new Backup(path.join(opts.userData, 'restore-manifest.json'));
  }

  status(msg) {
    this.emit('status', msg);
  }

  /** CS2 bot buy lists, after the profiles are written.
   * - The CT M4. CS2 ties buying to the loadout, where the M4A4 and M4A1-S share a slot, and CT bots stopped buying either
   *   (a bot whose first affordable gun fails to buy ends up with nothing). Two ways out, chosen in the app (p.ctM4):
   *   'm4a4' (default): the M4A1-S is banned on the server (the app adds it to mp_items_prohibited), which leaves the M4A4 in
   *   the slot; lists have the M4A4, then the FAMAS and AUG, and never the M4A1-S.
   *   'aug': no M4 at all; the AUG, then the FAMAS (whichever your rules allow). T-side lists start with the AK.
   * - A gun banned in your match rules never stays on any list, LIGA's own templates included. */
  fixBuyLists(f) {
    const p = this.p;
    try {
      const ban = new Set((p.banned || []).map((x) => String(x).toLowerCase()));
      if (p.ctNoAug) ban.add('aug');
      const mode = p.ctM4 === 'aug' || ban.has('m4a1') ? 'aug' : 'm4a4',
        ct = mode === 'm4a4' ? 'm4a1' : ['aug', 'famas'].find((w) => !ban.has(w)) || null,
        after = (mode === 'm4a4' ? ['famas', 'aug'] : ct === 'aug' ? ['famas'] : []).filter((w) => !ban.has(w));
      this.ctMode = mode;
      const out = [];
      let seen = new Set(),
        swapped = 0,
        dropped = 0;
      for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
        const m = line.match(/^(\s*)WeaponPreference\s*=\s*(\S+)/i);
        if (!m) {
          if (/^\S/.test(line) || /^\s*End\s*$/i.test(line)) seen = new Set();
          out.push(line);
          continue;
        }
        let w = m[2].toLowerCase();
        if (w === 'm4a1' || w === 'm4a1_silencer') {
          w = ct;
          swapped++;
        }
        if (!w || ban.has(w)) {
          if (w) dropped++;
          continue;
        }
        if (seen.has(w)) continue;
        seen.add(w);
        out.push(m[1] + 'WeaponPreference = ' + w);
        if (w === ct) for (const a of after) if (!seen.has(a)) {
          seen.add(a);
          out.push(m[1] + 'WeaponPreference = ' + a);
        }
      }
      fs.writeFileSync(f, out.join('\r\n'));
      if (swapped && mode === 'm4a4') this.status('CT bots buy the M4A4 (the M4A1-S is off in this match, so CS2 lets them)' + (after.length ? ', then the ' + after.map((w) => w.toUpperCase()).join(' or ') + ' when money is short.' : '.'));
      else if (swapped)
        this.status("CT bots buy the " + (ct === 'aug' ? (ban.has('famas') ? 'AUG' : 'AUG (the FAMAS when money is short)') : ct === 'famas' ? 'FAMAS' : 'next allowed gun on their list') + ' instead of the M4 this match.');
      if (dropped) this.status('Took ' + dropped + ' banned gun' + (dropped > 1 ? 's' : '') + " off the bots' buy lists.");
    } catch (e) {
      this.status('Could not adjust the bot buy lists (' + e.message + ').');
    }
  }

  /** CS:GO skins from the app (launcher/sourcemod/liga_skins.sp, built with SourceMod 1.10's compiler so it loads on 1.10 and later).
   *  Local matches only: the server is set to LAN-only (sv_lan 1), and the plugin does nothing without that. SourceMod's
   *  "FollowCSGOServerGuidelines" is turned off for the match so knives can be swapped; the plugin, its loadout file and
   *  SourceMod's core.cfg all go back to how they were afterwards. */
  /** CS:GO: each player's M4A4/M4A1-S and P2000/USP-S choice (SourceMod plugin + its list), taken out again after the match. */
  installLoadout(D) {
    const p = this.p,
      sm = path.join(D, 'addons', 'sourcemod');
    try {
      if (!fs.existsSync(path.join(sm, 'plugins')) || !fs.existsSync(path.join(sm, 'configs'))) {
        this.status('M4 and pistol choices skipped: SourceMod is not in this LIGA plugin package.');
        return;
      }
      const ra = (this.removeAfter = this.removeAfter || []),
        put = (f, data) => {
          if (!fs.existsSync(f) && !ra.includes(f)) ra.push(f);
          writeProtected(f, data, this.backup);
        };
      put(path.join(sm, 'plugins', 'liga_loadout.smx'), fs.readFileSync(path.join(__dirname, 'sourcemod', 'liga_loadout.smx')));
      const q = (x) => '"' + String(x).replace(/["\\\r\n]/g, '') + '"',
        out = ['"LigaLoadout"', '{', '\t"players"', '\t{'],
        one = (name, c) => {
          const L = [];
          if (c.m4 === 's' || c.m4 === '4') L.push('\t\t\t"m4" ' + q(c.m4));
          if (c.ctp === 'usp' || c.ctp === 'p2k') L.push('\t\t\t"ctp" ' + q(c.ctp));
          if (L.length) out.push('\t\t' + q(name), '\t\t{', ...L, '\t\t}');
        };
      for (const [name, c] of Object.entries(p.loadout.players || {})) one(cvar(name), c || {});
      if (p.loadout.human) one('#human', p.loadout.human);
      out.push('\t}', '}', '');
      put(path.join(sm, 'configs', 'liga_loadout.txt'), out.join('\n'));
    } catch (e) {
      this.status('M4 and pistol choices skipped: ' + e.message);
    }
  }

  installSkins(D) {
    const p = this.p,
      sm = path.join(D, 'addons', 'sourcemod');
    try {
      if (!fs.existsSync(path.join(sm, 'plugins')) || !fs.existsSync(path.join(sm, 'configs'))) {
        this.status('Skins skipped: SourceMod is not in this LIGA plugin package.');
        return;
      }
      const ra = (this.removeAfter = this.removeAfter || []),
        put = (f, data) => {
          if (!fs.existsSync(f) && !ra.includes(f)) ra.push(f);
          writeProtected(f, data, this.backup);
        };
      put(path.join(sm, 'plugins', 'liga_skins.smx'), fs.readFileSync(path.join(__dirname, 'sourcemod', 'liga_skins.smx')));
      // the loadouts, as KeyValues: by bot name, and "#human" for you
      const q = (x) => '"' + String(x).replace(/["\\\r\n]/g, '') + '"',
        block = (lo) => {
          const L = ['\t\t{'];
          if (lo.w && Object.keys(lo.w).length) {
            L.push('\t\t\t"w"', '\t\t\t{');
            for (const [def, v] of Object.entries(lo.w)) L.push('\t\t\t\t' + q(def) + ' ' + q(v));
            L.push('\t\t\t}');
          }
          if (lo.knife) L.push('\t\t\t"knife" ' + q(lo.knife));
          if (lo.gloves) L.push('\t\t\t"gloves" ' + q(lo.gloves));
          L.push('\t\t}');
          return L;
        },
        out = ['"LigaSkins"', '{', '\t"players"', '\t{'];
      let n = 0;
      for (const [name, lo] of Object.entries(p.skins.players || {})) {
        out.push('\t\t' + q(cvar(name)), ...block(lo));
        n++;
      }
      if (p.skins.human) out.push('\t\t"#human"', ...block(p.skins.human));
      out.push('\t}', '}', '');
      put(path.join(sm, 'configs', 'liga_skins.txt'), out.join('\n'));
      // knives can only be swapped with SourceMod's server-guideline guard off
      const core = path.join(sm, 'configs', 'core.cfg');
      if (fs.existsSync(core)) {
        const cur = fs.readFileSync(core, 'utf8');
        const next = /"FollowCSGOServerGuidelines"\s*"[^"]*"/.test(cur) ? cur.replace(/"FollowCSGOServerGuidelines"\s*"[^"]*"/, '"FollowCSGOServerGuidelines"\t"no"') : cur.replace(/\}\s*$/, '\t"FollowCSGOServerGuidelines"\t"no"\n}\n');
        if (next !== cur) writeProtected(core, next, this.backup);
      }
      fs.appendFileSync(path.join(D, this.g.serverConfig), '\n// LIGA Thru Ages: skins are for local matches only\nsv_lan 1\n');
      this.status(`Skins on (local match only): ${n} bot loadout${n === 1 ? '' : 's'}${p.skins.human ? ' and yours' : ''}.`);
    } catch (e) {
      this.status('Could not set up skins (' + e.message + '). The match goes on without them.');
    }
  }

  /** CS2 skins from the app: a small CounterStrikeSharp plugin (launcher/cssharp/LigaSkins.cs). It's built once on this PC with the
   *  .NET SDK against the CounterStrikeSharp in the game folder (no downloads), and the build is kept until the plugin or
   *  CounterStrikeSharp changes. Local matches only: the server is set to LAN-only (sv_lan 1), and the plugin does nothing
   *  without that. CounterStrikeSharp's FollowCS2ServerGuidelines is switched off for the match; everything goes back after. */
  /** Builds one of our CounterStrikeSharp plugins (launcher/cssharp/<name>.cs) against the game's own CounterStrikeSharp,
   *  once: the build is kept until the plugin or CounterStrikeSharp changes. Returns { built } or { error, ... }. */
  /** The same plugin built ahead of time (launcher/cssharp/prebuilt: .NET 8 and .NET 10 builds, accepting any
   *  CounterStrikeSharp version), for PCs without the .NET SDK. Only when it was built from this exact source. */
  prebuiltCss(name, src, need, cache, built) {
    try {
      const dir = path.join(__dirname, 'cssharp', 'prebuilt'),
        man = JSON.parse(fs.readFileSync(path.join(dir, 'prebuilt.json'), 'utf8'))[name];
      if (!man || man.src !== crypto.createHash('sha1').update(src).digest('hex')) return null;
      // the newest build that runs on this CounterStrikeSharp's .NET (a .NET 8 plugin runs on 9 and 10 too)
      const net = (man.nets || []).filter((v) => v <= +need).sort((a, b) => b - a)[0],
        dll = net && path.join(dir, 'net' + net, name + '.dll');
      if (!dll || !fs.existsSync(dll)) return null;
      fs.mkdirSync(cache, { recursive: true });
      fs.copyFileSync(dll, built);
      return { built, prebuilt: true };
    } catch (e) {
      return null;
    }
  }


  async buildCss(api, apiDll, name, label) {
    const src = fs.readFileSync(path.join(__dirname, 'cssharp', name + '.cs'), 'utf8'),
      apiBuf = fs.readFileSync(apiDll),
      tfmM = /\.NETCoreApp,Version=v(\d+)\.(\d+)/.exec(apiBuf.toString('latin1')),
      tfm = 'net' + (tfmM ? tfmM[1] + '.' + tfmM[2] : '8.0'),
      hash = crypto.createHash('sha1').update(src).update(apiBuf).update(tfm).digest('hex').slice(0, 12),
      cache = path.join(this.opts.userData, 'cssharp'),
      built = path.join(cache, name + '-' + hash + '.dll');
    if (!fs.existsSync(built)) {
      // asked without blocking the app (spawnSync froze the window for up to 20 s), and only once a session when there's no SDK
      const sdks =
        SDK_CHECK && Date.now() - SDK_CHECK.at < 600000
          ? SDK_CHECK.r
          : await new Promise((res) => {
              let out = '';
              let c;
              try {
                c = spawn(dotnetExe(), ['--list-sdks'], { windowsHide: true });
              } catch (e) {
                return res({ error: e, stdout: '' });
              }
              const t = setTimeout(() => {
                try {
                  c.kill();
                } catch (_) {}
              }, 20000);
              c.stdout.on('data', (d) => (out += d));
              c.on('error', (e) => (clearTimeout(t), res({ error: e, stdout: '' })));
              c.on('close', () => (clearTimeout(t), res({ stdout: out })));
            });
      SDK_CHECK = { at: Date.now(), r: sdks };
      const need = +(tfmM ? tfmM[1] : 8),
        have = String(sdks.stdout || '').split(/\r?\n/).map((l) => parseInt(l, 10)).filter((n) => n >= need);
      if (sdks.error || !have.length) {
        return this.prebuiltCss(name, src, need, cache, built) || { error: 'sdk', need };
      }
      this.status('Building the ' + label + ' (first time only, up to a minute)…');
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cslm-' + name.toLowerCase() + '-'));
      const refs = fs.readdirSync(api).filter((f) => f.endsWith('.dll'))
        .map((f) => `    <Reference Include="${path.basename(f, '.dll')}"><HintPath>${path.join(api, f)}</HintPath><Private>false</Private></Reference>`).join('\n');
      fs.writeFileSync(path.join(tmp, name + '.csproj'), `<Project Sdk="Microsoft.NET.Sdk">
<PropertyGroup>
  <TargetFramework>${tfm}</TargetFramework>
  <ImplicitUsings>enable</ImplicitUsings>
  <Nullable>enable</Nullable>
  <AssemblyName>${name}</AssemblyName>
  <EnableDynamicLoading>true</EnableDynamicLoading>
  <GenerateDocumentationFile>false</GenerateDocumentationFile>
</PropertyGroup>
<ItemGroup>
${refs}
</ItemGroup>
</Project>
`);
      fs.writeFileSync(path.join(tmp, name + '.cs'), src);
      const r = await new Promise((res) => {
        const c = spawn(dotnetExe(), ['build', '-c', 'Release', '-o', path.join(tmp, 'out'), '--nologo'], { cwd: tmp, windowsHide: true });
        let out = '';
        c.stdout.on('data', (d) => (out += d));
        c.stderr.on('data', (d) => (out += d));
        const t = setTimeout(() => c.kill(), 180000);
        c.on('close', (code) => (clearTimeout(t), res({ code, out })));
        c.on('error', (e) => (clearTimeout(t), res({ code: -1, out: e.message })));
      });
      const dll = path.join(tmp, 'out', name + '.dll');
      if (r.code !== 0 || !fs.existsSync(dll)) {
        const errs = r.out.split(/\r?\n/).filter((l) => /error/i.test(l)).slice(0, 3).join(' · ').replace(/\s+/g, ' ');
        return this.prebuiltCss(name, src, need, cache, built) || { error: 'build', msg: (errs || r.out.slice(-240)).slice(0, 400) };
      }
      fs.mkdirSync(cache, { recursive: true });
      fs.copyFileSync(dll, built);
      try {
        fs.rmSync(tmp, { recursive: true, force: true });
      } catch (_) {}
    }
    return { built };
  }

  async installSkins2(D) {
    const p = this.p,
      css = path.join(D, 'addons', 'counterstrikesharp'),
      api = path.join(css, 'api');
    try {
      const apiDll = path.join(api, 'CounterStrikeSharp.API.dll');
      if (!fs.existsSync(apiDll)) {
        this.status('Skins skipped: CounterStrikeSharp is not in this LIGA plugin package.');
        return;
      }
      const B = await this.buildCss(api, apiDll, 'LigaSkins', 'CS2 skins plugin');
      if (B.error === 'sdk') {
        this.status(`Skins skipped: building the CS2 skins plugin needs the .NET ${B.need} SDK (Settings → .NET SDK → Install, or free from dotnet.microsoft.com/download). Install it once and skins work from the next CS2 match.`);
        return;
      }
      if (B.error) {
        this.status('Could not build the CS2 skins plugin, so this match has no skins (' + B.msg + ').');
        return;
      }
      const built = B.built;
      const ra = (this.removeAfter = this.removeAfter || []),
        put = (f, data) => {
          fs.mkdirSync(path.dirname(f), { recursive: true });
          if (!fs.existsSync(f) && !ra.includes(f)) ra.push(f);
          writeProtected(f, data, this.backup);
        },
        dir = path.join(css, 'plugins', 'LigaSkins');
      if (!fs.existsSync(dir) && !ra.includes(dir)) ra.push(dir);
      put(path.join(dir, 'LigaSkins.dll'), fs.readFileSync(built));
      put(path.join(dir, 'loadouts.json'), JSON.stringify({ players: Object.fromEntries(Object.entries(p.skins.players || {}).map(([n, v]) => [cvar(n), v])), human: p.skins.human || null }));
      put(path.join(css, 'gamedata', 'liga_skins.json'), fs.readFileSync(path.join(__dirname, 'cssharp', 'liga_skins.gamedata.json')));
      const core = path.join(css, 'configs', 'core.json');
      if (fs.existsSync(core)) {
        const cur = fs.readFileSync(core, 'utf8');
        let next = cur;
        try {
          const j = JSON.parse(cur);
          if (j.FollowCS2ServerGuidelines !== false) next = JSON.stringify({ ...j, FollowCS2ServerGuidelines: false }, null, 2);
        } catch (_) {
          next = /"FollowCS2ServerGuidelines"\s*:\s*true/.test(cur) ? cur.replace(/"FollowCS2ServerGuidelines"\s*:\s*true/, '"FollowCS2ServerGuidelines": false') : cur;
        }
        if (next !== cur) writeProtected(core, next, this.backup);
      }
      fs.appendFileSync(path.join(D, this.g.serverConfig), '\n// LIGA Thru Ages: skins are for local matches only\nsv_lan 1\n');
      const n = Object.keys(p.skins.players || {}).length;
      this.status(`Skins on (local match only): ${n} bot loadout${n === 1 ? '' : 's'}${p.skins.human ? ' and yours' : ''}.`);
    } catch (e) {
      this.status('Could not set up skins (' + e.message + '). The match goes on without them.');
    }
  }

  /** CS:GO: bots can't use more grenades in a round than a player could (launcher/sourcemod/liga_nades.sp): the bot pack
   *  hands out a grenade for each lineup, so a bot could throw three or four HEs in a row. Comes out again after the match. */
  installNades(D) {
    const sm = path.join(D, 'addons', 'sourcemod');
    try {
      if (!fs.existsSync(path.join(sm, 'plugins'))) return;
      const ra = (this.removeAfter = this.removeAfter || []),
        f = path.join(sm, 'plugins', 'liga_nades.smx');
      if (!fs.existsSync(f) && !ra.includes(f)) ra.push(f);
      writeProtected(f, fs.readFileSync(path.join(__dirname, 'sourcemod', 'liga_nades.smx')), this.backup);
    } catch (e) {
      this.status('Could not set up the grenade limits for bots (' + e.message + ').');
    }
  }

  /** The installed SourceMod's minor version (11 for 1.11), read from its own files; 0 when it can't be told. */
  smMinor(sm) {
    try {
      const bin = path.join(sm, 'bin');
      for (const f of fs.readdirSync(bin).filter((x) => /^sourcemod.*\.(dll|so)$/i.test(x))) {
        const b = fs.readFileSync(path.join(bin, f));
        // the version is there as plain text, and in the Windows file details as UTF-16
        for (const s of [b.toString('latin1'), b.toString('utf16le')]) {
          const m = /(?:^|[^\d.])1\.(\d{1,2})\.\d{1,2}\.\d{4,5}(?!\d)/.exec(s);
          if (m) return +m[1];
        }
      }
    } catch (_) {}
    return 0;
  }

  /** CS:GO: bots that wait for your drop (launcher/sourcemod/liga_drops.sp): the AWPer waits for your AWP, and a bot short of
   *  money asks for a rifle when you can buy two. In every match, the AWP stays with each team's AWPer: riflers only pick one
   *  up to hand it over. Plugin and list come out again after the match.
   *  Two builds: liga_drops_sm111.smx is the current source (a bot buys the human AWPer an AWP) and needs SourceMod 1.11;
   *  liga_drops.smx is version 1.1, without that, for SourceMod 1.10 or when the version can't be told. */
  installDrops(D) {
    const p = this.p,
      sm = path.join(D, 'addons', 'sourcemod');
    try {
      if (!fs.existsSync(path.join(sm, 'plugins')) || !fs.existsSync(path.join(sm, 'configs'))) return;
      const ra = (this.removeAfter = this.removeAfter || []),
        put = (f, data) => {
          if (!fs.existsSync(f) && !ra.includes(f)) ra.push(f);
          writeProtected(f, data, this.backup);
        };
      const q = (x) => '"' + String(x).replace(/["\\\r\n]/g, '') + '"';
      const buys = this.smMinor(sm) >= 11;
      put(path.join(sm, 'plugins', 'liga_drops.smx'), fs.readFileSync(path.join(__dirname, 'sourcemod', buys ? 'liga_drops_sm111.smx' : 'liga_drops.smx')));
      const req = !!(p.drops.on && p.spectate === false);
      put(path.join(sm, 'configs', 'liga_drops.txt'), ['"LigaDrops"', '{', '\t"requests" ' + q(req ? 1 : 0), '\t"humanawp" ' + q(p.drops.humanAwp ? 1 : 0), '\t"awpers"', '\t{', ...(p.drops.awpers || []).map((n) => '\t\t' + q(n) + ' "1"'), '\t}', '}', ''].join('\r\n'));
      this.status(req ? 'Bots on your team ask for your drop (the AWPer waits for your AWP, a bot short of money asks for a rifle), and riflers only pick up an AWP to hand it to their AWPer.' + (!p.drops.humanAwp ? '' : buys ? ' You are the AWPer: when you can\'t afford an AWP, a bot with money to spare buys you one.' : ' Bots buying you an AWP needs SourceMod 1.11 or newer.') : 'Riflers only pick up an AWP to hand it to their AWPer.');
    } catch (e) {
      this.status('Could not set up bot drop requests (' + e.message + ').');
    }
  }

  /** CS2: the same (launcher/cssharp/LigaDrops.cs), built against the game's CounterStrikeSharp the first time. */
  async installDrops2(D) {
    const p = this.p,
      css = path.join(D, 'addons', 'counterstrikesharp'),
      api = path.join(css, 'api'),
      apiDll = path.join(api, 'CounterStrikeSharp.API.dll');
    try {
      if (!fs.existsSync(apiDll)) return;
      const B = await this.buildCss(api, apiDll, 'LigaDrops', 'bot drop requests plugin');
      if (B.error === 'sdk') return this.status(`Bot drop requests skipped: building the plugin needs the .NET ${B.need} SDK (Settings → .NET SDK → Install, or free from dotnet.microsoft.com/download).`);
      if (B.error) return this.status('Could not build the bot drop requests plugin (' + B.msg + '). The match goes on without it.');
      const ra = (this.removeAfter = this.removeAfter || []),
        dir = path.join(css, 'plugins', 'LigaDrops'),
        put = (f, data) => {
          fs.mkdirSync(path.dirname(f), { recursive: true });
          if (!fs.existsSync(f) && !ra.includes(f)) ra.push(f);
          writeProtected(f, data, this.backup);
        };
      if (!fs.existsSync(dir) && !ra.includes(dir)) ra.push(dir);
      put(path.join(dir, 'LigaDrops.dll'), fs.readFileSync(B.built));
      put(path.join(dir, 'drops.json'), JSON.stringify({ awpers: (p.drops.awpers || []).map(cvar), humanAwp: !!p.drops.humanAwp }));
      this.status('Bots on your team ask for your drop: the AWPer asks for your AWP, and a bot short of money asks for a rifle when you can buy two.' + (p.drops.humanAwp ? ' You are the AWPer: when you can\'t afford an AWP, a bot with money to spare buys you one.' : ''));
    } catch (e) {
      this.status('Could not set up bot drop requests (' + e.message + ').');
    }
  }

  /** 1.6 and Condition Zero: LIGA plays halftime as restarts, which clear the in-game scoreboard. Our small AMX Mod X plugin
   *  (launcher/amxx/cslm_keepstats.sma) keeps kills, deaths and the team scores across them. AMX Mod X plugins have to be
   *  compiled: the first time, it is built with the AMX Mod X compiler (amxxpc) that comes with AMX Mod X, and the build is
   *  kept, so it only happens again when the plugin changes. The plugin and its plugins.ini line come out after the match. */
  keepStats(D, pkgDir) {
    const p = this.p;
    if (p.keepStats === false) return;
    try {
      const src = fs.readFileSync(path.join(__dirname, 'amxx', 'cslm_keepstats.sma'), 'utf8'),
        hash = crypto.createHash('sha1').update(src).digest('hex').slice(0, 10),
        cache = path.join(this.opts.userData, 'amxx'),
        out = path.join(cache, 'cslm_keepstats-' + hash + '.amxx');
      if (!fs.existsSync(out)) {
        let dir = null,
          exe = null;
        for (const c of [path.join(D, 'addons', 'amxmodx', 'scripting'), pkgDir && path.join(pkgDir, 'addons', 'amxmodx', 'scripting')].filter(Boolean))
          for (const n of process.platform === 'win32' ? ['amxxpc.exe'] : ['amxxpc', 'amxxpc.exe'])
            if (!exe && fs.existsSync(path.join(c, n))) {
              dir = c;
              exe = path.join(c, n);
            }
        if (!exe) {
          this.status("The in-game scoreboard will still reset at halftime: the AMX Mod X compiler (addons/amxmodx/scripting/amxxpc.exe) isn't in this LIGA plugin package. The app keeps the real score and everyone's stats either way.");
          return;
        }
        this.status('Building the 1.6 scoreboard keeper (once)…');
        fs.mkdirSync(cache, { recursive: true });
        const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cslm-amxx-')),
          sma = path.join(tmp, 'cslm_keepstats.sma');
        fs.writeFileSync(sma, src);
        const r = spawnSync(exe, [sma, '-o' + out, '-i' + path.join(dir, 'include')], { cwd: dir, timeout: 30000, windowsHide: true, encoding: 'utf8' });
        try {
          fs.rmSync(tmp, { recursive: true, force: true });
        } catch (_) {}
        if (!fs.existsSync(out)) {
          const msg = String((r.stdout || '') + (r.stderr || '') || (r.error && r.error.message) || '').replace(/\s+/g, ' ').trim();
          this.status('Could not build the 1.6 scoreboard keeper, so the in-game scoreboard still resets at halftime (' + (msg.slice(-240) || 'no output') + '). The app keeps the real score.');
          return;
        }
      }
      const dest = path.join(D, 'addons', 'amxmodx', 'plugins', 'cslm_keepstats.amxx'),
        ini = path.join(D, 'addons', 'amxmodx', 'configs', 'plugins.ini');
      if (!fs.existsSync(path.dirname(dest)) || !fs.existsSync(ini)) return;
      const ra = (this.removeAfter = this.removeAfter || []);
      if (!fs.existsSync(dest) && !ra.includes(dest)) ra.push(dest);
      writeProtected(dest, fs.readFileSync(out), this.backup);
      const cur = fs.readFileSync(ini, 'utf8');
      if (!/^\s*cslm_keepstats\.amxx/m.test(cur)) writeProtected(ini, cur.replace(/\s*$/, '') + '\n; LIGA Thru Ages: keeps the scoreboard across halftime\ncslm_keepstats.amxx\n', this.backup);
      this.status('In-game scoreboard: kills, deaths and the team score now carry over halftime.');
    } catch (e) {
      this.status('Could not set up the 1.6 scoreboard keeper (' + e.message + '). The app keeps the real score.');
    }
  }

  /** Writes cslm_resume.txt (next to the backup and in the game folder) and cfg/cslm_resume.cfg from one of the game's backups. */
  writeResume(src, restore) {
    const D0 = this.dir,
      out = buildRestore(fs.readFileSync(path.join(src.dir, src.f), 'utf8'), restore);
    // the game loads a backup from the folder it saves them in: the resume file goes there (and into the game folder too)
    const rfs = [...new Set([path.join(src.dir, 'cslm_resume.txt'), path.join(D0, 'cslm_resume.txt')])],
      cf = path.join(D0, 'cfg', 'cslm_resume.cfg');
    for (const rf of rfs) fs.writeFileSync(rf, out.text);
    fs.mkdirSync(path.dirname(cf), { recursive: true });
    // the resume also puts you on your team's side (jointeam 3 = CT, 2 = T) before the round is loaded
    const join = this.p.humanSide === 'ct' ? 'jointeam 3\n' : this.p.humanSide === 't' ? 'jointeam 2\n' : '';
    fs.writeFileSync(cf, 'mp_humanteam any\n' + join + 'mp_backup_restore_load_autopause 0\nmp_backup_restore_load_file "cslm_resume.txt"\n');
    const ra = (this.removeAfter = this.removeAfter || []);
    for (const f of [...rfs, cf]) if (!ra.includes(f)) ra.push(f);
    this.resumeSrc = src;
    return out;
  }
  /** Until the resume is used, it is rebuilt from the newest backup each round, so it matches the teams as they are when you
   *  type exec (LIGA can still move teams around while the match goes live). */
  refreshResume(dirs, t0) {
    const tick = () => {
      if (!this.finish || (this.contT && this.contT.restored)) return;
      let best = this.resumeSrc;
      for (const dir of dirs())
        try {
          for (const f of fs.readdirSync(dir))
            if (/^cslm_backup.*\.txt$/i.test(f)) {
              const full = path.join(dir, f),
                t = fs.statSync(full).mtimeMs,
                ra = (this.removeAfter = this.removeAfter || []);
              if (!ra.includes(full)) ra.push(full);
              if (t >= t0 - 2000 && (!best || t > best.t)) best = { f, dir, t };
            }
        } catch (_) {}
      if (best && best !== this.resumeSrc)
        try {
          this.writeResume(best, this.p.cont.restore);
        } catch (_) {}
      setTimeout(tick, 3000);
    };
    setTimeout(tick, 3000);
  }
  /** After a restore the game showed the score on the wrong teams: rebuild the resume the other way round, with the rounds
   *  played since, and ask for exec cslm_resume once more. */
  fixSwappedResume() {
    const c = this.p.cont,
      T = this.contT;
    if (!c || !c.restore || !T || !this.resumeSrc || this.swapFixed) return;
    this.swapFixed = true;
    const r0 = c.restore,
      half = (c.mr || 24) / 2,
      first = { ...r0.first },
      second = { ...r0.second };
    (T.post || []).forEach((w, i) => {
      const ri = r0.round + i; // round = rounds already played, so the first one after the restore has index round
      (ri < half ? first : second)[w]++;
    });
    const A = c.a + T.ga,
      B = c.b + T.gb;
    try {
      this.writeResume(this.resumeSrc, { ...r0, round: r0.round + (T.post || []).length, first, second, swap: !r0.swap });
      this.status(this.g.label + ' put the restored score on the wrong teams. Type   exec cslm_resume   again to fix it: ' + c.aName + ' ' + A + ' – ' + B + ' ' + c.bName + '. The app keeps counting the real score either way.');
    } catch (e) {
      this.status(this.g.label + ' put the restored score on the wrong teams, and it could not be rebuilt (' + e.message + '). The app keeps counting the real score: ' + c.aName + ' ' + A + ' – ' + B + ' ' + c.bName + '.');
    }
  }

  /** What the bots buy (CS:GO, CS2): each bot's guns per side, from the game's "purchased" log lines. Reported at halftime and
   at the end of the map, with any bot that went rounds on a side without buying a gun, so buy problems show up in plain words. */
  buyWatch(line) {
    const B = (this.buys = this.buys || { round: 0, any: 0, bots: {}, said: 0 });
    if (/World triggered "Round_Start"/.test(line)) {
      B.round++;
      for (const k in B.bots) B.bots[k].cur = null;
      const H = (+this.p.maxRounds || 24) / 2;
      if (B.round === H + 1 && B.said < 1) {
        B.said = 1;
        this.buyReport('First half');
      }
      return;
    }
    if (/Game Over:/.test(line) && B.said < 2) {
      B.said = 2;
      this.buyReport('This map');
      return;
    }
    // every bot seen in a round (kills, deaths, chat…) counts as playing it, so a bot that buys nothing still shows up
    const get = (name, side) => B.bots[name + '|' + side] || (B.bots[name + '|' + side] = { name, side, guns: {}, rounds: new Set(), seen: new Set(), gunRounds: new Set(), cur: null });
    for (const z of line.matchAll(/"([^"<]+)<\d+><([^>]*)><(CT|TERRORIST)>"/g)) if (/BOT/i.test(z[2]) && B.round > 0) get(z[1], z[3] === 'CT' ? 'CT' : 'T').seen.add(B.round);
    const m = line.match(/"(.+?)<\d+><([^>]*)><(CT|TERRORIST)>" purchased "([^"]+)"/);
    if (!m || !/BOT/i.test(m[2])) return;
    B.any++;
    const side = m[3] === 'CT' ? 'CT' : 'T',
      w = m[4].replace(/^weapon_/, '').toLowerCase(),
      x = get(m[1], side);
    x.rounds.add(B.round);
    if (!/^(vest|vesthelm|kevlar|assaultsuit|defuser|taser|hegrenade|flashbang|smokegrenade|molotov|incgrenade|decoy|glock|hkp2000|usp_silencer|p250|fiveseven|tec9|cz75a|deagle|revolver|elite)$/.test(w)) {
      x.guns[w] = (x.guns[w] || 0) + 1;
      x.gunRounds.add(B.round);
    }
    if ((this.p.banned || []).includes(w)) (x.banned = x.banned || {})[w] = (x.banned[w] || 0) + 1;
  }
  buyReport(when) {
    const B = this.buys;
    if (!B || B.round < 3) return;
    if (!B.any) return this.status(when + ': the game logged no bot purchases, so bot buys can\'t be checked this time.');
    const NAME = { ak47: 'AK', aug: 'AUG', famas: 'FAMAS', galilar: 'Galil', awp: 'AWP', m4a1: 'M4A4', m4a1_silencer: 'M4A1-S', sg556: 'SG', ssg08: 'Scout', mp9: 'MP9', mac10: 'MAC-10', ump45: 'UMP', mp7: 'MP7', p90: 'P90' };
    const parts = [],
      none = [];
    for (const side of ['CT', 'T']) {
      const bots = Object.values(B.bots).filter((x) => x.side === side);
      if (!bots.length) continue;
      const guns = {};
      bots.forEach((x) => Object.entries(x.guns).forEach(([w, n]) => (guns[w] = (guns[w] || 0) + n)));
      const top = Object.entries(guns).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([w, n]) => (NAME[w] || w.toUpperCase()) + '×' + n);
      parts.push(side + ': ' + (top.length ? top.join(', ') : 'no guns bought'));
      bots.forEach((x) => {
        if (new Set([...x.seen, ...x.rounds]).size >= 4 && x.gunRounds.size === 0) none.push(x.name + ' (' + side + ')');
      });
    }
    const bad = Object.values(B.bots).filter((x) => x.banned).map((x) => x.name + ' (' + Object.keys(x.banned).map((w) => NAME[w] || w.toUpperCase()).join(', ') + ')');
    {
      const ctb = Object.values(B.bots).filter((x) => x.side === 'CT');
      this.emit('buys', { when, game: this.p.game, mode: this.ctMode || null, rounds: B.round, ctBots: ctb.length, ctM4: ctb.reduce((n, x) => n + (x.guns.m4a1 || 0) + (x.guns.m4a1_silencer || 0), 0), ctGuns: ctb.reduce((n, x) => n + Object.values(x.guns).reduce((a, b) => a + b, 0), 0), ctNoGun: none.filter((x) => / \(CT\)$/.test(x)).length });
    }
    this.status(when + ', bot buys: ' + parts.join(' · ') + (none.length ? '. No gun bought in any round: ' + none.join(', ') + '.' : '.') + (bad.length ? ' Banned guns bought: ' + bad.join(', ') + '.' : ''));
  }

  /** Jumping into a map mid-way (CS:GO, CS2): waits for the game's first round backup, turns it into cslm_resume.txt with the
   real score, round, sides and money, and tells the player to type exec cslm_resume. */
  watchRestore() {
    const t0 = Date.now(),
      D0 = this.dir,
      c = this.p.cont;
    // Where the game writes its round backups: CS:GO writes them into the csgo folder. CS2 (game/csgo) can write them
    // elsewhere depending on the build and how it was started, so every likely folder is searched, one level deep.
    const backupDirs = () => {
      const out = new Set([D0, path.join(D0, 'cfg'), path.dirname(D0)]);
      if (this.root) out.add(path.join(this.root, 'game', 'bin', 'win64')).add(path.join(this.root, 'game', 'bin', 'linuxsteamrt64')).add(this.root);
      for (const base of [D0, path.dirname(D0)])
        try {
          for (const e of fs.readdirSync(base, { withFileTypes: true })) if (e.isDirectory() && !/^(maps|materials|models|sound|particles|resource|panorama|scripts|addons|bin|logs|replays|shaders)$/i.test(e.name)) out.add(path.join(base, e.name));
        } catch (_) {}
      return [...out];
    };
    let waited = false, warned = false;
    this.status('Round restore: CS2 saves a round backup when the first live round starts. As soon as it does, the app tells you to type   exec cslm_resume   in the console.'.replace('CS2', this.g.label || 'The game'));
    const tryRestore = () => {
      if (!this.finish || this.restoreReady) return;
      let files = [];
      for (const dir of backupDirs())
        try {
          for (const f of fs.readdirSync(dir))
            if (/^cslm_backup.*\.txt$/i.test(f)) {
              const t = fs.statSync(path.join(dir, f)).mtimeMs;
              if (t >= t0 - 2000) files.push({ f, dir, t });
            }
        } catch (_) {}
      files.sort((a, b) => a.t - b.t);
      for (const x of files) (this.removeAfter = this.removeAfter || []).includes(path.join(x.dir, x.f)) || this.removeAfter.push(path.join(x.dir, x.f));
      if (!files.length) {
        // say so if a round has been live for a while and still no backup has been written
        if (this.liveAt && !warned && Date.now() - this.liveAt > 45000) {
          warned = true;
          this.status('No round backup from the game yet, so the score can\'t be restored in game. Play on: the app adds the broadcast\'s ' + c.a + '–' + c.b + ' and the map still ends at the right combined score. (Still watching for a backup.)');
        } else if (!waited && !this.liveAt && Date.now() - t0 > 90000) {
          waited = true;
          this.status('Waiting for the match to go live: the round restore is prepared once the first round starts.');
        }
        return setTimeout(tryRestore, 2000);
      }
      try {
        const src = files[files.length - 1],
          out = this.writeResume(src, c.restore);
        this.restoreReady = true;
        this.refreshResume(backupDirs, t0);
        this.status('Ready to continue from ' + c.a + '–' + c.b + ': open the console (~) and type   exec cslm_resume   (the score, round and sides are restored' + (out.dropped ? '; the in-game scoreboard restarts at zero, but the app keeps everyone\'s real kills and deaths' : ', with money and stats') + '). If you skip it, the map still ends at the right combined score.');
      } catch (e) {
        this.restoreReady = true;
        this.status('Could not prepare the round restore (' + e.message + '). Play on: the map still ends at the right combined score.');
      }
    };
    setTimeout(tryRestore, 4000);
  }

  async prepare() {
    const p = this.p,
      g = this.g;
    const root = Steam.resolveRoot(p.game, p.root);
    if (!root) throw new Error(g.label + ' was not found. Set its folder in Settings → Game installs.');
    this.root = root;
    this.exe = Steam.gameExe(p.game, root);
    this.dir = Steam.gameDir(p.game, root);
    // a game that just crashed can take a few seconds to really close
    for (let i = 0; i < 10 && (await Steam.isRunning(this.exe)); i++) {
      if (!i) this.status('Waiting for ' + g.label + ' to close…');
      await sleep(2000);
    }
    if (await Steam.isRunning(this.exe)) throw new Error(g.label + ' is still running (maybe frozen in the background). Close it, or end ' + path.basename(this.exe) + ' in Task Manager, then try again.');

    const plug = Plugins.status(this.opts.userData, this.opts.pluginsOverride);
    if (!plug.ok) throw new Error('LIGA plugins are not installed. Settings → Game installs → Install LIGA plugins.');
    const from = path.join(plug.dir, g.plugdir);
    if (!fs.existsSync(from)) throw new Error('The LIGA plugin package has no folder for ' + g.label + '.');

    // A crash in an older version could leave a "backup" that is really one of our own bot-pack files (the pack file was
    // still there from the crashed match when the next one started). Nothing must be restored from those: forget them.
    {
      const n = this.backup.drop((x) => packBackup(x, this.opts.userData), (m) => this.status(m));
      if (n) this.status('Forgot ' + n + ' leftover bot-pack backup' + (n > 1 ? 's' : '') + ' from an earlier crash.');
    }
    // undo anything a crashed earlier run left behind; a file that stays locked is tried again next time
    const stuck = this.backup.restore((m) => this.status(m));
    if (stuck.length) this.status('Some files from an earlier match could not be put back yet (' + stuck.map((f) => path.basename(f)).join(', ') + '). The app will try again after this match.');
    // CS2-Bot-Improver files an older version left behind after a crash: CounterStrikeSharp and Metamod would load them in every game
    if (p.game === 'cs2') {
      let bp = null;
      try {
        bp = BotPlugins.status(this.opts.userData).cs2pack;
      } catch (_) {}
      if (bp && bp.dir) {
        const n = purgePackLeftovers(bp.dir, this.dir, ['addons/BotController', 'addons/BotVision', 'addons/metamod/BotController.vdf', 'addons/metamod/BotVision.vdf', 'addons/counterstrikesharp/plugins/Bot', 'addons/counterstrikesharp/plugins/NadeSystem', 'addons/counterstrikesharp/shared/0Harmony', 'addons/counterstrikesharp/shared/BotControllerApi'], (m) => this.status(m));
        if (n) this.status('Cleaned up ' + n + ' CS2-Bot-Improver file' + (n > 1 ? 's' : '') + ' left over from a crash.');
      }
    }

    this.status('Installing LIGA plugins and configs into the game folder…');
    {
      const t0 = Date.now(),
        r = await installTree(from, this.dir, this.backup);
      this.status(r.copied ? `LIGA plugins ready (${r.copied} of ${r.files} files updated, ${((Date.now() - t0) / 1000).toFixed(1)} s).` : `LIGA plugins already in place (${((Date.now() - t0) / 1000).toFixed(1)} s).`);
    }
    if (p.game === 'cs16' || p.game === 'czero') this.keepStats(this.dir, from);

    const D = this.dir;
    const t = p.t,
      ct = p.ct;
    const server = {
      hostname: cvar(p.hostname || 'LIGA Thru Ages'),
      rcon_password: RCON_PASSWORD,
      teamname_t: cvar(t.name),
      teamname_ct: cvar(ct.name),
      teamflag_t: cvar(t.country),
      teamflag_ct: cvar(ct.country),
      shortname_t: '',
      shortname_ct: '',
      match_stat: cvar(p.matchStat),
      stat_t: '',
      stat_ct: '',
      freezetime: p.freezetime ?? 15,
      maxrounds: p.maxRounds,
      maxrounds_ot: p.otRounds || 6,
      ot: p.otRounds > 0 ? 1 : 0,
      gameover_delay: GAMEOVER_DELAY,
      bot_chatter: p.chatter || 'radio',
      bot_controllable: 0,
      spectating: p.spectate === false ? 0 : 1,
      startmoney: p.startmoney ?? 800,
      bombTimer: p.bombTimer ?? (g.goldsrc ? 35 : 40),
      defuserAllocation: p.defuserAllocation ?? 0,
      ping: p.lan ? 5 : 25,
      ping_flux: p.lan ? 3 : 10,
      demo: false,
      logfile: 'cslm-console.log',
    };

    // 1.6, CZ and Source keep maps as loose .bsp files: warn if the organiser's map isn't installed (CS:GO and CS2 ship theirs in VPKs)
    if (['cs16', 'czero', 'css'].includes(p.game) && p.map && !fs.existsSync(path.join(D, 'maps', p.map + '.bsp')))
      this.status(`Heads up: ${p.map}.bsp isn't in your ${this.g.label} maps folder, so the game may not load it. Add the map file or pick another map for this match.`);
    this.status('Writing server config, bot lineup and bot profiles…');
    const rendered = [];
    if (render(path.join(D, g.serverConfig), server)) rendered.push(g.serverConfig);
    if (p.cont && p.cont.restore)
      p.extraCfg = [...(p.extraCfg || []), 'mp_backup_round_auto 1', 'mp_backup_round_file "cslm_backup"', 'mp_backup_round_file_pattern "%prefix%_round%round%.txt"', 'mp_backup_restore_load_autopause 0'];
    if (Array.isArray(p.extraCfg) && p.extraCfg.length) {
      // league match rules (round time, buy restrictions, overtime money…) go last so they win
      const f = path.join(D, g.serverConfig);
      fs.appendFileSync(f, '\n' + p.extraCfg.map((l) => String(l).replace(/[\r\n]/g, '')).join('\n') + '\n');
    }
    // Your side. Left open, the game could put you on the enemy team when you join (auto-assign), and you got a 6v4 or a 4v6
    // with one bot left out. So humans are locked to your team's side while you join; once you're on it the lock is lifted
    // again (over RCON), because a lock that stays on moves you back at every round restart, and after halftime that's
    // the enemy team. From then on the halftime swaps move you along with your team.
    {
      const gold = ['cs16', 'czero'].includes(p.game),
        lockSide = !p.spectate && !p.coopShared && (p.humanSide === 'ct' || p.humanSide === 't') ? p.humanSide : null,
        v = lockSide ? (lockSide === 'ct' ? 'CT' : 'T') : 'any';
      this.humanLock = lockSide;
      this.humanFree = !lockSide;
      const line = gold ? 'humans_join_team "' + v + '"' : 'mp_humanteam "' + v + '"';
      fs.appendFileSync(path.join(D, g.serverConfig), '\n// LIGA Thru Ages: ' + (lockSide ? 'you join your own side (lifted once you are on it)' : 'humans may join either side') + '\n' + line + '\n');
      if (p.game === 'csgo' && p.skins) this.installSkins(D);
      if (p.game === 'csgo') this.installNades(D);
      if (p.game === 'csgo' && p.loadout) this.installLoadout(D);
      // the AWP rule runs in every CS:GO match; the drop requests only when you play
      if (p.game === 'csgo' && p.drops && ((p.drops.on && p.spectate === false) || (p.drops.awpers || []).length)) this.installDrops(D);
      if (p.humanSide === 'ct' || p.humanSide === 't') {
        const side = p.humanSide === 'ct' ? 'CT' : 'T';
        this.status(`Join the ${side} side: you play for ${side === 'CT' ? ct.name : t.name} this map.`);
      }
    }
    let bots = p.bots.map((b) => ({ name: cvar(b.name), team: b.team, difficulty: b.difficulty }));
    // Players join one by one, like a real server filling up: two to four are already in when you load the map, the rest
    // connect over the next half a minute or so (added by the app over RCON). Not for a resumed match (its backup round needs
    // everyone there) or CS2 safe mode (its warmup ends by itself after 20 seconds).
    this.lateBots = [];
    if (p.stagger && !p.cont && !(p.game === 'cs2' && p.noMetamod) && bots.length > 4) {
      const order = bots.slice().sort(() => Math.random() - 0.5),
        k = 2 + Math.floor(Math.random() * 3);
      this.lateBots = order.slice(k);
      bots = order.slice(0, k);
      // if RCON can't reach the game, these are one console command away
      const late = '// LIGA Thru Ages: the players still connecting (only needed if they never show up)\n' + this.lateBots.map((b) => 'bot_difficulty ' + (b.difficulty | 0) + '\n' + (b.team === 't' ? 'bot_add_t' : 'bot_add_ct') + ' "' + b.name + '"').join('\n') + '\n';
      const lf = path.join(D, path.dirname(g.botCommand), 'liga-late.cfg');
      if (!fs.existsSync(lf)) (this.removeAfter = this.removeAfter || []).push(lf);
      writeProtected(lf, late, this.backup);
    }
    if (render(path.join(D, g.botCommand), { bots })) rendered.push(g.botCommand);
    if (render(path.join(D, g.botConfig), { home: p.home, away: p.away })) rendered.push(g.botConfig);
    if (!rendered.includes(g.botConfig)) throw new Error('Could not write ' + g.botConfig + ' from the LIGA template.');

    if (g.motdTxt) {
      render(path.join(D, g.motdTxt), { target: path.join(D, g.motdHtml) });
      render(path.join(D, g.motdHtml), {
        title: cvar(p.matchStat || 'LIGA Thru Ages'),
        subtitle: cvar(p.stage || ''),
        stage: p.stage || '',
        home: { name: t.name, subtitle: '', logo: (p.logos && p.logos.t && p.logos.t.png) || '' },
        away: { name: ct.name, subtitle: '', logo: (p.logos && p.logos.ct && p.logos.ct.png) || '' },
        standings: null,
      });
    }
    if (g.motdHtml && p.logos) {
      try {
        motdLogos(path.join(D, g.motdHtml), p.logos, { t: cvar(t.name), ct: cvar(ct.name) }, (f, c) => writeProtected(f, c, this.backup));
      } catch (e) {
        this.status('Could not put the team logos on the welcome screen: ' + e.message);
      }
    }
    try {
      const note = installLogos(p.game, D, p.logos, (f, c) => writeProtected(f, c, this.backup));
      if (note) this.status(note);
    } catch (e) {
      this.status('Team logos skipped: ' + e.message);
    }
    if (g.sourcemodConfig) render(path.join(D, g.sourcemodConfig), { bot_controllable: 0 });

    if (p.game === 'csgo' && g.languageFile && fs.existsSync(path.join(D, g.languageFile))) {
      // show bot names without the "BOT" prefix on the scoreboard
      const f = path.join(D, g.languageFile);
      const txt = fs.readFileSync(f, 'utf16le');
      writeProtected(
        f,
        txt.replace(/"SFUI_bot_decorated_name"[\s]+"BOT %s1"/g, '"SFUI_bot_decorated_name" "%s1"').replace(/"SFUI_scoreboard_lbl_bot"[\s]+"BOT"/g, '"SFUI_scoreboard_lbl_bot" "5"'),
        this.backup,
        'utf16le',
      );
    }

    // Safe mode: a CS2 update can break Metamod and the LIGA plugin, which crashes the game while the map loads.
    // Then the game runs without them: stock CS2 still logs every round, so only the .ready chat command is lost.
    this.metamod = p.game === 'cs2' && !p.noMetamod;
    if (p.game === 'cs2' && p.noMetamod) {
      fs.appendFileSync(
        path.join(D, g.serverConfig),
        '\n// LIGA Thru Ages safe mode (no Metamod): warmup ends by itself\nmp_do_warmup_period 1\nmp_warmuptime 20\nmp_warmup_pausetimer 0\nlog on\n',
      );
      // The LIGA plugin normally runs liga-bots.cfg once the map is up. Without it the app asks the game itself to:
      // liga-start.cfg kicks any bots and adds the two lineups, so running it more than once is harmless. It is called from
      // listenserver.cfg (run by the launch options, and by CS2 when a listen server loads a map) and from
      // gamemode_competitive_server.cfg (run by CS2 after it loads a competitive map). Whichever runs with the map up adds the bots.
      const own = (f, text) => {
        // our own new files are removed after the match, or your own offline games would get these bots too
        if (!fs.existsSync(f)) (this.removeAfter = this.removeAfter || []).push(f);
        writeProtected(f, text, this.backup);
      };
      own(path.join(D, 'cfg', 'liga-start.cfg'), '// LIGA Thru Ages safe mode: the two lineups\nbot_kick\nbot_quota_mode "normal"\nbot_join_after_player 0\nmp_autoteambalance 0\nmp_limitteams 0\nexec liga-bots\n');
      own(path.join(D, 'cfg', 'gamemode_competitive_server.cfg'), '// LIGA Thru Ages safe mode\nexec liga-start\n');
      fs.appendFileSync(path.join(D, g.serverConfig), 'exec liga-start\n');
      this.status('CS2 safe mode: starting without Metamod and the LIGA plugin. The match goes live by itself after a 20-second warmup. If no bots appear, open the console (~) and type: exec liga-start');
    }
    // Smarter bot packs (Settings → Smarter bots): CSGOBetterBots in CS:GO, CS2-Bot-Improver in CS2
    const packCS2 = await this.botPacks(D, g);
    // CS2 skins from the app (local matches only); needs only LIGA's own CounterStrikeSharp, not a bot pack
    if (p.game === 'cs2' && p.skins) {
      if (this.metamod) await this.installSkins2(D);
      else this.status('Skins skipped: CS2 is in safe mode (no Metamod or CounterStrikeSharp).');
    }
    // bots that wait for your drop (needs only LIGA's own CounterStrikeSharp)
    if (p.game === 'cs2' && p.drops && p.drops.on && p.spectate === false && this.metamod) await this.installDrops2(D);
    // Optional: a team-economy plugin for the bots (CS2-Bot-Buy), on top of LIGA's CounterStrikeSharp
    if (p.game === 'cs2' && this.metamod && p.botEco && !packCS2) {
      const bp = BotPlugins.status(this.opts.userData).cs2,
        css = path.join(D, 'addons', 'counterstrikesharp');
      if (!bp.ok) this.status('Smarter bot economy is on, but CS2-Bot-Buy is not installed (Settings → Game installs).');
      else if (!fs.existsSync(css)) this.status('CS2-Bot-Buy skipped: CounterStrikeSharp is not in this LIGA plugin package.');
      else {
        const dest = path.join(css, 'plugins', path.basename(bp.dir));
        // take it out again after the match, so LIGA itself (or anything else using Metamod) doesn't pick it up
        if (!fs.existsSync(dest)) (this.removeAfter = this.removeAfter || []).push(dest);
        await installTree(bp.dir, dest, this.backup);
        this.buyPlugin = true;
        this.status('Bots use CS2-Bot-Buy for team buys, force buys and saves.');
      }
    }
    // CS2 bots without a buy plugin (CS2-Bot-Buy, or BotBuy in CS2-Bot-Improver): the app's match rules ask the bots to save
    // below $2800, which suits a plugin that buys as a team. The stock bots decide one by one, so with that limit a bot on
    // $2000–2799 kept its money when it could buy armour and a pistol or SMG. Back to the game's own $2000 (later lines win).
    if (packCS2) this.buyPlugin = true;
    if (p.game === 'cs2' && !this.buyPlugin) {
      fs.appendFileSync(path.join(D, g.serverConfig), '\n// LIGA Thru Ages: no bot buy plugin in this match, stock eco limit\nbot_eco_limit 2000\n');
      this.status('Bots buy on their own this match (no CS2-Bot-Buy or CS2-Bot-Improver running), so CS2 keeps them from buying in pistol rounds. Turn on Smarter bots in Settings for team buys and pistol-round buys.');
    }
    if (p.game === 'cs2') this.fixBuyLists(path.join(D, g.botConfig));
    // The match rules (banned guns, the M4A1-S that lets CT bots buy the M4A4, bot buy categories, eco limit, buy time…) are in
    // the server config, which runs as the game starts. When a competitive map loads, the game runs its own competitive config,
    // which can set those again, so they also go in gamemode_competitive_server.cfg, which runs after it.
    if ((p.game === 'cs2' || p.game === 'csgo') && Array.isArray(p.extraCfg) && p.extraCfg.length) {
      let lines = p.extraCfg.map((l) => String(l).replace(/[\r\n]/g, '')).filter((l) => l && !/^\s*\/\//.test(l) && !/^\s*alias\b/i.test(l));
      if (p.game === 'cs2' && !this.buyPlugin) lines = lines.map((l) => (/^\s*bot_eco_limit\b/.test(l) ? 'bot_eco_limit 2000' : l));
      // CS2-Bot-Improver's NadeSystem throws real lineups and switches the stock bots' grenades off: leave that to it
      if (this.packUsed === 'cs2') lines = lines.filter((l) => !/^\s*bot_allow_grenades\b/.test(l));
      const gm = path.join(D, 'cfg', 'gamemode_competitive_server.cfg'),
        had = fs.existsSync(gm),
        old = had ? fs.readFileSync(gm, 'utf8') : '';
      if (!had && !(this.removeAfter || []).includes(gm)) (this.removeAfter = this.removeAfter || []).push(gm);
      writeProtected(gm, old.replace(/\n?\/\/ LIGA Thru Ages: match rules[\s\S]*?\/\/ end rules\n?/gi, '\n') + '\n// LIGA Thru Ages: match rules\n' + lines.join('\n') + '\n// end rules\n', this.backup);
    }
    // Optional: smarter bot movement and decisions (CS2-BotAI), on top of LIGA's CounterStrikeSharp
    if (p.game === 'cs2' && p.botAI && !packCS2) {
      const bp = BotPlugins.status(this.opts.userData).cs2ai,
        css = path.join(D, 'addons', 'counterstrikesharp');
      if (!this.metamod) this.status('CS2-BotAI skipped: CS2 is in safe mode (no Metamod).');
      else if (!bp || !bp.ok) this.status('Smarter bot movement is on, but CS2-BotAI is not installed (Settings → Game installs).');
      else if (!fs.existsSync(css)) this.status('CS2-BotAI skipped: CounterStrikeSharp is not in this LIGA plugin package.');
      else {
        const dest = path.join(css, 'plugins', path.basename(bp.dir));
        if (!fs.existsSync(dest)) (this.removeAfter = this.removeAfter || []).push(dest);
        await installTree(bp.dir, dest, this.backup);
        this.fairBotAI(dest);
        this.status('Bots use CS2-BotAI for movement, peeking and bomb play.');
      }
    }
    // Optional: better bot aim with head aiming (CS2-Bullseye-Bot), on top of LIGA's CounterStrikeSharp
    if (p.game === 'cs2' && p.botHead && p.botHead !== 'off' && !packCS2) {
      const bp = BotPlugins.status(this.opts.userData).cs2aim,
        css = path.join(D, 'addons', 'counterstrikesharp'),
        mode = ['head', 'mixed', 'body'].includes(p.botHead) ? p.botHead : 'head';
      if (!this.metamod) this.status('Bot head aim skipped: CS2 is in safe mode (no Metamod), so CS2-Bullseye-Bot cannot load.');
      else if (!bp || !bp.ok) this.status('Bot head aim is on, but CS2-Bullseye-Bot is not installed (Settings → Game installs).');
      else if (!fs.existsSync(css)) this.status('CS2-Bullseye-Bot skipped: CounterStrikeSharp is not in this LIGA plugin package.');
      else {
        const dest = path.join(css, 'plugins', path.basename(bp.dir));
        if (!fs.existsSync(dest)) (this.removeAfter = this.removeAfter || []).push(dest);
        await installTree(bp.dir, dest, this.backup);
        // bot_aim only exists once the plugin has loaded, so it goes in the config CS2 runs after the map is up (and in the
        // match config too, in case that runs later); the original files come back after the match
        const gm = path.join(D, 'cfg', 'gamemode_competitive_server.cfg'),
          had = fs.existsSync(gm),
          old = had ? fs.readFileSync(gm, 'utf8') : '';
        if (!had) (this.removeAfter = this.removeAfter || []).push(gm);
        writeProtected(gm, old.replace(/\n?bot_aim .*\n?/g, '\n') + '\n// LIGA Thru Ages: bot aim\nbot_aim ' + mode + '\n', this.backup);
        fs.appendFileSync(path.join(D, g.serverConfig), '\nbot_aim ' + mode + '\n');
        this.status('Bots use CS2-Bullseye-Bot (' + (mode === 'head' ? 'aiming for the head' : mode === 'mixed' ? 'head or body by situation' : 'aiming at the body') + ').');
      }
    }
    // Walk-through teammates: also set after the map loads, because the game's own competitive config runs then
    if ((p.game === 'cs2' || p.game === 'csgo') && (p.solidMates === 0 || p.solidMates === 1)) {
      const gm = path.join(D, 'cfg', 'gamemode_competitive_server.cfg'),
        had = fs.existsSync(gm),
        old = had ? fs.readFileSync(gm, 'utf8') : '';
      if (!had && !(this.removeAfter || []).includes(gm)) (this.removeAfter = this.removeAfter || []).push(gm);
      writeProtected(gm, old.replace(/\n?mp_solid_teammates .*\n?/g, '\n') + '\nmp_solid_teammates ' + p.solidMates + '\n', this.backup);
    }
    if (p.game === 'cs2') {
      this.status('Packing bot profiles for CS2…');
      const src = fs.mkdtempSync(path.join(os.tmpdir(), 'cslm-vpk-'));
      fs.copyFileSync(path.join(D, g.botConfig), path.join(src, 'botprofile.db'));
      const lang = path.join(plug.dir, 'cs2', g.languageFile);
      if (fs.existsSync(lang)) {
        fs.mkdirSync(path.join(src, 'resource'), { recursive: true });
        fs.copyFileSync(lang, path.join(src, g.languageFile));
      }
      const vpkOut = path.join(D, g.vpkFile);
      this.backup.protect(vpkOut);
      createVPK(src, vpkOut);
      fs.rmSync(src, { recursive: true, force: true });

      const gi = path.join(D, g.gameinfo);
      const giText = fs.readFileSync(gi, 'utf8');
      if (!giText.includes(g.vpkFile)) {
        const mm = this.metamod && !giText.includes(g.vpkMetamod) ? '\n\t\t\tGame\tcsgo/' + g.vpkMetamod : '';
        const patched = giText.replace(/(Game_LowViolence.+)/, '$1' + mm + '\n\t\t\tGame\tcsgo/' + g.vpkFile);
        if (patched === giText) throw new Error('Could not patch CS2 gameinfo.gi (unexpected format after a game update?).');
        writeProtected(gi, patched, this.backup);
      }
      fs.mkdirSync(path.join(D, 'logs'), { recursive: true });
    }
  }

  /** With CS2-Bot-Improver (launcher/cssharp/LigaGuard.cs): its NadeSystem creates lineup grenades out of thin air, so here
   *  a bot must own the grenade (it is used up), bots buy their grenades at the end of freeze time, no grenades from dead
   *  players, and flashes blind bots again (two of its plugins cancel most flashes on bots). */
  async installGuard2(css) {
    try {
      const api = path.join(css, 'api'),
        apiDll = path.join(api, 'CounterStrikeSharp.API.dll');
      if (!fs.existsSync(apiDll)) return;
      const B = await this.buildCss(api, apiDll, 'LigaGuard', 'grenade and flash fixes for the bot pack');
      if (B.error === 'sdk') return this.status(`Grenade and flash fixes skipped: building it needs the .NET ${B.need} SDK (Settings → .NET SDK → Install, or free from dotnet.microsoft.com/download).`);
      if (B.error) return this.status('Could not build the grenade and flash fixes (' + B.msg + '). The match goes on without it.');
      const ra = (this.removeAfter = this.removeAfter || []),
        dir = path.join(css, 'plugins', 'LigaGuard'),
        f = path.join(dir, 'LigaGuard.dll');
      fs.mkdirSync(dir, { recursive: true });
      if (!ra.includes(dir)) ra.push(dir);
      if (!fs.existsSync(f) && !ra.includes(f)) ra.push(f);
      writeProtected(f, fs.readFileSync(B.built), this.backup);
    } catch (e) {
      this.status('Could not set up the grenade and flash fixes (' + e.message + ').');
    }
  }

  /** After CS2 closed while loading: the lines in CounterStrikeSharp's newest log that say why (a patch or signature that no
   *  longer matches this CS2 version, a plugin that failed), for the status line. */
  crashHints() {
    try {
      const dir = path.join(this.dir || '', 'addons', 'counterstrikesharp', 'logs');
      if (!fs.existsSync(dir)) return '';
      const f = fs.readdirSync(dir).map((n) => ({ n, t: fs.statSync(path.join(dir, n)).mtimeMs })).filter((x) => x.t >= (this.startedAt || 0) - 5000).sort((a, b) => b.t - a.t)[0];
      if (!f) return '';
      const L = fs.readFileSync(path.join(dir, f.n), 'utf8').split(/\r?\n/).filter((l) => /mismatch|signature|not found|failed|exception|Applied \d+\/\d+/i.test(l));
      return L.slice(-3).map((l) => l.replace(/^\S+ \S+ \S+ /, '').trim().slice(0, 160)).join(' · ');
    } catch (_) {
      return '';
    }
  }

  /** What CS2-Bot-Improver needs around it, for the match only (all of it goes back afterwards):
   *  - its own settings in CounterStrikeSharp's core.json: FollowCS2ServerGuidelines off (its plugins write to bots' items and
   *    stats, which CounterStrikeSharp refuses with the guidelines on), console commands and variables unlocked, no NuGet;
   *  - no BotHider (it renames bots to real pros, and a copy from an older manual install crashes CS2 with outdated
   *    signatures): its Metamod entry is switched off and its CounterStrikeSharp half set aside;
   *  - no other Metamod plugin left over from an older pack (RayTrace): the pack's own empty RayTrace.vdf goes over it. */
  packSafe(D, css) {
    try {
      const core = path.join(css, 'configs', 'core.json');
      if (fs.existsSync(core)) {
        const cur = fs.readFileSync(core, 'utf8');
        let j = null;
        try {
          j = JSON.parse(cur);
        } catch (_) {}
        if (j) {
          const next = { ...j, FollowCS2ServerGuidelines: false, UnlockConCommands: true, UnlockConVars: true, PluginResolveNugetPackages: false, AutoUpdateEnabled: false };
          if (JSON.stringify(next) !== JSON.stringify(j)) writeProtected(core, JSON.stringify(next, null, 2), this.backup);
        }
      }
      const mm = path.join(D, 'addons', 'metamod');
      const off = '// switched off by LIGA Thru Ages for this match\n';
      for (const v of ['BotHider.vdf'])
        if (fs.existsSync(path.join(mm, v))) writeProtected(path.join(mm, v), off, this.backup);
      const hider = path.join(css, 'plugins', 'BotHiderImpl');
      if (fs.existsSync(hider)) {
        for (const f of walk(hider)) this.backup.protect(path.join(hider, f), false, true);
        this.backup.persist();
      }
      // a RayTrace entry that isn't the pack's empty stand-in (the pack's keep list normally brings that stand-in)
      const rt = path.join(mm, 'RayTrace.vdf');
      if (fs.existsSync(rt) && /"file"/i.test(fs.readFileSync(rt, 'utf8'))) writeProtected(rt, off, this.backup);
      this.packLevel(D);
      this.fairBotAI(path.join(css, 'plugins', 'BotAI'));
    } catch (e) {
      this.status('CS2-Bot-Improver: could not adjust its settings (' + e.message + ').');
    }
  }

  /** The pack's own config (my_bot_*.cfg, run by its gamemode configs) puts every bot on difficulty 5 with vision across
   *  the whole map and head-only aim: right for pros, far too good for low-level players. For this match it follows the
   *  players on the server instead (their average overall, out of 200): difficulty, how far they see, where they aim. */
  /** CS2-BotAI patches the game's bot code from a list in its gamedata.json. Most patches are fair (no knife out when running,
   *  better peeking and dodging), but some hand the bots knowledge or precision no player has, so they're left out of the
   *  list for the match (the plugin simply doesn't apply what isn't listed; the original comes back afterwards):
   *   - hearing at any distance: gunfire, footsteps, reloads and grenades told every bot on the map where you were
   *     (OnAudibleEvent_GlobalHearRange), and CTs heard the bomb beep and its pickup from anywhere
   *   - always noticing anyone in view, even at the edge of sight or far away (IsNoticable_AlwaysTrue)
   *   - no aim drift: the natural sway of a bot's crosshair was removed (Upkeep_*_ZeroDrift)
   *   - firing before the aim has settled (AttackState_SkipSteadyFireShortcut)
   *   - long-range sniper shots whatever the spread (AttackState_SkipSniperSpreadCheck) */
  fairBotAI(dir) {
    try {
      const f = path.join(dir, 'gamedata.json');
      if (!fs.existsSync(f)) return;
      const j = JSON.parse(fs.readFileSync(f, 'utf8')),
        UNFAIR = /GlobalHearRange|IsNoticable_AlwaysTrue|ZeroDrift|SkipSteadyFire|SkipSniperSpread/i,
        out = Object.keys(j).filter((k) => k !== 'offsets' && UNFAIR.test(k));
      if (!out.length) return;
      for (const k of out) delete j[k];
      if (!Object.keys(j).some((k) => k !== 'offsets')) return; // the plugin refuses an empty list: leave it as it was
      writeProtected(f, JSON.stringify(j, null, 2), this.backup);
      this.status(`Bots play fair: no hearing across the map, natural aim sway, no shots before their aim settles (${out.length} CS2-BotAI patches left out).`);
    } catch (e) {
      this.status('Could not adjust CS2-BotAI for fair play (' + e.message + ').');
    }
  }

  packLevel(D) {
    const bots = (this.p.bots || []).filter((b) => isFinite(+b.ovr));
    if (!bots.length) return;
    const avg = bots.reduce((a, b) => a + +b.ovr, 0) / bots.length,
      // the league's scale: under 100 weak to okay, 125 decent, 150 good, 170 really good, 190+ the best. Even weak bots
      // keep sensible sight and aim (people who know the game, not beginners); only the best get the pack's full level.
      diff = avg >= 175 ? 5 : avg >= 145 ? 4 : avg >= 115 ? 3 : avg >= 85 ? 2 : avg >= 55 ? 1 : 0,
      vision = avg >= 130 ? null : avg >= 100 ? 7000 : avg >= 70 ? 5000 : 4000,
      aim = avg >= 125 ? null : avg >= 60 ? 'mixed' : 'body';
    const cfgDir = path.join(D, 'cfg');
    let files = [];
    try {
      files = fs.readdirSync(cfgDir).filter((f) => /^my_bot_.*\.cfg$/i.test(f));
    } catch (_) {
      return;
    }
    for (const f of files) {
      const fp = path.join(cfgDir, f),
        cur = fs.readFileSync(fp, 'utf8');
      let next = cur
        .replace(/^(\s*(?:custom_)?bot_difficulty\s+)\S+/gim, (_, a) => a + diff)
        .replace(/^(\s*bot_max_vision_distance_override\s+)\S+/gim, (m, a) => (vision ? a + vision : m));
      next += `\n// LIGA Thru Ages: set for this match (average overall ${Math.round(avg)})\n` + (aim ? `bot_aim ${aim}\n` : '');
      if (next !== cur) writeProtected(fp, next, this.backup);
    }
    this.botVision = vision;
    this.status(`Bot level for this match: difficulty ${diff}${vision ? `, sight ${vision} units` : ''}${aim ? `, ${aim} aim` : ''} (average overall ${Math.round(avg)}).`);
  }

  /** Puts the chosen bot pack into the game for this match. Returns true when CS2-Bot-Improver is in use. */
  async botPacks(D, g) {
    const p = this.p,
      want = p.botPack || {},
      ra = (this.removeAfter = this.removeAfter || []);
    let st = {};
    try {
      st = BotPlugins.status(this.opts.userData);
    } catch (_) {}
    // CS:GO: CSGOBetterBots on the stock bots, plus a better navigation mesh for the map
    if (p.game === 'csgo' && want.csgo) {
      const b = st.csgobb;
      if (!b || !b.ok) {
        this.status('CSGOBetterBots is on, but not installed (Settings → Smarter bots).');
        return false;
      }
      if (!fs.existsSync(path.join(D, 'addons', 'sourcemod', 'bin'))) {
        this.status('CSGOBetterBots skipped: SourceMod is not in this LIGA plugin package.');
        return false;
      }
      await overlayTree(b.dir, D, this.backup, ra, (r) => r === 'addons/sourcemod/data/bot_info.json' || r.startsWith('maps/'));
      // bot_stuff only takes charge of bots listed in bot_info.json, so the two lineups are listed there. A name that is
      // in BetterBots' own list keeps its entry (crosshair code, Steam account for the scoreboard); others get a made-up one.
      let orig = {};
      try {
        orig = JSON.parse(fs.readFileSync(path.join(b.dir, 'addons', 'sourcemod', 'data', 'bot_info.json'), 'utf8'));
      } catch (_) {}
      const lower = {};
      for (const [k, v] of Object.entries(orig)) lower[k.toLowerCase()] = v;
      const codes = Object.values(orig).map((v) => v && v.crosshair_code).filter(Boolean);
      const info = {};
      for (const bot of p.bots) {
        const name = cvar(bot.name),
          hit = orig[name] || lower[name.toLowerCase()];
        let h = 0;
        for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        info[name] = hit || { steamid: 100000000 + (h % 900000000), crosshair_code: codes.length ? codes[h % codes.length] : '' };
      }
      writeProtected(path.join(D, 'addons', 'sourcemod', 'data', 'bot_info.json'), JSON.stringify(info, null, 1), this.backup);
      if (!fs.existsSync(path.join(D, 'addons', 'sourcemod', 'data', 'bot_info.json.cslm.bak'))) ra.push(path.join(D, 'addons', 'sourcemod', 'data', 'bot_info.json'));
      const nav = await BotPlugins.mapFile(this.opts.userData, 'csgobb', p.map);
      if (nav) {
        const dst = path.join(D, 'maps', p.map + '.nav');
        if (!fs.existsSync(dst)) ra.push(dst);
        fs.mkdirSync(path.dirname(dst), { recursive: true });
        this.backup.protect(dst);
        fs.copyFileSync(nav, dst);
      }
      this.status('Bots use CSGOBetterBots (grenade lineups, smarter aim and decisions)' + (nav ? ' and an improved navigation mesh for ' + p.map : '') + '.');
      return false;
    }
    // CS2: CS2-Bot-Improver (BotAI, BotState, BotBuy, BotAimImprover, NadeSystem, BotController, BotVision)
    if (p.game === 'cs2' && want.cs2 && this.metamod) {
      // CS2-Bot-Improver hooks into CS2 by signatures, so every CS2 update can break it until its author ships a new release
      // (it then crashes CS2 while the map loads). Before the match: if a newer release is out, it's downloaded first.
      try {
        const cur = st.cs2pack;
        if (cur && cur.ok) {
          const L = await BotPlugins.latestTag('cs2pack');
          if (L && L.tag && cur.tag && L.tag !== cur.tag) {
            this.status(`Updating CS2-Bot-Improver ${cur.tag} → ${L.tag} (new releases follow CS2 updates; the old one can crash the game)…`);
            await BotPlugins.install(this.opts.userData, 'cs2pack', (m) => this.status(m));
            st = BotPlugins.status(this.opts.userData);
            this.packUpdated = L.tag;
          }
        }
      } catch (e) {
        this.status('Could not check for a newer CS2-Bot-Improver (' + e.message + '). Using the one you have.');
      }
    }
    if (p.game === 'cs2' && want.cs2) {
      const k = st.cs2pack,
        o = want.cs2,
        css = path.join(D, 'addons', 'counterstrikesharp');
      if (!this.metamod) {
        this.status('CS2-Bot-Improver skipped: CS2 is in safe mode (no Metamod).');
        return false;
      }
      if (!k || !k.ok) {
        this.status('CS2-Bot-Improver is on, but not installed (Settings → Smarter bots).');
        return false;
      }
      if (!fs.existsSync(css)) {
        this.status('CS2-Bot-Improver skipped: CounterStrikeSharp is not in this LIGA plugin package.');
        return false;
      }
      // its plugins are built for its own Metamod (with KHook) and CounterStrikeSharp (.NET 10): LIGA's older ones crash
      // or freeze CS2 with them, so the pack brings its own for the match (LIGA's come back afterwards)
      if (!fs.existsSync(path.join(k.dir, 'addons', 'metamod', 'bin', 'win64', 'metamod.2.cs2.dll')) || !fs.existsSync(path.join(k.dir, 'addons', 'counterstrikesharp', 'dotnet'))) {
        this.status('CS2-Bot-Improver skipped: press Update next to it in Settings → Smarter bots. It needs its own Metamod and CounterStrikeSharp, which older downloads left out.');
        return false;
      }
      this.status('Putting CS2-Bot-Improver in (with its own Metamod and CounterStrikeSharp)…');
      // Lite: without the two native Metamod plugins (BotController, BotVision) and the plugins that need them. They hook
      // into CS2's code by signatures, so after a CS2 update they can freeze it while the map loads.
      const NATIVE = /^addons\/(BotController|BotVision)\/|^addons\/metamod\/(BotController|BotVision)\.vdf$|^addons\/counterstrikesharp\/(plugins\/(BotState|BotAimImprover|BotControllerImpl)|shared\/BotControllerApi)(\/|$)/;
      {
        const t0 = Date.now(),
          r = await overlayTree(k.dir, D, this.backup, ra, (r) => (!o.skins && r.startsWith('addons/counterstrikesharp/plugins/BotRandomizer')) || (o.lite && NATIVE.test(r)));
        this.packTag = k.tag || null;
        this.status(`CS2-Bot-Improver ${k.tag || ''} in (${r.copied} of ${r.files} files copied, ${((Date.now() - t0) / 1000).toFixed(1)} s).`);
      }
      this.packSafe(D, css);
      await this.installGuard2(css);
      this.packLite = !!o.lite;
      this.packUsed = 'cs2';
      const aim = ['head', 'mixed', 'body'].includes(o.aim) ? o.aim : 'mixed',
        nades = ['off', 'less', 'normal', 'more', 'max'].includes(o.nades) ? o.nades : 'normal';
      // Run after the map is up (the commands only exist once the plugins have loaded) and again from the match config.
      // NadeSystem throws real lineups, so the stock bots' random grenades are switched off while it runs.
      const cmds = [
        'bot_aim ' + aim,
        'bot_nades ' + nades,
        ...(nades !== 'off' ? ['bot_allow_grenades 0'] : []),
        'sv_auto_adjust_bot_difficulty 0',
        'bot_auto_vacate 0',
        'bot_auto_follow 0',
        // how far bots see follows the players' level (packLevel); strong bots see as far as the map allows, never further
        'bot_max_vision_distance_override ' + (this.botVision || -1),
        'bot_max_visible_smoke_length 50',
        'nav_pathfind_multithread 1',
      ];
      const gm = path.join(D, 'cfg', 'gamemode_competitive_server.cfg'),
        had = fs.existsSync(gm),
        old = had ? fs.readFileSync(gm, 'utf8') : '';
      if (!had && !ra.includes(gm)) ra.push(gm);
      writeProtected(gm, old.replace(/\n?\/\/ LIGA Thru Ages: CS2-Bot-Improver[\s\S]*?\/\/ end\n?/gi, '\n') + '\n// LIGA Thru Ages: CS2-Bot-Improver\n' + cmds.join('\n') + '\n// end\n', this.backup);
      fs.appendFileSync(path.join(D, g.serverConfig), '\n// LIGA Thru Ages: CS2-Bot-Improver\n' + cmds.join('\n') + '\n');
      this.status('Bots use CS2-Bot-Improver ' + (k.tag || '') + (o.lite ? ' Lite (BotAI, BotBuy, NadeSystem)' : '') + ' (aim: ' + aim + ', grenades: ' + nades + (o.skins ? ', skins on' : '') + ').');
      return true;
    }
    return false;
  }

  launchArgs(ip) {
    const p = this.p,
      g = this.g,
      user = String(p.launchArgs || '').split(/\s+/).filter(Boolean);
    switch (p.game) {
      case 'cs16':
      case 'czero':
        return ['-game', g.gamedir, '-insecure', '-dll', 'addons/metamod/dlls/metamod.dll', '-beta', ...(p.game === 'cs16' ? ['-bots'] : []), '+localinfo', 'mm_gamedll', 'dlls/liga.dll',
          '+ip', ip, '+maxplayers', '12', '+map', p.map, '+logaddress', ip, String(LOG_PORT), ...user];
      case 'css':
        return ['-game', g.gamedir, '-usercon', '-insecure', '-novid', '+ip', ip, '+map', p.map, '+maxplayers', '12', '+logaddress_add', ip + ':' + LOG_PORT, ...user];
      case 'csgo':
        return ['-applaunch', String(g.appid), '-insecure', '+map', p.map, '+game_mode', '1', '+ip', ip, '-novid', '-usercon', '-maxplayers_override', '12',
          '+exec', g.serverConfig, '+logaddress_add', ip + ':' + LOG_PORT, ...user];
      case 'cs2':
        return ['+map', p.map, '+game_mode', '1', '+ip', ip, '-novid', '-usercon', '-insecure', '-maxplayers_override', '12', '+exec', g.serverConfig,
          '+logaddress_add_http', 'http://' + ip + ':' + LOG_PORT, ...user];
    }
    return [];
  }

  /** Runs the whole match. Resolves with { ok, text, gameOver, error }. */
  async run() {
    this.startedAt = Date.now();
    try {
      {
        const t0 = Date.now();
        await this.prepare();
        this.status(`Game folder ready in ${((Date.now() - t0) / 1000).toFixed(1)} s. Starting ${this.g.label}…`);
      }
      const ip = this.p.bindIp || localIP();
      this.ip = ip;
      this.receiver = new LogReceiver(ip, { port: LOG_PORT, udp: this.g.udp });
      try {
        await this.receiver.start();
      } catch (e) {
        throw new Error('Could not listen for game logs on ' + ip + ':' + LOG_PORT + ' (' + e.message + '). Is LIGA or another copy of this app running?');
      }

      let gameOver = null,
        connected = false,
        rounds = 0;
      const cont = this.p.cont ? new ContTracker(this.p.cont, this.p.bots, this.p.game) : null;
      this.contT = cont;
      // 1.6, CZ and Source: the game's scoreboard restarts from 0 at halftime, so the real score is followed here
      const score =
        cont ||
        (PLUGIN_HALVES.has(this.p.game)
          ? new ContTracker({ a: 0, b: 0, mr: +this.p.maxRounds || 30, ot: +this.p.otRounds || 0, aTeam: 't', aName: (this.p.t && this.p.t.name) || 'T', bName: (this.p.ct && this.p.ct.name) || 'CT' }, this.p.bots, this.p.game)
          : null);
      if (score && PLUGIN_HALVES.has(this.p.game)) {
        score.pmr = +this.p.maxRounds || score.c.mr;
        score.pot = +this.p.otRounds || 0;
      }
      if (this.p.cont && this.p.cont.restore) this.watchRestore();
      const done = new Promise((resolve) => {
        this.finish = resolve;
      });
      this.receiver.on('line', (line) => {
        this.lines.push(line);
        if (!this.liveAt && /World triggered "(?:Round_Start|Match_Start)"/.test(line)) this.liveAt = Date.now();
        if (this.p.game === 'cs2' || this.p.game === 'csgo') this.buyWatch(line);
        // the app window gets every line too, in batches (broadcast overlay: live stats and milestones)
        (this.lbuf = this.lbuf || []).push(line);
        if (!this.lflush)
          this.lflush = setTimeout(() => {
            this.lflush = null;
            const b = this.lbuf;
            this.lbuf = [];
            if (b.length) this.emit('lines', b);
          }, 600);
        if (!connected) {
          connected = true;
          if (this.lateBots && this.lateBots.length) this.staggerJoin();
          this.status(this.metamod === false && this.p.game === 'cs2' ? 'Connected to the game. The match goes live after the warmup.' : 'Connected to the game. Type .ready in chat to go live (you are spectating).');
          if (this.metamod === false && this.p.game === 'cs2')
            sleep(30000).then(() => {
              if (this.finish && !this.botsSeen) this.status('No bots have joined yet. Open the console (~) in CS2 and type: exec liga-start');
            });
        }
        if (/<BOT>/.test(line) && /entered the game|joined team/.test(line)) this.botsSeen = true;
        // you joined a team: on your side, lift the side lock; anywhere else, say so
        if (this.humanLock && !this.humanFree && !/<BOT>/.test(line)) {
          const hj = line.match(/"(?:.*?)<-?\d+><([^>]*)><[^>]*>" joined team "([^"]+)"/) || line.match(/"(?:.*?)<-?\d+><([^>]*)>(?:<[^>]*>)?" switched (?:from )?team (?:from )?<[^>]*> to <([^>]*)>/);
          if (hj && !/^BOT$/i.test(hj[1])) {
            const side = /^CT$/i.test(hj[2]) ? 'ct' : /^(TERRORIST|T)$/i.test(hj[2]) ? 't' : null;
            if (side === this.humanLock) {
              this.humanFree = true;
              sleep(3000).then(() => this.finish && Rcon.humanTeam(this.p.game, this.ip, +this.p.hostport || 27015, RCON_PASSWORD, 'any').catch(() => {}));
            } else if (side) this.status('You joined the wrong side. Press M and pick ' + (this.humanLock === 'ct' ? 'Counter-Terrorists' : 'Terrorists') + ': that is your team this map.');
          }
        }
        const r = line.match(/Team "(CT|TERRORIST)" triggered "[^"]+" \(CT "(\d+)"\) \(T "(\d+)"\)/);
        const cr = score && !gameOver ? score.line(line) : null;
        if (cr && cr.swapped) this.fixSwappedResume();
        if (cr && cr.halftime) {
          const c = score.c;
          this.status(
            'Sides switch at ' + c.aName + ' ' + cr.A + ' – ' + cr.B + ' ' + c.bName + '. The game\'s scoreboard starts again from 0, but the real score and every player\'s stats are kept (type .score in chat to see it). Type .ready to go live.',
          );
        } else if (cr && cr.resumed) this.status('Live again: ' + score.c.aName + ' ' + cr.A + ' – ' + cr.B + ' ' + score.c.bName + '.');
        if (cr && cr.A != null) this.emit('live', { ...score.snapshot(), aName: score.c.aName, bName: score.c.bName, pre: { a: score.c.a, b: score.c.b }, held: !!score.held });
        if (r) {
          rounds++;
          if (cr && cr.halftime);
          else if (cr && cr.A != null && !cont) this.status('Round ' + score.n + ' · ' + score.c.aName + ' ' + cr.A + ' – ' + cr.B + ' ' + score.c.bName);
          else if (cr && cr.A != null) {
            const c = this.p.cont;
            this.status(c.aName + ' ' + cr.A + ' – ' + cr.B + ' ' + c.bName + ' (' + c.a + '–' + c.b + ' before + ' + (cr.A - c.a) + '–' + (cr.B - c.b) + ' in the game)');
            if (cr.won) {
              gameOver = { map: this.p.map, score: [cr.A, cr.B], combined: true };
              this.status(
                (cr.won === 'draw' ? 'The map ends in a draw, ' : (cr.won === 'A' ? c.aName : c.bName) + ' win the map ') + cr.A + '–' + cr.B + ', counting the ' + c.a + '–' + c.b + ' from before. You can close the game now.',
              );
              sleep(3000).then(() => this.finish && this.finish('gameover'));
            }
          } else if (!score) this.status('Round ' + rounds + ' · CT ' + r[2] + ' – T ' + r[3]);
        }
        const go = line.match(/Game Over:.*?(\S+)\s+score\s+(\d+):(\d+)/);
        if (go && !gameOver) {
          gameOver = { map: go[1], score: [+go[2], +go[3]] };
          this.status('Map over: ' + go[2] + ':' + go[3] + '. Collecting final stats…');
          sleep((this.g.udp && this.g.goldsrc ? 1 : GAMEOVER_DELAY) * 1000).then(() => this.finish('gameover'));
        }
      });

      const args = this.launchArgs(ip),
        started = Date.now();
      this.status('Starting ' + this.g.label + ' on ' + this.p.map + '…');
      // CS:GO (legacy) has to be started by Steam (-applaunch), or csgo.exe hands itself back to Steam and drops our options
      let exe = this.exe;
      this.viaSteam = false;
      if (args[0] === '-applaunch') {
        const steamDir = await Steam.discoverSteamPath().catch(() => null);
        const steamExe = steamDir && path.join(steamDir, 'steam.exe');
        if (steamExe && fs.existsSync(steamExe)) {
          exe = steamExe;
          this.viaSteam = true;
        } else args.splice(0, 2); // no Steam found: start the game directly, without the Steam-only option
      }
      this.proc = spawn(exe, args, { cwd: this.viaSteam ? path.dirname(exe) : path.join(this.root, this.g.base), detached: false, windowsHide: false });
      this.proc.on('error', (e) => {
        this.spawnError = e.message;
        this.status('Could not start the game: ' + e.message);
        this.finish('error');
      });
      this.proc.on('close', () => this.watchExit());
      // 1.6 and CZ: LIGA's plugin sends the app nothing until the match is live, so say what to do while it's quiet
      if (PLUGIN_HALVES.has(this.p.game))
        sleep(25000).then(() => {
          if (this.finish && !connected) this.status('Waiting for the match to go live: type .ready in the game\'s chat. The app hears nothing from the game until then.');
        });

      // CS:GO and Source/CS2: the game is open but nothing has come back from it. It almost always means it opened without
      // the app's setup (no map from the app, so no LIGA plugins, no bots, no skins): Steam asked about the launch options and
      // they were turned down, or the game was already open. Rarely, Windows Firewall blocks the game's log to the app (then
      // the bots are there). Say so, instead of waiting quietly.
      const loadMs = this.loadMs();
      if (!PLUGIN_HALVES.has(this.p.game) && !this.packUsed)
        sleep(loadMs).then(async () => {
          if (!this.finish || connected) return;
          const open = await Steam.isRunning(this.exe).catch(() => false);
          if (!open || !this.finish || connected) return;
          const exe = path.basename(this.exe || '');
          this.status(
            this.g.label + ' is open, but nothing has come back from it in ' + this.loadLabel() + '. If you are at the main menu, or on a map with no bots, the game opened without the app\'s setup (no LIGA plugins, no bots, no skins). ' +
              (this.viaSteam ? 'That happens when Steam asks about launch options and they are not allowed, or when CS:GO was already open. ' : 'That happens when the game was already open in the background. ') +
              'Close the game completely (end ' + exe + ' in Task Manager if it hangs), then press Play again' + (this.viaSteam ? ' and, if Steam asks about the launch options, allow them' : '') +
              '. If the bots are there and only the app is waiting, Windows Firewall is blocking the game from talking to the app: allow LIGA Thru Ages through it (Windows Security → Firewall → Allow an app).',
          );
        });

      // a bot pack can freeze CS2 on the loading screen: it never closes by itself, so say what to do
      if (this.packUsed)
        sleep(loadMs).then(() => {
          if (this.finish && !connected)
            this.status('CS2 still hasn\'t finished loading after ' + this.loadLabel() + '. If it\'s frozen on the loading screen (CS2-Bot-Improver can cause that after a CS2 update), end cs2.exe in Task Manager: the app then starts the match again without it and steps it down (Full → Lite → off). If it\'s still loading, just wait; you can give it more time in Settings.');
        });
      const why = await done;
      return {
        // the game closed before it ever reached the map: a crash while loading (or a freeze you ended, with a bot pack in)
        loadCrash: why === 'exited' && !connected && (Date.now() - started < Math.max(4 * 60 * 1000, loadMs + 60000) || !!this.packUsed),
        packLite: !!this.packLite,
        metamod: !!this.metamod,
        pack: this.packUsed || null,
        packTag: this.packTag || null,
        packUpdated: this.packUpdated || null,
        packCrash: !!this.packUsed && why === 'exited' && !gameOver,
        ok: why === 'gameover',
        text: this.logText(),
        gameOver,
        error:
          why === 'gameover'
            ? null
            : why === 'aborted'
              ? 'Stopped before the map ended.'
              : why === 'exited'
                ? 'The game closed before the map ended.'
                : 'The game could not be started' + (this.spawnError ? ' (' + this.spawnError + ')' : '') + '.',
      };
    } catch (e) {
      return { ok: false, text: this.logText(), gameOver: null, error: e.message };
    } finally {
      this.cleanup();
    }
  }

  /** How long the game may take to open and load the map before the app says it looks stuck (Settings → load time). */
  loadMs() {
    const s = +this.p.loadWait;
    return Math.max(60, Math.min(1800, isFinite(s) && s > 0 ? s : 180)) * 1000;
  }
  loadLabel() {
    const m = Math.round(this.loadMs() / 60000);
    return m + ' minute' + (m === 1 ? '' : 's');
  }

  /** Some launchers hand off to Steam and exit at once, so watch the real game process. */
  async watchExit() {
    // started through Steam: steam.exe returns at once and the game shows up a little later, so give it time to appear
    // (on a slow PC that can take a while: as long as the load time set in Settings)
    const t0 = Date.now(),
      appear = Math.max(120000, this.loadMs());
    let seen = false,
      miss = 0;
    for (;;) {
      await sleep(4000);
      if (!this.finish) return;
      const running = await Steam.isRunning(this.exe).catch(() => true);
      if (running) {
        seen = true;
        miss = 0;
        continue;
      }
      if (this.viaSteam && !seen && Date.now() - t0 < appear) continue;
      // a busy PC can miss the game in one process check: it has to be gone twice in a row
      if (++miss < 2) continue;
      await sleep(2000);
      this.finish && this.finish('exited');
      return;
    }
  }

  /** The rest of the lineup connects one by one: a few seconds apart, now and then someone slower. If RCON can't reach the
   *  game, the status says how to bring them in by hand (exec liga-late). */
  async staggerJoin() {
    const L = this.lateBots.slice(),
      total = (this.p.bots || []).length + (this.p.spectate ? 0 : +this.p.humanCount || 1);
    this.lateBots = [];
    let inn = total - L.length,
      fails = 0;
    const cmd = this.g.botCommand.startsWith('cfg/') ? 'exec liga-late' : 'exec liga-late.cfg';
    await sleep(2500 + Math.random() * 3000);
    for (let i = 0; i < L.length; i++) {
      if (!this.finish || this.aborted) return;
      try {
        await Rcon.addBots(this.p.game, this.ip, +this.p.hostport || 27015, RCON_PASSWORD, [L[i]]);
        fails = 0;
        inn++;
        this.status(inn >= total ? 'Everyone has connected. Type .ready in chat when you are set.' : 'Players connecting: ' + inn + '/' + total + '. Wait for the full lobby before you type .ready.');
      } catch (e) {
        if (++fails < 3) {
          i--;
          await sleep(2000);
          continue;
        }
        this.status('The other players could not be brought in one by one (' + e.message + '). Open the console (~) and type: ' + cmd);
        return;
      }
      if (i < L.length - 1) await sleep(Math.random() < 0.15 ? 9000 + Math.random() * 9000 : 2000 + Math.random() * 5500);
    }
  }

  /** Puts lines in the game's chat over RCON (live scores from the other matches). After three failures in a row it says
   *  so once in the launcher's status, and stops trying for this match. */
  async say(lines) {
    if (!this.ip || this.sayOff || this.aborted) return { ok: false };
    try {
      await Rcon.say(this.p.game, this.ip, +this.p.hostport || 27015, RCON_PASSWORD, lines);
      this.sayFail = 0;
      return { ok: true };
    } catch (e) {
      this.sayFail = (this.sayFail || 0) + 1;
      if (this.sayFail >= 3) {
        this.sayOff = true;
        this.status('Live scores from the other matches can\'t reach the game chat (' + e.message + '), so they stay on the broadcast overlay for this match.');
      }
      return { ok: false, error: e.message };
    }
  }

  async abort(kill) {
    this.aborted = true;
    if (kill) spawn('taskkill', ['/IM', path.basename(this.exe || ''), '/F'], { windowsHide: true });
    this.finish && this.finish('aborted');
  }

  /** The collected log, headed by the game it came from (the app reads halves differently in 1.6, CZ and Source). */
  logText() {
    return (this.p && this.p.game ? 'CSLM game "' + this.p.game + '"\n' : '') + this.lines.join('\n');
  }

  cleanup() {
    const f = this.finish;
    this.finish = null;
    if (f) f('cleanup');
    if (this.receiver) this.receiver.stop();
    this.status('Restoring your original game files…');
    this.backup.restore((m) => this.status(m));
    for (const f of this.removeAfter || [])
      try {
        forceRm(f);
      } catch (_) {
        /* ignore */
      }
    this.removeAfter = [];
  }
}

/** Restores files left over from a crashed run. Call at app start. */
function restoreLeftovers(userData, log) {
  const b = new Backup(path.join(userData, 'restore-manifest.json'));
  b.drop((x) => packBackup(x, userData), () => {});
  b.restore(log);
}
/** Folders and files that only bot packs put in a game: nothing of the game's or LIGA's lives there, so a "backup" of one
 *  is always a leftover of ours and must never be copied back. */
const PACK_ONLY = /[\\/]addons[\\/](BotController|BotVision|BotHider|yapb)([\\/]|$)|[\\/]addons[\\/]metamod[\\/](BotController|BotVision|BotHider|RayTrace)\.vdf$|[\\/]counterstrikesharp[\\/](plugins[\\/](Bot[A-Za-z]*|NadeSystem|RoundDamageRecap)|shared[\\/](0Harmony|BotControllerApi|BotHiderApi))([\\/]|$)|[\\/]sourcemod[\\/](plugins[\\/](bot_stuff|bot_steamids|eitems|navmesh|botmimic)\.smx|data[\\/]botmimic[\\/])/i;
/** A backup entry that is really one of our own bot-pack files (pack-only path, or identical to a downloaded pack file). */
function packBackup(x, userData) {
  if (!x || !x.bak) return false;
  if (PACK_ONLY.test(x.target)) return true;
  if (!fs.existsSync(x.bak)) return false;
  let packs = [];
  try {
    packs = Object.values(BotPlugins.status(userData)).filter((v) => v && v.dir && v.kind !== 'plugin').map((v) => v.dir);
  } catch (_) {}
  // match on the path below the game folder (addons/…, maps/…)
  const m = String(x.target).replace(/\\/g, '/').match(/\/((?:addons|maps|cfg)\/.+)$/);
  return !!m && packs.some((d) => fs.existsSync(path.join(d, m[1])) && sameFile(path.join(d, m[1]), x.bak));
}

module.exports = { resetSdkCheck, Match, restoreLeftovers, localIP, ContTracker, mapDecided, kvParse, kvStr, buildRestore, purgePackLeftovers, overlayTree };
