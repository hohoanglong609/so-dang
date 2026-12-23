// Màn cảnh trên cảnh mẫu: chọn chỗ, hai bài chạy từng bước, chỉnh rồi tải lại vẫn còn.
import { expect, test as base, type Page } from '@playwright/test'

/** Mọi bài đều kiểm bảng điều khiển của trình duyệt: có lỗi là đỏ */
const test = base.extend<{ quietConsole: void }>({
  quietConsole: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
      await use()
      expect(errors, 'lỗi trong bảng điều khiển').toEqual([])
    },
    { auto: true },
  ],
})

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }),
  stage = (page: Page) => page.locator('.stage canvas'),
  steps = (page: Page) => page.locator('.steps button'),
  say = (page: Page) => page.locator('.say'),
  cards = (page: Page) => page.locator('.results button'),
  dialog = (page: Page) => page.getByRole('dialog'),
  still = (page: Page) => page.waitForSelector('.board canvas[data-state="fine"]'),
  atStep = (page: Page, step: string) => expect(stage(page)).toHaveAttribute('data-step', step)
const open = async (page: Page, cho = 1) => {
  await page.goto(`/#/canh/mau?cho=${cho}&hinh=canh`)
  await expect(stage(page)).toHaveAttribute('data-ready', cho === 5 ? '1' : '2')
}
/** Mở một bài và cho đứng yên ở bước 0 để thử tay */
const lesson = async (page: Page, name: 'Tạo dáng' | 'Cách chụp') => {
  await button(page, name).click()
  await atStep(page, name === 'Tạo dáng' ? 'pose-0' : 'shoot-0')
  await button(page, 'Tạm dừng').click()
}
const drag = async (page: Page, from: [number, number], to: [number, number], release = true) => {
  await page.mouse.move(...from)
  await page.mouse.down()
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(from[0] + ((to[0] - from[0]) * i) / 12, from[1] + ((to[1] - from[1]) * i) / 12)
    await page.waitForTimeout(16)
  }
  if (release) await page.mouse.up()
}
const onStage = async (page: Page, x: number, y: number): Promise<[number, number]> => {
  const b = (await stage(page).boundingBox())!
  return [b.x + b.width * x, b.y + b.height * y]
}
/** Chỗ đứng đang lưu trong máy */
const stored = (page: Page, index = 0) =>
  page.evaluate(async (i) => {
    const db = '/src/data/db.ts',
      { getScene } = await import(/* @vite-ignore */ db),
      { x, y, scale, mirrored, side, poseId, edit, shot, doneAt } = (await getScene('mau')).shots[i]
    return { x, y, scale, mirrored, side, poseId, edited: !!edit, framed: !!shot, done: !!doneAt }
  }, index)
/** Giữa người và một điểm trống trong khung vàng, theo điểm ảnh màn hình */
const places = async (page: Page, index = 0) => {
  const box = (await stage(page).boundingBox())!,
    at = await page.evaluate(
      async ({ i, ratio }) => {
        const [engine, db] = ['/src/ve/index.ts', '/src/data/db.ts'],
          ve = await import(/* @vite-ignore */ engine!),
          { getScene } = await import(/* @vite-ignore */ db!),
          scene = await getScene('mau'),
          spot = scene.shots[i],
          { width, height } = scene.photos[spot.photo],
          photo = { id: 'e2e', image: null, width, height, focal35: 26, horizon: 0.5, number: spot.photo + 1 },
          a = ve.spotArea(photo, spot, ratio),
          [x0, y0, x1, y1] = ve.visibleArea(photo, ratio),
          f = ve.shootLesson(photo, spot).facts.frame
        return { person: [a.left + a.width / 2, a.top + a.height * 0.45], corner: [(f.x + f.width * 0.9 - x0) / (x1 - x0), (f.y + f.height * 0.12 - y0) / (y1 - y0)] }
      },
      { i: index, ratio: box.width / box.height },
    ),
    px = ([x, y]: number[]): [number, number] => [box.x + x! * box.width, box.y + y! * box.height]
  return { person: px(at.person), corner: px(at.corner) }
}

