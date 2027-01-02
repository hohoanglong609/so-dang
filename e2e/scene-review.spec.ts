// Những lỗi agent soát chéo tìm ra trên màn cảnh: mỗi bài giữ một lỗi không quay lại.
import { expect, type Page } from '@playwright/test'
import { atStep, button, cards, dialog, drag, lesson, markShot, onStage, open, places, ready, stage, steps, still, stored, test } from './scene-page'

type Finger = [kind: 'pointerdown' | 'pointermove' | 'pointerup', id: number, x: number, y: number]
const fingers = (page: Page, list: Finger[]) =>
  stage(page).evaluate((c, list) => {
    for (const [kind, id, x, y] of list)
      c.dispatchEvent(new PointerEvent(kind, { pointerId: id, isPrimary: id === 1, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true }))
  }, list)
const UNSAVED = /Chưa lưu được thay đổi/

test('máy chậm thì mỗi bước của bài vẫn dài đúng bấy nhiêu giây', async ({ page }) => {
  await open(page)
  const hold = await page.evaluate(async () => {
    const [engine, db] = ['/src/ve/index.ts', '/src/data/db.ts'],
      ve = await import(/* @vite-ignore */ engine!),
      { getScene } = await import(/* @vite-ignore */ db!),
      scene = await getScene('mau')
    return ve.poseLesson(scene.shots[0]).steps[1].holdMs as number
  })
  // Mỗi khung hình khựng 300 mili giây, và ghi lại lúc hình đổi bước
  await page.evaluate(() => {
    const frame = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) =>
      frame((t) => {
        const until = performance.now() + 300
        while (performance.now() < until);
        f(t)
      })
    const w = window as unknown as { at: Record<string, number> }
    w.at = {}
    new MutationObserver((all) => all.forEach((m) => (w.at[(m.target as HTMLElement).dataset.step!] ??= performance.now()))).observe(document.body, { subtree: true, attributeFilter: ['data-step'] })
  })
  await button(page, 'Tạo dáng').click()
  await expect(stage(page)).toHaveAttribute('data-step', 'pose-2', { timeout: 60_000 })
  const took = await page.evaluate(() => {
    const { at } = window as unknown as { at: Record<string, number> }
    return at['pose-2']! - at['pose-1']!
  })
  expect(took).toBeGreaterThan(hold - 50)
  expect(took).toBeLessThan(hold + 1000)
})

test('ra khỏi app rồi quay lại: bài chạy tiếp từ chỗ cũ, không tính quãng đi vắng', async ({ page }) => {
  await open(page)
  await button(page, 'Tạo dáng').click()
  await atStep(page, 'pose-1')
  // Trình duyệt thật ngừng gọi khung hình khi app bị ẩn
  await page.evaluate(async () => {
    const frame = requestAnimationFrame.bind(window),
      held: FrameRequestCallback[] = [],
      show = (hidden: boolean) => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
        document.dispatchEvent(new Event('visibilitychange'))
      }
    let away = true
    window.requestAnimationFrame = (f) => frame((t) => (away ? held.push(f) : f(t)))
    await new Promise((r) => setTimeout(r, 200))
    show(true)
    await new Promise((r) => setTimeout(r, 4000))
    away = false
    show(false)
    held.forEach((f) => frame(f))
  })
  await page.waitForTimeout(150)
  await atStep(page, 'pose-1')
  await atStep(page, 'pose-2')
})

test('bấm Đổi dáng thì thấy trọn dải hình, ở cả ba cỡ máy', async ({ page }) => {
  for (const [width, height] of [[360, 780], [390, 844], [430, 932]] as const) {
    await page.setViewportSize({ width, height })
    await open(page)
    // Cuộn vừa đủ để thấy nút, như người dùng
    await button(page, 'Đổi dáng').evaluate((b) => b.scrollIntoView({ block: 'end' }))
    await button(page, 'Đổi dáng').click()
    const box = (await page.getByRole('group', { name: 'Đổi dáng' }).boundingBox())!
    expect(box.y + box.height, `rộng ${width}`).toBeLessThanOrEqual(height)
    // Qua hình khác rồi quay lại thì trang vẫn ở đầu, không tự cuộn xuống dải hình
    await button(page, 'Tạo dáng').click()
    await button(page, 'Chọn chỗ').click()
    await ready(page)
    expect(await page.evaluate(() => scrollY), `rộng ${width}`).toBe(0)
    await page.goto('/')
  }
})

