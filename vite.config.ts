import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import ruby from 'vite-plugin-ruby';
import Vue2 from '@vitejs/plugin-vue2';
import Vue2Jsx from '@vitejs/plugin-vue2-jsx';

const isVitest = !!process.env.VITEST;

// Carpetas propias usadas como alias (antes en config/webpack/resolve.js).
const folderAliases = {
  dashboard: path.resolve('./app/javascript/dashboard'),
  widget: path.resolve('./app/javascript/widget'),
  survey: path.resolve('./app/javascript/survey'),
  assets: path.resolve('./app/javascript/dashboard/assets'),
  components: path.resolve('./app/javascript/dashboard/components'),
  helpers: path.resolve('./app/javascript/shared/helpers'),
  v3: path.resolve('./app/javascript/v3'),
  shared: path.resolve('./app/javascript/shared'),
};

// Webpacker inyectaba process.env.* en tiempo de compilación. Mantenemos
// las mismas variables que usa el frontend (valores del entorno / .env).
const FRONTEND_ENV_KEYS = [
  'NODE_ENV',
  'TZ',
  'URL_WEBHOOK',
  'WINTOOK_API',
  'WINTOOK_BOT',
  'WINTOOK_OPENAI',
];


// El escáner de dependencias de Vite (esbuild) no entiende el JSX que hay
// en algunos .js y dentro del <script> de algunos .vue. Para el código propio
// (app/javascript) este plugin de esbuild entrega al escáner solo los
// imports de cada archivo (estáticos, re-exports e import() dinámicos), que
// es todo lo que necesita para descubrir dependencias.
const SRC_DIR = path.resolve('./app/javascript');
const IMPORT_RES = [
  /^\s*import\s+(?:[\s\S]*?\sfrom\s*)?['"]([^'"]+)['"]/gm,
  /^\s*export\s+[^;]*?\sfrom\s*['"]([^'"]+)['"]/gm,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
];
const scanJsxPlugin = {
  name: 'wintook:scan-imports-only',
  setup(build) {
    const esc = SRC_DIR.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    build.onLoad({ filter: new RegExp(`^${esc}/.*\\.(js|vue)$`) }, async args => {
      const src = await fs.promises.readFile(args.path, 'utf8');
      const code = args.path.endsWith('.vue')
        ? [...src.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n')
        : src;
      const specs = new Set();
      for (const re of IMPORT_RES) for (const m of code.matchAll(re)) specs.add(m[1]);
      const contents = [...specs].map(x => `import ${JSON.stringify(x)};`).join('\n');
      return { contents, loader: 'js', resolveDir: path.dirname(args.path) };
    });
  },
};

// JSX de Vue 2 como lo hacía webpack (babel-plugin-transform-vue-jsx sobre
// todo el JS): hay JSX dentro de <script> de varios .vue (columnas de
// vue-easytable) y en ui/Tabs/Tabs.js. Se reutiliza @vitejs/plugin-vue2-jsx
// pero solo sobre el JS ya compilado del .vue (id sin query) o .jsx/.tsx,
// nunca sobre bloques <style>/<template>.
function vue2JsxLikeWebpack() {
  // Mismo alcance que babel-plugin-transform-vue-jsx: JSX -> h() (con h
  // inyectado en métodos), sin las reescrituras de composition API ni
  // sugars de v-model/v-on/functional del preset moderno.
  const base = Vue2Jsx({
    include: /.*/,
    compositionAPI: false,
    functional: false,
    vModel: false,
    vOn: false,
  } as any);
  // Solo archivos cuyo código fuente original tiene JSX.
  const JSX_SRC_RE = /(?:\(|return|=>|^)\s*<[A-Za-z][\w.-]*[\s>/]/m;
  const cache = new Map<string, boolean>();
  const hasJsx = (file: string) => {
    if (!cache.has(file)) {
      let src = '';
      try { src = fs.readFileSync(file, 'utf8'); } catch (e) { /* virtual */ }
      const code = file.endsWith('.vue')
        ? [...src.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n')
        : src;
      cache.set(file, JSX_SRC_RE.test(code));
    }
    return cache.get(file);
  };
  const baseTransform = base.transform as any;
  return {
    ...base,
    name: 'wintook:vue2-jsx',
    transform(this: any, code: string, id: string, opt: any) {
      if (id.includes('/node_modules/') || id.includes('?')) return null;
      if (!/\.(vue|js|jsx|tsx)$/.test(id)) return null;
      if (!/\.[jt]sx$/.test(id) && !hasJsx(id)) return null;
      return baseTransform.call(this, code, id, opt);
    },
    handleHotUpdate(ctx: any) {
      cache.delete(ctx.file);
      return (base as any).handleHotUpdate?.(ctx);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const processEnv = Object.fromEntries(
    FRONTEND_ENV_KEYS.filter(k => env[k] !== undefined).map(k => [k, env[k]])
  );

  // Desarrollo detrás de un dominio (nginx + Cloudflare, p. ej.
  // https://v420.wintook.com): Vite debe aceptar ese Host y el cliente HMR
  // debe conectarse por wss://<dominio>/vite-dev/ en lugar de 127.0.0.1.
  let server = {};
  try {
    const url = new URL(env.FRONTEND_URL || '');
    const isLocal = ['localhost', '127.0.0.1'].includes(url.hostname);
    if (!isLocal) {
      server = {
        allowedHosts: [url.hostname],
        hmr: {
          protocol: url.protocol === 'https:' ? 'wss' : 'ws',
          host: url.hostname,
          clientPort: url.protocol === 'https:' ? 443 : 80,
        },
      };
    }
  } catch (e) {
    // FRONTEND_URL vacío o inválido: configuración por defecto de Vite.
  }

  return {
    server,
    // Escanear todo el código al arrancar: así Vite pre-empaqueta todas las
    // dependencias de una vez y no recarga la página a mitad de la carga
    // (eso dejaba dos copias de Vue en memoria).
    optimizeDeps: {
      // Rutas relativas a la raíz de Vite, que vite-plugin-ruby fija en
      // app/javascript (sourceCodeDir).
      entries: ['**/*.{js,vue}', '!**/*.{spec,stories}.js', '!**/specs/**'],
      esbuildOptions: { plugins: [scanJsxPlugin] },
      // Dependencias que el escaneo no detecta (imports de efecto y el helper
      // que inyecta la transformación JSX).
      include: [
        '@chatwoot/ninja-keys',
        '@fullcalendar/core/vdom',
        '@vue/babel-helper-vue-jsx-merge-props',
        'videojs-record/dist/videojs.record.js',
        'videojs-wavesurfer/dist/videojs.wavesurfer.js',
      ],
    },
    plugins: [
      ...(isVitest ? [] : [ruby()]),
      // Como vue-loader 15: las URLs absolutas ("/assets/...", en public/)
      // se dejan tal cual en las plantillas.
      Vue2({
        template: {
          // base: undefined -> en desarrollo también se resuelven como import
          // ("~dashboard/...", "./img.png"), igual que vue-loader y que el build.
          transformAssetUrlsOptions: { includeAbsolute: false, base: undefined },
        },
      }),
      vue2JsxLikeWebpack(),
    ],
    define: isVitest
      ? {}
      : { 'process.env': JSON.stringify(processEnv) },
    css: {
      preprocessorOptions: {
        scss: { api: 'legacy', silenceDeprecations: ['legacy-js-api'] },
      },
    },
    test: {
      environment: 'jsdom',
      include: ['app/**/*.{test,spec}.?(c|m)[jt]s?(x)'],
      coverage: {
        reporter: ['lcov', 'text'],
        include: ['app/**/*.js', 'app/**/*.vue'],
        exclude: [
          'app/**/*.@(spec|stories|routes).js',
          '**/specs/**/*',
          '**/i18n/**/*',
        ],
      },
      globals: true,
      outputFile: 'coverage/sonar-report.xml',
      server: {
        deps: {
          inline: ['tinykeys', '@material/mwc-icon'],
        },
      },
      setupFiles: ['fake-indexeddb/auto'],
      mockReset: true,
      clearMocks: true,
    },
    resolve: {
      // Webpack resolvía imports sin extensión .vue; Vite necesita saberlo.
      extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue'],
      alias: [
        // Build completo de Vue 2 (con compilador de plantillas), como
        // el alias vue$ -> vue/dist/vue.common.js de webpack.
        ...(isVitest
          ? []
          : [{ find: /^vue$/, replacement: 'vue/dist/vue.esm.js' }]),
        // Imports SCSS estilo webpack: @import '~dashboard/...' (carpetas
        // propias) y '~paquete/...' (node_modules).
        ...Object.entries(folderAliases).map(([find, replacement]) => ({
          find: new RegExp(`^~?${find}(?=/|$)`),
          replacement,
        })),
        { find: /^~(.*)$/, replacement: '$1' },
      ],
    },
  };
});
