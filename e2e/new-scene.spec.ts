// Vào cảnh: từ trang Cảnh, chọn ảnh, bấm một nút, nhận gợi ý. AI trả lời, bận, hỏng, mất mạng, về muộn thì luồng vẫn không cụt.
// Google ở đây luôn là giả, không bài nào gọi ra ngoài.
import { expect, type Page, type Route } from '@playwright/test'
import { badKey, done, google, json, KEY, PHOTOS, quota, says } from './fake-google'
import { atStep, button, cards, onStage, stage, steps, test } from './scene-page'
import { MODELS } from '../src/ai/models'

const QUESTION = 'Ảnh cảnh sẽ được gửi cho Google và có thể được dùng để cải thiện sản phẩm của họ. Chỉ gửi ảnh không có mặt người.',
  OFFER = 'Có gợi ý từ AI, xem không?',
  BUSY = 'AI đang bận hoặc hết lượt miễn phí. Đang gợi ý từ thư viện.',
  LOST = 'Đang mất mạng. Đang gợi ý từ thư viện.',
  STOPPED = 'Đã dừng hỏi AI. Đang gợi ý từ thư viện.'
/** Máy của người đã dán khóa và đã đồng ý gửi ảnh. Chỉ đặt lần đầu, tải lại trang thì giữ phần app đã sửa */
const settle = (page: Page, more: object = {}) =>
  page.addInitScript((s) => {
    localStorage['so-dang.cai-dat'] ??= JSON.stringify(s)
  }, { aiKey: KEY, aiConsentAt: '2026-12-24T00:00:00.000Z', ...more })
const cells = (page: Page) => page.locator('.shots .cell:not(.empty)'),
  news = (page: Page) => page.locator('.news'),
  drawn = (page: Page, count: number) => expect(page.locator('.results canvas[data-ready="1"]')).toHaveCount(count, { timeout: 30_000 })
/** Chọn ảnh rồi đợi đọc xong */
const choose = async (page: Page, files: typeof PHOTOS = PHOTOS) => {
  const before = await cells(page).count()
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles(files)
  await expect(cells(page)).toHaveCount(Math.min(5, before + files.length))
  await expect(page.locator('.cell[aria-busy="true"]')).toHaveCount(0, { timeout: 60_000 })
}
const newScene = async (page: Page, files = PHOTOS) => {
  await page.goto('/#/canh/moi')
  await choose(page, files)
  await button(page, 'Gợi ý cho tôi').click()
}
/** Google chưa trả lời cho tới khi gọi give */
const holding = async (page: Page, reply: (r: Route) => Promise<void> = done) => {
  let give = () => {}
  const wait = new Promise<void>((ok) => (give = ok)),
    calls = await google(page, async (r) => (await wait, reply(r)))
  return { calls, give }
}
/** Cảnh đang mở, như đang nằm trong máy */
const inStore = (page: Page) =>
  page.evaluate(async () => {
    const path = '/src/data/db.ts',
      { getScene } = await import(/* @vite-ignore */ path),
      { photos, ...scene } = await getScene(location.hash.split(/[/?]/)[2])
    return scene
  })
const home = async (page: Page) => {
  await button(page, 'Về trang Cảnh').click()
  await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
}

