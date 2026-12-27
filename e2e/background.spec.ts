// Long sang app Camera rồi quay lại: iPhone cắt kết nối tới kho dữ liệu lúc app nằm nền. Không lần bấm nào được mất.
import { expect, type Page } from '@playwright/test'
import { done, google, KEY, PHOTOS } from './fake-google'
import { atStep, button, cards, drag, hide, markShot, open, places, ready, steps, stored, test } from './scene-page'

const RED = /Chưa lưu được|Không lưu được|Không mở được/
type Store = { opened: Set<IDBDatabase>; dead: Set<IDBDatabase>; allDead: boolean; puts: number; cuts: number }

/**
 * Kết nối nào đã chết thì gọi gì cũng ném đúng câu của iPhone. Chết "mãi" là kết nối mở sau cũng chết, kể cả sau khi tải lại trang.
 * WebKit để nội dung của Blob cùng tiến trình với kho, nên Blob có từ trước lúc đứt cũng không đọc được nữa
 */
test.beforeEach(({ page }) =>
  page.addInitScript((why) => {
    const { transaction } = IDBDatabase.prototype,
      { put } = IDBObjectStore.prototype,
      // puts: ghi thêm chừng này dòng nữa thì đứt ngay giữa phiên ghi. cuts: đã đứt mấy lần
      store: Store = { opened: new Set(), dead: new Set(), allDead: sessionStorage.getItem('kho-chet') === 'mãi', puts: Infinity, cuts: 0 }
    Object.assign(window, { store })
    IDBDatabase.prototype.transaction = function (...asked) {
      store.opened.add(this)
      if (store.allDead || store.dead.has(this)) throw new DOMException(why, 'UnknownError')
      return transaction.apply(this, asked)
    }
    IDBObjectStore.prototype.put = function (...row) {
      if (store.puts-- > 0) return put.apply(this, row)
      store.puts = Infinity
      store.dead.add(this.transaction.db)
      store.cuts++
      throw new DOMException('An internal error was encountered in the Indexed Database server', 'UnknownError')
    }
    const Real = Blob,
      born = new WeakMap<Blob, number>(),
      note = <T extends Blob | null>(b: T): T => (b && born.set(b, store.cuts), b),
      gone = (b: unknown) => b instanceof Real && born.has(b) && born.get(b) !== store.cuts,
      { arrayBuffer } = Real.prototype,
      { toBlob } = HTMLCanvasElement.prototype,
      bitmap = createImageBitmap,
      address = URL.createObjectURL
    window.Blob = class extends Real {
      constructor(...parts: ConstructorParameters<typeof Blob>) {
        super(...parts)
        note(this)
      }
    }
    HTMLCanvasElement.prototype.toBlob = function (done, ...how) {
      toBlob.call(this, (b) => done(note(b)), ...how)
    }
    Real.prototype.arrayBuffer = async function () {
      if (gone(this)) throw new DOMException('The object can not be found here.', 'NotFoundError')
      return arrayBuffer.call(this)
    }
    window.createImageBitmap = async (image: any, ...how: any[]) => {
      if (gone(image)) throw new DOMException('', 'InvalidStateError')
      return bitmap(image, ...(how as []))
    }
    URL.createObjectURL = (b) => address(gone(b) ? new Real([]) : b)
  }, 'Connection to Indexed Database server lost. Refresh the page to try again'),
)
/** App đã mở kho mấy lần */
const openings = (page: Page) => page.evaluate(() => (window as unknown as { store: Store }).store.opened.size),
  // Có màn hiện ra trước khi đọc kho: chưa mở kho thì chưa có gì để cắt
  opened = (page: Page) => expect.poll(() => openings(page)).toBeGreaterThan(0),
  cut = async (page: Page, until?: 'tới lúc tải lại trang' | 'mãi') => {
    await opened(page)
    await page.evaluate((until) => {
      const { store } = window as unknown as { store: Store }
      for (const c of store.opened) store.dead.add(c)
      store.cuts++
      store.allDead = !!until
      if (until === 'mãi') sessionStorage.setItem('kho-chet', until)
    }, until)
  },
  /** Ghi được một dòng của phiên ghi tới thì đứt */
  cutMidWrite = async (page: Page) => {
    await opened(page)
    await page.evaluate(() => void ((window as unknown as { store: Store }).store.puts = 1))
  },
  repair = (page: Page) => page.evaluate(() => void ((window as unknown as { store: Store }).store.allDead = false)),
  /** Đọc thẳng trong kho bằng kết nối riêng: đọc qua app thì chính lần đọc đó làm kho mở lại */
  rows = (page: Page, table: 'scenes' | 'poseStates' | 'images') =>
    page.evaluate(
      (table) =>
        new Promise<any[]>((ok, no) => {
          const opening = indexedDB.open('so-dang')
          opening.onerror = no
          opening.onsuccess = () => {
            const all = opening.result.transaction(table).objectStore(table).getAll()
            all.onerror = no
            all.onsuccess = () => (opening.result.close(), ok(all.result.map(({ photos, blob, thumb, ...row }) => ({ ...row, photoCount: photos?.length, sizes: [blob, thumb].map((b) => b?.bytes?.byteLength) }))))
          }
        }),
      table,
    ),
  firstX = async (page: Page) => (await rows(page, 'scenes'))[0].shots[0].x as number,
  /** Trang được nạp lại mấy lần kể từ đây */
  counting = (page: Page) => {
    const times = { loads: 0 }
    page.on('load', () => times.loads++)
    return times
  }

