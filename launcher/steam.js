/**
 * Steam and game install discovery (Windows).
 * Ported from LIGA Esports Manager (src/backend/lib/game.ts, vdf.ts).
 */
const fs = require('node:fs');
const path = require('node:path');
const util = require('node:util');
const { exec: execCb } = require('node:child_process');
const { GAMES } = require('./games');

const exec = util.promisify(execCb);

/** Minimal Valve KeyValues (VDF) text parser: enough for libraryfolders.vdf. */
function parseVDF(text) {
  const tokens = [];
  const re = /"((?:\\.|[^"\\])*)"|([{}])|\/\/[^\n]*/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[1] !== undefined) tokens.push({ s: m[1].replace(/\\\\/g, '\\').replace(/\\"/g, '"') });
    else if (m[2]) tokens.push({ b: m[2] });
  }
  let i = 0;
  const obj = () => {
    const out = {};
    while (i < tokens.length) {
      const t = tokens[i++];
      if (t.b === '}') return out;
      if (t.s === undefined) continue;
      const next = tokens[i++];
      if (!next) break;
      out[t.s] = next.b === '{' ? obj() : next.s;
    }
    return out;
  };
  return obj();
}

async function regQuery(key, value) {
  try {
    const { stdout } = await exec(`reg query "${key}" /v ${value}`);
    const m = stdout.match(new RegExp(value + '\\s+REG_SZ\\s+(.*)'));
    return m ? m[1].trim() : null;
  } catch (_) {
    return null;
  }
}

async function discoverSteamPath() {
  const candidates = [
    await regQuery('HKLM\\SOFTWARE\\WOW6432Node\\Valve\\Steam', 'InstallPath'),
    await regQuery('HKLM\\SOFTWARE\\Valve\\Steam', 'InstallPath'),
    await regQuery('HKCU\\Software\\Valve\\Steam', 'SteamPath'),
    'C:\\Program Files (x86)\\Steam',
  ].filter(Boolean);
  for (const c of candidates) {
    const p = path.normalize(c);
    if (fs.existsSync(path.join(p, 'steamapps'))) return p;
  }
  return null;
}

/**
 * Returns the Steam library root that holds the game, e.g. "D:\\SteamLibrary".
 * The game itself lives under <root>/<GAMES[id].base>.
 */
async function discoverGameRoot(id) {
  const g = GAMES[id];
  if (!g) throw new Error('Unknown game ' + id);
  const steam = await discoverSteamPath();
  if (!steam) throw new Error('Steam was not found on this PC.');
  const roots = [steam];
  try {
    const vdf = parseVDF(fs.readFileSync(path.join(steam, 'steamapps', 'libraryfolders.vdf'), 'utf8'));
    const lf = vdf.libraryfolders || vdf.LibraryFolders || {};
    for (const k of Object.keys(lf)) {
      const f = lf[k];
      if (f && typeof f === 'object') {
        if (f.apps && Object.keys(f.apps).includes(String(g.appid)) && f.path) return path.normalize(f.path);
        if (f.path) roots.push(path.normalize(f.path));
      } else if (typeof f === 'string' && /^\d+$/.test(k)) roots.push(path.normalize(f));
    }
  } catch (_) {
    /* fall through to probing */
  }
  for (const r of roots) if (fs.existsSync(gameExe(id, r))) return r;
  throw new Error(g.label + ' was not found in your Steam libraries.');
}

function gameDir(id, root) {
  const g = GAMES[id];
  return path.join(root, g.base, g.gamedir);
}
function gameExe(id, root) {
  const g = GAMES[id];
  return path.join(root, g.base, g.exe);
}
/**
 * Accepts either a Steam library root or the game's own folder (or its exe's folder)
 * and returns the Steam library root, or null.
 */
function resolveRoot(id, input) {
  if (!input) return null;
  let p = path.normalize(String(input).trim().replace(/^"|"$/g, ''));
  for (let i = 0; i < 6 && p; i++) {
    if (fs.existsSync(gameExe(id, p))) return p;
    const up = path.dirname(p);
    if (up === p) break;
    p = up;
  }
  return null;
}
function checkRoot(id, input) {
  if (!input) return { ok: false, reason: 'Not set' };
  const root = resolveRoot(id, input);
  if (root) return { ok: true, root, reason: path.join(root, GAMES[id].base) };
  return { ok: false, reason: 'Game not found from ' + input };
}
function checkRootStrict(id, root) {
  if (!root) return { ok: false, reason: 'Not set' };
  if (!fs.existsSync(gameExe(id, root))) return { ok: false, reason: 'Game not found at ' + path.join(root, GAMES[id].base) };
  return { ok: true, reason: path.join(root, GAMES[id].base) };
}

async function isRunning(exeName) {
  try {
    const { stdout } = await exec('tasklist');
    return stdout.toLowerCase().includes(path.basename(exeName).toLowerCase());
  } catch (_) {
    return false;
  }
}

module.exports = { parseVDF, discoverSteamPath, discoverGameRoot, gameDir, gameExe, resolveRoot, checkRoot, checkRootStrict, isRunning };
