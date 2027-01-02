import { expect, type Page } from '@playwright/test'
import trip from '../src/data/trips/da-lat-6-7-1.json' with { type: 'json' }
import { firstOpen, serveBuilt } from './built-app'
import { test } from './scene-page'

const plan = '/#/lich/da-lat-6-7-1',
  cards = (page: Page) => page.getByRole('article')

test('từ danh sách Đà Lạt vào lịch, theo giờ ngày 1 tới Chỗ 1, mở một góc rồi đi tiếp', async ({ page }) => {
  await page.goto('/#/dia-diem/da-lat')
  await page.getByRole('link', { name: /Lịch chụp Đà Lạt 6–7\/1.*6 chỗ, 43 góc/ }).click()
  await expect(page.locator('h1')).toHaveText('Đà Lạt 6–7/1')
  await expect(page.getByText('6 chỗ chụp, 43 góc')).toBeVisible()
  for (const title of ['Ngày 1: thứ Tư 6/1/2027', 'Ngày 2: thứ Năm 7/1/2027', 'Phương án B', 'Mang theo', 'Mẹo iPhone', 'Chưa chắc, xem tại chỗ']) {
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
  }
  await expect(page.getByText('Trả phòng, gửi vali ở lễ tân tới khoảng 21:00')).toBeVisible()
  await page.locator('.trip-day').first().getByRole('link', { name: /Chỗ 1: dốc Sương Nguyệt Ánh/ }).click()
  await expect(page.locator('h1')).toHaveText('Chỗ 1: Dốc Sương Nguyệt Ánh và bờ hồ Xuân Hương')
  await expect(page.getByRole('heading', { name: '7 góc chụp' })).toBeVisible()
  // Chạm lại gần chỗ cũ trong 0,4 giây sau khi đổi màn thì app coi là chạm đúp và bỏ qua
  await page.waitForTimeout(400)
  await expect(cards(page)).toHaveCount(7)
  const second = cards(page).nth(1)
  await expect(second).toContainText('Góc gợi ý')
  await second.getByRole('button', { name: /Đi xuống lối gỗ/ }).click()
  for (const label of ['Người mẫu:', 'Người chụp:', 'Ống:', 'Mặc:']) await expect(second.getByText(label)).toBeVisible()
  await expect(page).toHaveURL(/cho-1\?goc=2$/)
  await expect(page.getByRole('heading', { name: 'Nếu dời sang chiều thứ Năm 7/1 (16:30–17:50)' })).toBeVisible()
  await page.getByRole('link', { name: 'Chỗ tiếp theo: 2' }).click()
  await expect(page.locator('h1')).toHaveText('Chỗ 2: Thác Datanla')
  await page.waitForTimeout(400)
  await page.getByRole('button', { name: 'Quay lại' }).click()
  await expect(page.locator('h1')).toHaveText('Đà Lạt 6–7/1')
})

test('điểm cũ dẫn tới chỗ trong lịch và ngược lại', async ({ page }) => {
  await page.goto('/#/dia-diem/da-lat/quan-ca-phe-san-may')
  const at = page.locator('.trip-at-place')
  await expect(at.getByRole('link')).toHaveText([/Chỗ 3: Tiệm cà phê Túi Mơ To, 8 góc/, /Chỗ 5: Tiệm cà phê Hoàng Hôn Chiều, săn mây, 7 góc/])
  await at.getByRole('link', { name: /Chỗ 5/ }).click()
  await expect(page.locator('h1')).toContainText('Chỗ 5')
  // Chạm lại gần chỗ cũ trong 0,4 giây sau khi đổi màn thì app coi là chạm đúp và bỏ qua
  await page.waitForTimeout(400)
  await page.getByRole('link', { name: 'Quán cà phê nhìn ra đồi, săn mây' }).click()
  await expect(page.locator('h1')).toHaveText('Quán cà phê nhìn ra đồi, săn mây')
  await page.goto('/#/dia-diem/da-lat/ga-da-lat')
  await expect(page.locator('h1')).toHaveText('Ga Đà Lạt')
  await expect(page.locator('.trip-at-place')).toHaveCount(0)
})

test('mở đủ sáu chỗ, đủ số góc, không có đường dẫn ra ngoài', async ({ page }) => {
  for (const spot of trip.spots) {
    await page.goto(`${plan}/cho-${spot.number}`)
    await expect(page.locator('h1')).toHaveText(`Chỗ ${spot.number}: ${spot.name}`)
    await expect(cards(page)).toHaveCount(spot.angles.length)
    await expect(page.locator('a[href^="http"]')).toHaveCount(0)
  }
  await expect(page.getByRole('link', { name: /Chỗ tiếp theo/ })).toHaveCount(0)
})

test('lịch hoặc chỗ không có', async ({ page }) => {
  await page.goto(plan + '/cho-9')
  await expect(page.getByText('Không tìm thấy chỗ này.')).toBeVisible()
  await page.getByRole('button', { name: 'Về danh sách' }).click()
  await expect(page.locator('h1')).toHaveText('Đà Lạt 6–7/1')
  await page.goto('/#/lich/khong-co')
  await expect(page.getByText('Không tìm thấy lịch này.')).toBeVisible()
})

test.describe('bản đóng gói', () => {
  test.use({ allowed: [/Failed to load resource|network connection was lost|sw\.js/] })
  test('ngắt mạng vẫn mở được lịch và một chỗ', async ({ page }) => {
    test.slow()
    const app = await serveBuilt()
    try {
      await firstOpen(page, app)
      await page.goto('about:blank')
      app.offline = true
      await page.goto(app.home + '#/dia-diem/da-lat')
      await page.getByRole('link', { name: /Lịch chụp Đà Lạt/ }).click()
      await page.waitForTimeout(400)
      await page.getByRole('link', { name: /Chỗ 6: Thiền viện/ }).first().click()
      await expect(cards(page)).toHaveCount(8)
      expect(app.missed.filter(name => name !== 'sw.js')).toEqual([])
    } finally {
      app.close()
    }
  })
})
