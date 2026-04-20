import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  selectDirectory(title) {
    return ipcRenderer.invoke('dialog:selectDirectory', { title })
  },
  scanFiles(dirPath, type) {
    return ipcRenderer.invoke('files:scan', { dirPath, type })
  },
  autoMatch(videos, subtitles) {
    return ipcRenderer.invoke('match:auto', { videos, subtitles })
  },
  applyMatches(matches, targetDir) {
    return ipcRenderer.invoke('match:apply', { matches, targetDir })
  }
})
