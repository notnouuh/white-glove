const { contextBridge, ipcRenderer } = require('electron');
let ucb = null;
ipcRenderer.on('upd', (_e, o) => ucb && ucb(o));
contextBridge.exposeInMainWorld('wg', {
  dataLoad: () => ipcRenderer.invoke('data:load'),
  dataSave: j => ipcRenderer.invoke('data:save', j),
  saveFile: (n, d) => ipcRenderer.invoke('file:save', n, d),
  autoExport: (n, d) => ipcRenderer.invoke('file:auto', n, d),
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
  winLock: on => ipcRenderer.invoke('win:lock', on),
  ovl: c => ipcRenderer.invoke('win:ovl', c),
  pxFut: l => ipcRenderer.invoke('px:fut', l),
  pxDiv: s => ipcRenderer.invoke('px:div', s),
  pxOvn: l => ipcRenderer.invoke('px:ovn', l),
  pxFund: s => ipcRenderer.invoke('px:fund', s),
  ai: b => ipcRenderer.invoke('ai:send', b)
});
