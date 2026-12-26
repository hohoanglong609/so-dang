// Vào cảnh: từ trang Cảnh, chọn ảnh, bấm một nút, nhận gợi ý. AI trả lời, bận, hỏng, mất mạng, về muộn thì luồng vẫn không cụt.
// Google ở đây luôn là giả, không bài nào gọi ra ngoài.
import { expect, type Page, type Route } from '@playwright/test'
import { ANSWER, badKey, done, google, json, KEY, PHOTOS, quota, says } from './fake-google'
import { adders, atStep, button, cards, dialog, middle, onStage, slowReads, stage, steps, still, test } from './scene-page'
import { MODELS } from '../src/ai/models'

const QUESTION = 'Ảnh cảnh sẽ được gửi cho Google và có thể được dùng để cải thiện sản phẩm của họ. Chỉ gửi ảnh không có mặt người.',
  OFFER = 'Có gợi ý từ AI, xem không?',
  BUSY = 'AI đang bận hoặc hết lượt miễn phí. Đang gợi ý từ thư viện.',
  LOST = 'Đang mất mạng. Đang gợi ý từ thư viện.',
  STOPPED = 'Đã dừng hỏi AI. Đang gợi ý từ thư viện.',
  UNSAVED = /Chưa lưu được thay đổi/,
  FLOOR: [number, number] = [0.2, 0.93]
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
const horizons = (page: Page): Promise<number[]> =>
  page.evaluate(async () => {
    const path = '/src/data/db.ts',
      { getScene } = await import(/* @vite-ignore */ path)
    return (await getScene(location.hash.split(/[/?]/)[2])).photos.map((p: { horizon: number }) => p.horizon)
  })
/** Máy đầy: từ giờ mọi lần ghi đều hỏng, cho tới khi xóa bớt */
const fillUp = (page: Page) =>
  page.evaluate(() => {
    const p = IDBObjectStore.prototype,
      put = p.put
    p.put = () => {
      throw new DOMException('Hết chỗ', 'QuotaExceededError')
    }
    addEventListener('xoa-bot', () => (p.put = put), { once: true })
  })
const freeUp = (page: Page) => page.evaluate(() => dispatchEvent(new Event('xoa-bot')))
/** Giữ kho cảnh: mọi lần đọc và ghi khác phải đợi, cho tới khi gọi hàm trả về */
const holdStore = async (page: Page) => {
  await page.evaluate(
    () =>
      new Promise<void>((held) => {
        const opening = indexedDB.open('so-dang')
        let on = true
        addEventListener('tha-kho', () => (on = false), { once: true })
        opening.onsuccess = () => {
          const scenes = opening.result.transaction('scenes', 'readwrite').objectStore('scenes'),
            beat = () => {
              scenes.count().onsuccess = () => {
                held()
                if (on) beat()
                else opening.result.close()
              }
            }
          beat()
        }
      }),
  )
  return () => page.evaluate(() => dispatchEvent(new Event('tha-kho')))
}
/** Tên nút, hoặc một điểm trên hình theo phần bề ngang, bề dọc */
type Tap = string | [x: number, y: number]
/**
 * Chạm liền tay trong cùng một nhịp, không đợi màn vẽ lại, không đợi ghi xong.
 * busy: như lúc máy đang bận dựng người, các cú chạm dồn lại thì trình duyệt giao hết phần nhấc tay trước rồi mới tới các click
 */
const tapAtOnce = (page: Page, taps: Tap[], busy = false) =>
  page.evaluate(
    async ({ taps, busy }) => {
      const send = (tap: Tap, kinds: string[]) => {
          const named = typeof tap === 'string',
            el = named ? [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent) === tap)! : document.querySelector('.stage canvas')!,
            r = el.getBoundingClientRect(),
            [x, y] = named ? [0.5, 0.5] : tap,
            finger = { bubbles: true, isPrimary: true, pointerId: 1, detail: 1, clientX: r.left + r.width * x, clientY: r.top + r.height * y }
          for (const kind of kinds) el.dispatchEvent(kind === 'click' ? new MouseEvent(kind, finger) : new PointerEvent(kind, finger))
        },
        lift = ['pointerdown', 'pointerup']
      if (!busy) return taps.forEach((tap) => send(tap, [...lift, 'click']))
      // Mỗi sự kiện thật là một việc riêng, xong việc nào thì màn vẽ lại việc đó
      for (const kinds of [lift, ['click']])
        for (const tap of taps) {
          send(tap, kinds)
          await new Promise((next) => setTimeout(next))
        }
    },
    { taps, busy },
  )
/** Chạm đúp đúng một điểm: mỗi cú rơi vào thứ đang nằm ở đó lúc ấy. Trả về chữ của nút nhận cú cuối, và app có bỏ qua cú đó không */
const tapTwice = async (page: Page, name: string, order: readonly string[] = ['pointerdown', 'pointerup', 'click', 'pointerdown', 'pointerup', 'click']) => {
  const [x, y] = await middle(button(page, name))
  return page.evaluate(
    async ({ order, x, y }) => {
      let end = { under: '', ignored: false }
      for (const kind of order) {
        const target = document.elementFromPoint(x, y)!,
          finger = { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, detail: 1, clientX: x, clientY: y }
        end = { under: target.closest('button')?.textContent ?? '', ignored: !target.dispatchEvent(kind === 'click' ? new MouseEvent(kind, finger) : new PointerEvent(kind, finger)) }
        await new Promise((next) => setTimeout(next))
      }
      return end
    },
    { order, x, y },
  )
}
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

test('AI nhắc về ảnh: dải chữ trên cùng màn Chọn chỗ, bấm Đã hiểu là hết hẳn. Câu tả cảnh không hiện ở đâu', async ({ page }) => {
  const answer = JSON.parse(ANSWER),
    { summary } = answer.scene,
    told = (answer.scene.warning = 'Ảnh hơi tối, chụp lại lúc sáng hơn thì đặt người chuẩn hơn')
  await settle(page)
  await google(page, (r) => says(r, JSON.stringify(answer)))
  await newScene(page)
  await expect(news(page).locator('p')).toHaveText(told)
  await expect(news(page).getByRole('button')).toHaveText(['Đã hiểu'])
  await expect(page.locator('main')).not.toContainText(summary)
  for (const view of ['Tạo dáng', 'Cách chụp']) {
    await button(page, view).click()
    await expect(steps(page).first()).toBeVisible()
    await expect(page.locator('main')).not.toContainText(told)
    await expect(page.locator('main')).not.toContainText(summary)
  }
  await button(page, 'Chọn chỗ').click()
  // Dải chữ mất thì tấm ảnh dồn lên: cú thứ hai của chạm đúp không được rơi vào người trên ảnh
  expect((await tapTwice(page, 'Đã hiểu')).ignored).toBe(true)
  await expect(news(page)).toHaveCount(0)
  await expect.poll(async () => (await inStore(page)).warning).toBe('')
  await page.reload()
  await drawn(page, 5)
  await expect(news(page)).toHaveCount(0)
})

