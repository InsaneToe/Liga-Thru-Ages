/**
 * Discord Rich Presence over Discord's local IPC socket (no package needed). Discord shows "Playing LIGA Thru Ages"
 * with two lines under it, set by the page: the year and era when you're in the world, the score line when you're in a
 * match (FACEIT or ESEA pug, or the two teams of an official match).
 *
 * Protocol: frames of [op uint32 LE][length uint32 LE][JSON]. op 0 = handshake {v:1, client_id}, op 1 = frame
 * (commands and events), op 2 = close, op 3 = ping, op 4 = pong. After the READY event, SET_ACTIVITY sets what shows.
 * Discord allows about 5 activity updates per 20 seconds, so updates are coalesced to one every 4 seconds at most.
 */
const net = require('node:net');
const path = require('node:path');
const crypto = require('node:crypto');

function ipcPath(i) {
  if (process.platform === 'win32') return '\\\\?\\pipe\\discord-ipc-' + i;
  const base = process.env.XDG_RUNTIME_DIR || process.env.TMPDIR || process.env.TMP || process.env.TEMP || '/tmp';
  return path.join(base.replace(/\/$/, ''), 'discord-ipc-' + i);
}
function pack(op, data) {
  const json = Buffer.from(JSON.stringify(data), 'utf8');
  const head = Buffer.alloc(8);
  head.writeUInt32LE(op, 0);
  head.writeUInt32LE(json.length, 4);
  return Buffer.concat([head, json]);
}
/** Discord rejects empty or over-long strings: 2 to 128 characters. */
const fit = (s) => {
  s = String(s == null ? '' : s).trim();
  if (!s) return undefined;
  if (s.length < 2) s = s + ' ';
  return s.length > 128 ? s.slice(0, 127) + '…' : s;
};

class DiscordPresence {
  constructor() {
    this.clientId = '';
    this.sock = null;
    this.ready = false;
    this.want = null; // the activity the page asked for (null = clear)
    this.sent = undefined;
    this.lastSend = 0;
    this.timer = null;
    this.retry = null;
    this.on = false;
  }
  /** Page call: {on, clientId, activity}. */
  set({ on, clientId, activity } = {}) {
    const id = String(clientId || '').replace(/\D/g, '');
    if (!on || !id) return this.stop(), { ok: true, connected: false };
    this.on = true;
    if (id !== this.clientId) {
      this.clientId = id;
      this.close();
    }
    this.want = activity ? this.clean(activity) : null;
    if (!this.sock && !this.retry) this.connect(0);
    this.flush();
    return { ok: true, connected: this.ready };
  }
  clean(a) {
    const out = {};
    if (fit(a.details)) out.details = fit(a.details);
    if (fit(a.state)) out.state = fit(a.state);
    if (a.start) out.timestamps = { start: Math.floor(+a.start / 1000) };
    const large = String(a.largeImage || '');
    out.assets = {};
    if (/^https:\/\//.test(large) || /^[a-z0-9_]{1,32}$/.test(large)) out.assets.large_image = large;
    if (fit(a.largeText)) out.assets.large_text = fit(a.largeText);
    if (!Object.keys(out.assets).length) delete out.assets;
    out.instance = false;
    return out;
  }
  connect(i) {
    if (!this.on || i > 9) {
      this.retry = setTimeout(() => ((this.retry = null), this.connect(0)), 20000);
      return;
    }
    const s = net.createConnection(ipcPath(i));
    let buf = Buffer.alloc(0),
      opened = false;
    s.on('connect', () => {
      opened = true;
      this.sock = s;
      s.write(pack(0, { v: 1, client_id: this.clientId }));
    });
    s.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      while (buf.length >= 8) {
        const op = buf.readUInt32LE(0),
          len = buf.readUInt32LE(4);
        if (buf.length < 8 + len) break;
        let msg = null;
        try {
          msg = JSON.parse(buf.slice(8, 8 + len).toString('utf8'));
        } catch (_) {}
        buf = buf.slice(8 + len);
        if (op === 3) s.write(pack(4, msg || {}));
        else if (op === 2) s.destroy();
        else if (msg && msg.evt === 'READY') {
          this.ready = true;
          this.sent = undefined;
          this.flush();
        }
      }
    });
    s.on('error', () => {
      if (!opened) this.connect(i + 1);
    });
    s.on('close', () => {
      if (this.sock === s) {
        this.sock = null;
        this.ready = false;
        if (this.on && !this.retry) this.retry = setTimeout(() => ((this.retry = null), this.connect(0)), 15000);
      }
    });
  }
  flush() {
    if (!this.ready || !this.sock) return;
    const key = JSON.stringify(this.want);
    if (key === this.sent) return;
    const wait = this.lastSend + 4000 - Date.now();
    if (wait > 0) {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.flush(), wait);
      return;
    }
    this.lastSend = Date.now();
    this.sent = key;
    this.sock.write(pack(1, { cmd: 'SET_ACTIVITY', args: { pid: process.pid, activity: this.want || undefined }, nonce: crypto.randomUUID() }));
  }
  close() {
    clearTimeout(this.timer);
    if (this.sock) {
      try {
        this.sock.destroy();
      } catch (_) {}
    }
    this.sock = null;
    this.ready = false;
    this.sent = undefined;
  }
  stop() {
    this.on = false;
    clearTimeout(this.retry);
    this.retry = null;
    if (this.sock && this.ready) {
      try {
        this.sock.write(pack(1, { cmd: 'SET_ACTIVITY', args: { pid: process.pid }, nonce: crypto.randomUUID() }));
      } catch (_) {}
    }
    this.close();
  }
}

module.exports = { DiscordPresence, pack, ipcPath };