test('mở thẳng chỗ 2, chỗ 4: lần vẽ nào người đang chọn cũng mang đúng số của mình', async ({ page }) => {
  await page.addInitScript(() => {
    // Mỗi lần vẽ là một mạch liền, gom số của từng lần
    const w = window as unknown as { paints: string[][] },
      p = CanvasRenderingContext2D.prototype,
      write = p.fillText
    let now: string[] | null = null
    w.paints = []
    p.fillText = function (this: CanvasRenderingContext2D, ...a: Parameters<typeof write>) {
      if (this.canvas.closest('.stage')) {
        if (!now) {
          w.paints.push((now = []))
          queueMicrotask(() => (now = null))
        }
        now.push(a[0])
      }
      return write.apply(this, a)
    }
  })
  for (const cho of [2, 4]) {
    await page.goto('about:blank')
    await open(page, cho)
    const paints = await page.evaluate(() => (window as unknown as { paints: string[][] }).paints)
    expect(paints.length).toBeGreaterThan(0)
    for (const numbers of paints) expect(numbers, `mở chỗ ${cho}`).toContain(String(cho))
  }
})

test('mở thẳng một bài: nút cuối bài chỉ hiện cùng bài', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { early: boolean }
    w.early = false
    const see = () => {
      const main = [...document.querySelectorAll('button')].some((b) => /Tôi chụp xong rồi|Đưa máy cho người chụp/.test(b.textContent ?? ''))
      if (main && !document.querySelector('.steps')) w.early = true
    }
    new MutationObserver(see).observe(document, { childList: true, subtree: true })
  })
  for (const hinh of ['chup', 'dang']) {
    await page.goto('about:blank')
    await page.goto(`/#/canh/mau?cho=3&hinh=${hinh}`)
    await expect(button(page, hinh === 'chup' ? 'Tôi chụp xong rồi' : 'Đưa máy cho người chụp')).toBeVisible()
    expect(await page.evaluate(() => (window as unknown as { early: boolean }).early), hinh).toBe(false)
  }
})

test('chạm chỗ trống trong khung vàng thì chỉnh cách chụp, chạm người thì chỉnh dáng, đủ 5 chỗ', async ({ page }) => {
  for (let cho = 1; cho <= 5; cho++) {
    await open(page, cho)
    const { face, corner } = await places(page, cho - 1)
    await page.mouse.click(...corner)
    await expect(page.getByRole('dialog', { name: 'Chỉnh cách chụp' }), `chỗ ${cho}, góc khung`).toBeVisible()
    await still(page)
    await button(page, 'Hủy').click()
    await expect(dialog(page)).toHaveCount(0)
    await page.waitForTimeout(450)
    await page.mouse.click(...face)
    await expect(page.getByRole('dialog', { name: 'Chỉnh dáng' }), `chỗ ${cho}, mặt`).toBeVisible()
    await still(page)
    await button(page, 'Hủy').click()
    await expect(dialog(page)).toHaveCount(0)
  }
})

test('chụm hai ngón mà một hay cả hai ngón đặt ngoài người: vẫn đổi cỡ, không dời chỗ', async ({ page }) => {
  await open(page, 5)
  const [x, y] = (await places(page, 4)).person
  for (const [a, b] of [[-60, 0], [0, 60], [-70, 70]] as const) {
    const before = await stored(page, 4),
      wide = b - a,
      out = wide * 0.1
    await fingers(page, [
      ['pointerdown', 1, x + a, y],
      ['pointerdown', 2, x + b, y],
      ['pointermove', 1, x + a - out, y],
      ['pointermove', 2, x + b + out, y],
      ['pointerup', 1, x + a - out, y],
      ['pointerup', 2, x + b + out, y],
    ])
    await expect.poll(async () => (await stored(page, 4)).scale / before.scale, { message: `${a}, ${b}` }).toBeCloseTo(1.2, 2)
    expect(await stored(page, 4)).toMatchObject({ x: before.x, y: before.y })
  }
})

