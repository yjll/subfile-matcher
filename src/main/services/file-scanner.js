import fs from 'fs'
import path from 'path'

const VIDEO_EXTS = ['.mp4', '.mkv', '.avi', '.rmvb', '.flv', '.wmv']
const SUBTITLE_EXTS = ['.srt', '.ass', '.ssa', '.sub']

export function scanDirectory(dirPath, type) {
  const allowedExts = type === 'video' ? VIDEO_EXTS : SUBTITLE_EXTS

  let files
  try {
    files = fs.readdirSync(dirPath, { withFileTypes: true })
  } catch {
    return []
  }

  const result = files
    .filter((entry) => {
      if (!entry.isFile()) return false
      const ext = path.extname(entry.name).toLowerCase()
      return allowedExts.includes(ext)
    })
    .map((entry) => ({
      name: entry.name,
      path: path.join(dirPath, entry.name),
      nameWithoutExt: path.basename(entry.name, path.extname(entry.name)),
      ext: path.extname(entry.name).toLowerCase()
    }))

  result.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }))

  return result
}
