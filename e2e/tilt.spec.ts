// iPhone ghi máy nghiêng bao nhiêu vào ảnh: chụp ngửa máy thì người mẫu vẫn đứng dưới đất, đúng cỡ, có AI hay không.
// Ảnh ở đây là ảnh mẫu của app, chèn thêm ghi chú dựng bằng tay. Google luôn là giả.
import { expect, type Page } from '@playwright/test'
import { done, google, KEY, PHOTOS } from './fake-google'
import { button, cards, test } from './scene-page'
import { lean, pull, withNote } from '../tests/apple-note'

const UP = 'Tấm này không thấy mặt sàn, chụp thẳng hơn sẽ chuẩn hơn',
  DOWN = 'Tấm này chỉ thấy mặt sàn, chụp thẳng hơn sẽ chuẩn hơn',
  WIDE = 'Tấm này chụp 0,5x, chụp lại ở 1x sẽ chuẩn hơn'
/** Tấm thứ i của cảnh mẫu, chụp lúc máy ngửa chừng này độ */
const tilted = (i: number, deg: number, focal = 24) => ({ ...PHOTOS[i]!, buffer: Buffer.from(withNote(PHOTOS[i]!.buffer, pull(lean(deg)), focal)) })
const choose = async (page: Page, files: typeof PHOTOS) => {
  await page.goto('/#/canh/moi')
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles(files)
  await expect(page.locator('.shots .cell:not(.empty)')).toHaveCount(files.length)
  await expect(page.locator('.cell[aria-busy="true"]')).toHaveCount(0, { timeout: 60_000 })
}
const inScene = (page: Page) => expect(cards(page).first()).toBeVisible({ timeout: 30_000 })
/** Cảnh đang mở, như đang nằm trong máy */
const inStore = (page: Page): Promise<{ photos: { horizon: number; level?: true }[]; shots: { photo: number; y: number; scale: number }[]; source: string }> =>
  page.evaluate(async () => {
    const path = '/src/data/db.ts',
      { getScene } = await import(/* @vite-ignore */ path),
      { photos, shots, source } = await getScene(location.hash.split(/[/?]/)[2])
    return { photos: photos.map(({ horizon, level }: { horizon: number; level?: true }) => ({ horizon, level })), shots, source }
  })

test('không có AI: tấm ngửa máy thì người đứng ở đáy ảnh, đúng cỡ, tấm thường thì như cũ', async ({ page }) => {
  await choose(page, [tilted(0, 25), PHOTOS[1]!])
  await button(page, 'Gợi ý cho tôi').click()
  await inScene(page)
  const { photos, shots } = await inStore(page),
    far = shots.filter((q) => q.photo === 0),
    near = shots.filter((q) => q.photo === 1)
  expect(photos[0]!.horizon).toBeCloseTo(0.823, 2)
  expect(photos[0]!.level).toBe(true)
  expect(photos[1]).toEqual({ horizon: 0.5, level: undefined })
  expect(far.length).toBeGreaterThan(0)
  expect(near.length).toBeGreaterThan(0)
  // Người cao 1,62 m
  for (const q of far) expect([q.y > 0.9, q.scale * 1.62 < 1 / 6]).toEqual([true, true])
  for (const q of near) expect(q.scale * 1.62).toBeGreaterThan(0.3)
  // Ngửa máy là để lấy thứ cao phía sau, nên bài chụp giữ trọn nó
  await expect(cards(page).first()).toContainText('Toàn thân')
  await button(page, 'Cách chụp').click()
  await expect(page.getByText('Bố cục: lấy trọn phía sau')).toBeVisible()
  await expect(page.getByText('Canh cho thấy trọn cảnh phía sau').first()).toBeVisible()
})

test('AI trả lời: số đo thắng số AI đoán, tải lại trang, hỏi lại vẫn còn', async ({ page }) => {
  await page.addInitScript((aiKey) => {
    localStorage['so-dang.cai-dat'] ??= JSON.stringify({ aiKey, aiConsentAt: '2026-12-24T00:00:00.000Z' })
  }, KEY)
  await google(page, done)
  await choose(page, [tilted(0, 8), PHOTOS[1]!, PHOTOS[2]!])
  await button(page, 'Gợi ý cho tôi').click()
  await inScene(page)
  const first = await inStore(page)
  expect(first.source).toBe('ai')
  expect(first.photos[0]!.level).toBe(true)
  expect(first.photos[0]!.horizon).toBeCloseTo(0.597, 2)
  expect(first.photos[1]!.level).toBeUndefined()
  await page.reload()
  await inScene(page)
  expect((await inStore(page)).photos).toEqual(first.photos)
})

test('nghiêng quá thì nhắc đúng tấm, vẫn cho dùng, chữ không tràn', async ({ page }) => {
  await choose(page, [tilted(0, 35), tilted(1, -40), tilted(2, 28, 13), tilted(0, 6, 13), PHOTOS[1]!])
  const said = page.locator('.shots li')
  await expect(said.nth(0)).toContainText(UP)
  await expect(said.nth(1)).toContainText(DOWN)
  // 0,5x lấy được nhiều mặt sàn hơn nên nghiêng nhiều vẫn còn thấy sàn
  await expect(said.nth(2)).toContainText(WIDE)
  await expect(said.nth(3)).toContainText(WIDE)
  await expect(page.getByText(UP)).toHaveCount(1)
  await expect(page.getByText(DOWN)).toHaveCount(1)
  await expect(said.nth(4)).not.toContainText('Tấm này')
  for (const width of [360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), String(width)).toBeLessThanOrEqual(0)
    for (const i of [0, 1, 2]) expect(await said.nth(i).evaluate((li) => [...li.querySelectorAll('span')].every((s) => s.scrollWidth <= li.clientWidth + 1)), `${width}, ô ${i}`).toBe(true)
  }
  await button(page, 'Gợi ý cho tôi').click()
  await inScene(page)
})
