import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  base: '/football-memory/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectRegister: 'script',
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,woff2,svg,png,jpg,webp,webmanifest,txt}'],
      },
      manifest: {
        name: 'Football Memory',
        short_name: 'Football',
        start_url: './',
        scope: './',
        theme_color: '#101828',
        background_color: '#0e1728',
        display: 'standalone',
        icons: [192, 512].map((n) => ({
          src: 'icon-' + n + '.png',
          sizes: n + 'x' + n,
          type: 'image/png',
        })),
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'], testTimeout: 25000 },
})
