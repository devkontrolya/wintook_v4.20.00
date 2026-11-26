// Plugins globales para @vue/test-utils 2 (como en v4190): en Vue 3 ya no
// hay localVue; los specs reciben i18n y FloatingVue por config.global.
import { config } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import FloatingVue from 'floating-vue';

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: {},
  missingWarn: false,
  fallbackWarn: false,
});

config.global.plugins = [i18n, FloatingVue];