test('từ trang Cảnh tới bài Cách chụp của cả 5 chỗ', async ({ page }) => {
  await settle(page, { aiConsentAt: undefined })
  const calls = await google(page, done)
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
  await button(page, 'Chụp cảnh mới').click()
  await expect(button(page, 'Gợi ý cho tôi')).toBeDisabled()
  await choose(page)
  await expect(page.locator('.shots span')).toHaveText(['Chính diện', 'Chếch một bên', 'Lùi ra xa', 'Góc khác', 'Góc khác'])
  await page.getByLabel('Muốn chụp kiểu gì?').fill('Áo trắng, muốn thấy cả giàn hoa')

  await button(page, 'Gợi ý cho tôi').click()
  await expect(page.getByText(QUESTION)).toBeVisible()
  expect(calls).toHaveLength(0)
  await button(page, 'Đồng ý, hỏi AI').click()
  await expect(cards(page)).toHaveCount(5)
  await expect(page).toHaveURL(/#\/canh\/[0-9a-f-]{36}\?cho=1&hinh=canh$/)
  expect(calls).toHaveLength(1)
  expect(calls[0]!.body.input.filter((q: any) => q.type === 'image')).toHaveLength(3)
  expect(JSON.stringify(calls[0]!.body.input.filter((q: any) => q.type !== 'image'))).toContain('muốn thấy cả giàn hoa')

  await expect(cards(page).locator('span')).toHaveText(['Tấm 1', 'Tấm 1', 'Tấm 2', 'Tấm 2', 'Tấm 3'])
  await drawn(page, 5)
  await expect(news(page)).toHaveCount(0)
  for (let i = 0; i < 5; i++) {
    await cards(page).nth(i).click()
    await button(page, 'Cách chụp').click()
    await atStep(page, 'shoot-0')
    await expect(page.getByRole('heading', { name: /^Bố cục: / })).toBeVisible()
    // AI đã xem ảnh nên bài nói được nắng ở đâu, không phải thử bằng bàn tay
    await expect(page.locator('dl')).toContainText(/Nắng|Sáng mềm|Nguồn sáng/)
    await expect(page.locator('dl')).not.toContainText('Giơ bàn tay')
    expect(await steps(page).count()).toBeGreaterThanOrEqual(5)
    if (i < 4) await button(page, 'Chọn chỗ').click()
  }
  await button(page, 'Tôi chụp xong rồi').click()
  await home(page)
  await expect(page.getByRole('link', { name: /^Phố tường vàng Đã chụp 1 trong 5 chỗ/ })).toBeVisible()
  await expect(page.locator('.done i')).toHaveCount(5)
  await expect(page.locator('.done i.on')).toHaveCount(1)
  await expect(page.getByText('Xem thử với cảnh mẫu')).toHaveCount(0)

  // Đồng ý một lần là đủ
  await button(page, 'Chụp cảnh mới').click()
  await choose(page, PHOTOS.slice(0, 1))
  await button(page, 'Gợi ý cho tôi').click()
  await expect.poll(() => calls.length).toBe(2)
  await expect(page.getByText(QUESTION)).toHaveCount(0)
})

test.describe('AI không trả lời được', () => {
  test.use({ allowed: [/Failed to load resource/] })
  test('model đầu bận thì hỏi model sau, không hiện tên model nào', async ({ page }) => {
    await settle(page)
    let give = () => {}
    const wait = new Promise<void>((ok) => (give = ok)),
      calls = await google(page, async (r, n) => (n === 1 ? json(r, 503, { error: { code: 'service_unavailable', message: 'high demand' } }) : (await wait, done(r))))
    await newScene(page)
    await expect(page.getByRole('status')).toHaveText('AI này đang bận, đang hỏi AI khác')
    expect(await page.locator('main').innerText()).not.toMatch(/gem/i)
    give()
    await expect(cards(page)).toHaveCount(5)
    expect(calls.map((c) => c.body.model)).toEqual(MODELS.slice(0, 2))
  })

  test('model nào cũng hết lượt: vẫn có người trên cả ba tấm, hỏi lại được thì mới đổi', async ({ page }) => {
    await settle(page)
    let reply = quota
    const calls = await google(page, (r) => reply(r))
    await newScene(page)
    await expect(news(page)).toContainText(BUSY)
    expect(calls).toHaveLength(MODELS.length)
    await expect(cards(page).locator('span')).toHaveText(['Tấm 1', 'Tấm 2', 'Tấm 3'])
    await drawn(page, 3)
    await button(page, 'Cách chụp').click()
    await expect(page.locator('dl')).toContainText('Giơ bàn tay ra rồi xoay người một vòng')
    await button(page, 'Chọn chỗ').click()

    reply = done
    await button(page, 'Hỏi AI lại').click()
    await expect(news(page)).toContainText(OFFER)
    await expect(cards(page)).toHaveCount(3)
    await button(page, 'Xem').click()
    await expect(cards(page)).toHaveCount(5)
    await expect(news(page)).toHaveCount(0)
  })

  test('khóa sai: nói rõ, chỉ hỏi một lần', async ({ page }) => {
    await settle(page)
    const calls = await google(page, badKey)
    await newScene(page)
    await expect(news(page)).toContainText('Khóa AI chưa dùng được. Khóa mới tạo cần khoảng một phút mới chạy.')
    await drawn(page, 3)
    expect(calls).toHaveLength(1)
  })

  test('trả lời sai khuôn', async ({ page }) => {
    await settle(page, { aiModel: MODELS[0] })
    await google(page, (r) => says(r, '{"scene": "không phải khuôn"}'))
    await newScene(page)
    await expect(news(page)).toContainText('AI trả lời chưa dùng được. Đang gợi ý từ thư viện.')
    await drawn(page, 3)
  })

  test('bấm Dừng: vào cảnh với gợi ý từ thư viện', async ({ page }) => {
    await settle(page)
    const { calls } = await holding(page)
    await newScene(page)
    await expect.poll(() => calls.length).toBe(1)
    await button(page, 'Dừng').click()
    await expect(news(page)).toContainText(STOPPED)
    await drawn(page, 3)
  })

  test('quá 90 giây thì thôi chờ', async ({ page }) => {
    await page.clock.install()
    await settle(page, { aiModel: MODELS[0] })
    const { calls } = await holding(page)
    await newScene(page)
    await expect(page.locator('h1')).toHaveText('AI đang xem 3 tấm')
    await expect.poll(() => calls.length).toBe(1)
    await page.clock.fastForward(60_000)
    // Thanh dừng ở 90%
    await expect(page.locator('.bars i')).toHaveAttribute('style', /scaleX\(0\.9\)/)
    await page.clock.fastForward(31_000)
    await expect(news(page)).toContainText('AI trả lời quá lâu. Đang gợi ý từ thư viện.')
    await drawn(page, 3)
  })

  test('mất mạng giữa chừng rồi có lại: tự hỏi lại đúng một lần', async ({ page }) => {
    await settle(page)
    let reply: (r: Route) => Promise<void> = (r) => r.abort('internetdisconnected')
    const calls = await google(page, (r) => reply(r))
    await newScene(page)
    await expect(news(page)).toContainText(LOST)
    await drawn(page, 3)
    expect(calls).toHaveLength(1)
    reply = done
    await page.evaluate(() => dispatchEvent(new Event('online')))
    await expect(news(page)).toContainText(OFFER)
    await button(page, 'Không').click()
    await expect(news(page)).toContainText(STOPPED)
    await page.evaluate(() => dispatchEvent(new Event('online')))
    await page.reload()
    await drawn(page, 3)
    await expect(news(page)).toContainText(STOPPED)
    expect(calls).toHaveLength(2)
  })

  test('mất mạng, tắt app, mở lại thì tự hỏi lại. Vẫn mất mạng thì thôi', async ({ page }) => {
    await settle(page)
    const calls = await google(page, (r) => r.abort('internetdisconnected'))
    await newScene(page)
    await expect(news(page)).toContainText(LOST)
    await page.reload()
    await expect.poll(() => calls.length).toBe(2)
    await expect(news(page)).toContainText(LOST)
    await page.reload()
    await expect(news(page)).toContainText(LOST)
    await drawn(page, 3)
    expect(calls).toHaveLength(2)
  })
})

// Bản dev tải mã của từng màn qua mạng nên không cắt mạng thật được. Cắt thật thì ở new-version.spec.ts, trên bản đóng gói
const network = (page: Page, on: boolean) =>
  page.evaluate((on) => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => on })
    if (on) dispatchEvent(new Event('online'))
  }, on)
