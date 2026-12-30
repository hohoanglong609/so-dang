import { expect, type Page } from '@playwright/test'
import { PHOTOS } from './fake-google'
import { button, cards, test } from './scene-page'

const reminder = 'Đã lâu chưa sao lưu.'
const invalid = 'File này không phải bản sao lưu của app.'
const fake = { name: 'sai.zip', mimeType: 'application/zip', buffer: Buffer.from('không có dữ liệu') }
const input = (page: Page) => page.locator('input[type=file][accept*="zip"]')
const rows = (page: Page) => page.locator('.list li a')
const settings = (page: Page) => page.goto('/#/cai-dat')

async function create(page: Page) {
  await page.goto('/#/canh/moi')
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles(PHOTOS)
  await expect(page.locator('.shots .cell:not(.empty)')).toHaveCount(3)
  await expect(page.locator('.cell[aria-busy="true"]')).toHaveCount(0, { timeout: 60_000 })
  await button(page, 'Gợi ý cho tôi').click()
  await expect(cards(page).first()).toBeVisible()
  await button(page, 'Về trang Cảnh').click()
  await expect(rows(page).first()).toBeVisible()
}

async function due(page: Page) {
  await page.evaluate(() => {
    const key = 'so-dang.cai-dat'
    localStorage[key] = JSON.stringify({ ...JSON.parse(localStorage[key] ?? '{}'), lastExportAt: new Date(Date.now() - 40 * 86400000).toISOString() })
    localStorage.removeItem('so-dang.nhac-sao-luu')
  })
  await page.reload()
  await expect(page.getByText(reminder)).toBeVisible()
}

async function save(page: Page, path: string) {
  const event = page.waitForEvent('download')
  await button(page, 'Lưu file').click()
  const file = await event
  expect(file.suggestedFilename()).toMatch(/^so-dang-\d{4}-\d{2}-\d{2}\.zip$/)
  await file.saveAs(path)
  const today = await page.evaluate(() => new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }))
  await expect(page.getByText('Lần gần nhất: ' + today)).toBeVisible()
}

test('xuất, xóa kho, nhập lại, giữ bản xóa mới hơn', async ({ page }, info) => {
  const path = info.outputPath('ban.zip')
  await create(page)
  const href = await rows(page).getAttribute('href')
  await settings(page)
  await expect(page.getByText('Chưa sao lưu lần nào')).toBeVisible()
  await button(page, 'Xuất file sao lưu').click()
  await save(page, path)
  await page.evaluate(async () => {
    const modulePath = '/src/data/db.ts'
    const { db } = await import(/* @vite-ignore */ modulePath)
    db.close()
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase('so-dang')
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  })
  await page.reload()
  await page.goto('/#/')
  const empty = page.getByText('Xem thử với cảnh mẫu')
  await expect(empty).toBeVisible()
  await settings(page)
  await input(page).setInputFiles(path)
  await expect(page.getByText('Đã nhập: thêm 1 cảnh')).toBeVisible()
  await page.goto('/#/')
  await expect(rows(page)).toHaveAttribute('href', href!)
  await rows(page).click()
  await expect(cards(page).first()).toBeVisible()
  expect(await page.evaluate(async () => {
    const modulePath = '/src/data/db.ts'
    const { getScene } = await import(/* @vite-ignore */ modulePath)
    const scene = await getScene(location.hash.split(/[/?]/)[2])
    return Promise.all(scene.photos.map(async ({ blob }: { blob: Blob }) => {
      const image = await createImageBitmap(blob)
      image.close()
      return blob.size > 0
    }))
  })).toEqual([true, true, true])
  await settings(page)
  await input(page).setInputFiles(path)
  await expect(page.getByText('giữ nguyên 1 cảnh')).toBeVisible()
  await page.goto('/#/')
  await rows(page).click()
  await button(page, 'Xóa cảnh').click()
  await button(page, 'Xóa cảnh').click()
  await expect(empty).toBeVisible()
  await settings(page)
  await input(page).setInputFiles(path)
  await expect(page.getByText('Đã nhập: thêm 0 cảnh')).toBeVisible()
  await page.goto('/#/')
  await expect(empty).toBeVisible()
})

test('file giả không đổi cảnh', async ({ page }) => {
  await create(page)
  const href = await rows(page).getAttribute('href')
  await settings(page)
  await input(page).setInputFiles(fake)
  await expect(page.getByText(invalid)).toBeVisible()
  await page.goto('/#/')
  await expect(rows(page)).toHaveAttribute('href', href!)
})

test('để sau và mở Cài đặt từ lời nhắc', async ({ page }) => {
  for (let i = 0; i < 3; i++) await create(page)
  await due(page)
  await button(page, 'Để sau').click()
  await expect(page.getByText(reminder)).toBeHidden()
  await page.reload()
  await expect(rows(page)).toHaveCount(3)
  await expect(page.getByText(reminder)).toBeHidden()
  await due(page)
  await button(page, 'Sao lưu').click()
  await expect(page).toHaveURL(/#\/cai-dat$/)
})

if (process.env.CHUP_MAN) {
  test('ảnh báo cáo sao lưu', async ({ page }, info) => {
    const path = info.outputPath('ban.zip')
    const capture = async (name: string) => {
      for (const width of [390, 360, 430]) {
        await page.setViewportSize({ width, height: 844 })
        if (name !== 'nhac') await page.locator('section').filter({ hasText: 'Xuất file sao lưu' }).evaluate(el => el.scrollIntoView({ block: 'center' }))
        await page.screenshot({ path: 'bao-cao/dot-3/man/3-3-' + name + (width === 390 ? '' : '-' + width) + '.jpg', scale: 'css', quality: 90 })
      }
    }
    for (let i = 0; i < 3; i++) await create(page)
    await due(page)
    await capture('nhac')
    await settings(page)
    await page.evaluate(() => localStorage.removeItem('so-dang.cai-dat'))
    await page.reload()
    await expect(page.getByText('Chưa sao lưu lần nào')).toBeVisible()
    await capture('chua-luu')
    // Giữ lần đọc đầu để chụp đúng lúc đang chuẩn bị, kể cả khi kho nhỏ.
    await page.evaluate(async () => {
      const modulePath = '/src/data/db.ts'
      const { db } = await import(/* @vite-ignore */ modulePath)
      const original = db.scenes.toCollection.bind(db.scenes)
      db.scenes.toCollection = () => {
        db.scenes.toCollection = original
        const collection = original()
        const keys = collection.primaryKeys.bind(collection)
        collection.primaryKeys = async () => {
          await new Promise(resolve => window.addEventListener('capture-done', resolve, { once: true }))
          return keys()
        }
        return collection
      }
    })
    await button(page, 'Xuất file sao lưu').click()
    await expect(page.getByText(/Đang chuẩn bị file/)).toBeVisible()
    await capture('chuan-bi')
    await page.evaluate(() => window.dispatchEvent(new Event('capture-done')))
    await expect(button(page, 'Lưu file')).toBeVisible()
    await capture('luu-file')
    await save(page, path)
    await input(page).setInputFiles(path)
    await expect(page.getByText('giữ nguyên 3 cảnh')).toBeVisible()
    await capture('nhap-xong')
    await input(page).setInputFiles(fake)
    await expect(page.getByText(invalid)).toBeVisible()
    await capture('nhap-loi')
  })
}

