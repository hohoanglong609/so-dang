// Chọn vật tạo chiều sâu ngay trên ảnh, chạy trên trang thử #/thu/chinh: chạm, khoanh, đổi tên, xem ảnh sẽ ra, lưu.
import { expect, test, type Page } from '@playwright/test'

const watch = (page: Page) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  return errors
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const still = (page: Page) => page.waitForSelector('.board canvas[data-state="fine"]')
const tell = (page: Page) => page.locator('.panel .tell')
const open = async (page: Page) => {
  await page.goto('/#/thu/chinh')
  await page.waitForSelector('.stage canvas[data-ready="2"]')
  await button(page, 'Chọn vật tạo chiều sâu').click()
  await expect(page.getByRole('dialog', { name: 'Chọn vật tạo chiều sâu' })).toBeVisible()
  await still(page)
}
/** Điểm (x, y) phần nghìn của tấm ảnh đang nằm ở đâu trên màn hình. Ảnh 3:4 nằm giữa hình, luôn thấy trọn bề ngang. Màn thấp thì mép trên, mép dưới bị cắt bớt */
const onPhoto = async (page: Page, x: number, y: number): Promise<[number, number]> => {
  const b = (await page.locator('.board canvas').boundingBox())!,
    high = b.width / 0.75
  return [b.x + (x / 1000) * b.width, b.y + (b.height - high) / 2 + (y / 1000) * high]
}
/** Một vòng quanh cửa gỗ, 26 đoạn, hết vòng thì về đúng chỗ bắt đầu */
const aroundDoor = async (page: Page): Promise<[number, number][]> => {
  const [cx, cy] = await onPhoto(page, 720, 520),
    [ex, ey] = await onPhoto(page, 960, 720)
  return Array.from({ length: 27 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2
    return [cx + (ex - cx) * Math.cos(a), cy + (ey - cy) * Math.sin(a)]
  })
}
/** Màu trung bình của hình nhỏ "ảnh sẽ ra": đổi vật thì hình phải đổi theo */
const small = (page: Page) =>
  page.locator('.told canvas').evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
    let s = 0
    for (let i = 0; i < d.length; i += 40) s = (s * 31 + d[i]!) % 1_000_003
    return s
  })

test('chạm cửa: app nhận ra khung cửa, dời người vào, lưu lại thì bài Cách chụp đổi theo', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await expect(tell(page)).toContainText('Chọn một vật trong ảnh')
  await expect(button(page, 'Hoàn tác')).toBeDisabled()
  await page.waitForTimeout(400)
  const before = await small(page)

  await page.mouse.click(...(await onPhoto(page, 720, 400)))
  await expect(button(page, 'Khung cửa')).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, 'Khung cửa')).toBeInViewport()
  await expect(tell(page)).toContainText('Khung trong khung.')
  await expect(tell(page)).toContainText('Canh cho thấy trọn khung cửa')
  await expect.poll(() => small(page)).not.toBe(before)
  await still(page)

  await button(page, 'Ảnh sẽ ra').click()
  await still(page)
  await expect(button(page, 'Ảnh sẽ ra')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Xong').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await button(page, 'Cách chụp').click()
  await expect(page.locator('.caption')).toContainText('Đừng đứng sát, mất khung cửa')
  expect(errors).toEqual([])
})

