// Cài đặt, Kiểm tra máy, Cách cài app, và mở lại đúng chỗ đang xem. Không bài nào gọi ra ngoài: Google được trả lời giả trong trình duyệt.
import { expect, type Page, type Route } from '@playwright/test'
import { atStep, button, lesson, open, ready, say, stage, steps, test } from './scene-page'

const KEY = 'khoa-gia+e2e/123',
  UNSAVED = 'Chưa lưu được thay đổi vừa rồi. Máy có thể đã hết chỗ trống, xóa bớt rồi làm lại.',
  SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1',
  /** Bấm biểu tượng trên màn hình chính: app mở lại từ địa chỉ gốc, không có phần đuôi */
  openIcon = (page: Page) => page.goto('/'),
  home = (page: Page) => page.getByRole('link', { name: 'Xem thử với cảnh mẫu' }),
  key = (page: Page) => page.getByLabel('Khóa AI', { exact: true }),
  tab = (page: Page, name: string) => page.locator('.tabs').getByRole('link', { name })
const settings = async (page: Page) => {
  await page.goto('/#/cai-dat')
  await expect(page.locator('h1')).toHaveText('Cài đặt')
}
const diagnostics = async (page: Page) => {
  await page.goto('/#/cai-dat/may')
  await expect(page.locator('h1')).toHaveText('Kiểm tra máy')
}
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
/** Trả lời giả của Google. Trả về khóa đi theo từng lần gọi */
const google = async (page: Page, reply: (r: Route) => Promise<void>) => {
  const keys: (string | undefined)[] = []
  await page.route(/googleapis\.com/, async (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS })
    keys.push(r.request().headers()['x-goog-api-key'])
    await reply(r)
  })
  return keys
}
const json = (r: Route, status: number, body: unknown) => r.fulfill({ status, headers: CORS, contentType: 'application/json', body: JSON.stringify(body) }),
  hello = (r: Route) =>
    json(r, 200, { id: 'i', object: 'interaction', status: 'completed', model: 'm', created: '2026-12-24T00:00:00Z', updated: '2026-12-24T00:00:00Z', steps: [{ type: 'model_output', content: [{ type: 'text', text: '{"ok":true}' }] }] })
/** Ổ đĩa giả còn chừng này MB trống. Ghi 200 MB thật ở mỗi bài thử thì chậm */
const disk = (page: Page, freeMb: number) =>
  page.addInitScript((free) => {
    let size = 0
    const file = {
        createWritable: async () => ({
          write: async (piece: Uint8Array) => {
            if ((size += piece.length) > free * 1e6) throw new DOMException('Hết chỗ', 'QuotaExceededError')
          },
          close: async () => {},
          abort: async () => {},
        }),
        getFile: async () => ({ size }),
      },
      storage = { estimate: async () => ({ quota: 60e9, usage: 35.4e6 }), getDirectory: async () => ({ removeEntry: async () => void (size = 0), getFileHandle: async () => file }) }
    Object.defineProperty(navigator, 'storage', { value: storage, configurable: true })
  }, freeMb)
/** Bộ nhớ tạm giả. Trả về cách đọc lại chữ vừa chép */
const clipboard = async (page: Page) => {
  await page.addInitScript(() => {
    const w = window as unknown as { copied: string }
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => void (w.copied = t) }, configurable: true })
  })
  return () => page.evaluate(() => (window as unknown as { copied: string }).copied)
}
const check = (page: Page, text: string) => page.locator('.checks li', { hasText: text })
/**
 * Đợi mọi dòng của máy đo xong rồi mới chép: dòng nào đổi thì bản chép trước đó thành bản cũ, app bỏ câu báo.
 * Dòng "Mở khi mất mạng" luôn mất 2 giây ở bản dev, nên chép sớm là chạy đua với nó
 */
