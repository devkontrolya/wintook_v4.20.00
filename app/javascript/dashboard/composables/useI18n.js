import { useI18n as useVueI18n } from 'vue-i18n';
import { withObjectMessages } from 'shared/helpers/i18n';

// Misma API que antes (locale, t, tc, d, te, n) para los componentes que la
// usan, sobre el useI18n de vue-i18n 9 (instancia global, allowComposition).
// En Vue 3 setup() corre antes de beforeCreate, donde vue-i18n asigna $i18n,
// así que aquí no se puede usar this.$i18n / vm.$t.
export function useI18n() {
  const composer = useVueI18n({ useScope: 'global' });
  // Como $t: claves que son listas u objetos devuelven el valor tal cual.
  const t = withObjectMessages(composer.t, () => composer.locale.value);

  // tc(key, n) / tc(key, n, valores) de vue-i18n 8 -> t con plural en la 9.
  const tc = (key, choice, values) => {
    if (typeof choice !== 'number') return composer.t(key, choice ?? {});
    return values === undefined
      ? composer.t(key, choice)
      : composer.t(key, { ...values }, choice);
  };

  return {
    locale: composer.locale,
    t,
    tc,
    d: composer.d,
    te: composer.te,
    n: composer.n,
  };
}