test('đổi tên, khoanh, hoàn tác, về gốc, rồi Hủy thì không lưu gì', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await page.mouse.click(...(await onPhoto(page, 400, 800))) // thấp hơn nữa thì ở màn Safari 390 × 664 trúng nút Cả cảnh
  await expect(button(page, 'Lối đi')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Bậc thang').click()
  await expect(tell(page)).toContainText('Để bậc thang chạy tới chân người')

  // Khoanh quanh cửa gỗ
  const ring = await aroundDoor(page)
  await page.mouse.move(...ring[0]!)
  await page.mouse.down()
  for (const to of ring.slice(1)) {
    await page.mouse.move(...to)
    await page.waitForTimeout(12)
  }
  await page.mouse.up()
  await expect(button(page, 'Khung cửa')).toHaveAttribute('aria-pressed', 'true')
  await still(page)

  await button(page, 'Hoàn tác').click()
  await expect(button(page, 'Bậc thang')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Làm lại').click()
  await expect(button(page, 'Khung cửa')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Bỏ hết chỉnh sửa, về như app gợi ý').click()
  await expect(tell(page)).toContainText('Chọn một vật trong ảnh')
  await button(page, 'Hoàn tác').click()

  await button(page, 'Hủy').click()
  await button(page, 'Chạm lần nữa để bỏ phần vừa chỉnh').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await button(page, 'Cách chụp').click()
  await expect(page.locator('.caption')).not.toContainText('khung cửa')
  expect(errors).toEqual([])
})

// Nét khoanh tới sân bằng hai đường: khung hình kế tiếp, hoặc lúc nhấc tay nếu chưa có khung hình nào
for (const [when, lateFrame] of [
  ['rồi mới có khung hình, rồi mới nhấc tay', false],
  ['nhấc tay rồi mới có khung hình', true],
] as const)
  test(`khoanh trọn vòng lúc máy đang kẹt, ${when}: vẫn là khoanh, không thành một cái chạm`, async ({ page }) => {
    await open(page)
    const ring = await aroundDoor(page)
    await page.mouse.move(...ring[0]!)
    // Giữ mọi khung hình lại
    const frames = await page.evaluateHandle(() => {
      const real = window.requestAnimationFrame,
        held: FrameRequestCallback[] = []
      window.requestAnimationFrame = (f) => held.push(f)
      return () =>
        new Promise((done) => {
          window.requestAnimationFrame = real
          held.forEach((f) => real.call(window, f))
          real.call(window, done)
        })
    })
    await page.mouse.down()
    // Tay đi trọn vòng lúc trang đang mắc việc khác: trình duyệt gom các lần nhích tay lại, báo một lần
    const jammed = page.waitForEvent('console', (m) => m.text() === 'kẹt'),
      jam = page.evaluate(() => {
        console.debug('kẹt')
        const end = performance.now() + 600
        while (performance.now() < end);
      })
    await jammed
    await Promise.all([jam, ...ring.slice(1).map((to) => page.mouse.move(...to))])
    if (!lateFrame) await frames.evaluate((go) => go())
    await page.mouse.up()
    if (lateFrame) await frames.evaluate((go) => go())
    await expect(button(page, 'Khung cửa')).toHaveAttribute('aria-pressed', 'true')
  })

test('ra khỏi app lúc đang chọn: phần đã chọn được cất, quay lại bấm Hủy thì trả về như cũ', async ({ page }) => {
  await open(page)
  /** Khóa máy hay qua app Camera thì trang bị ẩn đi */
  const hide = (state: 'hidden' | 'visible') =>
      page.evaluate((s) => {
        Object.defineProperty(document, 'visibilityState', { value: s, configurable: true })
        document.dispatchEvent(new Event('visibilitychange'))
      }, state),
    lesson = async () => {
      await button(page, 'Cách chụp').click()
      const text = await page.locator('.caption').innerText()
      await button(page, 'Chọn chỗ').click()
      return text
    }
  await page.mouse.click(...(await onPhoto(page, 720, 400)))
  await expect(button(page, 'Khung cửa')).toHaveAttribute('aria-pressed', 'true')
  await hide('hidden')
  await hide('visible')
  await button(page, 'Hủy').click()
  await button(page, 'Chạm lần nữa để bỏ phần vừa chỉnh').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await lesson()).not.toContain('khung cửa')

  // Nút lùi thì giữ phần đã chọn
  await button(page, 'Chọn vật tạo chiều sâu').click()
  await still(page)
  await page.mouse.click(...(await onPhoto(page, 720, 400)))
  await expect(button(page, 'Khung cửa')).toHaveAttribute('aria-pressed', 'true')
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await lesson()).toContain('khung cửa')
})

