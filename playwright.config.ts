import { createHash } from 'node:crypto'
import { defineConfig, devices } from '@playwright/test'

// Mỗi thư mục làm việc một cổng riêng: các agent chạy cùng lúc trong worktree khác nhau không thử nhầm bản của nhau
const port = 5200 + (createHash('md5').update(process.cwd()).digest().readUInt16BE(0) % 700)

// Máy cloud của Claude Code có sẵn Chrome nhưng không tải được trình duyệt của Playwright, nên ở đó chỉ chạy Chrome. WebKit chạy trên GitHub
const cloud = process.env.CLAUDE_CODE_REMOTE === 'true',
  phone = { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }

// Hai trình duyệt ở cỡ iPhone. WebKit của Playwright gần Safari nhưng không phải Safari trên iPhone: vẫn phải thử máy thật.
export default defineConfig({
  // Máy của GitHub lúc nhanh lúc chậm, bài đo giờ có khi đỏ oan: cho chạy lại, đỏ ba lần mới là đỏ
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  testDir: 'e2e',
  timeout: 90_000,
  // Người mẫu dựng bằng CPU, không có card đồ họa: máy đang bận việc khác thì một hình có khi mất hơn 5 giây mặc định
  expect: { timeout: 15_000 },
  use: { baseURL: `http://localhost:${port}`, locale: 'vi-VN', trace: 'retain-on-failure' },
  webServer: { command: `npm run dev -- --port ${port} --strictPort`, url: `http://localhost:${port}`, reuseExistingServer: true },
  projects: cloud
    ? [{ name: 'chromium', use: { ...phone, launchOptions: { executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' } } }]
    : [
        { name: 'chromium', use: phone },
        // Ghi vết mà chụp lại cả trang trước mỗi cú chạm thì máy chậm mất gần nửa giây: hai cú chạm đúp cách nhau quá 0,4 giây, bài thử đỏ oan
        { name: 'webkit', use: { ...devices['iPhone 14'], trace: { mode: 'retain-on-failure', snapshots: false } } },
      ],
})
