// CPU chậm 4 lần: đo khoảng hở dài nhất giữa hai khung hình và các việc giữ máy quá 50 ms
import { test, type Page } from '@playwright/test'
import { writeFileSync } from 'node:fs'
test.use({ viewport: { width: 390, height: 844 } })
test.setTimeout(400_000)
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true })
const rows: any[] = []
const begin = (page: Page) => page.evaluate(() => {
  const w = window as any; w.G = []; w.T = []; w.on = true; let last = performance.now()
  w.O?.disconnect(); w.O = new PerformanceObserver((l) => l.getEntries().forEach((e) => w.T.push(Math.round(e.duration)))); w.O.observe({ entryTypes: ['longtask'] })
  const t00 = last; w.B = []; const f = () => { const n = performance.now(), cv = document.querySelector('.stage canvas') as any, st = cv?.dataset.step; if (st !== w.S) { w.S = st; w.SA = n } if (n - last > 100) w.B.push(Math.round(n - last) + '@' + Math.round(last - t00) + (st ? '(' + st + '+' + Math.round(last - w.SA) + ')' : '')); w.G.push(n - last); last = n; if (w.on) requestAnimationFrame(f) }; requestAnimationFrame(f)
})
const end = async (page: Page, name: string) => {
  const r = await page.evaluate(() => { const w = window as any; w.on = false; w.O.takeRecords().forEach((e: any) => w.T.push(Math.round(e.duration))); const g = w.G.slice(1).sort((a: number, b: number) => b - a); return { frames: g.length, max: Math.round(g[0]), top: g.slice(0, 5).map(Math.round), median: Math.round(g[g.length >> 1]), bad: w.B, long: w.T.sort((a: number, b: number) => b - a).slice(0, 5) } })
  rows.push({ name, ...r })
}
const wiggle = async (page: Page, x: number, y: number, ms = 2500, r = 40) => {
  await page.mouse.move(x, y); await page.mouse.down(); const t0 = Date.now()
  for (let i = 0; Date.now() - t0 < ms; i++) { await page.mouse.move(x + Math.sin(i / 7) * r, y + Math.cos(i / 9) * r * 0.6 - r * 0.6); await page.waitForTimeout(8) }
  await page.mouse.up()
}
test('speed', async ({ page }) => {
  await page.goto('/#/canh/mau?cho=3&hinh=canh')
  await page.locator('.results canvas[data-ready="1"]').nth(4).waitFor(); await page.waitForTimeout(1500)
  const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const c = (await page.locator('.stage canvas').boundingBox())!
  await begin(page); await wiggle(page, c.x + c.width * 0.27, c.y + c.height * 0.6); await end(page, 'kéo người trên ảnh')
  await begin(page); await page.waitForTimeout(1500); await end(page, 'sau khi thả người (vẽ lại thẻ)')
  await begin(page); await button(page, 'Tạo dáng').click(); await page.locator('.stage canvas[data-step="pose-5"]').waitFor({ timeout: 60000 }); await page.waitForTimeout(4000); await end(page, 'mở và chạy trọn bài tạo dáng')
  await begin(page); await button(page, 'Cách chụp').click(); await page.locator('.stage canvas[data-step="shoot-5"]').waitFor({ timeout: 90000 }); await page.waitForTimeout(4000); await end(page, 'mở và chạy trọn bài cách chụp')
  await begin(page); await button(page, 'Tạo dáng').click(); await page.waitForTimeout(1000); await wiggle(page, 200, 250); await end(page, 'xoay người mẫu trong bài')
  await button(page, 'Chọn chỗ').click(); await page.waitForTimeout(1500)
  await begin(page); await button(page, 'Chỉnh dáng').click(); await page.waitForSelector('.board canvas[data-state="fine"]'); await end(page, 'mở màn chỉnh dáng')
  await button(page, 'Tay').click(); await page.waitForTimeout(3000)
  const hand = await page.evaluate(() => 0); void hand
  const b = (await page.locator('.board canvas').boundingBox())!
  await begin(page); await wiggle(page, b.x + 127, b.y + b.height * 0.31); await end(page, 'kéo tay')
  await begin(page); await page.waitForTimeout(2500); await end(page, 'sau khi thả tay (vẽ kỹ)')
  await begin(page); await wiggle(page, b.x + 164, b.y + b.height * 0.79); await end(page, 'kéo chân'); await page.waitForTimeout(2500)
  await begin(page); await wiggle(page, b.x + 30, b.y + b.height * 0.5); await end(page, 'kéo nền xoay người')
  await page.waitForTimeout(1500); await button(page, 'Xoay 3D').click(); await page.waitForTimeout(3000)
  await begin(page); await wiggle(page, b.x + 30, b.y + b.height * 0.4); await end(page, 'xoay sân 3D')
  await begin(page); await button(page, 'Xong').click(); await page.waitForTimeout(2500); await end(page, 'bấm Xong, về Chọn chỗ, vẽ lại')
  await begin(page); await button(page, 'Chỉnh cách chụp').click(); await page.waitForSelector('.board canvas[data-state="fine"]'); await end(page, 'mở màn chỉnh cách chụp')
  await begin(page); await wiggle(page, b.x + 195, b.y + 250); await end(page, 'kéo khung')
  await button(page, 'Chỗ đứng').click(); await page.waitForTimeout(1500)
  await begin(page); await wiggle(page, b.x + 185, b.y + b.height * 0.63); await end(page, 'kéo người chụp trong sa bàn')
  await button(page, 'Xong').click(); await page.waitForTimeout(1500)
  await begin(page); await button(page, 'Đổi dáng').click(); await page.waitForTimeout(6000); await end(page, 'mở dải đổi dáng, 21 dáng')
  await page.locator('.strip').evaluate((e) => (e.scrollLeft = 0)); await page.waitForTimeout(500)
  await begin(page); await page.locator('.strip button').nth(2).click(); await page.waitForTimeout(3000); await end(page, 'chọn dáng khác')
  writeFileSync('bao-cao/dot-1/do-khung.txt', rows.map((r) => `${r.name.padEnd(36)} khung ${String(r.frames).padStart(4)}  giữa ${String(r.median).padStart(3)} ms  dài nhất ${JSON.stringify(r.top)}  việc dài ${JSON.stringify(r.long)}\n      ${r.bad.join('  ')}`).join('\n'))
})