test('dáng ngồi không dùng được khung cửa: báo, rồi đổi sang dáng đứng bằng một nút', async ({ page }) => {
  await page.goto('/#/thu/chinh')
  await page.waitForSelector('.stage canvas[data-ready="2"]')
  await button(page, 'Ngồi bệt, ôm gối').click()
  await button(page, 'Chọn vật tạo chiều sâu').click()
  await still(page)
  await page.mouse.click(...(await onPhoto(page, 720, 400)))
  await expect(page.locator('.toast.bad')).toHaveText('Dáng này chưa hợp với khung cửa')
  await button(page, 'Đổi sang dáng đứng').click()
  await expect(page.locator('.toast.bad')).toHaveCount(0)
  await expect(tell(page)).toContainText('Khung trong khung.')
})

for (const [width, height] of [
  [360, 640],
  [390, 844],
  [430, 932],
] as const)
  test(`màn ${width} × ${height}: không tràn ngang, nút nào cũng bấm được, hình còn đủ to`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await open(page)
    await page.mouse.click(...(await onPhoto(page, 720, 400)))
    await expect(button(page, 'Khung cửa')).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    const board = (await page.locator('.board').boundingBox())!,
      panel = (await page.locator('.editor .panel').boundingBox())!
    expect(board.height).toBeGreaterThan(height * 0.55)
    expect(panel.y + panel.height).toBeLessThanOrEqual(height + 0.5)
    for (const name of ['Xong', 'Hủy', 'Hoàn tác', 'Ảnh sẽ ra', 'Khung cửa']) {
      const b = (await button(page, name).boundingBox())!
      expect(Math.min(b.width, b.height), name).toBeGreaterThanOrEqual(43.5)
    }
    // Chữ dài nhất vẫn nằm trọn trong ô
    const cut = await tell(page).evaluate((e) => e.scrollHeight - e.clientHeight)
    expect(cut).toBeLessThanOrEqual(1)
  })

test('trang thử: đổi sang cảnh kia, rồi mở một tấm ảnh trong máy để chạm thử', async ({ page }) => {
  const errors = watch(page)
  await page.goto('/#/thu/chinh')
  await page.waitForSelector('.stage canvas[data-ready="2"]')
  await button(page, 'Phố đèn lồng').click()
  await expect(button(page, 'Chỗ 7')).toBeVisible()
  await button(page, 'Chọn vật tạo chiều sâu').click()
  await still(page)
  await page.mouse.click(...(await onPhoto(page, 500, 410)))
  await expect(button(page, 'Ngọn tháp')).toHaveAttribute('aria-pressed', 'true')
  await still(page)
  // Tên nằm hẳn phía trên viền: nóc tháp là thứ cần nhìn, không bị nhãn vàng che
  const [sx, sy] = await onPhoto(page, 470, 348),
    roof = await page.locator('.board canvas').evaluate(
      (c: HTMLCanvasElement, [x, y]) => {
        const b = c.getBoundingClientRect(),
          k = c.width / b.width
        return Array.from(c.getContext('2d')!.getImageData(Math.round((x! - b.x) * k), Math.round((y! - b.y) * k), 1, 1).data)
      },
      [sx, sy],
    )
  expect(roof[0]! - roof[2]!, `màu ở nóc tháp ${roof}`).toBeLessThan(130) // nhãn vàng thì đỏ hơn xanh gần 180
  await button(page, 'Xong').click()

  await page.getByLabel('Ảnh để thử', { exact: true }).setInputFiles('public/canh-mau/den-2.jpg')
  await expect(button(page, 'Ảnh của tôi')).toHaveAttribute('aria-pressed', 'true')
  await page.waitForSelector('.stage canvas[data-ready="1"]')
  await expect(page.getByText('Ảnh này không ghi độ nghiêng của máy, app coi như cầm thẳng.')).toBeVisible()
  await button(page, 'Chọn vật tạo chiều sâu').click()
  await still(page)
  await page.mouse.click(...(await onPhoto(page, 500, 420)))
  await expect(button(page, 'Cổng')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Xong').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.getByLabel('Ảnh để thử', { exact: true }).setInputFiles({ name: 'hong.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('không phải ảnh') })
  await expect(page.getByText('Không mở được ảnh này, thử ảnh JPEG hoặc PNG')).toBeVisible()
  expect(errors).toEqual([])
})