test.describe('tấm chưa có ai', () => {
  // Tấm 4 là tấm 3 chép lại, một tấm ngang. Tấm 5 là tấm 1
  const FIVE = [...PHOTOS, PHOTOS[2]!, PHOTOS[0]!],
    places = async (page: Page) => (await inStore(page)).shots.map((s: { photo: number }) => s.photo + 1),
    poseIds = async (page: Page) => (await inStore(page)).shots.map((s: { poseId: string }) => s.poseId),
    chosen = (page: Page) => page.locator('.results [aria-pressed="true"]')
  test('cuối dải có thẻ Thêm chỗ là chính tấm đó, chạm thì có người đứng và mở luôn chỗ mới, số đếm lại theo thứ tự tấm', async ({ page }) => {
    await newScene(page, FIVE)
    await drawn(page, 5)
    await expect(cards(page).locator('span')).toHaveText(['Tấm 1', 'Tấm 2', 'Tấm 3'])
    await expect(adders(page)).toHaveText(['Thêm chỗTấm 4', 'Thêm chỗTấm 5'])
    // Thẻ mang hình của chính tấm đó, đúng khổ dọc hay ngang
    const look = (at: number, file: number) =>
      page
        .locator('.results canvas')
        .nth(at)
        .evaluate(async (c: HTMLCanvasElement, n) => {
          const image = new Image()
          image.src = `/canh-mau/pho-${n}.jpg`
          await image.decode()
          const small = (from: CanvasImageSource) => {
              const x = Object.assign(document.createElement('canvas'), { width: 12, height: 16 }).getContext('2d')!
              x.imageSmoothingQuality = 'high'
              x.drawImage(from, 0, 0, 12, 16)
              return x.getImageData(0, 0, 12, 16).data
            },
            [a, b] = [small(c), small(image)]
          return a.reduce((sum, v, i) => sum + Math.abs(v - b[i]!), 0) / a.length
        }, file)
    expect(await look(3, 3)).toBeLessThan(8)
    expect(await look(4, 1)).toBeLessThan(8)

    await adders(page).nth(1).click()
    await expect(page).toHaveURL(/cho=4&hinh=canh$/)
    await expect(cards(page).locator('span')).toHaveText(['Tấm 1', 'Tấm 2', 'Tấm 3', 'Tấm 5'])
    await expect(chosen(page).locator('.num')).toHaveText('4')
    await expect(stage(page)).toHaveAttribute('data-ready', '1')
    // Thẻ của tấm 4 giờ nằm đúng chỗ vừa chạm. Chạm lại trong 0,4 giây thì app coi là chạm đúp và bỏ qua
    await page.waitForTimeout(400)
    await adders(page).click()
    // Tấm 4 đứng trước tấm 5: chỗ mới lấy số 4, chỗ vừa rồi thành số 5
    await expect(page).toHaveURL(/cho=4&hinh=canh$/)
    await expect(cards(page).locator('span')).toHaveText(['Tấm 1', 'Tấm 2', 'Tấm 3', 'Tấm 4', 'Tấm 5'])
    await expect(chosen(page).locator('span')).toHaveText('Tấm 4')
    await expect(cards(page).locator('.num')).toHaveText(['1', '2', '3', '4', '5'])
    await expect(adders(page)).toHaveCount(0)
    await expect.poll(() => places(page)).toEqual([1, 2, 3, 4, 5])
    expect(new Set(await poseIds(page)).size).toBe(5)
    expect((await inStore(page)).shots.map((s: { mine?: boolean }) => !!s.mine)).toEqual([false, false, false, true, true])
    await page.reload()
    await drawn(page, 5)
    await expect(chosen(page).locator('span')).toHaveText('Tấm 4')
    // Dùng được như mọi chỗ khác
    await button(page, 'Cách chụp').click()
    await atStep(page, 'shoot-0')
    await button(page, 'Tôi chụp xong rồi').click()
    await expect(cards(page).nth(3)).toHaveClass('shot')
    await home(page)
    await expect(page.getByRole('link', { name: /Đã chụp 1 trong 5 chỗ/ })).toBeVisible()
  })

  test('cảnh có AI cũng thêm được, kể cả tấm đứng trước mọi chỗ: dải thẻ cuộn về đúng thẻ mới', async ({ page }) => {
    const answer = JSON.parse(ANSWER)
    answer.photos = [1, 2, 3, 4, 5].map((photo) => ({ photo, horizon: 500 }))
    // Tấm 1 không chỗ nào, nên thẻ của nó nằm sau thẻ của năm chỗ
    answer.shots = answer.shots.map((s: { photo: number }, i: number) => ({ ...s, photo: [2, 2, 3, 4, 5][i] }))
    await settle(page)
    const calls = await google(page, (r) => says(r, JSON.stringify(answer)))
    await newScene(page, FIVE)
    await drawn(page, 6)
    await expect(adders(page)).toHaveText(['Thêm chỗTấm 1'])
    const before = (await inStore(page)).shots
    await adders(page).click()
    await expect(page).toHaveURL(/cho=1&hinh=canh$/)
    await expect(chosen(page).locator('span')).toHaveText('Tấm 1')
    await expect(chosen(page)).toBeInViewport({ ratio: 1 })
    await expect(stage(page)).toHaveAttribute('data-ready', '1')
    await expect.poll(() => places(page)).toEqual([1, 2, 2, 3, 4, 5])
    const now = await inStore(page)
    expect(now.source).toBe('ai')
    expect(now.shots.slice(1)).toEqual(before)
    // AI không nói gì về tấm này nên app không biết nắng ở đâu, đừng nói bừa là sáng đều
    await button(page, 'Cách chụp').click()
    await expect(page.locator('dl')).toContainText('Giơ bàn tay ra rồi xoay người một vòng')
    expect(calls).toHaveLength(1)
  })

  test('chạm đúp: chỉ thêm một chỗ, dù thẻ của tấm bên cạnh dồn tới đúng dưới ngón tay', async ({ page }) => {
    await newScene(page, FIVE)
    await drawn(page, 5)
    // Trong bài thử thì dải đứng yên, để thẻ kia nằm đúng chỗ vừa chạm
    await page.locator('.results').evaluate((el) => {
      el.scrollTo(el.scrollWidth, 0)
      el.scrollTo = () => {}
    })
    expect(await tapTwice(page, 'Thêm chỗ, tấm 5')).toEqual({ under: 'Thêm chỗTấm 4', ignored: true })
    await expect(cards(page)).toHaveCount(4)
    await expect.poll(() => places(page)).toEqual([1, 2, 3, 5])
    await expect(adders(page)).toHaveText(['Thêm chỗTấm 4'])
  })

  test('máy đầy lúc thêm: chỗ mới vẫn hiện, có câu báo, hết đầy là vào máy cùng phần vừa sửa', async ({ page }) => {
    await newScene(page, FIVE)
    await drawn(page, 5)
    await fillUp(page)
    await adders(page).first().click()
    await expect(cards(page)).toHaveCount(4)
    await expect(page.getByText(UNSAVED)).toBeVisible()
    // Màn thấp thì "Lật người" cuộn tới sát chỗ vừa chạm: chạm trong 0,4 giây là app coi như chạm đúp và bỏ qua
    await page.waitForTimeout(400)
    await button(page, 'Lật người').click()
    await expect.poll(() => places(page)).toEqual([1, 2, 3])
    await freeUp(page)
    await button(page, 'Lật người').click()
    await button(page, 'Lật người').click()
    await expect(page.getByText(UNSAVED)).toHaveCount(0)
    await expect.poll(() => places(page)).toEqual([1, 2, 3, 4])
    await expect.poll(async () => (await inStore(page)).shots[3]).toMatchObject({ mine: true, mirrored: true })
  })

  /** Đã có chỗ của app, gợi ý của AI về muộn kèm một câu nhắc. Trả về gợi ý đó */
  const offered = async (page: Page) => {
    const answer = JSON.parse(ANSWER)
    answer.scene = { ...answer.scene, warning: 'Trời sắp mưa, chụp nhanh.' }
    answer.photos = [1, 2, 3, 4, 5].map((photo) => ({ photo, horizon: 400 }))
    await settle(page)
    const { give } = await holding(page, (r) => says(r, JSON.stringify(answer)))
    await newScene(page, FIVE)
    await button(page, 'Không chờ, gợi ý không cần AI').click()
    await drawn(page, 5)
    give()
    await expect(news(page)).toContainText(OFFER)
    const { offer } = await inStore(page)
    expect(offer.warning).toBe('Trời sắp mưa, chụp nhanh.')
    return offer
  }

  test('máy đầy lúc bấm Xem gợi ý AI rồi thêm chỗ: hết đầy là máy có cả phần của AI lẫn chỗ mới', async ({ page }) => {
    const { title, summary, warning } = await offered(page)
    await fillUp(page)
    await button(page, 'Xem').click()
    await expect(page.getByText(UNSAVED)).toBeVisible()
    await adders(page).first().click()
    const seen = await cards(page).count()
    await freeUp(page)
    await page.waitForTimeout(400)
    await button(page, 'Lật người').click()
    await expect(page.getByText(UNSAVED)).toHaveCount(0)
    const { offer, shots, ...now } = await inStore(page)
    expect(now).toMatchObject({ source: 'ai', title, summary, warning })
    expect(offer).toBeUndefined()
    expect(shots).toHaveLength(seen)
    // Người trong hình cao thấp theo đường chân trời AI đo
    await expect.poll(() => horizons(page)).toEqual([0.4, 0.4, 0.4, 0.4, 0.4])
  })

  test('máy ghi chậm: bấm Xem, Đã hiểu rồi Thêm chỗ trong lúc chưa ghi xong thì câu nhắc không quay lại', async ({ page }) => {
    const { title } = await offered(page),
      release = await holdStore(page)
    await button(page, 'Xem').click()
    await page.waitForTimeout(400)
    await button(page, 'Đã hiểu').click()
    await expect(news(page)).toHaveCount(0)
    await page.waitForTimeout(400)
    await adders(page).first().click()
    const seen = await cards(page).count()
    await release()
    await expect.poll(async () => (await inStore(page)).shots.length).toBe(seen)
    expect(await inStore(page)).toMatchObject({ source: 'ai', title, warning: '' })
  })

  test('máy đầy lúc chọn món đồ rồi thêm chỗ: hết đầy là máy vẫn nhớ món đồ', async ({ page }) => {
    await newScene(page, FIVE)
    await drawn(page, 5)
    await fillUp(page)
    await button(page, 'Ghế').click()
    await expect(page.getByText(UNSAVED)).toBeVisible()
    await adders(page).first().click()
    await expect(cards(page)).toHaveCount(4)
    await freeUp(page)
    await page.waitForTimeout(400)
    await button(page, 'Lật người').click()
    await expect(page.getByText(UNSAVED)).toHaveCount(0)
    const { prop, shots } = await inStore(page)
    expect(prop).toBe('ghe')
    expect(shots).toHaveLength(4)
  })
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
    // Hỏi lại với đúng khóa đó thì vẫn sai: phải có đường tới chỗ dán khóa khác. Hai nút nằm gọn, không đè nhau ở cỡ máy nào
    for (const width of [360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 })
      const [again, open] = await Promise.all(['Hỏi AI lại', 'Mở Cài đặt'].map(async (name) => (await news(page).getByRole('button', { name }).boundingBox())!))
      for (const box of [again!, open!]) {
        expect(box.height).toBeGreaterThanOrEqual(44)
        expect(box.x + box.width).toBeLessThanOrEqual(width - 15)
      }
      expect(open!.y >= again!.y + again!.height || open!.x >= again!.x + again!.width).toBe(true)
    }
    await button(page, 'Mở Cài đặt').click()
    await expect(page.locator('#khoa-ai')).toBeVisible()
    await page.goBack()
    await expect(button(page, 'Hỏi AI lại')).toBeVisible()
    await expect(cards(page)).toHaveCount(3)
  })
  test('lỗi khác thì không có nút Mở Cài đặt', async ({ page }) => {
    await settle(page)
    await google(page, quota)
    await newScene(page)
    await expect(news(page)).toContainText(BUSY)
    await expect(button(page, 'Hỏi AI lại')).toBeVisible()
    await expect(button(page, 'Mở Cài đặt')).toHaveCount(0)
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

  test('xóa khóa lúc AI đang xem: thôi hỏi luôn, không gửi ảnh kèm khóa đã xóa cho model sau', async ({ page }) => {
    await settle(page)
    const { calls, give } = await holding(page, (r) => json(r, 503, { error: { code: 'service_unavailable', message: 'high demand' } }))
    await newScene(page)
    await expect.poll(() => calls.length).toBe(1)
    await page.goto('/#/cai-dat')
    await button(page, 'Xóa khóa').click()
    await button(page, 'Xóa khóa').click()
    await expect(page.getByLabel('Khóa AI')).toHaveValue('')
    give()
    await page.evaluate(() => dispatchEvent(new Event('online')))
    await page.goto('/#/')
    await page.getByRole('link', { name: /Đã chụp 0 trong 3 chỗ/ }).click()
    await expect(news(page)).toContainText(STOPPED)
    await drawn(page, 3)
    expect(calls).toHaveLength(1)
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
    // Câu trả lời của AI nằm lại, lúc nào muốn thì xem, không hỏi thêm
    await expect(news(page).locator('p')).toHaveText('Đang gợi ý từ thư viện.')
    await expect(news(page).getByRole('button')).toHaveText(['Xem gợi ý AI'])
    await page.evaluate(() => dispatchEvent(new Event('online')))
    await expect.poll(async () => (await inStore(page)).offerHidden).toBe(true)
    await page.reload()
    await drawn(page, 3)
    await expect(news(page).locator('p')).toHaveText('Đang gợi ý từ thư viện.')
    await button(page, 'Xem gợi ý AI').click()
    await drawn(page, 5)
    await expect(news(page)).toHaveCount(0)
    await expect.poll(async () => (await inStore(page)).source).toBe('ai')
    expect(calls).toHaveLength(2)
  })

  // Máy đang bận thì trình duyệt giao cả hai lần đặt tay rồi mới tới hai click
  for (const [when, order] of [
    ['', ['pointerdown', 'pointerup', 'click', 'pointerdown', 'pointerup', 'click']],
    [' lúc máy đang bận', ['pointerdown', 'pointerup', 'pointerdown', 'pointerup', 'click', 'click']],
  ] as const)
    test(`chạm đúp "Không"${when}: thôi mời, cú thứ hai không rơi trúng "Xem gợi ý AI" vừa hiện ra ở đó`, async ({ page }) => {
      await settle(page)
      const { calls, give } = await holding(page)
      await newScene(page)
      await button(page, 'Không chờ, gợi ý không cần AI').click()
      await drawn(page, 3)
      give()
      await expect(news(page)).toContainText(OFFER)
      expect(await tapTwice(page, 'Không', order)).toEqual({ under: 'Xem gợi ý AI', ignored: true })
      await expect.poll(async () => (await inStore(page)).offerHidden).toBe(true)
      await expect(button(page, 'Xem gợi ý AI')).toBeVisible()
      await drawn(page, 3)
      expect(calls).toHaveLength(1)
      // Bấm lại đàng hoàng thì được
      await page.waitForTimeout(400)
      await button(page, 'Xem gợi ý AI').click()
      await drawn(page, 5)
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

test('bấm Xem rồi Lật người liền tay: lật đúng người AI vừa đặt', async ({ page }) => {
  await settle(page)
  const { give } = await holding(page)
  await newScene(page)
  await button(page, 'Không chờ, gợi ý không cần AI').click()
  await drawn(page, 3)
  give()
  await expect(news(page)).toContainText(OFFER)
  await tapAtOnce(page, ['Xem', 'Lật người'])
  await drawn(page, 5)
  const { source, shots } = await inStore(page)
  expect(source).toBe('ai')
  expect(shots.map((s: { mine?: boolean }) => !!s.mine)).toEqual([true, false, false, false, false])
  await expect(page.getByText(UNSAVED)).toHaveCount(0)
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

test('rời màn thì trả bộ nhớ của ảnh cho máy, nhưng không trả lúc trình duyệt có khi còn đang mở dở', async ({ page }) => {
  await page.clock.install()
  await page.addInitScript(() => {
    const kept = new Set<string>(),
      { createObjectURL, revokeObjectURL } = URL
    Object.assign(window, { kept })
    URL.createObjectURL = (it) => {
      const url = createObjectURL(it)
      kept.add(url)
      return url
    }
    URL.revokeObjectURL = (url) => (kept.delete(url), revokeObjectURL(url))
  })
  const kept = () => page.evaluate(() => (window as unknown as { kept: Set<string> }).kept.size)
  await page.goto('/#/canh/moi')
  await choose(page)
  await expect.poll(kept).toBe(3)
  await button(page, 'Cảnh').click()
  await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
  expect(await kept()).toBe(3)
  await page.clock.fastForward('00:10')
  await expect.poll(kept).toBe(0)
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

test('bấm "Không gửi" rồi lùi ngay: trang Cảnh có cảnh đó, đủ số chỗ, không kéo ai vào cảnh', async ({ page }) => {
  await settle(page, { aiConsentAt: undefined })
  // Máy chậm: tới lúc trang Cảnh đọc danh sách thì cảnh đó chưa có chỗ nào
  await slowReads(page)
  await newScene(page)
  await expect(button(page, 'Không gửi')).toBeVisible()
  // Hai cú trong cùng một nhịp
  await page.evaluate(() => {
    const press = (name: string) => [...document.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!.click()
    press('Không gửi')
    press('Cảnh')
  })
  await expect(page.locator('.list li')).toContainText('Đã chụp 0 trong 3 chỗ')
  await expect(page).toHaveURL(/#\/$/)
  // Ảnh đã nằm trong cảnh rồi thì Cảnh mới trống lại
  await button(page, 'Chụp cảnh mới').click()
  await expect(page.locator('.cell.empty')).toHaveCount(5)
})

test('không đọc được danh sách cảnh: kho sống lại là danh sách tự hiện, khỏi đóng app', async ({ page }) => {
  await newScene(page)
  await drawn(page, 3)
  await page.addInitScript(() => {
    const p = IDBIndex.prototype,
      { openKeyCursor } = p
    p.openKeyCursor = () => {
      document.documentElement.dataset.tries = String(Number(document.documentElement.dataset.tries ?? 0) + 1)
      throw new DOMException('hỏng', 'UnknownError')
    }
    addEventListener('kho-lanh', () => (p.openKeyCursor = openKeyCursor), { once: true })
  })
  await page.reload()
  await button(page, 'Về trang Cảnh').click()
  const sorry = page.getByText('Không mở được danh sách cảnh. Đóng app rồi mở lại.')
  await expect(sorry).toBeVisible()
  // Thử lại bao nhiêu lần cũng là một lỗi: sổ lỗi không đếm thêm
  const tries = () => page.evaluate(() => Number(document.documentElement.dataset.tries)),
    book = () => page.evaluate(() => localStorage['so-dang.loi'])
  const [first, noted] = [await tries(), await book()]
  expect(noted).toContain('Mở danh sách cảnh')
  await expect.poll(tries).toBeGreaterThan(first)
  await page.evaluate(() => dispatchEvent(new Event('kho-lanh')))
  await expect(page.locator('.list li')).toHaveCount(1)
  expect(await book()).toBe(noted)
  await expect(sorry).toHaveCount(0)
})

test('không đọc được danh sách cảnh: rời trang Cảnh là thôi thử lại', async ({ page }) => {
  await page.addInitScript(() => {
    IDBIndex.prototype.openKeyCursor = () => {
      throw new DOMException('hỏng', 'UnknownError')
    }
    // Các lần hẹn giờ còn chờ. Không cho tới giờ: chỉ còn cách hủy mới hết
    const w = window as unknown as { due: Set<unknown> },
      { setTimeout: set, clearTimeout: clear } = window
    w.due = new Set()
    window.setTimeout = ((f: () => void, ms?: number) => {
      if (ms !== 3000) return set(f, ms)
      const id = set(() => {}, 1e9)
      w.due.add(id)
      return id
    }) as typeof setTimeout
    window.clearTimeout = ((id?: number) => (w.due.delete(id), clear(id))) as typeof clearTimeout
  })
  await page.goto('/')
  await expect(page.getByText('Không mở được danh sách cảnh. Đóng app rồi mở lại.')).toBeVisible()
  const due = () => page.evaluate(() => (window as unknown as { due: Set<unknown> }).due.size)
  await expect.poll(due).toBe(1)
  await button(page, 'Chụp cảnh mới').click()
  await expect(note(page)).toBeVisible()
  // React dọn màn cũ sau khi đã vẽ màn mới, chậm hơn chừng một khung hình
  await expect.poll(due).toBe(0)
})

test('không đọc được cảnh: nói ra, bấm là về trang Cảnh, kho lành thì mở được', async ({ page }) => {
  await newScene(page)
  await drawn(page, 3)
  await page.addInitScript(() => {
    const p = IDBObjectStore.prototype,
      { get } = p
    p.get = function (key) {
      if (this.name === 'scenes') throw new DOMException('hỏng', 'UnknownError')
      return get.call(this, key)
    }
    addEventListener('kho-lanh', () => (p.get = get), { once: true })
  })
  await page.reload()
  await expect(page.locator('h1')).toHaveText('Không mở được cảnh này. Đóng app rồi mở lại.')
  await button(page, 'Về trang Cảnh').click()
  await page.evaluate(() => dispatchEvent(new Event('kho-lanh')))
  await page.locator('.list li').getByRole('link').click()
  await drawn(page, 3)
})

test('chưa có khóa: không hỏi, không qua màn chờ. Hỏi AI thì đưa tới chỗ dán khóa, nói vì sao cần và lấy ở đâu', async ({ page }) => {
  await page.goto('/#/canh/moi')
  await choose(page)
  await expect(page.getByText('Chưa có khóa AI nên ảnh không gửi đi đâu.')).toBeVisible()
  await button(page, 'Gợi ý cho tôi').click()
  await expect(news(page)).toContainText('Chưa có khóa AI. Đang gợi ý từ thư viện.')
  await drawn(page, 3)
  // Đã hỏi lần nào đâu mà "lại"
  await expect(button(page, 'Hỏi AI lại')).toHaveCount(0)
  await button(page, 'Hỏi AI').click()
  const key = page.getByLabel('Khóa AI', { exact: true })
  await expect(key).toBeVisible()
  await expect(page.locator('p:has(+ p + #khoa-ai)')).toHaveText('Cần khóa AI để app xem ảnh. Lấy khóa ở đâu?')
  await expect(page.locator('p:has(+ #khoa-ai)')).toHaveText('Vào aistudio.google.com bằng tài khoản Google, mở API Keys, bấm Create API key, chép khóa rồi dán vào ô dưới đây.')
  await key.fill('khoa-gia-de-thu')
  await expect(page.getByText('Lấy khóa ở đâu?')).toHaveCount(0)
  // Dán khóa xong quay lại: câu "Chưa có khóa AI" không còn đúng, và AI vẫn chưa xem lần nào
  await settle(page)
  await page.goBack()
  await expect(news(page)).toHaveText(/^Đang gợi ý từ thư viện\.\s*Hỏi AI$/)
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
  await expect.poll(async () => (await inStore(page)).prop).toBe('ghe')
  const seated = await poses()
  expect(seated[0]).toBe(first[0])
  expect(seated[1]).not.toBe(first[1])
  await drawn(page, 3)
  await cards(page).nth(1).click()
  await expect(page.getByText('Dáng này cần ghế. Chỗ này có ghế thì kéo người tới, không thì đổi dáng.')).toBeVisible()
  await page.reload()
  await expect(button(page, 'Ghế')).toHaveAttribute('aria-pressed', 'true')
  expect(await poses()).toEqual(seated)
  // Món nằm khuất bên phải, chọn rồi mở lại vẫn phải thấy
  await button(page, 'Không có gì').click()
  await expect(button(page, 'Không có gì')).toHaveAttribute('aria-pressed', 'true')
  // Nút đổi ngay, còn máy đang bận dựng dáng thì ghi xong sau vài phần mười giây, máy chậm là 2, 3 giây: tải lại trước lúc đó là bài thử tự làm mất
  await expect.poll(async () => (await inStore(page)).prop).toBe('khong')
  await page.reload()
  await expect
    .poll(async () => {
      const { x, width } = (await button(page, 'Không có gì').boundingBox())!
      return x >= 0 && x + width <= page.viewportSize()!.width
    })
    .toBe(true)
  // Phông tới sau lúc cuộn thì các nút phình ra, đẩy món cuối khuất đi. Khuất nhiều hay ít tùy phông của máy, nên đo thẳng: còn bao nhiêu chưa cuộn tới
  const row = page.locator('.chips'),
    width = () => row.evaluate((el) => el.scrollWidth),
    unseen = () => row.evaluate((el) => el.scrollWidth - el.clientWidth - el.scrollLeft)
  await expect.poll(unseen).toBeLessThan(2)
  // Mạng chậm, phông tới sau khi cảnh đã hiện bằng phông của máy
  let release = () => {}
  const late = new Promise<void>((r) => (release = r))
  await page.route(/be-vietnam-pro.*\.woff2/, async (r) => (await late, r.continue()))
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect.poll(unseen).toBeLessThan(2)
  const before = await width()
  release()
  await expect.poll(width).not.toBe(before)
  await expect.poll(unseen).toBeLessThan(2)
})

test.describe('chọn món đồ rồi làm tiếp liền tay', () => {
  /** Cảnh không có AI, đã mở dải đổi dáng. Trả về các chỗ lúc đầu */
  const start = async (page: Page) => {
    await newScene(page)
    await drawn(page, 3)
    await button(page, 'Đổi dáng').click()
    return (await inStore(page)).shots
  }
  const select = async (page: Page, i: number) => {
    await cards(page).nth(i).click()
    await expect(cards(page).nth(i)).toHaveAttribute('aria-pressed', 'true')
    // Sang thẻ của tấm khác thì khung ảnh được thay, mà tapAtOnce không biết đợi
    await expect(stage(page)).toBeVisible()
  }
  /** Mở dải đổi dáng là trang cuộn xuống, màn thấp thì hình nằm khuất phía trên: về đầu trang rồi mới đặt tay */
  const inPicture = async (page: Page, x: number, y: number) => {
    await page.evaluate(() => scrollTo(0, 0))
    return onStage(page, x, y)
  }
  /** Không có câu đỏ, và mở lại thì thấy y như đang thấy. Trả về cảnh trong máy */
  const saved = async (page: Page) => {
    const title = page.locator('h2'),
      seen = (await title.textContent())!,
      scene = await inStore(page)
    await expect(page.getByText(UNSAVED)).toHaveCount(0)
    await page.reload()
    await expect(title).toHaveText(seen)
    expect((await inStore(page)).shots).toEqual(scene.shots)
    return scene
  }

  test('chạm sàn: dáng mới đứng đúng chỗ vừa chạm', async ({ page }) => {
    const before = await start(page)
    await tapAtOnce(page, ['Ghế', FLOOR])
    const { prop, shots } = await saved(page)
    expect(prop).toBe('ghe')
    expect(shots[0].poseId).not.toBe(before[0].poseId)
    expect(shots[0]).toMatchObject({ mine: true })
    expect(shots[0].x).toBeLessThan(before[0].x - 0.15)
    expect(shots.slice(1).map((s: { poseId: string }) => s.poseId)).not.toContain(before[1].poseId)
  })
  test('máy đang bận, trình duyệt giao cú chạm sàn trước cú bấm món đồ: vẫn là dáng mới', async ({ page }) => {
    const before = await start(page)
    await tapAtOnce(page, ['Ghế', FLOOR], true)
    const { prop, shots } = await saved(page)
    expect(prop).toBe('ghe')
    expect(shots[0].poseId).not.toBe(before[0].poseId)
    expect(shots[0].x).toBeLessThan(before[0].x - 0.15)
  })
  test('máy đang bận, chạm người liền sau món đồ: màn chỉnh mở trên dáng mới', async ({ page }) => {
    const before = await start(page)
    await tapAtOnce(page, ['Ghế', [before[0].x, 0.6]], true)
    await still(page)
    await button(page, 'Tay').click()
    await dialog(page).locator('.chips button[aria-pressed="false"]').first().click()
    await button(page, 'Xong').click()
    await expect(dialog(page)).toHaveCount(0)
    const { prop, shots } = await saved(page)
    expect(prop).toBe('ghe')
    expect(shots[0].poseId).not.toBe(before[0].poseId)
    expect(shots[0].edit).toBeTruthy()
  })
  test('máy đang bận, kéo người liền sau món đồ: dáng mới đi theo tay', async ({ page }) => {
    const before = await start(page),
      { width } = (await stage(page).boundingBox())!,
      from = await inPicture(page, before[0].x, 0.6)
    await page.mouse.move(...from)
    await page.mouse.down()
    await page.mouse.move(from[0] - 30, from[1])
    // Click của món đồ bấm trước đó giờ mới tới
    await button(page, 'Ghế').evaluate((b: HTMLElement) => b.click())
    const chosen = (await inStore(page)).shots
    await page.mouse.move(from[0] - width * 0.25, from[1])
    await page.mouse.up()
    const { prop, shots } = await saved(page)
    expect(prop).toBe('ghe')
    expect(shots[0].poseId).toBe(chosen[0].poseId)
    expect(shots[0].poseId).not.toBe(before[0].poseId)
    expect(shots[0].x).toBeLessThan(chosen[0].x - 0.15)
  })
  test('Lật người, Đổi dáng, Chỉnh dáng: đều là trên dáng mới', async ({ page }) => {
    const before = await start(page)
    await tapAtOnce(page, ['Ghế', 'Lật người'])
    const seated = (await saved(page)).shots
    expect(seated[0].poseId).not.toBe(before[0].poseId)
    expect(seated[0]).toMatchObject({ mine: true, mirrored: true })

    await select(page, 1)
    await button(page, 'Đổi dáng').click()
    const pose = (await page.locator('.strip button[aria-pressed="false"]').last().getAttribute('aria-label'))!
    await tapAtOnce(page, ['Tường', pose])
    await expect(page.locator('h2')).toHaveText(pose)
    const { prop, shots } = await saved(page)
    expect(prop).toBe('tuong')
    expect(shots.map((s: { id: string }) => s.id)).not.toContain(seated[1].id)
    expect(shots[1]).toMatchObject({ mine: true })

    await select(page, 2)
    await tapAtOnce(page, ['Lan can', 'Chỉnh dáng'])
    await still(page)
    await button(page, 'Tay').click()
    await dialog(page).locator('.chips button[aria-pressed="false"]').first().click()
    await button(page, 'Xong').click()
    await expect(page.locator('h2')).toContainText(', đã chỉnh')
    const last = (await saved(page)).shots
    expect(last[2].poseId).not.toBe(shots[2].poseId)
    expect(last[2].edit.basePoseId).toBe(last[2].poseId)
  })
  test('máy đang ghi rất chậm: dáng vẫn đổi ngay, chạm sàn lúc chưa ghi xong thì chỗ đó vẫn còn', async ({ page }) => {
    const before = await start(page)
    const release = await holdStore(page)
    const title = page.locator('h2'),
      old = (await title.textContent())!
    await button(page, 'Ghế').click()
    await expect(button(page, 'Ghế')).toHaveAttribute('aria-pressed', 'true')
    await expect(title).not.toHaveText(old)
    await page.mouse.click(...(await inPicture(page, ...FLOOR)))
    await release()
    const { prop, shots } = await saved(page)
    expect(prop).toBe('ghe')
    expect(shots[0].poseId).not.toBe(before[0].poseId)
    expect(shots[0].x).toBeLessThan(before[0].x - 0.15)
  })
  test('máy đầy: câu đỏ hiện cho tới khi ghi được, rồi một lần bấm là mọi thứ nằm trong máy', async ({ page }) => {
    await start(page)
    await fillUp(page)
    // Bấm Xong mà không chỉnh gì thì vẫn là chỗ của app, lát nữa gợi ý mới thay chỗ này
    await select(page, 2)
    await button(page, 'Chỉnh dáng').click()
    await button(page, 'Xong').click()
    await expect(page.getByText(UNSAVED)).toBeVisible()
    await select(page, 0)
    await tapAtOnce(page, ['Ghế', FLOOR])
    await select(page, 1)
    await button(page, 'Cách chụp').click()
    await button(page, 'Tôi chụp xong rồi').click()
    await expect(cards(page).nth(1)).toHaveClass(/shot/)
    const seated = (await page.locator('h2').textContent())!
    await button(page, 'Tường').click()
    await expect(page.getByText(UNSAVED)).toBeVisible()
    expect((await inStore(page)).prop).toBeUndefined()

    await freeUp(page)
    await button(page, 'Lật người').click()
    await expect(page.getByText(UNSAVED)).toHaveCount(0)
    // Chỗ đã dời và chỗ đã chụp giữ dáng ngồi, chỗ còn lại theo món chọn sau
    await expect(page.locator('h2')).toHaveText(seated)
    const { prop, shots } = await saved(page)
    expect(prop).toBe('tuong')
    expect(shots[0]).toMatchObject({ mine: true })
    expect(shots[1]).toMatchObject({ mine: true, mirrored: true, doneAt: expect.any(String) })
    const shotAt = await page.evaluate(async (poseId) => {
      const path = '/src/data/db.ts',
        { poseStates } = await import(/* @vite-ignore */ path)
      return (await poseStates()).find((s: { poseId: string }) => s.poseId === poseId)?.shotAt
    }, shots[1].poseId)
    expect(shotAt).toEqual(expect.any(String))
  })
  test('chọn liền hai món: món sau được dùng', async ({ page }) => {
    await start(page)
    await tapAtOnce(page, ['Ghế', 'Tường'])
    await expect(button(page, 'Tường')).toHaveAttribute('aria-pressed', 'true')
    const both = (await saved(page)).shots
    await button(page, 'Tường').click()
    await expect.poll(async () => (await inStore(page)).shots[0].id).not.toBe(both[0].id)
    // Chọn thẳng Tường cũng ra đúng ba dáng đó
    expect((await inStore(page)).shots.map((s: { poseId: string }) => s.poseId)).toEqual(both.map((s: { poseId: string }) => s.poseId))
  })
})

test('còn đang đọc ảnh thì chưa bấm được Gợi ý cho tôi, dù đã có tấm đọc xong', async ({ page }) => {
  await page.goto('/#/canh/moi')
  await choose(page, PHOTOS.slice(0, 1))
  await expect(button(page, 'Gợi ý cho tôi')).toBeEnabled()
  // Từ giờ bước mở ảnh nằm đợi tới khi bài thử cho chạy tiếp
  await page.evaluate(() => {
    const real = window.createImageBitmap.bind(window) as (blob: Blob, how?: ImageBitmapOptions) => Promise<ImageBitmap>,
      gate = new Promise((ok) => addEventListener('mo-anh', ok, { once: true }))
    window.createImageBitmap = ((blob: Blob, how?: ImageBitmapOptions) => gate.then(() => real(blob, how))) as typeof createImageBitmap
  })
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles(PHOTOS.slice(1))
  await expect(page.locator('.cell[aria-busy="true"]')).toHaveCount(2)
  await expect(button(page, 'Gợi ý cho tôi')).toBeDisabled()
  await page.evaluate(() => dispatchEvent(new Event('mo-anh')))
  await expect(button(page, 'Gợi ý cho tôi')).toBeEnabled()
  await expect(page.locator('.cell[aria-busy="true"]')).toHaveCount(0)
})

test('trang Cảnh có sẵn ảnh thu nhỏ của tấm đầu, không phải mở lại ảnh gốc', async ({ page }) => {
  await newScene(page)
  await drawn(page, 3)
  await page.evaluate(() => {
    const real = window.createImageBitmap.bind(window) as (blob: Blob, how?: ImageBitmapOptions) => Promise<ImageBitmap>
    window.createImageBitmap = ((blob: Blob, how?: ImageBitmapOptions) => ((document.body.dataset.decoded = 'roi'), real(blob, how))) as typeof createImageBitmap
  })
  await home(page)
  await expect(page.getByRole('link', { name: /Đã chụp 0 trong 3 chỗ/ }).locator('img')).toHaveJSProperty('naturalHeight', 400)
  await expect(page.locator('body')).not.toHaveAttribute('data-decoded')
})

test('cảnh AI chưa đặt tên thì gọi bằng ngày giờ tạo, để phân biệt được các cảnh trên trang Cảnh', async ({ page }) => {
  await page.goto('/#/cai-dat')
  await page.evaluate(async () => {
    const file = '/src/data/db.ts',
      { createScene, db, setShots } = await import(/* @vite-ignore */ file),
      blob = await (await fetch('/canh-mau/pho-1.jpg')).blob()
    for (const [hour, title] of [[9, undefined], [10, undefined], [11, 'Phố tường vàng']] as const) {
      const { id } = await createScene({ people: 1, photos: [{ blob, width: 1650, height: 2200, focal35: 24 }] })
      if (title) await setShots(id, { title })
      await db.scenes.update(id, { createdAt: new Date(2026, 11, 25, hour, 5).toISOString() })
    }
  })
  await page.goto('/#/')
  await expect(page.locator('.list b')).toHaveText(['Phố tường vàng', 'Cảnh 25/12, 10:05', 'Cảnh 25/12, 09:05'])
})

test('ô ảnh: giữ thứ tự, đổi, xóa, quá năm tấm, ảnh hỏng, ảnh 0,5x', async ({ page }) => {
  await page.goto('/#/canh/moi')
  const [a, b, c] = PHOTOS as [(typeof PHOTOS)[0], (typeof PHOTOS)[0], (typeof PHOTOS)[0]],
    broken = { name: 'IMG_0001.HEIC', mimeType: 'image/heic', buffer: Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypheic\0\0\0\0mif1heic'), Buffer.alloc(5000, 7)]) },
    look = (i: number) => cells(page).nth(i).evaluate((e) => getComputedStyle(e).backgroundImage)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Chụp 3 đến 5 tấm rộng, mỗi tấm một hướng')
  const [more, angles] = [page.getByText('Thêm tấm nữa thì gợi ý nhiều chỗ hơn'), page.getByText('Thêm góc khác thì gợi ý sẽ đa dạng hơn')]
  await expect(more).toHaveCount(0)
  // Mới một tấm: bấm được rồi, nhưng nói ngay dưới nút là thêm tấm nữa thì hơn
  await choose(page, [a])
  await expect(button(page, 'Gợi ý cho tôi')).toBeEnabled()
  await expect(more).toBeVisible()
  await expect(angles).toHaveCount(0)
  await choose(page, [b])
  await expect(angles).toBeVisible()
  await expect(more).toHaveCount(0)
  await cells(page).nth(1).click()
  await button(page, 'Xóa tấm 2').click()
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

/* ---------- Rời Cảnh mới rồi quay lại ---------- */
const note = (page: Page) => page.getByLabel(/^Muốn chụp kiểu gì/),
  busy = (page: Page) => page.locator('.cell[aria-busy="true"]'),
  /** Từng ô đang hiện hình nào: mã băm của chính file hình. Ô không mở được hình thì để trống */
  pictures = (page: Page) =>
    cells(page).evaluateAll((all) =>
      Promise.all(
        all.map(async (cell) => {
          const url = /url\("(.*)"\)/.exec(getComputedStyle(cell).backgroundImage)?.[1]
          return url ? new Uint8Array(await crypto.subtle.digest('SHA-256', await (await fetch(url)).arrayBuffer())).join() : ''
        }),
      ),
    )

test('ghi chú: ô cao theo chữ tới ba dòng, có số đếm, dán dài thì cắt ở hết từ, Enter thì xong chứ không xuống dòng', async ({ page }) => {
  await page.goto('/#/canh/moi')
  const box = note(page),
    tall = () => box.evaluate((e) => Math.round(e.getBoundingClientRect().height)),
    count = page.locator('.count')
  await expect(count).toHaveCount(0)
  const one = await tall()
  expect(one).toBeLessThanOrEqual(52)
  await box.fill('Áo trắng, muốn thấy cả giàn hoa')
  await expect(count).toHaveText('31/200')
  expect(await tall()).toBe(one)
  await box.fill('Áo trắng, muốn thấy cả giàn hoa, đứng dưới bóng cây cho mát')
  const two = await tall()
  expect(two).toBeGreaterThan(one + 15)
  const words = 'ưu tiên dáng đứng có thấy cả bậc thềm '.repeat(20)
  await box.fill(words)
  const kept = await box.inputValue()
  expect(kept.length).toBeLessThanOrEqual(200)
  expect(words.startsWith(kept) && words[kept.length] === ' ').toBe(true)
  await expect(count).toHaveText(`${kept.length}/200`)
  // Ba dòng là thôi cao thêm, phần còn lại cuộn trong ô. Viền 1,5 điểm nên cho lệch một
  expect(Math.abs((await tall()) - (two + (two - one)))).toBeLessThanOrEqual(1)
  await box.fill('Áo trắng')
  expect(await tall()).toBe(one)
  // Enter để nhận chữ đang bỏ dấu thì chưa phải là gõ xong
  await box.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  await expect(box).toBeFocused()
  await box.press('Enter')
  await expect(box).toHaveValue('Áo trắng')
  await expect(box).not.toBeFocused()
})

test('ghi chú: dán dài vào giữa câu thì chữ đã viết còn nguyên, con trỏ ở lại chỗ vừa gõ', async ({ page }) => {
  await page.goto('/#/canh/moi')
  const box = note(page),
    /** Chọn từ chữ thứ mấy tới chữ thứ mấy rồi chèn, như người dùng dán */
    put = (text: string, from: number, to = from) =>
      box.evaluate(
        (e: HTMLTextAreaElement, [text, from, to]) => {
          e.focus()
          e.setSelectionRange(from, to)
          document.execCommand('insertText', false, text)
        },
        [text, from, to] as const,
      ),
    caret = () => box.evaluate((e: HTMLTextAreaElement) => [e.selectionStart, e.selectionEnd])
  await box.fill('ĐẦU câu của tôi. CUỐI câu quan trọng')
  await put(` ${'chỗ này có hồ sen và cầu gỗ '.repeat(9)}`, 16)
  const got = await box.inputValue(),
    [at] = await caret()
  expect(got.length).toBeLessThanOrEqual(200)
  expect(got).toMatch(/^ĐẦU câu của tôi\. chỗ này có hồ sen .*\S CUỐI câu quan trọng$/)
  expect(got.slice(at)).toBe(' CUỐI câu quan trọng')
  // Bấm xóa tiếp là xóa đúng chữ vừa dán
  await box.press('Backspace')
  await expect(box).toHaveValue(got.slice(0, at! - 1) + got.slice(at))

  await box.fill('một hai')
  await put('\nhai dòng\n', 3)
  await expect(box).toHaveValue('một hai dòng hai')
  expect(await caret()).toEqual([13, 13])

  const full = `${'aa '.repeat(66)}aa`
  await box.fill(full)
  await put('b', 5)
  await expect(box).toHaveValue(full)
  expect(await caret()).toEqual([5, 5])
  await expect(page.locator('.count')).toHaveText('200/200')
})

test('ghi chú: bộ gõ đang ghép dấu thì không ai sửa ô giữa chừng, ghép xong mới cắt phần quá 200', async ({ page, browserName }) => {
  await page.goto('/#/canh/moi')
  const box = note(page),
    // Bộ gõ thật chỉ gọi được trên Chrome. WebKit thì tự phát đúng chuỗi sự kiện của Safari: ghép xong mới có một lần nhập cuối
    ime = browserName === 'chromium' ? await page.context().newCDPSession(page) : null,
    byHand = (steps: string[]) =>
      box.evaluate((e: HTMLTextAreaElement, steps) => {
        const put = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!,
          [head, tail] = [e.value.slice(0, e.selectionStart), e.value.slice(e.selectionEnd)],
          type = (text: string, isComposing: boolean) => {
            put.call(e, head + text + tail)
            e.setSelectionRange(head.length + text.length, head.length + text.length)
            e.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing }))
          }
        e.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
        for (const text of steps) type(text, true)
        const during = e.value
        e.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: steps.at(-1)! }))
        e.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: false }))
        return during
      }, steps),
    word = async (steps: string[]) => {
      if (!ime) return byHand(steps)
      for (const text of steps) await ime.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length })
      const during = await box.inputValue()
      await ime.send('Input.insertText', { text: steps.at(-1)! })
      return during
    }
  await box.fill('đứng cạnh  cho mát')
  await box.evaluate((e: HTMLTextAreaElement) => e.setSelectionRange(10, 10))
  await word(['t', 'tu', 'tuo', 'tươ', 'tươn', 'tương', 'tường'])
  await expect(box).toHaveValue('đứng cạnh tường cho mát')
  expect(await box.evaluate((e: HTMLTextAreaElement) => e.selectionStart)).toBe(15)

  const almost = `${'aa '.repeat(66)}` // 198 chữ cái
  await box.fill(almost)
  expect(await word(['t', 'tu', 'tuo', 'tươ', 'tươn', 'tương', 'tường'])).toBe(`${almost}tường`)
  await expect(box).toHaveValue(almost)
  await word(['m', 'má'])
  await expect(box).toHaveValue(`${almost}má`)
})

test('rời Cảnh mới, ghé màn khác rồi quay lại: ảnh, thứ tự, số người, ghi chú còn nguyên. Tạo xong cảnh thì lần sau trống', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Chụp cảnh mới').click()
  await choose(page)
  // Bỏ tấm đầu rồi chọn lại nó: thứ tự thành 2, 3, 1
  await cells(page).first().click()
  await button(page, 'Xóa tấm 1').click()
  await choose(page, PHOTOS.slice(0, 1))
  await button(page, '2 người').click()
  await note(page).fill('Áo trắng, lên nhạc')
  await expect.poll(async () => new Set(await pictures(page)).size).toBe(3)
  const before = await pictures(page)
  expect(before).not.toContain('')
  await button(page, 'Cảnh').click()
  await page.locator('.tabs').getByRole('link', { name: 'Dáng' }).click()
  await page.locator('.tabs').getByRole('link', { name: 'Cảnh' }).click()
  await button(page, 'Chụp cảnh mới').click()
  await expect.poll(() => pictures(page)).toEqual(before)
  await expect(button(page, '2 người')).toHaveAttribute('aria-pressed', 'true')
  await expect(note(page)).toHaveValue('Áo trắng, lên nhạc')
  await button(page, 'Gợi ý cho tôi').click()
  await expect(cards(page).first()).toBeVisible()
  expect(await inStore(page)).toMatchObject({ people: 2, note: 'Áo trắng, lên nhạc' })
  await expect(cards(page).locator('span')).toHaveText(['Tấm 1', 'Tấm 2', 'Tấm 3'])
  await home(page)
  await expect(page.locator('.list li')).toHaveCount(1)
  await button(page, 'Chụp cảnh mới').click()
  await expect(button(page, '1 người')).toHaveAttribute('aria-pressed', 'true')
  await expect(cells(page)).toHaveCount(0)
  await expect(note(page)).toHaveValue('')
})

test('cảnh đã vào máy mà màn sau chưa mở ra: ảnh vẫn nằm yên trên màn, nút tắt, không chớp màn trống', async ({ page }) => {
  // Kho trả lời chậm hai giây mỗi khi app đọc trạng thái các dáng để chọn gợi ý
  await slowReads(page)
  await newScene(page)
  const inPhone = () =>
    page.evaluate(async () => {
      const path = '/src/data/db.ts'
      return (await (await import(/* @vite-ignore */ path)).recentScenes()).length
    })
  await expect.poll(inPhone).toBe(1)
  expect(await cells(page).locator('.num').allInnerTexts()).toEqual(['1', '2', '3'])
  await expect(button(page, 'Gợi ý cho tôi')).toBeDisabled()
  await expect(cards(page)).toHaveCount(3)
})

test('rời Cảnh mới lúc ảnh còn đang đọc: quay lại thì các tấm đọc xong cả, tấm đã xóa không tự hiện lại', async ({ page }) => {
  // Chưa cho mở tấm nào cho tới khi gọi
  await page.addInitScript(() => {
    const open = createImageBitmap,
      wait = new Promise((ok) => addEventListener('mo-anh', ok, { once: true }))
    window.createImageBitmap = async (...a: any[]) => (await wait, open(...(a as [any])))
  })
  await page.goto('/#/canh/moi')
  const [a, b, c] = PHOTOS
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles([a!, b!, { name: 'IMG_0001.HEIC', mimeType: 'image/heic', buffer: Buffer.alloc(5000, 7) }, c!])
  await expect(busy(page)).toHaveCount(4)
  await cells(page).nth(1).click()
  await button(page, 'Xóa ảnh này').click()
  await button(page, 'Cảnh').click()
  await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
  await page.evaluate(() => dispatchEvent(new Event('mo-anh')))
  // Đang ở màn khác mà ảnh vẫn đọc cho tới hết
  const stillReading = () =>
    page.evaluate(async () => {
      const path = '/src/app/draft.ts',
        { cells } = (await import(/* @vite-ignore */ path)).draftNow()
      return cells.filter((c: { photo?: object; problem?: string }) => !c.photo && !c.problem).length
    })
  await expect.poll(stillReading).toBe(0)
  await button(page, 'Chụp cảnh mới').click()
  await expect(page.locator('.cell .num')).toHaveText(['1', '2'])
  await expect(cells(page).nth(1)).toHaveText('Không mở được ảnh này, thử ảnh JPEG hoặc PNG')
  await expect(cells(page)).toHaveCount(3)
  await button(page, 'Gợi ý cho tôi').click()
  await expect(cards(page).locator('span').last()).toHaveText('Tấm 2')
})

test('bấm Gợi ý, lùi ra lúc máy còn đang ghi rồi quay lại: vẫn chỉ một cảnh, và vào đúng cảnh đó', async ({ page }) => {
  await page.goto('/#/canh/moi')
  await choose(page)
  const release = await holdStore(page)
  await button(page, 'Gợi ý cho tôi').click()
  await expect(button(page, 'Gợi ý cho tôi')).toBeDisabled()
  await button(page, 'Cảnh').click()
  await button(page, 'Chụp cảnh mới').click()
  await expect(cells(page)).toHaveCount(3)
  await expect(button(page, 'Gợi ý cho tôi')).toBeDisabled()
  await release()
  await expect(cards(page)).toHaveCount(3)
  await home(page)
  await expect(page.locator('.list li')).toHaveCount(1)
})

test('bấm Gợi ý rồi lùi ra xem dáng: cảnh ghi xong thì vẫn ở yên màn đang xem, không bị kéo đi', async ({ page }) => {
  await page.goto('/#/canh/moi')
  await choose(page)
  const release = await holdStore(page)
  await button(page, 'Gợi ý cho tôi').click()
  await button(page, 'Cảnh').click()
  await page.getByRole('link', { name: 'Dáng', exact: true }).click()
  await expect(page).toHaveURL(/#\/dang$/)
  await release()
  // Cảnh đã có đủ ba chỗ đứng trong máy
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const path = '/src/data/db.ts',
          { recentScenes } = await import(/* @vite-ignore */ path)
        return (await recentScenes()).map((c: { total: number }) => c.total)
      }),
    )
    .toEqual([3])
  await page.waitForTimeout(300)
  await expect(page).toHaveURL(/#\/dang$/)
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
  // Ba chỗ của app, và thẻ Thêm chỗ của tấm thứ tư
  await drawn(page, 4)
})

