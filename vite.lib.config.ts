/*
 * Build del SDK del widget (el script que se incrusta en las webs).
 *
 * vite-plugin-ruby toma todos los entrypoints, pero el SDK debe salir como
 * un único archivo IIFE (inlineDynamicImports), incompatible con varios
 * entrypoints. Por eso tiene su propio build, igual que en Chatwoot v4:
 *
 *   vite build --config vite.lib.config.ts  ->  public/packs/js/sdk.js
 *
 * Se mantiene la ruta /packs/js/sdk.js que ya usan los sitios de clientes.
 */
import path from 'path';
import { defineConfig } from 'vite';

const src = (p: string) => path.resolve(__dirname, 'app/javascript', p);

export default defineConfig({
  // La salida está dentro de public/: no copiar public/ en public/packs.
  publicDir: false,
  build: {
    emptyOutDir: false,
    rollupOptions: {
      output: {
        dir: 'public/packs',
        entryFileNames: chunkInfo =>
          chunkInfo.name === 'sdk' ? 'js/sdk.js' : '[name].js',
        inlineDynamicImports: true,
      },
    },
    lib: {
      entry: src('packs/sdk.js'),
      formats: ['iife'],
      name: 'sdk',
    },
  },
  resolve: {
    alias: {
      dashboard: src('dashboard'),
      widget: src('widget'),
      survey: src('survey'),
      assets: src('dashboard/assets'),
      components: src('dashboard/components'),
      helpers: src('shared/helpers'),
      v3: src('v3'),
      shared: src('shared'),
    },
  },
});
