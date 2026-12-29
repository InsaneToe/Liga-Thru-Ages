/**
 * LIGA Thru Ages: Electron main process.
 * The league UI (app/index.html) is the same page as the web version; this process adds
 * saving to disk, game discovery, LIGA plugin install and launching matches.
 */
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const Steam = require('./launcher/steam');
const Plugins = require('./launcher/plugins');
const BotPlugins = require('./launcher/botplugins');
const AI = require('./launcher/ai');
const Voice = require('./launcher/voice');
const { GAMES } = require('./launcher/games');
const { Match, restoreLeftovers } = require('./launcher/match');
const { CoopHost, CoopClient, localAddresses, DEFAULT_PORT } = require('./launcher/coop');
const { DiscordPresence } = require('./launcher/discord');
const { spawn } = require('node:child_process');
const { StreamHub } = require('./launcher/stream');
const { Updater } = require('./launcher/updater');
const Dotnet = require('./launcher/dotnet');

const DATA = () => app.getPath('userData');

/* The app was called "CS League Manager" before 0.4. Carry an old league over on first start under the new name. */
function migrateOldData() {
  try {
    const now = DATA(),
      old = path.join(app.getPath('appData'), 'CS League Manager');
    if (!fs.existsSync(old) || fs.existsSync(path.join(now, 'league.json'))) return;
    fs.mkdirSync(now, { recursive: true });
    for (const f of ['league.json', 'league.prev.json', 'config.json', 'restore-manifest.json'])
      if (fs.existsSync(path.join(old, f))) fs.copyFileSync(path.join(old, f), path.join(now, f));
    for (const d of ['plugins', 'match-logs'])
      if (fs.existsSync(path.join(old, d)) && fs.cpSync) fs.cpSync(path.join(old, d), path.join(now, d), { recursive: true });
  } catch (e) {
    console.warn('Could not copy the old league folder: ' + e.message);
  }
}
/** This copy's build id, read from the page it loads (app/index.html), so two copies can tell each other apart. */
const MY_BUILD = (() => {
  try {
    const m = /function appBuild\(\)\{return'([^']+)'/.exec(fs.readFileSync(path.join(__dirname, 'app', 'index.html'), 'utf8'));
    return m ? m[1] : 'unknown';
  } catch (e) {
    return 'unknown';
  }
})();
// one copy at a time: a second double-click focuses the open window instead of fighting over the save file. If the second copy
// is a different one (another folder, e.g. a newer download, or an installed .exe next to a source folder), the copy that's
// running says so and offers to switch to it: otherwise you'd keep playing the old version without knowing.
const ME = { build: MY_BUILD, dir: __dirname, exe: process.execPath, packaged: app.isPackaged };
if (!app.requestSingleInstanceLock(ME)) app.quit();
app.on('second-instance', (_e, _argv, _cwd, other) => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
  if (!other || !other.dir || (other.dir === ME.dir && other.exe === ME.exe)) return;
  const r = dialog.showMessageBoxSync(win, {
    type: 'warning',
    buttons: ['Switch to the one I just started', 'Keep this one'],
    defaultId: 0,
    cancelId: 1,
    message: 'Another copy of LIGA Thru Ages was started',
    detail:
      'The one you just started: build ' + (other.build || 'unknown') + '\n' + (other.packaged ? other.exe : other.dir) +
      '\n\nThe one running now (this window): build ' + ME.build + '\n' + (ME.packaged ? ME.exe : ME.dir) +
      '\n\nOnly one can run at a time. Switching closes this one (your game is saved first) and opens the other.' +
      (current ? '\n\nA match is running: switching stops it.' : ''),
  });
  if (r !== 0) return;
  try {
    if (current) current.abort(false);
  } catch (e) {}
  app.relaunch(other.packaged ? { execPath: other.exe, args: [] } : { execPath: other.exe, args: [other.dir] });
  app.quit();
});
/* ---------- save slots ---------- */
// Up to four leagues live in saves/slot1..4.json. The main menu picks one; until then nothing is loaded or written.
const SLOTS = 4;
const SLOT_FILE = (n) => path.join(DATA(), 'saves', `slot${n}.json`);
let SLOT = null; // the slot in play, null while the main menu is up
let FRESH = false; // the chosen slot was empty: start the new-world dialog
const LEAGUE = () => (SLOT ? SLOT_FILE(SLOT) : null);
/** A league from before save slots becomes slot 1. */
function migrateToSlots() {
  try {
    const old = path.join(DATA(), 'league.json');
    if (!fs.existsSync(old)) return;
    for (let n = 1; n <= SLOTS; n++) if (fs.existsSync(SLOT_FILE(n))) return;
    fs.mkdirSync(path.dirname(SLOT_FILE(1)), { recursive: true });
    fs.copyFileSync(old, SLOT_FILE(1));
  } catch (e) {
    console.warn('Could not move the league into slot 1: ' + e.message);
  }
}
function slotInfo(n) {
  const f = SLOT_FILE(n);
  if (!fs.existsSync(f)) return { slot: n, empty: true };
  try {
    const st = fs.statSync(f),
      S = JSON.parse(fs.readFileSync(f, 'utf8')),
      set = S.settings || {},
      car = S.career && S.career.pid && (S.players || []).find((p) => p.id === S.career.pid);
    const team = car && car.teamId && (S.teams || []).find((t) => t.id === car.teamId);
    return {
      slot: n,
      empty: false,
      savedAt: st.mtimeMs,
      name: set.leagueName || 'My CS World',
      date: set.currentDate || '',
      game: set.game || '',
      teams: (S.teams || []).length,
      players: (S.players || []).length,
      events: (S.tournaments || []).filter((t) => t.status === 'done').length,
      career: car ? { nick: car.nick, team: team ? team.name : null } : null,
      play: S.playTime && +S.playTime.all > 0 ? { all: +S.playTime.all || 0, match: +S.playTime.match || 0 } : null,
    };
  } catch (e) {
    return { slot: n, empty: false, broken: true, savedAt: fs.statSync(f).mtimeMs };
  }
}
const CONFIG = () => path.join(DATA(), 'config.json');
let win = null;
let current = null;

