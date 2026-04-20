"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("electronAPI", {
  selectDirectory(title) {
    return electron.ipcRenderer.invoke("dialog:selectDirectory", { title });
  },
  scanFiles(dirPath, type) {
    return electron.ipcRenderer.invoke("files:scan", { dirPath, type });
  },
  autoMatch(videos, subtitles) {
    return electron.ipcRenderer.invoke("match:auto", { videos, subtitles });
  },
  applyMatches(matches, targetDir) {
    return electron.ipcRenderer.invoke("match:apply", { matches, targetDir });
  }
});
