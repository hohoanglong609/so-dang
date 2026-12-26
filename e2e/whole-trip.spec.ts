// Một buổi chụp trọn vẹn, chỉ bấm như người dùng: từ trang Cảnh trống tới lúc đã chụp một chỗ, rồi sang cảnh thứ hai khi AI hết lượt.
import { expect, type Page, type Route } from '@playwright/test'
import { done, google, KEY, PHOTOS, quota } from './fake-google'
import { atStep, button, cards, dialog, drag, places, stage, steps, still, stored, test } from './scene-page'

const news = (page: Page) => page.locator('.news'),
  rows = (page: Page) => page.locator('.list li'),
  drawn = (page: Page, count: number) => expect(page.locator('.results canvas[data-ready="1"]')).toHaveCount(count, { timeout: 30_000 }),
  choose = async (page: Page) => {
    await button(page, 'Chụp cảnh mới').click()
    await page.getByLabel('Ảnh của chỗ đó').setInputFiles(PHOTOS)
    await expect(page.locator('.cell .num')).toHaveText(['1', '2', '3'], { timeout: 60_000 })
  },
  /** Bài tự chạy tới bước cuối. Chạm từng bước cho nhanh, bước nào cũng phải có câu nói */
  walk = async (page: Page, name: 'Tạo dáng' | 'Cách chụp') => {
    const kind = name === 'Tạo dáng' ? 'pose' : 'shoot'
    await button(page, name).click()
    await atStep(page, `${kind}-0`)
    const count = await steps(page).count()
    expect(count).toBeGreaterThanOrEqual(3)
    for (let i = 1; i < count; i++) {
      await steps(page).nth(i).click()
      await atStep(page, `${kind}-${i}`)
      await expect(page.locator('.say')).not.toBeEmpty()
    }
  }

// Hết lượt là Google trả 429, trình duyệt nào cũng ghi vào bảng điều khiển
test.use({ allowed: [/Failed to load resource/] })
test('trọn một buổi: ba ảnh, chờ AI, đặt chỗ, chỉnh dáng, chỉnh khung, hai bài, chụp xong, rồi cảnh thứ hai lúc AI hết lượt', async ({ page }) => {
  test.slow()
  await page.addInitScript((aiKey) => {
    localStorage['so-dang.cai-dat'] ??= JSON.stringify({ aiKey })
  }, KEY)
  let answer: (r: Route) => Promise<void> = quota,
    give = () => {}
  const seen = new Promise<void>((ok) => (give = ok)),
    calls = await google(page, (r) => answer(r))
  answer = async (r) => {
    await seen
    await done(r)
  }

  // Cảnh thứ nhất, có AI
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
  await choose(page)
  await button(page, 'Gợi ý cho tôi').click()
  await button(page, 'Đồng ý, hỏi AI').click()
  await expect(page.locator('h1')).toHaveText('AI đang xem 3 tấm')
  await expect(button(page, 'Không chờ, gợi ý không cần AI')).toBeVisible()
  give()
  await expect(cards(page)).toHaveCount(5)
  await drawn(page, 5)
  await expect(stage(page)).toHaveAttribute('data-ready', /[1-9]/)

  // Kéo người, rồi hai màn chỉnh: từng thứ một phải còn nguyên tới cuối
  const id = /canh\/([^?]+)/.exec(page.url())![1]!,
    { person } = await places(page, 0, id),
    before = await stored(page, 0, id),
    edited = page.getByRole('heading', { name: /, đã chỉnh$/ })
  await drag(page, person, [person[0] + 40, person[1]])
  await button(page, 'Chỉnh dáng').click()
  await expect(dialog(page)).toBeVisible()
  await button(page, 'Tay').click()
  await button(page, 'Chống hông').click()
  await still(page)
  await button(page, 'Xong').click()
  await expect(dialog(page)).toHaveCount(0)
  await expect(edited).toBeVisible()
  await button(page, 'Chỉnh cách chụp').click()
  await expect(dialog(page)).toBeVisible()
  await button(page, 'Nửa người').click()
  await still(page)
  await button(page, 'Xong').click()
  await expect(dialog(page)).toHaveCount(0)
  await expect(cards(page).first().locator('b')).toHaveText('Nửa người')

  await walk(page, 'Tạo dáng')
  await walk(page, 'Cách chụp')
  await expect(page.getByText('nửa người', { exact: false }).first()).toBeVisible()
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(page).toHaveURL(/hinh=canh$/)
  await button(page, 'Về trang Cảnh').click()
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page)).toContainText('Đã chụp 1 trong 5 chỗ')
  await expect(page.locator('.done i.on')).toHaveCount(1)

  // Cảnh thứ hai ngay sau đó, mọi model đều hết lượt: vẫn có gợi ý, không lẫn thứ gì của cảnh trước
  answer = quota
  await choose(page)
  await button(page, 'Gợi ý cho tôi').click()
  await expect(news(page)).toContainText('AI đang bận hoặc hết lượt miễn phí. Đang gợi ý từ thư viện.', { timeout: 30_000 })
  await expect(cards(page)).toHaveCount(3)
  await drawn(page, 3)
  await expect(edited).toHaveCount(0)
  expect(calls.length).toBeGreaterThan(1)
  await walk(page, 'Cách chụp')
  await button(page, 'Về trang Cảnh').click()
  await expect(rows(page)).toHaveCount(2)

  // Tắt app rồi mở lại: cảnh thứ nhất còn đúng những gì đã sửa
  await page.reload()
  await rows(page).filter({ hasText: 'Đã chụp 1 trong 5 chỗ' }).getByRole('link').click()
  await drawn(page, 5)
  await expect(edited).toBeVisible()
  await expect(cards(page).first().locator('b')).toHaveText('Nửa người')
  await expect(news(page)).toHaveCount(0)
  expect((await stored(page, 0, id)).x).toBeGreaterThan(before.x + 0.03)
})
