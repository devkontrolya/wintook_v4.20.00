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

export const withVue2RelativeRedirects = (routes, parentPath = '/') =>
  routes.map(route => {
    const fullPath = route.path.startsWith('/')
      ? route.path
      : joinPath(parentPath, route.path);
    const out = { ...route };
    if (isRelative(route.redirect)) {
      const target = joinPath(parentPath, route.redirect);
      out.redirect = to => ({
        path: fillParams(target, to.params),
        query: to.query,
        hash: to.hash,
      });
    }
    if (route.children) {
      out.children = withVue2RelativeRedirects(route.children, fullPath);
    }
    return out;
  });

export default withVue2RelativeRedirects;