function readJSON(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (_) {
    return fallback;
  }
}
function writeAtomic(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, text);
  if (fs.existsSync(file)) fs.copyFileSync(file, file.replace(/\.json$/, '.prev.json'));
  fs.renameSync(tmp, file);
}
const config = () => readJSON(CONFIG(), { paths: {}, pluginsDir: '' });
const saveConfig = (c) => writeAtomic(CONFIG(), JSON.stringify(c, null, 1));

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 900,
    minHeight: 600,
    title: 'LIGA Thru Ages',
    backgroundColor: '#15140f',
    icon: path.join(__dirname, 'app', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false, backgroundThrottling: false },
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.on('close', (e) => {
    if (current) {
      const r = dialog.showMessageBoxSync(win, { type: 'warning', buttons: ['Keep running', 'Quit anyway'], defaultId: 0, message: 'A match is still running. Quit and restore your game files now?' });
      if (r === 0) e.preventDefault();
      else current.abort(false);
    }
  });
}

app.whenReady().then(() => {
  migrateOldData();
  migrateToSlots();
  restoreLeftovers(DATA(), (m) => console.warn(m));
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      { label: 'File', submenu: [{ label: 'Open data folder', click: () => shell.openPath(DATA()) }, { type: 'separator' }, { role: 'quit' }] },
      { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' }] },
    ]),
  );
  createWindow();
  // look for a new version a few seconds after start, then every six hours
  setTimeout(() => updater.check(), 8000);
  setInterval(() => updater.check(), 6 * 3600 * 1000);
});
app.on('window-all-closed', () => app.quit());

/* ---------- .NET SDK (launcher/dotnet.js): list, and install from Microsoft ---------- */
ipcMain.handle('dotnet:list', () => Dotnet.listSdks());
ipcMain.handle('dotnet:install', async (_e, major) => {
  const m = [8, 9, 10].includes(+major) ? +major : 10;
  const r = await Dotnet.installSdk(m, (p) => win && !win.isDestroyed() && win.webContents.send('dotnet:progress', p)).catch((e) => ({ ok: false, error: e.message }));
  try {
    require('./launcher/match').resetSdkCheck();
  } catch (_) {}
  return r;
});

