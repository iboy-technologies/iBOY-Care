import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/iBOY-Care/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'iBOY Care — Uganda Child Support, Hunger Relief & Disability Aid',
        short_name: 'iBOY Care',
        description:
          'Supporting vulnerable children, hunger-stricken communities, and persons with disabilities across Uganda.',
        theme_color: '#047857',
        background_color: '#faf9f5',
        display: 'standalone',
        start_url: '/iBOY-Care/',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
});
