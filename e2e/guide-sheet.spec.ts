// Thử màn xem trước tờ hướng dẫn gửi người chụp (phiếu 3-2).
import { mkdirSync, writeFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { atStep, button, dialog, steps, still, test } from './scene-page'

test('mở tờ hướng dẫn từ bài Cách chụp, vẽ xong 1080 px, đóng lại không còn dialog', async ({ page }, testInfo) => {
  await page.goto('/#/canh/mau?cho=3&hinh=chup')
  await atStep(page, 'shoot-0')

  const start = Date.now()
  await button(page, 'Gửi bài này cho người chụp').click()

  const sheet = page.getByRole('dialog', { name: 'Tờ hướng dẫn' })
  await expect(sheet).toBeVisible()

  const send = sheet.getByRole('button', { name: /^(Gửi|Lưu ảnh)$/ })
  await expect(send).toBeEnabled({ timeout: 60_000 })
  const elapsedMs = Date.now() - start

  const img = sheet.getByAltText('Tờ hướng dẫn')
  await expect(img).toBeVisible()
  const size = await img.evaluate(async (el: HTMLImageElement) => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    return { width: el.naturalWidth, height: el.naturalHeight }
  })
  expect(size.width).toBe(1080)
  expect(size.height).toBeGreaterThan(2000)

  console.log(`[guide-sheet] ${testInfo.project.name}: ${size.width}x${size.height} px, ${elapsedMs} ms`)

  if (process.env.CHUP_MAN === '1' && testInfo.project.name === 'chromium') {
    mkdirSync('bao-cao/dot-3/man', { recursive: true })
    const base64 = await img.evaluate(async (el: HTMLImageElement) => {
      const buf = new Uint8Array(await (await fetch(el.src)).arrayBuffer())
      let s = ''
      for (let i = 0; i < buf.length; i += 0x8000) {
        s += String.fromCharCode(...buf.subarray(i, i + 0x8000))
      }
      return btoa(s)
    })
    writeFileSync('bao-cao/dot-3/man/3-2-to-cho-thuong.jpg', Buffer.from(base64, 'base64'))
    await page.screenshot({ path: 'bao-cao/dot-3/man/3-2-xem-truoc.jpg', type: 'jpeg' })
  }

  await sheet.getByRole('button', { name: 'Đóng', exact: true }).click()
  await expect(sheet).toHaveCount(0)
})

test('mở rồi đóng ngay khi chưa vẽ xong ba lần liền: không lỗi bảng điều khiển', async ({ page }) => {
  await page.goto('/#/canh/mau?cho=3&hinh=chup')
  await atStep(page, 'shoot-0')

  const sheet = page.getByRole('dialog', { name: 'Tờ hướng dẫn' })
  for (let i = 0; i < 3; i++) {
    await button(page, 'Gửi bài này cho người chụp').click()
    await expect(sheet).toBeVisible()
    await sheet.getByRole('button', { name: 'Đóng', exact: true }).click()
    await expect(sheet).toHaveCount(0)
  }
})

type ShareRecord = {
  files: { name: string; type: string }[]
}

async function openReadySheet(page: import('@playwright/test').Page) {
  await page.goto('/#/canh/mau?cho=3&hinh=chup')
  await atStep(page, 'shoot-0')
  await button(page, 'Gửi bài này cho người chụp').click()
  const sheet = page.getByRole('dialog', { name: 'Tờ hướng dẫn' })
  await expect(sheet).toBeVisible()
  const action = sheet.locator('.sheet-foot button')
  await expect(action).toBeEnabled({ timeout: 60_000 })
  return { sheet, action }
}

test('có navigator.share và canShare true: bấm Gửi gọi share đúng 1 lần với file JPEG', async ({ page }) => {
  await page.addInitScript(() => {
    const calls: { files: { name: string; type: string }[] }[] = []
    ;(window as unknown as { __shareCalls: typeof calls }).__shareCalls = calls
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => true,
    })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: (data: ShareData) => {
        calls.push({
          files: (data.files ?? []).map((f) => ({ name: f.name, type: f.type })),
        })
        return Promise.resolve()
      },
    })
  })

  const { action } = await openReadySheet(page)
  await expect(action).toHaveText('Gửi')
  await action.click()

  const calls = await page.evaluate(
    () => (window as unknown as { __shareCalls: ShareRecord[] }).__shareCalls,
  )
  expect(calls).toHaveLength(1)
  expect(calls[0]?.files).toHaveLength(1)
  expect(calls[0]?.files[0]).toEqual({ type: 'image/jpeg', name: 'so-dang-cho-3.jpg' })
})