/* ---------- app updates (launcher/updater.js) ---------- */
const updater = new Updater(app, (st) => win && !win.isDestroyed() && win.webContents.send('update:status', st), () => !!current);
ipcMain.handle('update:state', () => updater.state);
ipcMain.handle('update:check', () => updater.check());
ipcMain.handle('update:install', () => {
  if (!updater.install(true)) return { ok: false, busy: !!current };
  setTimeout(() => app.quit(), 300);
  return { ok: true };
});
// an update that's downloaded installs itself when you quit (installed copy, silently; it starts with the new version next time)
app.on('will-quit', () => {
  if (updater.state.state === 'ready' && !updater.installing) updater.install(false);
});

/* ---------- streaming: OBS overlay and Twitch chat ---------- */
const hub = new StreamHub({ flagDir: path.join(__dirname, 'app', 'flags') });
const toPage = (ch, d) => win && !win.isDestroyed() && win.webContents.send(ch, d);
hub.on('chat', (m) => toPage('stream:chat', m));
hub.on('status', (st) => toPage('stream:status', st));
ipcMain.handle('stream:overlay', async (_e, { on, port }) => (on ? hub.startServer(port) : (hub.stopServer(), { ok: true, url: null })));
ipcMain.on('stream:data', (_e, { data, text }) => hub.setData(data, text));
ipcMain.on('stream:bcast', (_e, data) => hub.setBcast(data));
ipcMain.handle('stream:twitch', (_e, cfg) => {
  if (cfg && cfg.on) hub.connect(cfg);
  else hub.disconnect();
  return { ok: true };
});
ipcMain.handle('stream:say', (_e, text) => hub.say(text));
// voiced casters: the line is spoken by the person's voice service, kept by the overlay server for the browser source, and
// the audio also comes back to the page (to know how long it runs, so the next speaker waits for it)
let clipN = 0;
ipcMain.handle('voice:say', async (_e, req) => {
  const r = await Voice.say(req || {});
  if (!r.ok) return r;
  const id = Date.now().toString(36) + '-' + (++clipN).toString(36);
  hub.addClip(id, r.buf);
  return { ok: true, id, audio: new Uint8Array(r.buf) };
});
ipcMain.handle('voice:voices', (_e, req) => Voice.voices(req || {}));
ipcMain.handle('stream:open', (_e, url) => {
  if (/^http:\/\/127\.0\.0\.1:\d+\/overlay(\?[\w=.&]*)?$/.test(String(url))) shell.openExternal(url);
  return true;
});
app.on('will-quit', () => hub.stop());

/* ---------- Discord bot: rankings, teams, fake-money bets and pick'em as slash commands in your server ---------- */
const { DiscordBot } = require('./launcher/discordbot');
const dcbot = new DiscordBot();
dcbot.on('cmd', (a) => toPage('dcbot:cmd', a));
dcbot.on('status', (st) => toPage('dcbot:status', st));
dcbot.on('msg', (m) => toPage('dcbot:msg', m));
ipcMain.handle('dcbot:dm', (_e, { uid, msg }) => dcbot.dm(uid, msg));
ipcMain.handle('dcbot:start', async (_e, cfg) => {
  if (cfg && cfg.on) await dcbot.start(cfg);
  else dcbot.stop();
  return dcbot.info();
});
ipcMain.handle('dcbot:info', () => dcbot.info());
ipcMain.on('dcbot:reply', (_e, { iid, res }) => dcbot.reply(iid, res));
ipcMain.handle('dcbot:post', (_e, { channel, msg }) => dcbot.post(channel, msg));
ipcMain.handle('dcbot:check', (_e, channel) => dcbot.check(channel).catch((e) => ({ ok: false, why: e.message })));
ipcMain.handle('dcbot:invite', (_e, id) => {
  // View Channel, Send Messages, Embed Links, Read Message History, Send Messages in Threads
  if (/^\d{15,22}$/.test(String(id))) shell.openExternal(`https://discord.com/oauth2/authorize?client_id=${id}&scope=bot%20applications.commands&permissions=${1024 + 2048 + 16384 + 65536 + 274877906944}`);
  return true;
});
app.on('will-quit', () => dcbot.stop(true));

