import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { cloudflare } from '@cloudflare/vite-plugin';

const buildId = Date.now().toString(36);

export default defineConfig({
  plugins: [tailwindcss(), react(), cloudflare()],
  define: {
    __BUILD_ID__: JSON.stringify(buildId),
  },
  environments: {
    client: {
      build: {
        cssCodeSplit: false,
        manifest: true,
        // MapLibre GL (~1 MB) and its worker are lazy-loaded only when the Cyber HUD opens;
        // initial index.js stays ~242 kB (~75 kB gzip).
        chunkSizeWarningLimit: 1100,
        rolldownOptions: {
          input: 'src/client/index.tsx',
          output: {
            entryFileNames: 'assets/index.js',
            chunkFileNames: 'assets/[name]-[hash].js',
            assetFileNames: (info) =>
              info.names?.some((n) => n.endsWith('.css'))
                ? 'assets/index.css'
                : 'assets/[name]-[hash][extname]',
          },
        },
      },
    },
  },
  build: {
    rolldownOptions: {
      external: ['cloudflare:workers'],
    },
  },
});
