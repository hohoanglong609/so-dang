// Màn cảnh trên cảnh mẫu: chọn chỗ, hai bài chạy từng bước, chỉnh rồi tải lại vẫn còn.
import { expect, type Page } from '@playwright/test'
import { atStep, button, cards, CROPPED, dialog, drag, lesson, lowest, onStage, open, places, reach, ready, say, stage, steps, still, stored, test } from './scene-page'

test('trang đầu mở cảnh mẫu: đủ 5 thẻ, chọn thẻ thì đổi ảnh', async ({ page }) => {
  await page.goto('/')
  await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
  await page.getByRole('link', { name: 'Xem thử với cảnh mẫu' }).click()
  await expect(cards(page)).toHaveCount(5)
  await expect(cards(page).locator('b')).toHaveText(['Toàn thân', 'Cận mặt', 'Nửa người', 'Nửa người', 'Cảnh rộng'])
  await expect(cards(page).locator('span')).toHaveText(['Tấm 1', 'Tấm 1', 'Tấm 2', 'Tấm 2', 'Tấm 3'])
  await expect(page.locator('.results canvas[data-ready="1"]')).toHaveCount(5)
  for (const [i, title] of ['Đứng thả lỏng, tay đút túi', 'Nhìn qua vai', 'Đứng xoay người, một tay đưa lên', 'Ngồi bậc thềm, chống cằm', 'Đứng ngửa mặt giữa cảnh rộng'].entries()) {
    await cards(page).nth(i).click()
    await expect(cards(page).nth(i)).toHaveAttribute('aria-pressed', 'true')
    await expect(page).toHaveURL(new RegExp(`cho=${i + 1}&hinh=canh`))
    await expect(page.locator('h2')).toHaveText(title)
  }
  await ready(page, 1)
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
    await ready(page)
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
  await ready(page)
  expect(await stored(page)).toEqual(last)
  await expect(hint).toHaveCount(0)
})

test('kéo người ra ngoài mép thì người dừng ở mép: chân còn trên hình, thân còn thấy', async ({ page }) => {
  await page.setViewportSize(CROPPED)
  await open(page)
  const at = (await stage(page).boundingBox())!,
    before = await stored(page)
  await drag(page, (await places(page)).person, [1, at.y + at.height + 160])
  await expect.poll(async () => (await stored(page)).x).toBeLessThan(before.x - 0.1)
  const { x } = await stored(page)
  expect(x).toBeGreaterThan(0.05)
  expect(x).toBeLessThan(0.2)
  expect(await lowest(page)).toBeGreaterThan(0.95)
  expect(await lowest(page)).toBeLessThan(1.005)
  // Đã ở mép thì kéo ngược lại là đi được ngay
  await ready(page)
  await drag(page, (await places(page)).person, [at.x + at.width / 2, at.y + at.height * 0.6])
  await expect.poll(async () => (await stored(page)).x).toBeGreaterThan(0.35)
})

test('đang đứng ở góc hình mà đổi dáng, lật người: người vào vừa đủ, chân không ra ngoài. Đang nằm gọn thì đứng yên', async ({ page }) => {
  await page.setViewportSize(CROPPED)
  await open(page)
  const strip = page.getByRole('group', { name: 'Đổi dáng' }),
    change = async (name: string, poseId: string) => {
      await strip.getByRole('button', { name }).click()
      await expect.poll(async () => (await stored(page)).poseId).toBe(poseId)
    },
    fits = async (what: string) => {
      const { left, right, low } = await reach(page)
      expect(left, what).toBeGreaterThan(-0.005)
      expect(right, what).toBeLessThan(1.005)
      expect(low, what).toBeLessThan(1.005)
    }
  await button(page, 'Đổi dáng').click()
  // Còn xa mép: chỉ đổi dáng, không nhích
  const first = await stored(page)
  await change('Nhìn qua vai', 'nhin-qua-vai')
  expect(await stored(page)).toMatchObject({ x: first.x, y: first.y, scale: first.scale })

  await page.evaluate(() => scrollTo(0, 0))
  await ready(page)
  const at = (await stage(page).boundingBox())!
  await drag(page, (await places(page)).person, [1, at.y + at.height + 160])
  await expect.poll(async () => (await stored(page)).x).toBeLessThan(first.x - 0.1)
  const edge = await stored(page)
  // Hai chân duỗi ra trước và sang một bên, chiếm chỗ hơn hẳn người đứng
  await change('Ngồi bậc thềm, duỗi một chân', 'ngoi-bac-thang-duoi-chan')
  await fits('đổi dáng')
  const seated = await stored(page)
  expect(seated.y).toBeLessThan(edge.y)
  await button(page, 'Lật người').click()
  await expect.poll(async () => (await stored(page)).mirrored).toBe(true)
  await fits('lật người')
  expect((await stored(page)).x).toBeGreaterThan(seated.x + 0.01)
})