/* ---------- league storage ---------- */
ipcMain.on('league:load', (e) => {
  try {
    e.returnValue = LEAGUE() && fs.existsSync(LEAGUE()) ? fs.readFileSync(LEAGUE(), 'utf8') : null;
  } catch (_) {
    e.returnValue = null;
  }
});
ipcMain.handle('league:save', (_e, text) => {
  if (!LEAGUE()) return false; // main menu: no league open
  JSON.parse(text); // never write something that isn't valid JSON
  writeAtomic(LEAGUE(), text);
  return true;
});
ipcMain.on('league:saveSync', (e, text) => {
  try {
    if (!LEAGUE()) return (e.returnValue = false);
    JSON.parse(text);
    writeAtomic(LEAGUE(), text);
    e.returnValue = true;
  } catch (_) {
    e.returnValue = false;
  }
});
ipcMain.on('saves:state', (e) => {
  e.returnValue = { slot: SLOT, fresh: FRESH };
  FRESH = false;
});
/* ---------- Discord: post to a channel webhook (the app has no bot to host; a webhook URL is all it needs) ---------- */
// Accepts what Discord's "Copy Webhook URL" gives, with or without an API version, a trailing slash or a ?thread_id=
const DISCORD_RE = /^https:\/\/(?:(?:canary|ptb)\.)?discord(?:app)?\.com\/api(?:\/v\d+)?\/webhooks\/\d+\/[\w.-]+\/?(?:\?.*)?$/;
const discordUrl = (url) => {
  const u = new URL(String(url).trim());
  u.pathname = u.pathname.replace(/\/+$/, '');
  u.searchParams.set('wait', 'true');
  return u.toString();
};
// Discord's own error text: { message, code, errors } → one readable line
const discordErr = (status, text) => {
  try {
    const j = JSON.parse(text);
    const detail = j.errors ? ' ' + JSON.stringify(j.errors).slice(0, 200) : '';
    return `${status}: ${j.message || text}${detail}`;
  } catch (e) {
    return `${status}: ${String(text).slice(0, 200)}`;
  }
};
ipcMain.handle('discord:post', async (_e, { url, body }) => {
  if (!DISCORD_RE.test(String(url || '').trim())) return { ok: false, status: 0, error: 'That is not a Discord webhook link.' };
  let target;
  try { target = discordUrl(url); } catch (e) { return { ok: false, status: 0, error: 'That is not a Discord webhook link.' }; }
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(target, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'LIGAThruAges (https://github.com, 1.0)' },
        body: JSON.stringify(body),
      });
      if (r.status === 429) {
        // rate limited: Discord says how long to wait
        let wait = 2000;
        try { wait = Math.ceil((await r.json()).retry_after * 1000) || wait; } catch (e) {}
        await new Promise((res) => setTimeout(res, Math.min(wait, 15000)));
        continue;
      }
      if (!r.ok) {
        const err = discordErr(r.status, await r.text());
        console.warn('[discord]', err);
        return { ok: false, status: r.status, error: err };
      }
      return { ok: true, status: r.status };
    } catch (e) {
      const why = (e && e.cause && (e.cause.code || e.cause.message)) || (e && e.message) || String(e);
      console.warn('[discord]', why);
      return { ok: false, status: 0, error: `Couldn't reach Discord (${why}). Check your internet connection or firewall.` };
    }
  }
  return { ok: false, status: 429, error: 'Discord kept rate-limiting the posts.' };
});
ipcMain.handle('saves:list', () => Array.from({ length: SLOTS }, (_, i) => slotInfo(i + 1)));
ipcMain.handle('saves:open', (_e, n) => {
  n = +n;
  if (!(n >= 1 && n <= SLOTS)) throw new Error('No such slot');
  SLOT = n;
  FRESH = !fs.existsSync(SLOT_FILE(n));
  if (!FRESH) slotBackup(n);
  return true;
});
/** The first time a league is opened in a new version of the app, a copy of it is kept as it was
 *  (saves/backups/slotN-<version it was last opened in>.json), so an update can never take a league away. The newest five
 *  copies of each slot are kept. */
