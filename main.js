/**
 * Liga Thru Ages: Electron main process.
 * The league UI (app/index.html) is the same page as the web version; this process adds
 * saving to disk, game discovery, LIGA plugin install and launching matches.
 */
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const Steam = require('./launcher/steam');
const Plugins = require('./launcher/plugins');
const { GAMES } = require('./launcher/games');
const { Match, restoreLeftovers } = require('./launcher/match');
const { CoopHost, CoopClient, localAddresses, DEFAULT_PORT } = require('./launcher/coop');
const { spawn } = require('node:child_process');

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
// one copy at a time: a second double-click focuses the open window instead of fighting over the save file
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});
const LEAGUE = () => path.join(DATA(), 'league.json');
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
    title: 'Liga Thru Ages',
    backgroundColor: '#15140f',
    icon: path.join(__dirname, 'app', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false },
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
  restoreLeftovers(DATA(), (m) => console.warn(m));
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      { label: 'File', submenu: [{ label: 'Open data folder', click: () => shell.openPath(DATA()) }, { type: 'separator' }, { role: 'quit' }] },
      { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' }] },
    ]),
  );
  createWindow();
});
app.on('window-all-closed', () => app.quit());

/* ---------- league storage ---------- */
ipcMain.on('league:load', (e) => {
  try {
    e.returnValue = fs.existsSync(LEAGUE()) ? fs.readFileSync(LEAGUE(), 'utf8') : null;
  } catch (_) {
    e.returnValue = null;
  }
});
ipcMain.handle('league:save', (_e, text) => {
  JSON.parse(text); // never write something that isn't valid JSON
  writeAtomic(LEAGUE(), text);
  return true;
});
ipcMain.handle('file:save', async (_e, { filename, data }) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: filename });
  if (r.canceled || !r.filePath) return false;
  fs.writeFileSync(r.filePath, typeof data === 'string' ? data : Buffer.from(data));
  return true;
});
ipcMain.handle('shell:open', (_e, which) => shell.openPath(which === 'logs' ? path.join(DATA(), 'match-logs') : DATA()));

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
  current = new Match(payload, { userData: DATA(), pluginsOverride: c.pluginsDir });
  current.on('status', (m) => !e.sender.isDestroyed() && e.sender.send('match:status', m));
  try {
    const res = await current.run();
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
ipcMain.handle('match:abort', async (_e, kill) => {
  if (current) await current.abort(!!kill);
  return true;
});

/* ---------- co-op ---------- */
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
ipcMain.handle('coop:connectGame', (_e, { game, ip, port }) => {
  const g = GAMES[game];
  if (!g) throw new Error('Unknown game ' + game);
  const root = Steam.resolveRoot(game, config().paths[game]);
  const addr = ip + ':' + (port || 27015);
  if (!root) {
    // fall back to Steam's own connect link
    shell.openExternal('steam://connect/' + addr);
    return { ok: true, via: 'steam' };
  }
  const exe = Steam.gameExe(game, root);
  const args =
    game === 'cs16' || game === 'czero'
      ? ['-game', g.gamedir, '+connect', addr]
      : game === 'css'
        ? ['-game', g.gamedir, '-insecure', '-novid', '+connect', addr]
        : game === 'csgo'
          ? ['-applaunch', String(g.appid), '-insecure', '-novid', '+connect', addr]
          : ['-insecure', '-novid', '+connect', addr];
  const child = spawn(exe, args, { cwd: path.join(root, g.base), detached: true, stdio: 'ignore' });
  child.on('error', () => shell.openExternal('steam://connect/' + addr));
  child.unref();
  return { ok: true, via: 'game' };
});