test('share trả AbortError: không hiện cảnh báo và nút vẫn là Gửi', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => true,
    })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: () => Promise.reject(new DOMException('', 'AbortError')),
    })
  })

  const { sheet, action } = await openReadySheet(page)
  await expect(action).toHaveText('Gửi')
  await action.click()
  await page.waitForTimeout(100)

  await expect(sheet.locator('.warn')).toHaveCount(0)
  await expect(action).toHaveText('Gửi')
})

test('share trả lỗi khác: chuyển sang Lưu ảnh và hiện câu báo', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => true,
    })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: () => Promise.reject(new Error('share failed')),
    })
  })

  const { sheet, action } = await openReadySheet(page)
  await expect(action).toHaveText('Gửi')
  await action.click()

  await expect(action).toHaveText('Lưu ảnh')
  await expect(sheet.locator('.warn')).toContainText('Không mở được bảng chia sẻ')
})

test('canShare trả false: nút là Lưu ảnh và bấm tải xuống đúng tên file', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => false,
    })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: () => Promise.resolve(),
    })
  })

  const { action } = await openReadySheet(page)
  await expect(action).toHaveText('Lưu ảnh')

  const downloadPromise = page.waitForEvent('download')
  await action.click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('so-dang-cho-3.jpg')
})

test('không có navigator.share: nút là Lưu ảnh', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => true,
    })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: undefined,
    })
  })

  const { action } = await openReadySheet(page)
  await expect(action).toHaveText('Lưu ảnh')
})

test('bấm Gửi hai lần cách 50 ms khi chưa xong: chỉ gọi share 1 lần', async ({ page }) => {
  await page.addInitScript(() => {
    let count = 0
    ;(window as unknown as { __shareCount: () => number }).__shareCount = () => count
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => true,
    })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: () => {
        count += 1
        return new Promise<void>((done) => setTimeout(done, 400))
      },
    })
  })

  const { action } = await openReadySheet(page)
  await expect(action).toHaveText('Gửi')
  await action.click()
  await page.waitForTimeout(50)
  await action.click()

  const count = await page.evaluate(() =>
    (window as unknown as { __shareCount: () => number }).__shareCount(),
  )
  expect(count).toBe(1)
})

test('thư viện ba-nguoi-ngoi-so-le: không có tấm tổng quát, 1080 px, cao 2000..3100', async ({ page }, testInfo) => {
  await page.goto('/#/dang/ba-nguoi-ngoi-so-le?hinh=chup')
  await atStep(page, 'shoot-0')

  const start = Date.now()
  await button(page, 'Gửi bài này cho người chụp').click()

  const sheet = page.getByRole('dialog', { name: 'Tờ hướng dẫn' })
  await expect(sheet).toBeVisible()

  const send = sheet.getByRole('button', { name: /^(Gửi|Lưu ảnh)$/ })
  await expect(send).toBeEnabled({ timeout: 60_000 })
  const elapsedMs = Date.now() - start

  const img = sheet.getByAltText('Tờ hướng dẫn')
  await expect(img).toBeVisible()
  const size = await img.evaluate(async (el: HTMLImageElement) => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    return { width: el.naturalWidth, height: el.naturalHeight }
  })
  expect(size.width).toBe(1080)
  expect(size.height).toBeGreaterThan(2000)
  expect(size.height).toBeLessThan(3100)

  console.log(`[guide-sheet] ba-nguoi-ngoi-so-le ${testInfo.project.name}: ${size.width}x${size.height} px, ${elapsedMs} ms`)

  if (process.env.CHUP_MAN === '1' && testInfo.project.name === 'chromium') {
    mkdirSync('bao-cao/dot-3/man', { recursive: true })
    const base64 = await img.evaluate(async (el: HTMLImageElement) => {
      const buf = new Uint8Array(await (await fetch(el.src)).arrayBuffer())
      let s = ''
      for (let i = 0; i < buf.length; i += 0x8000) {
        s += String.fromCharCode(...buf.subarray(i, i + 0x8000))
      }
      return btoa(s)
    })
    writeFileSync('bao-cao/dot-3/man/3-2-to-ba-nguoi.jpg', Buffer.from(base64, 'base64'))
  }

  await sheet.getByRole('button', { name: 'Đóng', exact: true }).click()
  await expect(sheet).toHaveCount(0)
})