for (const when of ['trước khi đặt tay', 'giữa lúc đang kéo'] as const)
  test(`đứt ${when}: người ở đúng chỗ mới, tải lại vẫn đó, không có câu đỏ`, async ({ page }) => {
    await open(page)
    const { x: before } = await stored(page),
      [x, y] = (await places(page)).person
    if (when === 'trước khi đặt tay') await cut(page)
    await drag(page, [x, y], [x + 40, y], false)
    if (when === 'giữa lúc đang kéo') await cut(page)
    await page.mouse.move(x + 70, y)
    await page.mouse.up()
    await expect.poll(() => firstX(page)).toBeGreaterThan(before + 0.05)
    await expect(page.getByText(RED)).toHaveCount(0)
    const after = await stored(page)
    await page.reload()
    await ready(page)
    expect(await stored(page)).toEqual(after)
  })

for (const [when, stop, files] of [
  ['trước khi bấm Gợi ý cho tôi', cut, PHOTOS],
  ['giữa lúc đang ghi cảnh năm tấm', cutMidWrite, [...PHOTOS, ...PHOTOS.slice(0, 2)]],
] as const)
  test(`đứt ${when}: có đúng một cảnh, đủ ảnh, đủ chỗ`, async ({ page }) => {
    // Đi từ trang Cảnh: danh sách ở đó đã mở kho
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
    await button(page, 'Chụp cảnh mới').click()
    await page.getByLabel('Ảnh của chỗ đó').setInputFiles(files)
    await expect(button(page, 'Gợi ý cho tôi')).toBeEnabled()
    await stop(page)
    const before = await openings(page)
    await button(page, 'Gợi ý cho tôi').click()
    await expect(cards(page)).toHaveCount(3)
    await expect(page.getByText(RED)).toHaveCount(0)
    expect(await openings(page)).toBe(before + 1)
    expect(await rows(page, 'scenes')).toMatchObject([{ photoCount: files.length, shots: [{ photo: 0 }, { photo: 1 }, { photo: 2 }] }])
    await page.reload()
    await expect(cards(page)).toHaveCount(3)
  })

