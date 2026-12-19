/**
 * Optional third-party plugins that make the stock bots play more like a team.
 *
 * CS2: CS2-Bot-Buy by ed0ard (AGPL-3.0, https://github.com/ed0ard/CS2-Bot-Buy), a CounterStrikeSharp plugin that
 * replaces the bots' per-bot money check with a team decision every round (full buy, force buy, eco, save), lets them
 * buy armour, kits and pistols properly and drop weapons for poor teammates. The LIGA CS2 package already runs
 * CounterStrikeSharp, so the plugin just goes into addons/counterstrikesharp/plugins for the match.
 *
 * CS2: CS2-Bullseye-Bot by ed0ard (AGPL-3.0, https://github.com/ed0ard/CS2-Bullseye-Bot), a CounterStrikeSharp plugin that
 * improves the bots' aim and lets them aim for the head (console command bot_aim head|mixed|body).
 *
 * CS2: CS2-BotAI by ed0ard (https://github.com/ed0ard/CS2-BotAI), a CounterStrikeSharp plugin that improves the built-in bot AI:
 * movement (dodging, peeking), awareness, bomb logic, no running around with a knife or grenade out, no rushing spawn first.
 *
 * Bigger packs ("kind" pack or raw), one per game, that replace or rework the stock bots:
 *
 * CS2: CS2-Bot-Improver by ed0ard (AGPL-3.0, https://github.com/ed0ard/CS2-Bot-Improver). The three plugins above plus
 * BotState (stuck fixes, field of view, spray control, bomb play), NadeSystem (real grenade lineups), BotController and
 * BotVision (Metamod plugins: bots can't see through smokes, react to bullet holes and HE). Only those parts are kept: its
 * BotHider (renames bots to real pros), its game-mode configs, bot profiles and gameinfo are left out, because LIGA's lineups,
 * rules and profiles must stay in charge.
 *
 * CS:GO (legacy): CSGOBetterBots by manicogaming (https://github.com/manicogaming/CSGOBetterBots), a SourceMod plugin set
 * (bot_stuff and what it needs) that gives the bots real grenade lineups, better aim spots and smarter decisions, plus the
 * improved navigation meshes from github.com/manicogaming/NavMeshes. It has no releases, so the files are fetched one by
 * one from the repository (the whole repository is close to 1 GB).
 *
 * Nothing is bundled: the user downloads it from GitHub from Settings, the same way as the LIGA plugins.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const compressing = require('compressing');
const { writable } = require('./files');

const KNOWN = {
  cs2: {
    repo: 'ed0ard/CS2-Bot-Buy',
    label: 'CS2-Bot-Buy',
    license: 'AGPL-3.0',
    marker: /^BotBuy\.dll$/i, // the folder that holds this file is the plugin folder
    dest: 'addons/counterstrikesharp/plugins',
    game: 'cs2',
  },
  cs2ai: {
    repo: 'ed0ard/CS2-BotAI',
    label: 'CS2-BotAI',
    license: 'see repository',
    marker: /^BotAI\.dll$/i,
    dest: 'addons/counterstrikesharp/plugins',
    game: 'cs2',
  },
  cs2aim: {
    repo: 'ed0ard/CS2-Bullseye-Bot',
    label: 'CS2-Bullseye-Bot',
    license: 'AGPL-3.0',
    marker: /^BotAimImprover\.dll$/i,
    dest: 'addons/counterstrikesharp/plugins',
    game: 'cs2',
  },
  cs2pack: {
    kind: 'pack',
    repo: 'ed0ard/CS2-Bot-Improver',
    label: 'CS2-Bot-Improver',
    license: 'AGPL-3.0',
    game: 'cs2',
    // the Windows package: each release also has CS2BotImprover_for_Linux.zip (no Windows binaries) and a rules_unchanged one
    asset: /^CS2BotImprover\.zip$/i,
    assetAlt: /^(?!.*linux).*\.zip$/i,
    check: 'addons/counterstrikesharp/plugins/BotAI/BotAI.dll',
    keep: [
      'addons/BotController',
      'addons/BotVision',
      'addons/metamod/BotController.vdf',
      'addons/metamod/BotVision.vdf',
      'addons/counterstrikesharp/shared/0Harmony',
      'addons/counterstrikesharp/shared/BotControllerApi',
      'addons/counterstrikesharp/plugins/BotAI',
      'addons/counterstrikesharp/plugins/BotAimImprover',
      'addons/counterstrikesharp/plugins/BotBuy',
      'addons/counterstrikesharp/plugins/BotState',
      'addons/counterstrikesharp/plugins/NadeSystem',
      'addons/counterstrikesharp/plugins/BotControllerImpl',
      'addons/counterstrikesharp/plugins/BotRandomizer',
      // the Metamod and CounterStrikeSharp its plugins are built for (Metamod with KHook, CounterStrikeSharp on .NET 10)
      'addons/metamod/bin/win64',
      'addons/counterstrikesharp/api',
      'addons/counterstrikesharp/bin',
      'addons/counterstrikesharp/dotnet',
      'addons/counterstrikesharp/gamedata',
      'addons/counterstrikesharp/lang',
      // an empty stand-in the pack ships to switch off the RayTrace plugin of its older versions: a RayTrace left in the game
      // folder (from an older pack or a manual install) has outdated signatures and crashes CS2 while it loads
      'addons/metamod/RayTrace.vdf',
    ],
  },
  csgobb: {
    kind: 'raw',
    repo: 'manicogaming/CSGOBetterBots',
    branch: 'master',
    label: 'CSGOBetterBots',
    license: 'GPL-3.0 (SourceMod plugins)',
    game: 'csgo',
    check: 'addons/sourcemod/plugins/bot_stuff.smx',
    files: [
      'addons/sourcemod/plugins/bot_stuff.smx',
      'addons/sourcemod/plugins/bot_steamids.smx',
      'addons/sourcemod/plugins/eitems.smx',
      'addons/sourcemod/plugins/navmesh.smx',
      'addons/sourcemod/plugins/botmimic.smx',
      'addons/sourcemod/extensions/PTaH.ext.2.csgo.dll',
      'addons/sourcemod/extensions/PTaH.autoload',
      'addons/sourcemod/extensions/rip.ext.dll',
      'addons/sourcemod/extensions/SteamIDConverter.ext.dll',
      'addons/sourcemod/gamedata/botstuff.games.txt',
      'addons/sourcemod/gamedata/botmimic.games.txt',
      'addons/sourcemod/gamedata/PTaH.games.txt',
      'addons/sourcemod/configs/bot_nades.txt',
      'addons/sourcemod/configs/eItems.json',
      'addons/sourcemod/data/items_en.json',
      'addons/sourcemod/data/bot_info.json',
    ],
    // the grenade lineups are recordings listed in bot_nades.txt ("replay" "addons/sourcemod/data/botmimic/…rec")
    replays: 'addons/sourcemod/configs/bot_nades.txt',
    navs: { repo: 'manicogaming/NavMeshes', branch: 'master', dir: 'maps', to: 'maps', ext: '.nav' },
  },
};
/** Maps that get a nav mesh (CS:GO) at install time; others are tried at match time. */
const PACK_MAPS = {
  csgobb: ['de_dust2', 'de_mirage', 'de_inferno', 'de_nuke', 'de_train', 'de_overpass', 'de_cache', 'de_cbble', 'de_vertigo', 'de_ancient', 'de_anubis', 'de_tuscan', 'de_season', 'de_lake', 'de_shortdust'],
};
const dirOf = (userData, game) => path.join(userData, 'botplugins', game);
/**
 * Deletes a folder, waiting while Windows holds files in it (a virus scanner checks freshly unpacked DLLs for a moment).
 * Temporary folders are best effort: a leftover in the temp folder does no harm.
 */
