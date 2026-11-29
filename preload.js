/** Exposes a small, explicit API to the league page as `window.cslm`. */
const { contextBridge, ipcRenderer } = require('electron');

const listen = (channel) => (cb) => {
  const fn = (_e, msg) => cb(msg);
  ipcRenderer.on(channel, fn);
  return () => ipcRenderer.removeListener(channel, fn);
};

contextBridge.exposeInMainWorld('cslm', {
  desktop: true,
  load: () => ipcRenderer.sendSync('league:load'),
  save: (text) => ipcRenderer.invoke('league:save', text),
  saveFile: (filename, data) => ipcRenderer.invoke('file:save', { filename, data }),
  openFolder: (which) => ipcRenderer.invoke('shell:open', which),
  games: {
    list: () => ipcRenderer.invoke('games:list'),
    set: (id, path) => ipcRenderer.invoke('games:set', { id, path }),
    detect: (id) => ipcRenderer.invoke('games:detect', id),
    browse: (id) => ipcRenderer.invoke('games:browse', id),
  },
  plugins: {
    status: () => ipcRenderer.invoke('plugins:status'),
    install: () => ipcRenderer.invoke('plugins:install'),
    browse: () => ipcRenderer.invoke('plugins:browse'),
    onProgress: listen('plugins:progress'),
  },
  coop: {
    info: () => ipcRenderer.invoke('coop:info'),
    host: (opts) => ipcRenderer.invoke('coop:host', opts),
    stop: () => ipcRenderer.invoke('coop:stop'),
    join: (opts) => ipcRenderer.invoke('coop:join', opts),
    leave: () => ipcRenderer.invoke('coop:leave'),
    send: (to, msg) => ipcRenderer.invoke('coop:send', { to, msg }),
    kick: (gid) => ipcRenderer.invoke('coop:kick', gid),
    connectGame: (opts) => ipcRenderer.invoke('coop:connectGame', opts),
    onEvent: listen('coop:event'),
  },
  match: {
    launch: (payload) => ipcRenderer.invoke('match:launch', payload),
    abort: (kill) => ipcRenderer.invoke('match:abort', kill),
    onStatus: listen('match:status'),
  },
});
