<script setup>
import { Music } from 'lucide-vue-next'
const props = defineProps({
  album: Object
})

const emit = defineEmits(['select'])
</script>

<template>
  <div class="album-card" @click="emit('select')">
    <div class="cover">
      <div v-if="album.cover" class="cover-img" :style="{ backgroundImage: `url(${album.cover})` }"></div>
      <div v-else class="generic-cover-gradient">
        <Music :size="48" />
      </div>
    </div>
    <div class="name">{{ album.name }}</div>
    <div class="artist">{{ album.artist || 'Unknown Artist' }}</div>
  </div>
</template>

<style scoped>
.album-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  cursor: pointer;
  max-width: 150px;
}

.cover {
  aspect-ratio: 1;
  width: 100%;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.cover-img {
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
}

.name {
  font-size: 14px;
  font-weight: 600;
  margin-top: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.artist {
  font-size: 12px;
  color: var(--ios-secondary-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
