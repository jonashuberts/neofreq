import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json';

/** Stamps dist/sw.js with the current version and build timestamp so updates invalidate cleanly. */
function stampServiceWorker(version: string, buildTimestamp: number): Plugin {
  let outDir = 'dist';
  return {
    name: 'stamp-service-worker',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const swPath = path.resolve(process.cwd(), outDir, 'sw.js');
      if (fs.existsSync(swPath)) {
        const content = fs.readFileSync(swPath, 'utf8');
        const stamped = content.replace(/__SW_CACHE_VERSION__/g, `${version}-${buildTimestamp}`);
        fs.writeFileSync(swPath, stamped, 'utf8');
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const targetServer = env.VITE_FREQTRADE_URL || 'http://localhost:8080';
  const buildTimestamp = Date.now();

  return {
    base: './',
    plugins: [react(), stampServiceWorker(pkg.version, buildTimestamp)],
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
      __APP_BUILD_TIMESTAMP__: buildTimestamp,
      __APP_BUILD_TIME__: JSON.stringify(new Date(buildTimestamp).toISOString()),
    },
    server: {
      host: true,
      port: 5173,
      allowedHosts: true,
      proxy: {
        // Proxy requests from /api to the Freqtrade server to eliminate any CORS or mixed-content issues
        '/api': {
          target: targetServer,
          changeOrigin: true,
          secure: false,
          headers: env.VITE_FREQTRADE_USER && env.VITE_FREQTRADE_PASSWORD ? {
            Authorization: `Basic ${Buffer.from(`${env.VITE_FREQTRADE_USER}:${env.VITE_FREQTRADE_PASSWORD}`).toString('base64')}`
          } : undefined
        }
      }
    }
  };
});
