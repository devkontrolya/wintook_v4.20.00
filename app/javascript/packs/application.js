import '../shared/helpers/compatSetup';
import { createApp } from 'vue';
import { createLegacyI18n } from '../shared/helpers/i18n';
import axios from 'axios';
// Global Components
import Highlightjs from 'shared/components/Highlightjs.vue';
import Multiselect from 'vue-multiselect';
import { markVue3 } from '../shared/helpers/vue3LibRuntime';
import Formulate from 'shared/components/formulate';
import WootSwitch from 'components/ui/Switch';
import WootWizard from 'components/ui/Wizard';
import { sync } from 'vuex-router-sync';
import FloatingVue from 'floating-vue';
import 'floating-vue/dist/style.css';
import WootUiKit from '../dashboard/components';
import App from '../dashboard/App';
import i18n from '../dashboard/i18n';
import createAxios from '../dashboard/helper/APIHelper';
import { emitter } from '../shared/helpers/mitt';

import commonHelpers, { isJSONValid } from '../dashboard/helper/commons';
import router, { initalizeRouter } from '../dashboard/routes';
import store from '../dashboard/store';
import constants from 'dashboard/constants/globals';
import * as Sentry from '@sentry/vue';
// CSS de vue-easytable 2.5.5 (las tablas propias usan las mismas clases).
import '../dashboard/assets/vendor/vue-easytable-2.5.5.css';
import { Integrations } from '@sentry/tracing';
import {
  initializeAnalyticsEvents,
  initializeChatwootEvents,
} from '../dashboard/helper/scriptHelpers';
import FluentIcon from 'shared/components/FluentIcon/DashboardIcon';
import VueDOMPurifyHTML from 'vue-dompurify-html';
import { domPurifyConfig } from '../shared/helpers/HTMLSanitizer';
import AnalyticsPlugin from '../dashboard/helper/AnalyticsHelper/plugin';
import resizeDirective from '../dashboard/helper/directives/resize.js';
import { directive as onClickaway } from 'vue3-click-away';

const i18nConfig = createLegacyI18n(i18n);

sync(store, router);
// load common helpers into js
commonHelpers();

window.WootConstants = constants;
window.axios = createAxios(axios);
initializeChatwootEvents();
initializeAnalyticsEvents();
initalizeRouter();

window.onload = () => {
  // Vue 3: plugins, componentes y directivas globales se registran en la app.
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
  app.use(VueDOMPurifyHTML, domPurifyConfig);
  app.use(WootUiKit);
  app.use(AnalyticsPlugin);
  app.component('highlightjs', Highlightjs);
  app.component('multiselect', markVue3(Multiselect));
  app.component('woot-switch', WootSwitch);
  app.component('woot-wizard', WootWizard);
  app.component('fluent-icon', FluentIcon);
  app.directive('resize', resizeDirective);
  app.directive('on-clickaway', onClickaway);
  // Event Bus
  app.config.globalProperties.$emitter = emitter;
  // Formularios (antes @braid/vue-formulate): mismos <FormulateForm>/<FormulateInput>.
  app.use(Formulate, {
    rules: {
      JSON: ({ value }) => isJSONValid(value),
    },
  });
  // Tooltips (antes v-tooltip 2): mismo uso de v-tooltip / .top / .left...
  app.use(FloatingVue, {
    themes: {
      tooltip: { html: false, distance: 4 },
    },
  });
  window.WOOT = app.mount('#app');
};

window.addEventListener('load', () => {
  window.playAudioAlert = () => {};
});