test('trang đầu mở cảnh mẫu: đủ 5 thẻ, chọn thẻ thì đổi ảnh', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Chấm thử AI' })).toBeVisible()
  await page.getByRole('link', { name: 'Xem thử với cảnh mẫu' }).click()
  await expect(cards(page)).toHaveCount(5)
  await expect(cards(page).locator('b')).toHaveText(['Toàn thân', 'Cận mặt', 'Nửa người', 'Nửa người', 'Cảnh rộng'])
  await expect(cards(page).locator('span')).toHaveText(['Tấm 1', 'Tấm 1', 'Tấm 2', 'Tấm 2', 'Tấm 3'])
  await expect(page.locator('.results canvas[data-ready="1"]')).toHaveCount(5)
  for (const [i, title] of ['Đứng đút tay túi quần', 'Nhìn qua vai', 'Đứng xoay người, một tay đưa lên'].entries()) {
    await cards(page).nth(i).click()
    await expect(cards(page).nth(i)).toHaveAttribute('aria-pressed', 'true')
    await expect(page).toHaveURL(new RegExp(`cho=${i + 1}&hinh=canh`))
    if (i === 2) await expect(page.locator('h2')).toHaveText(title)
  }
  await cards(page).nth(4).click()
  await expect(stage(page)).toHaveAttribute('data-ready', '1')
  await expect(stage(page)).toHaveAttribute('aria-label', /^Chỗ 5\./)
  await button(page, 'Về trang Cảnh').click()
  await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
})

test('kéo người thì số bước tiến lùi đổi theo, tải lại vẫn ở chỗ mới, lời nhắc không hiện lại', async ({ page }) => {
  await open(page)
  const hint = page.getByText('Kéo người để đổi chỗ, chạm người để chỉnh dáng')
  await expect(hint).toBeVisible()
  const walk = async () => {
    await button(page, 'Cách chụp').click()
    const line = await steps(page).nth(1).innerText()
    await button(page, 'Chọn chỗ').click()
    await expect(stage(page)).toHaveAttribute('data-ready', '2')
    return line
  }
  const first = await walk()
  const before = await stored(page)
  let { person } = await places(page)
  await drag(page, person, [person[0] + 40, person[1] - 90])
  await expect(hint).toHaveCount(0)
  await expect.poll(async () => (await stored(page)).y).toBeLessThan(before.y - 0.05)
  const after = await stored(page)
  expect(after.scale).toBeLessThan(before.scale)
  const far = await walk()
  expect(far).toContain('Tiến')
  expect(far).not.toBe(first)
  person = (await places(page)).person
  await drag(page, person, [person[0], person[1] + 190])
  await expect.poll(async () => (await stored(page)).y).toBeGreaterThan(after.y + 0.05)
  expect(await walk()).not.toBe(far)
  const last = await stored(page)
  await page.reload()
  await expect(stage(page)).toHaveAttribute('data-ready', '2')
  expect(await stored(page)).toEqual(last)
  await expect(hint).toHaveCount(0)
})

test('kéo người lại sát máy thì bài đổi từ tiến sang lùi', async ({ page }) => {
  await open(page, 5)
  await button(page, 'Cách chụp').click()
  await expect(steps(page).nth(1)).toContainText(/Tiến \d+ bước/)
  await button(page, 'Chọn chỗ').click()
  await expect(stage(page)).toHaveAttribute('data-ready', '1')
  const { person } = await places(page, 4)
  await drag(page, person, [person[0], person[1] + 190])
  await button(page, 'Cách chụp').click()
  await expect(steps(page).nth(1)).toContainText(/Lùi \d+ bước/)
})

