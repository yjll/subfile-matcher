<template>
  <div class="app-container">
    <Toolbar
      :video-dir="videoDir"
      :subtitle-dir="subtitleDir"
      :video-count="videoFiles.length"
      :subtitle-count="subtitleFiles.length"
      :can-match="hasFiles"
      :can-apply="matchedCount > 0"
      :matched-count="matchedCount"
      :loading="loading"
      :applying="applying"
      @select-video="selectVideoDir"
      @select-subtitle="selectSubtitleDir"
      @auto-match="handleAutoMatch"
      @apply="handleApply"
      @clear-all="handleClearAll"
    />
    <div class="main-content">
      <div class="left-panel">
        <div class="panel-header">
          <h3>视频文件</h3>
          <span class="file-count">{{ videoFiles.length }} 个文件</span>
        </div>
        <div 
          class="file-list" 
          v-loading="loading"
          @dragover="onDragOver"
          @drop="onVideoDrop"
        >
          <el-empty v-if="videoFiles.length === 0" description="请先选择视频目录" />
          <div 
            v-else 
            v-for="(video, index) in videoFiles" 
            :key="video.path" 
            class="file-item"
            draggable="true"
            :class="{ 
              'highlighted': draggedSubtitle && matches.some(m => m.video.path === video.path && m.subtitle?.path === draggedSubtitle.path),
              'drag-source': draggedVideo && draggedVideo.path === video.path
            }"
            @dragstart="onVideoDragStart($event, video)"
            @dragenter="onDragEnter"
            @dragleave="onDragLeave"
            @drop="onVideoItemDrop($event, video)"
          >
            <span class="file-name" :title="video.name">{{ video.name }}</span>
          </div>
        </div>
      </div>
      <div class="right-panel">
        <div class="panel-header">
          <h3>字幕文件</h3>
          <span class="file-count">{{ subtitleFiles.length }} 个文件</span>
        </div>
        <div 
          class="file-list" 
          v-loading="loading"
          @dragover.prevent="onDragOver"
          @drop="onSubtitleDrop"
        >
          <el-empty v-if="subtitleFiles.length === 0" description="请先选择字幕目录" />
          <div 
            v-else 
            v-for="(sub, index) in subtitleFiles" 
            :key="sub.path" 
            class="file-item"
            draggable="true"
            :class="{ 
              'highlighted': draggedVideo && matches.some(m => m.video.path === draggedVideo.path && m.subtitle?.path === sub.path),
              'drag-source': draggedSubtitle && draggedSubtitle.path === sub.path
            }"
            @dragstart="onSubtitleDragStart($event, sub)"
            @dragenter="onDragEnter"
            @dragleave="onDragLeave"
            @drop="onSubtitleItemDrop($event, sub)"
          >
            <span class="file-name" :title="sub.name">{{ sub.name }}</span>
          </div>
        </div>
      </div>
    </div>
    <MatchPanel
      :matches="matches"
      :subtitle-files="subtitleFiles"
      :loading="loading"
      @update-match="handleUpdateMatch"
      @clear-match="handleClearMatch"
    />
    <div class="status-bar" v-if="matches.length > 0">
      <span>
        已匹配 <strong>{{ matchedCount }}</strong> / {{ totalCount }}，
        未匹配 <strong>{{ unmatchedCount }}</strong>
      </span>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import Toolbar from './components/Toolbar.vue'
import MatchPanel from './components/MatchPanel.vue'
import { useFileSelection } from './composables/useFileSelection'
import { useMatching } from './composables/useMatching'

const draggedVideo = ref(null)
const draggedSubtitle = ref(null)
const dragOverVideo = ref(false)
const dragOverSubtitle = ref(false)

const {
  videoDir,
  subtitleDir,
  videoFiles,
  subtitleFiles,
  loading,
  selectVideoDir,
  selectSubtitleDir,
  hasFiles
} = useFileSelection()

const {
  matches,
  applying,
  runAutoMatch,
  updateMatch,
  clearMatch,
  applyAllMatches,
  matchedCount,
  totalCount,
  unmatchedCount
} = useMatching()

// Video drag handlers
function onVideoDragStart(event, video) {
  draggedVideo.value = video
  draggedSubtitle.value = null
  event.dataTransfer.effectAllowed = 'move'
}

// Subtitle drag handlers
function onSubtitleDragStart(event, subtitle) {
  draggedSubtitle.value = subtitle
  draggedVideo.value = null
  event.dataTransfer.effectAllowed = 'move'
}

function onDragOver(event) {
  event.preventDefault()
  event.dataTransfer.dropEffect = 'move'
  return false
}

function onDragEnter(event) {
  event.preventDefault()
  const target = event.target.closest('.file-item')
  if (target) {
    if (draggedSubtitle.value) {
      target.classList.add('drag-over')
    } else if (draggedVideo.value) {
      target.classList.add('drag-over')
    }
  }
}

function onDragLeave(event) {
  const target = event.target.closest('.file-item')
  if (target) {
    target.classList.remove('drag-over')
  }
}

// Drop handlers
function onVideoDrop(event) {
  event.preventDefault()
  if (!draggedSubtitle.value) return
  
  const dropTarget = event.target.closest('.file-item')
  if (!dropTarget) return
  
  const videoName = Array.from(dropTarget.querySelectorAll('.file-name'))
    .map(el => el.textContent)
    .find(name => videoFiles.value.find(v => v.name === name))
  
  const video = videoFiles.value.find(v => v.name === videoName)
  if (video) {
    createOrUpdateMatch(video, draggedSubtitle.value)
    ElMessage.success(`已手动匹配：${video.name} → ${draggedSubtitle.value.name}`)
  }
  
  resetDragState()
}

