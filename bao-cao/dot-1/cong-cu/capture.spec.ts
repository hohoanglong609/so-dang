// Chụp mọi màn, mọi trạng thái cho báo cáo và ghép cạnh mẫu
import { test, expect, type Page } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const OUT = 'bao-cao/dot-1', BARS = ':root{--top:47px;--bottom:26px}'
mkdirSync(`${OUT}/man`, { recursive: true }); mkdirSync(`${OUT}/ghep`, { recursive: true })
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true })
test.use({ viewport: { width: 390, height: 844 } })
test.setTimeout(600_000)
const start = async (page: Page, url: string) => {
  await page.goto('about:blank'); await page.goto(url); await page.addStyleTag({ content: BARS })
}
const scene = async (page: Page, cho: number, hinh = 'canh') => {
  await start(page, `/#/canh/mau?cho=${cho}&hinh=${hinh}`)
  await expect(page.locator('.stage canvas')).toHaveAttribute(hinh === 'canh' ? 'data-ready' : 'data-step', /./)
  if (hinh === 'canh') await expect(page.locator('.results canvas[data-ready="1"]')).toHaveCount(5)
  await page.waitForTimeout(600)
}
const still = (page: Page) => page.waitForSelector('.board canvas[data-state="fine"]')
const shot = async (page: Page, name: string) => { writeFileSync(`${OUT}/man/${name}.jpg`, await page.screenshot({ type: 'jpeg', quality: 82, scale: 'css' })); return page.screenshot({ type: 'jpeg', quality: 90 }) }
const beside = async (page: Page, mine: Buffer, mock: string) => {
  const p = await page.context().newPage()
  const url = await p.evaluate(async ([a, b]) => {
    const load = async (u: string) => { const i = new Image(); i.src = u; await i.decode(); return i }
    const [A, B] = [await load(a!), await load(b!)], c = document.createElement('canvas'); c.width = A.width + B.width + 40; c.height = A.height + 60
    const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#111'; x.font = '600 30px sans-serif'
    x.fillText('Mẫu', 20, 42); x.fillText('App', B.width + 60, 42); x.drawImage(B, 0, 60); x.drawImage(A, B.width + 40, 60)
    return c.toDataURL('image/jpeg', 0.85)
  }, [mine, readFileSync(`mau/man-hinh/${mock}.jpg`)].map((b) => 'data:image/jpeg;base64,' + b.toString('base64')))
  writeFileSync(`${OUT}/ghep/${mock}.jpg`, Buffer.from(url.split(',')[1]!, 'base64')); await p.close()
}
const row = async (page: Page, i: number, wait = 3200) => { await page.locator('.steps button').nth(i).click(); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(wait) }

