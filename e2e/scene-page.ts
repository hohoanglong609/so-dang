// Đồ nghề chung của các bài thử màn cảnh.
import { expect, test as base, type BrowserContext, type Locator, type Page } from '@playwright/test'

/** WebKit của Playwright xưng tên là Safari trên iPhone. Không nói app đã cài thì trang đầu là màn Cách cài app */
export const openedFrom = (context: BrowserContext, homeScreen: boolean) =>
  context.addInitScript((on) => Object.defineProperty(navigator, 'standalone', { value: on, configurable: true }), homeScreen)

/** Mọi bài đều kiểm bảng điều khiển của trình duyệt: có lỗi là đỏ. Bài nào cố ý làm hỏng thì ghi lỗi đó vào allowed */
export const test = base.extend<{ allowed: RegExp[]; installed: boolean; quietConsole: void }>({
  allowed: async ({}, use) => use([]),
  installed: async ({}, use) => use(true),
  quietConsole: [
    async ({ context, page, allowed, installed }, use) => {
      await openedFrom(context, installed)
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
      await use()
      expect(errors.filter((e) => !allowed.some((a) => a.test(e))), 'lỗi trong bảng điều khiển').toEqual([])
    },
    { auto: true },
  ],
})

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }),
  stage = (page: Page) => page.locator('.stage canvas'),
  steps = (page: Page) => page.locator('.steps button'),
  say = (page: Page) => page.locator('.say'),
  /** Thẻ của từng chỗ chụp. Thẻ "Thêm chỗ" của tấm chưa có ai thì không tính */
  cards = (page: Page) => page.locator('.results button:not(.add)'),
  adders = (page: Page) => page.locator('.results .add'),
  dialog = (page: Page) => page.getByRole('dialog'),
  still = (page: Page) => page.waitForSelector('.board canvas[data-state="fine"]'),
  atStep = (page: Page, step: string) => expect(stage(page)).toHaveAttribute('data-step', step)
/** Sang app khác, hoặc quay lại */
export const hide = (page: Page, hidden: boolean) =>
  page.evaluate((hidden) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (hidden ? 'hidden' : 'visible') })
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
/** Mọi người trên tấm này đã đứng vào hình */
export const ready = (page: Page, people = 2) => expect(stage(page)).toHaveAttribute('data-ready', String(people))
export const open = async (page: Page, cho = 1) => {
  await page.goto(`/#/canh/mau?cho=${cho}&hinh=canh`)
  await ready(page, cho === 5 ? 1 : 2)
}
/** Mở một bài và cho đứng yên ở bước 0 để thử tay */
export const lesson = async (page: Page, name: 'Tạo dáng' | 'Cách chụp') => {
  await button(page, name).click()
  await atStep(page, name === 'Tạo dáng' ? 'pose-0' : 'shoot-0')
  await button(page, 'Tạm dừng').click()
}
export const drag = async (page: Page, from: [number, number], to: [number, number], release = true) => {
  await page.mouse.move(...from)
  await page.mouse.down()
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(from[0] + ((to[0] - from[0]) * i) / 12, from[1] + ((to[1] - from[1]) * i) / 12)
    await page.waitForTimeout(16)
  }
  if (release) await page.mouse.up()
}
export const onStage = async (page: Page, x: number, y: number): Promise<[number, number]> => {
  const b = (await stage(page).boundingBox())!
  return [b.x + b.width * x, b.y + b.height * y]
}
/** Đặt ngón tay lên canvas cách mép trái x điểm ảnh: trang có chặn cử chỉ vuốt lùi của iPhone không */
export const holdsSwipe = (canvas: Locator, x: number) =>
  canvas.evaluate((c, x) => !c.dispatchEvent(Object.assign(new Event('touchstart', { bubbles: true, cancelable: true }), { touches: [{ clientX: x }] })), x)
