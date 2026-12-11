const { contextBridge } = require('electron');

const bridgeInfo = {
  appName: 'HEYDERN',
  platform: process.platform,
  isElectron: true,
  filmCraftPath: 'E:\\FilmCraft-Lite',
  ollamaModelsPath: 'E:\\Ollama\\models',
  pcBridgePath: 'E:\\PC_Bridge\\pc_control_bridge.py',
  pcBridgeUrl: 'http://127.0.0.1:8765',
  ollamaUrl: 'http://127.0.0.1:11434',
};

contextBridge.exposeInMainWorld('heydernDesktop', bridgeInfo);
contextBridge.exposeInMainWorld('adflowDesktop', bridgeInfo);
