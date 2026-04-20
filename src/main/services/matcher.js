import { normalize, extractEpisodeNumber, diceSimilarity } from '../utils/string-similarity'

/**
 * 自动匹配视频和字幕文件
 * 第一轮：集数编号精确匹配
 * 第二轮：Dice 相似度贪心匹配
 */
export function autoMatch(videos, subtitles) {
  const THRESHOLD = 0.3

  // 初始化结果：每个视频一条记录
  const results = videos.map((v) => ({
    video: v,
    subtitle: null,
    similarity: 0,
    manual: false
  }))

  // 跟踪已分配的字幕索引
  const assignedSubtitles = new Set()

  // ---- 第一轮：集数编号精确匹配 ----
  const videoEpisodes = videos.map((v) => extractEpisodeNumber(v.nameWithoutExt))
  const subtitleEpisodes = subtitles.map((s) => extractEpisodeNumber(s.nameWithoutExt))

  for (let vi = 0; vi < videos.length; vi++) {
    if (!videoEpisodes[vi]) continue

    for (let si = 0; si < subtitles.length; si++) {
      if (assignedSubtitles.has(si)) continue
      if (subtitleEpisodes[si] === videoEpisodes[vi]) {
        results[vi].subtitle = subtitles[si]
        results[vi].similarity = 1
        assignedSubtitles.add(si)
        break
      }
    }
  }

  // ---- 第二轮：Dice 相似度贪心匹配 ----
  // 计算未匹配视频和字幕之间的相似度矩阵
  const pairs = []
  for (let vi = 0; vi < videos.length; vi++) {
    if (results[vi].subtitle) continue // 已匹配跳过
    const normalizedVideo = normalize(videos[vi].nameWithoutExt)

    for (let si = 0; si < subtitles.length; si++) {
      if (assignedSubtitles.has(si)) continue
      const normalizedSub = normalize(subtitles[si].nameWithoutExt)
      const sim = diceSimilarity(normalizedVideo, normalizedSub)
      if (sim >= THRESHOLD) {
        pairs.push({ vi, si, sim })
      }
    }
  }

  // 按相似度降序排序，贪心分配
  pairs.sort((a, b) => b.sim - a.sim)

  for (const { vi, si, sim } of pairs) {
    if (results[vi].subtitle) continue
    if (assignedSubtitles.has(si)) continue
    results[vi].subtitle = subtitles[si]
    results[vi].similarity = Math.round(sim * 100) / 100
    assignedSubtitles.add(si)
  }

  return results
}
