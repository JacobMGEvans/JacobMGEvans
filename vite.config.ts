import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { cloudflare } from '@cloudflare/vite-plugin';
import alchemy from 'alchemy/cloudflare/vite';

const buildId = Date.now().toString(36);
const alchemyConfigPath = path.resolve('.alchemy/local/wrangler.jsonc');
const cloudflarePlugin = fs.existsSync(alchemyConfigPath)
  ? alchemy()
  : cloudflare({ configPath: path.resolve('wrangler.jsonc') });

export default defineConfig({
  plugins: [tailwindcss(), react(), cloudflarePlugin],
  define: {
    __BUILD_ID__: JSON.stringify(buildId),
  },
  environments: {
    client: {
      build: {
        outDir: 'dist/client',
        cssCodeSplit: false,
        manifest: true,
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
