const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('adflowDesktop', {
  platform: process.platform,
  isElectron: true,
});