const measured = async (page: Page) => {
  await expect(page.locator('.facts')).toContainText('Mở khi mất mạngChưa được')
  await expect(page.locator('.facts')).not.toContainText('Đang xem')
  await expect(page.locator('.facts')).toContainText(/Dựng một dáng[\d,]+ giây/)
  await expect(page.locator('.checks li[data-state="wait"]')).toHaveCount(0)
}

/* ---------- Cài đặt ---------- */
test('dán khóa một lần là nhớ, chữ trong ô luôn che, xóa thì hỏi lại', async ({ page }) => {
  await page.goto('/')
  await tab(page, 'Cài đặt').click()
  await expect(page.locator('h1')).toHaveText('Cài đặt')
  await expect(button(page, 'Xóa khóa')).toHaveCount(0)
  await key(page).fill(` ${KEY}\n`)
  await expect(key(page)).toHaveAttribute('type', 'password')
  await page.reload()
  await expect(key(page)).toHaveValue(KEY)
  expect(await page.locator('body').innerText()).not.toContain(KEY)

  await button(page, 'Xóa khóa').click()
  await button(page, 'Giữ lại').click()
  await expect(key(page)).toHaveValue(KEY)
  await button(page, 'Xóa khóa').click()
  await button(page, 'Xóa khóa').click()
  await expect(key(page)).toHaveValue('')
  await expect(button(page, 'Xóa khóa')).toHaveCount(0)
  await page.reload()
  await expect(key(page)).toHaveValue('')
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(KEY)
  await tab(page, 'Cảnh').click()
  await expect(home(page)).toBeVisible()
})

test.describe('giờ Việt Nam', () => {
  test.use({ timezoneId: 'Asia/Ho_Chi_Minh' })
  test('hôm nay đã hỏi AI mấy lần, Google đếm lại lúc mấy giờ', async ({ page }) => {
    await settings(page)
    // Mùa đông 15 giờ, mùa hè 14 giờ
    await expect(page.getByText(/^Hôm nay chưa hỏi AI lần nào\. Google đếm lại lúc 1[45]:00\.$/)).toBeVisible()
    await page.evaluate(async () => {
      const path = '/src/ai/quota.ts',
        { countCall } = await import(/* @vite-ignore */ path)
      for (let i = 0; i < 12; i++) countCall(i % 2 ? 'gemini-helium' : 'gemma-4-31b-it')
    })
    await page.reload()
    await expect(page.getByText(/^Hôm nay đã hỏi AI 12 lần\. Google đếm lại lúc 1[45]:00\.$/)).toBeVisible()
  })
})

test('chọn model và chọn không tự chạy bài: nhớ, và bài đứng yên chờ bấm', async ({ page }) => {
  await settings(page)
  const model = page.getByLabel('Model')
  await expect(model.locator('option').first()).toHaveText('Tự chọn')
  await expect(model).toHaveValue('tu-chon')
  await expect(button(page, 'Có')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('label + p')).toHaveText('Model nào bận hay hết lượt thì app hỏi model khác.')
  // Chọn theo câu nói thường, tên thật để nhỏ bên dưới
  await model.selectOption('Nhanh, dùng hằng ngày')
  await expect(page.locator('label + p')).toHaveText('gemini-3.8-flash')
  await button(page, 'Không').click()
  await page.reload()
  await expect(model).toHaveValue('gemini-3.8-flash')
  await expect(button(page, 'Không')).toHaveAttribute('aria-pressed', 'true')

  await open(page)
  for (const [name, kind] of [['Tạo dáng', 'pose'], ['Cách chụp', 'shoot']] as const) {
    await button(page, name).click()
    await atStep(page, `${kind}-0`)
    await expect(button(page, 'Chạy tiếp')).toBeVisible()
    await button(page, 'Chạy tiếp').click()
    await expect(button(page, 'Tạm dừng')).toBeVisible()
    await atStep(page, `${kind}-1`)
  }
})

