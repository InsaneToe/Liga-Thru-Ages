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
  // used only when the window closes, so changes still waiting for the next autosave are written before it goes
  saveSync: (text) => ipcRenderer.sendSync('league:saveSync', text),
  saveFile: (filename, data) => ipcRenderer.invoke('file:save', { filename, data }),
  openFolder: (which) => ipcRenderer.invoke('shell:open', which),
  ai: { chat: (req) => ipcRenderer.invoke('ai:chat', req), models: (req) => ipcRenderer.invoke('ai:models', req) },
  voice: { say: (req) => ipcRenderer.invoke('voice:say', req), voices: (req) => ipcRenderer.invoke('voice:voices', req) },
  discord: { post: (url, body) => ipcRenderer.invoke('discord:post', { url, body }), presence: (o) => ipcRenderer.invoke('discord:presence', o) },
  dcbot: {
    start: (cfg) => ipcRenderer.invoke('dcbot:start', cfg),
    info: () => ipcRenderer.invoke('dcbot:info'),
    reply: (iid, res) => ipcRenderer.send('dcbot:reply', { iid, res }),
    post: (channel, msg) => ipcRenderer.invoke('dcbot:post', { channel, msg }),
    invite: (id) => ipcRenderer.invoke('dcbot:invite', id),
    check: (channel) => ipcRenderer.invoke('dcbot:check', channel),
    onCmd: listen('dcbot:cmd'),
    onStatus: listen('dcbot:status'),
    onMsg: listen('dcbot:msg'),
    dm: (uid, msg) => ipcRenderer.invoke('dcbot:dm', { uid, msg }),
  },

  stream: {
    overlay: (on, port) => ipcRenderer.invoke('stream:overlay', { on, port }),
    data: (data, text) => ipcRenderer.send('stream:data', { data, text }),
    bcast: (data) => ipcRenderer.send('stream:bcast', data),
    twitch: (cfg) => ipcRenderer.invoke('stream:twitch', cfg),
    say: (text) => ipcRenderer.invoke('stream:say', text),
    open: (url) => ipcRenderer.invoke('stream:open', url),
    onChat: listen('stream:chat'),
    onStatus: listen('stream:status'),
  },
  saves: {
    state: () => ipcRenderer.sendSync('saves:state'),
    list: () => ipcRenderer.invoke('saves:list'),
    open: (n) => ipcRenderer.invoke('saves:open', n),
    close: () => ipcRenderer.invoke('saves:close'),
    remove: (n) => ipcRenderer.invoke('saves:delete', n),
  },
  games: {
    list: () => ipcRenderer.invoke('games:list'),
    set: (id, path) => ipcRenderer.invoke('games:set', { id, path }),
    detect: (id) => ipcRenderer.invoke('games:detect', id),
    browse: (id) => ipcRenderer.invoke('games:browse', id),
    cs2Metamod: (on) => ipcRenderer.invoke('games:cs2mm', on),
    botPlugins: { status: () => ipcRenderer.invoke('botplugins:status'), install: (g) => ipcRenderer.invoke('botplugins:install', g), latest: (g) => ipcRenderer.invoke('botplugins:latest', g), remove: (g) => ipcRenderer.invoke('botplugins:remove', g) },
  },
  plugins: {
    status: () => ipcRenderer.invoke('plugins:status'),
    install: () => ipcRenderer.invoke('plugins:install'),
    browse: () => ipcRenderer.invoke('plugins:browse'),
    onProgress: listen('plugins:progress'),
  },
  dotnet: {
    list: () => ipcRenderer.invoke('dotnet:list'),
    install: (major) => ipcRenderer.invoke('dotnet:install', major),
    onProgress: listen('dotnet:progress'),
  },
  update: {
    state: () => ipcRenderer.invoke('update:state'),
    check: () => ipcRenderer.invoke('update:check'),
    install: () => ipcRenderer.invoke('update:install'),
    onStatus: listen('update:status'),
  },
  // co-op (experimental; the page only uses it when switched on in Settings)
  coop: {
    info: () => ipcRenderer.invoke('coop:info'),
    host: (opts) => ipcRenderer.invoke('coop:host', opts),
    stop: () => ipcRenderer.invoke('coop:stop'),
    join: (opts) => ipcRenderer.invoke('coop:join', opts),
    leave: () => ipcRenderer.invoke('coop:leave'),
    send: (to, msg) => ipcRenderer.invoke('coop:send', { to, msg }),
    kick: (gid) => ipcRenderer.invoke('coop:kick', gid),
    connectGame: (opts) => ipcRenderer.invoke('coop:connectGame', opts),
    firewall: (port) => ipcRenderer.invoke('coop:firewall', port),
    publicIp: () => ipcRenderer.invoke('coop:publicIp'),
    onEvent: listen('coop:event'),
  },
  match: {
    launch: (payload) => ipcRenderer.invoke('match:launch', payload),
    abort: (kill) => ipcRenderer.invoke('match:abort', kill),
    say: (lines) => ipcRenderer.invoke('match:say', lines),
    onStatus: listen('match:status'),
    onLive: listen('match:live'),
    onLines: listen('match:lines'),
    onBuys: listen('match:buys'),
  },
});