test('không có mạng từ đầu: vào thẳng cảnh, có mạng thì AI mới xem', async ({ page }) => {
  await settle(page)
  const calls = await google(page, done)
  await page.goto('/#/canh/moi')
  await choose(page)
  await network(page, false)
  await button(page, 'Gợi ý cho tôi').click()
  await expect(news(page)).toContainText(LOST)
  await drawn(page, 3)
  // Chạm sàn thì người tới đứng ở đó
  const before = (await inStore(page)).shots[0]
  await page.mouse.click(...(await onStage(page, 0.25, 0.9)))
  await expect.poll(async () => (await inStore(page)).shots[0].x).toBeLessThan(before.x - 0.1)
  expect(calls).toHaveLength(0)
  await network(page, true)
  await expect(news(page)).toContainText(OFFER)
  expect(calls).toHaveLength(1)
  await button(page, 'Xem').click()
  // Chỗ vừa dời ở lại, năm chỗ của AI nối vào, và app mở chỗ đầu tiên của AI
  await expect(cards(page)).toHaveCount(6)
  await expect(cards(page).nth(1)).toHaveAttribute('aria-pressed', 'true')
  expect((await inStore(page)).shots[0].id).toBe(before.id)
})

test('không chờ: vào cảnh ngay, AI về sau thì hỏi, chỗ đã chỉnh và đã chụp thì giữ', async ({ page }) => {
  await settle(page)
  const { calls, give } = await holding(page)
  await newScene(page)
  await expect(page.locator('h1')).toHaveText('AI đang xem 3 tấm')
  await expect(page.getByText('Thường mất 15 đến 40 giây.')).toBeVisible()
  await button(page, 'Không chờ, gợi ý không cần AI').click()
  await expect(news(page)).toHaveText('AI đang xem 3 tấm')
  await drawn(page, 3)
  await button(page, 'Lật người').click()
  await cards(page).nth(1).click()
  await button(page, 'Cách chụp').click()
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(cards(page).nth(1)).toHaveClass(/shot/)
  const mine = (await inStore(page)).shots
  give()
  await expect(news(page)).toContainText(OFFER)
  await expect(cards(page)).toHaveCount(3)
  await button(page, 'Xem').click()
  await expect(cards(page).locator('span')).toHaveText(['Tấm 1', 'Tấm 1', 'Tấm 1', 'Tấm 2', 'Tấm 2', 'Tấm 2', 'Tấm 3'])
  const after = (await inStore(page)).shots.map((s: { id: string }) => s.id)
  expect([after[0], after[3]]).toEqual([mine[0].id, mine[1].id])
  await expect(cards(page).nth(3)).toHaveClass(/shot/)
  await expect(cards(page).nth(1)).toHaveAttribute('aria-pressed', 'true')
  await drawn(page, 7)
  expect(calls).toHaveLength(1)
  // Vẫn vậy sau khi mở lại app
  await page.reload()
  await expect(cards(page)).toHaveCount(7)
  await expect(news(page)).toHaveCount(0)
})