test('thư viện ba-nguoi-ngoi-so-le: canShare trả false thì tải xuống đúng tên file', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => false,
    })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: () => Promise.resolve(),
    })
  })

  await page.goto('/#/dang/ba-nguoi-ngoi-so-le?hinh=chup')
  await atStep(page, 'shoot-0')
  await button(page, 'Gửi bài này cho người chụp').click()

  const sheet = page.getByRole('dialog', { name: 'Tờ hướng dẫn' })
  await expect(sheet).toBeVisible()
  const action = sheet.locator('.sheet-foot button')
  await expect(action).toBeEnabled({ timeout: 60_000 })
  await expect(action).toHaveText('Lưu ảnh')

  const downloadPromise = page.waitForEvent('download')
  await action.click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('so-dang-ba-nguoi-ngoi-so-le.jpg')
})

test('mở từ Chọn nhanh vào một dáng, sang Cách chụp: mở được tờ hướng dẫn', async ({ page }) => {
  await page.goto('/#/chon-nhanh?noi=bien&dua=khong&nguoi=1')
  const picked = page.locator('.picked li')
  await expect(picked.locator('img')).toHaveCount(3)
  await picked.first().getByRole('link').click()
  await button(page, 'Cách chụp').click()
  await atStep(page, 'shoot-0')

  await button(page, 'Gửi bài này cho người chụp').click()
  const sheet = page.getByRole('dialog', { name: 'Tờ hướng dẫn' })
  await expect(sheet).toBeVisible()
  const send = sheet.getByRole('button', { name: /^(Gửi|Lưu ảnh)$/ })
  await expect(send).toBeEnabled({ timeout: 60_000 })

  const img = sheet.getByAltText('Tờ hướng dẫn')
  await expect(img).toBeVisible()
  const width = await img.evaluate(async (el: HTMLImageElement) => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    return el.naturalWidth
  })
  expect(width).toBe(1080)

  await sheet.getByRole('button', { name: 'Đóng', exact: true }).click()
  await expect(sheet).toHaveCount(0)
})

async function openAndCheckSheet(page: Page, savePath?: string) {
  const stepCount = await steps(page).count()
  const start = Date.now()
  await button(page, 'Gửi bài này cho người chụp').click()

  const sheet = page.getByRole('dialog', { name: 'Tờ hướng dẫn' })
  await expect(sheet).toBeVisible()
  const send = sheet.getByRole('button', { name: /^(Gửi|Lưu ảnh)$/ })
  await expect(send).toBeEnabled({ timeout: 60_000 })
  const elapsedMs = Date.now() - start

  const img = sheet.getByAltText('Tờ hướng dẫn')
  await expect(img).toBeVisible()
  const size = await img.evaluate(async (el: HTMLImageElement) => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    return { width: el.naturalWidth, height: el.naturalHeight }
  })
  expect(size.width).toBe(1080)
  expect(size.height).toBeGreaterThan(2000)

  const dataCells = await img.getAttribute('data-cells')
  expect(Number(dataCells)).toBe(stepCount)

  if (savePath) {
    mkdirSync('bao-cao/dot-3/man', { recursive: true })
    const base64 = await img.evaluate(async (el: HTMLImageElement) => {
      const buf = new Uint8Array(await (await fetch(el.src)).arrayBuffer())
      let s = ''
      for (let i = 0; i < buf.length; i += 0x8000) {
        s += String.fromCharCode(...buf.subarray(i, i + 0x8000))
      }
      return btoa(s)
    })
    writeFileSync(savePath, Buffer.from(base64, 'base64'))
  }

  return { sheet, size, stepCount, elapsedMs }
}

