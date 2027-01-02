import { expect, type Page } from '@playwright/test'
import city from '../src/data/dia-diem/da-lat.json' with { type: 'json' }
import { firstOpen, serveBuilt } from './built-app'
import { atStep, button, test } from './scene-page'

const homeLink = 'Đi chụp ở đâu? Xem các điểm đẹp',
  list = '/#/dia-diem/da-lat',
  slope = list + '/doc-suong-nguyet-anh',
  hill = list + '/doi-che-cau-dat',
  cards = (page: Page) => page.getByRole('article')

test('từ Cảnh tới Đà Lạt, tìm không dấu, xem các ô và quay lại từ dáng đầu', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: homeLink }).click()
  await expect(page.locator('h1')).toHaveText('Đi chụp ở đâu?')
  await expect(page.getByText('Thành phố khác: chưa có')).toBeVisible()
  await page.getByRole('link', { name: /Đà Lạt.*29 điểm, gom ngày 25\/12\/2026/ }).click()
  await expect(page.locator('h1')).toHaveText('Đà Lạt')
  const search = page.getByPlaceholder('Tìm điểm...')
  await search.fill('zzzzz')
  await expect(page.getByText('Không có điểm nào khớp')).toBeVisible()
  await search.fill('nguyet anh')
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await page.getByRole('link', { name: /Dốc Sương Nguyệt Ánh/ }).click()
  await expect(page.locator('h1')).toContainText('Dốc Sương Nguyệt Ánh')
  await expect(page.locator('h2')).toHaveText(['Nên tới', 'Vé và lưu ý', 'Mặc gì', 'Có trong lịch Đà Lạt 6–7/1', 'Công thức chụp', 'Nguồn'])
  await expect(page.getByText('Giá và giờ theo bài viết, hỏi lại tại chỗ.')).toBeVisible()
  for (const label of ['Kiểu', 'Màu hợp nền', 'Màu nên tránh', 'Đạo cụ', 'Chưa xác minh']) {
    await expect(page.getByText(label + ':', { exact: false }).first()).toBeVisible()
  }
  await expect(page.locator('a[target="_blank"][rel~="noopener"]')).toHaveCount(2)
  // Dòng lịch chụp đẩy danh sách xuống: thẻ đầu có thể nằm ngay chỗ vừa chạm. Chạm lại gần chỗ cũ trong 0,4 giây sau khi đổi màn thì app coi là chạm đúp và bỏ qua
  await page.waitForTimeout(400)
  const first = cards(page).first()
  await expect(first).toContainText('Cho người mới')
  await expect(cards(page).nth(1)).toContainText('Khó hơn')
  await first.getByRole('button', { name: /Cho người mới/ }).click()
  await expect(first.getByText(/Lỗi hay gặp/)).toBeVisible()
  await first.getByText('Xem dáng', { exact: true }).click()
  await expect(page).toHaveURL(/#\/dang\/ngoi-bet-om-goi$/)
  await page.getByRole('button', { name: /Dốc Sương Nguyệt Ánh/ }).click()
  await expect(first.getByText(/Lỗi hay gặp/)).toBeInViewport()
  await expect(page).toHaveURL(/doc-suong-nguyet-anh\?cong-thuc=DL-8.2$/)
})

test('mở thẳng công thức khó, xem bài chụp trên ảnh minh họa', async ({ page }) => {
  await page.goto(hill + '?cong-thuc=DL-1.1')
  const card = cards(page).nth(1)
  await expect(card.getByText(/Lỗi hay gặp/)).toBeInViewport()
  await expect(card.getByText('Ngang hông')).toBeVisible()
  await card.getByText('Xem cách chụp').click()
  await expect(page).toHaveURL(/dang\/buoc-di-nhin-sang-ben\?hinh=chup$/)
  await atStep(page, 'shoot-0')
  await expect(page.getByText('Ảnh minh họa', { exact: true })).toBeVisible()
})