test('đặt hai ngón, ngón đầu ngoài người, không nhúc nhích: không mở gì', async ({ page }) => {
  await open(page)
  const { person, corner } = await places(page)
  await fingers(page, [
    ['pointerdown', 1, ...corner],
    ['pointerdown', 2, ...person],
    ['pointerup', 1, ...corner],
    ['pointerup', 2, ...person],
  ])
  await page.waitForTimeout(500)
  await expect(dialog(page)).toHaveCount(0)
})

test('kéo từ chỗ trống thì không dời người, không mở gì', async ({ page }) => {
  await open(page)
  const before = await stored(page),
    { corner } = await places(page)
  await drag(page, corner, [corner[0] - 60, corner[1] + 40])
  await page.waitForTimeout(400)
  await expect(dialog(page)).toHaveCount(0)
  expect(await stored(page)).toEqual(before)
})

test('ngón tay dừng mà chưa nhấc: chữ trên màn chỉnh theo kịp chỗ ngón tay đang đứng', async ({ page }) => {
  await page.goto('/')
  const [shown, real] = await page.evaluate(async () => {
    const loop = '/src/ui/edit/stage-loop.ts',
      { runStage } = await import(/* @vite-ignore */ loop),
      canvas = Object.assign(document.createElement('canvas'), { style: 'width:300px;height:300px' })
    document.body.append(canvas)
    let at = 0,
      shown = 0
    const stage = { resize() {}, tick: () => false, draw() {}, grab() {}, drag: (x: number) => ((at = x), true), release: () => null, cancel() {}, pinchStart() {}, pinch() {}, pinchEnd() {} },
      run = runStage(canvas, stage, () => (shown = at)),
      r = canvas.getBoundingClientRect(),
      send = (kind: string, x: number) => canvas.dispatchEvent(new PointerEvent(kind, { pointerId: 1, isPrimary: true, clientX: r.left + x, clientY: r.top + 9, bubbles: true, cancelable: true })),
      wait = (ms: number) => new Promise((f) => setTimeout(f, ms))
    send('pointerdown', 10)
    // Chờ đúng lúc chữ vừa được viết lại rồi nhích thêm một lần và dừng
    let x = 10
    do {
      send('pointermove', ++x)
      await wait(20)
    } while (shown !== at || x < 20)
    send('pointermove', ++x)
    await wait(500)
    const seen = shown
    send('pointerup', x)
    run.stop()
    canvas.remove()
    return [seen, at]
  })
  expect(shown).toBe(real)
})

test('màn chỉnh để yên thì thôi vẽ', async ({ page }) => {
  await open(page)
  for (const name of ['Chỉnh dáng', 'Chỉnh cách chụp']) {
    await button(page, name).click()
    await still(page)
    await page.waitForTimeout(1000)
    const drawn = await page.locator('.board canvas').evaluate(async (c) => {
      let n = 0
      const watch = new MutationObserver((all) => (n += all.length))
      watch.observe(c, { attributeFilter: ['data-state'] })
      await new Promise((r) => setTimeout(r, 1500))
      return n
    })
    expect(drawn, name).toBe(0)
    await expect(page.locator('.board canvas')).toHaveAttribute('data-state', 'fine')
    await button(page, 'Hủy').click()
    await expect(dialog(page)).toHaveCount(0)
  }
})