test('đứt lúc đang soạn cảnh ở màn khác: quay lại Cảnh mới thì ô nào cũng còn hình, tạo được cảnh', async ({ page }) => {
  await page.goto('/#/canh/moi')
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles(PHOTOS)
  await expect(page.locator('.cell .num')).toHaveText(['1', '2', '3'])
  await button(page, 'Cảnh').click()
  await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
  await hide(page, true)
  await cut(page)
  await hide(page, false)
  await button(page, 'Chụp cảnh mới').click()
  /** Bề ngang hình đang hiện ở từng ô, 0 là không mở được */
  const widths = () =>
    page.locator('.shots .cell:not(.empty)').evaluateAll((all) =>
      Promise.all(
        all.map((cell) => {
          const image = Object.assign(new Image(), { src: /url\("(.*)"\)/.exec(getComputedStyle(cell).backgroundImage)?.[1] ?? '' })
          return image.decode().then(
            () => image.naturalWidth,
            () => 0,
          )
        }),
      ),
    )
  await expect.poll(widths).toEqual([300, 300, 400])
  await button(page, 'Gợi ý cho tôi').click()
  await expect(cards(page)).toHaveCount(3)
  expect((await rows(page, 'scenes')).map((s) => s.photoCount)).toEqual([3])
  await expect(page.getByText(RED)).toHaveCount(0)
})

test('đứt rồi mới chạm thẻ của tấm phải mở lại: vẫn thấy tấm đó', async ({ page }) => {
  await page.goto('/#/canh/moi')
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles([...PHOTOS, ...PHOTOS.slice(0, 2)])
  await button(page, 'Gợi ý cho tôi').click()
  await expect(cards(page)).toHaveCount(3)
  // Mỗi tấm một chỗ. App chỉ giữ ba tấm đã mở, nên vẽ xong năm thẻ là tấm 2 đã bị đóng
  await page.evaluate(async () => {
    const path = '/src/data/db.ts',
      { setShots } = await import(/* @vite-ignore */ path)
    await setShots(location.hash.split(/[/?]/)[2], ({ shots }: any) => ({ shots: [...shots, ...[3, 4].map((photo) => ({ ...shots[0], id: `tam-${photo}`, photo }))] }))
  })
  await page.reload()
  await expect(page.locator('.results canvas[data-ready="1"]')).toHaveCount(5, { timeout: 30_000 })
  await cut(page)
  await cards(page).nth(1).click()
  // Thẻ đã đổi thì khung ảnh của tấm trước mới chắc chắn đã gỡ
  await expect(cards(page).nth(1)).toHaveAttribute('aria-pressed', 'true')
  await ready(page, 1)
})

/** Chụp xong chỗ 1, chọn ảnh, tới lúc so được */
const comparing = async (page: Page) => {
  await button(page, 'Cách chụp').click()
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button(page, 'Tôi chụp xong rồi').click()])
  await chooser.setFiles(PHOTOS[0]!)
  await expect(page.locator('.compare img')).toBeVisible()
}
for (const [when, stop] of [
  ['lúc đang so', cut],
  ['giữa lúc đang cất', cutMidWrite],
] as const)
  test(`đứt ${when} ảnh vừa chụp: Đạt rồi vẫn cất trọn ảnh, đúng một tấm`, async ({ page }) => {
    await open(page)
    await comparing(page)
    await stop(page)
    await button(page, 'Đạt rồi').click()
    await expect(cards(page).first()).toHaveClass('shot')
    await expect(page.getByText(RED)).toHaveCount(0)
    const kept = await rows(page, 'images')
    expect(kept).toMatchObject([{ kind: 'da_chup', sizes: [expect.any(Number), expect.any(Number)] }])
    for (const size of kept[0].sizes) expect(size).toBeGreaterThan(1000)
    expect((await rows(page, 'scenes'))[0].shots[0].resultImageId).toBe(kept[0].id)
  })

