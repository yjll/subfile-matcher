import fs from 'fs'
import path from 'path'

/**
 * 将匹配的字幕复制到视频目录并重命名
 * 新文件名 = 视频文件名 (无扩展名) + 字幕原始扩展名
 */
export function applyMatches(matches, targetDir) {
  console.log('=== 开始复制字幕文件 ===')
  console.log('目标目录:', targetDir)
  console.log('匹配数量:', matches.length)
  
  const result = {
    success: true,
    copied: 0,
    failed: [],
    skipped: []
  }

  for (const match of matches) {
    if (!match.subtitle) {
      console.log('跳过：无字幕文件', match.video.name)
      continue
    }

    const subtitleExt = match.subtitle.ext
    const newName = match.video.nameWithoutExt + subtitleExt
    const targetPath = path.join(targetDir, newName)

    console.log('\n处理文件:')
    console.log('  视频:', match.video.name)
    console.log('  字幕源路径:', match.subtitle.path)
    console.log('  目标路径:', targetPath)

    try {
      // 检查源文件是否存在
      if (!fs.existsSync(match.subtitle.path)) {
        console.error('  ❌ 源文件不存在')
        result.failed.push(`源文件不存在：${match.subtitle.name}`)
        continue
      }

      // 检查目标文件是否已存在
      if (fs.existsSync(targetPath)) {
        const sourceStat = fs.statSync(match.subtitle.path)
        const targetStat = fs.statSync(targetPath)
        
        console.log('  源文件大小:', sourceStat.size, '字节')
        console.log('  目标文件大小:', targetStat.size, '字节')
        console.log('  源文件修改时间:', sourceStat.mtimeMs)
        console.log('  目标文件修改时间:', targetStat.mtimeMs)
        
        // 如果是同一个文件（源文件和目标文件路径相同），跳过
        if (path.resolve(match.subtitle.path) === path.resolve(targetPath)) {
          console.log('  ⏭️ 跳过：源文件和目标文件是同一个文件')
          result.skipped.push(`${match.subtitle.name} (已是目标文件)`)
          continue
        }
        
        // 如果文件大小和修改时间都相同，说明是同一个文件，跳过
        if (sourceStat.size === targetStat.size && 
            Math.abs(sourceStat.mtimeMs - targetStat.mtimeMs) < 1000) {
          console.log('  ⏭️ 跳过：文件已存在且内容相同')
          result.skipped.push(newName)
          continue
        }
      } else {
        console.log('  目标文件不存在，可以复制')
      }

      // 确保目标目录存在
      if (!fs.existsSync(targetDir)) {
        console.log('  创建目标目录:', targetDir)
        fs.mkdirSync(targetDir, { recursive: true })
      }

      // 执行复制操作
      console.log('  📋 正在复制...')
      fs.copyFileSync(match.subtitle.path, targetPath)
      console.log('  ✅ 复制成功')
      result.copied++
    } catch (err) {
      console.error('  ❌ 复制失败:', err.message)
      console.error('完整错误:', err)
      result.failed.push(`${match.subtitle.name}: ${err.message}`)
      console.error(`复制失败：${match.subtitle.path} -> ${targetPath}`, err)
    }
  }

  console.log('\n=== 复制完成 ===')
  console.log('成功:', result.copied)
  console.log('跳过:', result.skipped.length)
  console.log('失败:', result.failed.length)
  if (result.failed.length > 0) {
    console.error('失败详情:', result.failed)
  }

  if (result.failed.length > 0) {
    result.success = false
  }

  return result
}