test('chạm trúng thân người chưa chọn thì chọn người đó, dù đứng sát người đang chọn', async ({ page }) => {
  await open(page)
  const box = (await stage(page).boundingBox())!,
    // Điểm nằm trên thân người 2, không trên thân người 1, mà lọt trong hộp của người 1
    at = await page.evaluate(
      async ({ w, h }) => {
        const [engine, db] = ['/src/ve/index.ts', '/src/data/db.ts'],
          ve = await import(/* @vite-ignore */ engine!),
          { getScene } = await import(/* @vite-ignore */ db!),
          scene = await getScene('mau'),
          { width, height } = scene.photos[0],
          photo = { id: 'e2e', image: null, width, height, focal35: 26, horizon: 0.5, number: 1 },
          [one, two] = scene.shots,
          a = ve.spotArea(photo, one, w / h),
          found: [number, number][] = []
        for (let x = a.left * w - 8; x < (a.left + a.width) * w + 8; x += 3)
          for (let y = a.top * h; y < (a.top + a.height) * h; y += 3) if (ve.touchesFigure(photo, two, w / h, x / w, y / h, 3 / w) && !ve.touchesFigure(photo, one, w / h, x / w, y / h, 14 / w)) found.push([x, y])
        return found[found.length >> 1]
      },
      { w: box.width, h: box.height },
    )
  expect(at).toBeTruthy()
  await page.mouse.click(box.x + at![0], box.y + at![1])
  await expect(page).toHaveURL(/cho=2&hinh=canh$/)
  await expect(dialog(page)).toHaveCount(0)
})

for (const people of [2, 3]) test(`dáng ${people} người: chạm vòng tròn có số trên sàn thì chọn chỗ đó`, async ({ page }) => {
  await open(page)
  const { width, height } = (await stage(page).boundingBox())!,
    // Ba chỗ trên cùng một tấm, và tâm vòng tròn của từng chỗ
    rings = await page.evaluate(async ({ ratio, people }) => {
      const [engine, data, inner] = ['/src/ve/index.ts', '/src/data/db.ts', '/src/ve/may/hinh.js'],
        ve = await import(/* @vite-ignore */ engine!),
        { mayCuaAnh } = await import(/* @vite-ignore */ inner!),
        { db } = await import(/* @vite-ignore */ data!),
        scene = await db.scenes.get('mau'),
        p = scene.photos[0],
        photo = { id: 'e2e', image: null, width: p.width, height: p.height, focal35: p.focal35, horizon: p.horizon, number: 1 },
        spots = ve.defaultSpots(people, photo)
      scene.shots = spots.map((q: object, i: number) => ({ ...scene.shots[i], ...q, photo: 0 }))
      await db.scenes.put(scene)
      const [x0, y0, x1, y1] = ve.visibleArea(photo, ratio)
      return spots.map((q: { x: number; y: number; scale: number }) => {
        const [x, y] = mayCuaAnh({ w: p.width, h: p.height, focal35: p.focal35, chanTroi: p.horizon }, { x: q.x, y: q.y, s: q.scale }).may(0, 0, 0)
        return [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)]
      }) as [number, number][]
    }, { ratio: width / height, people })
  expect(rings).toHaveLength(3)
  for (const from of [1, 2, 3])
    for (const to of [1, 2, 3].filter((n) => n !== from)) {
      await page.goto('about:blank')
      await page.goto(`/#/canh/mau?cho=${from}&hinh=canh`)
      await ready(page, 3)
      await page.mouse.click(...(await onStage(page, ...rings[to - 1]!)))
      await expect(page, `đang ở chỗ ${from}, chạm số ${to}`).toHaveURL(new RegExp(`cho=${to}&hinh=canh$`), { timeout: 2000 })
      await expect(dialog(page)).toHaveCount(0)
    }
})