test('AI về lúc đang cuộn xuống dưới: vẫn thấy câu hỏi, bấm Xem thì về đầu trang xem chỗ mới', async ({ page }) => {
  await settle(page)
  const { give } = await holding(page)
  await newScene(page)
  await button(page, 'Không chờ, gợi ý không cần AI').click()
  await drawn(page, 3)
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  await expect(button(page, 'Xóa cảnh')).toBeInViewport()
  give()
  await expect(news(page)).toContainText(OFFER)
  await expect(news(page)).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(60)
  await button(page, 'Xem').click()
  await drawn(page, 5)
  await expect(page.locator('.stage')).toBeInViewport({ ratio: 1 })
})

test('rời màn chờ thì AI vẫn xem, quay lại thấy đúng chỗ đang dở', async ({ page }) => {
  await settle(page)
  const { calls, give } = await holding(page)
  await page.goto('/')
  await button(page, 'Chụp cảnh mới').click()
  await choose(page)
  await button(page, 'Gợi ý cho tôi').click()
  await expect.poll(() => calls.length).toBe(1)
  await page.goBack()
  await page.getByRole('link', { name: /AI đang xem 3 tấm/ }).click()
  await expect(page.locator('h1')).toHaveText('AI đang xem 3 tấm')
  await page.goBack()
  give()
  await page.getByRole('link', { name: /^Phố tường vàng Đã chụp 0 trong 5 chỗ/ }).click()
  await expect(cards(page)).toHaveCount(5)
  expect(calls).toHaveLength(1)
})

test('không đồng ý gửi ảnh: không gửi gì, vẫn có gợi ý, hỏi lại thì lại xin phép', async ({ page }) => {
  await settle(page, { aiConsentAt: undefined })
  const calls = await google(page, done)
  await newScene(page)
  await button(page, 'Không gửi').click()
  await expect(news(page)).toContainText(STOPPED)
  await drawn(page, 3)
  await button(page, 'Hỏi AI lại').click()
  await expect(page.getByText(QUESTION)).toBeVisible()
  expect(calls).toHaveLength(0)
  await button(page, 'Đồng ý, hỏi AI').click()
  await expect(news(page)).toContainText(OFFER)
})

test('chưa có khóa: không hỏi, không qua màn chờ. Hỏi AI lại thì đưa tới chỗ dán khóa', async ({ page }) => {
  await page.goto('/#/canh/moi')
  await choose(page)
  await expect(page.getByText('Chưa có khóa AI nên ảnh không gửi đi đâu.')).toBeVisible()
  await button(page, 'Gợi ý cho tôi').click()
  await expect(news(page)).toContainText('Chưa có khóa AI. Đang gợi ý từ thư viện.')
  await drawn(page, 3)
  await button(page, 'Hỏi AI lại').click()
  await expect(page.getByLabel('Khóa AI', { exact: true })).toBeVisible()
})

