import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useLibraryStore = defineStore('library', () => {
    const songs = ref([])
    const isLoading = ref(false)
    const hasPermission = ref(true) // Treat as true until proven otherwise

    const setHasPermission = (val) => {
        hasPermission.value = val
    }

    const albums = computed(() => {
        const map = new Map()
        songs.value.forEach(song => {
            let albumName = song.album

            // If album is missing or generic, use folder name as album name
            if (!albumName || albumName === 'Unknown Album') {
                if (song.nativePath) {
                    const parts = song.nativePath.split('/')
                    if (parts.length > 1) {
                        albumName = parts[parts.length - 2] // Parent folder
                    }
                }
            }

            if (!albumName) albumName = 'Unknown Album'

            if (!map.has(albumName)) {
                map.set(albumName, {
                    name: albumName,
                    artist: song.artist === 'Unknown Artist' ? '' : song.artist,
                    cover: song.cover,
                    songs: []
                })
            }
            map.get(albumName).songs.push(song)
        })
        return Array.from(map.values())
    })

    const deleteSong = async (songId) => {
        const songIndex = songs.value.findIndex(s => s.id === songId)
        if (songIndex !== -1) {
            songs.value.splice(songIndex, 1)
            return true
        }
        return false
    }

    const updateSong = (songId, updates) => {
        const song = songs.value.find(s => s.id === songId)
        if (song) {
            Object.assign(song, updates)
            return true
        }
        return false
    }

    const setSongs = (newSongs) => {
        songs.value = newSongs
    }

    return {
        songs,
        albums,
        isLoading,
        hasPermission,
        setHasPermission,
        setSongs,
        deleteSong,
        updateSong
    }
})
