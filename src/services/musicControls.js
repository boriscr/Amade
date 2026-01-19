import { CapacitorMusicControls } from 'capacitor-music-controls-plugin-v3'
import { usePlayerStore } from '../stores/player'
import { Capacitor } from '@capacitor/core'

let isInitialized = false
let lastTrackId = null
let lastPlayingState = null

export function useMusicControls() {
    const player = usePlayerStore()

    const init = () => {
        if (isInitialized || !Capacitor.isNativePlatform()) return

        console.log('[NativeControls] Initializing Persistent Service...')

        CapacitorMusicControls.addListener('controlsNotification', (action) => {
            const message = action.message
            console.log('[NativeControls] Event:', message)

            // Immediate response
            switch (message) {
                case 'music-controls-next':
                    player.nextTrack()
                    break
                case 'music-controls-previous':
                    player.prevTrack()
                    break
                case 'music-controls-pause':
                case 'music-controls-destroy':
                    player.isPlaying = false
                    break
                case 'music-controls-play':
                    player.isPlaying = true
                    break
                case 'music-controls-toggle-play-pause':
                    player.isPlaying = !player.isPlaying
                    break
            }
        })

        isInitialized = true
    }

    const updateControls = (track, isPlaying) => {
        if (!Capacitor.isNativePlatform() || !track) return

        // Prevent rapid-fire updates
        if (track.id === lastTrackId && isPlaying === lastPlayingState) return

        lastTrackId = track.id
        lastPlayingState = isPlaying

        const coverArt = track.rawCover || 'assets/generic-cover.png'

        console.log('[NativeControls] Syncing notification for:', track.title)

        // Using standard config to ensure it works on all Android versions
        CapacitorMusicControls.create({
            track: track.title,
            artist: track.artist || 'Unknown Artist',
            album: track.album || 'Unknown Album',
            cover: coverArt,
            isPlaying: isPlaying,
            dismissable: true,
            hasPrev: true,
            hasNext: true,
            hasClose: true,
            albumArt: coverArt,
            ticker: 'Amade: ' + track.title,
            // USE STANDARD RESOURCES THAT ARE GUARANTEED TO EXIST
            notificationIcon: 'ic_launcher'
        }).catch(err => {
            console.error('[NativeControls] Create failed:', err)
        })
    }

    return {
        init,
        updateControls
    }
}
