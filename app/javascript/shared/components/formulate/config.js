// Sustituto local de @braid/vue-formulate 2 (solo funcionaba con Vue 2).
// Reproduce lo que usa la app: el mismo HTML y clases (formulate-input...),
// las mismas reglas de validación y los mismos mensajes en inglés, para que
// los formularios se vean y se comporten igual que antes.
// Validación de URL de vue-formulate (de segmentio/is-url).
const isUrl = value => {
  if (typeof value !== 'string') return false;
  const match = value.match(/^(?:\w+:)?\/\/(\S+)$/);
  if (!match || !match[1]) return false;
  return (
    /^localhost[:?\d]*(?:[^:?\d]\S*)?$/.test(match[1]) ||
    /^[^\s.]+\.\S{2,}$/.test(match[1])
  );
};

const cap = text =>
  typeof text === 'string' && text
    ? text[0].toUpperCase() + text.slice(1)
    : text;

export const isEmpty = value => {
  if (typeof value === 'number') return false;
  return (
    value === undefined ||
    value === '' ||
    value === null ||
    value === false ||
    (Array.isArray(value) && !value.some(v => !isEmpty(v))) ||
    (!!value &&
      !Array.isArray(value) &&
      typeof value === 'object' &&
      isEmpty(Object.values(value)))
  );
};

const toRegExp = pattern => {
  if (
    typeof pattern === 'string' &&
    pattern.startsWith('/') &&
    pattern.endsWith('/')
  ) {
    return new RegExp(pattern.slice(1, -1));
  }
  return pattern;
};

