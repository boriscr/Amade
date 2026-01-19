import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const usePlayerStore = defineStore('player', () => {
    const isPlaying = ref(false)
    const currentTrack = ref(null)
    const playlist = ref([])
    const currentIndex = ref(-1)
    const progress = ref(0) // 0 to 100
    const duration = ref(0) // seconds
    const currentTime = ref(0) // seconds

    const loopMode = ref('none') // 'none', 'one', 'all'
    const isShuffle = ref(false)

    const togglePlay = () => {
        isPlaying.value = !isPlaying.value
    }

    const setTrack = (track, index) => {
        currentTrack.value = track
        currentIndex.value = index
        isPlaying.value = true
    }

    const nextTrack = () => {
        if (playlist.value.length === 0) return
        let nextIndex = currentIndex.value + 1
        if (nextIndex >= playlist.value.length) nextIndex = 0
        setTrack(playlist.value[nextIndex], nextIndex)
    }

    const prevTrack = () => {
        if (playlist.value.length === 0) return
        let prevIndex = currentIndex.value - 1
        if (prevIndex < 0) prevIndex = playlist.value.length - 1
        setTrack(playlist.value[prevIndex], prevIndex)
    }

    return {
        isPlaying,
        currentTrack,
        playlist,
        currentIndex,
        progress,
        duration,
        currentTime,
        loopMode,
        isShuffle,
        togglePlay,
        setTrack,
        nextTrack,
        prevTrack
    }
})