test('đứt đúng lúc đang mở một tấm: tấm đó vẫn hiện ra', async ({ page }) => {
  await page.goto('/#/canh/moi')
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles([...PHOTOS, ...PHOTOS.slice(0, 2)])
  await button(page, 'Gợi ý cho tôi').click()
  // Vẽ xong năm thẻ thì tấm 2 đã bị đóng, chạm vào là phải mở lại
  await expect(page.locator('.results canvas[data-ready="1"]')).toHaveCount(5, { timeout: 30_000 })
  // Trình duyệt vừa nhận tấm ảnh thì kho chết, kéo theo nội dung của chính tấm đang mở
  await page.evaluate(() => {
    const { store } = window as unknown as { store: Store },
      decode = createImageBitmap
    window.createImageBitmap = async (...asked: any[]) => {
      window.createImageBitmap = decode
      for (const c of store.opened) store.dead.add(c)
      store.cuts++
      return decode(...(asked as [Blob]))
    }
  })
  await cards(page).nth(1).click()
  await expect(cards(page).nth(1)).toHaveAttribute('aria-pressed', 'true')
  await ready(page, 1)
  await expect(page.getByText(RED)).toHaveCount(0)
})

test('đứt hai lần liền, lần nào cũng đang làm dở: cả hai việc vào máy', async ({ page }) => {
  await open(page)
  const { mirrored } = await stored(page)
  await cutMidWrite(page)
  await button(page, 'Lật người').click()
  await expect.poll(async () => (await rows(page, 'scenes'))[0].shots[0].mirrored).toBe(!mirrored)
  const before = await firstX(page),
    [x, y] = (await places(page)).person
  await cut(page)
  await drag(page, [x, y], [x + 70, y])
  await expect.poll(() => firstX(page)).toBeGreaterThan(before + 0.05)
  expect((await rows(page, 'scenes'))[0].shots[0].mirrored).toBe(!mirrored)
  await expect(page.getByText(RED)).toHaveCount(0)
})

/** Vừa tạo cảnh, AI giả đang xem. Gọi give thì nó mới trả lời */
const waiting = async (page: Page) => {
  await page.addInitScript((s) => void (localStorage['so-dang.cai-dat'] = JSON.stringify(s)), { aiKey: KEY, aiConsentAt: '2026-12-24T00:00:00.000Z' })
  let give = () => {}
  const wait = new Promise<void>((ok) => (give = ok)),
    calls = await google(page, async (r) => (await wait, done(r)))
  await page.goto('/#/canh/moi')
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles(PHOTOS)
  await button(page, 'Gợi ý cho tôi').click()
  await expect.poll(() => calls.length).toBe(1)
  return { calls, give }
}
test('đứt lúc đang chờ AI: câu trả lời vẫn vào cảnh, không hỏi thêm lượt nào', async ({ page }) => {
  const { calls, give } = await waiting(page)
  await cut(page)
  give()
  await expect(cards(page)).toHaveCount(5)
  await expect(page.getByText(RED)).toHaveCount(0)
  const [scene] = await rows(page, 'scenes')
  expect(scene).toMatchObject({ source: 'ai', title: 'Phố tường vàng' })
  expect(scene).not.toHaveProperty('offer.shots')
  expect(calls).toHaveLength(1)
})

test('đứt trước khi bấm Tôi chụp xong rồi: dấu tích vào máy, dáng cũng được nhớ', async ({ page }) => {
  await open(page)
  await button(page, 'Cách chụp').click()
  await atStep(page, 'shoot-0')
  await cut(page)
  await markShot(page)
  await expect(cards(page).first()).toHaveClass(/shot/)
  await expect.poll(async () => (await rows(page, 'poseStates')).length).toBe(1)
  await expect(page.getByText(RED)).toHaveCount(0)
  await page.reload()
  await expect(cards(page).first()).toHaveClass(/shot/)
})

