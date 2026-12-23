import { createHash } from 'node:crypto'
import { defineConfig, devices } from '@playwright/test'

// Mỗi thư mục làm việc một cổng riêng: các agent chạy cùng lúc trong worktree khác nhau không thử nhầm bản của nhau
const port = 5200 + (createHash('md5').update(process.cwd()).digest().readUInt16BE(0) % 700)

// Hai trình duyệt ở cỡ iPhone. WebKit của Playwright gần Safari nhưng không phải Safari trên iPhone: vẫn phải thử máy thật.
export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  // Người mẫu dựng bằng CPU, không có card đồ họa: máy đang bận việc khác thì một hình có khi mất hơn 5 giây mặc định
  expect: { timeout: 15_000 },
  use: { baseURL: `http://localhost:${port}`, locale: 'vi-VN', trace: 'retain-on-failure' },
  webServer: { command: `npm run dev -- --port ${port} --strictPort`, url: `http://localhost:${port}`, reuseExistingServer: true },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true } },
    { name: 'webkit', use: { ...devices['iPhone 14'] } },
  ],
})
