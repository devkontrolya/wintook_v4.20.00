// vue-router 3 resolvía un redirect relativo (p. ej. redirect: 'list')
// respecto a la ruta padre: /app/accounts/1/settings/sla -> .../sla/list.
// vue-router 4 lo resuelve como una URL relativa (.../settings/list), que no
// existe. Esta función convierte esos redirects a la semántica de la v3,
// rellenando los parámetros (:accountId...) con los de la ruta actual.
const joinPath = (base, path) =>
  `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;

const isRelative = redirect =>
  typeof redirect === 'string' &&
  !redirect.startsWith('/') &&
  !/^[a-z]+:\/\//i.test(redirect);

const fillParams = (pattern, params) =>
  pattern.replace(/:(\w+)(\([^)]*\))?[?*+]?/g, (match, name) =>
    params[name] !== undefined && params[name] !== '' ? params[name] : match
  );

// vue-router 3 también rellenaba los parámetros de un redirect absoluto
// ('/app/accounts/:accountId/...') o devuelto por una función; la v4 los deja
// literales. Se resuelven igual que en la v3.
const resolveTarget = (target, parentPath, to) => {
  if (typeof target === 'string') {
    const path = isRelative(target) ? joinPath(parentPath, target) : target;
    if (!isRelative(target) && !path.includes(':')) return target;
    return {
      path: fillParams(path, to.params),
      query: to.query,
      hash: to.hash,
    };
  }
  if (target && typeof target === 'object' && typeof target.path === 'string') {
    return { ...target, path: fillParams(target.path, to.params) };
  }
  return target;
};

export const withVue2RelativeRedirects = (routes, parentPath = '/') =>
  routes.map(route => {
    const fullPath = route.path.startsWith('/')
      ? route.path
      : joinPath(parentPath, route.path);
    const out = { ...route };
    const { redirect } = route;
    if (typeof redirect === 'function') {
      out.redirect = to => resolveTarget(redirect(to), parentPath, to);
    } else if (
      redirect &&
      (isRelative(redirect) ||
        (typeof redirect === 'string' && redirect.includes(':')) ||
        (typeof redirect === 'object' && redirect.path?.includes(':')))
    ) {
      out.redirect = to => resolveTarget(redirect, parentPath, to);
    }
    if (route.children) {
      out.children = withVue2RelativeRedirects(route.children, fullPath);
    }
    return out;
  });

export default withVue2RelativeRedirects;
