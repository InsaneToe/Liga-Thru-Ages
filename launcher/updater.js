/**
 * App updates from the GitHub releases of InsaneToe/Liga-Thru-Ages (full releases only, never pre-releases).
 * On start the app asks GitHub for the latest release; if it's newer it downloads it in the background and tells the page.
 *  - Installed copy (Setup): the new Setup runs silently over the old one (same folder, saves untouched, they live in the
 *    user data folder) when you click Restart, or by itself when you quit the app.
 *  - Portable copy: the new portable exe is saved next to the old one and started on Restart (the old file stays; you
 *    can delete it).
 *  - Running from source (npm start): only tells you.
 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');

const REPO = 'InsaneToe/Liga-Thru-Ages';
const UA = { 'User-Agent': 'liga-thru-ages-updater', Accept: 'application/vnd.github+json' };

/** -1, 0 or 1. "0.5.1-test.15" is older than "0.5.1"; numbers compare as numbers. */
function cmpVer(a, b) {
  const parse = (v) => {
    const [main, pre] = String(v).replace(/^v/, '').split('-');
    return { n: main.split('.').map((x) => +x || 0), pre: pre ? pre.split('.') : null };
  };
  const A = parse(a),
    B = parse(b);
  for (let i = 0; i < Math.max(A.n.length, B.n.length); i++) {
    const d = (A.n[i] || 0) - (B.n[i] || 0);
    if (d) return d > 0 ? 1 : -1;
  }
  if (!A.pre && !B.pre) return 0;
  if (!A.pre) return 1;
  if (!B.pre) return -1;
  for (let i = 0; i < Math.max(A.pre.length, B.pre.length); i++) {
    const x = A.pre[i],
      y = B.pre[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    const nx = +x,
      ny = +y;
    if (!isNaN(nx) && !isNaN(ny) && nx !== ny) return nx > ny ? 1 : -1;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

class Updater {
  /** app: Electron app; send(state): to the page; busy(): true while a match is running */
  constructor(app, send, busy) {
    this.app = app;
    this.send = send;
    this.busy = busy || (() => false);
    this.state = { state: 'idle', current: app.getVersion() };
    this.portable = process.env.PORTABLE_EXECUTABLE_FILE || null;
    this.kind = !app.isPackaged ? 'source' : this.portable ? 'portable' : 'installed';
    this.file = null;
    this.installing = false;
  }
  set(s) {
    this.state = { ...this.state, ...s, current: this.app.getVersion(), kind: this.kind };
    try {
      this.send(this.state);
    } catch (e) {}
  }
  async check() {
    if (this.state.state === 'downloading' || this.state.state === 'ready') return this.state;
    this.set({ state: 'checking' });
    try {
      const ac = new AbortController(),
        t = setTimeout(() => ac.abort(), 20000);
      const res = await fetch('https://api.github.com/repos/' + REPO + '/releases/latest', { headers: UA, signal: ac.signal });
      clearTimeout(t);
      if (!res.ok) throw new Error('GitHub answered ' + res.status);
      const rel = await res.json();
      const ver = String(rel.tag_name || '').replace(/^v/, '');
      if (!ver || rel.prerelease || rel.draft || cmpVer(ver, this.app.getVersion()) <= 0) {
        this.set({ state: 'latest', latest: ver || null });
        return this.state;
      }
      const want = this.kind === 'portable' ? /Portable.*\.exe$/i : /Setup.*\.exe$/i,
        asset = (rel.assets || []).find((a) => want.test(a.name));
      this.set({ state: 'available', latest: ver, url: rel.html_url, notes: String(rel.body || '').slice(0, 4000) });
      if (this.kind === 'source' || !asset || process.platform !== 'win32') return this.state;
      await this.download(asset, ver);
    } catch (e) {
      this.set({ state: 'error', error: e.message });
    }
    return this.state;
  }
  async download(asset, ver) {
    const dir = this.kind === 'portable' ? path.dirname(this.portable) : path.join(os.tmpdir(), 'liga-thru-ages-update'),
      out = path.join(dir, asset.name),
      part = out + '.part';
    fs.mkdirSync(dir, { recursive: true });
    if (fs.existsSync(out) && fs.statSync(out).size === asset.size) {
      this.file = out;
      return this.set({ state: 'ready', latest: ver, pct: 100 });
    }
    this.set({ state: 'downloading', latest: ver, pct: 0 });
    const res = await fetch(asset.browser_download_url, { headers: { 'User-Agent': UA['User-Agent'] }, redirect: 'follow' });
    if (!res.ok || !res.body) throw new Error('download failed (' + res.status + ')');
    const total = +res.headers.get('content-length') || asset.size || 0,
      fh = fs.openSync(part, 'w');
    let got = 0,
      lastPct = -1;
    try {
      for await (const chunk of res.body) {
        fs.writeSync(fh, chunk);
        got += chunk.length;
        const pct = total ? Math.floor((got / total) * 100) : 0;
        if (pct !== lastPct && pct % 5 === 0) {
          lastPct = pct;
          this.set({ state: 'downloading', pct });
        }
      }
    } finally {
      fs.closeSync(fh);
    }
    if (asset.size && got !== asset.size) {
      try {
        fs.unlinkSync(part);
      } catch (e) {}
      throw new Error('download incomplete');
    }
    fs.renameSync(part, out);
    this.file = out;
    this.set({ state: 'ready', pct: 100 });
  }
  /** relaunch: start the new version afterwards. Returns false when it can't install now. */
  install(relaunch) {
    if (this.installing || !this.file || !fs.existsSync(this.file) || this.busy()) return false;
    this.installing = true;
    try {
      if (this.kind === 'installed') {
        const args = ['/S', '--updated'];
        if (relaunch) args.push('--force-run');
        spawn(this.file, args, { detached: true, stdio: 'ignore' }).unref();
      } else if (this.kind === 'portable') {
        if (!relaunch) return (this.installing = false);
        spawn(this.file, [], { detached: true, stdio: 'ignore', cwd: path.dirname(this.file) }).unref();
      } else return (this.installing = false);
      return true;
    } catch (e) {
      this.installing = false;
      this.set({ state: 'error', error: e.message });
      return false;
    }
  }
}

module.exports = { Updater, cmpVer };
