<template>
  <div class="toolbar">
    <div class="dir-section">
      <div class="dir-row">
        <span class="dir-label">视频目录</span>
        <el-input :model-value="videoDir" placeholder="请选择视频目录" readonly class="dir-input" />
        <el-button type="primary" @click="$emit('selectVideo')">
          <el-icon><FolderOpened /></el-icon>
          选择
        </el-button>
        <el-tag v-if="videoCount > 0" type="info" class="file-count">{{ videoCount }} 个视频</el-tag>
      </div>
      <div class="dir-row">
        <span class="dir-label">字幕目录</span>
        <el-input :model-value="subtitleDir" placeholder="请选择字幕目录" readonly class="dir-input" />
        <el-button type="primary" @click="$emit('selectSubtitle')">
          <el-icon><FolderOpened /></el-icon>
          选择
        </el-button>
        <el-tag v-if="subtitleCount > 0" type="info" class="file-count">{{ subtitleCount }} 个字幕</el-tag>
      </div>
    </div>
    <div class="action-section">
      <el-button
        type="success"
        :disabled="!canMatch"
        :loading="loading"
        @click="$emit('autoMatch')"
      >
        自动匹配
      </el-button>
      <el-button
        type="warning"
        :disabled="!canApply"
        :loading="applying"
        @click="$emit('apply')"
      >
        确认并复制
      </el-button>
      <el-button
        type="danger"
        :disabled="matchedCount === 0"
        @click="$emit('clearAll')"
      >
        清空匹配
      </el-button>
    </div>
    <div class="hint-section">
      <el-text type="info" size="small">
        <el-icon><InfoFilled /></el-icon>
        提示：支持双向拖拽匹配 - 拖拽字幕到视频，或拖拽视频到字幕
      </el-text>
    </div>
  </div>
</template>

<script setup>
import { FolderOpened, InfoFilled } from '@element-plus/icons-vue'

defineProps({
  videoDir: { type: String, default: '' },
  subtitleDir: { type: String, default: '' },
  videoCount: { type: Number, default: 0 },
  subtitleCount: { type: Number, default: 0 },
  canMatch: { type: Boolean, default: false },
  canApply: { type: Boolean, default: false },
  matchedCount: { type: Number, default: 0 },
  loading: { type: Boolean, default: false },
  applying: { type: Boolean, default: false }
})

defineEmits(['selectVideo', 'selectSubtitle', 'autoMatch', 'apply', 'clearAll'])
</script>

<style scoped>
.toolbar {
  padding: 16px 20px;
  border-bottom: 1px solid #e4e7ed;
  background: #fafafa;
}
.dir-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.dir-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.dir-label {
  flex-shrink: 0;
  width: 60px;
  font-size: 14px;
  color: #606266;
}
.dir-input {
  flex: 1;
}
.file-count {
  flex-shrink: 0;
}
.action-section {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 14px;
}
.hint-section {
  margin-top: 12px;
  text-align: center;
}
</style>
