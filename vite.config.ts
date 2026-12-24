import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import app from './package.json' with { type: 'json' }

export default defineConfig({
  // Đường dẫn tương đối để chạy được trên GitHub Pages dưới tên kho bất kỳ
  base: './',
  build: { target: 'safari18', chunkSizeWarningLimit: 900 },
  // Chỉ số bản, không kèm giờ build: thêm giờ thì lần đăng nào cũng ra file khác, máy cứ mời tải bản mới mà không có gì mới
  define: { __APP_VERSION__: JSON.stringify(app.version) },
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
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,jpg,json}'],
        maximumFileSizeToCacheInBytes: 4_000_000,
        // Cất đủ file xong thì nhận luôn trang đang mở. Không có dòng này thì lần mở đầu tiên mà mất mạng, màn nào chưa mở là không mở được
        clientsClaim: true,
      },
    }),
  ],
  test: { environment: 'node', include: ['tests/**/*.test.{ts,tsx}'], testTimeout: 60_000 },
})
