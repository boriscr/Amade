import { usePlayerStore } from '../stores/player'
import { Haptics, ImpactStyle } from '@capacitor/haptics'

export function useHardwareButtons() {
    const player = usePlayerStore()

    const init = () => {
        // High-reliability global function for native side
        window.skipFromNative = (action) => {
            console.log(`Manual skip from native: ${action}`)
            try {
                // Non-blocking haptics
                Haptics.impact({ style: ImpactStyle.Medium }).catch(() => { })
            } catch (e) { }

            if (action === 'next') {
                player.nextTrack()
            } else if (action === 'prev') {
                player.prevTrack()
            }
        }

        // Custom Event fallback
        window.addEventListener('nativeVolumeSkip', (e) => {
            const action = e.detail.action
            window.skipFromNative(action)
        })

        // Web/Desktop fallback 
        window.addEventListener('keydown', (e) => {
            if (e.key === 'MediaTrackNext') player.nextTrack()
            if (e.key === 'MediaTrackPrevious') player.prevTrack()
        })
    }

    return { init }
}
