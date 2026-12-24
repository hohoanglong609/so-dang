// Trang chấm AI (#/thu/ai). Không bài nào gọi ra ngoài: mọi lời gọi tới Google đều được trả lời giả ngay trong trình duyệt.
import { readFileSync } from 'node:fs'
import { expect, test as base, type Page, type Route } from '@playwright/test'
import { holdsSwipe, openedFrom } from './scene-page'
import { MODELS } from '../src/ai/models'

const KEY = 'khoa-gia+e2e/123'
const ANSWER = readFileSync('mau/ket-qua-ai-mau.json', 'utf8')
// Đưa ảnh qua bộ nhớ: WebKit của Playwright trên Windows đọc file từ ổ đĩa lúc được lúc không
const PHOTOS = [1, 2, 3].map((n) => ({ name: `pho-${n}.jpg`, mimeType: 'image/jpeg', buffer: readFileSync(`public/canh-mau/pho-${n}.jpg`) }))
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }

/** Lỗi mạng giả vẫn hiện trong bảng điều khiển, bài nào cố ý làm hỏng mạng thì ghi vào allowed */
const test = base.extend<{ allowed: RegExp[]; quietConsole: void }>({
  allowed: async ({}, use) => use([]),
  quietConsole: [
    async ({ context, page, allowed }, use) => {
      await openedFrom(context, true)
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && errors.push(m.text()))
      await page.route(/googleapis\.com/, (r) => r.abort())
      await use()
      expect(errors.filter((e) => !allowed.some((a) => a.test(e))), 'lỗi trong bảng điều khiển').toEqual([])
    },
    { auto: true },
  ],
})
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }),
  mark = (page: Page, spot: number, name: string) => page.getByRole('group', { name: `Chấm chỗ ${spot}`, exact: true }).getByRole('button', { name }),
  boards = (page: Page) => page.locator('.stage canvas')
const open = async (page: Page) => {
  await page.goto('/#/thu/ai')
  await expect(page.getByRole('heading', { name: 'Chấm thử AI' })).toBeVisible()
}
const sample = async (page: Page) => {
  await button(page, 'Dùng kết quả mẫu').click()
  await expect(page.getByRole('heading', { name: 'Phố tường vàng' })).toBeVisible({ timeout: 60_000 })
  await expect(boards(page)).toHaveCount(3)
}
/** Trả lời giả của Google. Trả về các lần gọi thật sự, không tính câu hỏi thăm trước (OPTIONS) */
const google = async (page: Page, reply: (r: Route, n: number) => Promise<void> | void) => {
  const calls: { url: string; body: any }[] = []
  await page.route(/googleapis\.com/, async (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS })
    calls.push({ url: r.request().url(), body: r.request().postDataJSON() })
    await reply(r, calls.length)
  })
  return calls
}
const json = (r: Route, status: number, body: unknown) => r.fulfill({ status, headers: CORS, contentType: 'application/json', body: JSON.stringify(body) })
const done = (r: Route) =>
  json(r, 200, { id: 'i', object: 'interaction', status: 'completed', model: 'gemini-4-hydrogen', created: '2026-12-23T00:00:00Z', updated: '2026-12-23T00:00:00Z', steps: [{ type: 'model_output', content: [{ type: 'text', text: ANSWER }] }] })
const askAi = async (page: Page, files = PHOTOS) => {
  await page.locator('input[type=file]').setInputFiles(files)
  await expect(button(page, 'Chọn lại ảnh')).toBeEnabled()
  await page.getByLabel('Khóa AI').fill(KEY)
  await button(page, 'Hỏi AI').click()
  await button(page, 'Đồng ý, hỏi AI').click()
}