test('đứt rồi mới bấm Tôi chụp xong rồi ở một dáng mở từ Chọn nhanh: dấu tích vẫn vào máy', async ({ page }) => {
  await page.goto('/#/chon-nhanh?noi=bien&dua=khong&nguoi=1')
  await page.locator('.picked a').first().click()
  await button(page, 'Cách chụp').click()
  await atStep(page, 'shoot-0')
  // Kho thật mở lại phải mất một lúc, màn Chọn nhanh hiện ra và hỏi kho ngay trong lúc đó
  await page.evaluate(() => {
    const { open } = IDBFactory.prototype
    IDBFactory.prototype.open = function (...asked) {
      const request = open.apply(this, asked)
      Object.defineProperty(request, 'onsuccess', { set: (done) => request.addEventListener('success', (e) => setTimeout(() => done.call(request, e), 500)) })
      return request
    }
  })
  // Đọc phải bản chưa có lần ghi này thì dấu tích hiện ra rồi mất
  await page.evaluate(() =>
    new MutationObserver((all) => {
      const gone = all.flatMap((m) => [...m.removedNodes]).filter((n) => n instanceof Element && n.matches('[aria-label="Đã chụp"]'))
      if (gone.length) document.body.dataset.tickLost = '1'
    }).observe(document.body, { childList: true, subtree: true }),
  )
  await cut(page)
  await button(page, 'Tôi chụp xong rồi').click()
  const tick = page.getByRole('img', { name: 'Đã chụp' })
  await expect(tick).toHaveCount(1)
  await expect.poll(async () => (await rows(page, 'poseStates')).length).toBe(1)
  await expect(tick).toHaveCount(1)
  await expect(page.locator('body')).not.toHaveAttribute('data-tick-lost')
  await expect(page.getByText(RED)).toHaveCount(0)
  await page.reload()
  await expect(tick).toHaveCount(1)
})

test('đứt lúc đang ở thư viện: thả tim vẫn giữ', async ({ page }) => {
  await page.goto('/#/dang')
  const heart = page.locator('.poses .heart').first()
  await expect(heart).toHaveAttribute('aria-pressed', 'false')
  await cut(page)
  await heart.click()
  await expect.poll(async () => (await rows(page, 'poseStates')).map((s) => s.favorite)).toEqual([true])
  await expect(heart).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText(RED)).toHaveCount(0)
  await page.reload()
  await expect(heart).toHaveAttribute('aria-pressed', 'true')
})

test('xin máy giữ dữ liệu: ngay sau khi có cảnh thật đầu tiên, và mỗi lần mở app khi đã có cảnh. Chỉ có cảnh mẫu thì chưa xin', async ({ page }) => {
  await page.addInitScript(() => {
    const persist = async () => ((sessionStorage['đã xin'] = Number(sessionStorage['đã xin'] ?? 0) + 1), false)
    Object.defineProperty(navigator, 'storage', { value: { persisted: async () => false, persist }, configurable: true })
  })
  const asked = () => page.evaluate(() => Number(sessionStorage['đã xin'] ?? 0))
  await page.goto('/')
  await page.getByRole('link', { name: 'Xem thử với cảnh mẫu' }).click()
  await ready(page)
  await page.reload()
  await ready(page)
  expect(await asked()).toBe(0)
  await page.goto('/#/canh/moi')
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles(PHOTOS)
  await button(page, 'Gợi ý cho tôi').click()
  await expect(cards(page)).toHaveCount(3)
  expect(await asked()).toBe(1)
  await page.reload()
  await expect.poll(asked).toBeGreaterThan(1)
})

