// App đã mở một lần thì iPhone giữ nguyên bản đó trong máy. Có bản mới thì màn đầu phải mời tải, và mất mạng vẫn mở được.
// Chạy trên bản build thật, đặt trong thư mục con như GitHub Pages: bản dev không có phần giữ file.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { expect, type Page } from '@playwright/test'
import { ANSWER, KEY, PHOTOS, spoken } from './fake-google'
import { atStep, button, cards, onStage, ready, steps, test } from './scene-page'

const KINDS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
}
let dir: string, server: Server, home: string
/** Trang web đang có bản nào, và có mạng hay không */
let site: 'cu' | 'moi' | 'mat-mang'
/** Những file app còn phải hỏi ra mạng lúc mất mạng */
let missed: string[]
/** Bỏ câu hỏi "có bản mới chưa": trình duyệt hỏi sw.js, rồi hỏi tiếp file workbox mà sw.js gọi tới. Mạng đứt giữa hai câu thì chỉ thấy câu sau */
const lacking = () => missed.filter((name) => !/^(sw|workbox-\w+)\.js$/.test(name))

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'so-dang-'))
  execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', dir, '--emptyOutDir', '--logLevel', 'error'])
  server = createServer((req, res) => {
    const name = new URL(req.url!, 'http://localhost').pathname.replace('/so-dang/', '') || 'index.html'
    if (site === 'mat-mang') return void (missed.push(name), req.socket.destroy())
    try {
      let body: Buffer | string = readFileSync(join(dir, name))
      if (site === 'moi' && name === 'index.html') body = body.toString().replace('<title>Sổ Dáng</title>', '<title>Bản mới</title>')
      if (site === 'moi' && name === 'sw.js') body = body.toString().replace(/("index\.html",revision:)"\w+"/, '$1"ban-moi"')
      res.writeHead(200, { 'content-type': KINDS[extname(name)] ?? 'application/octet-stream' }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise<void>((done) => server.listen(0, () => done()))
  home = `http://localhost:${(server.address() as AddressInfo).port}/so-dang/`
})
test.afterAll(() => {
  server?.closeAllConnections()
  server?.close()
  rmSync(dir, { recursive: true, force: true })
})
test.beforeEach(() => {
  site = 'cu'
  missed = []
})

/** Đợi máy giữ xong đủ file và hỏi xong bản mới. Đang hỏi dở mà hỏi nữa thì trình duyệt gộp làm một, bài thử sẽ đỏ oan */
const settled = (page: Page) => page.evaluate(() => navigator.serviceWorker.ready.then((app) => app.update()).then(() => undefined))
const firstOpen = async (page: Page) => {
  await page.goto(home)
  await expect(page).toHaveTitle('Sổ Dáng')
  await settled(page)
}

/** Các trang thử nằm ở cuối màn Kiểm tra máy */
const tryPage = async (page: Page, name: string) => {
  await page.getByRole('link', { name: 'Cài đặt' }).click()
  await button(page, 'Kiểm tra máy').click()
  await expect(page.locator('h1')).toHaveText('Kiểm tra máy')
  // Trang cuộn xuống rồi thì có nút nằm đúng chỗ vừa chạm. Chạm lại trong 0,4 giây thì app coi là chạm đúp và bỏ qua
  await page.waitForTimeout(400)
  await page.getByRole('link', { name }).click()
}

test('có bản mới thì màn đầu mời tải, không tự nạp lại, bấm mới đổi', async ({ page }) => {
  await firstOpen(page)
  await page.reload()
  // Nạp lại trang đúng lúc trình duyệt còn đang hỏi bản mới thì WebKit để bản mới kẹt mãi ở khúc cài
  await settled(page)
  await expect(button(page, 'Tải bản mới')).toHaveCount(0)
  site = 'moi'
  await page.reload()
  await expect(button(page, 'Tải bản mới')).toBeVisible()
  await expect(page).toHaveTitle('Sổ Dáng')
  await button(page, 'Tải bản mới').click()
  await expect(page).toHaveTitle('Bản mới')
  await expect(button(page, 'Tải bản mới')).toHaveCount(0)
})

// iPhone giữ app nằm chờ, mở lại không nạp lại trang. Lần mở đầu tiên thì phần giữ file vừa mới nhận trang này, nên phải thử riêng
for (const [when, again] of [
  ['lần mở đầu tiên', false],
  ['những lần sau', true],
] as const)
  test(`app nằm chờ rồi mở lại thì thấy bản mới, bấm được ngay: ${when}`, async ({ page }) => {
    await firstOpen(page)
    if (again) await page.reload()
    await settled(page)
    site = 'moi'
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await button(page, 'Tải bản mới').click()
    await expect(page).toHaveTitle('Bản mới')
  })

// WebKit có lúc quên báo "có bản mới" cho trang vừa mở: 44 trên 1000 lượt lúc máy bận. Bản mới nằm đợi sẵn mà app không hay
test('trình duyệt quên báo là có bản mới: app hỏi xong thì tự nhìn, vẫn mời tải', async ({ page }) => {
  await page.addInitScript(() => {
    const p = ServiceWorkerRegistration.prototype,
      listen = p.addEventListener
    p.addEventListener = function (this: ServiceWorkerRegistration, ...all: Parameters<typeof listen>) {
      if (all[0] !== 'updatefound') listen.apply(this, all)
    }
  })
  await firstOpen(page)
  await expect(button(page, 'Tải bản mới')).toHaveCount(0)
  site = 'moi'
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await button(page, 'Tải bản mới').click()
  await expect(page).toHaveTitle('Bản mới')
})

test('thẻ khác đã tải bản mới rồi: thẻ này không tự nạp lại, bấm thì cũng ra bản mới', async ({ page, context }) => {
  await firstOpen(page)
  const other = await context.newPage()
  await other.goto(home)
  await settled(page)
  // Bản mới tới đúng lúc thẻ này còn đang mở thì WebKit có khi giữ cho nó thông tin cũ, hỏi lại cũng vậy (1 trên 1000)
  await settled(other)
  site = 'moi'
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(button(page, 'Tải bản mới')).toBeVisible()
  await button(other, 'Tải bản mới').click()
  await expect(other).toHaveTitle('Bản mới')
  await expect(page).toHaveTitle('Sổ Dáng')
  await button(page, 'Tải bản mới').click()
  await expect(page).toHaveTitle('Bản mới')
})

// Tải bản mới là nạp lại trang, lượt đang hỏi AI sẽ mất
test('AI đang xem thì chưa mời tải bản mới, xem xong mới mời', async ({ page }) => {
  // Google giả nằm ngay trong trang: phần giữ file đi vòng qua page.route, còn đường này thì không lời gọi nào ra khỏi máy
  await page.addInitScript(
    ([settings, reply]) => {
      localStorage['so-dang.cai-dat'] ??= settings
      const real = window.fetch
      window.fetch = (to, o) => {
        if (new URL(to instanceof Request ? to.url : to, location.href).origin === location.origin) return real(to, o)
        document.body.dataset.asked = 'roi'
        return new Promise((ok) => addEventListener('ai-tra-loi', () => ok(new Response(reply, { headers: { 'content-type': 'application/json' } })), { once: true }))
      }
    },
    [JSON.stringify({ aiKey: KEY, aiConsentAt: '2026-12-24T00:00:00.000Z' }), JSON.stringify(spoken(ANSWER))],
  )
  await firstOpen(page)
  await button(page, 'Chụp cảnh mới').click()
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles(PHOTOS)
  await button(page, 'Gợi ý cho tôi').click()
  await expect(page.locator('body')).toHaveAttribute('data-asked', 'roi')
  // Canh suốt lúc AI đang xem: nút ló ra một thoáng cũng là hỏng
  await page.evaluate(() =>
    new MutationObserver(() => {
      const text = document.body.innerText
      if (text.includes('Tải bản mới') && text.includes('AI đang xem')) document.body.dataset.offered = 'som'
    }).observe(document.body, { childList: true, subtree: true }),
  )
  site = 'moi'
  await page.goBack()
  await expect(page.getByRole('link', { name: /AI đang xem 3 tấm/ })).toBeVisible()
  // Bản mới đã tải về, đang nằm chờ
  await page.waitForFunction(() => navigator.serviceWorker.getRegistration().then((app) => !!app?.waiting))
  await page.evaluate(() => dispatchEvent(new Event('ai-tra-loi')))
  await expect(page.getByRole('link', { name: /Đã chụp 0 trong 5 chỗ/ })).toBeVisible()
  await expect(button(page, 'Tải bản mới')).toBeVisible()
  await expect(page.locator('body')).not.toHaveAttribute('data-offered')
  await button(page, 'Tải bản mới').click()
  await expect(page).toHaveTitle('Bản mới')
  await expect(page.getByRole('link', { name: /Đã chụp 0 trong 5 chỗ/ })).toBeVisible()
})

// Ảnh đã chọn ở Cảnh mới nằm trong bộ nhớ, nạp lại trang là mất
test('đang soạn dở Cảnh mới, có ảnh hay mới có ghi chú, thì chưa mời tải bản mới. Bỏ hết rồi mới mời', async ({ page }) => {
  await firstOpen(page)
  await button(page, 'Chụp cảnh mới').click()
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles(PHOTOS.slice(0, 1))
  await expect(page.locator('.cell .num')).toHaveText(['1'])
  site = 'moi'
  await button(page, 'Cảnh').click()
  await page.waitForFunction(() => navigator.serviceWorker.getRegistration().then((app) => !!app?.waiting))
  // Đi một vòng rồi mới nhìn: nhìn ngay thì app còn chưa kịp biết là có bản mới
  await button(page, 'Chụp cảnh mới').click()
  await expect(page.locator('.cell .num')).toHaveText(['1'])
  await button(page, 'Cảnh').click()
  await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
  await expect(button(page, 'Tải bản mới')).toHaveCount(0)
  await button(page, 'Chụp cảnh mới').click()
  await page.locator('.cell .num').click()
  await button(page, 'Xóa tấm 1').click()
  const note = page.getByLabel(/^Muốn chụp kiểu gì/)
  await note.fill('Áo trắng, lên nhạc')
  await button(page, 'Cảnh').click()
  await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
  await expect(button(page, 'Tải bản mới')).toHaveCount(0)
  // Số người thì bấm lại một cái là xong, không tính là đang soạn
  await button(page, 'Chụp cảnh mới').click()
  await note.fill('')
  await button(page, '2 người').click()
  await button(page, 'Cảnh').click()
  await expect(button(page, 'Tải bản mới')).toBeVisible()
})

test('đang xem bài thì không chen vào, về màn đầu mới mời tải', async ({ page }) => {
  await firstOpen(page)
  await page.getByRole('link', { name: 'Xem thử với cảnh mẫu' }).click()
  await button(page, 'Cách chụp').click()
  await atStep(page, 'shoot-1')
  site = 'moi'
  await button(page, 'Về trang Cảnh').click()
  await expect(button(page, 'Tải bản mới')).toBeVisible()
  await page.goBack()
  await atStep(page, 'shoot-1')
  await expect(button(page, 'Tải bản mới')).toHaveCount(0)
})

test.describe('mất mạng', () => {
  // Một mẫu duy nhất: mảng từ hai phần tử trở lên bị Playwright hiểu là [giá trị, tùy chọn]
  test.use({ allowed: [/Failed to load resource|network connection was lost|sw\.js/] })
  test('vẫn mở được app và xem được bài của cảnh mẫu', async ({ page }) => {
    await firstOpen(page)
    site = 'mat-mang'
    await page.reload()
    await tryPage(page, 'Góc máy, nắng và chiều sâu')
    await atStep(page, 'shoot-1')
    await button(page, 'Chọn chỗ').click()
    await ready(page)
    expect(lacking()).toEqual([])
  })

  // App vừa cài lên màn hình chính, mở một lần rồi ra chỗ không có mạng: chưa ai nạp lại trang lần nào
  test('ngay lần mở đầu tiên: cất xong là mất mạng vẫn đi từ trang Cảnh tới lúc có ba người, trang không tự nạp lại', async ({ page }) => {
    await firstOpen(page)
    await page.evaluate(() => (document.body.dataset.opened = 'once'))
    // Ở lần mở đầu tiên WebKit hỏi phông thẳng ra mạng, dù phần giữ file đã cất đủ và đã nắm trang: mọi nét chữ phải vào trang từ lúc còn mạng
    await expect.poll(() => page.evaluate(() => [...document.fonts].filter((f) => f.status !== 'loaded').map((f) => f.weight))).toEqual([])
    // Phần giữ file không nắm trang này thì cứ đi tiếp: bài phải đỏ ở đúng chỗ người dùng gặp
    await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 3000 }).catch(() => undefined)
    site = 'mat-mang'
    await button(page, 'Chụp cảnh mới').click()
    await expect(page.locator('h1')).toHaveText('Chụp 3 đến 5 tấm rộng, mỗi tấm một hướng')
    await page.getByLabel('Ảnh của chỗ đó').setInputFiles(PHOTOS)
    await button(page, 'Gợi ý cho tôi').click()
    await expect(page.locator('.results canvas[data-ready="1"]')).toHaveCount(3)
    await expect(page.locator('body')).toHaveAttribute('data-opened', 'once')
    expect(lacking()).toEqual([])
  })

  test('tắt mạng từ đầu: chọn ba ảnh, trong 5 giây có người trên cả ba tấm, chạm sàn đổi chỗ, xem hết hai bài', async ({ page, context, browserName }) => {
    // Máy của người đã dán khóa. App biết đang mất mạng nên không gọi, và có gọi thì cũng không ra tới Google
    const calls: string[] = []
    await context.route(/googleapis\.com/, (r) => (calls.push(r.request().url()), r.abort()))
    await firstOpen(page)
    await page.addInitScript((aiKey) => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false })
      localStorage['so-dang.cai-dat'] = JSON.stringify({ aiKey, aiConsentAt: '2026-12-24T00:00:00.000Z' })
    }, KEY)
    site = 'mat-mang'
    await page.reload()
    await button(page, 'Chụp cảnh mới').click()

    const from = Date.now(),
      drawn = page.locator('.results canvas[data-ready="1"]')
    await page.getByLabel('Ảnh của chỗ đó').setInputFiles(PHOTOS)
    await button(page, 'Gợi ý cho tôi').click()
    await expect(drawn).toHaveCount(3)
    const took = Date.now() - from
    test.info().annotations.push({ type: 'từ lúc chọn ảnh tới lúc đủ ba tấm', description: `${took} ms` })
    // WebKit trên máy GitHub vẽ không có card đồ họa, giờ đo ở đó không nói gì về iPhone
    if (browserName === 'chromium') expect(took).toBeLessThan(5000)
    await expect(cards(page).locator('span')).toHaveText(['Tấm 1', 'Tấm 2', 'Tấm 3'])
    await expect(page.locator('.news')).toContainText('Đang mất mạng. Đang gợi ý từ thư viện.')

    const x = () =>
        page.evaluate(
          () =>
            new Promise<number>((ok) => {
              const opening = indexedDB.open('so-dang')
              opening.onsuccess = () => {
                const all = opening.result.transaction('scenes').objectStore('scenes').getAll()
                all.onsuccess = () => (opening.result.close(), ok(all.result[0].shots[0].x))
              }
            }),
        ),
      before = await x()
    await page.mouse.click(...(await onStage(page, 0.25, 0.9)))
    await expect.poll(x).toBeLessThan(before - 0.1)

    for (const [name, step] of [
      ['Tạo dáng', 'pose'],
      ['Cách chụp', 'shoot'],
    ] as const) {
      await button(page, name).click()
      await atStep(page, `${step}-0`)
      const count = await steps(page).count()
      expect(count).toBeGreaterThanOrEqual(5)
      for (let i = 1; i < count; i++) {
        await steps(page).nth(i).click()
        await atStep(page, `${step}-${i}`)
      }
    }
    await button(page, 'Tôi chụp xong rồi').click()
    await expect(cards(page).first()).toHaveClass(/shot/)
    expect(calls).toEqual([])
    expect(lacking()).toEqual([])
  })

  test('vẫn đủ hình 32 dáng', async ({ page }) => {
    test.slow() // dựng lần lượt đủ 32 dáng, máy của GitHub chậm
    await firstOpen(page)
    site = 'mat-mang'
    await page.reload()
    await tryPage(page, 'Xem từng dáng, từng bước')
    await button(page, 'Tạo dáng').click()
    const list = page.getByLabel('Dáng', { exact: true }),
      step = page.getByLabel(/^Bước/),
      pictures: string[] = []
    for (const pose of await list.locator('option').evaluateAll((all) => all.map((o) => (o as HTMLOptionElement).value))) {
      await list.selectOption(pose)
      // Bước cuối là lúc đã vào đủ dáng
      await step.fill((await step.getAttribute('max'))!)
      const { picture, people } = await page.locator('.stage canvas').evaluate((canvas: HTMLCanvasElement) => {
        const small = Object.assign(document.createElement('canvas'), { width: 60, height: 80 }).getContext('2d')!
        small.drawImage(canvas, 0, 0, 60, 80)
        const dots = small.getImageData(0, 0, 60, 80).data
        // Người là phần khác hẳn màu nền ở góc trên
        let count = 0
        for (let i = 0; i < dots.length; i += 4) if ([0, 1, 2].some((c) => Math.abs(dots[i + c]! - dots[c]!) > 60)) count++
        return { picture: canvas.toDataURL(), people: count / (60 * 80) }
      })
      expect(people, `${pose} có người trong hình`).toBeGreaterThan(0.05)
      pictures.push(picture)
    }
    expect(pictures).toHaveLength(32)
    expect(new Set(pictures).size, 'mỗi dáng một hình riêng').toBe(32)
    expect(lacking()).toEqual([])
  })

  test('màn Kiểm tra máy nói đúng là mở được khi mất mạng, máy còn chỗ, và đang là bản nào', async ({ page, browserName }) => {
    await firstOpen(page)
    for (site of ['cu', 'mat-mang'] as const) {
      await page.goto(`${home}#/cai-dat/may`)
      await page.reload()
      await button(page, 'Kiểm tra trước khi đi').click()
      await expect(page.locator('.checks li', { hasText: 'App mở được khi mất mạng.' })).toHaveAttribute('data-state', 'ok')
      // Ghi 200 MB thật. Trang mở kiểu riêng tư của WebKit có thể không cho ghi
      await expect(page.locator('.checks li').last()).toHaveText(browserName === 'webkit' ? /^(Máy còn trên 200 MB trống\.|Không đo được chỗ trống\.)/ : 'Máy còn trên 200 MB trống.')
      await expect(page.locator('.facts')).toContainText('Mở khi mất mạngĐược')
      await expect(page.locator('.facts')).toContainText(/Phiên bản app\d+\.\d+\.\d+ \([\w-]{8}\)/)
    }
    expect(lacking()).toEqual([])
  })
})