test('kết quả mẫu: hiện đủ chỗ, chấm, kéo, tải lại vẫn còn, không cộng hai lần', async ({ page }) => {
  await open(page)
  await sample(page)
  await expect(page.getByRole('article')).toHaveCount(5)
  await expect(page.getByText('Chưa chấm cảnh nào.')).toHaveCount(0)

  await mark(page, 1, 'Đúng chỗ').click()
  await mark(page, 1, 'Đúng cỡ').click()
  await mark(page, 2, 'Muốn chụp theo').click()
  await expect(mark(page, 1, 'Đúng chỗ')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('1 trong 5 chỗ')).toBeVisible()

  await boards(page).first().focus()
  await page.keyboard.press('ArrowRight')
  await expect(button(page, 'Về như gợi ý')).toBeVisible()
  await expect(page.getByText('1 chỗ', { exact: true }).first()).toBeVisible()
  await button(page, 'Về như gợi ý').click()
  await expect(button(page, 'Về như gợi ý')).toHaveCount(0)

  await page.reload()
  await sample(page)
  await expect(mark(page, 1, 'Đúng cỡ')).toHaveAttribute('aria-pressed', 'true')
  await expect(mark(page, 3, 'Đúng chỗ')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByText('1 trong 5 chỗ')).toBeVisible()
  await expect(page.getByText('1 trong 1 cảnh')).toBeVisible()
})

test('kéo người sát mép không thành vuốt lùi trang, mất phần đang chấm', async ({ page }) => {
  await open(page)
  await sample(page)
  expect(await holdsSwipe(boards(page).first(), 5)).toBe(true)
})

