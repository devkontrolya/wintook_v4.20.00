<script>
// <FormulateInput> como en vue-formulate 2: mismo HTML, clases, atributos
// data-* y comportamiento de errores (se muestran al salir del campo o al
// enviar el formulario). Tipos: los de texto, textarea, select, checkbox y
// los registrados en "library" (p. ej. phoneInput del widget).
import {
  computed,
  inject,
  reactive,
  ref,
  getCurrentInstance,
  onBeforeUnmount,
} from 'vue';
import { FORMULATE_FORM } from './FormulateForm.vue';
import {
  buildClasses,
  config,
  isEmpty,
  libraryEntry,
  validate,
} from './config';

const CLASS_PROPS = [
  'outer',
  'wrapper',
  'label',
  'element',
  'input',
  'help',
  'errors',
  'error',
  'decorator',
].map(key => `${key}Class`);

export default {
  name: 'FormulateInput',
  compatConfig: { MODE: 3 },
  inheritAttrs: false,
  props: {
    type: { type: String, default: 'text' },
    name: { type: [String, Boolean], default: true },
    label: { type: [String, Boolean], default: false },
    placeholder: { type: [String, Boolean], default: false },
    help: { type: [String, Boolean], default: false },
    options: { type: [Object, Array, Boolean], default: false },
    validation: { type: [String, Array, Boolean], default: false },
    validationName: { type: [String, Boolean], default: false },
    validationMessages: { type: Object, default: () => ({}) },
    errorBehavior: { type: String, default: 'blur' },
    labelPosition: { type: [String, Boolean], default: false },
    // eslint-disable-next-line vue/require-prop-types
    value: { default: undefined },
    id: { type: [String, Boolean], default: false },
    ...Object.fromEntries(
      CLASS_PROPS.map(key => [
        key,
        { type: [String, Function, Array, Boolean], default: false },
      ])
    ),
  },
  setup(props, { attrs }) {
    const form = inject(FORMULATE_FORM, null);
    const { uid } = getCurrentInstance();
    const inputId = computed(() => props.id || `formulate--${uid}`);
    const entry = computed(() => libraryEntry(props.type));
    const classification = computed(() => entry.value.classification);
    const fieldName = computed(() =>
      props.name === true ? `${props.type}_${uid}` : props.name
    );

    // Valor: en el formulario (v-model del <FormulateForm>) o local.
    const local = ref(props.value);
    if (form && fieldName.value && props.value !== undefined) {
      if (form.values[fieldName.value] === undefined) {
        form.setValue(fieldName.value, props.value);
      }
    }
    const model = computed({
      get: () =>
        form && fieldName.value ? form.values[fieldName.value] : local.value,
      set: value => {
        if (form && fieldName.value) form.setValue(fieldName.value, value);
        else local.value = value;
      },
    });

    // Como vue-formulate: un <select> sin placeholder ni valor toma la
    // primera opción.
    if (
      classification.value === 'select' &&
      !props.placeholder &&
      (model.value === undefined || model.value === null || model.value === '')
    ) {
      const options = props.options;
      const first = Array.isArray(options)
        ? options[0]
        : options && Object.keys(options)[0];
      if (first !== undefined) {
        const value = typeof first === 'object' ? first.value : first;
        model.value = typeof value === 'number' ? String(value) : value;
      }
    }

    const touched = ref(false);
    const validationErrors = computed(() =>
      validate({
        value: model.value,
        name: props.validationName || fieldName.value,
        validation: props.validation,
        messages: props.validationMessages,
        formValues: form ? form.values : {},
      })
    );
    const showErrors = computed(
      () =>
        props.errorBehavior === 'live' ||
        touched.value ||
        !!(form && form.state.showErrors)
    );
    const visibleErrors = computed(() =>
      showErrors.value ? validationErrors.value : []
    );
    const hasErrors = computed(() => validationErrors.value.length > 0);
    const hasValue = computed(() => !isEmpty(model.value));

    if (form) {
      const registration = reactive({ hasErrors });
      form.register(uid, registration);
      onBeforeUnmount(() => form.unregister(uid, fieldName.value));
    }

    const logicalLabelPosition = computed(
      () =>
        props.labelPosition ||
        (classification.value === 'box' ? 'after' : 'before')
    );

    // Contexto para las funciones de clase y los tipos personalizados.
    const blurHandler = () => {
      if (props.errorBehavior === 'blur' || props.errorBehavior === 'value') {
        touched.value = true;
      }
    };
    const context = reactive({
      type: computed(() => props.type),
      classification,
      name: fieldName,
      id: inputId,
      hasErrors: computed(() => visibleErrors.value.length > 0),
      hasValue,
      labelPosition: logicalLabelPosition,
      placeholder: computed(() => props.placeholder),
      // eslint-disable-next-line no-use-before-define
      attributes: computed(() => elementAttrs.value),
      blurHandler,
      model,
      setModel: value => {
        model.value = value;
      },
    });

    const classes = computed(() => buildClasses(context, props));

    // Atributos que van al <input>: sin class/style (van al contenedor) ni
    // los props de tipos personalizados (slotProps), como hacía formulate.
    const kebab = key => key.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
    const passthrough = computed(() => {
      const { class: _c, style: _s, ...rest } = attrs;
      Object.values(config.library)
        .flatMap(item => (item.slotProps && item.slotProps.component) || [])
        .forEach(key => {
          delete rest[key];
          delete rest[kebab(key)];
        });
      return rest;
    });
    const elementAttrs = computed(() => ({
      ...passthrough.value,
      id: inputId.value,
      name: fieldName.value || undefined,
      ...(props.placeholder ? { placeholder: props.placeholder } : {}),
      ...(props.help ? { 'aria-describedby': `${inputId.value}-help` } : {}),
      ...(classes.value.input.length ? { class: classes.value.input } : {}),
    }));

    const optionList = computed(() => {
      const data = props.options;
      if (!data) return [];
      const list = Array.isArray(data)
        ? data
        : Object.keys(data).map(value => ({ label: data[value], value }));
      return list.map(option => {
        if (typeof option !== 'object') {
          const text = String(option);
          return { label: text, value: text, id: `${inputId.value}_${text}` };
        }
        const value =
          typeof option.value === 'number'
            ? String(option.value)
            : option.value;
        return {
          label: '',
          id: `${inputId.value}_${value || option.label}`,
          ...option,
          value,
        };
      });
    });

    // Atributos/props extra para tipos personalizados (slotProps.component).
    const customProps = computed(() => {
      const names =
        (entry.value.slotProps && entry.value.slotProps.component) || [];
      return Object.fromEntries(
        names.map(key => [
          key,
          key in props ? props[key] : attrs[key] ?? attrs[kebab(key)],
        ])
      );
    });

    const onTextInput = event => {
      model.value = event.target.value;
    };
    const onCheckbox = event => {
      model.value = event.target.checked;
    };

    return {
      attrs,
      blurHandler,
      classes,
      classification,
      context,
      customProps,
      elementAttrs,
      entry,
      hasErrors,
      hasValue,
      inputId,
      logicalLabelPosition,
      model,
      onCheckbox,
      onTextInput,
      optionList,
      visibleErrors,
    };
  },
};
</script>

