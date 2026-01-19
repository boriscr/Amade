<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from '../composables/useI18n'
import { useLibraryStore } from '../stores/library'
import { usePlayerStore } from '../stores/player'
import { useFileSystem } from '../composables/useFileSystem'
import { App } from '@capacitor/app'
import SongItem from '../components/SongItem.vue'
import AlbumCard from '../components/AlbumCard.vue'
import SongOptions from '../components/SongOptions.vue'
import { Shuffle, ChevronLeft, Music } from 'lucide-vue-next'

const { t } = useI18n()
const library = useLibraryStore()
const player = usePlayerStore()

const activeTab = ref('all') // 'all' or 'albums'

const setTab = (tab) => {
  activeTab.value = tab
  selectedAlbum.value = null
}

const playSong = (song, index) => {
  player.playlist = library.songs
  player.setTrack(song, index)
}

const shuffleAll = () => {
  player.playlist = [...library.songs].sort(() => Math.random() - 0.5)
  player.isShuffle = true
  player.setTrack(player.playlist[0], 0)
}

const selectedSong = ref(null)
const selectedAlbum = ref(null)
const showOptions = ref(false)

const openOptions = (song) => {
  selectedSong.value = song
  showOptions.value = true
}

const selectAlbum = (album) => {
  selectedAlbum.value = album
}

const clearAlbum = () => {
  selectedAlbum.value = null
}

const { scanFiles, requestPermissions } = useFileSystem()

const playAlbumSong = (song, index) => {
  player.playlist = selectedAlbum.value.songs
  player.setTrack(song, index)
}

const handlePermissionRetry = async () => {
  const granted = await requestPermissions()
  if (granted) {
    await scanFiles()
  }
}

// Back Button Handling
let backListener = null

onMounted(async () => {
  backListener = await App.addListener('backButton', () => {
    if (showOptions.value) {
      showOptions.value = false
    } else if (selectedAlbum.value) {
      clearAlbum()
    } else {
      // Exit is handled by system if no listeners consume it
    }
  })
})

onUnmounted(() => {
  if (backListener) backListener.remove()
})
</script>

<template>
  <div class="view library-view">
    <header class="ios-header">
      <h1>Amade</h1>
    </header>

    <div class="tabs">
      <button :class="{ active: activeTab === 'all' }" @click="setTab('all')">{{ t('all') }}</button>
      <button :class="{ active: activeTab === 'albums' }" @click="setTab('albums')">{{ t('albums') }}</button>
    </div>

    <div class="content">
      <div v-if="activeTab === 'all'">
        <button class="shuffle-btn" @click="shuffleAll">
          <Shuffle :size="20" />
          {{ t('shuffle') }}
        </button>

        <div class="song-list">
          <SongItem v-for="(song, index) in library.songs" :key="song.id" :song="song"
            :isActive="player.currentTrack?.id === song.id" @select="playSong(song, index)"
            @options="openOptions(song)" />
        </div>
      </div>

      <div v-else>
        <!-- Albums List or Album Content -->
        <transition name="fade" mode="out-in">
          <div v-if="!selectedAlbum" key="albums-grid" class="albums-grid">
            <AlbumCard v-for="album in library.albums" :key="album.name" :album="album" @select="selectAlbum(album)" />
          </div>

          <div v-else key="album-detail" class="album-detail">
            <button class="back-btn" @click="clearAlbum">
              <ChevronLeft :size="20" />
              {{ t('albums') }}
            </button>

            <header class="album-header">
              <div class="album-artwork">
                <div v-if="selectedAlbum.cover" class="cover-img"
                  :style="{ backgroundImage: `url(${selectedAlbum.cover})` }"></div>
                <div v-else class="generic-cover-gradient larger">
                  <Music :size="60" />
                </div>
              </div>
              <div class="header-text">
                <h2>{{ selectedAlbum.name }}</h2>
                <p>{{ selectedAlbum.artist || t('unknownArtist') }}</p>
              </div>
            </header>

            <div class="song-list">
              <SongItem v-for="(song, index) in selectedAlbum.songs" :key="song.id" :song="song"
                :isActive="player.currentTrack?.id === song.id" @select="playAlbumSong(song, index)"
                @options="openOptions(song)" />
            </div>
          </div>
        </transition>
      </div>

      <div v-if="library.songs.length === 0 && !library.isLoading" class="empty-state">
        <div v-if="!library.hasPermission" class="permission-error">
          <p>Storage access is required to find your music.</p>
          <button class="retry-btn" @click="handlePermissionRetry">Grant Permission</button>
        </div>
        <div v-else>
          <p>No songs found in your library.</p>
          <button class="retry-btn" @click="scanFiles">Rescan Storage</button>
        </div>
      </div>
    </div>

    <SongOptions :isVisible="showOptions" :song="selectedSong" @close="showOptions = false" @metadata="() => { }"
      @delete="() => { }" @change-cover="() => { }" />
  </div>
</template>

<style scoped>
.library-view {
  padding: 20px;
  padding-top: var(--safe-area-top);
}

.ios-header h1 {
  font-size: 34px;
  margin: 0 0 16px 0;
}

.tabs {
  display: flex;
  gap: 20px;
  border-bottom: 0.5px solid var(--ios-light-gray);
  margin-bottom: 16px;
  position: sticky;
  top: 0;
  background: var(--ios-bg);
  z-index: 10;
}

.tabs button {
  background: none;
  border: none;
  padding: 8px 0;
  font-size: 17px;
  font-weight: 600;
  color: var(--ios-secondary-text);
  cursor: pointer;
}

.tabs button.active {
  color: var(--ios-blue);
  border-bottom: 2px solid var(--ios-blue);
}

.shuffle-btn {
  width: 100%;
  background: var(--ios-secondary-bg);
  border: none;
  border-radius: 10px;
  padding: 12px;
  margin-bottom: 16px;
  color: var(--ios-blue);
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
}

.albums-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  justify-content: center;
  align-items: center;
  padding: 20px;
  flex-wrap: wrap;
}

.back-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  background: none;
  border: none;
  color: var(--ios-blue);
  font-size: 17px;
  padding: 0;
  margin-bottom: 20px;
  cursor: pointer;
}

.album-header {
  display: flex;
  gap: 20px;
  margin-bottom: 30px;
  align-items: center;
}

.album-artwork {
  width: 120px;
  height: 120px;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.album-artwork .cover-img {
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
}

.header-text h2 {
  font-size: 22px;
  margin: 0;
  line-height: 1.2;
}

.header-text p {
  font-size: 17px;
  color: var(--ios-blue);
  margin: 4px 0 0 0;
}

.empty-state {
  text-align: center;
  margin-top: 100px;
  color: var(--ios-secondary-text);
}

.retry-btn {
  margin-top: 16px;
  background: var(--ios-blue);
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
}

.permission-error p {
  color: var(--ios-red);
}
</style>