test('cảnh có chiều sâu: data-cells bằng số bước của bài đang chạy', async ({ page }, testInfo) => {
  await page.goto('/#/canh/mau-sau?cho=1&hinh=chup')
  await atStep(page, 'shoot-0')

  const savePath =
    process.env.CHUP_MAN === '1' && testInfo.project.name === 'chromium'
      ? 'bao-cao/dot-3/man/3-2-to-chieu-sau.jpg'
      : undefined
  const { sheet, size, stepCount, elapsedMs } = await openAndCheckSheet(page, savePath)
  console.log(`[guide-sheet] mau-sau cho=1 ${testInfo.project.name}: ${size.width}x${size.height} px, ${stepCount} ô, ${elapsedMs} ms`)

  await sheet.getByRole('button', { name: 'Đóng', exact: true }).click()
  await expect(sheet).toHaveCount(0)
})

test('cảnh có chiều sâu, chọn Chụp thường rồi mở tờ: data-cells bằng số bước bài Chụp thường', async ({ page }) => {
  await page.goto('/#/canh/mau-sau?cho=1&hinh=chup')
  await atStep(page, 'shoot-0')
  const heading = page.getByRole('heading', { name: /^Bố cục: / })
  const deepTitle = await heading.innerText()
  const deepTexts = await steps(page).allInnerTexts()

  await button(page, 'Chụp thường').click()
  await expect(button(page, 'Chụp thường')).toHaveAttribute('aria-pressed', 'true')
  await atStep(page, 'shoot-0')
  await expect(heading).not.toHaveText(deepTitle)
  expect(await steps(page).allInnerTexts()).not.toEqual(deepTexts)

  const { sheet } = await openAndCheckSheet(page)
  await sheet.getByRole('button', { name: 'Đóng', exact: true }).click()
  await expect(sheet).toHaveCount(0)
})