function slotBackup(n) {
  try {
    const f = SLOT_FILE(n),
      dir = path.join(DATA(), 'saves', 'backups'),
      mark = path.join(dir, `slot${n}.version`),
      ver = app.getVersion(),
      last = fs.existsSync(mark) ? fs.readFileSync(mark, 'utf8').trim() : '';
    if (last === ver) return;
    fs.mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().slice(0, 10);
    fs.copyFileSync(f, path.join(dir, `slot${n}-before-${ver}-${stamp}.json`));
    fs.writeFileSync(mark, ver);
    const mine = fs.readdirSync(dir).filter((x) => x.startsWith(`slot${n}-before-`) && x.endsWith('.json')).map((x) => ({ x, t: fs.statSync(path.join(dir, x)).mtimeMs })).sort((a, b) => b.t - a.t);
    for (const o of mine.slice(5)) fs.rmSync(path.join(dir, o.x), { force: true });
  } catch (e) {
    console.warn('Could not back up the league: ' + e.message);
  }
}
ipcMain.handle('saves:close', () => {
  SLOT = null;
  return true;
});
ipcMain.handle('saves:delete', (_e, n) => {
  n = +n;
  if (!(n >= 1 && n <= SLOTS) || n === SLOT) return false;
  const f = SLOT_FILE(n);
  // keep one copy back in case it was a mistake
  if (fs.existsSync(f)) fs.renameSync(f, f.replace(/\.json$/, '.deleted.json'));
  const prev = f.replace(/\.json$/, '.prev.json');
  if (fs.existsSync(prev)) fs.unlinkSync(prev);
  return true;
});
ipcMain.handle('file:save', async (_e, { filename, data }) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: filename });
  if (r.canceled || !r.filePath) return false;
  fs.writeFileSync(r.filePath, typeof data === 'string' ? data : Buffer.from(data));
  return true;
});
ipcMain.handle('shell:open', (_e, which) => shell.openPath(which === 'logs' ? path.join(DATA(), 'match-logs') : which === 'saves' ? (fs.mkdirSync(path.join(DATA(), 'saves'), { recursive: true }), path.join(DATA(), 'saves')) : DATA()));

/* ---------- game installs ---------- */
ipcMain.handle('games:list', () => {
  const c = config();
  return Object.entries(GAMES).map(([id, g]) => {
    const chk = Steam.checkRoot(id, c.paths[id]);
    return { id, label: g.label, path: c.paths[id] || '', ok: chk.ok, detail: chk.reason };
  });
});
ipcMain.handle('games:set', (_e, { id, path: p }) => {
  const c = config();
  c.paths[id] = p || '';
  saveConfig(c);
  return Steam.checkRoot(id, p);
});
ipcMain.handle('games:detect', async (_e, id) => {
  const root = await Steam.discoverGameRoot(id);
  const c = config();
  c.paths[id] = root;
  saveConfig(c);
  return Steam.checkRoot(id, root);
});
ipcMain.handle('games:browse', async (_e, id) => {
  const r = await dialog.showOpenDialog(win, { title: 'Pick the ' + GAMES[id].label + ' folder (or your Steam library)', properties: ['openDirectory'] });
  if (r.canceled || !r.filePaths[0]) return null;
  const c = config();
  c.paths[id] = r.filePaths[0];
  saveConfig(c);
  return Steam.checkRoot(id, r.filePaths[0]);
});

/* ---------- LIGA plugins ---------- */
ipcMain.handle('plugins:status', () => Plugins.status(DATA(), config().pluginsDir));
ipcMain.handle('plugins:install', async (e) => {
  const st = await Plugins.install(DATA(), (m) => e.sender.send('plugins:progress', m));
  if (st && st.ok) {
    // fresh plugins may work with the current CS2 build again
    const c = config();
    if (c.cs2Metamod === false) {
      c.cs2Metamod = true;
      saveConfig(c);
    }
  }
  return st;
});
ipcMain.handle('plugins:browse', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Pick a LIGA plugins folder', properties: ['openDirectory'] });
  if (r.canceled || !r.filePaths[0]) return Plugins.status(DATA(), config().pluginsDir);
  const c = config();
  c.pluginsDir = r.filePaths[0];
  saveConfig(c);
  return Plugins.status(DATA(), c.pluginsDir);
});