test('đổi dáng, dáng cần đồ thì nhắc, lật người', async ({ page }) => {
  await open(page)
  await button(page, 'Đổi dáng').click()
  const strip = page.getByRole('group', { name: 'Đổi dáng' })
  await expect(strip.getByRole('button')).toHaveCount(21)
  await strip.getByRole('button', { name: 'Ngồi ghế, bắt chéo chân' }).or(strip.getByRole('button').first()).first().click()
  await expect(page.getByText('Dáng này cần ghế. Kéo người tới đúng chỗ có ghế.')).toBeVisible()
  await expect.poll(async () => (await stored(page)).poseId).toBe('ngoi-ghe-bat-cheo')
  const title = await page.locator('h2').innerText()
  await button(page, 'Lật người').click()
  await expect.poll(async () => (await stored(page)).mirrored).toBe(true)
  await button(page, 'Tạo dáng').click()
  await expect(page.locator('h3')).toHaveText(title)
  await page.reload()
  await expect(page.locator('h3')).toHaveText(title)
  expect((await stored(page)).mirrored).toBe(true)
})

test('bài tạo dáng tự chạy tới bước cuối rồi dừng, xem lại từ đầu, đưa máy cho người chụp', async ({ page }) => {
  await open(page, 3)
  await button(page, 'Tạo dáng').click()
  await atStep(page, 'pose-0')
  await expect(button(page, 'Tạm dừng')).toBeVisible()
  await expect(steps(page)).toHaveCount(6)
  await expect(button(page, 'Xem lại từ đầu')).toBeVisible({ timeout: 60_000 })
  await atStep(page, 'pose-5')
  await expect(steps(page).nth(5)).toHaveAttribute('aria-current', 'step')
  await button(page, 'Xem lại từ đầu').click()
  await atStep(page, 'pose-0')
  await button(page, 'Đưa máy cho người chụp').click()
  await expect(button(page, 'Cách chụp')).toHaveAttribute('aria-pressed', 'true')
  await atStep(page, 'shoot-0')
  await expect(page.locator('.stage')).toBeInViewport({ ratio: 0.9 })
})

test('chạm trái phải, chạm dòng, chạm vạch, giữ, xoay, vuốt', async ({ page }) => {
  await open(page, 3)
  await lesson(page, 'Tạo dáng')
  const right = await onStage(page, 0.6, 0.4),
    left = await onStage(page, 0.2, 0.6)
  await page.mouse.click(...right)
  await atStep(page, 'pose-1')
  await page.mouse.click(...right)
  await atStep(page, 'pose-2')
  await page.mouse.click(...left)
  await atStep(page, 'pose-1')
  await steps(page).nth(4).click()
  await atStep(page, 'pose-4')
  await expect(say(page)).toContainText('Một tay đưa lên ngang vai')
  await expect(say(page).locator('.note')).toHaveText('Tay')
  await page.locator('.bars button').nth(2).click()
  await atStep(page, 'pose-2')

  // Xoay: 0,6 độ mỗi điểm ảnh, bài dừng lại ở đúng bước
  await drag(page, right, [right[0] - 100, right[1]])
  await expect(stage(page)).toHaveAttribute('data-angle', '60.0')
  await atStep(page, 'pose-2')
  await expect(button(page, 'Chạy tiếp')).toBeVisible()

  // Giữ tay thì đứng, lâu hơn cả một bước; nhả ra thì chạy tiếp
  await button(page, 'Chạy tiếp').click()
  await atStep(page, 'pose-3')
  await page.mouse.move(...right)
  await page.mouse.down()
  await page.waitForTimeout(4000)
  await atStep(page, 'pose-3')
  await page.mouse.up()
  await atStep(page, 'pose-3')
  await expect(button(page, 'Tạm dừng')).toBeVisible()
  await expect(stage(page)).toHaveAttribute('data-step', 'pose-4', { timeout: 6000 })

  // Bước canh vạch không xoay được: kéo ngang là đổi bước
  await lesson(page, 'Cách chụp')
  await steps(page).nth(3).click()
  await atStep(page, 'shoot-3')
  await drag(page, right, [right[0] - 90, right[1]])
  await atStep(page, 'shoot-4')
  await drag(page, left, [left[0] + 90, left[1]])
  await atStep(page, 'shoot-3')
  // Bước đứng đâu thì xoay sa bàn được: 0,35 độ mỗi điểm ảnh
  await steps(page).nth(1).click()
  await drag(page, right, [right[0] - 100, right[1]])
  await expect(stage(page)).toHaveAttribute('data-angle', '69.0')
  await atStep(page, 'shoot-1')
})

