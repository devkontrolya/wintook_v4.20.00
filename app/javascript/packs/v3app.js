import '../shared/helpers/compatSetup';
import { createApp } from 'vue';
import { createLegacyI18n } from '../shared/helpers/i18n';
import i18n from 'dashboard/i18n';
import * as Sentry from '@sentry/vue';
import { Integrations } from '@sentry/tracing';
import {
  initializeAnalyticsEvents,
  initializeChatwootEvents,
} from 'dashboard/helper/scriptHelpers';
import AnalyticsPlugin from 'dashboard/helper/AnalyticsHelper/plugin';
import App from '../v3/App.vue';
import router, { initalizeRouter } from '../v3/views/index';
import store from '../v3/store';
import FluentIcon from 'shared/components/FluentIcon/DashboardIcon';
import { emitter } from '../shared/helpers/mitt';

const i18nConfig = createLegacyI18n(i18n);

initializeChatwootEvents();
initializeAnalyticsEvents();
initalizeRouter();
window.onload = () => {
  const app = createApp(App);
  // Como Vue 2: un error al renderizar un componente se registra en la
  // consola y no tumba el resto de la página (Vue 3 en dev lo relanza).
  app.config.errorHandler = (err, vm, info) => {
    // eslint-disable-next-line no-console
    console.error(err, info);
  };
  if (window.errorLoggingConfig) {
    Sentry.init({
      app,
      dsn: window.errorLoggingConfig,
      denyUrls: [
        // Chrome extensions
        /^chrome:\/\//i,
        /chrome-extension:/i,
        /extensions\//i,

        // Locally saved copies
        /file:\/\//i,

        // Safari extensions.
        /safari-web-extension:/i,
        /safari-extension:/i,
      ],
      integrations: [new Integrations.BrowserTracing()],
      ignoreErrors: [
        'ResizeObserver loop completed with undelivered notifications',
      ],
    });
  }
  app.use(router);
  app.use(store);
  app.use(i18nConfig);
  app.use(AnalyticsPlugin);
  app.component('fluent-icon', FluentIcon);
  app.config.globalProperties.$emitter = emitter;
  app.mount('#app');
};
