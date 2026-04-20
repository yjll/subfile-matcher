/**
 * 字符串预处理：去扩展名后的文件名标准化
 */
export function normalize(filename) {
  let s = filename
  // 转小写
  s = s.toLowerCase()
  // 剥离 [...] 和 (...) 中的内容
  s = s.replace(/\[[^\]]*\]/g, ' ')
  s = s.replace(/\([^)]*\)/g, ' ')
  // 替换常见分隔符为空格
  s = s.replace(/[._\-]+/g, ' ')
  // 去掉首尾空白并合并连续空格
  s = s.replace(/\s+/g, ' ').trim()
  return s
}

/**
 * 提取集数编号，支持: E01, EP01, S01E01, 第01集, 第1话 等
 * 返回标准化的编号字符串，如 "01", "12"；未匹配则返回 null
 */
export function extractEpisodeNumber(name) {
  const patterns = [
    /S\d+E(\d+)/i,        // S01E01
    /EP?(\d+)/i,          // E01, EP01
    /第(\d+)[集话期回]/,    // 第01集, 第1话
    /\b(\d{2,3})\b/       // 独立的2-3位数字 (如 "01", "12")
  ]

  for (const pattern of patterns) {
    const match = name.match(pattern)
    if (match) {
      return match[1].padStart(2, '0')
    }
  }
  return null
}

/**
 * 基于 bigram 的 Dice 系数计算
 */
export function diceSimilarity(a, b) {
  if (a === b) return 1
  if (a.length < 2 || b.length < 2) return 0

  const bigramsA = new Map()
  for (let i = 0; i < a.length - 1; i++) {
    const bigram = a.substring(i, i + 2)
    const count = bigramsA.get(bigram) || 0
    bigramsA.set(bigram, count + 1)
  }

  let intersection = 0
  for (let i = 0; i < b.length - 1; i++) {
    const bigram = b.substring(i, i + 2)
    const count = bigramsA.get(bigram) || 0
    if (count > 0) {
      bigramsA.set(bigram, count - 1)
      intersection++
    }
  }

  return (2.0 * intersection) / (a.length - 1 + b.length - 1)
}
