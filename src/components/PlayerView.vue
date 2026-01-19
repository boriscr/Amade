<script setup>
import { ref } from 'vue'
import { ChevronDown, Play, Pause, SkipBack, SkipForward, Repeat, Shuffle, ListMusic, Music } from 'lucide-vue-next'
import { usePlayerStore } from '../stores/player'
import { useAudio } from '../composables/useAudio'
import { useI18n } from '../composables/useI18n'

const props = defineProps({
  isVisible: Boolean
})

const emit = defineEmits(['close'])

const player = usePlayerStore()
const { togglePlay, seek } = useAudio()
const { t } = useI18n()

const isDragging = ref(false)
const localProgress = ref(0)

const handleInput = (e) => {
  isDragging.value = true
  localProgress.value = parseFloat(e.target.value)
}

const handleChange = (e) => {
  const seconds = (e.target.value / 100) * player.duration
  seek(seconds)
  // Small delay to prevent flickering while the audio element syncs
  setTimeout(() => {
    isDragging.value = false
  }, 100)
}

const formatTime = (seconds) => {
  if (!seconds) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

const toggleLoop = () => {
  const modes = ['none', 'one', 'all']
  const next = (modes.indexOf(player.loopMode) + 1) % modes.length
  player.loopMode = modes[next]
}
</script>

<template>
  <transition name="slide-up">
    <div v-if="isVisible && player.currentTrack" class="full-player">
      <header class="player-header">
        <button @click="emit('close')" class="close-btn">
          <ChevronDown :size="32" />
        </button>
      </header>

      <div class="player-content">
        <div class="artwork-container">
          <div class="artwork">
            <div v-if="player.currentTrack.cover" class="cover-img"
              :style="{ backgroundImage: `url(${player.currentTrack.cover})` }"></div>
            <div v-else class="generic-cover-gradient">
              <Music :size="120" />
            </div>
          </div>
        </div>

        <div class="song-metadata">
          <h2 class="title">{{ player.currentTrack.title }}</h2>
          <p class="artist">{{ player.currentTrack.artist || t('unknownArtist') }}</p>
        </div>

        <div class="progress-container">
          <input type="range" class="progress-bar" min="0" max="100"
            :value="isDragging ? localProgress : player.progress" @input="handleInput" @change="handleChange">
          <div class="time-labels">
            <span>{{ formatTime(isDragging ? (localProgress / 100) * player.duration : player.currentTime) }}</span>
            <span>-{{ formatTime(player.duration - (isDragging ? (localProgress / 100) * player.duration :
              player.currentTime)) }}</span>
          </div>
        </div>

        <div class="main-controls">
          <button @click="toggleLoop" :class="{ active: player.loopMode !== 'none' }">
            <Repeat :size="24" :color="player.loopMode === 'one' ? 'var(--ios-blue)' : 'currentColor'" />
          </button>

          <button @click="player.prevTrack" class="skip-btn">
            <SkipBack :size="36" fill="currentColor" />
          </button>

          <button @click="togglePlay" class="play-btn">
            <Pause v-if="player.isPlaying" :size="48" fill="currentColor" />
            <Play v-else :size="48" fill="currentColor" />
          </button>

          <button @click="player.nextTrack" class="skip-btn">
            <SkipForward :size="36" fill="currentColor" />
          </button>

          <button @click="player.isShuffle = !player.isShuffle" :class="{ active: player.isShuffle }">
            <Shuffle :size="24" :color="player.isShuffle ? 'var(--ios-blue)' : 'currentColor'" />
          </button>
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped>
.full-player {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: var(--ios-bg);
  z-index: 200;
  display: flex;
  flex-direction: column;
  padding: env(safe-area-inset-top, 20px) 32px env(safe-area-inset-bottom, 40px);
}

.player-header {
  display: flex;
  justify-content: center;
  margin-bottom: 20px;
}

.close-btn {
  background: none;
  border: none;
  color: var(--ios-gray);
}

.player-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-around;
}

.artwork-container {
  width: 100%;
  aspect-ratio: 1;
  display: flex;
  justify-content: center;
  align-items: center;
}

.artwork {
  width: 100%;
  height: 100%;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
}

.cover-img {
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
}

.song-metadata {
  text-align: left;
}

.song-metadata .title {
  font-size: 24px;
  margin: 0;
  font-weight: 700;
}

.song-metadata .artist {
  font-size: 18px;
  color: var(--ios-blue);
  margin: 4px 0 0 0;
}

.progress-container {
  margin: 20px 0;
}

.progress-bar {
  width: 100%;
  height: 4px;
  border-radius: 2px;
  background: var(--ios-light-gray);
  outline: none;
  -webkit-appearance: none;
}

.progress-bar::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--ios-text);
}

.time-labels {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--ios-secondary-text);
  margin-top: 8px;
}

.main-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 20px;
}

.main-controls button {
  background: none;
  border: none;
  color: var(--ios-text);
  padding: 10px;
}

.play-btn {
  transform: scale(1.2);
}

.skip-btn:active {
  transform: scale(0.9);
}
</style>
