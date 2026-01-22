import { ref, watch } from 'vue'
import { usePlayerStore } from '../stores/player'
import { Capacitor } from '@capacitor/core'
import { CapacitorMusicControls } from 'capacitor-music-controls-plugin-v3'

const audio = new Audio()
let isInitialized = false
let isTransitioning = false

export function useAudio() {
    const playerStore = usePlayerStore()

    const initListeners = () => {
        if (isInitialized) return

        audio.addEventListener('play', () => {
            if (isTransitioning) return
            playerStore.isPlaying = true
        })

        audio.addEventListener('pause', () => {
            if (isTransitioning) return
            playerStore.isPlaying = false
        })

        audio.addEventListener('timeupdate', () => {
            playerStore.currentTime = audio.currentTime
            if (audio.duration && !isNaN(audio.duration)) {
                playerStore.progress = (audio.currentTime / audio.duration) * 100
            }
        })

        audio.addEventListener('loadedmetadata', () => {
            playerStore.duration = audio.duration
        })

        audio.addEventListener('ended', () => {
            if (playerStore.loopMode === 'one') {
                audio.currentTime = 0
                audio.play().catch(() => { })
            } else {
                playerStore.nextTrack()
            }
        })

        audio.addEventListener('error', (e) => {
            if (isTransitioning) return
            console.error('Audio error:', e)
            playerStore.isPlaying = false
        })

        // Watchers must also be SINGLETONS to avoid fighting over the same audio element
        watch(() => playerStore.isPlaying, (playing) => {
            if (isTransitioning) return
            if (playing && audio.paused) {
                audio.play().catch(err => {
                    if (err.name !== 'AbortError') {
                        console.error('Play failed:', err)
                        playerStore.isPlaying = false
                    }
                })
            } else if (!playing && !audio.paused) {
                audio.pause()
            }
            updateForegroundService()
        })

        watch(() => playerStore.currentTrack, (newTrack) => {
            if (newTrack) playTrack(newTrack)
        })


        isInitialized = true
    }

    const playTrack = async (track) => {
        if (!track || !track.path) return

        isTransitioning = true
        let finalPath = track.path

        if (Capacitor.isNativePlatform() && finalPath.startsWith('file://')) {
            // Encode URI to handle special characters like spaces, hashes, or non-ASCII characters
            // while preserving the file:// scheme and the rest of the path structure.
            const pathWithoutScheme = finalPath.substring(7)
            const encodedPath = encodeURI(pathWithoutScheme).replace(/#/g, '%23').replace(/\?/g, '%3F')
            finalPath = Capacitor.convertFileSrc('file://' + encodedPath)
        }

        try {
            if (audio.src !== finalPath) {
                audio.pause()
                audio.src = finalPath
                audio.load()
            }

            if (playerStore.isPlaying) {
                await audio.play()
            }
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('Playback failed:', err)
                playerStore.isPlaying = false
            }
        } finally {
            isTransitioning = false
            updateForegroundService()
        }
    }

    const updateForegroundService = () => {
        if (!Capacitor.isNativePlatform() || !playerStore.currentTrack) return

        // Minimalist config: No buttons, just a service notice to prevent Android from killing the app
        CapacitorMusicControls.create({
            track: playerStore.currentTrack.title,
            artist: playerStore.currentTrack.artist || 'Amade',
            album: playerStore.currentTrack.album || '',
            cover: playerStore.currentTrack.rawCover || 'assets/generic-cover.png',
            isPlaying: playerStore.isPlaying,
            dismissable: true,
            hasPrev: false,
            hasNext: false,
            hasClose: false,
            notificationIcon: 'ic_launcher'
        }).catch(() => { })
    }

    const togglePlay = () => {
        playerStore.isPlaying = !playerStore.isPlaying
    }

    const seek = (seconds) => {
        if (!isNaN(seconds) && isFinite(seconds)) {
            audio.currentTime = seconds
            playerStore.currentTime = seconds
        }
    }

    initListeners()

    return {
        togglePlay,
        seek
    }
}
