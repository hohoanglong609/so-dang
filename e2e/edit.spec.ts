// Chỉnh dáng và chỉnh cách chụp ngay trên hình, chạy trên trang thử #/thu/chinh.
import { expect, test, type Page } from '@playwright/test'

const watch = (page: Page) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  return errors
}
const open = async (page: Page) => {
  await page.goto('/#/thu/chinh')
  await page.waitForSelector('.stage canvas[data-ready="2"]')
}
/** Hình đã đứng yên và đã vẽ kỹ */
const still = (page: Page) => page.waitForSelector('.board canvas[data-state="fine"]')
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const tell = (page: Page) => page.locator('.panel .tell')
const drag = async (page: Page, from: [number, number], to: [number, number]) => {
  await page.mouse.move(...from)
  await page.mouse.down()
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(from[0] + ((to[0] - from[0]) * i) / 12, from[1] + ((to[1] - from[1]) * i) / 12)
    await page.waitForTimeout(16)
  }
  await page.mouse.up()
}
/** Chỗ người thứ i đang đứng và một điểm nằm trong khung vàng mà không có người, theo điểm ảnh màn hình */
async function places(page: Page, i: number) {
  const box = (await page.locator('.stage canvas').boundingBox())!,
    at = await page.evaluate(
      async ({ i, ratio }) => {
        const [engine, scene] = ['/src/ve/index.ts', '/src/data/sample-scene.ts'],
          ve = await import(/* @vite-ignore */ engine!),
          { sampleScene } = await import(/* @vite-ignore */ scene!),
          photo = { id: 'e2e', image: null, width: 1650, height: 2200, focal35: 26, horizon: 0.5, number: 1 },
          spot = sampleScene.shots[i].spot,
          a = ve.spotArea(photo, spot, ratio),
          [x0, y0, x1, y1] = ve.visibleArea(photo, ratio),
          f = ve.shootLesson(photo, spot).facts.frame
        return { person: [a.left + a.width / 2, a.top + a.height * 0.45], corner: [(f.x + f.width * 0.9 - x0) / (x1 - x0), (f.y + f.height * 0.12 - y0) / (y1 - y0)] }
      },
      { i, ratio: box.width / box.height },
    )
  const px = ([x, y]: number[]): [number, number] => [box.x + x! * box.width, box.y + y! * box.height]
  return { person: px(at.person), corner: px(at.corner) }
}

test('chỉnh dáng: chọn kiểu, kéo, xoay, hoàn tác, bài tạo dáng đổi theo', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await button(page, 'Chỉnh dáng').click()
  await expect(page.getByRole('dialog', { name: 'Chỉnh dáng' })).toBeVisible()
  await still(page)
  await expect(button(page, 'Hoàn tác')).toBeDisabled()

  await button(page, 'Tay').click()
  await button(page, 'Chống hông').click()
  await expect(tell(page)).toContainText('chống hông')
  await expect(button(page, 'Chống hông')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Hoàn tác').click()
  await expect(tell(page)).not.toContainText('chống hông')
  await button(page, 'Làm lại').click()
  await expect(tell(page)).toContainText('chống hông')
  await still(page)

  // Kéo ngay trên người: chạm giữa ngực rồi đưa sang bên thì vai nghiêng theo
  const b = (await page.locator('.board canvas').boundingBox())!
  await drag(page, [b.x + b.width * 0.525, b.y + b.height * 0.265], [b.x + b.width * 0.525 + 60, b.y + b.height * 0.28])
  await still(page)
  await expect(button(page, 'Thân')).toHaveAttribute('aria-pressed', 'true')

  await button(page, 'Xoay 3D').click()
  await still(page)
  await drag(page, [b.x + 30, b.y + b.height * 0.7], [b.x + 130, b.y + b.height * 0.76])
  await button(page, 'Giữ hướng này').click()
  await expect(button(page, 'Trong ảnh')).toHaveAttribute('aria-pressed', 'true')
  await still(page)

  await page.getByRole('slider').focus()
  await page.keyboard.press('ArrowRight')
  await still(page)
  await button(page, 'Xong').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(button(page, 'Chỗ 1 (đã chỉnh)')).toBeVisible()

  await button(page, 'Tạo dáng').click()
  const stage = page.locator('.stage canvas'),
    s = (await stage.boundingBox())!
  for (let i = 0; i < 4; i++) await page.mouse.click(s.x + s.width * 0.8, s.y + s.height * 0.4)
  await expect(page.locator('.caption')).toContainText('chống hông')
  expect(errors).toEqual([])
})

