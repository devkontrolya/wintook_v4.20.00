// Etapa 5c (quitar @vue/compat): toda la aplicación en modo Vue 3.
// @vue/compat sigue cargado hasta quitarlo del todo; con MODE: 3 se comporta
// como Vue 3 (las librerías nativas de Vue 3 ya iban en MODE 3).
import { configureCompat } from 'vue';

if (typeof configureCompat === 'function') {
  // Aviso que queda en desarrollo: ATTR_ENUMERATED_COERCION con
  // draggable="false" (compat avisa siempre en esa comprobación). En MODE 3 se
  // pinta draggable="false", como en v313; el aviso se va al quitar compat.
  configureCompat({ MODE: 3 });
}