test('máy không cho lưu: nói ra, và khóa vừa dán vẫn dùng được tới khi đóng app', async ({ page }) => {
  await settings(page)
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Hết chỗ', 'QuotaExceededError')
    }
  })
  await key(page).fill(KEY)
  await expect(page.getByText(UNSAVED)).toBeVisible()
  await button(page, 'Kiểm tra máy').click()
  await page.goBack()
  await expect(key(page)).toHaveValue(KEY)
})

/* ---------- Kiểm tra máy ---------- */
test('kiểm tra trước khi đi: từng dòng được hay chưa, dòng nào chưa thì nói làm gì', async ({ page }) => {
  await disk(page, 120)
  await settings(page)
  await button(page, 'Kiểm tra máy').click()
  await expect(page.locator('h1')).toHaveText('Kiểm tra máy')
  await expect(page.locator('.checks li')).toHaveCount(0)
  await button(page, 'Kiểm tra trước khi đi').click()
  await expect(check(page, 'Chưa có khóa AI.')).toHaveAttribute('data-state', 'no')
  await expect(check(page, 'Chưa có khóa AI.')).toContainText('Vào Cài đặt, dán khóa vào ô Khóa AI.')
  await expect(check(page, 'Máy còn dưới 200 MB trống.')).toContainText('Vào Cài đặt của iPhone, Cài đặt chung, Dung lượng iPhone để xóa bớt.')
  // Bản dev không có phần giữ file. Bản thật thì e2e/new-version.spec.ts thử
  await expect(check(page, 'App chưa mở được khi mất mạng.')).toHaveAttribute('data-state', 'no')
  await expect(page.locator('.checks li')).toHaveCount(3)
  await expect(button(page, 'Kiểm tra trước khi đi')).toBeEnabled()
  await button(page, 'Cài đặt').click()
  await expect(page.locator('h1')).toHaveText('Cài đặt')
})

for (const [says, kept] of [
  ['Có', true],
  ['Chưa, cài app lên màn hình chính rồi mở lại', false],
  ['Máy không cho biết', null],
] as const)
  test(`giữ dữ liệu lâu dài: "${says}", trên màn và trong báo cáo`, async ({ page }) => {
    await page.addInitScript((kept) => {
      const storage = kept === null ? undefined : { persisted: async () => false, persist: async () => kept }
      Object.defineProperty(navigator, 'storage', { value: storage, configurable: true })
    }, kept)
    const pasted = await clipboard(page)
    await diagnostics(page)
    await expect(page.locator('.facts dt', { hasText: 'Giữ dữ liệu lâu dài' }).locator('+ dd')).toHaveText(says)
    await measured(page)
    await button(page, 'Chép báo cáo').click()
    await expect(page.getByText('Đã chép báo cáo.')).toBeVisible()
    expect((await pasted()).split('\n')).toContain(`Giữ dữ liệu lâu dài: ${says}`)
  })

test('khóa trả lời được, máy còn chỗ', async ({ page }) => {
  await disk(page, 900)
  const keys = await google(page, hello)
  await settings(page)
  await key(page).fill(KEY)
  await button(page, 'Kiểm tra máy').click()
  await button(page, 'Kiểm tra trước khi đi').click()
  await expect(check(page, 'Khóa AI trả lời được.')).toHaveAttribute('data-state', 'ok')
  await expect(check(page, 'Máy còn trên 200 MB trống.')).toHaveAttribute('data-state', 'ok')
  expect(keys).toEqual([KEY])
  // Lần hỏi thử cũng tính vào số lần trong ngày
  await button(page, 'Cài đặt').click()
  await expect(page.getByText(/^Hôm nay đã hỏi AI 1 lần\./)).toBeVisible()
})