<template>
  <div
    :class="[classes.outer, attrs.class]"
    :style="attrs.style"
    :data-classification="classification"
    :data-has-errors="hasErrors || undefined"
    :data-is-showing-errors="visibleErrors.length ? true : undefined"
    :data-has-value="hasValue || undefined"
    :data-type="type"
  >
    <div :class="classes.wrapper">
      <label
        v-if="label && logicalLabelPosition === 'before'"
        :id="`${inputId}_label`"
        :class="classes.label"
        :for="inputId"
        >{{ label }}</label
      >
      <component
        :is="entry.component"
        v-if="entry.component"
        :context="context"
        v-bind="customProps"
      />
      <div
        v-else-if="classification === 'textarea'"
        :class="classes.element"
        data-type="textarea"
      >
        <textarea
          v-bind="elementAttrs"
          :value="model ?? ''"
          @input="onTextInput"
          @blur="blurHandler"
        />
      </div>
      <div
        v-else-if="classification === 'select'"
        :class="classes.element"
        :data-type="type"
        :data-multiple="elementAttrs.multiple !== undefined ? true : undefined"
      >
        <select
          v-bind="elementAttrs"
          :value="model ?? ''"
          :data-placeholder-selected="
            placeholder && !hasValue ? true : undefined
          "
          @change="onTextInput"
          @blur="blurHandler"
        >
          <option
            v-if="placeholder"
            value=""
            hidden
            disabled
            :selected="!hasValue"
          >
            {{ placeholder }}
          </option>
          <option
            v-for="option in optionList"
            :key="option.id"
            :value="option.value"
            :disabled="!!option.disabled"
          >
            {{ option.label }}
          </option>
        </select>
      </div>
      <div
        v-else-if="classification === 'box'"
        :class="classes.element"
        :data-type="type"
      >
        <input
          type="checkbox"
          v-bind="elementAttrs"
          :value="String(value ?? false)"
          :checked="!!model"
          @change="onCheckbox"
          @blur="blurHandler"
        />
        <label :class="classes.decorator" :for="inputId" />
      </div>
      <div v-else :class="classes.element" :data-type="type">
        <input
          :type="type"
          v-bind="elementAttrs"
          :value="model ?? ''"
          @input="onTextInput"
          @blur="blurHandler"
        />
      </div>
      <label
        v-if="label && logicalLabelPosition === 'after'"
        :id="`${inputId}_label`"
        :class="classes.label"
        :for="inputId"
        >{{ label }}</label
      >
    </div>
    <div v-if="help" :id="`${inputId}-help`" :class="classes.help">
      {{ help }}
    </div>
    <ul v-if="visibleErrors.length" :class="classes.errors">
      <li
        v-for="error in visibleErrors"
        :key="error"
        :class="classes.error"
        role="status"
        aria-live="polite"
      >
        {{ error }}
      </li>
    </ul>
  </div>
</template>
