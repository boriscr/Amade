<script setup>
import { useI18n } from '../composables/useI18n'
import { useSettingsStore } from '../stores/settings'

const { t } = useI18n()
const settings = useSettingsStore()

</script>

<template>
  <div class="view settings-view">
    <header class="ios-header">
      <h1>{{ t('settings') }}</h1>
    </header>

    <div class="settings-section">
      <h2 class="section-label">{{ t('language') }}</h2>
      <div class="ios-list-group">
        <div class="ios-list-item" @click="settings.setLanguage('en')">
          <span>English</span>
          <span v-if="settings.language === 'en'" class="check">✓</span>
        </div>
        <div class="ios-list-item" @click="settings.setLanguage('es')">
          <span>Español</span>
          <span v-if="settings.language === 'es'" class="check">✓</span>
        </div>
      </div>
    </div>

    <div class="settings-section">
      <h2 class="section-label">{{ t('themePicker') }}</h2>
      <div class="ios-list-group">
        <div class="ios-list-item" @click="settings.setTheme('light')">
          <span>{{ t('light') }}</span>
          <span v-if="settings.theme === 'light'" class="check">✓</span>
        </div>
        <div class="ios-list-item" @click="settings.setTheme('dark')">
          <span>{{ t('dark') }}</span>
          <span v-if="settings.theme === 'dark'" class="check">✓</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.settings-view {
  padding: 20px;
  padding-top: var(--safe-area-top);
}

.ios-header h1 {
  font-size: 34px;
  margin: 0 0 24px 0;
}

.settings-section {
  margin-bottom: 30px;
}

.section-label {
  font-size: 13px;
  text-transform: uppercase;
  color: var(--ios-gray);
  margin-left: 16px;
  margin-bottom: 8px;
  font-weight: 400;
}

.ios-list-group {
  background: var(--ios-secondary-bg);
  border-radius: 12px;
  overflow: hidden;
}

.ios-list-item {
  display: flex;
  justify-content: space-between;
  padding: 12px 16px;
  background: var(--ios-secondary-bg);
  cursor: pointer;
  border-bottom: 0.5px solid var(--ios-light-gray);
  font-size: 17px;
}

.ios-list-item:active {
  background: var(--ios-light-gray);
}

.ios-list-item:last-child {
  border-bottom: none;
}

.check {
  color: var(--ios-blue);
  font-weight: bold;
}
</style>