test.describe('AI không trả lời', () => {
  test.use({ allowed: [/Failed to load resource/] })
  test('khóa sai: nói làm gì, ghi vào sổ lỗi, báo cáo chép ra không có khóa', async ({ page }) => {
    await disk(page, 900)
    const pasted = await clipboard(page)
    await google(page, (r) => json(r, 400, { error: { code: 400, message: `API key not valid: ${KEY}`, status: 'INVALID_ARGUMENT' } }))
    await settings(page)
    await key(page).fill(KEY)
    await diagnostics(page)
    await expect(page.getByText('Chưa có lỗi nào.')).toBeVisible()
    await button(page, 'Kiểm tra trước khi đi').click()
    const row = check(page, 'Khóa AI chưa dùng được. Khóa mới tạo cần khoảng một phút mới chạy.')
    await expect(row).toHaveAttribute('data-state', 'no')
    await expect(row).toContainText('Đợi một phút rồi bấm kiểm tra lại. Vẫn vậy thì chép lại khóa từ AI Studio.')
    await expect(page.locator('.log li')).toHaveCount(1)
    await expect(page.locator('.log')).toContainText('API key not valid: ***')
    await measured(page)
    await button(page, 'Chép báo cáo').click()
    await expect(page.getByText('Đã chép báo cáo.')).toBeVisible()
    const copied = await pasted()
    for (const line of ['Sổ Dáng, báo cáo máy', 'Phiên bản app: 0.', 'Phiên bản iOS: ', 'Đang mở từ: Màn hình chính', 'Mở khi mất mạng: Chưa được', 'Dung lượng đã dùng: 35 MB', 'Dựng một dáng: ', 'Khóa AI chưa dùng được', '1 lỗi gần nhất:', '***'])
      expect(copied).toContain(line)
    expect(copied).not.toContain(KEY)
    expect(await page.locator('body').innerText()).not.toContain(KEY)
  })
})

test('màn thấp: kéo xuống cuối Cài đặt rồi mở Kiểm tra máy thì đứng ở đầu trang', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 600 })
  await settings(page)
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0)
  await button(page, 'Kiểm tra máy').click()
  await expect(page.locator('h1')).toHaveText('Kiểm tra máy')
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('chép xong: câu báo hiện trọn trong tầm mắt. Kết quả đổi thì thôi nói là đã chép', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 })
  await disk(page, 900)
  const pasted = await clipboard(page),
    said = page.getByText('Đã chép báo cáo.')
  await diagnostics(page)
  await measured(page)
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await button(page, 'Chép báo cáo').click()
  await expect(said).toBeInViewport({ ratio: 1 })
  expect(await pasted()).toContain('Kiểm tra trước khi đi: Chưa bấm')
  await button(page, 'Kiểm tra trước khi đi').click()
  await expect(check(page, 'Chưa có khóa AI.')).toBeVisible()
  await expect(said).toHaveCount(0)
  await measured(page)
  await button(page, 'Chép báo cáo').click()
  await expect(said).toBeVisible()
  expect(await pasted()).toContain('Kiểm tra trước khi đi: Chưa có khóa AI.')
})

test.describe('lỗi trong app', () => {
  test.use({ allowed: [/thử cho hỏng/] })
  test('lỗi không ai bắt vào sổ, mở lại app vẫn còn, lặp lại thì đếm', async ({ page }) => {
    await open(page)
    // Đợi từng lỗi nổ xong rồi mới đi tiếp: máy bận thì lỗi thứ hai có khi nổ lúc đã sang màn khác, thành hai dòng
    for (let i = 0; i < 2; i++)
      await page.evaluate(
        () =>
          new Promise<void>((thrown) =>
            setTimeout(() => {
              setTimeout(thrown)
              throw new Error('thử cho hỏng')
            }),
          ),
      )
    await diagnostics(page)
    await expect(page.locator('.log li')).toHaveCount(1)
    await expect(page.locator('.log')).toContainText('thử cho hỏng')
    await expect(page.locator('.log')).toContainText('2 lần')
    await expect(page.locator('.log')).toContainText('#/canh/mau?cho=1&hinh=canh')
  })
  test('màn cảnh chỉ nói là chưa lưu được, còn vì sao thì nằm ở sổ lỗi', async ({ page }) => {
    await open(page)
    await page.evaluate(() => {
      IDBObjectStore.prototype.put = () => {
        throw new DOMException('Ổ đĩa đầy', 'QuotaExceededError')
      }
    })
    await button(page, 'Lật người').click()
    await expect(page.getByText(UNSAVED)).toBeVisible()
    await diagnostics(page)
    await expect(page.locator('.log')).toContainText('Ổ đĩa đầy')
    await expect(page.locator('.log')).toContainText('Lưu cảnh')
  })
})

