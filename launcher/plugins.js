/**
 * Finds or installs LIGA's plugin package (github.com/playliga/plugins, GPL-3.0):
 * per-game server configs, bot profile templates, AMX Mod X / SourceMod /
 * CounterStrikeSharp plugins, Metamod and the GoldSrc bot DLL.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const compressing = require('compressing');

const RELEASES = 'https://api.github.com/repos/playliga/plugins/releases';
const MARKERS = ['cstrike', 'cs2'];

function looksLikePlugins(dir) {
  try {
    return MARKERS.every((m) => fs.statSync(path.join(dir, m)).isDirectory());
  } catch (_) {
    return false;
  }
}

/** Searches a folder (two levels deep) for the plugin package root. */
function findRoot(dir, depth = 2) {
  if (looksLikePlugins(dir)) return dir;
  if (depth <= 0 || !fs.existsSync(dir)) return null;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const r = findRoot(path.join(dir, e.name), depth - 1);
    if (r) return r;
  }
  return null;
}

function candidates(userData) {
  const appdata = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  return [
    { dir: path.join(userData, 'plugins'), source: 'LIGA Thru Ages' },
    { dir: path.join(appdata, 'LIGA Esports Manager', 'plugins'), source: 'your LIGA Esports Manager install' },
  ];
}

function status(userData, override) {
  if (override) {
    const r = findRoot(override);
    if (r) return { ok: true, dir: r, source: 'custom folder' };
  }
  for (const c of candidates(userData)) {
    const r = findRoot(c.dir);
    if (r) return { ok: true, dir: r, source: c.source };
  }
  return { ok: false, dir: null, source: null };
}

async function install(userData, onProgress = () => {}) {
  onProgress('Checking the latest LIGA plugins release…');
  const res = await fetch(RELEASES, { headers: { 'User-Agent': 'cs-league-manager', Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error('GitHub answered ' + res.status + ' while listing releases.');
  const releases = await res.json();
  const rel = releases.find((r) => !r.draft && (r.assets || []).some((a) => /\.zip$/i.test(a.name)));
  if (!rel) throw new Error('No plugin release with a .zip was found.');
  const asset = rel.assets.find((a) => /\.zip$/i.test(a.name));

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cslm-plugins-'));
  const zipFile = path.join(tmp, asset.name);
  onProgress('Downloading ' + asset.name + ' (' + rel.tag_name + ')…');
  const dl = await fetch(asset.browser_download_url, { headers: { 'User-Agent': 'cs-league-manager' } });
  if (!dl.ok || !dl.body) throw new Error('Download failed (' + dl.status + ').');
  const total = Number(dl.headers.get('content-length')) || 0;
  const out = fs.createWriteStream(zipFile);
  const reader = dl.body.getReader();
  let got = 0,
    lastPct = -1;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    got += value.length;
    if (!out.write(Buffer.from(value))) await new Promise((r) => out.once('drain', r));
    const pct = total ? Math.floor((got / total) * 100) : -1;
    if (pct !== lastPct && pct % 5 === 0) {
      lastPct = pct;
      onProgress('Downloading… ' + pct + '%');
    }
  }
  await new Promise((r, j) => out.end((e) => (e ? j(e) : r())));

  onProgress('Extracting…');
  const ex = path.join(tmp, 'x');
  await compressing.zip.uncompress(zipFile, ex);
  const root = findRoot(ex, 3);
  if (!root) throw new Error('The release zip did not contain the expected game folders.');

  const target = path.join(userData, 'plugins');
  fs.rmSync(target, { recursive: true, force: true, maxRetries: 10, retryDelay: 400 });
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.cpSync(root, target, { recursive: true });
  fs.writeFileSync(path.join(target, '.cslm-release.json'), JSON.stringify({ tag: rel.tag_name, asset: asset.name, at: new Date().toISOString() }));
  try {
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 400 });
  } catch (_) {
    /* a leftover in the temp folder does no harm */
  }
  onProgress('LIGA plugins ' + rel.tag_name + ' installed.');
  return status(userData);
}

module.exports = { status, install, findRoot };
