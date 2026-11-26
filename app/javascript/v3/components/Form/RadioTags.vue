<script>
import WithLabel from './WithLabel.vue';
export default {
  emits: ['update:modelValue'],
  components: {
    WithLabel,
  },
  props: {
    options: {
      type: Array,
      default: () => [],
    },
    name: {
      type: String,
      required: true,
    },
    label: {
      type: String,
      required: true,
    },
    modelValue: {
      type: String,
      default: '',
    },
    hasError: {
      type: Boolean,
      default: false,
    },
    errorMessage: {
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
};
</script>

<template>
  <WithLabel
    :label="label"
    :name="name"
    :has-error="hasError"
    :error-message="errorMessage"
  >
    <div class="flex flex-wrap gap-2">
      <woot-button
        v-for="option in options"
        :key="option.value"
        :variant="value === option.value ? '' : 'hollow'"
        :color-scheme="value === option.value ? 'primary' : 'secondary'"
        size="small"
        @click="$emit('update:modelValue', option.value)"
      >
        {{ option.label }}
      </woot-button>
    </div>
  </WithLabel>
</template>