test('không có chỗ chép của trình duyệt (mở qua http): vẫn chép được', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { copied: string }
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
    document.execCommand = (what) => {
      w.copied = what === 'copy' ? (document.activeElement as HTMLTextAreaElement).value : ''
      return true
    }
  })
  await diagnostics(page)
  await measured(page)
  await button(page, 'Chép báo cáo').click()
  await expect(page.getByText('Đã chép báo cáo.')).toBeVisible()
  expect(await page.evaluate(() => (window as unknown as { copied: string }).copied)).toContain('Sổ Dáng, báo cáo máy')
  await expect(page.locator('textarea')).toHaveCount(0)
})

test('trình duyệt không cho chép: hiện báo cáo ra để tự chép', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw new DOMException('Không cho', 'NotAllowedError') } }, configurable: true })
    document.execCommand = () => false
  })
  await diagnostics(page)
  await measured(page)
  await button(page, 'Chép báo cáo').click()
  await expect(page.getByText('Máy không cho chép tự động. Chạm vào ô dưới, chọn tất cả rồi chép.')).toBeVisible()
  expect(await page.locator('textarea').inputValue()).toContain('Sổ Dáng, báo cáo máy')
})

test.describe('camera trong app', () => {
  const fake = (page: Page, how: 'chay' | 'tat' | 'tu-choi') =>
    page.addInitScript((how) => {
      const getUserMedia = async () => {
        if (how === 'tu-choi') throw new DOMException('Permission denied', 'NotAllowedError')
        const c = document.createElement('canvas'),
          x = c.getContext('2d')!
        c.width = c.height = 64
        let n = 0
        setInterval(() => {
          x.fillStyle = `hsl(${(n += 9)} 80% 60%)`
          x.fillRect(0, 0, 64, 64)
        }, 40)
        const stream = (c as HTMLCanvasElement & { captureStream(fps: number): MediaStream }).captureStream(25)
        if (how === 'tat') setTimeout(() => stream.getTracks().forEach((t) => t.stop()), 1600)
        return stream
      }
      Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true })
    }, how)
  const streams = (page: Page) => page.evaluate(() => 'captureStream' in HTMLCanvasElement.prototype)

  test('chạy đủ 5 giây', async ({ page }) => {
    await fake(page, 'chay')
    await diagnostics(page)
    test.skip(!(await streams(page)), 'trình duyệt này không dựng được camera giả')
    const says = page.getByText(/^(Camera (chạy|tự|mở)|Hình |Có hình)/)
    // WebKit trên Linux: chừng 5 trên 100 lần, video nhận camera giả chỉ hiện khung đầu rồi đứng, trang trống không có app cũng vậy.
    // Video đứng thật thì app phải nói là đứng, rồi bấm thử lại. Video chạy đều mà app nói khác là đỏ ngay
    for (let left = 4; ; left--) {
      await button(page, 'Thử camera 5 giây').click()
      // Đếm khung hình riêng, không nhờ app: video chạy bao lâu thì bị gỡ, lúc đó hình đã đứng bao lâu
      const [ran, still] = await page.locator('video').evaluate(
        (v: HTMLVideoElement) =>
          new Promise<[number, number]>((done) => {
            const from = performance.now()
            let last = from
            const seen = () => {
              last = performance.now()
              v.requestVideoFrameCallback(seen)
            }
            seen()
            v.addEventListener('emptied', () => done([performance.now() - from, performance.now() - last]))
          }),
      )
      await expect(page.locator('video')).toHaveCount(0)
      expect(ran).toBeGreaterThan(3500)
      if (!left || still < 1000) break
      await expect(says).toHaveText(/^Hình chạy [\d,]+ giây rồi đứng yên\.$/)
    }
    await expect(says).toHaveText('Camera chạy trong app được đủ 5 giây.')
  })
  test('tắt giữa chừng thì nói tắt sau mấy giây', async ({ page }) => {
    await fake(page, 'tat')
    await diagnostics(page)
    test.skip(!(await streams(page)), 'trình duyệt này không dựng được camera giả')
    await button(page, 'Thử camera 5 giây').click()
    await expect(page.getByText(/^Camera tự tắt sau 1(,\d)? giây\.$/)).toBeVisible()
  })
  test('chưa được phép thì nói cách cho phép', async ({ page }) => {
    await fake(page, 'tu-choi')
    await diagnostics(page)
    await button(page, 'Thử camera 5 giây').click()
    await expect(page.getByText('App chưa được dùng camera. Tắt hẳn app rồi mở lại, bấm thử lần nữa, máy hỏi thì bấm Cho phép.')).toBeVisible()
  })
})