function rmDir(dir, must = false) {
  try {
    try {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 400 });
    } catch (e) {
      if (e.code !== 'EPERM' && e.code !== 'EACCES') throw e;
      writable(dir);
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 400 });
    }
    return true;
  } catch (e) {
    if (must) throw e;
    return false;
  }
}
/** The release record and the folder holding the current copy (each update goes into a new folder, see installPack). */
function release(base) {
  try {
    return JSON.parse(fs.readFileSync(path.join(base, 'release.json'), 'utf8'));
  } catch (_) {
    return null;
  }
}
const filesOf = (base) => path.join(base, (release(base) || {}).files || 'files');
/** A fresh folder for a new copy; old copies are removed when Windows allows it (never fatal). */
function freshFiles(base) {
  fs.mkdirSync(base, { recursive: true });
  const name = 'files-' + Date.now();
  fs.mkdirSync(path.join(base, name), { recursive: true });
  return name;
}
function dropOld(base, keep) {
  for (const e of fs.readdirSync(base, { withFileTypes: true })) if (e.isDirectory() && /^files/.test(e.name) && e.name !== keep) rmDir(path.join(base, e.name));
}

/** Finds the folder that contains the marker file, a few levels down. */
function findPluginDir(dir, re, depth = 4) {
  if (!fs.existsSync(dir)) return null;
  const items = fs.readdirSync(dir, { withFileTypes: true });
  if (items.some((e) => e.isFile() && re.test(e.name))) return dir;
  if (depth <= 0) return null;
  for (const e of items) {
    if (!e.isDirectory()) continue;
    const r = findPluginDir(path.join(dir, e.name), re, depth - 1);
    if (r) return r;
  }
  return null;
}

