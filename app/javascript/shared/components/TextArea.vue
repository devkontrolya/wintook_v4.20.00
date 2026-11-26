<script>
export default {
  emits: ['update:modelValue'],
  props: {
    label: {
      type: String,
      default: '',
    },
    placeholder: {
      type: String,
      default: '',
    },
    modelValue: {
      type: [String, Number],
      required: true,
    },
    error: {
      type: String,
      default: '',
    },
  },
  computed: {
    // v-model de Vue 3: la prop es modelValue; `value` la expone
    // con el nombre que usa el resto del componente.
    value() {
      return this.modelValue;
    },
  },
  methods: {
    onChange(event) {
      this.$emit('update:modelValue', event.target.value);
    },
  },
};
</script>

<template>
  <label class="block">
    <div
      v-if="label"
      class="mb-2 text-xs font-medium"
      :class="{
        'text-black-800': !error,
        'text-red-400': error,
      }"
    >
      {{ label }}
    </div>
    <textarea
      class="w-full px-3 py-2 leading-tight border rounded outline-none resize-none text-slate-700"
      :class="{
        'border-black-200 hover:border-black-300 focus:border-black-300':
          !error,
        'border-red-200 hover:border-red-300 focus:border-red-300': error,
      }"
      :placeholder="placeholder"
      :value="value"
      @change="onChange"
    />
    <div v-if="error" class="mt-2 text-xs font-medium text-red-400">
      {{ error }}
    </div>
  </label>
</template>

<style lang="scss" scoped>
textarea {
  min-height: 8rem;
}
</style>
