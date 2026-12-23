'use strict';
/**
 * The fan hub: a small web page that friends open in a browser (on the same network, over Tailscale/Radmin/ZeroTier,
 * or with a forwarded port) to follow the world and play along: the rankings with tiers, team rosters and ratings,
 * results, and the matches coming up, where they bet fake money and make pick'em picks.
 *
 * The page never changes the world itself. Each action (join, bet, pick, look up an account) is checked here for its
 * shape, then handed to the app, which owns the money and the picks and answers yes or no. A PIN never leaves this
 * file: it is hashed here with the name, and the app only ever sees and stores that hash.
 */
const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { EventEmitter } = require('node:events');

const DEFAULT_FAN_PORT = 27470;
const MAX_BODY = 2048;
const ANSWER_MS = 6000;

const NAME_RE = /^[A-Za-z0-9 _.\-]{2,20}$/;
const PIN_RE = /^\d{4,8}$/;
const MID_RE = /^[A-Za-z0-9_\-]{1,40}\|[A-Za-z0-9_\-]{1,40}$/;

/** The hash the app stores for a fan's PIN (salted with the hub's name and the account name). */
function pinHash(key, pin) {
  return crypto.createHash('sha256').update('liga-thru-ages/fan/1|' + key + '|' + pin).digest('hex');
}

/** Checks the shape of an action from the page. Returns the clean action for the app, or {error}. */
function cleanAct(b) {
  if (!b || typeof b !== 'object') return { error: 'Bad request.' };
  const type = String(b.type || '');
  if (!['join', 'me', 'bet', 'pick'].includes(type)) return { error: 'Unknown action.' };
  const name = String(b.name || '').trim().replace(/\s+/g, ' ');
  if (!NAME_RE.test(name)) return { error: 'Names are 2 to 20 letters, numbers, spaces, dots, dashes or underscores.' };
  const pin = String(b.pin || '');
  if (!PIN_RE.test(pin)) return { error: 'The PIN is 4 to 8 digits.' };
  const key = name.toLowerCase();
  const out = { type, name, key, ph: pinHash(key, pin) };
  if (type === 'bet' || type === 'pick') {
    const mid = String(b.mid || '');
    if (!MID_RE.test(mid)) return { error: 'Unknown match.' };
    const side = String(b.side || '');
    if (side !== 'a' && side !== 'b') return { error: 'Pick a team.' };
    out.mid = mid;
    out.side = side;
  }
  if (type === 'bet') {
    const stake = Math.floor(+b.stake);
    if (!Number.isFinite(stake) || stake < 1 || stake > 1e7) return { error: 'Stake a whole number of credits.' };
    out.stake = stake;
  }
  return out;
}

