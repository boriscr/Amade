import { defineStore } from 'pinia'
import { ref } from 'vue'
import { Preferences } from '@capacitor/preferences'

export const useSettingsStore = defineStore('settings', () => {
    const language = ref('en')
    const theme = ref('light')

    const init = async () => {
        try {
            const { value: lang } = await Preferences.get({ key: 'language' })
            if (lang) language.value = lang

            const { value: thm } = await Preferences.get({ key: 'theme' })
            if (thm) theme.value = thm
        } catch (e) {
            console.error('Settings init error', e)
        }
    }

    const setLanguage = async (lang) => {
        language.value = lang
        try {
            await Preferences.set({ key: 'language', value: lang })
        } catch (e) {
            console.error('Save language error', e)
        }
    }

    const setTheme = async (thm) => {
        theme.value = thm
        try {
            await Preferences.set({ key: 'theme', value: thm })
        } catch (e) {
            console.error('Save theme error', e)
        }
    }

    return {
        language,
        theme,
        init,
        setLanguage,
        setTheme
    }
})
