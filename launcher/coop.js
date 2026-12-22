/**
 * Co-op networking: one app hosts, friends' apps connect to the host's IP and port.
 * Plain TCP with one JSON message per line (Node built-ins only, nothing to install).
 * League states are large, so `state` messages are deflated and sent as base64.
 */
const net = require('node:net');
const os = require('node:os');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');

const DEFAULT_PORT = 27050;
const PROTOCOL = 2;
/* The password never crosses the network: the host sends a random challenge, the guest answers with an HMAC of it keyed
   by the password, and the host checks that in constant time. */
const proof = (password, nonce) => crypto.createHmac('sha256', String(password || '')).update(String(nonce || '')).digest('hex');

/** Turns a socket into a stream of parsed messages. */
function frame(socket, onMsg) {
  let buf = '';
  socket.setEncoding('utf8');
  socket.on('data', (chunk) => {
    buf += chunk;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 1);
      if (!line.trim()) continue;
      let msg;
      try {
        msg = JSON.parse(line);
      } catch (_) {
        continue;
      }
      if (msg && msg.z) {
        try {
          msg.S = zlib.inflateSync(Buffer.from(msg.z, 'base64')).toString('utf8');
        } catch (_) {
          continue;
        }
        delete msg.z;
      }
      onMsg(msg);
    }
    if (buf.length > 64 * 1024 * 1024) buf = ''; // runaway line: drop it
  });
}
function encode(msg) {
  if (msg && typeof msg.S === 'string') {
    const { S, ...rest } = msg;
    rest.z = zlib.deflateSync(Buffer.from(S, 'utf8'), { level: 6 }).toString('base64');
    return JSON.stringify(rest) + '\n';
  }
  return JSON.stringify(msg) + '\n';
}

/** IPv4 addresses of this machine, so the host can tell friends what to connect to. */
function localAddresses() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const n of list || []) {
      // 169.254.x.x is what Windows gives an adapter that got no address (an idle or virtual adapter): nobody can reach it
      if ((n.family === 'IPv4' || n.family === 4) && !n.internal && !/^169\.254\./.test(n.address)) out.push({ name, address: n.address });
    }
  }
  return out;
}

class CoopHost extends EventEmitter {
  constructor({ port = DEFAULT_PORT, password = '', hostName = 'Host' } = {}) {
    super();
    this.port = +port || DEFAULT_PORT;
    this.password = String(password || '');
    this.hostName = hostName;
    this.clients = new Map(); // gid -> { socket, name, steam, ip }
    this.seq = 0;
  }
  start() {
    return new Promise((resolve, reject) => {
      this.server = net.createServer((socket) => this.accept(socket));
      this.server.on('error', (e) => reject(e));
      this.server.listen(this.port, '0.0.0.0', () => {
        this.server.removeAllListeners('error');
        this.server.on('error', (e) => this.emit('error', e.message));
        this.ping = setInterval(() => this.broadcast({ t: 'ping' }), 15000);
        resolve({ port: this.port, addresses: localAddresses() });
      });
    });
  }
  accept(socket) {
    socket.setNoDelay(true);
    socket.setKeepAlive(true, 10000);
    let gid = null;
    const nonce = crypto.randomBytes(24).toString('hex');
    socket.write(encode({ t: 'challenge', nonce, protocol: PROTOCOL }));
    const timer = setTimeout(() => !gid && socket.destroy(), 10000);
    frame(socket, (msg) => {
      if (!gid) {
        if (msg.t !== 'hello') return socket.destroy();
        clearTimeout(timer);
        const want = Buffer.from(proof(this.password, nonce), 'hex'),
          got = Buffer.from(/^[0-9a-f]{64}$/.test(String(msg.proof || '')) ? msg.proof : '00'.repeat(32), 'hex');
        if (this.password && !crypto.timingSafeEqual(want, got)) {
          socket.end(encode({ t: 'refused', reason: 'Wrong password.' }));
          return;
        }
        if (msg.protocol !== PROTOCOL) {
          socket.end(encode({ t: 'refused', reason: 'Different app version. Update both copies to the same version.' }));
          return;
        }
        const name = String(msg.name || 'Guest').slice(0, 24);
        if ([...this.clients.values()].some((c) => c.name.toLowerCase() === name.toLowerCase()) || name.toLowerCase() === String(this.hostName).toLowerCase()) {
          socket.end(encode({ t: 'refused', reason: 'Someone with the name "' + name + '" is already here. Pick another name.' }));
          return;
        }
        gid = 'g' + ++this.seq;
        const ip = String(socket.remoteAddress || '').replace(/^::ffff:/, '');
        this.clients.set(gid, { socket, name, steam: String(msg.steam || '').slice(0, 64), ip });
        this.emit('join', { gid, name, steam: String(msg.steam || '').slice(0, 64), ip });
        return;
      }
      this.emit('msg', { gid, msg });
    });
    const gone = () => {
      clearTimeout(timer);
      if (gid && this.clients.has(gid)) {
        const c = this.clients.get(gid);
        this.clients.delete(gid);
        this.emit('leave', { gid, name: c.name });
      }
    };
    socket.on('close', gone);
    socket.on('error', gone);
  }
  send(gid, msg) {
    const c = this.clients.get(gid);
    if (c && !c.socket.destroyed) c.socket.write(encode(msg));
  }
  broadcast(msg, except) {
    const line = encode(msg);
    for (const [gid, c] of this.clients) if (gid !== except && !c.socket.destroyed) c.socket.write(line);
  }
  kick(gid, reason) {
    const c = this.clients.get(gid);
    if (c) c.socket.end(encode({ t: 'kicked', reason: reason || 'The host removed you from the game.' }));
  }
  stop() {
    clearInterval(this.ping);
    for (const c of this.clients.values()) c.socket.end(encode({ t: 'closed', reason: 'The host stopped hosting.' }));
    this.clients.clear();
    return new Promise((r) => (this.server ? this.server.close(() => r()) : r()));
  }
}

