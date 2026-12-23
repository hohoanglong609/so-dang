import { expect, test, type Page } from '@playwright/test'

/** Số màu khác nhau trên canvas, lấy mẫu 40 x 40. Canvas trống thì chỉ có một màu */
const colours = (page: Page) =>
  page.evaluate(() => {
    const c = document.querySelector('canvas')!,
      t = document.createElement('canvas')
    t.width = t.height = 40
    const x = t.getContext('2d')!
    x.drawImage(c, 0, 0, 40, 40)
    const d = x.getImageData(0, 0, 40, 40).data,
      s = new Set<number>()
    for (let i = 0; i < d.length; i += 4) s.add((d[i]! >> 3) * 4096 + (d[i + 1]! >> 3) * 64 + (d[i + 2]! >> 3))
    return s.size
  })

test('bộ máy vẽ chạy trong app: ba hình, từng bước', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto('/#/thu/ve')
  await page.waitForSelector('canvas[data-ready="spots-0"]')
  expect(await colours(page)).toBeGreaterThan(200)
  for (const [tab, view, steps] of [
    ['Tạo dáng', 'pose', 6],
    ['Cách chụp', 'shoot', 6],
  ] as const) {
    await page.getByRole('button', { name: tab }).click()
    for (let i = 0; i < steps; i++) {
      await page.getByRole('slider', { name: /^Bước/ }).fill(String(i))
      await page.waitForSelector(`canvas[data-ready="${view}-${i}"]`)
      expect(await colours(page), `${view} ${i}`).toBeGreaterThan(40)
    }
    await page.getByRole('slider', { name: /^Bước/ }).fill('0')
  }
  expect(errors).toEqual([])
})