test('bấm Escape ngay khi màn chỉnh vừa hiện thì đóng được', async ({ page }) => {
  await open(page)
  await stage(page).focus()
  const held = await page.evaluate(
    () =>
      new Promise<boolean>((done) => {
        // Đúng lúc màn chỉnh vừa vào trang, trước khi trình duyệt vẽ
        new MutationObserver((_, watch) => {
          const d = document.querySelector('[role="dialog"]')
          if (!d) return
          watch.disconnect()
          done(d.contains(document.activeElement))
        }).observe(document.body, { childList: true })
        ;[...document.querySelectorAll<HTMLElement>('#root button')].find((b) => b.textContent === 'Chỉnh dáng')!.click()
      }),
  )
  expect(held).toBe(true)
})

/** Vài lần ghi đầu tiên vào máy bị hỏng */
const breakStorage = (page: Page, times: number) =>
  page.evaluate((times) => {
    const p = IDBObjectStore.prototype,
      put = p.put
    p.put = function (this: IDBObjectStore, ...a: Parameters<typeof put>) {
      if (times-- > 0) throw new DOMException('Hết chỗ', 'QuotaExceededError')
      return put.apply(this, a)
    }
  }, times)

test('dấu đã chụp ghi hỏng thì còn báo cho tới khi ghi bù được', async ({ page }) => {
  await open(page)
  await lesson(page, 'Cách chụp')
  await breakStorage(page, 1)
  await markShot(page)
  await expect(page.getByText(UNSAVED)).toBeVisible()
  await ready(page)
  await stage(page).press('ArrowRight')
  await expect(page.getByText(UNSAVED)).toHaveCount(0)
  expect((await stored(page)).done).toBe(true)
  await expect(cards(page).first()).toHaveClass('shot')
})

test('chỗ ghi hỏng từ trước, lúc ghi bù không xóa mất dấu đã chụp', async ({ page }) => {
  await open(page)
  const before = await stored(page)
  await breakStorage(page, 1)
  await stage(page).press('ArrowRight')
  await expect(page.getByText(UNSAVED)).toBeVisible()
  await lesson(page, 'Cách chụp')
  await markShot(page)
  // Dấu đã chụp vào máy trước, chỗ đứng ghi bù ngay sau. Câu báo cũng vắng trong lúc đổi màn, nên đợi cả hai nằm trong máy
  await expect.poll(async () => {
    const { done, x } = await stored(page)
    return { done, x: x.toFixed(5) }
  }).toEqual({ done: true, x: (before.x + 0.02).toFixed(5) })
  await expect(page.getByText(UNSAVED)).toHaveCount(0)
})

/** Làm hỏng tấm thứ hai của cảnh mẫu, tấm có chỗ 3 */
const spoilPhoto = (page: Page) =>
  page.evaluate(async () => {
    const file = '/src/data/db.ts',
      { db } = await import(/* @vite-ignore */ file),
      scene = await db.scenes.get('mau')
    scene.photos[1].blob = { bytes: new ArrayBuffer(9), type: 'image/jpeg' }
    await db.scenes.put(scene)
  })
const LOST = 'Không mở được tấm ảnh này. Chọn chỗ ở tấm khác.'