/* ---------- Cách cài app ---------- */
test.describe('mở bằng Safari trên iPhone, chưa cài', () => {
  test.use({ installed: false, userAgent: SAFARI })
  test('trang đầu là cách cài, đúng ba bước, dùng tạm trong Safari vẫn được', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('h1')).toHaveText('Cách cài app')
    await expect(page.locator('ol li')).toHaveText([
      /Bấm nút ba vạch bên trái địa chỉ trang, chọn Chia sẻ\./,
      /Cuộn xuống, chọn Thêm vào Màn hình chính\./,
      /Bật Mở dưới dạng ứng dụng web, bấm Thêm\./,
    ])
    await expect(page.locator('ol li').first().locator('svg')).toBeVisible()
    await expect(page.getByText('Không có nút ba vạch thì bấm nút Chia sẻ, hình ô vuông có mũi tên lên. Dữ liệu trong Safari không chuyển sang app.')).toBeVisible()
    await button(page, 'Dùng tạm trong Safari').click()
    await expect(home(page)).toBeVisible()
    await page.reload()
    await expect(home(page)).toBeVisible()
    // Lúc nào cũng xem lại được ở Cài đặt
    await tab(page, 'Cài đặt').click()
    await button(page, 'Cách cài app').click()
    await expect(page.locator('h1')).toHaveText('Cách cài app')
    await button(page, 'Cài đặt').click()
    await expect(page.locator('h1')).toHaveText('Cài đặt')
  })
  test('đang xem dở mà chưa cài: mở lại vẫn chỉ cách cài trước', async ({ page }) => {
    await open(page)
    await openIcon(page)
    await expect(page.locator('h1')).toHaveText('Cách cài app')
  })
  // Nút nằm trong một cột nên từng bị kéo ra hết bề ngang: chạm chỗ trống ở góc phải trên cũng thành lùi
  test('màn nào có nút lùi thì nút chỉ rộng bằng chữ, vẫn cao đủ ngón tay, chữ vẫn sát lề trái', async ({ page }) => {
    for (const [path, title] of [
      ['canh/moi', 'Chụp 3 đến 5 tấm rộng, mỗi tấm một hướng'],
      ['cai-dat/may', 'Kiểm tra máy'],
      ['cai-app', 'Cách cài app'],
      ['thu/ai', 'Chấm thử AI'],
    ] as const) {
      await page.goto(`/#/${path}`)
      await expect(page.locator('h1')).toHaveText(title)
      const { x, width, height } = (await page.locator('.back').boundingBox())!
      expect(x, path).toBe(8)
      expect(width, path).toBeLessThan(110)
      expect(height, path).toBeGreaterThanOrEqual(44)
    }
  })
  test('nói đúng đang mở từ Safari và phiên bản iOS', async ({ page }) => {
    await diagnostics(page)
    await expect(page.locator('.facts')).toContainText('Safari')
    await expect(page.locator('.facts')).toContainText('27.0')
  })
})
for (const [who, how] of [
  ['app đã cài', { installed: true, userAgent: SAFARI }],
  ['trình duyệt khác', { installed: false, userAgent: SAFARI.replace('Version/27.0', 'CriOS/138.0.7204.119') }],
] as const)
  test.describe(who, () => {
    test.use(how)
    test('không hiện cách cài app', async ({ page }) => {
      await page.goto('/')
      await expect(home(page)).toBeVisible()
      await settings(page)
      await expect(button(page, 'Cách cài app')).toHaveCount(0)
      await page.goto('/#/cai-app')
      await expect(home(page)).toBeVisible()
    })
  })

