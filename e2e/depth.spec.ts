// Cảnh mẫu thứ hai: sáu cách tạo chiều sâu và một góc máy thấp. Đi hết từng bước của cả bảy bài, chỉnh, kéo người đi chỗ khác.
import { expect, type Page } from '@playwright/test'
import { atStep, button, cards, dialog, ready, say, stage, steps, test } from './scene-page'

const LESSONS = ['Kéo nền lại gần', 'Đường dẫn vào người', 'Khung trong khung', 'Tiền cảnh che góc', 'Tách khỏi nền', 'Góc máy thấp', 'Soi bóng nước']
const title = (page: Page) => page.getByRole('heading', { name: /^Bố cục: / }),
  called = (name: string) => `Bố cục: ${name.toLowerCase()}`
const open = async (page: Page, cho: number, hinh: 'canh' | 'chup') => {
  await page.goto(`/#/canh/mau-sau?cho=${cho}&hinh=${hinh}`)
  if (hinh === 'canh') await expect(stage(page)).toHaveAttribute('data-ready', /[12]/)
  else await atStep(page, 'shoot-0')
}
/** Hình trên canvas thu còn 16 × 20 ô, để biết hai hình có khác nhau thật không */
const glance = (page: Page) =>
  stage(page).evaluate((c: HTMLCanvasElement) => {
    const s = document.createElement('canvas')
    s.width = 16
    s.height = 20
    const x = s.getContext('2d')!
    x.imageSmoothingQuality = 'high'
    x.drawImage(c, 0, 0, 16, 20)
    return [...x.getImageData(0, 0, 16, 20).data]
  })
const apart = (a: number[], b: number[]) => a.reduce((n, v, i) => n + Math.abs(v - b[i]!), 0) / a.length

test('màn Kiểm tra máy mở được cảnh góc máy, đủ bảy chỗ trên bốn tấm', async ({ page }) => {
  await page.goto('/#/cai-dat/may')
  await page.getByRole('link', { name: 'Góc máy, nắng và chiều sâu' }).click()
  await atStep(page, 'shoot-0')
  await expect(title(page)).toHaveText(called(LESSONS[0]!))
  await button(page, 'Chọn chỗ').click()
  await expect(cards(page)).toHaveCount(7)
  await expect(cards(page).locator('span')).toHaveText(['Tấm 1', 'Tấm 1', 'Tấm 2', 'Tấm 3', 'Tấm 3', 'Tấm 4', 'Tấm 4'])
  await expect(page.locator('.results canvas[data-ready="1"]')).toHaveCount(7)
  await button(page, 'Về trang Cảnh').click()
  // Cảnh mẫu không nằm trong danh sách cảnh của người dùng
  await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
  await expect(page.getByText('Cảnh gần đây')).toHaveCount(0)
})

for (const [i, name] of LESSONS.entries())
  test(`bài ${name}: bước nào cũng vẽ ra hình riêng`, async ({ page }) => {
    await open(page, i + 1, 'chup')
    await expect(title(page)).toHaveText(called(name))
    // Ba cách luôn đặt người ở giữa thì không có nút Trái, Giữa, Phải
    await expect(page.getByRole('heading', { name: 'Đặt người ở' })).toHaveCount(['Đường dẫn vào người', 'Khung trong khung', 'Soi bóng nước'].includes(name) ? 0 : 1)
    await button(page, 'Tạm dừng').click()
    const count = await steps(page).count()
    expect(count).toBeGreaterThanOrEqual(6)
    let last = await glance(page)
    for (let k = 1; k < count; k++) {
      await steps(page).nth(k).click()
      await atStep(page, `shoot-${k}`)
      await expect(say(page)).not.toHaveText('')
      await expect.poll(async () => apart(await glance(page), last), { message: `bước ${k}` }).toBeGreaterThan(1.2)
      // Đợi hình động chạy xong rồi mới lấy làm mốc
      await page.waitForTimeout(3100)
      last = await glance(page)
    }
    await expect(page.locator('dl')).toContainText('Nắng gắt')
  })

test('chỉnh cách chụp trên chỗ có chiều sâu: đổi cỡ khung, xong thì bài theo khung mới', async ({ page }) => {
  await open(page, 2, 'chup')
  await button(page, 'Chỉnh cách chụp').click()
  await expect(dialog(page)).toBeVisible()
  await dialog(page).getByRole('button', { name: 'Nửa người' }).click()
  await dialog(page).getByRole('button', { name: 'Xong' }).click()
  await expect(dialog(page)).toHaveCount(0)
  await atStep(page, 'shoot-0')
  await expect(steps(page).first()).toBeVisible()
})

test('đi khỏi cổng vòm thì bài trở lại bố cục thường', async ({ page }) => {
  await open(page, 3, 'canh')
  await ready(page, 1)
  await stage(page).focus()
  for (let i = 0; i < 24; i++) await page.keyboard.press('ArrowRight')
  await button(page, 'Cách chụp').click()
  await expect(title(page)).toBeVisible()
  await expect(title(page)).not.toHaveText(called('Khung trong khung'))
})