test('chỉnh cách chụp (đổi zoom), lưu rồi mở tờ: data-cells bằng số bước mới', async ({ page }) => {
  await page.goto('/#/canh/mau-sau?cho=1&hinh=chup')
  await atStep(page, 'shoot-0')
  const heading = page.getByRole('heading', { name: /^Bố cục: / })
  const beforeTitle = await heading.innerText()
  const beforeTexts = await steps(page).allInnerTexts()

  await button(page, 'Chỉnh cách chụp').click()
  await still(page)
  await button(page, '1x').click()
  await expect(button(page, '1x')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Xong').click()
  await expect(dialog(page)).toHaveCount(0)
  await atStep(page, 'shoot-0')

  await expect(heading).not.toHaveText(beforeTitle)
  expect(await steps(page).allInnerTexts()).not.toEqual(beforeTexts)

  const { sheet } = await openAndCheckSheet(page)
  await sheet.getByRole('button', { name: 'Đóng', exact: true }).click()
  await expect(sheet).toHaveCount(0)
})

test('đổi Trái sang Phải ở hàng Đặt người ở rồi mở tờ: tờ mở được và data-cells bằng số bước', async ({ page }) => {
  await page.goto('/#/canh/mau?cho=1&hinh=chup')
  await atStep(page, 'shoot-0')

  const sides = page.getByRole('group', { name: 'Đặt người ở' })
  await sides.getByRole('button', { name: 'Trái' }).click()
  await expect(sides.getByRole('button', { name: 'Trái' })).toHaveAttribute('aria-pressed', 'true')
  await sides.getByRole('button', { name: 'Phải' }).click()
  await expect(sides.getByRole('button', { name: 'Phải' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.steps button[aria-current]')).toContainText('vạch dọc bên phải')

  const { sheet } = await openAndCheckSheet(page)
  await sheet.getByRole('button', { name: 'Đóng', exact: true }).click()
  await expect(sheet).toHaveCount(0)
})

test('mở tờ ở hai chỗ liền nhau (cho=1 rồi cho=2, đóng giữa hai lần): không lỗi', async ({ page }) => {
  await page.goto('/#/canh/mau-sau?cho=1&hinh=chup')
  await atStep(page, 'shoot-0')
  const first = await openAndCheckSheet(page)
  await first.sheet.getByRole('button', { name: 'Đóng', exact: true }).click()
  await expect(first.sheet).toHaveCount(0)

  await page.goto('/#/canh/mau-sau?cho=2&hinh=chup')
  await atStep(page, 'shoot-0')
  const second = await openAndCheckSheet(page)
  await second.sheet.getByRole('button', { name: 'Đóng', exact: true }).click()
  await expect(second.sheet).toHaveCount(0)
})

test('chụp màn các trạng thái phiếu 3-2 ở 390, 360, 430 (CHUP_MAN=1)', async ({ page }, testInfo) => {
  test.skip(
    process.env.CHUP_MAN !== '1' || testInfo.project.name !== 'chromium',
    'Chỉ chụp ảnh màn hình khi đặt CHUP_MAN=1 trên chromium',
  )

  const sizes = [
    { width: 390, height: 844, suffix: '' },
    { width: 360, height: 780, suffix: '-360' },
    { width: 430, height: 932, suffix: '-430' },
  ]
  mkdirSync('bao-cao/dot-3/man', { recursive: true })

  // Giả lập chia sẻ được nhưng bị lỗi khi bấm Gửi, đồng thời tạm giữ toBlob để chụp ổn định màn "Đang vẽ"
  await page.addInitScript(() => {
    const origToBlob = HTMLCanvasElement.prototype.toBlob
    let hold = true
    const pending: (() => void)[] = []
    ;(window as unknown as { __releaseToBlob: () => void }).__releaseToBlob = () => {
      hold = false
      while (pending.length) pending.shift()?.()
    }
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      if (!hold) return origToBlob.call(this, callback, type, quality)
      pending.push(() => origToBlob.call(this, callback, type, quality))
    }
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => true,
    })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: () => Promise.reject(new Error('share failed')),
    })
  })

  await page.goto('/#/canh/mau?cho=3&hinh=chup')
  await atStep(page, 'shoot-0')

  const sendTrigger = button(page, 'Gửi bài này cho người chụp')
  for (const s of sizes) {
    await page.setViewportSize({ width: s.width, height: s.height })
    await sendTrigger.scrollIntoViewIfNeeded()
    await page.waitForTimeout(150)
    await page.screenshot({ path: `bao-cao/dot-3/man/3-2-nut-gui${s.suffix}.jpg`, type: 'jpeg' })
  }

  await page.setViewportSize({ width: 390, height: 844 })
  await sendTrigger.click()

  const sheet = page.getByRole('dialog', { name: 'Tờ hướng dẫn' })
  await expect(sheet.getByText('Đang vẽ tờ hướng dẫn')).toBeVisible()
  for (const s of sizes) {
    await page.setViewportSize({ width: s.width, height: s.height })
    await page.waitForTimeout(100)
    await page.screenshot({ path: `bao-cao/dot-3/man/3-2-dang-ve${s.suffix}.jpg`, type: 'jpeg' })
  }

  await page.evaluate(() => (window as unknown as { __releaseToBlob: () => void }).__releaseToBlob())
  const action = sheet.locator('.sheet-foot button')
  await expect(action).toBeEnabled({ timeout: 60_000 })
  await expect(action).toHaveText('Gửi')
  for (const s of sizes) {
    await page.setViewportSize({ width: s.width, height: s.height })
    await page.waitForTimeout(100)
    await page.screenshot({ path: `bao-cao/dot-3/man/3-2-gui${s.suffix}.jpg`, type: 'jpeg' })
  }

  await action.click()
  await expect(action).toHaveText('Lưu ảnh')
  await expect(sheet.locator('.warn')).toContainText('Không mở được bảng chia sẻ')
  for (const s of sizes) {
    await page.setViewportSize({ width: s.width, height: s.height })
    await page.waitForTimeout(100)
    await page.screenshot({ path: `bao-cao/dot-3/man/3-2-loi-chia-se${s.suffix}.jpg`, type: 'jpeg' })
  }

  // Trạng thái không có chia sẻ file: chỉ có nút "Lưu ảnh"
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => false,
    })
  })
  await sheet.getByRole('button', { name: 'Đóng', exact: true }).click()
  await expect(sheet).toHaveCount(0)

  await page.setViewportSize({ width: 390, height: 844 })
  await sendTrigger.click()
  await expect(sheet).toBeVisible()
  const saveAction = sheet.locator('.sheet-foot button')
  await expect(saveAction).toBeEnabled({ timeout: 60_000 })
  await expect(saveAction).toHaveText('Lưu ảnh')
  await expect(sheet.locator('.warn')).toHaveCount(0)
  for (const s of sizes) {
    await page.setViewportSize({ width: s.width, height: s.height })
    await page.waitForTimeout(100)
    await page.screenshot({ path: `bao-cao/dot-3/man/3-2-luu-anh${s.suffix}.jpg`, type: 'jpeg' })
  }
})


