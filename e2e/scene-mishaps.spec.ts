// Màn cảnh lúc lỡ tay hoặc gặp sự cố: chạm đúp, nhấc từng ngón, máy không cho lưu, mất mạng, iOS tải lại app.
import { expect, type Page } from '@playwright/test'
import { atStep, button, cards, CROPPED, dialog, doubleTap, drag, hide, holdsSwipe, lesson, middle, open, places, reach, ready, stage, steps, still, stored, test } from './scene-page'

type Finger = [kind: 'pointerdown' | 'pointermove' | 'pointerup', id: number, x: number, y: number]
/** Ngón tay giả trên hình: chuột của Playwright chỉ có một ngón */
const fingers = (page: Page, list: Finger[]) =>
  stage(page).evaluate((c, list) => {
    for (const [kind, id, x, y] of list)
      c.dispatchEvent(new PointerEvent(kind, { pointerId: id, isPrimary: id === 1, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true }))
  }, list)
/** Từ giờ mọi lần ghi vào máy đều hỏng, hoặc chỉ hỏng vài lần đầu */
const breakStorage = (page: Page, times = 1e9) =>
  page.evaluate((times) => {
    const p = IDBObjectStore.prototype,
      put = p.put
    p.put = function (this: IDBObjectStore, ...a: Parameters<typeof put>) {
      if (times-- > 0) throw new DOMException('Hết chỗ', 'QuotaExceededError')
      return put.apply(this, a)
    }
  }, times)
/** Lần chạm thứ hai của một cú chạm đúp: rơi vào màn đang có lúc này, giờ ghi trên sự kiện cách lần đầu ms mili giây dù máy chạy test nhanh hay chậm */
const markTaps = (page: Page) => page.evaluate(() => addEventListener('pointerdown', (e) => (document.body.dataset.tapAt = String(e.timeStamp)), true))
const tapAgain = (page: Page, x: number, y: number, ms: number) =>
  page.evaluate(
    ([x, y, ms]) => {
      const target = document.elementFromPoint(x, y)!,
        o = { pointerId: 9, isPrimary: true, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true, detail: 1 },
        down = new PointerEvent('pointerdown', o)
      Object.defineProperty(down, 'timeStamp', { value: Number(document.body.dataset.tapAt) + ms })
      for (const e of [down, new PointerEvent('pointerup', o), new MouseEvent('click', o)]) target.dispatchEvent(e)
    },
    [x, y, ms] as const,
  )
const handOnHip = async (page: Page) => {
  await button(page, 'Tay').click()
  await button(page, 'Chống hông').click()
}
/** Giữ phông chữ lại, mở cảnh, chờ hình vẽ xong bằng phông tạm và đứng yên. release: thả phông. redrawn: chờ hình đổi khác lúc đó */
const heldFonts = async (page: Page) => {
  let release = () => {}
  const late = new Promise<void>((r) => (release = r))
  await page.route(/be-vietnam-pro.*\.woff2/, async (r) => (await late, r.continue()))
  // Phông đang bị giữ lại nên WebKit trên Linux chưa tính là trang đã tải xong: chỉ chờ dựng xong khung trang
  await page.goto('/#/canh/mau?cho=1&hinh=canh', { waitUntil: 'domcontentloaded' })
  await ready(page)
  const picture = () => stage(page).evaluate((c: HTMLCanvasElement) => c.toDataURL())
  let before = ''
  await expect.poll(async () => before === (before = await picture()), { intervals: [700] }).toBe(true)
  return { release, redrawn: () => expect.poll(async () => (await picture()) !== before).toBe(true) }
}
const UNSAVED = /Chưa lưu được thay đổi/