test('tấm ảnh hỏng: câu báo nằm trong khung ảnh, vừa mở là thấy, ở cả ba cỡ máy', async ({ page }) => {
  await open(page)
  await spoilPhoto(page)
  const inFrame = page.locator('.stage').getByText(LOST)
  for (const [width, height] of [[390, 844], [360, 780], [430, 932]] as const) {
    await page.setViewportSize({ width, height })
    for (const hinh of ['canh', 'chup']) {
      await page.goto('about:blank')
      await page.goto(`/#/canh/mau?cho=3&hinh=${hinh}`)
      // Nằm trọn trong màn hình. Tỉ lệ này là thương của hai diện tích tính riêng, nên chừa một phần trăm cho chỗ làm tròn
      await expect(page.getByText(LOST), `${hinh}, rộng ${width}`).toBeInViewport({ ratio: 0.99 })
      await expect(inFrame, `${hinh}, rộng ${width}`).toBeVisible()
    }
  }
  // Khung của Tạo dáng là người mẫu, không phải tấm ảnh: câu báo không che lên bài
  await button(page, 'Tạo dáng').click()
  await expect(stage(page)).toHaveAttribute('data-step', /^pose-/)
  await expect(page.getByText(LOST)).toBeVisible()
  await expect(inFrame).toHaveCount(0)
  // Tấm ảnh lành đang mở thì khung cũng trống, nhưng chưa có gì để báo
  await page.addInitScript(() => {
    const real = window.createImageBitmap.bind(window) as (blob: Blob, how?: ImageBitmapOptions) => Promise<ImageBitmap>,
      gate = new Promise<void>((letGo) => Object.assign(window, { letGo }))
    window.createImageBitmap = ((blob: Blob, how?: ImageBitmapOptions) => gate.then(() => real(blob, how))) as typeof createImageBitmap
  })
  for (const hinh of ['canh', 'chup']) {
    await page.goto('about:blank')
    await page.goto(`/#/canh/mau?cho=1&hinh=${hinh}`)
    await expect(button(page, 'Tạo dáng')).toBeVisible()
    await expect(stage(page), hinh).toHaveCount(0)
    await expect(page.getByText(LOST), hinh).toHaveCount(0)
    await page.evaluate(() => (window as unknown as { letGo: () => void }).letGo())
    await expect(stage(page), hinh).toBeVisible()
  }
})

test('tấm ảnh hỏng: hai nút chỉnh mờ đi, bài Tạo dáng vẫn chạy, sang tấm khác thì dùng được', async ({ page }) => {
  await open(page)
  await spoilPhoto(page)
  await page.goto('about:blank')
  await page.goto('/#/canh/mau?cho=3&hinh=canh&chinh=dang')
  await expect(page.getByText(LOST)).toBeVisible()
  await expect(button(page, 'Chỉnh dáng')).toBeDisabled()
  await expect(button(page, 'Chỉnh cách chụp')).toBeDisabled()
  await button(page, 'Tạo dáng').click()
  await expect(button(page, 'Chỉnh dáng')).toBeDisabled()
  await expect(stage(page)).toHaveAttribute('data-step', 'pose-1', { timeout: 20_000 })
  await button(page, 'Chọn chỗ').click()
  // Thẻ của hai tấm lành vẫn có hình
  for (const i of [0, 1, 4]) await expect(cards(page).nth(i).locator('canvas')).toHaveAttribute('data-ready', '1')
  await cards(page).first().click()
  await ready(page)
  await expect(dialog(page)).toHaveCount(0)
  await button(page, 'Chỉnh dáng').click()
  await still(page)
  await expect(steps(page)).toHaveCount(0)
})

test('cảnh năm tấm có một tấm hỏng: từ tấm hỏng bấm lại tấm vừa xem, mười lần, không lần nào vẽ một tấm ảnh đã đóng', async ({ page }) => {
  test.slow()
  await open(page)
  await page.evaluate(async () => {
    const file = '/src/data/db.ts',
      { createScene, db, getScene, setShots } = await import(/* @vite-ignore */ file),
      { photos, shots } = await getScene('mau'),
      five = [0, 1, 2, 0, 1].map((i) => photos[i]),
      { id } = await createScene({ people: 1, photos: five })
    // Mỗi tấm một chỗ, cùng một dáng cho nhanh
    await setShots(id, { shots: five.map((_, photo) => ({ ...shots[0], id: `cho-${photo}`, photo })) })
    const raw = await db.scenes.get(id)
    raw.photos[1].blob = { bytes: new ArrayBuffer(9), type: 'image/jpeg' }
    await db.scenes.put(raw)
    location.hash = `/canh/${id}?cho=1&hinh=canh`
  })
  const drawn = (i: number) => expect(cards(page).nth(i).locator('canvas')).toHaveAttribute('data-ready', '1')
  // Một ngón tay đặt lên màn ngay lúc dải thẻ hiện ra: các thẻ đợi tay nghỉ mới vẽ, nên tấm 3, 4, 5 chỉ mở sau cú bấm thẻ 2, máy nhanh hay chậm cũng vậy
  await page.addInitScript(() =>
    new MutationObserver((_, watch) => {
      if (!document.querySelector('.results')) return
      watch.disconnect()
      dispatchEvent(new PointerEvent('pointerdown', { pointerId: 77, isPrimary: true }))
    }).observe(document, { subtree: true, childList: true }),
  )
  for (let round = 0; round < 10; round++) {
    // Mở lại từ đầu thì các thẻ mới phải vẽ lại, và kho ảnh mới đóng bớt tấm cũ
    await page.reload()
    await ready(page, 1)
    await cards(page).nth(1).click()
    await expect(page.locator('.stage').getByText(LOST)).toBeVisible()
    for (const i of [2, 3, 4]) await drawn(i)
    await cards(page).first().click()
    await ready(page, 1)
    await expect(page.getByText(LOST)).toHaveCount(0)
  }
})