function status(userData) {
  // YaPB was offered for a while and has been dropped: its download goes (best effort)
  rmDir(path.join(userData, 'botplugins', 'yapb'));
  const out = {};
  for (const g of Object.keys(KNOWN)) {
    const base = dirOf(userData, g),
      k = KNOWN[g],
      fdir = filesOf(base),
      plug = k.kind ? (fs.existsSync(path.join(fdir, k.check)) ? fdir : null) : findPluginDir(fdir, k.marker);
    let rel = null;
    try {
      rel = JSON.parse(fs.readFileSync(path.join(base, 'release.json'), 'utf8'));
    } catch (_) {}
    const stale = g === 'cs2pack' && !!plug && !fs.existsSync(path.join(plug, 'addons', 'metamod', 'bin', 'win64', 'metamod.2.cs2.dll'));
    out[g] = { ok: !!plug, stale, dir: plug, label: k.label, license: k.license, repo: k.repo, game: k.game, kind: k.kind || 'plugin', tag: rel && rel.tag, maps: (rel && rel.maps) || [] };
  }
  return out;
}

const UA = { 'User-Agent': 'liga-thru-ages' };
const rawUrl = (repo, branch, rel) => 'https://raw.githubusercontent.com/' + repo + '/' + branch + '/' + rel.split('/').map(encodeURIComponent).join('/');
async function getBuf(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) {
    const e = new Error('GitHub answered ' + r.status + ' for ' + url);
    e.status = r.status;
    throw e;
  }
  return Buffer.from(await r.arrayBuffer());
}
/** Runs jobs a few at a time. */
async function pool(items, n, fn) {
  let i = 0;
  const run = async () => {
    while (i < items.length) {
      const x = items[i++];
      await fn(x);
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, run));
}
/** Finds the folder inside an extracted zip that holds `check` (a path relative to the game folder). */
function findRoot(dir, check, depth = 3) {
  if (fs.existsSync(path.join(dir, check))) return dir;
  if (depth <= 0 || !fs.existsSync(dir)) return null;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const r = findRoot(path.join(dir, e.name), check, depth - 1);
    if (r) return r;
  }
  return null;
}
/** Nav meshes (CS:GO) for some maps, into files/<to>. Missing ones are skipped. Returns the maps found. */
async function fetchMaps(k, files, maps, onProgress) {
  const m = k.graphs || k.navs,
    got = [];
  if (!m) return got;
  await pool(maps, 4, async (map) => {
    try {
      const buf = await getBuf(rawUrl(m.repo, m.branch, m.dir + '/' + map + m.ext));
      const out = path.join(files, m.to, map + m.ext);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, buf);
      got.push(map);
      onProgress((k.graphs ? 'Waypoints for ' : 'Navigation mesh for ') + map + '…');
    } catch (_) {
      /* not every map has one */
    }
  });
  return got.sort();
}
/** One map's graph or nav mesh, fetched at match time if it wasn't part of the install. Returns the file or null. */
async function mapFile(userData, id, map) {
  const k = KNOWN[id],
    m = k && (k.graphs || k.navs);
  if (!m || !/^[\w.-]+$/.test(map)) return null;
  const out = path.join(filesOf(dirOf(userData, id)), m.to, map + m.ext);
  if (fs.existsSync(out)) return out;
  try {
    const buf = await getBuf(rawUrl(m.repo, m.branch, m.dir + '/' + map + m.ext));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, buf);
    return out;
  } catch (_) {
    return null;
  }
}
/** Installs a pack from a release zip, keeping only the parts listed in k.keep. */
async function installPack(userData, id, k, onProgress) {
  onProgress('Checking the latest ' + k.label + ' release…');
  const res = await fetch('https://api.github.com/repos/' + k.repo + '/releases', { headers: { ...UA, Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error('GitHub answered ' + res.status + ' while listing releases.');
  const pick = (r) => (r.assets || []).find((a) => k.asset.test(a.name)) || (k.assetAlt && (r.assets || []).find((a) => k.assetAlt.test(a.name)));
  const rel = (await res.json()).find((r) => !r.draft && !r.prerelease && pick(r));
  if (!rel) throw new Error('No ' + k.label + ' release with a matching download was found.');
  const asset = pick(rel);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lta-botpack-'));
  try {
    onProgress('Downloading ' + asset.name + ' (' + rel.tag_name + ')…');
    const zipFile = path.join(tmp, 'p.zip');
    fs.writeFileSync(zipFile, await getBuf(asset.browser_download_url));
    onProgress('Extracting…');
    const ex = path.join(tmp, 'x');
    await compressing.zip.uncompress(zipFile, ex);
    const root = findRoot(ex, k.check);
    if (!root) throw new Error('The ' + k.label + ' download did not look as expected (no ' + k.check + ').');
    const base = dirOf(userData, id),
      fname = freshFiles(base),
      files = path.join(base, fname);
    for (const rel0 of k.keep) {
      const src = path.join(root, rel0);
      if (!fs.existsSync(src)) continue;
      fs.mkdirSync(path.dirname(path.join(files, rel0)), { recursive: true });
      fs.cpSync(src, path.join(files, rel0), { recursive: true });
    }
    // zips made on Windows can unpack as read-only files, and every copy would carry that into the game folder
    writable(files);
    const maps = await fetchMaps(k, files, PACK_MAPS[id] || [], onProgress);
    fs.writeFileSync(path.join(base, 'release.json'), JSON.stringify({ tag: rel.tag_name, asset: asset.name, at: new Date().toISOString(), maps, files: fname }));
    dropOld(base, fname);
    onProgress(k.label + ' ' + rel.tag_name + ' installed.');
  } finally {
    rmDir(tmp);
  }
}
/** Installs a pack that has no releases, file by file from the repository. */
async function installRaw(userData, id, k, onProgress) {
  const base = dirOf(userData, id),
    fname = freshFiles(base),
    files = path.join(base, fname);
  try {
    let list = [...k.files];
    if (k.replays) {
      onProgress('Reading the grenade lineups…');
      const txt = (await getBuf(rawUrl(k.repo, k.branch, k.replays))).toString('utf8');
      const reps = [...txt.matchAll(/"replay"\s+"([^"]+)"/g)].map((m) => m[1].replace(/\\/g, '/')).filter((r) => /^addons\/sourcemod\/data\/botmimic\/[^.][^"]*\.rec$/.test(r) && !r.includes('..'));
      list = [...new Set([...list, ...reps])];
    }
    let done = 0;
    const failed = [];
    await pool(list, 6, async (rel) => {
      try {
        const buf = await getBuf(rawUrl(k.repo, k.branch, rel));
        const out = path.join(files, rel);
        fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, buf);
      } catch (e) {
        failed.push(rel);
      }
      if (++done % 20 === 0 || done === list.length) onProgress('Downloading ' + k.label + '… ' + done + ' / ' + list.length);
    });
    const core = failed.filter((f) => k.files.includes(f));
    if (core.length) throw new Error('Could not download ' + core.join(', ') + '.');
    const maps = await fetchMaps(k, files, PACK_MAPS[id] || [], onProgress);
    fs.writeFileSync(path.join(base, 'release.json'), JSON.stringify({ tag: 'master ' + new Date().toISOString().slice(0, 10), at: new Date().toISOString(), maps, missing: failed.length, files: fname }));
    dropOld(base, fname);
    onProgress(k.label + ' installed' + (failed.length ? ' (' + failed.length + ' grenade recordings were missing)' : '') + '.');
  } catch (e) {
    rmDir(files);
    throw e;
  }
}