test('chỉnh cho chân thò ra ngoài hình thì bấm Xong là người vào vừa đủ. Cảnh cũ có người ở ngoài mép: xem qua, mở màn chỉnh rồi thôi thì người đứng yên', async ({ page }) => {
  await page.setViewportSize(CROPPED)
  await open(page)
  const at = (await stage(page).boundingBox())!
  await drag(page, (await places(page)).person, [at.x + at.width / 2, at.y + at.height + 160])
  await expect.poll(async () => (await reach(page)).low).toBeGreaterThan(0.95)
  const edge = await stored(page)
  await button(page, 'Chỉnh dáng').click()
  await button(page, 'Chân').click()
  await dialog(page).getByRole('button', { name: 'Bước tới' }).click()
  await button(page, 'Xong').click()
  await expect.poll(async () => (await stored(page)).edited).toBe(true)
  expect((await reach(page)).low).toBeLessThan(1.005)
  expect((await stored(page)).y).toBeLessThan(edge.y - 0.005)

  const old = { x: 0.03, y: 1.08, scale: 0.38 }
  await page.evaluate(async (old) => {
    const path = '/src/data/db.ts',
      { getScene, updateShot } = await import(/* @vite-ignore */ path)
    await updateShot('mau', (await getScene('mau')).shots[0].id, { ...old, edit: null })
  }, old)
  await page.reload()
  await ready(page)
  for (const view of ['Tạo dáng', 'Cách chụp', 'Chọn chỗ']) await button(page, view).click()
  await ready(page)
  for (const how of ['Xong', 'Hủy']) {
    await button(page, 'Chỉnh dáng').click()
    await button(page, how).click()
    await expect(dialog(page)).toHaveCount(0)
  }
  expect(await stored(page)).toMatchObject(old)
})

test('dời người bằng nhiều lần kéo ngắn: xa chỗ AI đặt rồi thì lời AI viết cho chỗ cũ cũng hết', async ({ page }) => {
  await open(page)
  const why = page.getByText('Tường vàng trống làm nền, nắng xiên một bên.'),
    nudge = async (times: number, dx: number) => {
      for (let i = 0; i < times; i++) {
        const { x } = await stored(page),
          { person } = await places(page)
        await drag(page, person, [person[0] + dx, person[1]])
        await expect.poll(async () => Math.abs((await stored(page)).x - x)).toBeGreaterThan(0.02)
        await ready(page)
      }
    }
  await expect(why).toBeVisible()
  // Nhích đi rồi nhích về: vẫn quanh chỗ cũ
  await nudge(1, 22)
  await nudge(1, -22)
  await expect(why).toBeVisible()
  await nudge(4, 34)
  await expect(why).toHaveCount(0)
  await page.reload()
  await ready(page)
  await expect(why).toHaveCount(0)
})

test('câu nhắc kéo người không che chân: chân ở phần dưới hình thì câu lên đầu hình, cạnh nút lùi', async ({ page }) => {
  await open(page)
  const hint = page.locator('.hint'),
    middle = async () => {
      const at = (await stage(page).boundingBox())!
      return at.y + at.height / 2
    },
    box = (await hint.boundingBox())!,
    back = (await page.locator('.stage .leave').boundingBox())!
  expect(box.y + box.height).toBeLessThan(await middle())
  expect(box.x).toBeGreaterThanOrEqual(back.x + back.width)
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width - 8)
  // Người đứng xa, chân ở giữa hình: câu nằm dưới như cũ
  await page.goto('/#/canh/mau-sau?cho=2&hinh=canh')
  await ready(page)
  expect((await hint.boundingBox())!.y).toBeGreaterThan(await middle())
})

