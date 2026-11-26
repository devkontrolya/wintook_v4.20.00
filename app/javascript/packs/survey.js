import '../shared/helpers/compatSetup';
import { createApp } from 'vue';
import { createLegacyI18n } from '../shared/helpers/i18n';
import App from '../survey/App.vue';
import i18n from '../survey/i18n';
import store from '../survey/store';
import { emitter } from 'shared/helpers/mitt';

const i18nConfig = createLegacyI18n(i18n);



window.onload = () => {
  const app = createApp(App);
  // Como Vue 2: un error al renderizar un componente se registra en la
  // consola y no tumba el resto de la página (Vue 3 en dev lo relanza).
  app.config.errorHandler = (err, vm, info) => {
    // eslint-disable-next-line no-console
    console.error(err, info);
  };
  app.use(store);
  app.use(i18nConfig);
  // Event Bus
  app.config.globalProperties.$emitter = emitter;
  window.WOOT_SURVEY = app.mount('#app');
};