test('chỉnh cách chụp: kéo khung, đổi nút, đứng xa gần, bài cách chụp đổi theo', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await button(page, 'Chỉnh cách chụp').click()
  await still(page)
  const first = await tell(page).innerText(),
    b = (await page.locator('.board canvas').boundingBox())!,
    // Từ giữa khung tới vạch một phần ba là một phần sáu bề rộng khung. Khung dọc 3:4, cao bằng sân trừ hai hàng nút
    third = ((b.height - 122) * 0.75) / 6
  await drag(page, [b.x + b.width * 0.5, b.y + b.height * 0.5], [b.x + b.width * 0.5 - third, b.y + b.height * 0.5])
  await still(page)
  await expect(button(page, 'Trái')).toHaveAttribute('aria-pressed', 'true')
  await expect(tell(page)).toContainText('vạch dọc bên trái')

  await button(page, 'Nửa người').click()
  await expect(button(page, 'Nửa người')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Ngang').click()
  await button(page, 'Phải').click()
  await expect(button(page, 'Phải')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Mắt').click()
  await expect(tell(page)).toContainText('ngang mắt')
  await button(page, '3x').click()
  await expect(tell(page)).toContainText('bấm 3x')

  await button(page, 'Chỗ đứng').click()
  await still(page)
  const before = await tell(page).innerText()
  await button(page, 'Lùi 1 bước').click()
  await expect(tell(page)).not.toHaveText(before)
  await still(page)
  await button(page, 'Khung ngắm').click()
  await page.getByRole('button', { name: /về như app gợi ý/ }).click()
  await still(page)
  expect(((await tell(page).innerText()).split('.')[0] ?? '').trim()).toBe((first.split('.')[0] ?? '').trim())

  await button(page, 'Cận mặt').click()
  await button(page, 'Xong').click()
  await expect(button(page, 'Chỗ 1 (đã chỉnh)')).toBeVisible()
  await button(page, 'Cách chụp').click()
  await expect(page.locator('.caption')).not.toBeEmpty()
  expect(errors).toEqual([])
})

test('chạm người, chạm khung vàng, kéo người, phím tắt', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  const { person, corner } = await places(page, 0)
  await page.mouse.click(...person)
  await expect(page.getByRole('dialog', { name: 'Chỉnh dáng' })).toBeVisible()
  await still(page)
  await button(page, 'Hủy').click()
  // Nút nằm sau màn chỉnh thì Playwright vẫn coi là thấy: phải đợi chính màn chỉnh đóng, không thì cú chạm dưới đây rơi vào nó
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.mouse.click(...corner)
  await expect(page.getByRole('dialog', { name: 'Chỉnh cách chụp' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await drag(page, person, [person[0] + 70, person[1] - 8])
  await page.mouse.click(person[0] + 70, person[1] - 8)
  await expect(page.getByRole('dialog', { name: 'Chỉnh dáng' })).toBeVisible()
  await page.keyboard.press('Escape')
  // Đóng là lùi một bước, trình duyệt làm sau đó một nhịp. Enter bấm trước lúc ấy thì màn chỉnh còn đang mở, không mở thêm được
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.locator('.stage canvas').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: 'Chỉnh dáng' })).toBeVisible()
  expect(errors).toEqual([])
})

test('lỡ tay không mất phần đã chỉnh', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  const edited = button(page, 'Chỗ 1 (đã chỉnh)'),
    dialog = page.getByRole('dialog')
  // Hủy phải chạm hai lần
  await button(page, 'Chỉnh dáng').click()
  await button(page, 'Lật qua gương').click()
  await still(page)
  await button(page, 'Hủy').click()
  await expect(dialog).toBeVisible()
  await page.getByRole('button', { name: 'Chạm lần nữa để bỏ phần vừa chỉnh' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(edited).toHaveCount(0)
  // Nút lùi đóng màn chỉnh và giữ lại phần đã chỉnh, vẫn ở trong cảnh
  await button(page, 'Chỉnh dáng').click()
  await button(page, 'Tay').click()
  await button(page, 'Chống hông').click()
  await still(page)
  await page.goBack()
  await expect(dialog).toHaveCount(0)
  await expect(edited).toBeVisible()
  // Mở lại thì vẫn là dáng đã chỉnh, "Về gốc" trả lại như app gợi ý
  await button(page, 'Chỉnh dáng').click()
  await page.getByRole('button', { name: /về như app gợi ý/ }).click()
  await button(page, 'Xong').click()
  await expect(dialog).toHaveCount(0)
  await expect(edited).toHaveCount(0)
  expect(errors).toEqual([])
})

test('ba bề rộng: đủ nút, không tràn, nút đủ cao', async ({ page }) => {
  for (const [width, height] of [
    [360, 640],
    [390, 844],
    [430, 932],
  ] as const) {
    await page.setViewportSize({ width, height })
    await open(page)
    for (const [name, other] of [
      ['Chỉnh dáng', 'Xoay 3D'],
      ['Chỉnh cách chụp', 'Chỗ đứng'],
    ] as const) {
      await button(page, name).click()
      await still(page)
      for (const step of ['đầu', 'sau']) {
        if (step === 'sau') await button(page, other).click()
        const wrong = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>('.editor button')]
            .filter((e) => !e.closest('.chips'))
            .filter((e) => {
              const r = e.getBoundingClientRect()
              return r.height < 42 || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight || e.scrollWidth > e.clientWidth + 1
            })
            .map((e) => e.textContent || e.getAttribute('aria-label')),
        )
        expect(wrong, `${name}, ${step}, rộng ${width}`).toEqual([])
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      }
      await button(page, 'Hủy').click()
    }
  }
})