class CoopClient extends EventEmitter {
  constructor({ ip, port = DEFAULT_PORT, name, steam, password }) {
    super();
    this.ip = String(ip || '').trim();
    this.port = +port || DEFAULT_PORT;
    this.hello = { t: 'hello', protocol: PROTOCOL, name, steam };
    this.password = String(password || '');
  }
  connect() {
    return new Promise((resolve, reject) => {
      let settled = false;
      const s = (this.socket = net.createConnection({ host: this.ip, port: this.port }));
      s.setNoDelay(true);
      s.setKeepAlive(true, 10000);
      const to = setTimeout(() => {
        if (!settled) {
          settled = true;
          s.destroy();
          reject(new Error('No answer from ' + this.ip + ':' + this.port + '. Check the IP, the port, and that the host is hosting.'));
        }
      }, 8000);
      frame(s, (msg) => {
        if (!settled) {
          if (msg.t === 'challenge') {
            if (msg.protocol !== PROTOCOL) {
              settled = true;
              clearTimeout(to);
              s.destroy();
              reject(new Error('The host runs a different version of the app. Update both copies to the same version.'));
              return;
            }
            s.write(encode({ ...this.hello, proof: proof(this.password, msg.nonce) }));
            return;
          }
          if (msg.t === 'refused') {
            settled = true;
            clearTimeout(to);
            reject(new Error(msg.reason || 'The host refused the connection.'));
            return;
          }
          if (msg.t === 'welcome') {
            settled = true;
            clearTimeout(to);
            resolve(msg);
          }
        }
        this.emit('msg', msg);
      });
      s.on('error', (e) => {
        if (!settled) {
          settled = true;
          clearTimeout(to);
          reject(new Error(e.code === 'ECONNREFUSED' ? 'Nobody is hosting at ' + this.ip + ':' + this.port + '.' : e.message));
        } else this.emit('error', e.message);
      });
      s.on('close', () => {
        if (settled) this.emit('close');
      });
    });
  }
  send(msg) {
    if (this.socket && !this.socket.destroyed) this.socket.write(encode(msg));
  }
  close() {
    if (this.socket) this.socket.end();
  }
}

module.exports = { CoopHost, CoopClient, localAddresses, DEFAULT_PORT, PROTOCOL, encode, proof };
