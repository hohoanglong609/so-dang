import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Đường dẫn tương đối để chạy được trên GitHub Pages dưới tên kho bất kỳ
  base: './',
  build: { target: 'safari18', chunkSizeWarningLimit: 900 },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['bieu-tuong-180.png'],
      manifest: {
        name: 'Sổ Dáng',
        short_name: 'Sổ Dáng',
        description: 'Gợi ý dáng cho người mẫu và cách chụp cho người chụp',
        lang: 'vi',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FFF8F5',
        theme_color: '#FFF8F5',
        icons: [
          { src: 'bieu-tuong-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'bieu-tuong-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'bieu-tuong-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,jpg,json}'], maximumFileSizeToCacheInBytes: 4_000_000 },
    }),
  ],
  test: { environment: 'node', include: ['tests/**/*.test.{ts,tsx}'], testTimeout: 60_000 },
})