test('chạm chiều sâu vào đúng bài và quay lại đúng điểm', async ({ page }) => {
  await page.goto(slope)
  await cards(page).first().getByRole('link', { name: 'Tiền cảnh che góc' }).click()
  await expect(page).toHaveURL(/#\/dang\?xem=chieu-sau&bai=tien_canh$/)
  await atStep(page, 'shoot-0')
  await page.goBack()
  await expect(page.locator('h1')).toContainText('Dốc Sương Nguyệt Ánh')
})

test('DL-24.2 không có dáng, không hiện hình và hai nút', async ({ page }) => {
  await page.goto(list + '/nui-langbiang?cong-thuc=DL-24.2')
  const card = cards(page).filter({ hasText: 'Ngồi trên ngựa giữa đồi' })
  await expect(card.getByText(/Lỗi hay gặp/)).toBeVisible()
  await expect(card.locator('img, canvas')).toHaveCount(0)
  await expect(card.getByText(/^Xem (dáng|cách chụp)$/)).toHaveCount(0)
})

test('điểm và thành phố không có', async ({ page }) => {
  await page.goto(list + '/khong-co')
  await expect(page.getByText('Không tìm thấy điểm này.')).toBeVisible()
  await button(page, 'Về danh sách').click()
  await expect(page.locator('h1')).toHaveText('Đà Lạt')
  await page.goto('/#/dia-diem/khong-co')
  await expect(page.getByText('Chưa mở được dữ liệu Đà Lạt')).toBeVisible()
})

test('xếp theo thứ tự, chỉ báo ngoài mùa, mở được đủ 29 điểm', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-06-15T12:00:00Z'))
  await page.goto(list)
  const ordered = [...city.places].sort((a, b) => a.order - b.order)
  await expect(page.getByRole('listitem')).toHaveCount(29)
  await expect(page.getByText('Chỉ tháng 1 đến 2')).toBeVisible()
  await expect(page.getByText('Chỉ tháng 12 đến 2')).toBeVisible()
  await expect(page.getByRole('listitem').locator('b')).toHaveText(ordered.map(p => p.name))
  for (const p of ordered) {
    await page.goto(list + '/' + p.id)
    await expect(page.locator('h1')).toHaveText(p.name)
    await expect(cards(page)).toHaveCount(p.recipes.length)
    await expect(cards(page).first()).toContainText('Cho người mới')
    await expect(cards(page).nth(1)).toContainText('Khó hơn')
  }
  await page.clock.setFixedTime(new Date('2027-01-15T12:00:00Z'))
  await page.goto(list)
  await expect(page.getByText('Chỉ tháng 11 đến 12')).toBeVisible()
  await expect(page.getByText('Chỉ tháng 1 đến 2')).toHaveCount(0)
})

test.describe('bản đóng gói', () => {
  test.use({ allowed: [/Failed to load resource|network connection was lost|sw\.js/] })
  test('ngắt mạng sau lần đầu mở Cảnh, mở lại và vào điểm chưa từng xem', async ({ page }) => {
    test.slow()
    const app = await serveBuilt()
    try {
      await firstOpen(page, app)
      await page.goto('about:blank')
      app.offline = true
      await page.goto(app.home)
      await page.getByRole('link', { name: homeLink }).click()
      await page.getByRole('link', { name: /Đà Lạt/ }).click()
      await page.getByRole('link', { name: /Đồi chè Cầu Đất/ }).click()
      await expect(page.locator('h1')).toHaveText('Đồi chè Cầu Đất')
      await page.waitForTimeout(400)
      await cards(page).first().getByRole('button', { name: /Cho người mới/ }).click()
      await expect(cards(page).first().locator('img')).toBeVisible()
      await page.getByText('Xem cách chụp').click()
      await atStep(page, 'shoot-0')
      expect(app.missed.filter(name => name !== 'sw.js')).toEqual([])
    } finally {
      app.close()
    }
  })
})
