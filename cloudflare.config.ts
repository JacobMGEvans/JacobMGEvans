import { bindings, defineConfig, triggers } from 'cf/config';
import * as entrypoint from './src/server/index.tsx' with { type: 'cf-worker' };

export default defineConfig({
  worker: {
    name: 'website',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint,
    triggers: [
      triggers.fetch({
        pattern: '*jacobmgevans.com/*',
        zone: '31dff0f116d002d2bf0def5a7e4a852b',
      }),
    ],
    env: {
      KV_TAILWIND: bindings.kv({
        id: 'd9cb2229574441cfb709311e59b91fd9',
      }),
    },
    observability: {
      enabled: true,
    },
  },
});
