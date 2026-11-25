// "vue" que reciben las librerías que ya son de Vue 3 (vuedraggable 4,
// vue-multiselect 3, vue-datepicker-next...). La app corre sobre @vue/compat,
// que trata a cualquier componente sin compatConfig como de Vue 2 (p. ej.
// convierte v-model a value/input); estas librerías deben correr en modo
// Vue 3. Aquí se marca con compatConfig: { MODE: 3 } todo componente que la
// librería define (defineComponent) o dibuja (h, createVNode, createBlock...).
// vite.config.ts redirige el import de "vue" de esas librerías a un módulo
// virtual que re-exporta @vue/compat con estas funciones en su lugar. Para
// sus componentes raíz sin defineComponent, ver markVue3().
import * as Vue from '@vue/compat';

const BUILTINS = new Set([
  Vue.Transition,
  Vue.TransitionGroup,
  Vue.BaseTransition,
  Vue.KeepAlive,
  Vue.Teleport,
  Vue.Suspense,
]);

const setVue3Mode = component => {
  if (
    component &&
    (typeof component === 'object' || typeof component === 'function') &&
    !component.compatConfig &&
    !Vue.isVNode(component) &&
    !BUILTINS.has(component) &&
    !Object.isFrozen(component)
  ) {
    component.compatConfig = { MODE: 3 };
  }
  return component;
};

// Componentes funcionales (una función simple, p. ej. el DatePicker de
// vue-datepicker-next): si los dibuja un componente en modo Vue 2, @vue/compat
// los toma por un "componente asíncrono" de Vue 2 y los ejecuta mal. Se
// envuelven en un componente normal en modo Vue 3 que los dibuja.
const functionalWrappers = new WeakMap();
const wrapFunctional = fn => {
  if (!functionalWrappers.has(fn)) {
    functionalWrappers.set(
      fn,
      Vue.defineComponent({
        name: fn.name || 'Vue3Functional',
        compatConfig: { MODE: 3 },
        inheritAttrs: false,
        setup(_props, { attrs, slots }) {
          return () => Vue.h(fn, attrs, slots);
        },
      })
    );
  }
  return functionalWrappers.get(fn);
};

// Para usar en la app el componente raíz de una de esas librerías:
// components: { DatePicker: markVue3(DatePicker) }.
export const markVue3 = component =>
  typeof component === 'function' && !component.cid
    ? wrapFunctional(setVue3Mode(component))
    : setVue3Mode(component);

const markFirst =
  fn =>
  (type, ...rest) =>
    fn(setVue3Mode(type), ...rest);

export const defineComponent = markFirst(Vue.defineComponent);
export const h = markFirst(Vue.h);
export const createVNode = markFirst(Vue.createVNode);
export const createBlock = markFirst(Vue.createBlock);
export const resolveComponent = (...args) =>
  setVue3Mode(Vue.resolveComponent(...args));
export const resolveDynamicComponent = (...args) =>
  setVue3Mode(Vue.resolveDynamicComponent(...args));
