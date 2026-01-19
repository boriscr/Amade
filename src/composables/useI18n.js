import { useSettingsStore } from '../stores/settings'
import { computed } from 'vue'

const translations = {
    en: {
        library: 'Library',
        all: 'All Songs',
        albums: 'Albums',
        settings: 'Settings',
        language: 'Language',
        shuffle: 'Shuffle',
        unknownArtist: 'Unknown Artist',
        unknownAlbum: 'Unknown Album',
        playing: 'Now Playing',
        metadata: 'Metadata',
        delete: 'Delete Song',
        editName: 'Edit Name',
        changeCover: 'Change Cover',
        cancel: 'Cancel',
        confirm: 'Confirm',
        save: 'Save',
        deleteConfirm: 'Are you sure you want to delete this song?',
        fileInfo: 'File Information',
        themePicker: 'Theme',
        light: 'Light',
        dark: 'Dark'
    },
    es: {
        library: 'Biblioteca',
        all: 'Todas',
        albums: 'Álbumes',
        settings: 'Ajustes',
        language: 'Idioma',
        shuffle: 'Aleatorio',
        unknownArtist: 'Artista desconocido',
        unknownAlbum: 'Álbum desconocido',
        playing: 'Reproduciendo',
        metadata: 'Metadatos',
        delete: 'Eliminar canción',
        editName: 'Editar nombre',
        changeCover: 'Cambiar portada',
        cancel: 'Cancelar',
        confirm: 'Confirmar',
        save: 'Guardar',
        deleteConfirm: '¿Estás seguro de que quieres eliminar esta canción?',
        fileInfo: 'Información del archivo',
        themePicker: 'Tema',
        light: 'Claro',
        dark: 'Oscuro'
    }
}

export function useI18n() {
    const settings = useSettingsStore()

    const t = (key) => {
        return translations[settings.language][key] || key
    }

    return {
        t,
        currentLanguage: computed(() => settings.language)
    }
}