test('chọn món đồ để dựa: đổi dáng, chỗ đã dời thì giữ', async ({ page }) => {
  await newScene(page)
  await expect(page.getByRole('heading', { name: 'Ở đây có gì để dựa?' })).toBeVisible()
  await expect(page.locator('.chips button')).toHaveText(['Ghế', 'Tường', 'Bậc thềm', 'Cửa sổ', 'Lan can', 'Không có gì'])
  await drawn(page, 3)
  const poses = async () => (await inStore(page)).shots.map((s: { poseId: string }) => s.poseId),
    first = await poses()
  await stage(page).focus()
  await page.keyboard.press('ArrowRight')
  await button(page, 'Ghế').click()
  await expect(button(page, 'Ghế')).toHaveAttribute('aria-pressed', 'true')
  const seated = await poses()
  expect(seated[0]).toBe(first[0])
  expect(seated[1]).not.toBe(first[1])
  await drawn(page, 3)
  await cards(page).nth(1).click()
  await expect(page.getByText('Dáng này cần ghế. Kéo người tới đúng chỗ có ghế.')).toBeVisible()
  await page.reload()
  await expect(button(page, 'Ghế')).toHaveAttribute('aria-pressed', 'true')
  expect(await poses()).toEqual(seated)
  // Món nằm khuất bên phải, chọn rồi mở lại vẫn phải thấy
  await button(page, 'Không có gì').click()
  await expect(button(page, 'Không có gì')).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect
    .poll(async () => {
      const { x, width } = (await button(page, 'Không có gì').boundingBox())!
      return x >= 0 && x + width <= page.viewportSize()!.width
    })
    .toBe(true)
})

