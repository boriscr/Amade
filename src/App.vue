<script setup>
import { ref, onMounted, watch } from 'vue'
import { useSettingsStore } from './stores/settings'
import { usePlayerStore } from './stores/player'
import { useI18n } from './composables/useI18n'
import { useAudio } from './composables/useAudio'
import { useFileSystem } from './composables/useFileSystem'
import { useHardwareButtons } from './services/hardwareButtons'
import PlayerView from './components/PlayerView.vue'
import { Library, Settings as SettingsIcon, Play, Pause, SkipForward, Music } from 'lucide-vue-next'
import { useRouter, useRoute } from 'vue-router'
import { Haptics, ImpactStyle } from '@capacitor/haptics'

const settings = useSettingsStore()
const player = usePlayerStore()
const { t } = useI18n()
const { togglePlay } = useAudio()
const { scanFiles } = useFileSystem()
const hardware = useHardwareButtons()
const router = useRouter()
const route = useRoute()

const showFullPlayer = ref(false)

const handlePlayPause = async () => {
  togglePlay()
  try { await Haptics.impact({ style: ImpactStyle.Light }) } catch (e) { }
}

const handleNext = async () => {
  player.nextTrack()
  try { await Haptics.impact({ style: ImpactStyle.Light }) } catch (e) { }
}

onMounted(async () => {
  await settings.init()
  // Initialize listeners BEFORE the heavy file scan
  hardware.init()
  // Start scan in background so it doesn't block UI or listeners
  scanFiles()
})

// Simplified watcher: we don't need updateControls anymore

watch(() => settings.theme, (newTheme) => {
  document.body.className = `${newTheme}-theme`
}, { immediate: true })

const navigate = (name) => {
  router.push({ name })
}

const isActive = (name) => route.name === name
</script>

<template>
  <div class="app-container">
    <main class="main-content">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <!-- Mini Player -->
    <div v-if="player.currentTrack" class="mini-player" @click="showFullPlayer = true">
      <div class="song-info">
        <div class="cover-art">
          <div v-if="player.currentTrack.cover" class="cover-img"
            :style="{ backgroundImage: `url(${player.currentTrack.cover})` }"></div>
          <div v-else class="generic-cover-gradient">
            <Music :size="20" />
          </div>
        </div>
        <div class="text">
          <div class="title">{{ player.currentTrack.title }}</div>
          <div class="artist">{{ player.currentTrack.artist || t('unknownArtist') }}</div>
        </div>
      </div>
      <div class="controls">
        <button class="control-btn" @click.stop="handlePlayPause">
          <Pause v-if="player.isPlaying" :size="28" fill="currentColor" />
          <Play v-else :size="28" fill="currentColor" />
        </button>
        <button class="control-btn" @click.stop="handleNext">
          <SkipForward :size="26" fill="currentColor" />
        </button>
      </div>
    </div>

    <!-- Full Player View -->
    <PlayerView :isVisible="showFullPlayer" @close="showFullPlayer = false" />

    <!-- Bottom Navigation -->
    <nav class="bottom-nav">
      <button :class="{ active: isActive('library') }" @click="navigate('library')">
        <Library :size="24" />
        <span>{{ t('library') }}</span>
      </button>
      <button :class="{ active: isActive('settings') }" @click="navigate('settings')">
        <SettingsIcon :size="24" />
        <span>{{ t('settings') }}</span>
      </button>
    </nav>
  </div>
</template>

<style>
.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: var(--ios-bg);
}

.main-content {
  flex: 1;
  overflow-y: auto;
  padding-bottom: calc(var(--tab-bar-height) + var(--mini-player-height));
}

.mini-player {
  position: fixed;
  bottom: var(--tab-bar-height);
  left: 8px;
  right: 8px;
  height: var(--mini-player-height);
  background-color: var(--ios-bg);
  backdrop-filter: blur(20px);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.296);
  z-index: 100;
  margin-bottom: 8px;
}

@media (prefers-color-scheme: dark) {
  .mini-player {
    background-color: var(--ios-bg);
    box-shadow: 0 0px 10px rgba(161, 161, 161, 0.623);
  }
}

.song-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.cover-art {
  width: 40px;
  height: 40px;
  border-radius: 4px;
  overflow: hidden;
}

.cover-img {
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
}

.text .title {
  font-size: 14px;
  font-weight: 600;
}

.text .artist {
  font-size: 12px;
  color: var(--ios-secondary-text);
}

.controls {
  display: flex;
  gap: 12px;
  color: var(--ios-text);
  margin-right: 4px;
}

.control-btn {
  background: none;
  border: none;
  color: inherit;
  padding: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.1s ease, opacity 0.1s ease;
}

.control-btn:active {
  transform: scale(0.85);
  opacity: 0.6;
}

.bottom-nav {
  position: fixed;
  bottom: 0;
  width: 100%;
  height: var(--tab-bar-height);
  background-color: var(--ios-bg);
  backdrop-filter: blur(20px);
  border-top: 0.5px solid var(--ios-light-gray);
  display: flex;
  justify-content: space-around;
  padding-bottom: var(--safe-area-bottom);
  z-index: 100;
}

@media (prefers-color-scheme: dark) {
  .bottom-nav {
    background-color: var(--ios-bg);
    border-top-color: var(--ios-light-gray);
  }
}

.bottom-nav button {
  background: none;
  border: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--ios-gray);
  font-size: 10px;
  padding: 8px 0;
  transition: color 0.2s;
}

.bottom-nav button.active {
  color: var(--ios-blue);
}

.bottom-nav span {
  margin-top: 4px;
}
</style>