/* ---------- matches ---------- */
ipcMain.handle('match:launch', async (e, payload) => {
  if (current) throw new Error('A match is already running.');
  const c = config();
  payload.root = c.paths[payload.game] || payload.root;
  if (payload.game === 'cs2' && c.cs2Metamod === false) payload.noMetamod = true;
  const status = (m) => !e.sender.isDestroyed() && e.sender.send('match:status', m);
  current = new Match(payload, { userData: DATA(), pluginsOverride: c.pluginsDir });
  const live = (d) => !e.sender.isDestroyed() && e.sender.send('match:live', d);
  // every log line, in small batches, for the broadcast overlay's live stats
  const lines = (l) => !e.sender.isDestroyed() && e.sender.send('match:lines', l);
  const buys = (b) => !e.sender.isDestroyed() && e.sender.send('match:buys', b);
  current.on('status', status);
  current.on('live', live);
      current.on('lines', lines);
      current.on('buys', buys);
  try {
    let res = await current.run();
    let packOff = false;
    if (payload.game === 'cs2' && res.loadCrash && res.pack && !current.aborted) {
      // it crashed with CS2-Bot-Improver in: try once more with LIGA's own setup before touching Metamod
      packOff = { lite: !!res.packLite, tag: res.packTag || null, updated: res.packUpdated || null };
      const why = current.crashHints ? current.crashHints() : '';
      status('CS2 closed while loading with CS2-Bot-Improver ' + (res.packTag || '') + '. It probably doesn\'t match this CS2 version yet (its author updates it after each CS2 update; the app downloads new releases by itself before CS2 matches)' + (why ? '. From its log: ' + why : '') + '. Trying again without it…');
      await new Promise((r) => setTimeout(r, 4000));
      current = new Match({ ...payload, botPack: { ...(payload.botPack || {}), cs2: null } }, { userData: DATA(), pluginsOverride: c.pluginsDir });
      current.on('status', status);
      current.on('live', live);
      current.on('lines', lines);
      current.on('buys', buys);
      res = await current.run();
    }
    if (payload.game === 'cs2' && res.loadCrash && res.metamod && !current.aborted) {
      // CS2 crashed while loading with Metamod in: an update probably broke the plugins. Retry once without them and remember.
      const c2 = config();
      c2.cs2Metamod = false;
      saveConfig(c2);
      status('CS2 closed while loading the map. A CS2 update has probably broken Metamod or the LIGA plugin, so trying again without them…');
      await new Promise((r) => setTimeout(r, 4000));
      current = new Match({ ...payload, noMetamod: true }, { userData: DATA(), pluginsOverride: c.pluginsDir });
      current.on('status', status);
      current.on('live', live);
      current.on('lines', lines);
      current.on('buys', buys);
      res = await current.run();
      res.safeMode = true;
    }
    if (packOff) {
      res.packOff = true;
      res.packTag = res.packTag || packOff.tag || null;
      res.packLite = packOff.lite;
      if (packOff.updated) res.packUpdated = packOff.updated;
    }
    if (res.text) {
      const dir = path.join(DATA(), 'match-logs');
      fs.mkdirSync(dir, { recursive: true });
      const name = new Date().toISOString().replace(/[:.]/g, '-') + '_' + payload.game + '_' + String(payload.map).replace(/[^\w-]/g, '') + '.log';
      fs.writeFileSync(path.join(dir, name), res.text);
      res.saved = name;
    }
    return res;
  } finally {
    current = null;
  }
});
ipcMain.handle('ai:chat', (_e, req) => AI.chat(req || {}));
ipcMain.handle('ai:models', (_e, req) => AI.models(req || {}));
ipcMain.handle('botplugins:status', () => BotPlugins.status(DATA()));
ipcMain.handle('botplugins:install', async (e, game) => BotPlugins.install(DATA(), game, (m) => !e.sender.isDestroyed() && e.sender.send('plugins:progress', m)));
ipcMain.handle('botplugins:remove', (_e, game) => BotPlugins.remove(DATA(), game));
ipcMain.handle('botplugins:latest', (_e, game) => BotPlugins.latestTag(game));
ipcMain.handle('games:cs2mm', (_e, on) => {
  const c = config();
  if (on === true || on === false) {
    c.cs2Metamod = on;
    saveConfig(c);
  }
  return c.cs2Metamod !== false;
});
ipcMain.handle('match:say', async (_e, lines) => (current && current.say ? current.say(lines) : { ok: false }));
ipcMain.handle('match:abort', async (_e, kill) => {
  if (current) await current.abort(!!kill);
  return true;
});