test('gửi ảnh thật: nói trước một lần, gọi đúng một lần, khóa không nằm lại ở đâu', async ({ page }) => {
  const calls = await google(page, done)
  await open(page)
  await page.locator('input[type=file]').setInputFiles(PHOTOS)
  await expect(button(page, 'Chọn lại ảnh')).toBeEnabled()
  await page.getByLabel('Khóa AI').fill(KEY)
  await button(page, 'Hỏi AI').click()
  await expect(page.getByText('Ảnh cảnh sẽ được gửi cho Google và có thể được dùng để cải thiện sản phẩm của họ. Chỉ gửi ảnh không có mặt người.')).toBeVisible()
  expect(calls).toHaveLength(0)
  await button(page, 'Đồng ý, hỏi AI').click()
  await expect(page.getByRole('heading', { name: 'Phố tường vàng' })).toBeVisible({ timeout: 60_000 })
  expect(calls).toHaveLength(1)
  expect(calls[0]!.url).not.toContain('khoa')
  expect(calls[0]!.body.store).toBe(false)
  const sent = calls[0]!.body.input.filter((q: any) => q.type === 'image')
  expect(sent).toHaveLength(3)
  for (const q of sent) expect(q.data).toMatch(/^\/9j\//) // JPEG, không có phần data: đứng trước

  await mark(page, 1, 'Đúng chỗ').click()
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Tải bảng chấm').click()]),
    text = readFileSync((await file.path())!, 'utf8'),
    table = JSON.parse(text)
  expect(file.suggestedFilename()).toMatch(/^bang-cham-ai-\d{4}-\d\d-\d\d\.json$/)
  expect(table.scenes).toHaveLength(1)
  expect(calls[0]!.body.model).toBe('gemini-helium')
  expect(table.scenes[0]).toMatchObject({ model: 'gemini-helium', people: 1, photoCount: 3, graded: true })
  expect(table.scenes[0].spots[0]).toMatchObject({ photo: 1, place: true, size: false, want: false, moved: false })
  expect(text).not.toContain(KEY)
  const kept = await page.evaluate(() => ({ local: JSON.stringify(localStorage), session: Object.values(sessionStorage) }))
  expect(kept.local).not.toContain(KEY)
  expect(kept.session).toEqual([KEY])

  await button(page, 'Hỏi AI').click()
  await expect.poll(() => calls.length).toBe(2)
  await expect(page.getByText('Ảnh cảnh sẽ được gửi cho Google')).toHaveCount(0)
})

test('hỏi lại cùng bộ ảnh: bảng ghi một cảnh, hai lần hỏi', async ({ page }) => {
  const calls = await google(page, done)
  await open(page)
  await askAi(page)
  const title = page.getByRole('heading', { name: 'Phố tường vàng' })
  await expect(title).toBeVisible({ timeout: 60_000 })
  await mark(page, 1, 'Đúng chỗ').click()
  await expect(page.getByText('1 cảnh', { exact: true })).toBeVisible()
  // Tải lại trang rồi chọn lại đúng các ảnh đó, khác thứ tự
  await page.reload()
  await page.locator('input[type=file]').setInputFiles([...PHOTOS].reverse())
  await expect(button(page, 'Chọn lại ảnh')).toBeEnabled()
  await button(page, 'Hỏi AI').click()
  await expect(title).toBeVisible({ timeout: 60_000 })
  expect(calls).toHaveLength(2)
  await mark(page, 1, 'Đúng chỗ').click()
  await expect(page.getByText('1 cảnh, 2 lần hỏi')).toBeVisible()
  await expect(page.getByText('Chấm thêm 9 cảnh nữa mới kết luận được.')).toBeVisible()
})

test('bấm Dừng lúc đang đặt người: nói rõ và ghi vào bảng', async ({ page }) => {
  await google(page, done)
  await open(page)
  // Phần đặt người chỉ dài vài trăm mili giây, nên để trang tự bấm ngay khi nó bắt đầu
  await page.evaluate(() => {
    new MutationObserver((_, o) => {
      if (!document.querySelector('[role=status]')?.textContent?.includes('Đang đặt người')) return
      o.disconnect()
      ;[...document.querySelectorAll('button')].find((b) => b.textContent === 'Dừng')!.click()
    }).observe(document.body, { childList: true, subtree: true, characterData: true })
  })
  await askAi(page)
  await expect(page.getByRole('alert')).toContainText('Đã dừng hỏi AI.')
  await expect(page.getByText('tự dừng 1')).toBeVisible()
  await expect(button(page, 'Hỏi AI')).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(0)
})

test.describe('ảnh mẫu không tải được', () => {
  test.use({ allowed: [/Failed to load resource/] })
  for (const [name, reply] of [['mất mạng', (r: Route) => r.abort()], ['máy chủ báo không có', (r: Route) => r.fulfill({ status: 404, body: '' })]] as const)
    test(name, async ({ page }) => {
      await page.route(/canh-mau/, reply)
      await open(page)
      await button(page, 'Dùng kết quả mẫu').click()
      await expect(page.getByRole('alert')).toHaveText('Chưa tải được cảnh mẫu, kiểm tra mạng rồi thử lại.')
    })
})

test.describe('lần gọi hỏng', () => {
  test.use({ allowed: [/Failed to load resource/] })
  test('hết lượt: đúng một lần gọi, nói phải làm gì, ghi vào bảng', async ({ page }) => {
    const calls = await google(page, (r) => json(r, 429, { error: { code: 'rate_limit_exceeded', message: 'Resource has been exhausted' } }))
    await open(page)
    await page.getByLabel('Model').selectOption('gemini-4-hydrogen')
    await askAi(page)
    await expect(page.getByRole('alert')).toContainText('AI đang bận hoặc hết lượt miễn phí. Đợi chừng 10 phút rồi hỏi lại, hoặc để Model ở "Tự chọn".')
    await page.waitForTimeout(3000) // thư viện mà tự gọi lại thì lần hai tới trong khoảng này
    expect(calls).toHaveLength(1)
    await expect(page.getByText('bận hoặc hết lượt 1')).toBeVisible()
  })
  test('model đầu quá tải: tự hỏi model sau, điểm ghi cho model đã trả lời, lần sau khỏi hỏi model bận', async ({ page }) => {
    const calls = await google(page, (r, n) => (n === 1 ? json(r, 503, { error: { code: 'service_unavailable', message: 'gemini-helium is currently experiencing high demand' } }) : done(r)))
    await open(page)
    await askAi(page)
    await expect(page.getByRole('heading', { name: 'Phố tường vàng' })).toBeVisible({ timeout: 60_000 })
    expect(calls.map((c) => c.body.model)).toEqual(['gemini-helium', 'gemini-robotics-er-2-preview'])
    expect(calls[1]!.url).toContain('/v1beta/')
    await expect(page.getByText(/^gemini-robotics-er-2-preview, chờ/)).toBeVisible()
    await expect(page.getByText('bận hoặc hết lượt 1')).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
    await button(page, 'Hỏi AI').click()
    await expect.poll(() => calls.length).toBe(3)
    expect(calls[2]!.body.model).toBe('gemini-robotics-er-2-preview')
  })
  test('model nào cũng bận: hỏi mỗi model đúng một lần rồi nói rõ', async ({ page }) => {
    const calls = await google(page, (r) => json(r, 503, { error: { code: 'service_unavailable', message: 'high demand' } }))
    await open(page)
    await askAi(page)
    await expect(page.getByRole('alert')).toContainText(`AI đang bận hoặc hết lượt miễn phí. Đã hỏi cả ${MODELS.length} model đều vậy. Đợi chừng 10 phút rồi hỏi lại.`)
    await expect(page.getByRole('alert')).toContainText('gemini-helium 503, gemini-robotics-er-2-preview 503')
    expect(new Set(calls.map((c) => c.body.model)).size).toBe(MODELS.length)
    expect(calls).toHaveLength(MODELS.length)
  })
  test('khóa sai: không để lộ khóa', async ({ page }) => {
    const calls = await google(page, (r) => json(r, 400, { error: { code: 'invalid_request', message: `API key not valid: ${encodeURIComponent(KEY)}` } }))
    await open(page)
    await askAi(page)
    await expect(page.getByRole('alert')).toContainText('Khóa AI chưa dùng được. Khóa mới tạo cần khoảng một phút mới chạy.')
    await expect(page.getByRole('alert')).toContainText('***')
    expect(await page.locator('body').innerText()).not.toContain('khoa-gia')
    expect(calls).toHaveLength(1)
  })
  test('bấm Dừng khi đang chờ, rồi mất mạng', async ({ page }) => {
    let offline = false
    const calls = await google(page, (r) => (offline ? r.abort('internetdisconnected') : undefined))
    await open(page)
    await askAi(page)
    await expect.poll(() => calls.length).toBe(1)
    await expect(page.getByRole('status').filter({ hasText: 'Đang hỏi AI' })).toContainText('giây')
    await button(page, 'Dừng').click()
    await expect(page.getByRole('alert')).toContainText('Đã dừng hỏi AI.')
    offline = true
    await button(page, 'Hỏi AI').click()
    await expect(page.getByRole('alert')).toContainText('Đang mất mạng.')
    expect(calls).toHaveLength(2)
  })
})

test('chọn quá 5 ảnh thì lấy 5 ảnh đầu, xóa bảng phải bấm hai lần', async ({ page }) => {
  await open(page)
  await page.locator('input[type=file]').setInputFiles([...PHOTOS, ...PHOTOS])
  await expect(page.getByText('Đã chọn 6 ảnh, trang này lấy 5 ảnh đầu.')).toBeVisible()
  await expect(page.getByRole('img', { name: /^Tấm \d$/ })).toHaveCount(5)
  await sample(page)
  await button(page, 'Không chỗ nào đạt').click()
  await button(page, 'Xóa bảng chấm').click()
  await button(page, 'Giữ lại').click()
  await expect(page.getByText('0 trong 5 chỗ')).toBeVisible()
  await button(page, 'Xóa bảng chấm').click()
  await button(page, 'Xóa hẳn').click()
  await expect(page.getByText('Chưa chấm cảnh nào.')).toBeVisible()
})

for (const width of [360, 390, 430])
  test(`bề rộng ${width}: không tràn ngang, nút đủ cao`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await open(page)
    await sample(page)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    const small = await page.locator('main button, main select, main input:visible').evaluateAll((all) => all.map((b) => [b.textContent || b.tagName, Math.round(b.getBoundingClientRect().height)] as const).filter(([, h]) => h < 44))
    expect(small).toEqual([])
  })

test('AI trả lời xong thì mở được thành cảnh để chụp theo, về trang đầu còn đường vào lại', async ({ page }) => {
  await google(page, done)
  await open(page)
  await askAi(page)
  await expect(page.getByRole('heading', { name: 'Phố tường vàng' })).toBeVisible({ timeout: 60_000 })
  await button(page, 'Mở cảnh này để chụp theo').click()
  await expect(page).toHaveURL(/#\/canh\/[0-9a-f-]{36}\?cho=1&hinh=chup$/)
  await expect(page.locator('.stage canvas[data-step="shoot-0"]')).toBeVisible()
  await expect(page.locator('.steps button').nth(1)).toContainText(/(Tiến|Lùi) \d+ bước/)
  await button(page, 'Chọn chỗ').click()
  await expect(page.locator('.results button')).toHaveCount(5)
  await button(page, 'Về trang Cảnh').click()
  await page.getByRole('link', { name: 'Phố tường vàng', exact: true }).click()
  await expect(page.locator('.results button')).toHaveCount(5)
})
