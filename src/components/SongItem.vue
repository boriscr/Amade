<script setup>
import { MoreVertical, Music } from 'lucide-vue-next'

const props = defineProps({
  song: Object,
  isActive: Boolean
})

const emit = defineEmits(['select', 'options'])
</script>

<template>
  <div class="song-item" :class="{ active: isActive }" @click="emit('select')">
    <div class="cover">
      <div v-if="song.cover" class="cover-img" :style="{ backgroundImage: `url(${song.cover})` }"></div>
      <div v-else class="generic-cover-gradient">
        <Music :size="24" />
      </div>
    </div>
    <div class="info">
      <div class="title">{{ song.title }}</div>
      <div class="artist">{{ song.artist || 'Unknown Artist' }}</div>
    </div>
    <button class="options-btn" @click.stop="emit('options')">
      <MoreVertical :size="20" />
    </button>
  </div>
</template>

<style scoped>
.song-item {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  gap: 12px;
  cursor: pointer;
  border-bottom: 0.5px solid var(--ios-light-gray);
  transition: background 0.2s;
}

.song-item:active {
  background: var(--ios-light-gray);
}

.song-item.active .title {
  color: var(--ios-blue);
}

.cover {
  width: 48px;
  height: 48px;
  border-radius: 6px;
  overflow: hidden;
}

.cover-img {
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
}

.info {
  flex: 1;
  min-width: 0;
}

.title {
  font-size: 16px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.artist {
  font-size: 14px;
  color: var(--ios-secondary-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.options-btn {
  background: none;
  border: none;
  color: var(--ios-gray);
  padding: 8px;
}
</style>
