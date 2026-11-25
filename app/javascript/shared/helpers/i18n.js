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

// vue-i18n 9 en modo "legacy": mantiene la API de vue-i18n 8 ($t, $tc,
// $te, this.$i18n.locale...) que usa todo el código. allowComposition
// permite además useI18n() en componentes con setup().
export const createLegacyI18n = (messages, locale = 'en') =>
  createI18n({
    legacy: true,
    allowComposition: true,
    locale,
    messages: normalizeMessages(messages),
    // Como vue-i18n 8: sin avisos por HTML en los textos.
    warnHtmlInMessage: 'off',
  });

export default createLegacyI18n;