test('chụm hai ngón rồi nhấc từng ngón: giữ đúng cỡ vừa chụm', async ({ page }) => {
  await open(page)
  const before = await stored(page),
    [x, y] = (await places(page)).person
  await fingers(page, [
    ['pointerdown', 1, x - 30, y],
    ['pointerdown', 2, x + 30, y],
    ['pointermove', 1, x - 36, y],
    ['pointermove', 2, x + 36, y],
    ['pointerup', 2, x + 36, y],
    ['pointermove', 1, x - 34, y + 2],
    ['pointermove', 1, x - 20, y + 9],
    ['pointerup', 1, x - 20, y + 9],
  ])
  await expect.poll(async () => (await stored(page)).scale / before.scale).toBeCloseTo(1.2, 2)
  expect(await stored(page)).toMatchObject({ x: before.x, y: before.y })
})

test('người ở sát mép dưới mà chụm to ra: người lùi lên cho chân còn trong hình, to hết chỗ thì thôi', async ({ page }) => {
  await page.setViewportSize(CROPPED)
  await open(page)
  const at = (await stage(page).boundingBox())!
  await drag(page, (await places(page)).person, [at.x + at.width / 2, at.y + at.height + 160])
  await expect.poll(async () => (await reach(page)).low).toBeGreaterThan(0.95)
  const before = await stored(page),
    grow = async (by: number) => {
      await ready(page)
      const [x, y] = (await places(page)).person
      await fingers(page, [
        ['pointerdown', 1, x - 30, y],
        ['pointerdown', 2, x + 30, y],
        ['pointermove', 1, x - 30 * by, y],
        ['pointermove', 2, x + 30 * by, y],
        ['pointerup', 2, x + 30 * by, y],
        ['pointerup', 1, x - 30 * by, y],
      ])
    }
  await grow(1.3)
  await expect.poll(async () => (await stored(page)).scale / before.scale).toBeCloseTo(1.3, 2)
  expect((await reach(page)).low).toBeLessThan(1.005)
  await grow(4)
  await expect.poll(async () => (await stored(page)).scale / before.scale).toBeGreaterThan(1.4)
  const { low, high } = await reach(page)
  expect(low).toBeLessThan(1.005)
  expect(high).toBeGreaterThan(-0.005)
})

test('chạm hai ngón mà không nhúc nhích thì không mở gì', async ({ page }) => {
  await open(page)
  const [x, y] = (await places(page)).person
  await fingers(page, [
    ['pointerdown', 1, x - 20, y],
    ['pointerdown', 2, x + 20, y],
    ['pointerup', 2, x + 20, y],
    ['pointerup', 1, x - 20, y],
  ])
  await page.waitForTimeout(500)
  await expect(dialog(page)).toHaveCount(0)
})