function onSubtitleDrop(event) {
  event.preventDefault()
  if (!draggedVideo.value) return
  
  const dropTarget = event.target.closest('.file-item')
  if (!dropTarget) return
  
  const subtitleName = Array.from(dropTarget.querySelectorAll('.file-name'))
    .map(el => el.textContent)
    .find(name => subtitleFiles.value.find(s => s.name === name))
  
  const subtitle = subtitleFiles.value.find(s => s.name === subtitleName)
  if (subtitle) {
    createOrUpdateMatch(draggedVideo.value, subtitle)
    ElMessage.success(`已手动匹配：${draggedVideo.value.name} → ${subtitle.name}`)
  }
  
  resetDragState()
}

function onVideoItemDrop(event, video) {
  event.preventDefault()
  event.stopPropagation()
  
  if (draggedSubtitle.value) {
    createOrUpdateMatch(video, draggedSubtitle.value)
    ElMessage.success(`已手动匹配：${video.name} → ${draggedSubtitle.value.name}`)
  }
  
  resetDragState()
}

function onSubtitleItemDrop(event, subtitle) {
  event.preventDefault()
  event.stopPropagation()
  
  if (draggedVideo.value) {
    createOrUpdateMatch(draggedVideo.value, subtitle)
    ElMessage.success(`已手动匹配：${draggedVideo.value.name} → ${subtitle.name}`)
  }
  
  resetDragState()
}

function createOrUpdateMatch(video, subtitle) {
  const existingMatchIndex = matches.value.findIndex(m => m.video.path === video.path)
  
  if (existingMatchIndex >= 0) {
    updateMatch(existingMatchIndex, subtitle.path, subtitleFiles.value)
  } else {
    matches.value.push({
      video: video,
      subtitle: subtitle,
      similarity: 1,
      manual: true
    })
  }
}

function resetDragState() {
  // 移除所有 drag-over 样式
  document.querySelectorAll('.file-item.drag-over').forEach(el => {
    el.classList.remove('drag-over')
  })
  
  draggedVideo.value = null
  draggedSubtitle.value = null
  dragOverVideo.value = false
  dragOverSubtitle.value = false
}

async function handleAutoMatch() {
  await runAutoMatch(videoFiles.value, subtitleFiles.value)
  ElMessage.success(`自动匹配完成：${matchedCount.value} 个匹配，${unmatchedCount.value} 个未匹配`)
}

function handleUpdateMatch(index, subtitlePath) {
  updateMatch(index, subtitlePath, subtitleFiles.value)
}

function handleClearMatch(index) {
  clearMatch(index)
}

function handleClearAll() {
  matches.value = []
  ElMessage.success('已清空所有匹配结果')
}

async function handleApply() {
  try {
    await ElMessageBox.confirm(
      `将复制 ${matchedCount.value} 个字幕文件到视频目录，是否继续？`,
      '确认复制',
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
  } catch {
    return
  }

  const result = await applyAllMatches(videoDir.value)
  if (!result) return

  if (result.success && result.failed.length === 0) {
    let message = `复制完成！成功复制 ${result.copied} 个字幕文件`
    if (result.skipped.length > 0) {
      message += `，跳过 ${result.skipped.length} 个已存在的文件`
    }
    ElMessage.success(message)
  } else {
    let message = `部分完成：成功 ${result.copied} 个`
    if (result.skipped.length > 0) {
      message += `，跳过 ${result.skipped.length} 个`
    }
    if (result.failed.length > 0) {
      message += `，失败 ${result.failed.length} 个`
    }
    ElMessage.warning(message)
    if (result.failed.length > 0) {
      console.warn('复制失败的文件:', result.failed)
      // 显示前几个失败的详细信息
      const failedDetails = result.failed.slice(0, 3).join('\n')
      if (result.failed.length > 3) {
        console.warn(`... 还有 ${result.failed.length - 3} 个失败`)
      }
      ElMessage({
        message: `失败原因:\n${failedDetails}`,
        type: 'error',
        duration: 5000,
        dangerouslyUseHTMLString: true
      })
    }
  }
}
</script>

<style scoped>
.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}

.main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
  gap: 1px;
  background-color: #e4e7ed;
}

.left-panel, .right-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #fff;
  overflow: hidden;
}

.panel-header {
  padding: 12px 16px;
  border-bottom: 1px solid #e4e7ed;
  background-color: #f5f7fa;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.panel-header h3 {
  margin: 0;
  font-size: 14px;
  color: #303133;
  font-weight: 600;
}

.file-count {
  font-size: 12px;
  color: #909399;
}

.file-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.file-item {
  padding: 8px 12px;
  margin-bottom: 4px;
  border-radius: 4px;
  background-color: #fafafa;
  border: 1px solid #ebeef5;
  transition: all 0.2s;
  user-select: none;
}

.file-item:hover {
  background-color: #ecf5ff;
  border-color: #d9ecff;
  cursor: grab;
}

.file-item:active {
  cursor: grabbing;
}

.file-item.drag-source {
  opacity: 0.6;
  background-color: #e6f7ff;
  border-color: #1890ff;
  transform: scale(0.98);
}

.file-item.highlighted {
  background-color: #f0f9ff;
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.file-item.drag-over {
  background-color: #d6e4ff;
  border-color: #597ef7;
  box-shadow: 0 0 0 2px rgba(89, 126, 247, 0.3);
  transform: scale(1.02);
}


.file-name {
  font-size: 13px;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: block;
}

.status-bar {
  padding: 8px 20px;
  border-top: 1px solid #e4e7ed;
  background: #fafafa;
  font-size: 13px;
  color: #606266;
  flex-shrink: 0;
}
.status-bar strong {
  color: #409eff;
}
</style>
