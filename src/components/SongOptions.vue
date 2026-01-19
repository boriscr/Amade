<script setup>
import { ref, computed } from 'vue'
import { Info, Trash2, Image as ImageIcon, X, Music, Edit2, Check } from 'lucide-vue-next'
import { useI18n } from '../composables/useI18n'
import { useLibraryStore } from '../stores/library'
import { useFileSystem } from '../composables/useFileSystem'
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'
import { Haptics, ImpactStyle } from '@capacitor/haptics'

const props = defineProps({
  isVisible: Boolean,
  song: Object
})

const emit = defineEmits(['close'])
const { t } = useI18n()
const library = useLibraryStore()
const { deleteFile } = useFileSystem()

// Local UI states
const activeModal = ref(null) // 'metadata' | 'delete' | 'rename' | 'cover'
const newName = ref('')
const tempCover = ref(null)

const handleClose = () => {
  activeModal.value = null
  emit('close')
}

// Metadata Logic
const fileMetadata = computed(() => {
  if (!props.song) return []
  return [
    { label: 'Title', value: props.song.title },
    { label: 'Artist', value: props.song.artist || t('unknownArtist') },
    { label: 'Album', value: props.song.album || t('unknownAlbum') },
    { label: 'Path', value: props.song.path },
    { label: 'ID', value: props.song.id }
  ]
})

// Rename Logic
const startRename = () => {
  newName.value = props.song.title
  activeModal.value = 'rename'
}

const saveRename = async () => {
  if (newName.value.trim()) {
    library.updateSong(props.song.id, { title: newName.value.trim() })
    try {
      await Haptics.impact({ style: ImpactStyle.Light })
    } catch (e) {
      console.warn('Haptics not supported')
    }
    activeModal.value = null
  }
}

// Delete Logic
const confirmDelete = async () => {
  const success = await deleteFile(props.song)
  if (success) {
    await library.deleteSong(props.song.id)
    try {
      await Haptics.impact({ style: ImpactStyle.Medium })
    } catch (e) {
      console.warn('Haptics not supported')
    }
    handleClose()
  } else {
    // Optionally show an error if file deletion fails
    activeModal.value = null
  }
}

// Change Cover Logic
const changeCover = async () => {
  try {
    const image = await Camera.getPhoto({
      quality: 90,
      allowEditing: true,
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Photos
    })

    tempCover.value = image.dataUrl
    activeModal.value = 'cover'
  } catch (e) {
    console.error('Camera error', e)
  }
}

const saveCover = async () => {
  library.updateSong(props.song.id, { cover: tempCover.value })
  try {
    await Haptics.impact({ style: ImpactStyle.Light })
  } catch (e) {
    console.warn('Haptics not supported')
  }
  activeModal.value = null
}
</script>

<template>
  <div v-if="isVisible" class="modal-root">
    <transition name="fade">
      <div class="modal-overlay" @click="handleClose">
        <!-- Main Options Sheet -->
        <div v-if="!activeModal" class="options-sheet" @click.stop>
          <div class="sheet-header">
            <div class="song-preview">
              <div class="mini-cover">
                <div v-if="song?.cover" class="cover-img" :style="{ backgroundImage: `url(${song.cover})` }"></div>
                <div v-else class="generic-cover-gradient">
                  <Music :size="20" />
                </div>
              </div>
              <div class="text">
                <div class="title">{{ song?.title }}</div>
                <div class="artist">{{ song?.artist }}</div>
              </div>
            </div>
            <button class="close-btn" @click="handleClose">
              <X :size="20" />
            </button>
          </div>

          <div class="options-list">
            <button class="option" @click="activeModal = 'metadata'">
              <Info :size="20" />
              <span>{{ t('metadata') }}</span>
            </button>
            <button class="option" @click="startRename">
              <Edit2 :size="20" />
              <span>{{ t('editName') }}</span>
            </button>
            <button class="option" @click="changeCover">
              <ImageIcon :size="20" />
              <span>{{ t('changeCover') }}</span>
            </button>
            <button class="option delete" @click="activeModal = 'delete'">
              <Trash2 :size="20" />
              <span>{{ t('delete') }}</span>
            </button>
          </div>
        </div>

        <!-- Metadata Modal -->
        <div v-else-if="activeModal === 'metadata'" class="sub-modal" @click.stop>
          <div class="modal-header">
            <h3>{{ t('fileInfo') }}</h3>
            <button class="close-btn" @click="activeModal = null">
              <X :size="20" />
            </button>
          </div>
          <div class="metadata-list">
            <div v-for="item in fileMetadata" :key="item.label" class="metadata-item">
              <label>{{ item.label }}</label>
              <p>{{ item.value }}</p>
            </div>
          </div>
        </div>

        <!-- Rename Modal -->
        <div v-else-if="activeModal === 'rename'" class="sub-modal" @click.stop>
          <div class="modal-header">
            <h3>{{ t('editName') }}</h3>
            <button class="close-btn" @click="activeModal = null">
              <X :size="20" />
            </button>
          </div>
          <div class="input-container">
            <input v-model="newName" type="text" class="ios-input" @keyup.enter="saveRename" autofocus>
            <button class="save-btn" @click="saveRename">
              <Check :size="24" />
            </button>
          </div>
        </div>

        <!-- Delete Confirmation -->
        <div v-else-if="activeModal === 'delete'" class="sub-modal alert" @click.stop>
          <h3>{{ t('delete') }}</h3>
          <p>{{ t('deleteConfirm') }}</p>
          <div class="alert-actions">
            <button class="cancel" @click="activeModal = null">{{ t('cancel') }}</button>
            <button class="confirm" @click="confirmDelete">{{ t('confirm') }}</button>
          </div>
        </div>

        <!-- Cover Preview -->
        <div v-else-if="activeModal === 'cover'" class="sub-modal" @click.stop>
          <div class="modal-header">
            <h3>{{ t('changeCover') }}</h3>
            <button class="close-btn" @click="activeModal = null">
              <X :size="20" />
            </button>
          </div>
          <div class="cover-preview-container">
            <div class="preview-box" :style="{ backgroundImage: `url(${tempCover})` }"></div>
            <button class="ios-primary-btn" @click="saveCover">{{ t('save') }}</button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.modal-root {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 300;
}