class FanHub extends EventEmitter {
  constructor(opts = {}) {
    super();
    this.flagDir = opts.flagDir || null;
    this.page = opts.page || null; // () => html (read fresh, so an update shows without a restart)
    this.data = null;
    this.server = null;
    this.port = null;
    this.wait = new Map(); // rid -> {res, timer}
    this.seq = 0;
    this.hits = new Map(); // ip -> [times]
  }
  setData(d) {
    this.data = d || null;
  }
  /** The app's answer to an action. */
  reply(rid, res) {
    const w = this.wait.get(rid);
    if (!w) return;
    clearTimeout(w.timer);
    this.wait.delete(rid);
    w.res(res && typeof res === 'object' ? res : { ok: false, msg: 'No answer.' });
  }
  /** At most 30 actions a minute from one address. */
  limited(ip) {
    const now = Date.now(),
      L = (this.hits.get(ip) || []).filter((t) => now - t < 60000);
    L.push(now);
    this.hits.set(ip, L);
    if (this.hits.size > 2000) this.hits.clear();
    return L.length > 30;
  }
  /** Starts (or moves) the hub, open to the network. Resolves to {ok, port} or {ok:false, error}. */
  start(port) {
    port = Math.max(1024, Math.min(65535, Math.round(+port || DEFAULT_FAN_PORT)));
    if (this.server && this.port === port) return Promise.resolve({ ok: true, port });
    this.stop();
    return new Promise((res) => {
      const srv = http.createServer((req, rsp) => {
        try {
          this.handle(req, rsp);
        } catch (e) {
          try {
            rsp.writeHead(500);
            rsp.end();
          } catch (_) {}
        }
      });
      srv.on('clientError', (e, sock) => {
        try {
          sock.destroy();
        } catch (_) {}
      });
      srv.headersTimeout = 10000;
      srv.requestTimeout = 15000;
      srv.once('error', (e) => res({ ok: false, error: e.code === 'EADDRINUSE' ? `Port ${port} is already in use. Pick another.` : e.message }));
      srv.listen(port, '0.0.0.0', () => {
        this.server = srv;
        this.port = port;
        res({ ok: true, port });
      });
    });
  }
  stop() {
    if (this.server) {
      try {
        this.server.close();
      } catch (e) {}
    }
    this.server = null;
    this.port = null;
    for (const [rid, w] of this.wait) {
      clearTimeout(w.timer);
      w.res({ ok: false, msg: 'The hub closed.' });
      this.wait.delete(rid);
    }
  }
  handle(req, rsp) {
    // a socket error (a friend closing the tab mid-answer) must never take the app down
    req.on('error', () => {});
    rsp.on('error', () => {});
    let u;
    try {
      u = new URL(req.url, 'http://x');
    } catch (e) {
      rsp.writeHead(400);
      return rsp.end();
    }
    const head = {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
    };
    const send = (code, type, body) => {
      rsp.writeHead(code, { ...head, 'Content-Type': type });
      rsp.end(body);
    };
    if (req.method === 'GET' && (u.pathname === '/' || u.pathname === '/index.html')) {
      let html = '<p>Not ready.</p>';
      try {
        html = this.page ? this.page() : html;
      } catch (e) {}
      rsp.writeHead(200, {
        ...head,
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'",
      });
      return rsp.end(html);
    }
    if (req.method === 'GET' && u.pathname === '/world.json') return send(200, 'application/json', JSON.stringify(this.data || { off: true }));
    const fm = /^\/flags\/([a-z]{2,3})\.svg$/.exec(u.pathname);
    if (req.method === 'GET' && fm && this.flagDir)
      return fs.readFile(path.join(this.flagDir, fm[1] + '.svg'), (err, buf) => (err ? send(404, 'text/plain', 'Not found') : send(200, 'image/svg+xml', buf)));
    if (req.method === 'POST' && u.pathname === '/api/act') {
      const ip = String(req.socket.remoteAddress || '');
      if (this.limited(ip)) return send(429, 'application/json', JSON.stringify({ ok: false, msg: 'Slow down a little.' }));
      let body = '',
        big = false;
      req.setEncoding('utf8');
      req.on('data', (c) => {
        if (big) return;
        body += c;
        if (body.length > MAX_BODY) {
          big = true;
          body = '';
          // answer and drain the rest (cutting the socket mid-request makes the browser report a network error)
          rsp.writeHead(413, { ...head, 'Content-Type': 'application/json', Connection: 'close' });
          rsp.end(JSON.stringify({ ok: false, msg: 'Too big.' }));
        }
      });
      req.on('end', () => {
        if (big) return;
        let b = null;
        try {
          b = JSON.parse(body);
        } catch (e) {}
        const a = cleanAct(b);
        if (a.error) return send(400, 'application/json', JSON.stringify({ ok: false, msg: a.error }));
        if (this.wait.size >= 50) return send(503, 'application/json', JSON.stringify({ ok: false, msg: 'Busy, try again.' }));
        const rid = ++this.seq;
        new Promise((res) => {
          const timer = setTimeout(() => {
            this.wait.delete(rid);
            res({ ok: false, msg: "The game didn't answer. Is it open on the world?" });
          }, ANSWER_MS);
          this.wait.set(rid, { res, timer });
          this.emit('act', { rid, ...a });
        }).then((r) => {
          if (!rsp.writableEnded && !rsp.destroyed) send(200, 'application/json', JSON.stringify(r));
        });
      });
      return;
    }
    send(404, 'text/plain', 'Not found');
  }
}

module.exports = { FanHub, DEFAULT_FAN_PORT, cleanAct, pinHash };
