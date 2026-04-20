import { ref, computed } from 'vue'

export function useFileSelection() {
  const videoDir = ref('')
  const subtitleDir = ref('')
  const videoFiles = ref([])
  const subtitleFiles = ref([])
  const loading = ref(false)

  async function selectVideoDir() {
    const dir = await window.electronAPI.selectDirectory('选择视频目录')
    if (!dir) return
    videoDir.value = dir
    loading.value = true
    try {
      videoFiles.value = await window.electronAPI.scanFiles(dir, 'video')
    } finally {
      loading.value = false
    }
  }

  async function selectSubtitleDir() {
    const dir = await window.electronAPI.selectDirectory('选择字幕目录')
    if (!dir) return
    subtitleDir.value = dir
    loading.value = true
    try {
      subtitleFiles.value = await window.electronAPI.scanFiles(dir, 'subtitle')
    } finally {
      loading.value = false
    }
  }

  const hasFiles = computed(() => videoFiles.value.length > 0 && subtitleFiles.value.length > 0)

  return {
    videoDir,
    subtitleDir,
    videoFiles,
    subtitleFiles,
    loading,
    selectVideoDir,
    selectSubtitleDir,
    hasFiles
  }
}