test('man chinh', async ({ page }) => {
  await start(page, '/'); await page.waitForTimeout(500); await shot(page, '01-trang-dau')
  // Chọn chỗ
  for (const n of [1, 2, 3, 4, 5]) {
    await scene(page, n)
    const s = await shot(page, `02-chon-cho-${n}`)
    if (n === 3) {
      // Mẫu: dải thẻ đứng ở đầu, thẻ 1 đã chụp
      await page.evaluate(async () => { const m = await import('/src/data/db.ts' as string); await m.markDone('mau', 'mau-1') })
      await scene(page, 3)
      await page.locator('.results').evaluate((e) => e.scrollTo({ left: 0, behavior: 'instant' as ScrollBehavior }))
      await page.waitForTimeout(300)
      await beside(page, await shot(page, '02-chon-cho-3-da-chup-cho-1'), '05-chon-cho')
    }
    void s
  }
  await scene(page, 3)
  await button(page, 'Đổi dáng').click(); await expect(page.locator('.strip canvas[data-ready="1"]').nth(3)).toBeAttached(); await page.waitForTimeout(3000)
  await button(page, 'Đổi dáng').scrollIntoViewIfNeeded(); await page.evaluate(() => scrollTo(0, 9999)); await page.waitForTimeout(400)
  await shot(page, '03-doi-dang')
  await page.locator('.strip button').first().click(); await page.waitForTimeout(2500); await page.evaluate(() => scrollTo(0, 260)); await page.waitForTimeout(300)
  await shot(page, '03-doi-dang-can-do')
  await button(page, 'Xóa cảnh').click(); await page.evaluate(() => scrollTo(0, 9999)); await page.waitForTimeout(300); await shot(page, '04-hoi-xoa-canh')
  await page.evaluate(async () => { const m = await import('/src/data/db.ts' as string); await m.deleteScene('mau') })
  await start(page, '/#/canh/khong-co'); await page.waitForTimeout(600); await shot(page, '05-khong-thay-canh')
  await start(page, '/'); await scene(page, 5)
  await page.evaluate(async () => { const m = await import('/src/data/db.ts' as string); await m.updateShot('mau', 'mau-5', { doubtful: true }) })
  await scene(page, 5); await page.evaluate(() => scrollTo(0, 200)); await page.waitForTimeout(300); await shot(page, '06-co-nguoi-dang-ngo')
})
test('hai bai', async ({ page }) => {
  await scene(page, 3)
  for (const [hinh, name] of [['dang', '07-tao-dang'], ['chup', '08-cach-chup']] as const) {
    await scene(page, 3, hinh)
    const n = await page.locator('.steps button').count()
    for (let i = 0; i < n; i++) {
      await row(page, i, i === n - 1 ? 4500 : hinh === 'dang' ? (i ? 1750 : 2700) : 2950)
      const s = await shot(page, `${name}-buoc-${i}`)
      if (hinh === 'dang' && i === 4) await beside(page, s, '06-tao-dang')
      if (hinh === 'chup' && i === 1) await beside(page, s, '07-cach-chup')
      if (hinh === 'chup' && i === 3) await beside(page, s, '08-canh-khung')
    }
    await page.evaluate(() => scrollTo(0, 9999)); await page.waitForTimeout(400); await shot(page, `${name}-cuoi-trang`)
  }
  for (const n of [1, 2, 4, 5]) for (const [hinh, name] of [['dang', '07-tao-dang'], ['chup', '08-cach-chup']] as const) {
    await scene(page, n, hinh); await row(page, (await page.locator('.steps button').count()) - 1, 5000); await shot(page, `${name}-cho-${n}-buoc-cuoi`)
  }
  // Đặt người sang Trái, và cảnh báo
  await scene(page, 3, 'chup'); await page.getByRole('group', { name: 'Đặt người ở' }).getByRole('button', { name: 'Trái' }).click(); await page.waitForTimeout(3500); await shot(page, '09-dat-nguoi-ben-trai')
  await page.evaluate(async () => { const m = await import('/src/data/db.ts' as string); const s = await m.getScene('mau'); await m.updateShot('mau', 'mau-1', { y: 1.1, scale: 0.4 }); void s })
  await scene(page, 1, 'chup'); await page.waitForTimeout(3000); await shot(page, '10-canh-bao-anh-chua-du-rong')
  await page.evaluate(async () => { const m = await import('/src/data/db.ts' as string); await m.updateShot('mau', 'mau-2', { poseId: 'vin-lan-can-nhin-xa' }) })
  await scene(page, 2, 'dang'); await page.waitForTimeout(3000); await shot(page, '10-canh-bao-lan-can')
})
test('chinh', async ({ page }) => {
  await scene(page, 3)
  await button(page, 'Chỉnh dáng').click(); await still(page); await page.waitForTimeout(300); await shot(page, '12-chinh-dang-moi-mo')
  await button(page, 'Tay').click(); await page.waitForTimeout(300)
  if (process.env.HAI_TAY === '1') { await page.getByRole('button', { name: /^Tay/ }).click(); await page.waitForTimeout(300) }
  await button(page, 'Chống hông').click(); await page.waitForTimeout(400); await still(page); await page.waitForTimeout(600)
  await beside(page, await shot(page, '12-chinh-dang-tay-chong-hong'), '12-chinh-dang')
  await button(page, 'Xoay 3D').click(); await page.waitForTimeout(800); await still(page)
  const b = (await page.locator('.board canvas').boundingBox())!
  await shot(page, '13-chinh-dang-3d-moi-mo')
  await page.mouse.move(b.x + 40, b.y + 200); await page.mouse.down(); for (let i = 1; i <= 10; i++) await page.mouse.move(b.x + 40 + i * 4, b.y + 200); await page.mouse.up()
  await page.waitForTimeout(4500); await still(page); await beside(page, await shot(page, '13-chinh-dang-3d-da-xoay'), '13-chinh-dang-3d')
  await button(page, 'Hủy').click(); await page.waitForTimeout(300); await shot(page, '13-chinh-dang-hoi-huy')
  await button(page, 'Xong').click(); await expect(page.getByRole('dialog')).toHaveCount(0); await page.waitForTimeout(1500); await shot(page, '02-chon-cho-3-da-chinh')
  await button(page, 'Chỉnh cách chụp').click(); await still(page); await page.waitForTimeout(300); await shot(page, '14-chinh-khung-moi-mo')
  for (const n of ['Toàn thân', 'Trái', 'Hông', '1x']) { await button(page, n).click(); await page.waitForTimeout(300) }
  await still(page); await page.waitForTimeout(500); await beside(page, await shot(page, '14-chinh-khung-toan-than-trai'), '14-chinh-khung')
  await button(page, 'Chỗ đứng').click(); await page.waitForTimeout(6500); await still(page); await beside(page, await shot(page, '15-chinh-cho-dung'), '15-chinh-cho-dung')
  await button(page, 'Về gốc').or(page.getByRole('button', { name: /về như app gợi ý/ })).first().click(); await page.waitForTimeout(500); await still(page); await shot(page, '15-chinh-ve-goc')
})
test('ai', async ({ page }) => {
  await start(page, '/#/thu/ai'); await page.waitForTimeout(600); await shot(page, '16-cham-ai-trong')
  await button(page, 'Hỏi AI').click(); await page.waitForTimeout(300); await shot(page, '16-cham-ai-chua-co-anh')
  await page.locator('input[type=file]').setInputFiles([1, 2, 3].map((n) => ({ name: `${n}.jpg`, mimeType: 'image/jpeg', buffer: readFileSync(`public/canh-mau/pho-${n}.jpg`) })))
  await expect(page.locator('.cell')).toHaveCount(3); await page.waitForTimeout(400); await shot(page, '16-cham-ai-co-anh')
  await button(page, 'Dùng kết quả mẫu').click(); await expect(page.getByText(/Đúng chỗ/).first()).toBeVisible({ timeout: 30000 }); await page.waitForTimeout(2500); await shot(page, '17-cham-ai-ket-qua')
  const h = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
  for (let y = 700, i = 2; y < h + 700; y += 700, i++) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(500); await shot(page, `17-cham-ai-ket-qua-${i}`) }
})
/** Mọi lần ghi vào máy đều hỏng, như khi máy đầy */
const full = (page: Page) => page.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new DOMException('Hết chỗ', 'QuotaExceededError') } })
test('su co', async ({ page }) => {
  await page.route(/canh-mau.*\.jpg/, (r) => r.abort())
  await start(page, '/#/canh/mau?cho=1&hinh=canh'); await expect(page.locator('h1')).toBeVisible(); await shot(page, '11-mat-mang-canh-mau')
  await page.unroute(/canh-mau.*\.jpg/)
  await page.route(/SceneScreen/, (r) => r.abort())
  await start(page, '/#/canh/mau?cho=1&hinh=canh'); await expect(page.locator('h1')).toBeVisible(); await shot(page, '11-mat-mang-khong-mo-duoc-man')
  await page.unroute(/SceneScreen/)
  await start(page, '/'); await full(page); await page.getByRole('link', { name: 'Xem thử với cảnh mẫu' }).click(); await expect(page.locator('h1')).toContainText('Không lưu được'); await shot(page, '11-may-day-canh-mau')
  await scene(page, 1); await full(page); await page.locator('.stage canvas').press('ArrowRight'); await expect(page.getByText(/Chưa lưu được/)).toBeVisible(); await page.waitForTimeout(600); await page.evaluate(() => scrollTo(0, 9999)); await page.waitForTimeout(300); await shot(page, '11-chua-luu-duoc')
  await scene(page, 1)
  await page.evaluate(async () => { const { db } = await import('/src/data/db.ts' as string); const s = await db.scenes.get('mau'); s.photos[1].blob = { bytes: new ArrayBuffer(9), type: 'image/jpeg' }; await db.scenes.put(s) })
  await start(page, '/#/canh/mau?cho=3&hinh=canh'); await expect(page.getByText(/Không mở được tấm ảnh này/)).toBeVisible(); await page.waitForTimeout(1500); await page.evaluate(() => scrollTo(0, 9999)); await page.waitForTimeout(300); await shot(page, '11-anh-hong')
})
