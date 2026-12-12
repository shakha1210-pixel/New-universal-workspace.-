const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  platform: process.platform,
  openFile: () => ipcRenderer.invoke('md:open-file'),
  openFolder: () => ipcRenderer.invoke('md:open-folder'),
  saveFile: (payload) => ipcRenderer.invoke('md:save-file', payload),
  saveFileAs: (payload) => ipcRenderer.invoke('md:save-file-as', payload),
});