async function install(userData, game, onProgress = () => {}) {
  const k = KNOWN[game];
  if (!k) throw new Error('No bot plugin is known for ' + game + '.');
  if (k.kind === 'pack') {
    await installPack(userData, game, k, onProgress);
    return status(userData);
  }
  if (k.kind === 'raw') {
    await installRaw(userData, game, k, onProgress);
    return status(userData);
  }
  onProgress('Checking the latest ' + k.label + ' release…');
  const res = await fetch('https://api.github.com/repos/' + k.repo + '/releases', { headers: { 'User-Agent': 'liga-thru-ages', Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error('GitHub answered ' + res.status + ' while listing releases.');
  const rel = (await res.json()).find((r) => !r.draft && !r.prerelease && (r.assets || []).some((a) => /\.zip$/i.test(a.name)));
  if (!rel) throw new Error('No ' + k.label + ' release with a .zip was found.');
  const asset = rel.assets.find((a) => /\.zip$/i.test(a.name));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lta-botplug-'));
  try {
    const zipFile = path.join(tmp, 'p.zip');
    onProgress('Downloading ' + asset.name + ' (' + rel.tag_name + ')…');
    const dl = await fetch(asset.browser_download_url, { headers: { 'User-Agent': 'liga-thru-ages' } });
    if (!dl.ok) throw new Error('Download failed (' + dl.status + ').');
    fs.writeFileSync(zipFile, Buffer.from(await dl.arrayBuffer()));
    onProgress('Extracting…');
    const ex = path.join(tmp, 'x');
    await compressing.zip.uncompress(zipFile, ex);
    const plug = findPluginDir(ex, k.marker);
    if (!plug) throw new Error('The release zip did not contain ' + k.label + ' as expected.');
    const base = dirOf(userData, game),
      fname = freshFiles(base),
      files = path.join(base, fname);
    // CounterStrikeSharp wants plugins/<Name>/<Name>.dll, whatever the folder in the zip was called
    const dll = fs.readdirSync(plug).find((n) => k.marker.test(n));
    fs.cpSync(plug, path.join(files, dll.replace(/\.dll$/i, '')), { recursive: true });
    writable(files);
    fs.writeFileSync(path.join(base, 'release.json'), JSON.stringify({ tag: rel.tag_name, asset: asset.name, at: new Date().toISOString(), files: fname }));
    dropOld(base, fname);
    onProgress(k.label + ' ' + rel.tag_name + ' installed.');
  } finally {
    rmDir(tmp);
  }
  return status(userData);
}

function remove(userData, game) {
  rmDir(dirOf(userData, game), true);
  return status(userData);
}

/** The newest release of a pack on GitHub ({ tag } or null when GitHub can't be reached in a few seconds). */
async function latestTag(id, ms = 6000) {
  const k = KNOWN[id];
  if (!k || !k.repo) return null;
  const ac = new AbortController(),
    t = setTimeout(() => ac.abort(), ms);
  try {
    const res = await fetch('https://api.github.com/repos/' + k.repo + '/releases/latest', { headers: { ...UA, Accept: 'application/vnd.github+json' }, signal: ac.signal });
    if (!res.ok) return null;
    const j = await res.json();
    return j && j.tag_name ? { tag: j.tag_name, name: j.name || j.tag_name } : null;
  } catch (_) {
    return null;
  } finally {
    clearTimeout(t);
  }
}

module.exports = { KNOWN, PACK_MAPS, status, install, remove, mapFile, rawUrl, latestTag };
