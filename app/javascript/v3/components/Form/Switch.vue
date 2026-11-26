<script>
export default {
  emits: ['update:modelValue'],
  props: {
    modelValue: { type: Boolean, default: false },
  },
  computed: {
    // v-model de Vue 3: la prop es modelValue; `value` la expone
    // con el nombre que usa el resto del componente.
    value() {
      return this.modelValue;
    },
  },
  methods: {
    onClick() {
      this.$emit('update:modelValue', !this.value);
    },
  },
};
</script>

<template>
  <button
    type="button"
    class="relative flex-shrink-0 h-4 p-0 border-none shadow-inner w-7 rounded-3xl"
    :class="
      value ? 'bg-primary-600 shadow-primary-800' : 'shadow-ash-400 bg-ash-200'
    "
    role="switch"
    :aria-checked="value.toString()"
    @click="onClick"
  >
    <span
      aria-hidden="true"
      class="rounded-full bg-white top-0.5 absolute dark:bg-white w-3 h-3 translate-y-0 duration-200 transition-transform ease-in-out"
      :class="
        value
          ? 'ltr:translate-x-0 rtl:translate-x-[12px]'
          : 'ltr:-translate-x-[12px] rtl:translate-x-0'
      "
    />
  </button>
</template>
