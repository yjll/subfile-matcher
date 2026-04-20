import { ref, computed } from 'vue'

export function useMatching() {
  const matches = ref([])
  const applying = ref(false)

  async function runAutoMatch(videoFiles, subtitleFiles) {
    matches.value = await window.electronAPI.autoMatch(videoFiles, subtitleFiles)
  }

  function updateMatch(index, subtitle, subtitleFiles) {
    if (index < 0 || index >= matches.value.length) return
    const match = { ...matches.value[index] }
    if (subtitle) {
      match.subtitle = subtitleFiles.find((s) => s.path === subtitle) || null
      match.similarity = subtitle ? 1 : 0
      match.manual = true
    } else {
      match.subtitle = null
      match.similarity = 0
      match.manual = false
    }
    matches.value[index] = match
  }

  function clearMatch(index) {
    if (index < 0 || index >= matches.value.length) return
    matches.value[index] = {
      ...matches.value[index],
      subtitle: null,
      similarity: 0,
      manual: false
    }
  }

  async function applyAllMatches(targetDir) {
    const validMatches = matches.value.filter((m) => m.subtitle)
    if (validMatches.length === 0) {
      console.warn('没有有效的匹配记录')
      return null
    }
    
    console.log('=== 准备复制字幕文件 ===')
    console.log('目标目录:', targetDir)
    console.log('有效匹配数量:', validMatches.length)
    console.log('匹配详情:')
    validMatches.forEach((m, i) => {
      console.log(`  ${i + 1}. 视频：${m.video.name} -> 字幕：${m.subtitle.name}`)
    })
    
    // 将匹配数据转换为可序列化的纯 JSON 对象
    const serializableMatches = validMatches.map(m => ({
      video: {
        name: m.video.name,
        path: m.video.path,
        nameWithoutExt: m.video.nameWithoutExt,
        ext: m.video.ext
      },
      subtitle: {
        name: m.subtitle.name,
        path: m.subtitle.path,
        nameWithoutExt: m.subtitle.nameWithoutExt,
        ext: m.subtitle.ext
      }
    }))
    
    applying.value = true
    try {
      const result = await window.electronAPI.applyMatches(serializableMatches, targetDir)
      console.log('复制结果:', result)
      return result
    } catch (err) {
      console.error('复制过程发生错误:', err)
      throw err
    } finally {
      applying.value = false
    }
  }

  const matchedCount = computed(() => matches.value.filter((m) => m.subtitle).length)
  const totalCount = computed(() => matches.value.length)
  const unmatchedCount = computed(() => totalCount.value - matchedCount.value)

  return {
    matches,
    applying,
    runAutoMatch,
    updateMatch,
    clearMatch,
    applyAllMatches,
    matchedCount,
    totalCount,
    unmatchedCount
  }
}