test('chọn thẻ khác rồi bấm nút ngay, màn chưa kịp vẽ lại: nút nào cũng áp lên thẻ vừa chọn', async ({ page }) => {
  await open(page)
  /** Hai cú bấm liền trong một nhịp, như lúc máy đang bận dựng người */
  const both = (card: number, name: string) =>
    page.evaluate(
      ([card, name]) => {
        document.querySelectorAll<HTMLElement>('.results button:not(.add)')[card as number]!.click()
        ;[...document.querySelectorAll<HTMLElement>('main button')].find((b) => b.textContent!.trim() === name)!.click()
      },
      [card, name] as const,
    )
  const [first, second] = [await stored(page, 0), await stored(page, 1)]
  await both(1, 'Lật người')
  await expect.poll(async () => (await stored(page, 1)).mirrored).toBe(!second.mirrored)
  expect((await stored(page, 0)).mirrored).toBe(first.mirrored)
  await expect(cards(page).nth(1)).toHaveAttribute('aria-pressed', 'true')

  // Dải dáng đang mở, chạm thẻ khác rồi chạm luôn một dáng: người ở thẻ vừa chọn đổi, người ở thẻ cũ đứng yên
  await button(page, 'Đổi dáng').click()
  const pose = await page.evaluate(() => {
    const next = [...document.querySelectorAll<HTMLElement>('.strip button[aria-pressed="false"]')].at(-1)!
    document.querySelectorAll<HTMLElement>('.results button:not(.add)')[0]!.click()
    next.click()
    return next.getAttribute('aria-label')!
  })
  await expect(page.locator('h2')).toHaveText(pose)
  await expect.poll(async () => (await stored(page, 0)).poseId).not.toBe(first.poseId)
  expect((await stored(page, 1)).poseId).toBe(second.poseId)
  await cards(page).nth(1).click()
  await expect(cards(page).nth(1)).toHaveAttribute('aria-pressed', 'true')

  await both(0, 'Chỉnh dáng')
  await expect(page).toHaveURL(/cho=1&hinh=canh&chinh=dang$/)
  await still(page)
  await button(page, 'Hủy').click()
  await expect(dialog(page)).toHaveCount(0)

  await both(1, 'Cách chụp')
  await expect(page).toHaveURL(/cho=2&hinh=chup$/)

  // Hai chỗ có hai cách tạo chiều sâu khác nhau: lật người ở chỗ 2 không được mang cách của chỗ 1 sang
  const deep = () =>
    page.evaluate(async () => {
      const file = '/src/data/db.ts',
        { getScene } = await import(/* @vite-ignore */ file)
      return JSON.parse(JSON.stringify((await getScene('mau-sau')).shots.slice(0, 2)))
    })
  await page.goto('/#/canh/mau-sau?cho=1&hinh=canh')
  await ready(page)
  const [a, b] = await deep()
  expect(b.depth).not.toEqual(a.depth)
  await both(1, 'Lật người')
  await expect.poll(async () => (await deep())[1].mirrored).toBe(!b.mirrored)
  expect((await deep())[1].depth).toEqual(b.depth)
})
