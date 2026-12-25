// Long sang app Camera rồi quay lại: iPhone cắt kết nối tới kho dữ liệu lúc app nằm nền. Không lần bấm nào được mất.
import { expect, type Page } from '@playwright/test'
import { done, google, KEY, PHOTOS } from './fake-google'
import { atStep, button, cards, drag, hide, open, places, ready, stored, test } from './scene-page'

const RED = /Chưa lưu được|Không lưu được|Không mở được/
type Store = { opened: Set<IDBDatabase>; dead: Set<IDBDatabase>; allDead: boolean }

/** Kết nối nào đã chết thì gọi gì cũng ném đúng câu của iPhone. Chết "mãi" là kết nối mở sau cũng chết, kể cả sau khi tải lại trang */
test.beforeEach(({ page }) =>
  page.addInitScript((why) => {
    const real = IDBDatabase.prototype.transaction,
      store: Store = { opened: new Set(), dead: new Set(), allDead: sessionStorage.getItem('kho-chet') === 'mãi' }
    Object.assign(window, { store })
    IDBDatabase.prototype.transaction = function (...asked) {
      store.opened.add(this)
      if (store.allDead || store.dead.has(this)) throw new DOMException(why, 'UnknownError')
      return real.apply(this, asked)
    }
  }, 'Connection to Indexed Database server lost. Refresh the page to try again'),
)
const cut = async (page: Page, until?: 'tới lúc tải lại trang' | 'mãi') => {
    const cutOff = await page.evaluate((until) => {
      const { store } = window as unknown as { store: Store }
      for (const c of store.opened) store.dead.add(c)
      store.allDead = !!until
      if (until === 'mãi') sessionStorage.setItem('kho-chet', until)
      return store.opened.size
    }, until)
    expect(cutOff, 'app chưa mở kho thì không có gì để cắt').toBeGreaterThan(0)
  },
  repair = (page: Page) => page.evaluate(() => void ((window as unknown as { store: Store }).store.allDead = false)),
  /** App đã mở kho mấy lần */
  openings = (page: Page) => page.evaluate(() => (window as unknown as { store: Store }).store.opened.size),
  /** Đọc thẳng trong kho bằng kết nối riêng: đọc qua app thì chính lần đọc đó làm kho mở lại */
  rows = (page: Page, table: 'scenes' | 'poseStates') =>
    page.evaluate(
      (table) =>
        new Promise<any[]>((ok, no) => {
          const opening = indexedDB.open('so-dang')
          opening.onerror = no
          opening.onsuccess = () => {
            const all = opening.result.transaction(table).objectStore(table).getAll()
            all.onerror = no
            all.onsuccess = () => (opening.result.close(), ok(all.result.map(({ photos, ...row }) => ({ ...row, photoCount: photos?.length }))))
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

test('đứt trước khi bấm Gợi ý cho tôi: có đúng một cảnh, đủ ảnh, đủ chỗ', async ({ page }) => {
  // Đi từ trang Cảnh: danh sách ở đó đã mở kho
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
  await button(page, 'Chụp cảnh mới').click()
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles(PHOTOS)
  await expect(button(page, 'Gợi ý cho tôi')).toBeEnabled()
  await cut(page)
  await button(page, 'Gợi ý cho tôi').click()
  await expect(cards(page)).toHaveCount(3)
  await expect(page.getByText(RED)).toHaveCount(0)
  expect(await rows(page, 'scenes')).toMatchObject([{ photoCount: 3, shots: [{ photo: 0 }, { photo: 1 }, { photo: 2 }] }])
  await page.reload()
  await expect(cards(page)).toHaveCount(3)
})

test('đứt lúc đang chờ AI: câu trả lời vẫn vào cảnh, không hỏi thêm lượt nào', async ({ page }) => {
  await page.addInitScript((s) => void (localStorage['so-dang.cai-dat'] = JSON.stringify(s)), { aiKey: KEY, aiConsentAt: '2026-12-24T00:00:00.000Z' })
  let give = () => {}
  const wait = new Promise<void>((ok) => (give = ok)),
    calls = await google(page, async (r) => (await wait, done(r)))
  await page.goto('/#/canh/moi')
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles(PHOTOS)
  await button(page, 'Gợi ý cho tôi').click()
  await expect.poll(() => calls.length).toBe(1)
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
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(cards(page).first()).toHaveClass(/shot/)
  await expect.poll(async () => (await rows(page, 'poseStates')).length).toBe(1)
  await expect(page.getByText(RED)).toHaveCount(0)
  await page.reload()
  await expect(cards(page).first()).toHaveClass(/shot/)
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

test('app hiện lại là tự mở lại kho, chưa cần ai đụng tới. Kho còn sống thì để yên', async ({ page }) => {
  await open(page)
  const times = counting(page),
    before = await openings(page)
  await hide(page, true)
  await cut(page)
  await hide(page, false)
  await expect.poll(() => openings(page)).toBe(before + 1)
  // Đọc xong một lượt nữa rồi mới kết luận là không mở thêm
  await hide(page, false)
  await stored(page)
  expect([await openings(page), times.loads]).toEqual([before + 1, 0])
})

test.describe('mở lại kho cũng không được', () => {
  test('trang tự tải lại đúng một lần, về đúng chỗ đang xem, làm tiếp được', async ({ page }) => {
    await open(page, 3)
    await button(page, 'Cách chụp').click()
    await atStep(page, 'shoot-0')
    const times = counting(page)
    await hide(page, true)
    await cut(page, 'tới lúc tải lại trang')
    await hide(page, false)
    await expect.poll(() => times.loads).toBe(1)
    await expect(page).toHaveURL(/#\/canh\/mau\?cho=3&hinh=chup$/)
    await expect(page.getByRole('heading', { name: /^Bố cục: / })).toBeVisible()
    await button(page, 'Tôi chụp xong rồi').click()
    await expect.poll(async () => !!(await rows(page, 'scenes'))[0].shots[2].doneAt).toBe(true)
    expect(times.loads).toBe(1)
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