.modal-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(5px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.options-sheet,
.sub-modal {
  width: 100%;
  background: var(--ios-bg);
  border-radius: 20px 20px 0 0;
  padding: 20px;
  padding-bottom: calc(20px + var(--safe-area-bottom));
  animation: slide-up 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.sheet-header,
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.song-preview {
  display: flex;
  gap: 12px;
  align-items: center;
}

.mini-cover {
  width: 50px;
  height: 50px;
  border-radius: 8px;
  overflow: hidden;
}

.cover-img {
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
}

.text .title {
  font-weight: 600;
  font-size: 16px;
}

.text .artist {
  font-size: 14px;
  color: var(--ios-secondary-text);
}

.options-list {
  display: flex;
  flex-direction: column;
  background: var(--ios-secondary-bg);
  border-radius: 12px;
  overflow: hidden;
}

.option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: none;
  border: none;
  border-bottom: 0.5px solid var(--ios-light-gray);
  width: 100%;
  text-align: left;
  font-size: 17px;
  color: var(--ios-text);
  cursor: pointer;
}

.option:last-child {
  border-bottom: none;
}

.option.delete {
  color: var(--ios-red);
}

.close-btn {
  background: var(--ios-secondary-bg);
  border: none;
  border-radius: 50%;
  padding: 8px;
  color: var(--ios-gray);
}

/* Sub Modals */
.sub-modal {
  align-self: center;
  width: 90%;
  border-radius: 20px;
  padding-bottom: 20px;
}

.metadata-list {
  max-height: 300px;
  overflow-y: auto;
}

.metadata-item {
  margin-bottom: 12px;
}

.metadata-item label {
  font-size: 12px;
  color: var(--ios-secondary-text);
  display: block;
}

.metadata-item p {
  font-size: 15px;
  margin: 2px 0;
  word-break: break-all;
}

.input-container {
  display: flex;
  gap: 12px;
  align-items: center;
}

.ios-input {
  flex: 1;
  background: var(--ios-secondary-bg);
  border: none;
  padding: 12px;
  border-radius: 8px;
  font-size: 17px;
  color: var(--ios-text);
}

.save-btn {
  background: var(--ios-blue);
  color: white;
  border: none;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.alert {
  text-align: center;
}

.alert-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 20px;
}

.alert-actions button {
  padding: 12px;
  border-radius: 12px;
  border: none;
  font-size: 17px;
  font-weight: 600;
  cursor: pointer;
}

.confirm {
  background: var(--ios-red);
  color: white;
}

.cancel {
  color: var(--ios-text);
  background: var(--ios-secondary-bg);
}

.cover-preview-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.preview-box {
  width: 200px;
  height: 200px;
  border-radius: 20px;
  background-size: cover;
  background-position: center;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
}

.ios-primary-btn {
  width: 100%;
  background: var(--ios-blue);
  color: white;
  border: none;
  padding: 12px;
  border-radius: 12px;
  font-weight: 600;
  font-size: 17px;
}

@keyframes slide-up {
  from {
    transform: translateY(100%);
  }

  to {
    transform: translateY(0);
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