test('tờ vẽ đúng tay Chống hông và lời hướng dẫn khi chuyển sang Chụp thường', async ({ page }) => {
  await page.addInitScript(() => {
    const words: string[] = []
    Object.assign(window, { takeSheetWords: () => words.splice(0).join(' ') })
    const draw = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y, maxWidth) {
      if (this.canvas.width === 1080 && this.canvas.height > 2000) words.push(text)
      draw.call(this, text, x, y, maxWidth)
    }
  })
  await page.goto('/#/canh/mau-sau?cho=1&hinh=chup')
  await atStep(page, 'shoot-0')
  await page.evaluate(() => document.fonts.ready.then(() => undefined))

  const readSheet = async () => {
    const count = await steps(page).count()
    await button(page, 'Gửi bài này cho người chụp').click()
    const sheet = page.getByRole('dialog', { name: 'Tờ hướng dẫn' })
    await expect(sheet.locator('.sheet-foot button')).toBeEnabled({ timeout: 60_000 })
    // Chỉ so vùng người mẫu trên tấm tổng quát trong JPEG, bỏ toàn bộ chữ và số bước.
    const pose = await sheet.getByAltText('Tờ hướng dẫn').evaluate(async (img: HTMLImageElement) => {
      await img.decode()
      const crop = document.createElement('canvas')
      crop.width = 300
      crop.height = 450
      crop.getContext('2d')!.drawImage(img, -250, -680)
      return crop.toDataURL()
    })
    const words = await page.evaluate(() => (window as unknown as { takeSheetWords(): string }).takeSheetWords())
    await sheet.getByRole('button', { name: 'Đóng', exact: true }).click()
    await expect(sheet).toHaveCount(0)
    return { count, pose, words }
  }

  const original = await readSheet()
  await button(page, 'Chọn chỗ').click()
  await expect(page.locator('.stage canvas')).toHaveAttribute('data-ready', '2')
  await button(page, 'Chỉnh dáng').click()
  await still(page)
  await button(page, 'Tay').click()
  await button(page, 'Chống hông').click()
  await expect(button(page, 'Chống hông')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Xong').click()
  await expect(page.locator('h2')).toContainText(', đã chỉnh')
  await button(page, 'Cách chụp').click()
  await atStep(page, 'shoot-0')
  const edited = await readSheet()
  expect(edited.count).toBe(original.count)
  expect(edited.pose === original.pose, 'Ảnh người mẫu phải đổi sau khi chỉnh tay').toBe(false)
  expect(edited.words).toContain('Bấm 3x')
  expect(edited.words).toContain('Đứng Giữa phố, quay về tòa tháp')

  await button(page, 'Chụp thường').click()
  await expect(button(page, 'Chụp thường')).toHaveAttribute('aria-pressed', 'true')
  await atStep(page, 'shoot-0')
  const plain = await readSheet()
  expect(plain.count).toBe(edited.count)
  expect(plain.words).toContain('1x')
  expect(plain.words).not.toContain('3x')
  expect(plain.words).not.toContain('Đứng Giữa phố, quay về tòa tháp')
})

test('có share nhưng thiếu canShare thì Lưu ảnh tải đúng JPEG của chỗ 1', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined })
    Object.defineProperty(navigator, 'share', { configurable: true, value: () => Promise.resolve() })
  })
  await page.goto('/#/canh/mau?cho=1&hinh=chup')
  await atStep(page, 'shoot-0')
  await button(page, 'Gửi bài này cho người chụp').click()
  const sheet = page.getByRole('dialog', { name: 'Tờ hướng dẫn' })
  const save = sheet.getByRole('button', { name: 'Lưu ảnh', exact: true })
  await expect(save).toBeEnabled({ timeout: 60_000 })
  const [download] = await Promise.all([page.waitForEvent('download'), save.click()])
  expect(download.suggestedFilename()).toBe('so-dang-cho-1.jpg')
  expect(await download.failure()).toBeNull()
  const preview = await sheet.getByAltText('Tờ hướng dẫn').evaluate(async (img: HTMLImageElement) => {
    const blob = await (await fetch(img.src)).blob()
    return { type: blob.type, size: blob.size }
  })
  const { readFile } = await import('node:fs/promises')
  const bytes = await readFile(await download.path())
  expect(bytes.subarray(0, 3).toString('hex')).toBe('ffd8ff')
  expect(preview).toEqual({ type: 'image/jpeg', size: bytes.length })
})
