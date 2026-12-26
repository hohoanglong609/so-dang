// Bản build thật, đặt trong thư mục con như GitHub Pages: bản dev không có phần giữ file cho lúc mất mạng.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import type { Page } from '@playwright/test'

const KINDS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
}
export interface BuiltApp {
  home: string
  /** Ngắt mạng: máy chủ cắt mọi đường gọi tới */
  offline: boolean
  /** Những file app còn phải hỏi ra mạng lúc đã ngắt */
  missed: string[]
  close(): void
}
export async function serveBuilt(): Promise<BuiltApp> {
  const dir = mkdtempSync(join(tmpdir(), 'so-dang-'))
  // Hai file bài thử đóng gói cùng lúc thì Vite chặn cái sau. Mỗi bên có thư mục riêng nên không giẫm lên nhau
  execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', dir, '--emptyOutDir', '--logLevel', 'error', '--bypass-lock'])
  const server = createServer((req, res) => {
    const name = new URL(req.url!, 'http://localhost').pathname.replace('/so-dang/', '') || 'index.html'
    if (app.offline) return void (app.missed.push(name), req.socket.destroy())
    try {
      const body = readFileSync(join(dir, name))
      res.writeHead(200, { 'content-type': KINDS[extname(name)] ?? 'application/octet-stream' }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise<void>((done) => server.listen(0, () => done()))
  const app: BuiltApp = {
    home: `http://localhost:${(server.address() as AddressInfo).port}/so-dang/`,
    offline: false,
    missed: [],
    close() {
      server.closeAllConnections()
      server.close()
      rmSync(dir, { recursive: true, force: true })
    },
  }
  return app
}
/** Mở app lần đầu và đợi máy giữ xong đủ file */
export async function firstOpen(page: Page, app: BuiltApp): Promise<void> {
  await page.goto(app.home)
  await page.evaluate(() => navigator.serviceWorker.ready.then((ready) => ready.update()).then(() => undefined))
  // Cất xong rồi, chừng vài mili giây sau phần giữ file mới nắm trang này. Tắt mạng trúng khúc đó thì màn chưa mở phải hỏi ra mạng.
  // Phần giữ file không nắm trang thì cứ đi tiếp: bài phải đỏ ở đúng chỗ người dùng gặp
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 3000 }).catch(() => undefined)
}
