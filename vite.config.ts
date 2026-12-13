/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Na Vercel o app fica na raiz; no GitHub Pages, em /gaita-facil/
const base = process.env.BASE_PATH ?? (process.env.VERCEL ? '/' : '/gaita-facil/');

export default defineConfig({
  base,
  define: { __BUILT__: JSON.stringify(new Date().toISOString()) },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // quem registra é src/ui/update.ts
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Estudo Musical',
        short_name: 'Estudo Musical',
        description: 'Curso de gaita em Dó e de violão para iniciantes, com detecção de nota pelo microfone.',
        lang: 'pt-BR',
        dir: 'ltr',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#e4eef7',
        background_color: '#e4eef7',
        categories: ['music', 'education'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: {
    environment: 'node',
    testTimeout: 30000,
    include: ['tests/**/*.test.ts'],
  },
});
