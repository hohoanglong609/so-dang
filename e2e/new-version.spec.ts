// App đã mở một lần thì iPhone giữ nguyên bản đó trong máy. Có bản mới thì màn đầu phải mời tải, và mất mạng vẫn mở được.
// Chạy trên bản build thật, đặt trong thư mục con như GitHub Pages: bản dev không có phần giữ file.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { expect, type Page } from '@playwright/test'
import { atStep, button, ready, test } from './scene-page'

const KINDS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
}
let dir: string, server: Server, home: string
/** Trang web đang có bản nào, và có mạng hay không */
let site: 'cu' | 'moi' | 'mat-mang'
/** Những file app còn phải hỏi ra mạng lúc mất mạng */
let missed: string[]

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'so-dang-'))
  execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', dir, '--emptyOutDir', '--logLevel', 'error'])
  server = createServer((req, res) => {
    const name = new URL(req.url!, 'http://localhost').pathname.replace('/so-dang/', '') || 'index.html'
    if (site === 'mat-mang') return void (missed.push(name), req.socket.destroy())
    try {
      let body: Buffer | string = readFileSync(join(dir, name))
      if (site === 'moi' && name === 'index.html') body = body.toString().replace('<title>Sổ Dáng</title>', '<title>Bản mới</title>')
      if (site === 'moi' && name === 'sw.js') body = body.toString().replace(/("index\.html",revision:)"\w+"/, '$1"ban-moi"')
      res.writeHead(200, { 'content-type': KINDS[extname(name)] ?? 'application/octet-stream' }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise<void>((done) => server.listen(0, () => done()))
  home = `http://localhost:${(server.address() as AddressInfo).port}/so-dang/`
})
test.afterAll(() => {
  server?.closeAllConnections()
  server?.close()
  rmSync(dir, { recursive: true, force: true })
})
test.beforeEach(() => {
  site = 'cu'
  missed = []
})

/** Đợi máy giữ xong đủ file và hỏi xong bản mới. Đang hỏi dở mà hỏi nữa thì trình duyệt gộp làm một, bài thử sẽ đỏ oan */
const settled = (page: Page) => page.evaluate(() => navigator.serviceWorker.ready.then((app) => app.update()).then(() => undefined))
const firstOpen = async (page: Page) => {
  await page.goto(home)
  await expect(page).toHaveTitle('Sổ Dáng')
  await settled(page)
}

test('có bản mới thì màn đầu mời tải, không tự nạp lại, bấm mới đổi', async ({ page }) => {
  await firstOpen(page)
  await page.reload()
  await expect(button(page, 'Tải bản mới')).toHaveCount(0)
  site = 'moi'
  await page.reload()
  await expect(button(page, 'Tải bản mới')).toBeVisible()
  await expect(page).toHaveTitle('Sổ Dáng')
  await button(page, 'Tải bản mới').click()
  await expect(page).toHaveTitle('Bản mới')
  await expect(button(page, 'Tải bản mới')).toHaveCount(0)
})

// iPhone giữ app nằm chờ, mở lại không nạp lại trang. Ở lần mở đầu tiên bản mới tự thay bản cũ mà không chờ ai, nên phải thử riêng
for (const [when, again] of [
  ['lần mở đầu tiên', false],
  ['những lần sau', true],
] as const)
  test(`app nằm chờ rồi mở lại thì thấy bản mới, bấm được ngay: ${when}`, async ({ page }) => {
    await firstOpen(page)
    if (again) await page.reload()
    await settled(page)
    site = 'moi'
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await button(page, 'Tải bản mới').click()
    await expect(page).toHaveTitle('Bản mới')
  })

test('đang xem bài thì không chen vào, về màn đầu mới mời tải', async ({ page }) => {
  await firstOpen(page)
  await page.getByRole('link', { name: 'Góc máy, nắng và chiều sâu' }).click()
  await atStep(page, 'shoot-1')
  site = 'moi'
  await button(page, 'Về trang Cảnh').click()
  await expect(button(page, 'Tải bản mới')).toBeVisible()
  await page.goBack()
  await atStep(page, 'shoot-1')
  await expect(button(page, 'Tải bản mới')).toHaveCount(0)
})

test.describe('mất mạng', () => {
  // Một mẫu duy nhất: mảng từ hai phần tử trở lên bị Playwright hiểu là [giá trị, tùy chọn]
  test.use({ allowed: [/Failed to load resource|network connection was lost|sw\.js/] })
  test('vẫn mở được app và xem được bài của cảnh mẫu', async ({ page }) => {
    await firstOpen(page)
    site = 'mat-mang'
    await page.reload()
    await page.getByRole('link', { name: 'Góc máy, nắng và chiều sâu' }).click()
    await atStep(page, 'shoot-1')
    await button(page, 'Chọn chỗ').click()
    await ready(page)
    // Chỉ còn câu hỏi "có bản mới chưa" là đi ra mạng
    expect(missed.filter((name) => name !== 'sw.js')).toEqual([])
  })
})