test('kéo người lại sát máy thì bài đổi từ tiến sang lùi', async ({ page }) => {
  await open(page)
  // Dáng lấy khung rộng: người đứng sát mép dưới tấm ảnh là máy đã quá gần
  await button(page, 'Đổi dáng').click()
  await page.getByRole('group', { name: 'Đổi dáng' }).getByRole('button', { name: 'Bước đi, nhìn sang bên' }).click()
  await page.evaluate(() => scrollTo(0, 0))
  await ready(page)
  let { person } = await places(page)
  await drag(page, person, [person[0], person[1] - 90])
  await button(page, 'Cách chụp').click()
  await expect(steps(page).nth(1)).toContainText(/Tiến \d+ bước/)
  await button(page, 'Chọn chỗ').click()
  await ready(page)
  person = (await places(page)).person
  await drag(page, person, [person[0], person[1] + 250])
  await button(page, 'Cách chụp').click()
  await expect(steps(page).nth(1)).toContainText(/Lùi \d+ bước/)
})

test('đổi dáng, dáng cần đồ thì nhắc, lật người', async ({ page }) => {
  await open(page)
  await button(page, 'Đổi dáng').click()
  const strip = page.getByRole('group', { name: 'Đổi dáng' })
  await expect(strip.getByRole('button')).toHaveCount(21)
  await strip.getByRole('button', { name: 'Ngồi ghế, bắt chéo chân' }).or(strip.getByRole('button').first()).first().click()
  await expect(page.getByText('Dáng này cần ghế. Chỗ này có ghế thì kéo người tới, không thì đổi dáng.')).toBeVisible()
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
  await ready(page)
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
  // Dấu hiện ngay, ghi xuống máy xong sau chừng 0,1 giây: tải lại trước lúc đó là bài thử tự làm mất
  await expect.poll(async () => (await stored(page)).done).toBe(true)
  await page.reload()
  await expect(cards(page).first()).toHaveClass('shot')
  await expect(cards(page).nth(1)).not.toHaveClass('shot')
})

test('xóa cảnh phải hỏi lại', async ({ page }) => {
  await open(page)
  await button(page, 'Xóa cảnh').click()
  await expect(page.getByText('Xóa cảnh này cùng các chỗ đã chỉnh? Ảnh gốc vẫn nằm trong thư viện ảnh của iPhone.', { exact: true })).toBeVisible()
  await button(page, 'Giữ lại').click()
  await expect(cards(page)).toHaveCount(5)
  await button(page, 'Xóa cảnh').click()
  await button(page, 'Xóa cảnh').click()
  await expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible()
  // Xóa rồi mở lại thì dựng lại được cả năm chỗ
  await page.getByRole('link', { name: 'Xem thử với cảnh mẫu' }).click()
  await ready(page)
  await expect(cards(page)).toHaveCount(5)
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

test('câu nhắc về cỡ người và về đứng quá gần: hiện đúng lúc, làm theo là hết', async ({ page }) => {
  await open(page, 5)
  await page.evaluate(async () => {
    const path = '/src/data/db.ts',
      { getScene, updateShot } = await import(/* @vite-ignore */ path)
    await updateShot('mau', (await getScene('mau')).shots[4].id, { doubtful: true })
  })
  await page.reload()
  await ready(page, 1)
  const unsure = page.getByText('Cỡ người chỗ này có thể chưa đúng, chụm hai ngón để chỉnh'),
    near = page.getByText('Đứng quá gần, mặt dễ méo, tăng zoom lên.')
  await expect(unsure).toBeVisible()
  // Đổi dáng, lật người không đổi cỡ nên câu còn nguyên. Tự tay kéo thì hết
  await button(page, 'Lật người').click()
  await expect(unsure).toBeVisible()
  // Màn thấp thì cú bấm trên đã cuộn trang xuống
  await page.evaluate(() => scrollTo(0, 0))
  const { person } = await places(page, 4)
  await drag(page, person, [person[0] + 20, person[1]])
  await expect(unsure).toHaveCount(0)

  await button(page, 'Chỉnh cách chụp').click()
  await button(page, 'Cận mặt').click()
  await button(page, '1x').click()
  await button(page, 'Xong').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await button(page, 'Cách chụp').click()
  await expect(near).toBeVisible()
  await button(page, 'Chọn chỗ').click()
  await button(page, 'Chỉnh cách chụp').click()
  await button(page, '3x').click()
  await button(page, 'Xong').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await button(page, 'Cách chụp').click()
  await expect(page.locator('dl')).toBeVisible()
  await expect(near).toHaveCount(0)
})
