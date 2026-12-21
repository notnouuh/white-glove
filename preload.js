const { contextBridge, ipcRenderer } = require('electron');
let cb = null, ucb = null;
ipcRenderer.on('upd', (_e, o) => ucb && ucb(o));
ipcRenderer.on('file:changed', () => cb && cb());
contextBridge.exposeInMainWorld('wg', {
  pickFile: () => ipcRenderer.invoke('file:pick'),
  readFile: p => ipcRenderer.invoke('file:read', p),
  writeFile: (p, b, m, f) => ipcRenderer.invoke('file:write', p, b, m, f),
  newFile: (n, b) => ipcRenderer.invoke('file:newFile', n, b),
  saveFile: (n, d) => ipcRenderer.invoke('file:save', n, d),
  autoExport: (n, d) => ipcRenderer.invoke('file:auto', n, d),
  watch: p => ipcRenderer.invoke('file:watch', p),
  onFileChanged: f => { cb = f; },
  hasKey: () => ipcRenderer.invoke('key:has'),
  setKey: k => ipcRenderer.invoke('key:set', k),
  updGet: () => ipcRenderer.invoke('upd:get'),
  updSet: u => ipcRenderer.invoke('upd:set', u),
  updCheck: () => ipcRenderer.invoke('upd:check'),
  updInstall: () => ipcRenderer.invoke('upd:install'),
  onUpdate: f => { ucb = f; },
  gStatus: () => ipcRenderer.invoke('g:status'),
  gConfig: (c, s) => ipcRenderer.invoke('g:config', c, s),
  gSignin: () => ipcRenderer.invoke('g:signin'),
  gSignout: () => ipcRenderer.invoke('g:signout'),
  sumFetch: (id, ranges) => ipcRenderer.invoke('sum:fetch', id, ranges),
  pxGet: l => ipcRenderer.invoke('px:get', l),
  wxFind: q => ipcRenderer.invoke('wx:find', q),
  wxGet: (a, b) => ipcRenderer.invoke('wx:get', a, b),
  pxChart: (s, r) => ipcRenderer.invoke('px:chart', s, r),
  pxInfo: s => ipcRenderer.invoke('px:info', s),
  pxFund: s => ipcRenderer.invoke('px:fund', s),
  ai: b => ipcRenderer.invoke('ai:send', b)
});
