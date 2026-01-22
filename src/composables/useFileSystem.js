import { useLibraryStore } from '../stores/library'
import { Capacitor } from '@capacitor/core'

export function useFileSystem() {
    const library = useLibraryStore()

    // Listen for BATCH results (Smoother, no ANR)
    if (Capacitor.isNativePlatform() && !window._nativeBatchListenerAdded) {

        // Accumulate songs across batches
        let accumulatedSongs = []

        window.addEventListener('nativeMusicBatch', (event) => {
            const { songs, isLast } = event.detail

            console.log(`Received batch of ${songs.length} songs.`)

            const processedBatch = songs.map(song => {
                let convertedCover = null
                let rawCover = null
                if (song.cover) {
                    rawCover = song.cover
                    convertedCover = Capacitor.convertFileSrc(song.cover)
                }
                return {
                    ...song,
                    cover: convertedCover,
                    rawCover: rawCover,
                    nativePath: song.path.replace('file://', ''),
                    directory: 'EXTERNAL'
                }
            })

            accumulatedSongs = [...accumulatedSongs, ...processedBatch]

            // Update UI periodically or at the end
            if (isLast || accumulatedSongs.length % 100 === 0) {
                library.setSongs([...accumulatedSongs])
                library.setHasPermission(true)
            }

            if (isLast) {
                library.isLoading = false
                console.log('Total songs loaded:', accumulatedSongs.length)
            }
        })

        window.addEventListener('nativeMusicScanStart', () => {
            console.log('[FileSystem] Resetting song accumulation for new scan')
            accumulatedSongs = []
            library.isLoading = true
        })

        window._nativeBatchListenerAdded = true
    }

    if (Capacitor.isNativePlatform()) {
        window._nativeMusicListenerReady = true
    }

    const scanFiles = async () => {
        if (!Capacitor.isNativePlatform()) {
            library.setSongs(getMockSongs())
            return
        }

        // Reset local accumulation to prevent memory growth/duplication
        window.dispatchEvent(new CustomEvent('nativeMusicScanStart'))
    }

    const deleteFile = async (song) => {
        // Placeholder for future implementation
        return true
    }

    const getMockSongs = () => [
        {
            id: 'mock-1',
            title: 'Stardust',
            artist: 'Interstellar',
            album: 'Voyage',
            path: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
        }
    ]

    return {
        scanFiles,
        deleteFile
    }
}