test.describe('lỡ tay và sự cố', () => {
  test.use({ allowed: [/Failed to load resource/] })
  test('cảnh đã vào máy mà máy lại báo hỏng: bấm lại không thành hai cảnh', async ({ page }) => {
    // Dexie lấy hàm này lúc mở kho, nên phải thay từ đầu rồi tới lúc bấm mới bật
    await page.addInitScript(() => {
      const { transaction } = IDBDatabase.prototype
      let lie = false
      addEventListener('noi-doi', () => (lie = true))
      IDBDatabase.prototype.transaction = function (...asked) {
        const work = transaction.apply(this, asked)
        if (!lie || asked[1] !== 'readwrite') return work
        lie = false
        // Nghe trước Dexie: ghi xong thật, nhưng Dexie chỉ nghe thấy là bị bỏ
        work.addEventListener('complete', (e) => {
          e.stopImmediatePropagation()
          work.onabort!(new Event('abort'))
        })
        return work
      }
    })
    await page.goto('/#/canh/moi')
    await choose(page)
    await page.evaluate(() => dispatchEvent(new Event('noi-doi')))
    await button(page, 'Gợi ý cho tôi').click()
    await expect(page.getByText('Không lưu được cảnh này.')).toBeVisible()
    await button(page, 'Gợi ý cho tôi').click()
    await drawn(page, 3)
    await home(page)
    await expect(page.locator('.list li')).toHaveCount(1)
    await expect(page.locator('.list li')).toContainText('Đã chụp 0 trong 3 chỗ')
  })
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

  test('màn chờ: chạm khoảng trống bên phải chữ Dừng thì AI vẫn xem tiếp', async ({ page }) => {
    await settle(page)
    const { calls, give } = await holding(page)
    await newScene(page)
    await expect.poll(() => calls.length).toBe(1)
    const { y, height } = (await button(page, 'Dừng').boundingBox())!
    await page.mouse.click(page.viewportSize()!.width - 40, y + height / 2)
    give()
    // Dừng rồi thì chỉ có ba chỗ của thư viện
    await expect(cards(page)).toHaveCount(5)
    await expect(news(page)).toHaveCount(0)
  })

  test('máy hết chỗ lúc lưu: ảnh còn trên màn, xóa bớt rồi bấm lại được', async ({ page }) => {
    await settle(page)
    await google(page, done)
    await page.goto('/#/canh/moi')
    await choose(page)
    await page.evaluate(() => {
      const p = IDBObjectStore.prototype,
        put = p.put
      p.put = () => {
        p.put = put
        throw new DOMException('Hết chỗ', 'QuotaExceededError')
      }
    })
    await button(page, 'Gợi ý cho tôi').click()
    await expect(page.getByText('Không lưu được cảnh này. Máy có thể đã hết chỗ trống, xóa bớt rồi bấm lại.')).toBeVisible()
    await expect(cells(page)).toHaveCount(3)
    // Đi xóa bớt cảnh cũ rồi quay lại: ảnh vẫn đó, câu báo cũng còn
    await button(page, 'Cảnh').click()
    await button(page, 'Chụp cảnh mới').click()
    await expect(cells(page)).toHaveCount(3)
    await expect(page.getByText('Không lưu được cảnh này.')).toBeVisible()
    await button(page, 'Gợi ý cho tôi').click()
    await expect(cards(page)).toHaveCount(5)
  })

  test('máy hết chỗ lúc ghi gợi ý: nói rõ, bấm Làm lại thì chạy tiếp', async ({ page }) => {
    await settle(page)
    const { calls, give } = await holding(page)
    await newScene(page)
    await expect.poll(() => calls.length).toBe(1)
    await fillUp(page)
    give()
    // Vẫn còn đầy mà cứ bấm Làm lại: chỉ là cất lại câu trả lời đã có, không tốn thêm lượt hỏi nào
    for (let i = 0; i < 3; i++) {
      await expect(page.locator('h1')).toHaveText('Không lưu được gợi ý. Máy có thể đã hết chỗ trống, xóa bớt rồi làm lại.')
      if (i === 2) await freeUp(page)
      await button(page, 'Làm lại').click()
    }
    await expect(cards(page)).toHaveCount(5)
    expect(calls).toHaveLength(1)
  })

  test('máy hết chỗ lúc đã vào cảnh: câu đỏ hiện, Hỏi AI lại là cất lại câu trả lời đã có, không hỏi thêm', async ({ page }) => {
    await settle(page)
    const { calls, give } = await holding(page)
    await newScene(page)
    await button(page, 'Không chờ, gợi ý không cần AI').click()
    await drawn(page, 3)
    await fillUp(page)
    give()
    for (let i = 0; i < 3; i++) {
      await expect(page.getByText(UNSAVED)).toBeVisible()
      await expect(news(page)).toContainText(STOPPED)
      if (i === 2) await freeUp(page)
      await button(page, 'Hỏi AI lại').click()
    }
    await expect(news(page)).toContainText(OFFER)
    await expect(page.getByText(UNSAVED)).toHaveCount(0)
    await button(page, 'Xem').click()
    await drawn(page, 5)
    expect(calls).toHaveLength(1)
  })

  test('máy đầy lúc bấm "Không" rồi đổi ý: hết đầy là máy có đúng bộ đang thấy', async ({ page }) => {
    await settle(page)
    const { calls, give } = await holding(page)
    await newScene(page)
    await button(page, 'Không chờ, gợi ý không cần AI').click()
    await drawn(page, 3)
    give()
    await expect(news(page)).toContainText(OFFER)
    await fillUp(page)
    await button(page, 'Không').click()
    await expect(page.getByText(UNSAVED)).toBeVisible()
    // Chạm lại đúng chỗ cũ trong 0,4 giây thì app coi là chạm đúp và bỏ qua
    await page.waitForTimeout(400)
    await button(page, 'Xem gợi ý AI').click()
    await drawn(page, 5)
    await freeUp(page)
    await button(page, 'Lật người').click()
    await expect(page.getByText(UNSAVED)).toHaveCount(0)
    await page.reload()
    await drawn(page, 5)
    await expect(news(page)).toHaveCount(0)
    expect(calls).toHaveLength(1)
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
        const small = await page.locator('main button:visible, main a:visible, main input:visible, main textarea:visible').evaluateAll((all) =>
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
    // Đủ năm chấm mà câu "Đã chụp" vẫn một dòng: hàng cao đúng bằng ảnh cộng lề, chữ không rớt lẻ
    await expect(page.locator('.list li')).toContainText('Đã chụp 0 trong 5 chỗ')
    expect((await page.locator('.list li').boundingBox())!.height).toBe(84)
    const lines = await page.getByRole('link', { name: 'Không có mạng? Chọn nhanh một dáng' }).evaluate((a) => {
      const r = document.createRange()
      r.selectNodeContents(a)
      return new Set([...r.getClientRects()].map((b) => b.top)).size
    })
    expect(lines).toBe(1)
  })
