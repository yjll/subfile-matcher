import { ipcMain, dialog } from 'electron'
import { scanDirectory } from './services/file-scanner'
import { autoMatch } from './services/matcher'
import { applyMatches } from './services/file-operations'

export function registerIpcHandlers(mainWindow) {
  ipcMain.handle('dialog:selectDirectory', async (_event, { title }) => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: title || '选择目录',
      properties: ['openDirectory']
    })
    if (result.canceled || result.filePaths.length === 0) {
      return null
    }
    return result.filePaths[0]
  })

  ipcMain.handle('files:scan', async (_event, { dirPath, type }) => {
    return scanDirectory(dirPath, type)
  })

  ipcMain.handle('match:auto', async (_event, { videos, subtitles }) => {
    return autoMatch(videos, subtitles)
  })

  ipcMain.handle('match:apply', async (_event, { matches, targetDir }) => {
    console.log('\n=== IPC 收到复制请求 ===')
    console.log('目标目录:', targetDir)
    console.log('匹配数量:', matches.length)
    if (matches.length > 0) {
      console.log('第一个匹配:')
      console.log('  视频:', matches[0].video)
      console.log('  字幕:', matches[0].subtitle)
    }
    return applyMatches(matches, targetDir)
  })
}
