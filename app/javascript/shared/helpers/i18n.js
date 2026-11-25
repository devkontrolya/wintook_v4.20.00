import { createI18n } from 'vue-i18n';

// vue-i18n 9 compila los textos con una sintaxis más estricta que la 8.
// Para que los textos existentes se vean igual (y los nuevos que lleguen de
// develop no fallen), se normalizan al cargar:
// - "@" literal (correos, "@mención"): en la 9 inicia un "linked message";
//   no se usan "@:clave" en el proyecto, así que todos los "@" son literales.
// - "|" que deja una rama vacía (p. ej. "separados por |"): en la 9 es un
//   plural inválido; se escribe como literal. Los plurales reales no cambian.
// - "{{variable}}": se muestra literal (en la 8 se veía "}" por un error).
const literal = ch => `{'${ch}'}`;

export const normalizeMessage = text => {
  if (typeof text !== 'string') return text;
  let out = text;
  if (out.includes('{{')) {
    out = out.replace(
      /\{\{([^{}]*)\}\}/g,
      (_, inner) =>
        `${literal('{')}${literal('{')}${inner}${literal('}')}${literal('}')}`
    );
  }
  if (out.includes('@')) out = out.replace(/@/g, literal('@'));
  if (out.includes('|')) {
    const branches = out.split('|');
    out = branches.some(branch => !branch.trim())
      ? out.replace(/\|/g, literal('|'))
      : // Plural real: la 8 recortaba los espacios de cada opción.
        branches.map(branch => branch.trim()).join('|');
  }
  return out;
};

export const normalizeMessages = messages => {
  if (Array.isArray(messages)) return messages.map(normalizeMessages);
  if (messages && typeof messages === 'object') {
    return Object.fromEntries(
      Object.entries(messages).map(([key, value]) => [
        key,
        normalizeMessages(value),
      ])
    );
  }
  return normalizeMessage(messages);
};

// vue-i18n 8 devolvía con $t('CLAVE') la lista u objeto tal cual cuando la
// clave no era un texto (p. ej. REPORT.DATE_RANGE, cabeceras de tablas); la 9
// devuelve la propia clave. Se conserva ese comportamiento: para esas claves
// se devuelven los mensajes originales (sin normalizar), con respaldo en "en".
let rawMessages = {};
const getPath = (obj, key) =>
  key
    .split('.')
    .reduce(
      (node, part) =>
        node && typeof node === 'object' ? node[part] : undefined,
      obj
    );

export const objectMessage = (key, locale) => {
  if (typeof key !== 'string') return undefined;
  const value =
    getPath(rawMessages[locale], key) ?? getPath(rawMessages.en, key);
  return value && typeof value === 'object' ? value : undefined;
};

export const withObjectMessages = (t, getLocale) =>
  function translate(key, ...rest) {
    const value = objectMessage(key, getLocale());
    return value === undefined ? t.call(this, key, ...rest) : value;
  };

// vue-i18n 9 en modo "legacy": mantiene la API de vue-i18n 8 ($t, $tc,
// $te, this.$i18n.locale...) que usa todo el código. allowComposition
// permite además useI18n() en componentes con setup().
export const createLegacyI18n = (messages, locale = 'en') => {
  rawMessages = messages || {};
  const i18n = createI18n({
    legacy: true,
    allowComposition: true,
    locale,
    messages: normalizeMessages(messages),
    // Como vue-i18n 8: sin avisos por HTML en los textos.
    warnHtmlInMessage: 'off',
  });
  // $t de los componentes llama a this.$i18n.t (la instancia global).
  const { global } = i18n;
  global.t = withObjectMessages(global.t.bind(global), () => global.locale);
  return i18n;
};

export default createLegacyI18n;