/** Chụp xong một chỗ của cảnh mà không so với mẫu */
export const markShot = async (page: Page) => {
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(button(page, 'Không so, đánh dấu đã chụp')).toBeVisible()
  // Hai nút nằm sát nhau: bấm liền trong 0,4 giây là app coi như chạm đúp và bỏ qua
  await page.waitForTimeout(400)
  await button(page, 'Không so, đánh dấu đã chụp').click()
}
/** Chỗ đứng đang lưu trong máy */
export const stored = (page: Page, index = 0, id = 'mau') =>
  page.evaluate(async ({ i, id }) => {
    const db = '/src/data/db.ts',
      { getScene } = await import(/* @vite-ignore */ db),
      { x, y, scale, mirrored, side, poseId, edit, shot, doneAt } = (await getScene(id)).shots[i]
    return { x, y, scale, mirrored, side, poseId, edited: !!edit, framed: !!shot, done: !!doneAt }
  }, { i: index, id })
/** Cỡ màn mà hình cắt bớt mép dưới tấm ảnh nhiều nhất: chân còn trong ảnh chưa chắc còn trên hình */
export const CROPPED = { width: 390, height: 760 }
/** Người đang đứng tới đâu trên hình, 0..1: hai mép của phần chạm sàn, điểm thấp nhất, đỉnh đầu */
export const reach = async (page: Page, index = 0, id = 'mau') => {
  const box = (await stage(page).boundingBox())!
  return page.evaluate(
    async ({ i, ratio, sceneId }) => {
      const [engine, db, inner] = ['/src/ve/index.ts', '/src/data/db.ts', '/src/ve/may/hinh.js'],
        { visibleArea, registerPose, poseById } = await import(/* @vite-ignore */ engine!),
        { mayCuaAnh, layDang } = await import(/* @vite-ignore */ inner!),
        { getScene } = await import(/* @vite-ignore */ db!),
        scene = await getScene(sceneId),
        { x, y, scale: s, mirrored: lat, poseId, edit, photo } = scene.shots[i],
        { width, height } = scene.photos[photo],
        [x0, y0, x1, y1] = visibleArea({ id: 'e2e', image: null, width, height, focal35: 26, horizon: 0.5, number: 1 }, ratio),
        // Dáng đã chỉnh tay thì chép ra một dáng riêng để đo
        id = edit ? `e2e:${performance.now()}` : poseId
      if (edit) registerPose({ ...poseById(poseId), id }, poseId, edit.figure)
      const { may } = mayCuaAnh({ w: width, h: height, focal35: 26 }, { id, x, y, s, lat }),
        people = layDang(id, lat).nguoi.map(({ L }: { L: { P: number[] }[] }) =>
          L.flatMap(({ P }) => Array.from({ length: P.length / 3 }, (_, k) => [P[k * 3 + 1]!, ...(may(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]) as number[])])),
        ) as number[][][],
        all = people.flat(),
        // Ai cũng có phần chạm sàn riêng, kể cả người ngồi trên bậc
        feet = people.flatMap((one) => {
          const ground = Math.min(...one.map((q) => q[0]!)) + 0.05
          return one.filter((q) => q[0]! < ground)
        }),
        across = feet.map((q) => (q[1]! - x0) / (x1 - x0)),
        down = all.map((q) => (q[2]! - y0) / (y1 - y0))
      return { left: Math.min(...across), right: Math.max(...across), low: Math.max(...down), high: Math.min(...down) }
    },
    { i: index, ratio: box.width / box.height, sceneId: id },
  )
}
/** Điểm thấp nhất của người nằm ở đâu theo chiều cao của hình: 1 là mép dưới */
export const lowest = async (page: Page, index = 0) => (await reach(page, index)).low
/** Giữa người, giữa mặt, và một điểm trống trong khung vàng, theo điểm ảnh màn hình */
export const places = async (page: Page, index = 0, id = 'mau') => {
  const box = (await stage(page).boundingBox())!,
    at = await page.evaluate(
      async ({ i, ratio, id }) => {
        const [engine, db, inner] = ['/src/ve/index.ts', '/src/data/db.ts', '/src/ve/may/hinh.js'],
          ve = await import(/* @vite-ignore */ engine!),
          { mayCuaAnh, layDang } = await import(/* @vite-ignore */ inner!),
          { getScene } = await import(/* @vite-ignore */ db!),
          scene = await getScene(id),
          spot = scene.shots[i],
          { width, height } = scene.photos[spot.photo],
          photo = { id: 'e2e', image: null, width, height, focal35: 26, horizon: 0.5, number: spot.photo + 1 },
          a = ve.spotArea(photo, spot, ratio),
          [x0, y0, x1, y1] = ve.visibleArea(photo, ratio),
          f = ve.shootLesson(photo, spot).facts.frame,
          { mat } = layDang(spot.poseId, spot.mirrored),
          [mx, my] = mayCuaAnh({ w: width, h: height, focal35: 26 }, { x: spot.x, y: spot.y, s: spot.scale }).may(mat.x, mat.y, mat.z)
        return {
          face: [(mx - x0) / (x1 - x0), (my - y0) / (y1 - y0)],
          person: [a.left + a.width / 2, a.top + a.height * 0.45],
          corner: [(f.x + f.width * 0.9 - x0) / (x1 - x0), (f.y + f.height * 0.12 - y0) / (y1 - y0)],
        }
      },
      { i: index, ratio: box.width / box.height, id },
    ),
    px = ([x, y]: number[]): [number, number] => [box.x + x! * box.width, box.y + y! * box.height]
  return { person: px(at.person), face: px(at.face), corner: px(at.corner) }
}
/**
 * Chạm hai lần liền một chỗ trên màn do arrange mở ra. Máy thử bận thì hai cú thành ra cách nhau quá 0,4 giây,
 * không còn là chạm đúp nữa: mở lại màn rồi chạm lại
 */
