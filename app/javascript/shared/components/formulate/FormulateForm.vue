<script>
// <FormulateForm v-model="valores" @submit="..."> como en vue-formulate 2:
// reúne los valores de sus <FormulateInput>, muestra todos los errores al
// enviar y solo emite "submit" si el formulario es válido. Su slot recibe
// { hasErrors } (hay errores, visibles o no).
import { reactive, computed, provide, watch, toRaw } from 'vue';

export const FORMULATE_FORM = Symbol('formulateForm');

export default {
  name: 'FormulateForm',
  compatConfig: { MODE: 3 },
  props: {
    modelValue: { type: Object, default: () => ({}) },
  },
  emits: ['update:modelValue', 'submit'],
  setup(props, { emit }) {
    const values = reactive({ ...(props.modelValue || {}) });
    const inputs = reactive(new Map());
    const state = reactive({ showErrors: false });

    watch(
      () => props.modelValue,
      model => {
        Object.entries(model || {}).forEach(([key, value]) => {
          if (values[key] !== value) values[key] = value;
        });
      },
      { deep: true }
    );

    const emitModel = () => emit('update:modelValue', { ...toRaw(values) });

    provide(FORMULATE_FORM, {
      values,
      state,
      register(uid, input) {
        inputs.set(uid, input);
      },
      unregister(uid, name) {
        inputs.delete(uid);
        if (name && name in values) {
          delete values[name];
          emitModel();
        }
      },
      setValue(name, value) {
        values[name] = value;
        emitModel();
      },
    });

    const hasErrors = computed(() =>
      [...inputs.values()].some(input => input.hasErrors)
    );

    const onSubmit = () => {
      state.showErrors = true;
      if (!hasErrors.value) emit('submit', { ...toRaw(values) });
    };

    return { hasErrors, onSubmit };
  },
};
</script>

<template>
  <form class="formulate-form" @submit.prevent="onSubmit">
    <slot v-bind="{ hasErrors }" />
  </form>
</template>
