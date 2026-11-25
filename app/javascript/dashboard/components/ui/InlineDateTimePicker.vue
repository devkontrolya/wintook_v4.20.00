<script>
// Calendario de fecha y hora siempre visible (sin campo ni desplegable).
// vue2-datepicker lo hacía con la opción "inline", que vue-datepicker-next
// eliminó. Aquí se dibuja directamente el panel de fecha y hora de
// vue-datepicker-next, con la misma estructura de clases que el modo inline
// anterior, para que se vea igual.
import { computed, provide } from 'vue';
import DatePicker from 'vue-datepicker-next';
import { markVue3 } from 'shared/helpers/vue3LibRuntime';

// Clave con la que vue-datepicker-next comparte el idioma con sus paneles.
const LOCALE_KEY = 'datepicker_locale';

const mergeLocale = (base, lang) => {
  if (!lang || typeof lang !== 'object') return base;
  return Object.fromEntries(
    Object.keys({ ...base, ...lang }).map(key => {
      const a = base[key];
      const b = lang[key];
      const isObject = v => v && typeof v === 'object' && !Array.isArray(v);
      return [key, isObject(a) && isObject(b) ? { ...a, ...b } : b ?? a];
    })
  );
};

export default {
  compatConfig: { MODE: 3 },
  components: { DateTimePanel: markVue3(DatePicker.DateTime) },
  props: {
    value: { type: Date, default: null },
    lang: { type: Object, default: null },
    disabledDate: { type: Function, default: () => false },
    disabledTime: { type: Function, default: () => false },
  },
  emits: ['update:value'],
  setup(props) {
    provide(
      LOCALE_KEY,
      computed(() =>
        mergeLocale(DatePicker.locale(undefined, undefined, true), props.lang)
      )
    );
  },
};
</script>

<template>
  <div class="mx-datepicker mx-datepicker-inline">
    <div class="mx-datepicker-main">
      <div class="mx-datepicker-content">
        <div class="mx-datepicker-body">
          <DateTimePanel
            type="datetime"
            :value="value"
            :disabled-date="disabledDate"
            :disabled-time="disabledTime"
            @update:value="newValue => $emit('update:value', newValue)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
// El panel de vue-datepicker-next tiene tamaño fijo (248x270); el inline de
// vue2-datepicker ocupaba el ancho disponible.
.mx-datepicker-body :deep(.mx-date-time) {
  width: auto;
  height: auto;
}
</style>