export async function doubleTap(page: Page, wait: number, arrange: () => Promise<readonly [number, number]>) {
  type Taps = { taps: number[] }
  await page.addInitScript(() => {
    const taps = ((window as unknown as Taps).taps = [] as number[])
    addEventListener('pointerdown', (e) => taps.push(e.timeStamp), true)
  })
  // GitHub ghi trace nên trước mỗi lệnh chạm hay đợi, Playwright chụp trang, mà trang đang bận dựng màn mới thì phải đợi: cú sau
  // trễ cả nửa giây. Chrome nhận thẳng được hai lệnh Playwright vẫn gửi cho một cú chạm, khỏi qua bước chụp
  const chrome = page.context().browser()?.browserType().name() === 'chromium' ? await page.context().newCDPSession(page) : null,
    touch = (type: 'touchStart' | 'touchEnd', touchPoints: { x: number; y: number }[]) => chrome!.send('Input.dispatchTouchEvent', { type, touchPoints }),
    tap = (x: number, y: number) => (chrome ? Promise.all([touch('touchStart', [{ x, y }]), touch('touchEnd', [])]) : page.touchscreen.tap(x, y))
  await expect(async () => {
    const [x, y] = await arrange()
    // Không đợi app xử lý xong cú đầu: ngón tay thật không đợi, và máy chậm thì đợi là quá 0,4 giây
    const first = tap(x, y)
    await new Promise((r) => setTimeout(r, wait))
    await Promise.all([first, tap(x, y)])
    const apart = await page.evaluate(() => {
      const [a, b] = (window as unknown as Taps).taps.slice(-2)
      return b! - a!
    })
    expect(apart).toBeLessThan(400)
  }).toPass({ timeout: 40_000 })
  // Đủ lâu để cú thứ hai, nếu lọt, kịp đổi màn
  await page.waitForTimeout(500)
}
/**
 * Kho trả lời chậm: đọc trọn một bảng thì 2 giây sau mới xong. Phiên đọc phải còn mở suốt lúc đợi, như kho chậm thật.
 * Chỉ giữ lại câu trả lời thì phiên đã đóng mất, trình duyệt không bao giờ làm vậy và Dexie báo lỗi
 */
export const slowReads = (page: Page) =>
  page.addInitScript(() => {
    const { getAll } = IDBObjectStore.prototype
    IDBObjectStore.prototype.getAll = function (...asked) {
      const late = {} as IDBRequest,
        until = performance.now() + 2000,
        wait = () => {
          if (performance.now() < until) this.count().onsuccess = wait
          else getAll.apply(this, asked).onsuccess = (e) => late.onsuccess!(e)
        }
      wait()
      return late
    }
  })
export const middle = async (it: Locator) => {
  const { x, y, width, height } = (await it.boundingBox())!
  return [x + width / 2, y + height / 2] as const
}