test('phím mũi tên và phím cách', async ({ page }) => {
  await open(page)
  await stage(page).focus()
  const before = await stored(page)
  await page.keyboard.press('ArrowRight')
  await expect.poll(async () => (await stored(page)).x).toBeCloseTo(before.x + 0.02, 5)
  await page.keyboard.press('ArrowUp')
  await expect.poll(async () => (await stored(page)).y).toBeCloseTo(before.y - 0.012, 5)

  await lesson(page, 'Tạo dáng')
  await stage(page).focus()
  await page.keyboard.press('ArrowRight')
  await atStep(page, 'pose-1')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowLeft')
  await atStep(page, 'pose-1')
  await page.keyboard.press('Shift+ArrowRight')
  await expect(stage(page)).toHaveAttribute('data-angle', '15.0')
  await page.keyboard.press('Space')
  await atStep(page, 'pose-2')
  await expect(button(page, 'Tạm dừng')).toBeVisible()
  await page.keyboard.press('Space')
  await expect(button(page, 'Chạy tiếp')).toBeVisible()
})

test('đặt người sang Trái thì bài soạn lại và vào thẳng bước canh vạch dọc bên trái', async ({ page }) => {
  await open(page)
  await lesson(page, 'Cách chụp')
  const sides = page.getByRole('group', { name: 'Đặt người ở' })
  await expect(sides.getByRole('button', { name: 'Giữa' })).toHaveAttribute('aria-pressed', 'true')
  await sides.getByRole('button', { name: 'Trái' }).click()
  await expect(sides.getByRole('button', { name: 'Trái' })).toHaveAttribute('aria-pressed', 'true')
  await expect(say(page)).toContainText('vạch dọc bên trái')
  await expect(page.locator('.steps button[aria-current]')).toContainText('vạch dọc bên trái')
  await expect(button(page, 'Chạy tiếp')).toBeVisible()
  await expect(page.locator('.facts')).toContainText('Giữa sân lát đá, quay về tường')
  await expect(page.locator('.facts')).toContainText('Nguồn sáng bên trái màn hình')
  await expect.poll(async () => (await stored(page)).side).toBe('trai')
})

test('mở hai màn chỉnh từ đủ bốn nơi', async ({ page }) => {
  await open(page)
  const pose = page.getByRole('dialog', { name: 'Chỉnh dáng' }),
    shoot = page.getByRole('dialog', { name: 'Chỉnh cách chụp' }),
    shut = async () => {
      await expect(dialog(page)).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(dialog(page)).toHaveCount(0)
    }
  const { person, corner } = await places(page)
  await page.mouse.click(...person)
  await expect(pose).toBeVisible()
  await expect(page).toHaveURL(/cho=1&hinh=canh&chinh=dang/)
  await shut()
  await page.mouse.click(...corner)
  await expect(shoot).toBeVisible()
  await shut()
  await button(page, 'Chỉnh dáng').click()
  await expect(pose).toBeVisible()
  await shut()
  await button(page, 'Chỉnh cách chụp').click()
  await expect(shoot).toBeVisible()
  await shut()
  await lesson(page, 'Tạo dáng')
  await button(page, 'Chỉnh dáng').click()
  await expect(pose).toBeVisible()
  await page.goBack()
  await expect(dialog(page)).toHaveCount(0)
  await expect(button(page, 'Tạo dáng')).toHaveAttribute('aria-pressed', 'true')
  await lesson(page, 'Cách chụp')
  await button(page, 'Chỉnh cách chụp').click()
  await expect(shoot).toBeVisible()
  await shut()
})