/* ---------- Mở lại đúng chỗ ---------- */
test('iPhone tắt app lúc đang ở app Camera: mở lại đúng cảnh, chỗ, hình, bước, và đứng yên ở đó', async ({ page }) => {
  await open(page, 3)
  await lesson(page, 'Cách chụp')
  await steps(page).nth(3).click()
  await atStep(page, 'shoot-3')
  const words = await say(page).innerText()
  await openIcon(page)
  await atStep(page, 'shoot-3')
  await expect(page).toHaveURL(/#\/canh\/mau\?cho=3&hinh=chup$/)
  await expect(button(page, 'Chạy tiếp')).toBeVisible()
  expect(await say(page).innerText()).toBe(words)
  // Trang Cảnh nằm ngay phía sau: vuốt lùi là về đó, không thoát app
  await page.goBack()
  await expect(home(page)).toBeVisible()
  // Đã tự về trang Cảnh thì mở lại là trang Cảnh
  await openIcon(page)
  await expect(home(page)).toBeVisible()
})

test('iPhone nạp lại trang đang mở: vẫn đúng bước. Qua bài khác thì chạy từ đầu', async ({ page }) => {
  await open(page)
  await lesson(page, 'Tạo dáng')
  await steps(page).nth(2).click()
  await atStep(page, 'pose-2')
  await page.reload()
  await atStep(page, 'pose-2')
  await button(page, 'Cách chụp').click()
  await atStep(page, 'shoot-0')
  await button(page, 'Tạo dáng').click()
  await atStep(page, 'pose-0')
})

test('đang chỉnh dáng thì app bị tắt: mở lại đúng cảnh, đóng màn chỉnh vẫn ở lại cảnh', async ({ page }) => {
  await open(page, 2)
  await button(page, 'Chỉnh dáng').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await openIcon(page)
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await ready(page)
  await expect(page).toHaveURL(/#\/canh\/mau\?cho=2&hinh=canh$/)
})

for (const [what, hinh, name] of [
  ['đang chỉnh dáng', 'canh', 'Chỉnh dáng'],
  ['đang chỉnh cách chụp', 'chup', 'Chỉnh cách chụp'],
  ['đang so hai cách', 'chup', 'So hai cách'],
] as const)
  test(`${what} thì app bị tắt: mở lại, vuốt lùi là đóng tấm đó và ở lại cảnh, lùi nữa mới về trang Cảnh`, async ({ page }) => {
    const url = new RegExp(`#/canh/mau-sau\\?cho=1&hinh=${hinh}$`),
      sheet = page.getByRole('dialog')
    await page.goto(`/#/canh/mau-sau?cho=1&hinh=${hinh}`)
    await button(page, name).click()
    await expect(sheet).toBeVisible()
    await openIcon(page)
    await expect(sheet).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL(url)
    await expect(sheet).toHaveCount(0)
    await expect(stage(page)).toBeVisible()
    // Nút đóng trên màn cũng lùi đúng một bước, không để lại cảnh hai lần phía sau
    await page.goForward()
    await expect(sheet).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(sheet).toHaveCount(0)
    await expect(page).toHaveURL(url)
    await page.goBack()
    await expect(home(page)).toBeVisible()
  })

test('quá 2 giờ thì mở từ trang Cảnh', async ({ page }) => {
  await open(page)
  // Đóng app là lúc tính giờ lần cuối, nên phải lùi giờ sau khi đóng, ngay trước lần mở sau
  await page.addInitScript(() => {
    const seen = JSON.parse(localStorage.getItem('so-dang.dang-xem')!)
    localStorage.setItem('so-dang.dang-xem', JSON.stringify({ ...seen, at: seen.at - 2 * 3_600_000 - 60_000 }))
  })
  await openIcon(page)
  await expect(home(page)).toBeVisible()
  await expect(stage(page)).toHaveCount(0)
})

test('trang đang xem không còn trong bản mới: về trang Cảnh, không trắng màn', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('so-dang.dang-xem', JSON.stringify({ url: '/khong-con', at: Date.now() })))
  await openIcon(page)
  await expect(home(page)).toBeVisible()
})