test('hình nhỏ ở thư viện mất theo kho: ô đó tự có hình lại', async ({ page }) => {
  await page.goto('/#/dang')
  const picture = page.locator('.poses li').first().locator('img')
  await expect(picture).toHaveCount(1, { timeout: 30_000 })
  const gone = (await picture.getAttribute('src'))!
  // iPhone dọn bộ nhớ thì trình duyệt mở lại đường dẫn này, mà nó đã chết theo kho
  await picture.evaluate((i: HTMLImageElement) => {
    URL.revokeObjectURL(i.src)
    i.dispatchEvent(new Event('error'))
  })
  await expect(picture).not.toHaveAttribute('src', gone)
  expect(await picture.evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBe(580)
})

test('hình nhỏ vẽ ra mà máy không mở được: vẽ lại đúng một lần rồi thôi, không vẽ mãi', async ({ page }) => {
  await page.addInitScript(() => {
    const { toBlob } = HTMLCanvasElement.prototype,
      drawn = { times: 0 }
    Object.assign(window, { drawn })
    HTMLCanvasElement.prototype.toBlob = function (done, ...how) {
      drawn.times++
      toBlob.call(this, () => done(new Blob(['không phải ảnh'])), ...how)
    }
  })
  const times = () => page.evaluate(() => (window as unknown as { drawn: { times: number } }).drawn.times)
  await page.goto('/#/chon-nhanh?noi=bien&dua=khong&nguoi=1')
  await expect.poll(times).toBe(6)
  // Còn vẽ nữa thì trong chừng này đã thấy
  await page.waitForTimeout(1000)
  expect(await times()).toBe(6)
})

test('cú kéo hỏng rồi rời cảnh, mở lại thấy chỗ cũ: về sau cú kéo đó không lén ghi đè', async ({ page }) => {
  await open(page)
  const { x: before } = await stored(page),
    [x, y] = (await places(page)).person
  await page.evaluate(() => {
    const { put } = IDBObjectStore.prototype
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('đầy', 'QuotaExceededError')
    }
    Object.assign(window, { freeUp: () => (IDBObjectStore.prototype.put = put) })
  })
  await drag(page, [x, y], [x + 70, y])
  await expect(page.getByText(RED)).toBeVisible()
  await button(page, 'Về trang Cảnh').click()
  await page.getByRole('link', { name: 'Xem thử với cảnh mẫu' }).click()
  await ready(page)
  await expect(page.getByText(RED)).toHaveCount(0)
  await page.evaluate(() => (window as unknown as { freeUp: () => void }).freeUp())
  // App hiện lại, kho còn sống: thứ nào còn giữ thì được ghi bù ngay lúc này
  await hide(page, true)
  await hide(page, false)
  await page.waitForTimeout(500)
  expect(await firstX(page)).toBe(before)
})

test('nằm nền 10 phút rồi hiện lại: tự mở lại kho, chưa cần ai đụng tới. Kho còn sống thì để yên', async ({ page }) => {
  await page.clock.install()
  await open(page)
  const times = counting(page),
    before = await openings(page)
  await hide(page, true)
  await cut(page)
  await page.clock.fastForward('10:00')
  await hide(page, false)
  await expect.poll(() => openings(page)).toBe(before + 1)
  // Đọc xong một lượt nữa rồi mới kết luận là không mở thêm
  await hide(page, false)
  await stored(page)
  expect([await openings(page), times.loads]).toEqual([before + 1, 0])
})