test('chỉnh dáng và khung: thẻ, hai bài đổi theo, tải lại vẫn còn, Về gốc thì hết', async ({ page }) => {
  await open(page)
  const card = cards(page).first(),
    // Trình duyệt thu nhỏ cùng một tấm ảnh mỗi lần có thể lệch vài mức màu: chỉ đếm điểm khác hẳn
    picture = () => card.locator('canvas').evaluate((c: HTMLCanvasElement) => [...c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data]),
    changed = async (from: number[]) => (await picture()).filter((v, i) => Math.abs(v - from[i]!) > 40).length
  await expect(page.locator('.results canvas[data-ready="1"]')).toHaveCount(5)
  const plain = await picture()

  await button(page, 'Chỉnh dáng').click()
  await still(page)
  await button(page, 'Tay').click()
  await button(page, 'Chống hông').click()
  await button(page, 'Xong').click()
  await expect(dialog(page)).toHaveCount(0)
  await expect(page.locator('h2')).toContainText(', đã chỉnh')
  await expect.poll(() => changed(plain)).toBeGreaterThan(500)

  await button(page, 'Chỉnh cách chụp').click()
  await still(page)
  await button(page, 'Cận mặt').click()
  await button(page, 'Xong').click()
  await expect(card.locator('b')).toHaveText('Cận mặt')

  const check = async () => {
    await lesson(page, 'Tạo dáng')
    await expect(steps(page).nth(4)).toContainText('chống hông')
    await lesson(page, 'Cách chụp')
    await expect(page.locator('h3').first()).toHaveText('Bố cục: cận mặt')
    await button(page, 'Chọn chỗ').click()
  }
  await check()
  await page.reload()
  await expect(stage(page)).toHaveAttribute('data-ready', '2')
  await expect(page.locator('h2')).toContainText(', đã chỉnh')
  await expect(card.locator('b')).toHaveText('Cận mặt')
  await check()

  for (const name of ['Chỉnh dáng', 'Chỉnh cách chụp']) {
    await button(page, name).click()
    await still(page)
    await page.getByRole('button', { name: /về như app gợi ý/ }).click()
    await button(page, 'Xong').click()
    await expect(dialog(page)).toHaveCount(0)
  }
  await expect(page.locator('h2')).not.toContainText('đã chỉnh')
  await expect(card.locator('b')).toHaveText('Toàn thân')
  await expect.poll(() => stored(page)).toMatchObject({ edited: false, framed: false })
  await expect.poll(() => changed(plain)).toBe(0)
})

test('chỉnh trong lúc xem bài: bài đứng lại, xong thì chạy lại từ đầu theo bản mới', async ({ page }) => {
  await open(page)
  await button(page, 'Tạo dáng').click()
  await steps(page).nth(2).click()
  await atStep(page, 'pose-2')
  await button(page, 'Chỉnh dáng').click()
  await still(page)
  await page.waitForTimeout(3500)
  await atStep(page, 'pose-2')
  await button(page, 'Tay').click()
  await button(page, 'Chống hông').click()
  await button(page, 'Xong').click()
  await atStep(page, 'pose-0')
  await expect(button(page, 'Tạm dừng')).toBeVisible()
  await expect(steps(page).nth(4)).toContainText('chống hông')
})

test('chụp xong thì về Chọn chỗ, thẻ có dấu tích và còn đó sau khi tải lại', async ({ page }) => {
  await open(page)
  await lesson(page, 'Cách chụp')
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(button(page, 'Chọn chỗ')).toHaveAttribute('aria-pressed', 'true')
  await expect(cards(page).first()).toHaveClass('shot')
  await page.reload()
  await expect(cards(page).first()).toHaveClass('shot')
  await expect(cards(page).nth(1)).not.toHaveClass('shot')
})

test('xóa cảnh phải hỏi lại', async ({ page }) => {
  await open(page)
  await button(page, 'Xóa cảnh').click()
  await button(page, 'Giữ lại').click()
  await expect(cards(page)).toHaveCount(5)
  await button(page, 'Xóa cảnh').click()
  await button(page, 'Xóa cảnh').click()
  await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
  await page.goto('/#/canh/khong-co')
  await expect(page.getByText('Không thấy cảnh này trong máy.')).toBeVisible()
  await button(page, 'Về trang Cảnh').click()
  await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
})