/* ---------- Discord Rich Presence ("Playing LIGA Thru Ages") ---------- */
const presence = new DiscordPresence();
ipcMain.handle('discord:presence', (_e, o) => {
  try {
    return presence.set(o || {});
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
app.on('will-quit', () => presence.stop());

/* ---------- co-op ---------- */
// Experimental: the page only uses this when co-op is switched on in Settings. Every game a guest starts to join the
// host runs with VAC off (-insecure), like the host's own server, so nothing played in co-op can touch a Steam account.
let coopHost = null;
let coopClient = null;
const coopEmit = (ev) => win && !win.isDestroyed() && win.webContents.send('coop:event', ev);
ipcMain.handle('coop:info', () => ({ addresses: localAddresses(), defaultPort: DEFAULT_PORT, role: coopHost ? 'host' : coopClient ? 'guest' : null }));
ipcMain.handle('coop:host', async (_e, { port, password, hostName }) => {
  if (coopHost) await coopHost.stop();
  if (coopClient) coopClient.close();
  coopClient = null;
  coopHost = new CoopHost({ port, password, hostName });
  coopHost.on('join', (j) => coopEmit({ type: 'join', ...j }));
  coopHost.on('leave', (l) => coopEmit({ type: 'leave', ...l }));
  coopHost.on('msg', ({ gid, msg }) => coopEmit({ type: 'msg', gid, msg }));
  coopHost.on('error', (m) => coopEmit({ type: 'error', message: m }));
  try {
    return await coopHost.start();
  } catch (e) {
    coopHost = null;
    throw new Error(e.code === 'EADDRINUSE' ? 'Port ' + port + ' is already in use. Pick another port or close the other program.' : e.message);
  }
});
ipcMain.handle('coop:stop', async () => {
  if (coopHost) await coopHost.stop();
  coopHost = null;
  return true;
});
/** Windows Firewall often blocks co-op (above all on VPN adapters like Tailscale, which Windows calls a public network):
 *  this adds inbound rules for the co-op port (TCP) and the game server (UDP and TCP 27015) on every network profile.
 *  Needs admin, so Windows asks (UAC). Rules are by port, named "LIGA Thru Ages co-op", replaced rather than piled up. */
ipcMain.handle('coop:firewall', async (_e, port) => {
  if (process.platform !== 'win32') return { ok: false, error: 'Only needed on Windows.' };
  const p = Math.max(1024, Math.min(65535, Math.round(+port || DEFAULT_PORT)));
  const N = 'LIGA Thru Ages co-op',
    exe = process.execPath;
  const cmds = [
    `netsh advfirewall firewall delete rule name="${N}"`,
    // when Windows' "allow access" prompt was closed or cancelled, it added BLOCK rules for the app, and a block rule wins
    // over any allow rule: take every inbound rule for this exe away and allow it on all networks
    `netsh advfirewall firewall delete rule name=all dir=in program="${exe}"`,
    `netsh advfirewall firewall add rule name="${N}" dir=in action=allow program="${exe}" enable=yes profile=any`,
    `netsh advfirewall firewall add rule name="${N}" dir=in action=allow protocol=TCP localport=${p} profile=any`,
    `netsh advfirewall firewall add rule name="${N}" dir=in action=allow protocol=UDP localport=27015 profile=any`,
    `netsh advfirewall firewall add rule name="${N}" dir=in action=allow protocol=TCP localport=27015 profile=any`,
  ].join(' & ');
  const ps = `$p = Start-Process -FilePath cmd.exe -ArgumentList '/c ${cmds.replace(/'/g, "''")}' -Verb RunAs -WindowStyle Hidden -Wait -PassThru; exit $p.ExitCode`;
  return await new Promise((resolve) => {
    // -EncodedCommand (UTF-16LE base64): no quoting trouble between Node, PowerShell and cmd
    const ch = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(ps, 'utf16le').toString('base64')], { windowsHide: true });
    let err = '';
    ch.stderr.on('data', (d) => (err += d));
    ch.on('error', (e) => resolve({ ok: false, error: e.message }));
    ch.on('close', (code) => resolve(code === 0 ? { ok: true, port: p } : { ok: false, error: /cancel/i.test(err) ? 'Windows asked for permission and it was declined.' : err.trim().slice(0, 200) || 'exit ' + code }));
  });
});
/** This PC's address on the internet (what a friend uses with port forwarding). */
ipcMain.handle('coop:publicIp', async () => {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 5000);
    const r = await fetch('https://api.ipify.org?format=json', { signal: ctl.signal });
    clearTimeout(t);
    const j = await r.json();
    return /^[\d.]+$|^[0-9a-f:]+$/i.test(String(j.ip || '')) ? j.ip : null;
  } catch (e) {
    return null;
  }
});
ipcMain.handle('coop:join', async (_e, opts) => {
  if (coopHost) throw new Error('Stop hosting before joining someone else.');
  if (coopClient) coopClient.close();
  coopClient = new CoopClient(opts);
  coopClient.on('msg', (msg) => coopEmit({ type: 'msg', msg }));
  coopClient.on('close', () => {
    coopClient = null;
    coopEmit({ type: 'close' });
  });
  coopClient.on('error', (m) => coopEmit({ type: 'error', message: m }));
  try {
    return await coopClient.connect();
  } catch (e) {
    coopClient = null;
    throw e;
  }
});
ipcMain.handle('coop:leave', () => {
  if (coopClient) coopClient.close();
  coopClient = null;
  return true;
});
ipcMain.handle('coop:send', (_e, { to, msg }) => {
  if (coopHost) {
    if (to === '*') coopHost.broadcast(msg);
    else coopHost.send(to, msg);
  } else if (coopClient) coopClient.send(msg);
  return true;
});
ipcMain.handle('coop:kick', (_e, gid) => {
  if (coopHost) coopHost.kick(gid);
  return true;
});
/** Starts the guest's own copy of the game and connects it to the host's game server. */
ipcMain.handle('coop:connectGame', async (_e, { game, ip, port }) => {
  const g = GAMES[game];
  if (!g) throw new Error('Unknown game ' + game);
  const root = Steam.resolveRoot(game, config().paths[game]);
  const addr = ip + ':' + (port || 27015);
  // never Steam's own connect link: that starts the game with VAC on
  if (!root) return { ok: false, reason: 'nogame', addr };
  const exe = Steam.gameExe(game, root);
  const args =
    game === 'cs16' || game === 'czero'
      ? ['-game', g.gamedir, '-insecure', '+connect', addr]
      : game === 'css'
        ? ['-game', g.gamedir, '-insecure', '-novid', '+connect', addr]
        : game === 'csgo'
          ? ['-applaunch', String(g.appid), '-insecure', '-novid', '+connect', addr]
          : ['-insecure', '-novid', '+connect', addr];
  let bin = exe,
    cwd = path.join(root, g.base);
  if (args[0] === '-applaunch') {
    // CS:GO (legacy) starts through Steam
    const sd = await Steam.discoverSteamPath().catch(() => null);
    if (sd && fs.existsSync(path.join(sd, 'steam.exe'))) (bin = path.join(sd, 'steam.exe')), (cwd = sd);
    else args.splice(0, 2);
  }
  try {
    const child = spawn(bin, args, { cwd, detached: true, stdio: 'ignore' });
    child.on('error', () => {});
    child.unref();
  } catch (e) {
    return { ok: false, reason: 'start', error: e.message, addr };
  }
  return { ok: true, via: args.includes('-applaunch') ? 'steam' : 'game', addr };
});

app.on('will-quit', () => {
  try {
    if (coopHost) coopHost.stop();
    if (coopClient) coopClient.close();
  } catch (e) {}
});

