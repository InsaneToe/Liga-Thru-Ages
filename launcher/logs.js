/**
 * Receives live server log lines from the game.
 * GoldSrc / Source / CS:GO send them over UDP (`logaddress`), CS2 over HTTP (`logaddress_add_http`).
 * Ported from LIGA Esports Manager (src/backend/lib/game-logs.ts).
 */
const dgram = require('node:dgram');
const http = require('node:http');
const { EventEmitter } = require('node:events');

class LogReceiver extends EventEmitter {
  constructor(host, { port = 27017, udp = true } = {}) {
    super();
    this.host = host;
    this.port = port;
    this.udp = udp;
    this.socket = null;
    this.server = null;
  }

  emitLines(text) {
    for (const raw of String(text).split(/\r?\n/)) {
      const line = raw.replace(/\0/g, '').trimEnd();
      if (line) this.emit('line', line);
    }
  }

  start() {
    return new Promise((resolve, reject) => {
      if (!this.udp) {
        this.server = http.createServer((req, res) => {
          let body = '';
          req.on('data', (c) => (body += c));
          req.on('end', () => {
            res.writeHead(200, { 'content-type': 'text/plain' });
            res.end('ok');
            this.emitLines(body);
          });
        });
        this.server.once('error', reject);
        this.server.listen(this.port, () => resolve());
        return;
      }
      this.socket = dgram.createSocket('udp4');
      this.socket.on('message', (data) => {
        // packets start with 0xFFFFFFFF, then "log L ..." (GoldSrc) or "RL ..." (Source)
        const s = data.toString('utf8', 4);
        this.emitLines(s);
      });
      this.socket.on('error', (e) => this.emit('error', e));
      this.socket.once('listening', () => resolve());
      try {
        this.socket.bind(this.port, this.host);
      } catch (e) {
        reject(e);
      }
    });
  }

  stop() {
    try {
      this.server && this.server.close();
    } catch (_) {}
    try {
      this.socket && this.socket.close();
    } catch (_) {}
    this.server = this.socket = null;
  }
}

module.exports = { LogReceiver };