test('Giảm chuyển động: bài không tự chạy, mỗi bước hiện luôn hình cuối', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  await button(page, 'Tạo dáng').click()
  await atStep(page, 'pose-0')
  await expect(button(page, 'Chạy tiếp')).toBeVisible()
  const picture = () => stage(page).evaluate((c: HTMLCanvasElement) => c.toDataURL())
  await steps(page).nth(3).click()
  await atStep(page, 'pose-3')
  const now = await picture()
  await page.waitForTimeout(2500)
  expect(await picture()).toBe(now)
  await atStep(page, 'pose-3')
})

test('ba bề rộng: không tràn ngang, nút đủ cao, cả khi có thanh trạng thái và vạch dưới', async ({ page }) => {
  for (const [width, height] of [
    [360, 780],
    [390, 844],
    [430, 932],
  ] as const)
    for (const bars of [false, true]) {
      await page.setViewportSize({ width, height })
      await open(page)
      if (bars) await page.addStyleTag({ content: ':root{--top:59px;--bottom:34px}' })
      for (const view of ['Chọn chỗ', 'Tạo dáng', 'Cách chụp']) {
        await button(page, view).click()
        if (view === 'Chọn chỗ') await button(page, 'Đổi dáng').click()
        else await expect(steps(page).first()).toBeVisible()
        const where = `${view}, rộng ${width}${bars ? ', có thanh trạng thái' : ''}`
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), where).toBe(true)
        const wrong = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>('#root button')]
            .filter((e) => !e.closest('.results, .strip, .bars'))
            .filter((e) => {
              const r = e.getBoundingClientRect()
              return r.height < 43.5 || r.left < 0 || r.right > innerWidth || e.scrollWidth > e.clientWidth + 1
            })
            .map((e) => e.textContent || e.getAttribute('aria-label')),
        )
        expect(wrong, where).toEqual([])
        if (view === 'Chọn chỗ') {
          // Khung hình cắt phần thừa nên trang không tràn, chữ vẫn có thể bị cụt
          const hint = (await page.locator('.hint').boundingBox())!
          expect(hint.x + hint.width, where).toBeLessThanOrEqual(width - 9)
        }
      }
      if (bars) await expect.poll(async () => (await page.locator('.stage').boundingBox())?.y).toBeGreaterThanOrEqual(58)
    }
})

/** Đếm số lần bộ máy dựng lại hình người, việc nặng nhất khi vẽ. Hình nhỏ là bóng dưới chân, nhẹ nên không đếm */
const countBuilds = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { builds: number },
      p = CanvasRenderingContext2D.prototype,
      put = p.putImageData as (...a: unknown[]) => void
    w.builds = 0
    p.putImageData = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      if ((a[0] as ImageData).height > 200) w.builds++
      put.apply(this, a)
    } as typeof p.putImageData
  })
const builds = (page: Page) => page.evaluate(() => (window as unknown as { builds: number }).builds)

test('đang kéo người đi xa thì không dựng lại hình, nên không khựng', async ({ page }) => {
  await open(page)
  await expect(page.locator('.results canvas[data-ready="1"]')).toHaveCount(5)
  await countBuilds(page)
  const [x, y] = (await places(page)).person
  await drag(page, [x, y], [x + 110, y], false)
  expect(await builds(page)).toBe(0)
  await page.mouse.up()
  await expect.poll(() => builds(page)).toBeGreaterThan(0)
})

test('bước sau được dựng sẵn lúc hình đứng yên, nên qua bước không khựng', async ({ page }) => {
  test.setTimeout(180_000)
  await open(page, 3)
  await countBuilds(page)
  for (const [name, kind] of [['Tạo dáng', 'pose'], ['Cách chụp', 'shoot']] as const) {
    await lesson(page, name)
    for (let step = 1; step <= 5; step++) {
      // Chờ hình chạy xong và không còn gì để dựng trước
      let before = -1
      await expect
        .poll(
          async () => {
            const was = before
            before = await builds(page)
            return was === before
          },
          { intervals: [4000, 1000], timeout: 40_000 },
        )
        .toBe(true)
      await stage(page).press('ArrowRight')
      await atStep(page, `${kind}-${step}`)
      expect(await builds(page), `${name}, vào bước ${step}`).toBe(before)
    }
  }
})
