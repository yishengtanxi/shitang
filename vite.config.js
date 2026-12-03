import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const configuredBase = process.env.NEXT_PUBLIC_BASE_PATH || process.env.VITE_BASE || './';
const base = configuredBase.endsWith('/') ? configuredBase : configuredBase + '/';

export default defineConfig({
  base,
  plugins: [{
    name: 'lesson-host-entry',
    transformIndexHtml: {
      order: 'pre',
      handler() {
        return [{
          tag: 'script',
          attrs: { type: 'module', src: '/src/lesson-host.js' },
          injectTo: 'head'
        }];
      }
    }
  }],
  build: {
    outDir: 'build',
    rollupOptions: { input: {
      main: resolve('index.html'),
      dashboard: resolve('dashboard/index.html'),
      nutrition: resolve('nutrition/index.html')
    } }
  }
});