test('chạm đúp nút Chỉnh dáng: chỉ mở một lần, Xong là đóng, chỉnh lần sau vẫn được lưu', async ({ page }) => {
  await open(page)
  await button(page, 'Chỉnh dáng').evaluate(async (b: HTMLElement) => (b.click(), await new Promise((r) => setTimeout(r, 100)), b.click()))
  await still(page)
  await button(page, 'Xong').evaluate((b: HTMLElement) => (b.click(), b.click()))
  await expect(dialog(page)).toHaveCount(0)
  await expect(page).toHaveURL(/#\/canh\/mau\?cho=1&hinh=canh$/)
  await button(page, 'Chỉnh dáng').click()
  await still(page)
  await handOnHip(page)
  await page.goBack()
  await expect(dialog(page)).toHaveCount(0)
  await expect(page.locator('h2')).toContainText(', đã chỉnh')
  await expect.poll(async () => (await stored(page)).edited).toBe(true)
})

test('chạm đúp nút Hủy: lần chạm thứ hai không rơi trúng nút lùi nằm ngay phía sau', async ({ page }) => {
  await open(page)
  await button(page, 'Chỉnh dáng').click()
  await still(page)
  const b = (await button(page, 'Hủy').boundingBox())!,
    [x, y] = [b.x + 20, b.y + b.height / 2]
  await markTaps(page)
  await page.touchscreen.tap(x, y)
  await expect(dialog(page)).toHaveCount(0)
  await tapAgain(page, x, y, 200)
  await page.waitForTimeout(600)
  await expect(cards(page)).toHaveCount(5)
  // Chạm lại sau đó thì là chạm thật
  await page.touchscreen.tap(x, y)
  await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
})

test('chạm đúp nút mở màn chỉnh: lần chạm thứ hai không bấm trúng nút trong màn vừa mở', async ({ page }) => {
  await open(page)
  // Chạm vào chỗ mà màn chỉnh sẽ có nút Tay nằm đúng đó
  await button(page, 'Chỉnh dáng').click()
  await still(page)
  const part = (await button(page, 'Tay').boundingBox())!
  await button(page, 'Hủy').click()
  await expect(dialog(page)).toHaveCount(0)
  await page.evaluate((y) => {
    const b = [...document.querySelectorAll<HTMLElement>('#root button')].find((b) => b.textContent === 'Chỉnh dáng')!
    b.style.cssText = `position:fixed;left:0;top:${y}px;width:100%;height:44px;z-index:9`
  }, part.y)
  await page.waitForTimeout(500)
  const [x, y] = [part.x + part.width / 2, part.y + part.height / 2]
  await markTaps(page)
  await page.touchscreen.tap(x, y)
  await expect(dialog(page)).toHaveCount(1)
  await tapAgain(page, x, y, 200)
  await still(page)
  await expect(button(page, 'Tay')).toHaveAttribute('aria-pressed', 'false')
  await page.touchscreen.tap(x, y)
  await expect(page.getByRole('button', { name: /^Tay/ })).toHaveAttribute('aria-pressed', 'true')
})

test('đang chỉnh mà iOS tải lại app: phần đã chỉnh vẫn còn', async ({ page }) => {
  await open(page)
  await button(page, 'Chỉnh dáng').click()
  await still(page)
  await handOnHip(page)
  await hide(page, true)
  await expect.poll(async () => (await stored(page)).edited).toBe(true)
  await page.reload()
  await still(page)
  await button(page, 'Hủy').click()
  await expect(page.locator('h2')).toContainText(', đã chỉnh')
})

test('ra khỏi app rồi quay lại chỉnh tiếp: Hủy vẫn trả về như trước khi mở', async ({ page }) => {
  await open(page)
  for (const [name, change, field] of [['Chỉnh dáng', () => handOnHip(page), 'edited'], ['Chỉnh cách chụp', () => button(page, 'Cận mặt').click(), 'framed']] as const) {
    await button(page, name).click()
    await still(page)
    await change()
    await hide(page, true)
    await expect.poll(async () => (await stored(page))[field]).toBe(true)
    await hide(page, false)
    // Hoàn tác hết rồi thì không còn gì để hỏi lại, nhưng bản đã lưu lúc ra khỏi app vẫn phải bỏ
    if (field === 'framed') await button(page, 'Hoàn tác').click()
    await button(page, 'Hủy').click()
    if (field === 'edited') await page.getByRole('button', { name: 'Chạm lần nữa để bỏ phần vừa chỉnh' }).click()
    await expect(dialog(page)).toHaveCount(0)
    await expect.poll(async () => (await stored(page))[field]).toBe(false)
  }
  await expect(page.locator('h2')).not.toContainText('đã chỉnh')
})

test('lưu hỏng thì báo, lưu được lần sau thì ghi bù cả chỗ trước', async ({ page }) => {
  await open(page)
  const [first, second] = [await stored(page, 0), await stored(page, 1)]
  await breakStorage(page, 2)
  await stage(page).press('ArrowRight')
  await expect(page.getByText(UNSAVED)).toBeVisible()
  await cards(page).nth(1).click()
  await expect(stage(page)).toHaveAttribute('aria-label', /^Chỗ 2\./)
  await stage(page).press('ArrowRight')
  await page.waitForTimeout(300)
  await expect(page.getByText(UNSAVED)).toBeVisible()
  await stage(page).press('ArrowRight')
  await expect(page.getByText(UNSAVED)).toHaveCount(0)
  expect((await stored(page, 0)).x).toBeCloseTo(first.x + 0.02, 5)
  expect((await stored(page, 1)).x).toBeCloseTo(second.x + 0.04, 5)
})

test('xóa cảnh mà máy không ghi được thì ở lại và báo', async ({ page }) => {
  await open(page)
  await breakStorage(page)
  await button(page, 'Xóa cảnh').click()
  await button(page, 'Xóa cảnh').click()
  await expect(page.getByText(UNSAVED)).toBeVisible()
  await expect(cards(page)).toHaveCount(5)
})

test('xóa cảnh lúc còn thay đổi chưa vào máy: quay lại app thì không cố ghi vào cảnh đã xóa', async ({ page }) => {
  await open(page)
  await breakStorage(page, 1)
  await stage(page).press('ArrowRight')
  await expect(page.getByText(UNSAVED)).toBeVisible()
  await button(page, 'Xóa cảnh').click()
  await button(page, 'Xóa cảnh').click()
  await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
  await hide(page, true)
  await hide(page, false)
  // Một lượt ghi khác vào sau: lượt ghi bù, nếu có, thì đã chạy xong
  await page.goto('/#/dang')
  await page.locator('.heart').first().click()
  await expect.poll(() => page.evaluate(async (db) => (await (await import(/* @vite-ignore */ db)).poseStates()).length, '/src/data/db.ts')).toBe(1)
  expect(await page.evaluate(() => localStorage['so-dang.loi'])).not.toContain('Không tìm thấy cảnh này')
})

test('mở app thì dọn những cảnh đã xóa từ trước: cảnh đó hết ảnh, cảnh còn dùng giống từng byte', async ({ page }) => {
  await open(page)
  const [gone, kept] = await page.evaluate(async (path) => {
    const { createScene, db, getScene, setShots } = await import(/* @vite-ignore */ path),
      { photos, shots } = await getScene('mau'),
      ids: string[] = []
    for (let i = 0; i < 4; i++) {
      const { id } = await createScene({ people: 1, photos, cover: photos[0].blob })
      await setShots(id, { shots })
      ids.push(id)
    }
    // Bản trước xóa cảnh chỉ là đánh dấu
    for (const id of ids.slice(0, 2)) {
      await db.scenes.update(id, { deletedAt: '2026-12-20T08:00:00.000Z', updatedAt: '2026-12-20T08:00:00.000Z' })
      await db.cards.update(id, { deleted: true })
    }
    return [ids.slice(0, 2), [...ids.slice(2), 'mau']]
  }, '/src/data/db.ts')
  /** Từng cảnh: mấy byte ảnh, và cả dòng của nó với ảnh đổi thành mã băm */
  const look = (ids: string[]) =>
    page.evaluate(
      async ([path, ids]) => {
        const { db } = await import(/* @vite-ignore */ path as string),
          // Cảnh mẫu chưa có dòng ở danh sách, lượt dọn thêm cho nó một dòng để lần sau khỏi đọc cả cảnh: không so dòng đó
          rows = [...(await db.scenes.bulkGet(ids)), ...(await db.cards.bulkGet((ids as string[]).filter((id) => id !== 'mau')))]
        let size = 0
        const hashed = async (v: unknown): Promise<unknown> => {
          if (v instanceof ArrayBuffer) return (size += v.byteLength), new Uint8Array(await crypto.subtle.digest('SHA-256', v)).join()
          if (typeof v !== 'object' || !v) return v
          return Promise.all(Object.entries(v).map(async ([k, x]) => [k, await hashed(x)]))
        }
        return { text: JSON.stringify(await hashed(rows)), size }
      },
      ['/src/data/db.ts', ids] as const,
    )
  const before = await look(kept)
  expect((await look(gone)).size).toBeGreaterThan(1e6)
  await page.reload()
  await expect.poll(async () => (await look(gone)).size).toBe(0)
  expect(await look(kept)).toEqual(before)
  await ready(page)
  await button(page, 'Về trang Cảnh').click()
  await expect(page.locator('.list li')).toHaveCount(2)
})

test('máy hết chỗ ngay lần mở đầu: không đổ cho mạng', async ({ page }) => {
  await page.goto('/')
  await breakStorage(page)
  await page.getByRole('link', { name: 'Xem thử với cảnh mẫu' }).click()
  await expect(page.locator('h1')).toHaveText('Không lưu được cảnh mẫu. Máy có thể đã hết chỗ trống, xóa bớt rồi mở lại.')
})

test('chụp xong rồi bấm lùi ngay: không bị kéo lại vào cảnh', async ({ page }) => {
  await open(page)
  await lesson(page, 'Cách chụp')
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(button(page, 'Không so, đánh dấu đã chụp')).toBeVisible()
  await page.evaluate(async () => {
    const all = [...document.querySelectorAll<HTMLElement>('#root button')]
    all.find((b) => b.textContent === 'Không so, đánh dấu đã chụp')!.click()
    let leave: HTMLElement | null
    while (!(leave = document.querySelector('.leave'))) await new Promise(requestAnimationFrame)
    leave.click()
  })
  await page.waitForTimeout(800)
  await expect(page).toHaveURL(/#\/$/)
  await open(page)
  await expect(cards(page).first()).toHaveClass('shot')
})

test('đổi hình bằng bàn phím thì vẫn đứng ở nút vừa bấm', async ({ page }) => {
  await open(page)
  for (const name of ['Tạo dáng', 'Cách chụp', 'Chọn chỗ']) {
    await button(page, name).focus()
    await page.keyboard.press('Enter')
    // Chờ hình đổi xong: sang nút kế trước lúc đó thì nút ấy bị gỡ cùng nhóm cũ, bàn phím quay về nút vừa bấm
    await expect(button(page, name)).toHaveAttribute('aria-pressed', 'true')
    if (name !== 'Chọn chỗ') await expect(steps(page).first()).toBeVisible()
    await expect(button(page, name)).toBeFocused()
  }
  // Bấm bằng chuột hay ngón tay thì không hiện viền bàn phím
  for (const name of ['Tạo dáng', 'Chọn chỗ']) {
    await button(page, name).click()
    await expect(button(page, name)).toHaveAttribute('aria-pressed', 'true')
    if (name !== 'Chọn chỗ') await expect(steps(page).first()).toBeVisible()
    expect(await page.locator('.pick button:focus-visible').count()).toBe(0)
  }
})

test('vạch tiến độ dễ chạm: vùng bấm cao ít nhất 44, không lấn sang nút phía trên', async ({ page }) => {
  await open(page)
  await lesson(page, 'Tạo dáng')
  const height = await page.evaluate(() => {
    const bar = document.querySelectorAll('.bars button')[2]!,
      r = bar.getBoundingClientRect(),
      x = r.left + r.width / 2
    let n = 0
    for (let y = r.top - 40; y < r.bottom + 40; y++) if (document.elementFromPoint(x, y)?.closest('button') === bar) n++
    const tabs = document.querySelector('.pick')!.getBoundingClientRect(),
      above = document.elementFromPoint(tabs.left + tabs.width / 2, tabs.bottom - 1)
    return { n, above: !!above?.closest('.pick') }
  })
  expect(height.n).toBeGreaterThanOrEqual(44)
  expect(height.above).toBe(true)
  await atStep(page, 'pose-0')
})

test.describe('mất mạng lúc mở màn', () => {
  test.use({ allowed: [/SceneScreen|canh-mau|dynamically imported module|Failed to load resource|Importing a module|error occurred in/i] })
  test('không tải được ảnh mẫu thì nói là do mạng', async ({ page }) => {
    await page.route(/canh-mau.*\.jpg/, (r) => r.abort())
    await page.goto('/#/canh/mau?cho=1&hinh=canh')
    await expect(page.locator('h1')).toHaveText('Không tải được cảnh mẫu. Kiểm tra mạng rồi mở lại.')
  })
  test('không trắng trang: nói chuyện gì và có nút tải lại', async ({ page }) => {
    await page.route(/SceneScreen/, (r) => r.abort())
    await page.goto('/')
    await page.getByRole('link', { name: 'Xem thử với cảnh mẫu' }).click()
    await expect(page.locator('h1')).toHaveText('Không mở được màn này. Kiểm tra mạng rồi tải lại.')
    // Lùi ra thì trang trước vẫn dùng được
    await page.goBack()
    await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
    await page.goForward()
    await expect(page.locator('h1')).toHaveText('Không mở được màn này. Kiểm tra mạng rồi tải lại.')
    await page.unroute(/SceneScreen/)
    await button(page, 'Tải lại').click()
    await expect(cards(page)).toHaveCount(5)
  })
})

test('mở thẳng cảnh mẫu lúc mạng chậm: khung còn trống quá một giây thì nói đang mở ảnh, ảnh về là hết', async ({ page }) => {
  let arrive = () => {}
  const late = new Promise<void>((ok) => (arrive = ok)),
    line = page.locator('.stage').getByText('Đang mở ảnh')
  await page.route(/canh-mau.*\.jpg/, async (r) => (await late, r.continue()))
  await page.goto('/#/canh/mau-sau', { waitUntil: 'commit' })
  await expect(line).toBeVisible()
  await expect(cards(page)).toHaveCount(0)
  arrive()
  await ready(page)
  await expect(line).toHaveCount(0)
})
test('đã vào cảnh mà tấm ảnh mở lâu: hai màn có ảnh đều nói đang mở ảnh, nhưng chỉ sau một giây, để mở nhanh thì không chớp chữ', async ({ page }) => {
  await open(page)
  await page.addInitScript(() => {
    const w = window as unknown as { letGo: () => void; empty?: number; told?: number },
      held = new Promise<void>((ok) => (w.letGo = ok)),
      make = window.createImageBitmap
    window.createImageBitmap = (async (...a: Parameters<typeof make>) => (await held, make(...a))) as typeof make
    new MutationObserver(() => {
      const stage = document.querySelector('.stage')
      if (stage) w.empty ??= performance.now()
      if (stage?.textContent?.includes('Đang mở ảnh')) w.told ??= performance.now()
    }).observe(document, { subtree: true, childList: true, characterData: true })
  })
  await page.reload()
  const line = page.locator('.stage').getByText('Đang mở ảnh')
  await expect(line).toBeVisible()
  expect(
    await page.evaluate(() => {
      const { empty, told } = window as unknown as { empty: number; told: number }
      return told - empty
    }),
  ).toBeGreaterThan(950)
  await button(page, 'Cách chụp').click()
  await expect(line).toBeVisible()
  // Tạo dáng không cần ảnh nên không phải đợi
  await button(page, 'Tạo dáng').click()
  await atStep(page, 'pose-0')
  await expect(line).toHaveCount(0)
  await button(page, 'Chọn chỗ').click()
  await expect(line).toBeVisible()
  await page.evaluate(() => (window as unknown as { letGo: () => void }).letGo())
  await ready(page)
  await expect(line).toHaveCount(0)
})

test.describe('màn hỏng vì lỗi trong mã, tải lại vẫn hỏng', () => {
  test.use({ allowed: [/vỡ khi vẽ|error occurred in/] })
  /** Thay hẳn một màn bằng màn cứ vẽ là hỏng */
  const breakScreen = (page: Page, name: string) =>
    page.route(new RegExp(`/${name}\\.tsx`), (r) => r.fulfill({ contentType: 'text/javascript', body: `export function ${name}() { throw new Error('vỡ khi vẽ') }` }))
  const BROKEN = 'Không mở được màn này. Kiểm tra mạng rồi tải lại.'
  test('mở lại app thì về trang Cảnh, không chui vào đúng màn vừa hỏng. Trang Cảnh cũng có đường tới đó để thử lại', async ({ page }) => {
    await breakScreen(page, 'SettingsScreen')
    await page.goto('/#/chon-nhanh')
    await expect(page.locator('h1')).toBeVisible()
    await page.goto('/#/cai-dat')
    await expect(page.locator('h1')).toHaveText(BROKEN)
    // App đã cài mở lại từ trang đầu
    await page.goto('about:blank')
    await page.goto('/')
    await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
    await expect(page).toHaveURL(/#?\/$/)
    // Đang ở màn hỏng thì cũng có nút đi ra
    await page.goto('/#/cai-dat')
    await expect(button(page, 'Mở Cài đặt')).toHaveCount(0)
    await button(page, 'Về trang Cảnh').click()
    await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
  })
  test('trang Cảnh tự hỏng: vẫn mở được Cài đặt để chép báo cáo', async ({ page }) => {
    await breakScreen(page, 'HomeScreen')
    await page.goto('/')
    await expect(page.locator('h1')).toHaveText(BROKEN)
    await expect(button(page, 'Về trang Cảnh')).toHaveCount(0)
    await expect(button(page, 'Tải lại')).toBeVisible()
    await button(page, 'Mở Cài đặt').click()
    await page.getByText('Kiểm tra máy', { exact: true }).click()
    await expect(button(page, 'Chép báo cáo')).toBeEnabled()
  })
})

test('kéo người sát mép không thành vuốt lùi trang, chỗ khác vẫn cuộn được', async ({ page }) => {
  await open(page)
  expect(await holdsSwipe(stage(page), 5)).toBe(true)
  expect(await holdsSwipe(stage(page), 200)).toBe(false)
})

test('phông chữ tới trễ thì vẽ lại số trên hình', async ({ page }) => {
  const { release, redrawn } = await heldFonts(page)
  release()
  await redrawn()
})

test('phông chữ tới trễ, bảng kiểu bị dựng lại giữa chừng: vẫn vẽ lại số trên hình', async ({ page }) => {
  const { release, redrawn } = await heldFonts(page)
  // Thêm một bảng kiểu lên đầu thì trình duyệt dựng lại cả danh sách phông, và WebKit báo document.fonts.ready ngay dù phông chưa về
  await page.evaluate(() => {
    const s = document.createElement('style')
    s.textContent = '.none { color: red }'
    document.head.prepend(s)
    return document.body.offsetWidth // hỏi cỡ là bắt dựng lại ngay, không đợi khung hình sau
  })
  release()
  await redrawn()
})

test.describe('chạm đúp nút sang màn khác', () => {
  test('cú thứ hai không bấm trúng nút nào của màn vừa hiện ra', async ({ page }) => {
    test.slow()
    const home = (name: string) => async () => {
      await page.goto('about:blank')
      await page.goto('/#/')
      // Mở lại app là về màn vừa xem, từ đó về trang Cảnh
      await page.evaluate(() => (location.hash = '#/'))
      const link = page.getByRole('link', { name, exact: true })
      await link.scrollIntoViewIfNeeded()
      await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
      return middle(link)
    }
    // Màn mới đã tải sẵn: hiện ra ngay dưới ngón tay, trước cả cú thứ hai
    await page.goto('/#/chon-nhanh')
    await expect(button(page, 'Thiên nhiên')).toBeVisible()
    await doubleTap(page, 150, home('Không có mạng? Chọn nhanh một dáng'))
    await expect(page).toHaveURL(/#\/chon-nhanh$/)
    await doubleTap(page, 150, home('Xem thử với cảnh mẫu'))
    await expect(page).toHaveURL(/cho=1&hinh=canh$/)
  })

  test('máy chậm, màn mới chưa kịp hiện: vẫn chỉ sang một bước, lùi một lần là về', async ({ page }) => {
    let arrive = () => {},
      before = 0
    const held = new Promise<void>((done) => (arrive = done))
    await page.route(/NewSceneScreen/, async (route) => {
      await held
      await route.continue().catch(() => {}) // lượt chạm trước đã bỏ trang này
    })
    await doubleTap(page, 100, async () => {
      await page.goto('about:blank')
      await page.goto('/#/')
      const go = button(page, 'Chụp cảnh mới')
      await expect(go).toBeVisible()
      before = await page.evaluate(() => history.length)
      return middle(go)
    })
    arrive()
    await expect(page.locator('.cell.empty')).toHaveCount(5)
    expect(await page.evaluate(() => history.length)).toBe(before + 1)
  })
})