const EMAIL =
  // eslint-disable-next-line no-useless-escape
  /^(([^<>()\[\]\.,;:\s@\"]+(\.[^<>()\[\]\.,;:\s@\"]+)*)|(\".+\"))@(([^<>()[\]\.,;:\s@\"]+\.)+[^<>()[\]\.,;:\s@\"]{2,})$/i;

// Reglas de vue-formulate usadas en la app (misma lógica).
const BUILTIN_RULES = {
  required: ({ value }, whitespace = 'pre') => {
    if (Array.isArray(value)) return !!value.length;
    if (typeof value === 'string')
      return whitespace === 'trim' ? !!value.trim() : !!value;
    if (value && typeof value === 'object') return !!Object.keys(value).length;
    return value !== null && value !== undefined;
  },
  url: ({ value }) => isUrl(value),
  email: ({ value }) => EMAIL.test(value),
  number: ({ value }) =>
    String(value).length > 0 && !Number.isNaN(Number(value)),
  date: ({ value }) => !Number.isNaN(Date.parse(value)),
  matches: ({ value }, ...stack) =>
    !!stack.find(pattern => {
      const p = toRegExp(pattern);
      return p instanceof RegExp ? p.test(value) : p === value;
    }),
  optional: ({ value }) => !isEmpty(value),
};

// Mensajes en inglés de vue-formulate (los que mostraba v3).
const BUILTIN_MESSAGES = {
  default: () => 'This field isn’t valid.',
  required: ({ name }) => `${cap(name)} is required.`,
  url: () => 'Please include a valid url.',
  email: ({ value }) =>
    value
      ? `“${value}” is not a valid email address.`
      : 'Please enter a valid email address.',
  number: ({ name }) => `${cap(name)} must be a number.`,
  matches: ({ name }) => `${cap(name)} is not an allowed value.`,
  date: ({ name, args }) =>
    Array.isArray(args) && args.length
      ? `${cap(name)} is not a valid date, please use the format ${args[0]}`
      : `${cap(name)} is not a valid date.`,
};

// Tipos de campo -> clasificación (como library.js de vue-formulate).
const TEXT_TYPES = [
  'text',
  'email',
  'number',
  'color',
  'date',
  'hidden',
  'month',
  'password',
  'search',
  'tel',
  'time',
  'url',
  'week',
  'datetime-local',
];
const BUILTIN_LIBRARY = {
  ...Object.fromEntries(TEXT_TYPES.map(t => [t, { classification: 'text' }])),
  textarea: { classification: 'textarea' },
  checkbox: { classification: 'box' },
  radio: { classification: 'box' },
  select: { classification: 'select' },
};

// Configuración global (la fija el plugin al instalarse).
export const config = { rules: {}, library: {}, classes: {} };

export const configure = ({ rules = {}, library = {}, classes = {} } = {}) => {
  Object.assign(config.rules, rules);
  Object.assign(config.library, library);
  Object.assign(config.classes, classes);
};

export const libraryEntry = type =>
  config.library[type] || BUILTIN_LIBRARY[type] || { classification: 'text' };

// "required|matches:/x/" o ['bail', 'required', ['matches', /x/]]
export const parseRules = validation => {
  if (!validation) return [];
  const list = Array.isArray(validation) ? validation : validation.split('|');
  return list
    .filter(rule => rule !== false && rule !== null && rule !== undefined)
    .map(rule => {
      if (Array.isArray(rule)) {
        const [name, ...args] = rule;
        return { name: String(name).replace(/^\^/, ''), args };
      }
      const [name, argString] = String(rule).split(/:(.*)/s);
      const args = argString === undefined ? [] : argString.split(',');
      return { name: name.trim().replace(/^\^/, ''), args };
    });
};

const ruleFn = name => config.rules[name] || BUILTIN_RULES[name];

const messageFor = (rule, ctx, messages) => {
  const custom = messages && messages[rule.name];
  if (typeof custom === 'function') return custom(ctx);
  if (typeof custom === 'string') return custom;
  const builtin = BUILTIN_MESSAGES[rule.name] || BUILTIN_MESSAGES.default;
  return builtin(ctx);
};

// Errores de validación de un valor (síncrono; las reglas de la app lo son).
export const validate = ({ value, name, validation, messages, formValues }) => {
  const rules = parseRules(validation);
  if (!rules.length) return [];
  const optional = rules.some(r => r.name === 'optional');
  if (optional && isEmpty(value)) return [];

  const errors = [];
  let bailing = false;
  rules.forEach(rule => {
    if (rule.name === 'bail') {
      bailing = true;
      return;
    }
    if (rule.name === 'optional') return;
    if (bailing && errors.length) return;
    const fn = ruleFn(rule.name);
    if (!fn) return;
    const ctx = {
      value,
      name,
      args: rule.args,
      getFormValues: () => formValues,
    };
    if (!fn(ctx, ...rule.args)) {
      errors.push(messageFor(rule, ctx, messages));
    }
  });
  return errors;
};

// Clases como classes.js de vue-formulate: base + opción global + prop.
export const buildClasses = (context, props) => {
  const base = {
    outer: ['formulate-input'],
    wrapper: ['formulate-input-wrapper'],
    label: [
      'formulate-input-label',
      `formulate-input-label--${context.labelPosition}`,
    ],
    element: [
      'formulate-input-element',
      `formulate-input-element--${context.type}`,
    ],
    input: [],
    help: ['formulate-input-help', 'formulate-input-help--after'],
    errors: ['formulate-input-errors'],
    error: ['formulate-input-error'],
    decorator: ['formulate-input-element-decorator'],
  };
  const apply = (current, modifier) => {
    if (typeof modifier === 'string')
      return modifier.split(/\s+/).filter(Boolean);
    if (typeof modifier === 'function') {
      const result = modifier(context, current);
      return typeof result === 'string'
        ? result.split(/\s+/).filter(Boolean)
        : result;
    }
    if (Array.isArray(modifier)) return current.concat(modifier);
    return current;
  };
  return Object.fromEntries(
    Object.entries(base).map(([key, classes]) => {
      let out = apply(classes, config.classes[key]);
      out = apply(out, props[`${key}Class`]);
      return [key, out];
    })
  );
};