test.describe('mở lại kho cũng không được', () => {
  test('trang tự tải lại đúng một lần, về đúng chỗ, đúng bước đang xem, làm tiếp được', async ({ page }) => {
    await open(page, 3)
    await button(page, 'Cách chụp').click()
    await steps(page).nth(2).click()
    await atStep(page, 'shoot-2')
    const times = counting(page)
    await hide(page, true)
    await cut(page, 'tới lúc tải lại trang')
    await hide(page, false)
    await expect.poll(() => times.loads).toBe(1)
    await expect(page).toHaveURL(/#\/canh\/mau\?cho=3&hinh=chup$/)
    await atStep(page, 'shoot-2')
    await markShot(page)
    await expect.poll(async () => !!(await rows(page, 'scenes'))[0].shots[2].doneAt).toBe(true)
    expect(times.loads).toBe(1)
  })

  test('đang so ảnh thì không tự tải lại trang, tải lại là mất ảnh: nói ra và ảnh còn đó', async ({ page }) => {
    await open(page)
    await comparing(page)
    const times = counting(page)
    await hide(page, true)
    await cut(page, 'tới lúc tải lại trang')
    await hide(page, false)
    await button(page, 'Đạt rồi').click()
    await expect(page.getByText('Chưa cất được ảnh. Máy có thể đã hết chỗ trống.')).toBeVisible()
    await expect(page.locator('.compare img')).toBeVisible()
    expect(times.loads).toBe(0)
    await repair(page)
    await button(page, 'Đạt rồi').click()
    await expect(cards(page).first()).toHaveClass('shot')
    expect(await rows(page, 'images')).toHaveLength(1)
    expect(times.loads).toBe(0)
  })

  test('ảnh vừa chụp tới muộn, lúc đã ra khỏi cảnh: không giữ lại gì, app vẫn tự tải lại được', async ({ page }) => {
    await open(page)
    await button(page, 'Cách chụp').click()
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button(page, 'Tôi chụp xong rồi').click()])
    await button(page, 'Chỗ 1').click()
    await page.waitForTimeout(400)
    await button(page, 'Về trang Cảnh').click()
    await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
    await chooser.setFiles(PHOTOS[0]!)
    await page.waitForTimeout(500)
    const times = counting(page)
    await hide(page, true)
    await cut(page, 'tới lúc tải lại trang')
    await hide(page, false)
    await expect.poll(() => times.loads).toBe(1)
  })

  test('tải lại rồi mà kho vẫn hỏng: nói ra, không tải đi tải lại', async ({ page }) => {
    await open(page)
    const times = counting(page)
    await hide(page, true)
    await cut(page, 'mãi')
    await hide(page, false)
    await expect(page.getByText(RED)).toBeVisible()
    for (let i = 0; i < 3; i++) {
      const before = await openings(page)
      await hide(page, true)
      await hide(page, false)
      await expect.poll(() => openings(page)).toBeGreaterThan(before)
    }
    expect(times.loads).toBe(1)
  })

  test('AI đang xem thì không tải lại trang: câu trả lời đợi kho sống lại rồi vào cảnh, không hỏi thêm lượt nào', async ({ page }) => {
    const { calls, give } = await waiting(page),
      times = counting(page),
      retried = async () => {
        const tried = await openings(page)
        await expect.poll(() => openings(page), { timeout: 15_000 }).toBeGreaterThan(tried + 2)
      }
    await hide(page, true)
    await cut(page, 'tới lúc tải lại trang')
    await hide(page, false)
    await retried()
    give()
    await expect(page.getByText(RED)).toBeVisible()
    await retried()
    expect(times.loads).toBe(0)
    await repair(page)
    await expect.poll(async () => (await rows(page, 'scenes'))[0].source).toBe('ai')
    await button(page, 'Làm lại').click()
    await expect(cards(page)).toHaveCount(5)
    expect([calls.length, times.loads]).toEqual([1, 0])
  })

  test('đang soạn Cảnh mới thì không tải lại trang: ảnh còn nguyên, kho sống lại là tạo được cảnh', async ({ page }) => {
    await page.goto('/#/canh/moi')
    await page.getByLabel('Ảnh của chỗ đó').setInputFiles(PHOTOS)
    await expect(page.locator('.cell .num')).toHaveText(['1', '2', '3'])
    // Đang đứng ở màn khác cũng vậy
    await button(page, 'Cảnh').click()
    await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
    const times = counting(page)
    await hide(page, true)
    await cut(page, 'tới lúc tải lại trang')
    await hide(page, false)
    const tried = await openings(page)
    await expect.poll(() => openings(page), { timeout: 15_000 }).toBeGreaterThan(tried + 2)
    expect(times.loads).toBe(0)
    await repair(page)
    await button(page, 'Chụp cảnh mới').click()
    await button(page, 'Gợi ý cho tôi').click()
    await expect(cards(page)).toHaveCount(3)
    expect([times.loads, (await rows(page, 'scenes')).length]).toEqual([0, 1])
  })

  test('còn cú kéo chưa vào máy thì giữ trang lại. Kho sống lại là ghi bù, câu đỏ tự hết', async ({ page }) => {
    await open(page)
    const times = counting(page),
      { x: before } = await stored(page),
      [x, y] = (await places(page)).person
    await cut(page, 'tới lúc tải lại trang')
    await drag(page, [x, y], [x + 70, y])
    await expect(page.getByText(RED)).toBeVisible()
    await hide(page, true)
    await hide(page, false)
    const tried = await openings(page)
    await expect.poll(() => openings(page)).toBeGreaterThan(tried + 2)
    expect(times.loads).toBe(0)
    await repair(page)
    await expect(page.getByText(RED)).toHaveCount(0)
    expect(await firstX(page)).toBeGreaterThan(before + 0.05)
    expect(times.loads).toBe(0)
  })
})
