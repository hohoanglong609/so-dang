// Cảnh không có AI (hết lượt, mất mạng, chưa có khóa): người dùng tự chỉ chỗ đứng.
import { expect, type Page } from '@playwright/test'
import { button, cards, CROPPED, lowest, onStage, open, ready, stage, stored, test } from './scene-page'

const HINT = 'Chạm vào sàn để dời người tới đó'
/** Biến cảnh mẫu thành cảnh do app tự gợi ý */
const withoutAi = async (page: Page, poseId?: string) => {
  await page.evaluate(async (poseId) => {
    const path = '/src/data/db.ts',
      { db } = await import(/* @vite-ignore */ path)
    await db.scenes.update('mau', { source: 'quy_tac', ...(poseId && { 'shots.0.poseId': poseId }) })
  }, poseId)
  await page.reload()
  await ready(page)
}

test('chạm vào sàn thì người tới đứng ở đó, to nhỏ theo xa gần', async ({ page }) => {
  await open(page)
  await withoutAi(page)
  await expect(page.getByText(HINT)).toBeVisible()
  const before = await stored(page),
    near = await onStage(page, 0.8, 0.97)
  await page.mouse.click(...near)
  await expect.poll(async () => (await stored(page)).x).toBeGreaterThan(before.x + 0.2)
  const after = await stored(page)
  expect(after.y).toBeGreaterThan(before.y)
  expect(after.scale / before.scale).toBeCloseTo((after.y - 0.5) / (before.y - 0.5), 2)
  await expect(page.getByText(HINT)).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // Bàn chân nằm đúng chỗ vừa chạm
  const at = await stage(page).boundingBox(),
    feet = await page.evaluate(async (ratio) => {
      const [engine, db] = ['/src/ve/index.ts', '/src/data/db.ts'],
        ve = await import(/* @vite-ignore */ engine!),
        { getScene } = await import(/* @vite-ignore */ db!),
        scene = await getScene('mau'),
        { x, y, photo: i } = scene.shots[0],
        { width, height } = scene.photos[i],
        [x0, y0, x1, y1] = ve.visibleArea({ id: 'e2e', image: null, width, height, focal35: 26, horizon: 0.5, number: 1 }, ratio)
      return [(x * width - x0) / (x1 - x0), (y * height - y0) / (y1 - y0)]
    }, at!.width / at!.height)
  expect(feet[0]).toBeCloseTo(0.8, 1)
  expect(feet[1]).toBeCloseTo(0.97, 1)
  await page.reload()
  await ready(page)
  expect(await stored(page)).toEqual(after)
})

test('chạm sàn ở sát mép dưới hình: bàn chân duỗi ra trước vẫn nằm trong hình', async ({ page }) => {
  await page.setViewportSize(CROPPED)
  await open(page)
  // Ngồi bệt thì chân duỗi ra trước chỗ đứng một quãng dài
  await withoutAi(page, 'ngoi-bet-om-goi')
  const before = await stored(page),
    at = (await stage(page).boundingBox())!
  await page.mouse.click(at.x + at.width * 0.85, at.y + at.height - 2)
  await expect.poll(async () => (await stored(page)).x).toBeGreaterThan(before.x + 0.1)
  expect(await lowest(page)).toBeGreaterThan(0.95)
  expect(await lowest(page)).toBeLessThan(1.005)
})

test('chạm lên tường thì người đứng yên', async ({ page }) => {
  await open(page)
  await withoutAi(page)
  const before = await stored(page)
  await page.mouse.click(...(await onStage(page, 0.92, 0.12)))
  await page.waitForTimeout(400)
  expect(await stored(page)).toEqual(before)
})

test('không biết nguồn sáng thì chỉ cách thử bằng bàn tay', async ({ page }) => {
  await open(page)
  await withoutAi(page)
  await button(page, 'Cách chụp').click()
  await expect(page.locator('.facts')).toContainText('Giơ bàn tay ra rồi xoay người một vòng')
})

test('chọn món để dựa thì câu dưới tên dáng nói đúng món vừa chọn, tựa lan can thì có câu an toàn', async ({ page }) => {
  await open(page)
  for (const [people, chip, said] of [
    [2, 'Bậc thềm', 'bậc thềm'],
    [3, 'Ghế', 'ghế'],
    [3, 'Cửa sổ', 'cửa sổ'],
    [3, 'Lan can', 'lan can'],
  ] as const) {
    await page.evaluate(async (people) => {
      const path = '/src/data/db.ts',
        { db } = await import(/* @vite-ignore */ path)
      await db.scenes.update('mau', { source: 'quy_tac', people })
    }, people)
    await page.reload()
    await button(page, chip).click()
    // Có dáng đứng đâu cũng được thì không có câu này. Mỗi món phải có ít nhất một dáng thật sự cần nó
    const needs = page.getByText(/^Dáng này cần/),
      found: string[] = []
    for (let i = 0; i < 3; i++) {
      await cards(page).nth(i).click()
      await expect(cards(page).nth(i)).toHaveAttribute('aria-pressed', 'true')
      found.push(...(await needs.allInnerTexts()))
      if (chip !== 'Lan can' || !(await needs.count())) continue
      await button(page, 'Cách chụp').click()
      await expect(page.getByText('Không ngồi hay trèo lên lan can, không tì mạnh.')).toBeVisible()
      await button(page, 'Chọn chỗ').click()
    }
    expect(new Set(found), `${people} người, ${chip}`).toEqual(new Set([`Dáng này cần ${said}. Chỗ này có ${said} thì kéo người tới, không thì đổi dáng.`]))
  }
})

test('cảnh đã có AI đặt người thì chạm sàn không làm mất chỗ đó', async ({ page }) => {
  await open(page)
  const before = await stored(page)
  await page.mouse.click(...(await onStage(page, 0.9, 0.97)))
  await page.waitForTimeout(400)
  await expect(page.getByText(HINT)).toHaveCount(0)
  expect(await stored(page)).toEqual(before)
})
