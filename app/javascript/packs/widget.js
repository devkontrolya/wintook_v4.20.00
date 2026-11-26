import '../shared/helpers/compatSetup';
import { createApp, defineAsyncComponent } from 'vue';
import { createLegacyI18n } from '../shared/helpers/i18n';
import VueDOMPurifyHTML from 'vue-dompurify-html';
import Formulate from 'shared/components/formulate';
import store from '../widget/store';
import App from '../widget/App.vue';
import ActionCableConnector from '../widget/helpers/actionCable';
import i18n from '../widget/i18n';
import {
  startsWithPlus,
  isPhoneNumberValidWithDialCode,
} from 'shared/helpers/Validators';
import router from '../widget/router';
import { directive as onClickaway } from 'vue3-click-away';
import { emitter } from 'shared/helpers/mitt';
import { domPurifyConfig } from '../shared/helpers/HTMLSanitizer';
const PhoneInput = defineAsyncComponent(() =>
  import('../widget/components/Form/PhoneInput.vue')
);


const i18nConfig = createLegacyI18n(i18n);

const formulateOptions = {
  library: {
    phoneInput: {
      classification: 'number',
      component: PhoneInput,
      slotProps: {
        component: ['placeholder', 'hasErrorInPhoneInput'],
      },
    },
  },
  rules: {
    startsWithPlus: ({ value }) => startsWithPlus(value),
    isValidPhoneNumber: ({ value }) => isPhoneNumberValidWithDialCode(value),
  },
  classes: {
    outer: 'mb-2 wrapper',
    error: 'text-red-400 mt-2 text-xs leading-3 font-medium',
  },
};

window.onload = () => {
  const app = createApp(App);
  // Como Vue 2: un error al renderizar un componente se registra en la
  // consola y no tumba el resto de la página (Vue 3 en dev lo relanza).
  app.config.errorHandler = (err, vm, info) => {
    // eslint-disable-next-line no-console
    console.error(err, info);
  };
  app.use(router);
  app.use(store);
  app.use(i18nConfig);
  app.use(VueDOMPurifyHTML, domPurifyConfig);
  app.directive('on-clickaway', onClickaway);
  // Event Bus
  app.config.globalProperties.$emitter = emitter;
  // Formularios (antes @braid/vue-formulate): mismos <FormulateForm>/<FormulateInput>.
  app.use(Formulate, formulateOptions);
  window.WOOT_WIDGET = app.mount('#app');

  window.actionCable = new ActionCableConnector(
    window.WOOT_WIDGET,
    window.chatwootPubsubToken
  );
};
