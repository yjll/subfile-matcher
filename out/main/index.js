"use strict";
const electron = require("electron");
const path = require("path");
const fs = require("fs");
const VIDEO_EXTS = [".mp4", ".mkv", ".avi", ".rmvb", ".flv", ".wmv"];
const SUBTITLE_EXTS = [".srt", ".ass", ".ssa", ".sub"];
function scanDirectory(dirPath, type) {
  const allowedExts = type === "video" ? VIDEO_EXTS : SUBTITLE_EXTS;
  let files;
  try {
    files = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return [];
  }
  const result = files.filter((entry) => {
    if (!entry.isFile()) return false;
    const ext = path.extname(entry.name).toLowerCase();
    return allowedExts.includes(ext);
  }).map((entry) => ({
    name: entry.name,
    path: path.join(dirPath, entry.name),
    nameWithoutExt: path.basename(entry.name, path.extname(entry.name)),
    ext: path.extname(entry.name).toLowerCase()
  }));
  result.sort((a, b) => a.name.localeCompare(b.name, "zh-CN", { numeric: true }));
  return result;
}
function normalize(filename) {
  let s = filename;
  s = s.toLowerCase();
  s = s.replace(/\[[^\]]*\]/g, " ");
  s = s.replace(/\([^)]*\)/g, " ");
  s = s.replace(/[._\-]+/g, " ");
  s = s.replace(/\s+/g, " ").trim();
  return s;
}
function extractEpisodeNumber(name) {
  const patterns = [
    /S\d+E(\d+)/i,
    // S01E01
    /EP?(\d+)/i,
    // E01, EP01
    /第(\d+)[集话期回]/,
    // 第01集, 第1话
    /\b(\d{2,3})\b/
    // 独立的2-3位数字 (如 "01", "12")
  ];
  for (const pattern of patterns) {
    const match = name.match(pattern);
    if (match) {
      return match[1].padStart(2, "0");
    }
  }
  return null;
}
function diceSimilarity(a, b) {
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const bigramsA = /* @__PURE__ */ new Map();
  for (let i = 0; i < a.length - 1; i++) {
    const bigram = a.substring(i, i + 2);
    const count = bigramsA.get(bigram) || 0;
    bigramsA.set(bigram, count + 1);
  }
  let intersection = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bigram = b.substring(i, i + 2);
    const count = bigramsA.get(bigram) || 0;
    if (count > 0) {
      bigramsA.set(bigram, count - 1);
      intersection++;
    }
  }
  return 2 * intersection / (a.length - 1 + b.length - 1);
}
function autoMatch(videos, subtitles) {
  const THRESHOLD = 0.3;
  const results = videos.map((v) => ({
    video: v,
    subtitle: null,
    similarity: 0,
    manual: false
  }));
  const assignedSubtitles = /* @__PURE__ */ new Set();
  const videoEpisodes = videos.map((v) => extractEpisodeNumber(v.nameWithoutExt));
  const subtitleEpisodes = subtitles.map((s) => extractEpisodeNumber(s.nameWithoutExt));
  for (let vi = 0; vi < videos.length; vi++) {
    if (!videoEpisodes[vi]) continue;
    for (let si = 0; si < subtitles.length; si++) {
      if (assignedSubtitles.has(si)) continue;
      if (subtitleEpisodes[si] === videoEpisodes[vi]) {
        results[vi].subtitle = subtitles[si];
        results[vi].similarity = 1;
        assignedSubtitles.add(si);
        break;
      }
    }
  }
  const pairs = [];
  for (let vi = 0; vi < videos.length; vi++) {
    if (results[vi].subtitle) continue;
    const normalizedVideo = normalize(videos[vi].nameWithoutExt);
    for (let si = 0; si < subtitles.length; si++) {
      if (assignedSubtitles.has(si)) continue;
      const normalizedSub = normalize(subtitles[si].nameWithoutExt);
      const sim = diceSimilarity(normalizedVideo, normalizedSub);
      if (sim >= THRESHOLD) {
        pairs.push({ vi, si, sim });
      }
    }
  }
  pairs.sort((a, b) => b.sim - a.sim);
  for (const { vi, si, sim } of pairs) {
    if (results[vi].subtitle) continue;
    if (assignedSubtitles.has(si)) continue;
    results[vi].subtitle = subtitles[si];
    results[vi].similarity = Math.round(sim * 100) / 100;
    assignedSubtitles.add(si);
  }
  return results;
}
function applyMatches(matches, targetDir) {
  console.log("=== 开始复制字幕文件 ===");
  console.log("目标目录:", targetDir);
  console.log("匹配数量:", matches.length);
  const result = {
    success: true,
    copied: 0,
    failed: [],
    skipped: []
  };
  for (const match of matches) {
    if (!match.subtitle) {
      console.log("跳过：无字幕文件", match.video.name);
      continue;
    }
    const subtitleExt = match.subtitle.ext;
    const newName = match.video.nameWithoutExt + subtitleExt;
    const targetPath = path.join(targetDir, newName);
    console.log("\n处理文件:");
    console.log("  视频:", match.video.name);
    console.log("  字幕源路径:", match.subtitle.path);
    console.log("  目标路径:", targetPath);
    try {
      if (!fs.existsSync(match.subtitle.path)) {
        console.error("  ❌ 源文件不存在");
        result.failed.push(`源文件不存在：${match.subtitle.name}`);
        continue;
      }
      if (fs.existsSync(targetPath)) {
        const sourceStat = fs.statSync(match.subtitle.path);
        const targetStat = fs.statSync(targetPath);
        console.log("  源文件大小:", sourceStat.size, "字节");
        console.log("  目标文件大小:", targetStat.size, "字节");
        console.log("  源文件修改时间:", sourceStat.mtimeMs);
        console.log("  目标文件修改时间:", targetStat.mtimeMs);
        if (path.resolve(match.subtitle.path) === path.resolve(targetPath)) {
          console.log("  ⏭️ 跳过：源文件和目标文件是同一个文件");
          result.skipped.push(`${match.subtitle.name} (已是目标文件)`);
          continue;
        }
        if (sourceStat.size === targetStat.size && Math.abs(sourceStat.mtimeMs - targetStat.mtimeMs) < 1e3) {
          console.log("  ⏭️ 跳过：文件已存在且内容相同");
          result.skipped.push(newName);
          continue;
        }
      } else {
        console.log("  目标文件不存在，可以复制");
      }
      if (!fs.existsSync(targetDir)) {
        console.log("  创建目标目录:", targetDir);
        fs.mkdirSync(targetDir, { recursive: true });
      }
      console.log("  📋 正在复制...");
      fs.copyFileSync(match.subtitle.path, targetPath);
      console.log("  ✅ 复制成功");
      result.copied++;
    } catch (err) {
      console.error("  ❌ 复制失败:", err.message);
      console.error("完整错误:", err);
      result.failed.push(`${match.subtitle.name}: ${err.message}`);
      console.error(`复制失败：${match.subtitle.path} -> ${targetPath}`, err);
    }
  }
  console.log("\n=== 复制完成 ===");
  console.log("成功:", result.copied);
  console.log("跳过:", result.skipped.length);
  console.log("失败:", result.failed.length);
  if (result.failed.length > 0) {
    console.error("失败详情:", result.failed);
  }
  if (result.failed.length > 0) {
    result.success = false;
  }
  return result;
}
function registerIpcHandlers(mainWindow) {
  electron.ipcMain.handle("dialog:selectDirectory", async (_event, { title }) => {
    const result = await electron.dialog.showOpenDialog(mainWindow, {
      title: title || "选择目录",
      properties: ["openDirectory"]
    });
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0];
  });
  electron.ipcMain.handle("files:scan", async (_event, { dirPath, type }) => {
    return scanDirectory(dirPath, type);
  });
  electron.ipcMain.handle("match:auto", async (_event, { videos, subtitles }) => {
    return autoMatch(videos, subtitles);
  });
  electron.ipcMain.handle("match:apply", async (_event, { matches, targetDir }) => {
    console.log("\n=== IPC 收到复制请求 ===");
    console.log("目标目录:", targetDir);
    console.log("匹配数量:", matches.length);
    if (matches.length > 0) {
      console.log("第一个匹配:");
      console.log("  视频:", matches[0].video);
      console.log("  字幕:", matches[0].subtitle);
    }
    return applyMatches(matches, targetDir);
  });
}
function createWindow() {
  const mainWindow = new electron.BrowserWindow({
    width: 1e3,
    height: 700,
    minWidth: 800,
    minHeight: 600,
    title: "SynSub - 字幕匹配工具",
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  registerIpcHandlers(mainWindow);
  if (process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
  }
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    electron.shell.openExternal(url);
    return { action: "deny" };
  });
}
electron.app.whenReady().then(() => {
  createWindow();
  electron.app.on("activate", () => {
    if (electron.BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    electron.app.quit();
  }
});
