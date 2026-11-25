import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import ruby from 'vite-plugin-ruby';
import Vue from '@vitejs/plugin-vue';
import VueJsx from '@vitejs/plugin-vue-jsx';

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

// JSX (Vue 3): los .vue con JSX declaran <script lang="jsx"> y los procesa
// @vitejs/plugin-vue-jsx directamente (id "...vue?vue&type=script&lang.jsx").
// Además ui/Tabs/Tabs.js es un .js con JSX, que se incluye explícitamente.
const vueJsx = () =>
  VueJsx({ include: [/\.[jt]sx$/, /dashboard\/components\/ui\/Tabs\/Tabs\.js$/] });

// Librerías nativas de Vue 3 cuyos componentes deben ejecutarse en modo Vue 3
// aunque la app use @vue/compat (si no, sus slots/render se tratan como de
// Vue 2 y fallan). Se inyecta compatConfig: { MODE: 3 } en sus definiciones
// tanto al pre-empaquetar dependencias (esbuild) como en el build (rollup).
const VUE3_NATIVE_LIBS = [
  {
    file: /node_modules\/(\.pnpm\/[^/]+\/node_modules\/)?floating-vue\/dist\/floating-vue\.mjs$/,
    component: /\bname: "(V[A-Za-z]+|ResizeObserver)",/g,
  },
];
const markVue3Mode = (code, id) => {
  const lib = VUE3_NATIVE_LIBS.find(l => l.file.test(id));
  return lib
    ? code.replace(lib.component, m => `compatConfig: { MODE: 3 }, ${m}`)
    : null;
};
// Resto de librerías de Vue 3: su import de "vue" se redirige a
// shared/helpers/vue3LibRuntime.js, que marca en modo Vue 3 los componentes
// que definen o dibujan.
const VUE3_LIB_RUNTIME = path.resolve('./app/javascript/shared/helpers/vue3LibRuntime.js');
const VUE3_LIB_IMPORTER = new RegExp(
  `/node_modules/(${[
    'vuedraggable',
    'vue-multiselect',
    'vue-datepicker-next',
    '@ckpack/vue-color',
    'vue-upload-component',
    '@fullcalendar/vue3',
    '@hcaptcha/vue3-hcaptcha',
    'vue-letter',
  ]
    .map(n => n.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'))
    .join('|')})/`
);
const VUE3_LIB_WRAPPED = [
  'defineComponent',
  'h',
  'createVNode',
  'createBlock',
  'resolveComponent',
  'resolveDynamicComponent',
];
const VUE3_LIB_VUE_ID = 'wintook-vue3-lib-vue';
const vue3LibVueModule = () => {
  // Nombres exportados por @vue/compat (último "export { ... }" de su build ESM).
  const esm = fs.readFileSync(
    path.join(path.dirname(require.resolve('@vue/compat/package.json')), 'dist/vue.esm-bundler.js'),
    'utf8'
  );
  const exportList = [...esm.matchAll(/^export \{([^}]*)\};?$/gm)].pop()[1];
  const names = exportList
    .split(',')
    .map(n => n.trim().split(/\s+as\s+/).pop())
    .filter(n => n && n !== 'default' && !VUE3_LIB_WRAPPED.includes(n));
  // Un solo módulo (sin imports propios): con imports encadenados, el
  // pre-empaquetado de esbuild (code splitting + librerías UMD que hacen
  // require('vue')) generaba exports rotos.
  return [
    fs.readFileSync(VUE3_LIB_RUNTIME, 'utf8'),
    `export const { ${names.join(', ')} } = Vue;`,
    'export default Vue.default;',
  ].join('\n');
};
const vue3ModeEsbuildPlugin = {
  name: 'wintook:vue3-mode-libs',
  setup(build) {
    VUE3_NATIVE_LIBS.forEach(lib => {
      build.onLoad({ filter: lib.file }, async args => ({
        contents: markVue3Mode(await fs.promises.readFile(args.path, 'utf8'), args.path),
        loader: 'js',
      }));
    });
    build.onResolve({ filter: /^vue$/ }, args =>
      VUE3_LIB_IMPORTER.test(args.importer)
        ? { path: VUE3_LIB_VUE_ID, namespace: 'wintook' }
        : undefined
    );
    build.onLoad({ filter: /.*/, namespace: 'wintook' }, () => ({
      contents: vue3LibVueModule(),
      loader: 'js',
      resolveDir: path.resolve('.'),
    }));
  },
};
const vue3ModeVitePlugin = () => ({
  name: 'wintook:vue3-mode-libs',
  enforce: 'pre' as const,
  resolveId(id, importer) {
    return id === 'vue' && importer && VUE3_LIB_IMPORTER.test(importer)
      ? `\0${VUE3_LIB_VUE_ID}`
      : null;
  },
  load(id) {
    return id === `\0${VUE3_LIB_VUE_ID}` ? vue3LibVueModule() : null;
  },
  transform(code, id) {
    const out = markVue3Mode(code, id.split('?')[0]);
    return out ? { code: out, map: null } : null;
  },
});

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
      esbuildOptions: { plugins: [scanJsxPlugin, vue3ModeEsbuildPlugin] },
      // Dependencias que el escaneo no detecta (imports de efecto).
      include: [
        '@chatwoot/ninja-keys',
        '@fullcalendar/core/vdom',
        'videojs-record/dist/videojs.record.js',
        'videojs-wavesurfer/dist/videojs.wavesurfer.js',
      ],
    },
    plugins: [
      ...(isVitest ? [] : [ruby()]),
      vue3ModeVitePlugin(),
      Vue({
        template: {
          // Etapa 5 (migración a Vue 3): modo de compatibilidad con Vue 2
          // (@vue/compat). Se irá desactivando por componente.
          compilerOptions: {
            compatConfig: { MODE: 2 },
            // <ninja-keys> (barra de comandos) es un web component.
            isCustomElement: tag => tag === 'ninja-keys',
          },
          // Como vue-loader 15: las URLs absolutas ("/assets/...", en public/)
          // se dejan tal cual en las plantillas.
          transformAssetUrls: { includeAbsolute: false },
        },
      }),
      vueJsx(),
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
        // Vue 3 en modo compatibilidad (build con compilador de plantillas).
        ...(isVitest ? [] : [{ find: /^vue$/, replacement: '@vue/compat' }]),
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