test.describe('màn hỏng', () => {
  test.use({ allowed: [/SceneScreen|dynamically imported module|Failed to load resource|Importing a module|error occurred in/i] })
  test('tải lại vẫn hỏng thì còn lối về trang Cảnh, và màn khác vẫn mở được', async ({ page }) => {
    await page.route(/SceneScreen/, (r) => r.abort())
    await page.goto('/#/canh/mau?cho=1&hinh=canh')
    const back = button(page, 'Về trang Cảnh')
    await expect(back).toBeVisible()
    await button(page, 'Tải lại').click()
    await back.click()
    await expect(home(page)).toBeVisible()
    await expect(back).toHaveCount(0)
    await page.getByRole('link', { name: 'Dáng', exact: true }).click()
    await expect(page.locator('.poses li')).toHaveCount(21)
  })
  test('ghi vào sổ lỗi, và lần mở sau không chui lại vào màn đó', async ({ page }) => {
    await page.goto('/')
    await page.route(/SceneScreen/, (r) => r.abort())
    await home(page).click()
    await expect(page.locator('h1')).toHaveText('Không mở được màn này. Kiểm tra mạng rồi tải lại.')
    await openIcon(page)
    await expect(home(page)).toBeVisible()
    await diagnostics(page)
    // Chrome kể tên file, Safari chỉ nói câu này. Hỏng một lần thì đếm một lần
    await expect(page.locator('.log li')).toHaveCount(1)
    await expect(page.locator('.log')).toContainText(/SceneScreen|Importing a module script failed/)
    await expect(page.locator('.log')).not.toContainText(' lần')
  })
})

/* ---------- Trang thử ---------- */
test('trang thử nào cũng có nút về trang Cảnh: app đã cài thì không có thanh công cụ của Safari', async ({ page }) => {
  for (const [path, name] of [['ai', 'Cảnh'], ['chinh', 'Về trang Cảnh'], ['ve', 'Về trang Cảnh']] as const) {
    await page.goto(`/#/thu/${path}`)
    await button(page, name).click()
    await expect(home(page)).toBeVisible()
  }
})

test('trang chấm lấy khóa từ Cài đặt, khỏi dán lần nữa', async ({ page }) => {
  await settings(page)
  await key(page).fill(KEY)
  await page.goto('/#/thu/ai')
  await expect(page.getByRole('heading', { name: 'Chấm thử AI' })).toBeVisible()
  await expect(page.getByText('Đang dùng khóa trong Cài đặt.')).toBeVisible()
  await expect(key(page)).toHaveCount(0)
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain(KEY)
  await button(page, 'Đổi khóa').click()
  await expect(page.locator('h1')).toHaveText('Cài đặt')
})
