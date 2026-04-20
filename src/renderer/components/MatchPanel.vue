<template>
  <div class="match-panel" v-loading="loading">
    <div class="panel-header">
      <h3>匹配结果</h3>
      <span class="match-count">{{ matches.length }} 组匹配</span>
    </div>
    <div class="matches-content">
      <div v-if="matches.length === 0" class="empty-state">
        <el-empty description="请先选择视频和字幕目录，然后点击「自动匹配」" />
      </div>
      <el-table v-else :data="matches" stripe style="width: 100%" max-height="100%">
        <el-table-column type="index" label="#" width="50" align="center" />
        <el-table-column label="视频文件" min-width="200">
          <template #default="{ row }">
            <span class="video-name" :title="row.video.name">{{ row.video.name }}</span>
          </template>
        </el-table-column>
        <el-table-column label="匹配字幕" min-width="220">
          <template #default="{ row, $index }">
            <el-select
              :model-value="row.subtitle ? row.subtitle.path : ''"
              placeholder="未匹配"
              clearable
              filterable
              style="width: 100%"
              @update:model-value="(val) => $emit('updateMatch', $index, val)"
              @clear="$emit('clearMatch', $index)"
            >
              <el-option
                v-for="sub in subtitleFiles"
                :key="sub.path"
                :label="sub.name"
                :value="sub.path"
              />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="相似度" width="100" align="center">
          <template #default="{ row }">
            <el-tag
              v-if="row.subtitle"
              :type="getSimilarityType(row.similarity)"
              size="small"
            >
              {{ row.manual ? '手动' : Math.round(row.similarity * 100) + '%' }}
            </el-tag>
            <el-tag v-else type="danger" size="small">未匹配</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup>
defineProps({
  matches: { type: Array, default: () => [] },
  subtitleFiles: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false }
})

defineEmits(['updateMatch', 'clearMatch'])

function getSimilarityType(similarity) {
  if (similarity >= 0.7) return 'success'
  if (similarity >= 0.4) return 'warning'
  return 'danger'
}
</script>

<style scoped>
.match-panel {
  height: 40%;
  border-top: 1px solid #e4e7ed;
  background-color: #fff;
  display: flex;
  flex-direction: column;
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

.match-count {
  font-size: 12px;
  color: #909399;
}

.matches-content {
  flex: 1;
  overflow: auto;
  padding: 8px;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.video-name {
  font-size: 13px;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: block;
}
</style>
