/**
 * Remote console (RCON) for the game the launcher started, used to put short lines in the game's chat while you play
 * (live scores from the other matches the app is broadcasting in the background).
 *
 *  - CS:GO and CS2: the Source RCON protocol over TCP (the game is started with -usercon and rcon_password).
 *  - 1.6 and Condition Zero: the GoldSrc protocol over UDP (ask for a challenge number, then send the command with it).
 *
 * Only two things are ever sent: `say` (chat lines) and, when players join one by one, `bot_difficulty n` followed by
 * `bot_add_t|bot_add_ct "Name"`. Every value is cleaned first: no quotes, no semicolons (which would start a second command),
 * no line breaks or control characters; difficulty is a whole number 0–3 and the side is t or ct.
 */
const net = require('node:net');
const dgram = require('node:dgram');

/** Text safe to put inside  say "…"  for this engine. GoldSrc chat is shown in the game's own font: plain ASCII is safest. */
function clean(text, goldsrc) {
  let s = String(text || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[";%\\]/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, '');
  if (goldsrc) {
    s = s
      .replace(/[–—]/g, '-')
      .replace(/[·•]/g, '|')
      .replace(/[‘’]/g, "'")
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^\x20-\x7e]/g, '');
  }
  return s.replace(/\s+/g, ' ').trim().slice(0, 120);
}

/** Source RCON: authenticate, send each command, close. Resolves true when the password was accepted. */
function sourceRcon(host, port, password, cmds, timeout = 3000) {
  return new Promise((resolve, reject) => {
    const sock = net.connect({ host, port });
    let buf = Buffer.alloc(0),
      done = false,
      authed = false;
    const finish = (err, v) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      sock.destroy();
      err ? reject(err) : resolve(v);
    };
    const timer = setTimeout(() => finish(new Error('no answer from the game (timed out)')), timeout);
    const packet = (id, type, body) => {
      const b = Buffer.from(body, 'utf8'),
        p = Buffer.alloc(14 + b.length);
      p.writeInt32LE(10 + b.length, 0);
      p.writeInt32LE(id, 4);
      p.writeInt32LE(type, 8);
      b.copy(p, 12);
      return p; // the two closing zero bytes are already there (alloc fills with zeros)
    };
    sock.on('connect', () => sock.write(packet(1, 3, password)));
    sock.on('data', (d) => {
      buf = Buffer.concat([buf, d]);
      while (buf.length >= 4) {
        const size = buf.readInt32LE(0);
        if (buf.length < 4 + size) break;
        const id = buf.readInt32LE(4),
          type = buf.readInt32LE(8);
        buf = buf.subarray(4 + size);
        if (type === 2 && !authed) {
          if (id === -1) return finish(new Error('the game refused the RCON password'));
          authed = true;
          cmds.forEach((c, i) => sock.write(packet(10 + i, 2, c)));
          // give the game a moment to read them before closing
          setTimeout(() => finish(null, true), 250);
        }
      }
    });
    sock.on('error', (e) => finish(e));
    sock.on('close', () => finish(new Error('the game closed the connection')));
  });
}

/** GoldSrc RCON over UDP: challenge rcon, then one packet per command. */
function goldsrcRcon(host, port, password, cmds, timeout = 3000) {
  return new Promise((resolve, reject) => {
    const sock = dgram.createSocket('udp4'),
      head = Buffer.from([0xff, 0xff, 0xff, 0xff]);
    let done = false;
    const finish = (err, v) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        sock.close();
      } catch (e) {}
      err ? reject(err) : resolve(v);
    };
    const timer = setTimeout(() => finish(new Error('no answer from the game (timed out)')), timeout);
    sock.on('message', (msg) => {
      const m = /challenge rcon (\d+)/.exec(msg.toString('latin1'));
      if (!m) return;
      let left = cmds.length;
      if (!left) return finish(null, true);
      for (const c of cmds)
        sock.send(Buffer.concat([head, Buffer.from('rcon ' + m[1] + ' "' + password + '" ' + c + '\n', 'latin1')]), port, host, () => {
          if (--left === 0) setTimeout(() => finish(null, true), 100);
        });
    });
    sock.on('error', (e) => finish(e));
    sock.send(Buffer.concat([head, Buffer.from('challenge rcon\n', 'latin1')]), port, host);
  });
}

/** Says each line in the game's chat. */
async function say(game, host, port, password, lines) {
  const goldsrc = game === 'cs16' || game === 'czero',
    cmds = (lines || []).map((l) => clean(l, goldsrc)).filter(Boolean).map((l) => 'say "' + l + '"');
  if (!cmds.length) return true;
  return goldsrc ? goldsrcRcon(host, port, password, cmds) : sourceRcon(host, port, password, cmds);
}

/** Adds bots by name (players joining the server one by one). bots: [{ name, team: 't'|'ct', difficulty }]. */
async function addBots(game, host, port, password, bots) {
  const goldsrc = game === 'cs16' || game === 'czero',
    cmds = [];
  for (const b of bots || []) {
    const name = clean(b && b.name, goldsrc).slice(0, 31);
    if (!name) continue;
    const d = Math.max(0, Math.min(3, Math.round(+b.difficulty || 0)));
    cmds.push('bot_difficulty ' + d, (b.team === 't' ? 'bot_add_t' : 'bot_add_ct') + ' "' + name + '"');
  }
  if (!cmds.length) return true;
  return goldsrc ? goldsrcRcon(host, port, password, cmds) : sourceRcon(host, port, password, cmds);
}

/** Which side humans may join: 'ct', 't' or 'any' (nothing else is sent). */
async function humanTeam(game, host, port, password, side) {
  const goldsrc = game === 'cs16' || game === 'czero',
    v = side === 'ct' ? 'CT' : side === 't' ? 'T' : 'any';
  const cmd = goldsrc ? 'humans_join_team "' + v + '"' : 'mp_humanteam "' + v + '"';
  return goldsrc ? goldsrcRcon(host, port, password, [cmd]) : sourceRcon(host, port, password, [cmd]);
}

module.exports = { say, addBots, humanTeam, clean, sourceRcon, goldsrcRcon };
