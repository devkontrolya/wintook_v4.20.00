// Etapa 5c (quitar @vue/compat): lo ya migrado a Vue 3 se desactiva en el
// modo de compatibilidad para todos los componentes.
// - COMPONENT_V_MODEL: los componentes con v-model usan modelValue /
//   update:modelValue (Vue 3), no value / input.
import { configureCompat } from 'vue';

if (typeof configureCompat === 'function') {
  configureCompat({ COMPONENT_V_MODEL: false });
}