test('ô ảnh: giữ thứ tự, đổi, xóa, quá năm tấm, ảnh hỏng, ảnh 0,5x', async ({ page }) => {
  await page.goto('/#/canh/moi')
  const [a, b, c] = PHOTOS as [(typeof PHOTOS)[0], (typeof PHOTOS)[0], (typeof PHOTOS)[0]],
    broken = { name: 'IMG_0001.HEIC', mimeType: 'image/heic', buffer: Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypheic\0\0\0\0mif1heic'), Buffer.alloc(5000, 7)]) },
    look = (i: number) => cells(page).nth(i).evaluate((e) => getComputedStyle(e).backgroundImage)
  await choose(page, [a])
  await expect(page.getByText('Thêm góc khác thì gợi ý sẽ đa dạng hơn')).toBeVisible()
  await choose(page, [broken, { ...b, buffer: withFocal(b.buffer, 13) }, c, a, b])
  await expect(page.getByText('Tối đa 5 tấm, app lấy 5 tấm đầu.')).toBeVisible()
  await expect(page.getByText('Tấm này chụp 0,5x, chụp lại ở 1x sẽ chuẩn hơn')).toHaveCount(1)
  // Ảnh hỏng nói ngay trong ô của nó, các ô khác vẫn dùng được
  await expect(cells(page).nth(1)).toHaveText('Không mở được ảnh này, thử ảnh JPEG hoặc PNG')
  await expect(page.locator('.cell .num')).toHaveText(['1', '2', '3', '4'])
  await cells(page).nth(1).click()
  await button(page, 'Xóa ảnh này').click()
  await expect(cells(page)).toHaveCount(4)
  await expect(page.locator('.cell.empty')).toHaveCount(1)

  const before = await look(1)
  await cells(page).nth(1).click()
  await expect(cells(page).nth(1)).toHaveAttribute('aria-expanded', 'true')
  await page.getByLabel('Ảnh thay cho tấm này').setInputFiles(c)
  await expect(page.locator('.cell[aria-busy="true"]')).toHaveCount(0)
  await expect.poll(() => look(1)).not.toBe(before)
  await expect(page.getByText('Tấm này chụp 0,5x')).toHaveCount(0)
  await cells(page).nth(0).click()
  await button(page, 'Xóa tấm 1').click()
  await expect(cells(page)).toHaveCount(3)
  await button(page, 'Gợi ý cho tôi').click()
  await expect(cards(page).locator('span')).toHaveText(['Tấm 1', 'Tấm 2', 'Tấm 3'])
})

/** Chèn khối EXIF có tiêu cự quy đổi vào đầu một file JPEG */
function withFocal(jpeg: Buffer, focal: number) {
  const tiff = Buffer.alloc(44)
  tiff.write('II*\0', 0, 'latin1')
  tiff.writeUInt32LE(8, 4)
  // Bảng đầu có một dòng, chỉ sang bảng EXIF ở byte 26
  for (const [at, tag, kind, value] of [[8, 0x8769, 4, 26], [26, 0xa405, 3, focal]] as const) {
    tiff.writeUInt16LE(1, at)
    tiff.writeUInt16LE(tag, at + 2)
    tiff.writeUInt16LE(kind, at + 4)
    tiff.writeUInt32LE(1, at + 6)
    tiff.writeUInt32LE(value, at + 10)
  }
  const head = Buffer.from([0xff, 0xe1, 0, tiff.length + 8])
  return Buffer.concat([jpeg.subarray(0, 2), head, Buffer.from('Exif\0\0', 'latin1'), tiff, jpeg.subarray(2)])
}

test('năm ảnh 12 triệu điểm ảnh, thêm một ảnh HEIC máy không mở được: trang không sập', async ({ page }) => {
  await page.goto('/#/canh/moi')
  await page.getByLabel('Ảnh của chỗ đó').evaluate(async (input: HTMLInputElement) => {
    const files = new DataTransfer()
    for (let n = 0; n < 5; n++) {
      const c = Object.assign(document.createElement('canvas'), { width: 3024, height: 4032 }),
        x = c.getContext('2d')!
      for (let y = 0; y < 4032; y += 48)
        for (let i = 0; i < 3024; i += 48) {
          x.fillStyle = `hsl(${(i * 7 + y * 13 + n * 90) % 360} 60% ${40 + ((i ^ y) % 40)}%)`
          x.fillRect(i, y, 48, 48)
        }
      const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.95))
      files.items.add(new File([blob!], `to-${n}.jpg`, { type: 'image/jpeg' }))
      c.width = c.height = 0
    }
    input.files = files.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await expect(page.locator('.cell .num')).toHaveText(['1', '2', '3', '4', '5'], { timeout: 60_000 })
  await cells(page).nth(4).click()
  await page.getByLabel('Ảnh thay cho tấm này').setInputFiles({ name: 'a.heic', mimeType: 'image/heic', buffer: Buffer.from('\0\0\0\x18ftypheic\0\0\0\0mif1heic hỏng') })
  await expect(cells(page).nth(4)).toHaveText('Không mở được ảnh này, thử ảnh JPEG hoặc PNG')
  await button(page, 'Gợi ý cho tôi').click()
  await drawn(page, 3)
})

test.describe('lỡ tay và sự cố', () => {
  test.use({ allowed: [/Failed to load resource/] })
  test('chạm đúp nút Gợi ý: chỉ một cảnh, một lượt hỏi', async ({ page }) => {
    await settle(page)
    const { calls, give } = await holding(page)
    await page.goto('/#/canh/moi')
    await choose(page)
    await button(page, 'Gợi ý cho tôi').evaluate((b: HTMLButtonElement) => (b.click(), b.click()))
    await expect.poll(() => calls.length).toBe(1)
    give()
    await expect(cards(page)).toHaveCount(5)
    await home(page)
    await expect(page.locator('.list li')).toHaveCount(1)
    expect(calls).toHaveLength(1)
  })

  test('máy hết chỗ lúc lưu: ảnh còn trên màn, xóa bớt rồi bấm lại được', async ({ page }) => {
    await settle(page)
    await google(page, done)
    await page.goto('/#/canh/moi')
    await choose(page)
    await page.evaluate(() => {
      const p = IDBObjectStore.prototype,
        add = p.add
      p.add = function (this: IDBObjectStore, ...a: Parameters<typeof add>) {
        p.add = add
        void a
        throw new DOMException('Hết chỗ', 'QuotaExceededError')
      }
    })
    await button(page, 'Gợi ý cho tôi').click()
    await expect(page.getByText('Không lưu được cảnh này. Máy có thể đã hết chỗ trống, xóa bớt rồi bấm lại.')).toBeVisible()
    await expect(cells(page)).toHaveCount(3)
    await button(page, 'Gợi ý cho tôi').click()
    await expect(cards(page)).toHaveCount(5)
  })

  test('máy hết chỗ lúc ghi gợi ý: nói rõ, bấm Làm lại thì chạy tiếp', async ({ page }) => {
    await settle(page)
    const { calls, give } = await holding(page)
    await newScene(page)
    await expect.poll(() => calls.length).toBe(1)
    await page.evaluate(() => {
      const p = IDBObjectStore.prototype,
        put = p.put
      p.put = () => {
        throw new DOMException('Hết chỗ', 'QuotaExceededError')
      }
      addEventListener('xoa-bot', () => (p.put = put))
    })
    give()
    await expect(page.locator('h1')).toHaveText('Không lưu được gợi ý. Máy có thể đã hết chỗ trống, xóa bớt rồi làm lại.')
    await page.evaluate(() => dispatchEvent(new Event('xoa-bot')))
    await button(page, 'Làm lại').click()
    await expect(cards(page)).toHaveCount(5)
  })

  test('xóa cảnh lúc AI đang xem: về trang Cảnh, AI trả lời cũng không dựng lại', async ({ page }) => {
    await settle(page)
    const { calls, give } = await holding(page)
    await newScene(page)
    await expect.poll(() => calls.length).toBe(1)
    await button(page, 'Không chờ, gợi ý không cần AI').click()
    await button(page, 'Xóa cảnh').click()
    await page.locator('.btn.main', { hasText: 'Xóa cảnh' }).click()
    await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
    give()
    await page.reload()
    await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
    expect(calls).toHaveLength(1)
  })

  test('hai cảnh hỏi liền nhau: của ai về nấy', async ({ page }) => {
    await settle(page, { aiModel: MODELS[0] })
    const waiting: (() => void)[] = [],
      calls = await google(page, async (r, n) => {
        await new Promise<void>((ok) => waiting.push(ok))
        await (n === 1 ? done(r) : quota(r))
      })
    await newScene(page)
    await expect.poll(() => calls.length).toBe(1)
    await page.goto('/#/canh/moi')
    await choose(page, PHOTOS.slice(0, 1))
    await button(page, 'Gợi ý cho tôi').click()
    await expect.poll(() => calls.length).toBe(2)
    await expect(page.locator('h1')).toHaveText('AI đang xem 1 tấm')
    waiting[1]!()
    await expect(news(page)).toContainText(BUSY)
    await home(page)
    await expect(page.locator('.list li')).toHaveCount(2)
    await expect(page.locator('.list li').nth(1)).toContainText('AI đang xem 3 tấm')
    waiting[0]!()
    await expect(page.locator('.list li').nth(1)).toContainText('Phố tường vàng')
    await expect(page.locator('.list li').nth(0)).toContainText('Đã chụp 0 trong 3 chỗ')
  })
})

for (const width of [360, 390, 430])
  test(`bề rộng ${width}: không tràn ngang, nút đủ cao`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await settle(page, { aiConsentAt: undefined })
    const { give } = await holding(page),
      check = async (where: string) => {
        expect(await page.evaluate(() => document.documentElement.scrollWidth), where).toBeLessThanOrEqual(width)
        const small = await page.locator('main button:visible, main a:visible, main input:visible').evaluateAll((all) =>
          all
            .filter((b) => !b.closest('.bars'))
            .map((b) => [b.textContent || b.getAttribute('aria-label'), Math.round(b.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().height)] as const)
            .filter(([, w, h]) => w < 44 || h < 44),
        )
        expect(small, where).toEqual([])
      }
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
    await check('trang Cảnh chưa có cảnh')
    await button(page, 'Chụp cảnh mới').click()
    await choose(page)
    await cells(page).first().click()
    await check('cảnh mới')
    await button(page, 'Gợi ý cho tôi').click()
    await check('xin phép gửi ảnh')
    await button(page, 'Đồng ý, hỏi AI').click()
    await expect(page.locator('h1')).toHaveText('AI đang xem 3 tấm')
    await check('chờ AI')
    await button(page, 'Không chờ, gợi ý không cần AI').click()
    await drawn(page, 3)
    await check('cảnh không có AI')
    give()
    await expect(news(page)).toContainText(OFFER)
    await check('AI về sau')
    await button(page, 'Xem').click()
    await expect(cards(page)).toHaveCount(5)
    await home(page)
    await check('trang Cảnh')
  })
