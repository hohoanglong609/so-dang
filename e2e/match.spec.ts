// So ảnh vừa chụp với mẫu: chọn ảnh, kéo vạch, xem lại bước lệch, cất ảnh. Ảnh thử là ảnh cảnh mẫu, không có người.
import { readFileSync } from 'node:fs'
import { expect, type FileChooser, type Page } from '@playwright/test'
import { KEY } from './fake-google'
import { atStep, button, cards, doubleTap, drag, holdsSwipe, markShot, middle, ready, steps, stored, test } from './scene-page'

const jpeg = (name: string) => ({ name: `${name}.jpg`, mimeType: 'image/jpeg', buffer: readFileSync(`public/canh-mau/${name}.jpg`) }),
  UPRIGHT = jpeg('pho-2'), // 1200 x 1600
  SIDEWAYS = jpeg('pho-3'), // 1600 x 1200
  BROKEN = { name: 'hong.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(5000, 7) },
  PICK = 'Chọn ảnh vừa chụp',
  SKIP = 'Không so, đánh dấu đã chụp',
  FULL = 'Chưa cất được ảnh. Máy có thể đã hết chỗ trống.'
const slider = (page: Page) => page.getByRole('slider'),
  taken = (page: Page) => page.locator('.compare img'),
  model = (page: Page) => page.locator('.compare canvas[data-ready]'),
  links = (page: Page) => page.locator('.off .link'),
  /** Vạch đang ở đâu. Đợi hai khung hình đã: React vẽ lại sau cú kéo một nhịp, đọc ngay thì có khi đọc trúng số cũ */
  cut = (page: Page) =>
    slider(page).evaluate(async (s) => {
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
      return Number(s.getAttribute('aria-valuenow'))
    }),
  /** Mở bài Cách chụp của một chỗ, đứng yên ở bước đầu */
  lessonAt = async (page: Page, cho = 3, id = 'mau') => {
    await page.goto(`/#/canh/${id}?cho=${cho}&hinh=chup`)
    await atStep(page, 'shoot-0')
  },
  /** Bấm nút, và nhận bộ chọn ảnh mở ra từ chính cú bấm đó */
  choosing = async (page: Page, name = 'Tôi chụp xong rồi'): Promise<FileChooser> => {
    // Hai nút của màn So nằm gần nút vừa bấm, có khi chính là nút vừa bấm: bấm liền trong 0,4 giây là app coi như chạm đúp và bỏ qua
    if (name !== 'Tôi chụp xong rồi') await page.waitForTimeout(400)
    return (await Promise.all([page.waitForEvent('filechooser'), button(page, name).click()]))[0]
  },
  /** Chụp xong, chọn ảnh, tới lúc hai hình đã chồng lên nhau */
  compare = async (page: Page, file = UPRIGHT, cho = 3, id = 'mau') => {
    await lessonAt(page, cho, id)
    await (await choosing(page)).setFiles(file)
    await expect(taken(page)).toBeVisible()
    await expect(model(page)).toBeVisible()
  },
  /** Ảnh đã chụp đang nằm trong kho */
  images = (page: Page) =>
    page.evaluate(async () => {
      const file = '/src/data/db.ts',
        { db, getImage } = await import(/* @vite-ignore */ file),
        size = async (blob: Blob) => {
          const { width, height } = await createImageBitmap(blob)
          return [width, height]
        }
      return Promise.all(
        ((await db.images.toCollection().primaryKeys()) as string[]).map(async (id) => {
          const { kind, blob, thumb, width, height } = await getImage(id),
            text = new TextDecoder('latin1').decode(await blob.arrayBuffer())
          return { id, kind, said: [width, height], size: await size(blob), thumb: await size(thumb), exif: text.includes('Exif') }
        }),
      )
    }),
  resultOf = (page: Page, i: number, id = 'mau') =>
    page.evaluate(
      async ({ i, id }) => {
        const file = '/src/data/db.ts',
          { getScene } = await import(/* @vite-ignore */ file)
        return (await getScene(id)).shots[i].resultImageId as string | undefined
      },
      { i, id },
    )

test('chạm Tôi chụp xong rồi: màn So với mẫu mở ra, cùng lúc bộ chọn ảnh cũng mở. Không chọn gì thì đứng ở đó', async ({ page }) => {
  await lessonAt(page)
  const chooser = await choosing(page)
  expect(chooser.isMultiple()).toBe(false)
  await expect(page).toHaveURL(/#\/canh\/mau\/so\?cho=3$/)
  await expect(page.locator('h1')).toHaveText('So với mẫu')
  await expect(model(page)).toBeVisible()
  await expect(button(page, PICK)).toBeEnabled()
  await expect(button(page, SKIP)).toBeVisible()
  // Chưa có ảnh thì chưa có gì để kéo, để so, để cất
  await expect(slider(page)).toHaveCount(0)
  await expect(button(page, 'Đạt rồi')).toHaveCount(0)
  await expect(links(page)).toHaveCount(0)
  await expect(page.getByText('Kéo vạch giữa')).toHaveCount(0)
  await button(page, 'Chỗ 3').click()
  await expect(page).toHaveURL(/#\/canh\/mau\?cho=3&hinh=chup$/)
  await atStep(page, 'shoot-0')
  expect((await stored(page, 2)).done).toBe(false)
})

test('chọn xong trong lúc mã của màn So còn đang tải: màn hiện ra là thấy ảnh', async ({ page }) => {
  let letGo = () => {}
  const wait = new Promise<void>((ok) => (letGo = ok))
  await page.route(/MatchScreen/, async (r) => (await wait, r.continue()))
  await lessonAt(page)
  const chooser = await choosing(page)
  await chooser.setFiles(UPRIGHT)
  await expect(page.locator('h1')).toHaveCount(0)
  letGo()
  await expect(taken(page)).toBeVisible()
  await expect(button(page, 'Đạt rồi')).toBeVisible()
})

test('chạm đúp Tôi chụp xong rồi: bộ chọn mở một lần, không bấm nhầm nút của màn So nằm dưới ngón tay', async ({ page }) => {
  let choosers = 0
  page.on('filechooser', () => choosers++)
  for (const wait of [40, 200]) {
    await doubleTap(page, wait, async () => {
      await page.goto('about:blank')
      // Mở sẵn màn So một lần: phải tải mã của màn giữa hai cú chạm thì WebKit giao cú sau trễ quá 0,4 giây, không còn là chạm đúp
      await page.goto('/#/canh/mau/so?cho=3')
      await expect(model(page)).toBeVisible()
      await button(page, 'Chỗ 3').click()
      await atStep(page, 'shoot-0')
      choosers = 0
      const done = button(page, 'Tôi chụp xong rồi')
      await done.scrollIntoViewIfNeeded()
      return middle(done)
    })
    expect(choosers, `cách ${wait} ms`).toBe(1)
    await expect(page).toHaveURL(/\/so\?cho=3$/)
    expect((await stored(page, 2)).done).toBe(false)
  }
  // Bấm hai lần trước khi màn kịp đổi: vẫn chỉ một bước lùi
  await page.goto('about:blank')
  await lessonAt(page)
  choosers = 0
  await button(page, 'Tôi chụp xong rồi').evaluate((b: HTMLElement) => (b.click(), b.click()))
  await expect(button(page, PICK)).toBeVisible()
  expect(choosers).toBe(1)
  await page.goBack()
  await atStep(page, 'shoot-0')
})

test('hai hình chồng khít. Kéo ở bất cứ đâu, phím mũi tên đều dời vạch, ra ngoài mép thì dừng ở mép', async ({ page }) => {
  await compare(page)
  expect(await taken(page).boundingBox()).toEqual(await page.locator('.compare canvas').boundingBox())
  const box = (await page.locator('.compare').boundingBox())!,
    { x, y, width, height } = box
  expect(width / height).toBeCloseTo(3 / 4, 2)
  await expect(slider(page)).toHaveAccessibleName('Vạch giữa')
  await expect(slider(page)).toHaveAttribute('aria-valuemin', '0')
  await expect(slider(page)).toHaveAttribute('aria-valuemax', '100')
  expect(await cut(page)).toBe(50)
  const edge = () => page.locator('.compare .bar').evaluate((b) => (b.getBoundingClientRect().left + 2 - b.parentElement!.getBoundingClientRect().left) / b.parentElement!.clientWidth),
    // "inset(0px 0px 0px 25%)": ảnh vừa chụp hiện từ đâu
    shownFrom = () => taken(page).evaluate((i) => Number(/([\d.]+)%\)$/.exec(getComputedStyle(i).clipPath)?.[1]))
  // Đặt tay xa vạch, ở dưới thấp: vạch tới đúng chỗ ngón tay
  await drag(page, [x + width * 0.8, y + height * 0.9], [x + width * 0.25, y + height * 0.8])
  expect(await cut(page)).toBe(25)
  expect(await edge()).toBeCloseTo(0.25, 1)
  expect(Math.round(await shownFrom())).toBe(25)
  await drag(page, [x + width * 0.3, y + 200], [x - 14, y + 200])
  expect(await cut(page)).toBe(0)
  await drag(page, [x + width * 0.3, y + 200], [x + width + 14, y + 200])
  expect(await cut(page)).toBe(100)
  // Nhúc nhích lúc vuốt dọc hay chạm nhẹ thì vạch đứng yên
  await drag(page, [x + 100, y + 300], [x + 104, y + 340])
  expect(await cut(page)).toBe(100)
  await slider(page).focus()
  await page.keyboard.press('ArrowRight')
  expect(await cut(page)).toBe(100)
  for (const [key, want] of [['ArrowLeft', 95], ['ArrowLeft', 90], ['ArrowRight', 95], ['ArrowDown', 90], ['ArrowUp', 95]] as const) {
    await page.keyboard.press(key)
    expect(await cut(page), key).toBe(want)
  }
})

test('kéo vạch không làm việc khác: vuốt dọc vẫn cuộn trang, sát mép màn hình thì không lùi trang, chữ không bị bôi đen', async ({ page }) => {
  await compare(page)
  const { x, y, width } = (await page.locator('.compare').boundingBox())!
  // Vuốt dọc vẫn cuộn trang, còn kéo từ sát mép màn hình thì iPhone không được lùi trang
  await expect(page.locator('.compare')).toHaveCSS('touch-action', 'pan-y')
  expect([await holdsSwipe(slider(page), 18), await holdsSwipe(slider(page), 200), await holdsSwipe(slider(page), 372)]).toEqual([true, false, true])
  // Kéo qua hai chữ Mẫu, Vừa chụp thì chữ không bị bôi đen
  await drag(page, [x + 30, y + 24], [x + width - 30, y + 24])
  expect(await page.evaluate(() => getSelection()!.toString())).toBe('')
})

test('ngón thứ hai chạm vào thì vạch vẫn theo ngón đầu. Máy giành lấy cú kéo thì vạch đứng yên', async ({ page }) => {
  await compare(page)
  const { x, y, width } = (await page.locator('.compare').boundingBox())!,
    finger = (type: string, pointerId: number, at: number) =>
      slider(page).dispatchEvent(type, { pointerId, pointerType: 'touch', isPrimary: pointerId === 1, button: type === 'pointermove' ? -1 : 0, clientX: x + width * at, clientY: y + 200 })
  await finger('pointerdown', 1, 0.5)
  await finger('pointermove', 1, 0.4)
  expect(await cut(page)).toBe(40)
  await finger('pointerdown', 2, 0.8)
  await finger('pointermove', 2, 0.9)
  await finger('pointerup', 2, 0.9)
  expect(await cut(page)).toBe(40)
  await finger('pointermove', 1, 0.3)
  expect(await cut(page)).toBe(30)
  await finger('pointercancel', 1, 0.3)
  await finger('pointermove', 1, 0.7)
  expect(await cut(page)).toBe(30)
  // Ngón khác kéo tiếp được
  await finger('pointerdown', 3, 0.5)
  await finger('pointermove', 3, 0.6)
  expect(await cut(page)).toBe(60)
})

/** Cỡ tấm ảnh đang thấy và khung của nó */
const fit = (page: Page) => taken(page).evaluate((i: HTMLImageElement) => [getComputedStyle(i).objectFit, i.naturalWidth, i.naturalHeight])
/** Ảnh một màu, cỡ tùy ý */
const plain = async (page: Page, width: number, height: number) => ({
  name: 'anh.jpg',
  mimeType: 'image/jpeg',
  buffer: Buffer.from(
    await page.evaluate(
      ([width, height]) => {
        const c = Object.assign(document.createElement('canvas'), { width, height }),
          x = c.getContext('2d')!
        x.fillStyle = '#c33'
        x.fillRect(0, 0, width!, height!)
        return c.toDataURL('image/jpeg').split(',')[1]!
      },
      [width, height],
    ),
    'base64',
  ),
})

test('ảnh cầm khác chiều với mẫu thì để nguyên trong khung và nói ra. Ảnh vuông, ảnh dài hẹp cùng chiều thì phủ kín', async ({ page }) => {
  await compare(page, SIDEWAYS)
  await expect(page.getByText('Mẫu cầm máy dọc, ảnh này cầm ngang.')).toBeVisible()
  expect(await fit(page)).toEqual(['contain', 1600, 1200])
  // Chỗ trống trên dưới tấm ảnh không để lộ mẫu phía sau
  await expect(taken(page)).toHaveCSS('background-color', await page.locator('.compare').evaluate((c) => getComputedStyle(c).backgroundColor))
  expect(await taken(page).evaluate((i) => getComputedStyle(i).backgroundColor)).not.toMatch(/, 0\)$/)
  for (const [width, height] of [[900, 900], [400, 2400], [90, 120]] as const) {
    await button(page, 'Chỗ 3').click()
    await atStep(page, 'shoot-0')
    await (await choosing(page)).setFiles(await plain(page, width, height))
    const k = Math.min(1, 1600 / Math.max(width, height))
    await expect.poll(() => fit(page), `${width} x ${height}`).toEqual(['cover', Math.round(width * k), Math.round(height * k)])
    await expect(page.getByText('Mẫu cầm máy')).toHaveCount(0)
  }
})

test('mẫu cầm máy ngang: khung nằm ngang, ảnh dọc thì nói ngược lại', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(async () => {
    const file = '/src/data/db.ts',
      { createScene, setShots } = await import(/* @vite-ignore */ file),
      blob = await (await fetch('canh-mau/pho-2.jpg')).blob(),
      { id } = await createScene({ people: 3, photos: [{ blob, width: 1200, height: 1600, focal35: 26, wide: false }] })
    await setShots(id, { shots: [{ id: 'ba', photo: 0, doubtful: false, poseId: 'ba-nguoi-vai-chong-vai', x: 0.5, y: 0.85, scale: 0.24, mirrored: false, side: null, light: 'deu', stand: null, camera: null, why: null, clean: [] }] })
    Object.assign(document.body.dataset, { id })
  })
  const id = (await page.locator('body').getAttribute('data-id'))!
  await compare(page, SIDEWAYS, 1, id)
  const { width, height } = (await page.locator('.compare').boundingBox())!
  expect(width / height).toBeCloseTo(4 / 3, 2)
  expect(await fit(page)).toEqual(['cover', 1600, 1200])
  await expect(page.getByText('Mẫu cầm máy')).toHaveCount(0)
  await button(page, 'Chỗ 1').click()
  await (await choosing(page)).setFiles(UPRIGHT)
  await expect(page.getByText('Mẫu cầm máy ngang, ảnh này cầm dọc.')).toBeVisible()
  expect((await fit(page))[0]).toBe('contain')
  // Ảnh vuông không cầm dọc cũng không cầm ngang
  await button(page, 'Chỗ 1').click()
  await (await choosing(page)).setFiles(await plain(page, 900, 900))
  await expect.poll(() => fit(page)).toEqual(['cover', 900, 900])
  await expect(page.getByText('Mẫu cầm máy')).toHaveCount(0)
})

test('lệch chỗ nào: chạm thì mở đúng bước đó, đứng yên, lùi lại so tiếp với đúng ảnh cũ', async ({ page }) => {
  await compare(page)
  await expect(page.locator('.off')).toHaveText('Lệch chỗ nào thì mở lại bước đó: đưa vạch trên ngang chân mày, đưa người vào cột giữa.')
  await drag(page, await middle(slider(page)).then(([x, y]) => [x, y]), [150, 400])
  const count = await links(page).count()
  for (let i = 0; i < count; i++) {
    const words = (await links(page).nth(i).textContent())!
    await links(page).nth(i).click()
    await expect(page).toHaveURL(/#\/canh\/mau\?cho=3&hinh=chup$/)
    const now = steps(page).and(page.locator('[aria-current="step"]'))
    await expect(now).toContainText(words, { ignoreCase: true })
    await expect(button(page, 'Tạm dừng')).toHaveCount(0)
    // Lâu hơn một bước: tự chạy thì đã trôi sang bước khác
    await page.waitForTimeout(i ? 0 : 4500)
    await expect(now).toContainText(words, { ignoreCase: true })
    // Hai lối về: nút trên hình, và vuốt lùi của iPhone
    if (i) await page.goBack()
    else await button(page, 'Về So với mẫu').click()
    await expect(page).toHaveURL(/\/so\?cho=3$/)
    await expect(taken(page)).toBeVisible()
    expect((await fit(page)).slice(1)).toEqual([1200, 1600])
  }
  // Xem lại bước đó rồi chụp tấm khác: bấm nút cuối bài là chọn ảnh mới. Không chọn thì vẫn so với ảnh cũ
  await links(page).first().click()
  const chooser = await choosing(page)
  await expect(taken(page)).toBeVisible()
  expect((await fit(page)).slice(1)).toEqual([1200, 1600])
  await chooser.setFiles(SIDEWAYS)
  await expect.poll(() => fit(page)).toEqual(['contain', 1600, 1200])
  // Mọi lượt đi về nãy giờ không chồng thêm bước lùi nào
  await page.goBack()
  await atStep(page, 'shoot-0')
  await expect(button(page, 'Về trang Cảnh')).toBeVisible()
})

test('màn So đang cuộn dở mà mở một bước lệch: bài hiện ra từ đầu trang', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 })
  await compare(page)
  await links(page).last().scrollIntoViewIfNeeded()
  await page.evaluate(() => scrollTo(0, 9999))
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(50)
  await links(page).last().click()
  await atStep(page, 'shoot-4')
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('chỉnh lại ở bước đó rồi quay về: mẫu và các liên kết theo bản mới, bài chạy lại từ đầu', async ({ page }) => {
  await compare(page)
  const before = await model(page).evaluate((c: HTMLCanvasElement) => c.toDataURL())
  await links(page).first().click()
  await atStep(page, 'shoot-3')
  await button(page, 'Trái').click()
  await expect(steps(page).nth(4)).toContainText('vạch dọc bên trái')
  await button(page, 'Về So với mẫu').click()
  await expect(links(page).last()).toHaveText('đặt người ở vạch dọc bên trái')
  await expect(taken(page)).toBeVisible()
  await expect(model(page)).toBeVisible()
  expect(await model(page).evaluate((c: HTMLCanvasElement) => c.toDataURL())).not.toBe(before)
})

test('Đạt rồi: đúng một ảnh vào máy, đứng đúng chiều, không còn EXIF, thẻ có dấu tích và còn đó sau khi tải lại', async ({ page }) => {
  await compare(page, { ...UPRIGHT, buffer: turned(readFileSync('public/canh-mau/pho-3.jpg')) })
  // Bấm liền hai lần, lần sau tới trước khi nút kịp tắt
  await button(page, 'Đạt rồi').evaluate((b: HTMLElement) => (b.click(), b.click()))
  await expect(page).toHaveURL(/#\/canh\/mau\?cho=3&hinh=canh$/)
  await expect(cards(page).nth(2)).toHaveClass('shot')
  await expect(cards(page).nth(1)).not.toHaveClass('shot')
  const all = await images(page)
  expect(all).toEqual([{ id: expect.any(String), kind: 'da_chup', said: [1200, 1600], size: [1200, 1600], thumb: [300, 400], exif: false }])
  expect(await resultOf(page, 2)).toBe(all[0]!.id)
  await page.reload()
  await expect(cards(page).nth(2)).toHaveClass('shot')
  // Mở lại chỗ đó: thấy thẳng ảnh đã cất, không mở bộ chọn
  let choosers = 0
  page.on('filechooser', () => choosers++)
  await button(page, 'Cách chụp').click()
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(taken(page)).toBeVisible()
  await expect(button(page, 'Chọn ảnh khác')).toBeVisible()
  expect(choosers).toBe(0)
  await button(page, 'Đạt rồi').click()
  await ready(page)
  expect(await images(page)).toEqual(all)
})
/** Chèn khối EXIF nói tấm ảnh nằm ngang này phải xoay 90 độ */
function turned(photo: Buffer) {
  const tiff = Buffer.from([0x49, 0x49, 0x2a, 0, 8, 0, 0, 0, 1, 0, 0x12, 1, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0])
  return Buffer.concat([photo.subarray(0, 2), Buffer.from([0xff, 0xe1, 0, tiff.length + 8]), Buffer.from('Exif\0\0', 'latin1'), tiff, photo.subarray(2)])
}

test('chỗ đã có ảnh: chọn ảnh khác rồi Đạt rồi thì ảnh cũ bị xóa hẳn, Chụp lại thì không đụng tới gì', async ({ page }) => {
  await compare(page)
  await expect(button(page, 'Chọn ảnh khác')).toHaveCount(0)
  await button(page, 'Đạt rồi').click()
  await ready(page)
  const [old] = await images(page)
  await button(page, 'Cách chụp').click()
  await button(page, 'Tôi chụp xong rồi').click()
  await (await choosing(page, 'Chọn ảnh khác')).setFiles(SIDEWAYS)
  await expect.poll(() => fit(page)).toEqual(['contain', 1600, 1200])
  await button(page, 'Chụp lại').click()
  await atStep(page, 'shoot-0')
  expect(await images(page)).toEqual([old])
  // Ảnh chọn dở đã bỏ, còn ảnh đã cất
  await button(page, 'Tôi chụp xong rồi').click()
  await expect.poll(() => fit(page)).toEqual(['cover', 1200, 1600])
  await (await choosing(page, 'Chọn ảnh khác')).setFiles(SIDEWAYS)
  await expect.poll(() => fit(page)).toEqual(['contain', 1600, 1200])
  await button(page, 'Đạt rồi').click()
  await expect(cards(page).nth(2)).toHaveClass('shot')
  const all = await images(page)
  expect(all).toMatchObject([{ said: [1600, 1200], thumb: [400, 300] }])
  expect(all[0]!.id).not.toBe(old!.id)
  expect(await resultOf(page, 2)).toBe(all[0]!.id)
})

test('Chụp lại: về Cách chụp từ bước đầu, trang ở đầu, không cất gì, lần sau chọn ảnh từ đầu', async ({ page }) => {
  await compare(page)
  await button(page, 'Chụp lại').click()
  await expect(page).toHaveURL(/#\/canh\/mau\?cho=3&hinh=chup$/)
  await atStep(page, 'shoot-0')
  await expect(button(page, 'Tạm dừng')).toBeVisible()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await choosing(page)
  await expect(button(page, PICK)).toBeVisible()
  await expect(taken(page)).toHaveCount(0)
  expect(await images(page)).toEqual([])
  expect((await stored(page, 2)).done).toBe(false)
})

test('Không so: đánh dấu đã chụp mà không có ảnh, về Chọn chỗ', async ({ page }) => {
  await lessonAt(page)
  await markShot(page)
  await expect(page).toHaveURL(/#\/canh\/mau\?cho=3&hinh=canh$/)
  await expect(cards(page).nth(2)).toHaveClass('shot')
  await expect.poll(async () => (await stored(page, 2)).done).toBe(true)
  expect(await images(page)).toEqual([])
  expect(await resultOf(page, 2)).toBeUndefined()
})

test('bấm Đạt rồi xong lùi ngay: ảnh vẫn vào máy, không bị kéo sang Chọn chỗ', async ({ page }) => {
  await compare(page)
  await page.evaluate(() => {
    const all = [...document.querySelectorAll<HTMLElement>('#root button')]
    all.find((b) => b.textContent === 'Đạt rồi')!.click()
    all.find((b) => b.textContent === 'Chỗ 3')!.click()
  })
  await expect.poll(async () => (await images(page)).length).toBe(1)
  await page.waitForTimeout(500)
  await expect(page).toHaveURL(/#\/canh\/mau\?cho=3&hinh=chup$/)
  await button(page, 'Tôi chụp xong rồi').click()
  // Đang xem ảnh đã cất, không phải ảnh còn cầm trong tay: Đạt rồi thì không ghi thêm lần nữa
  const all = await images(page)
  await expect(taken(page)).toBeVisible()
  await button(page, 'Đạt rồi').click()
  await expect(cards(page).nth(2)).toHaveClass('shot')
  expect(await images(page)).toEqual(all)
})

test('chạm đúp Đạt rồi, chạm đúp Về So với mẫu, chạm đúp Chọn ảnh vừa chụp: cú sau không làm gì ở màn mới', async ({ page }) => {
  // Hình vẽ thưa điểm lại: WebKit của bài thử vẽ bằng CPU, vẽ đủ nét thì bận cả nửa giây, cú sau tới trễ, không còn là chạm đúp
  await page.addInitScript(() => Object.defineProperty(window, 'devicePixelRatio', { get: () => 0.5 }))
  // Mở thẳng màn So: lượt chạm hụt phải mở lại từ đầu, mà lượt trước có khi đã cất ảnh rồi
  const opened = async (height: number) => {
    await page.setViewportSize({ width: 390, height })
    await page.goto('about:blank')
    // Dựng sẵn người mẫu của cả năm thẻ rồi mới chạm, cũng vì vậy
    await page.goto('/#/canh/mau?cho=3&hinh=canh')
    await expect(page.locator('.results canvas[data-ready="1"]')).toHaveCount(5)
    await page.goto('/#/canh/mau/so?cho=3')
    await expect(model(page)).toBeVisible()
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button(page, PICK).or(button(page, 'Chọn ảnh khác')).click()])
    await chooser.setFiles(UPRIGHT)
    await expect(button(page, 'Đạt rồi')).toBeEnabled()
    await page.waitForTimeout(400)
  }
  for (const wait of [40, 200]) {
    await doubleTap(page, wait, async () => {
      // Ở chiều cao này nút Chỉnh cách chụp của Chọn chỗ nằm đúng chỗ nút Đạt rồi vừa đứng
      await opened(720)
      return middle(button(page, 'Đạt rồi'))
    })
    await expect(page, `Đạt rồi, cách ${wait} ms`).toHaveURL(/#\/canh\/mau\?cho=3&hinh=canh$/)
    await doubleTap(page, wait, async () => {
      // Đủ cao để liên kết không nằm dưới hai nút: phải cuộn mới chạm được thì lúc lùi về màn So cũng đang cuộn dở, cú sau rơi vào chỗ khác
      await opened(844)
      await links(page).first().click()
      await expect(button(page, 'Về So với mẫu')).toBeVisible()
      await page.waitForTimeout(400)
      return middle(button(page, 'Về So với mẫu'))
    })
    await expect(page, `Về So với mẫu, cách ${wait} ms`).toHaveURL(/\/so\?cho=3$/)
    let choosers = 0
    page.on('filechooser', () => choosers++)
    await doubleTap(page, wait, async () => {
      await page.goto('about:blank')
      await page.goto('/#/canh/mau/so?cho=4')
      await expect(model(page)).toBeVisible()
      choosers = 0
      return middle(button(page, PICK))
    })
    expect(choosers, `Chọn ảnh vừa chụp, cách ${wait} ms`).toBe(1)
  }
})

test('so xong rồi thì vuốt lùi, vuốt đi tới không gặp lại màn So. Bài ở bước lệch khi đó chỉ là bài thường', async ({ page }) => {
  await compare(page)
  await links(page).first().click()
  await button(page, 'Về So với mẫu').click()
  await expect(taken(page)).toBeVisible()
  await page.waitForTimeout(400)
  await button(page, 'Đạt rồi').click()
  await expect(cards(page).nth(2)).toHaveClass('shot')
  await page.goBack()
  await expect(page).toHaveURL(/\?cho=3&hinh=chup$/)
  await atStep(page, 'shoot-0')
  await page.goForward()
  await expect(page).toHaveURL(/\?cho=3&hinh=canh$/)
  await page.goForward()
  await expect(page).toHaveURL(/\?cho=3&hinh=chup$/)
  await expect(button(page, 'Về trang Cảnh')).toBeVisible()
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(page).toHaveURL(/\/so\?cho=3$/)
  await expect(taken(page)).toBeVisible()
  // Lần so này thì có lối về như thường
  await links(page).first().click()
  await button(page, 'Về So với mẫu').click()
  await expect(page).toHaveURL(/\/so\?cho=3$/)
  // Các nút lùi cùng một góc: bấm liền là app coi như chạm đúp
  await page.waitForTimeout(400)
  await button(page, 'Chỗ 3').click()
  await expect(button(page, 'Về trang Cảnh')).toBeVisible()
  await page.waitForTimeout(400)
  await button(page, 'Về trang Cảnh').click()
  await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
})

test('so xong rồi lùi hẳn ra trang Cảnh, vuốt đi tới lại: bài ở bước lệch vẫn chỉ là bài thường', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Xem thử với cảnh mẫu' }).click()
  await ready(page)
  await button(page, 'Cách chụp').click()
  await (await choosing(page)).setFiles(UPRIGHT)
  await expect(taken(page)).toBeVisible()
  await links(page).first().click()
  await button(page, 'Về So với mẫu').click()
  await expect(taken(page)).toBeVisible()
  await page.waitForTimeout(400)
  await button(page, 'Đạt rồi').click()
  await expect(cards(page).first()).toHaveClass('shot')
  await page.goBack()
  await atStep(page, 'shoot-0')
  await page.goBack()
  await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
  await page.goForward()
  await atStep(page, 'shoot-0')
  await page.goForward()
  await expect(page).toHaveURL(/hinh=canh$/)
  await page.goForward()
  await expect(page).toHaveURL(/hinh=chup$/)
  await expect(button(page, 'Về trang Cảnh')).toBeVisible()
})

test('sang chỗ khác hay ra khỏi cảnh thì ảnh so dở bị bỏ, không hiện nhầm ở chỗ nào', async ({ page }) => {
  await compare(page)
  await button(page, 'Chỗ 3').click()
  await button(page, 'Chọn chỗ').click()
  for (const cho of [4, 3]) {
    await cards(page).nth(cho - 1).click()
    await button(page, 'Cách chụp').click()
    await atStep(page, 'shoot-0')
    await choosing(page)
    await expect(button(page, PICK), `chỗ ${cho}`).toBeVisible()
    await expect(taken(page)).toHaveCount(0)
    await page.goBack()
    await button(page, 'Chọn chỗ').click()
  }
  await compare(page)
  await button(page, 'Chỗ 3').click()
  await expect(button(page, 'Về trang Cảnh')).toBeVisible()
  // Hai nút lùi cùng một góc: bấm liền là app coi như chạm đúp
  await page.waitForTimeout(400)
  await button(page, 'Về trang Cảnh').click()
  await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
  await lessonAt(page)
  await choosing(page)
  await expect(button(page, PICK)).toBeVisible()
  await expect(taken(page)).toHaveCount(0)
})

test('ảnh tới muộn, lúc đã sang chỗ khác: không hiện nhầm ở chỗ nào, về lại chỗ cũ cũng thôi', async ({ page }) => {
  // Bộ chọn mở từ chỗ 3, ảnh về lúc đang ở màn So của chỗ 4
  await lessonAt(page)
  let chooser = await choosing(page)
  await page.goto('/#/canh/mau/so?cho=4')
  await expect(button(page, 'Chỗ 4')).toBeVisible()
  await chooser.setFiles(UPRIGHT)
  await page.waitForTimeout(500)
  await expect(taken(page)).toHaveCount(0)
  await expect(button(page, PICK)).toBeVisible()
  // Ảnh của chỗ 3 đang mở dở thì sang chỗ 4 rồi về lại chỗ 3: mở xong cũng thôi
  await lessonAt(page)
  chooser = await choosing(page)
  await slowPhotos(page)
  await chooser.setFiles(UPRIGHT)
  await expect(button(page, PICK)).toBeDisabled()
  await button(page, 'Chỗ 3').click()
  await button(page, 'Chọn chỗ').click()
  await cards(page).nth(3).click()
  await cards(page).nth(2).click()
  await letGo(page)
  await page.waitForTimeout(500)
  await button(page, 'Cách chụp').click()
  chooser = await choosing(page)
  // Mở bộ chọn lần nữa thì ô chọn đã trống: chọn lại đúng tấm vừa rồi máy vẫn báo
  expect(await chooser.element().evaluate((i) => (i as HTMLInputElement).files!.length)).toBe(0)
  await expect(button(page, PICK)).toBeEnabled()
  await expect(taken(page)).toHaveCount(0)
})

test('iPhone nạp lại app lúc đang so: về đúng màn này ở lúc chưa chọn ảnh, lùi là về bài Cách chụp của chỗ đó', async ({ page, context }) => {
  await compare(page)
  await page.reload()
  await expect(button(page, PICK)).toBeEnabled()
  await expect(model(page)).toBeVisible()
  await expect(taken(page)).toHaveCount(0)
  // App bị tắt hẳn: mở lại từ trang đầu
  await page.close()
  const again = await context.newPage()
  await again.goto('/')
  await expect(again).toHaveURL(/\/so\?cho=3$/)
  await (await choosing(again, PICK)).setFiles(UPRIGHT)
  await expect(taken(again)).toBeVisible()
  await button(again, 'Chỗ 3').click()
  await expect(again).toHaveURL(/#\/canh\/mau\?cho=3&hinh=chup$/)
  await atStep(again, 'shoot-0')
  await again.goBack()
  await expect(button(again, 'Chụp cảnh mới')).toBeVisible()
})

/** Bảng này đầy: mọi lần ghi vào đó đều hỏng, cho tới khi gọi lại với chữ rỗng */
const fill = (page: Page, tables: string) =>
  page.evaluate((tables) => {
    const p = IDBObjectStore.prototype as IDBObjectStore & { real?: IDBObjectStore['put'] },
      put = (p.real ??= p.put)
    p.put = function (this: IDBObjectStore, ...a) {
      if (tables.split(' ').includes(this.name)) throw new DOMException('Hết chỗ', 'QuotaExceededError')
      return put.apply(this, a)
    }
  }, tables)

test('máy đầy lúc cất ảnh: nói ra, ảnh còn đó để thử lại, và vẫn đánh dấu được là đã chụp', async ({ page }) => {
  await compare(page)
  await fill(page, 'images')
  await button(page, 'Đạt rồi').click()
  await expect(page.getByText(FULL)).toBeVisible()
  await expect(page).toHaveURL(/\/so\?cho=3$/)
  await expect(taken(page)).toBeVisible()
  await expect(button(page, 'Đạt rồi')).toBeEnabled()
  expect((await stored(page, 2)).done).toBe(false)
  await button(page, SKIP).click()
  await expect(cards(page).nth(2)).toHaveClass('shot')
  await expect(page.locator('.warn')).toHaveCount(0)
  await expect.poll(async () => (await stored(page, 2)).done).toBe(true)
  expect(await images(page)).toEqual([])
  // Có chỗ lại thì bấm lại là được
  await compare(page, UPRIGHT, 4)
  await fill(page, 'images')
  await button(page, 'Đạt rồi').click()
  await expect(page.getByText(FULL)).toBeVisible()
  await fill(page, '')
  await button(page, 'Đạt rồi').click()
  await expect(cards(page).nth(3)).toHaveClass('shot')
  expect(await images(page)).toHaveLength(1)
})

test('chỗ vừa chỉnh mà máy đầy chưa lưu được: vẫn so với đúng bản đó, ghi bù thì không trỏ lại ảnh cũ đã xóa', async ({ page }) => {
  await compare(page)
  await button(page, 'Đạt rồi').click()
  await ready(page)
  const before = await stored(page, 2),
    [old] = await images(page)
  await fill(page, 'scenes')
  await button(page, 'Lật người').click()
  await expect(page.getByText('Chưa lưu được thay đổi vừa rồi')).toBeVisible()
  await button(page, 'Cách chụp').click()
  await button(page, 'Tôi chụp xong rồi').click()
  await (await choosing(page, 'Chọn ảnh khác')).setFiles(SIDEWAYS)
  await expect(page.getByText('Mẫu cầm máy dọc')).toBeVisible()
  await fill(page, '')
  await button(page, 'Đạt rồi').click()
  await expect.poll(async () => (await images(page)).map((i) => i.said)).toEqual([[1600, 1200]])
  const [kept] = await images(page)
  expect(kept!.id).not.toBe(old!.id)
  // Sửa chỗ khác là chỗ này được ghi bù
  await cards(page).nth(3).click()
  await button(page, 'Lật người').click()
  await expect(page.getByText('Chưa lưu được thay đổi vừa rồi')).toHaveCount(0)
  await expect.poll(async () => (await stored(page, 2)).mirrored).toBe(!before.mirrored)
  expect(await resultOf(page, 2)).toBe(kept!.id)
})

/** Kho bận: mọi lần đọc, ghi khác phải xếp hàng, tới khi gọi hàm trả về */
const holdStore = async (page: Page) => {
  await page.evaluate(
    () =>
      new Promise<void>((held) => {
        const opening = indexedDB.open('so-dang')
        let on = true
        addEventListener('tha-kho', () => (on = false), { once: true })
        opening.onsuccess = () => {
          const { result: db } = opening,
            tables = db.transaction([...db.objectStoreNames], 'readwrite'),
            beat = () => {
              tables.objectStore('cards').count().onsuccess = () => {
                held()
                if (on) beat()
                else db.close()
              }
            }
          beat()
        }
      }),
  )
  return () => page.evaluate(() => dispatchEvent(new Event('tha-kho')))
}
/** Cảnh mẫu thành cảnh không có AI (có hàng Ghế, Tường), hoặc thêm gợi ý của AI đang đợi người dùng nhận */
const withoutAi = async (page: Page, offered = false) => {
  await page.goto('/#/canh/mau?cho=1&hinh=canh')
  await ready(page)
  await page.evaluate(async (offered) => {
    const file = '/src/data/db.ts',
      { getScene, setShots } = await import(/* @vite-ignore */ file),
      { shots } = await getScene('mau')
    await setShots('mau', { source: 'quy_tac', reason: 'network', ...(offered && { offer: { title: 'Phố', horizons: [0.5, 0.5, 0.5], shots: [{ ...shots[0], id: 'ai-1' }, { ...shots[4], id: 'ai-2' }] } }) })
  }, offered)
  await page.goto('about:blank')
}
/** Bấm Đạt rồi, lùi ngay rồi sang Chọn chỗ. Kho đang bận nên ảnh chưa vào được máy */
const acceptAndLeave = async (page: Page, cho = 3) => {
  const release = await holdStore(page)
  await button(page, 'Đạt rồi').click()
  await button(page, `Chỗ ${cho}`).click()
  await button(page, 'Chọn chỗ').click()
  await expect(cards(page).nth(cho - 1)).toBeVisible()
  return release
}
/** Đổi cả bộ thì các chỗ xếp lại theo tấm ảnh: chỗ đã chụp tìm bằng dấu, không tìm bằng số */
const done = (page: Page) => cards(page).and(page.locator('.shot'))
/** Dấu và mã ảnh của từng chỗ, đúng như trong kho */
const marks = (page: Page) =>
  page.evaluate(async () => {
    const file = '/src/data/db.ts',
      { db } = await import(/* @vite-ignore */ file)
    return ((await db.scenes.get('mau')).shots as { id: string; doneAt?: string; resultImageId?: string }[]).map((s) => ({ id: s.id, done: !!s.doneAt, image: s.resultImageId }))
  })
const newOnes = async (page: Page) => (await marks(page)).filter((s) => !s.id.startsWith('mau-')).length,
  UNSAVED = /Chưa lưu được thay đổi vừa rồi/

test('máy lưu chậm, bấm Đạt rồi, lùi ngay rồi đổi món đồ để dựa: chỗ vừa chụp ở lại cùng ảnh của nó', async ({ page }) => {
  await withoutAi(page)
  await compare(page)
  const release = await acceptAndLeave(page)
  // Dấu hiện ngay, không đợi cất xong
  await expect(cards(page).nth(2)).toHaveClass('shot')
  await button(page, 'Ghế').click()
  await expect(done(page)).toHaveCount(1)
  await release()
  await expect.poll(() => newOnes(page)).toBe(4)
  const [photo, ...more] = await images(page)
  expect(more).toEqual([])
  expect((await marks(page)).filter((s) => s.done)).toEqual([{ id: 'mau-3', done: true, image: photo!.id }])
  await expect(page.getByText(UNSAVED)).toHaveCount(0)
  // Màn cũng biết ảnh đó: mở lại là thấy, không mời chọn ảnh nữa
  await done(page).click()
  await button(page, 'Cách chụp').click()
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(button(page, 'Chọn ảnh khác')).toBeVisible()
  await expect(taken(page)).toBeVisible()
})

test('máy lưu chậm, bấm Đạt rồi, lùi ngay rồi nhận gợi ý của AI: chỗ vừa chụp ở lại, đứng đầu', async ({ page }) => {
  await withoutAi(page, true)
  await compare(page)
  const release = await acceptAndLeave(page)
  await button(page, 'Xem').click()
  await expect(cards(page)).toHaveCount(3)
  await release()
  await expect.poll(async () => (await marks(page)).map((s) => [s.id, s.done])).toEqual([['mau-3', true], ['ai-1', false], ['ai-2', false]])
  const [photo, ...more] = await images(page)
  expect(more).toEqual([])
  expect((await marks(page))[0]!.image).toBe(photo!.id)
  // Hỏi AI lại, gợi ý mới vừa vào kho: cất ảnh của chỗ khác chỉ ghi phần của nó, không ghi lại cả bộ lần trước
  const offer = (put = false) =>
    page.evaluate(async (put) => {
      const file = '/src/data/db.ts',
        { getScene, setShots } = await import(/* @vite-ignore */ file),
        { shots, offer } = await getScene('mau')
      if (put) await setShots('mau', { offer: { title: 'Gợi ý mới', horizons: [0.5, 0.5, 0.5], shots: [shots[1]] } })
      return offer?.title as string | undefined
    }, put)
  await offer(true)
  await button(page, 'Cách chụp').click()
  await (await choosing(page)).setFiles(UPRIGHT)
  await expect(taken(page)).toBeVisible()
  await button(page, 'Đạt rồi').click()
  await expect.poll(async () => (await marks(page)).filter((s) => s.image).length).toBe(2)
  expect(await offer()).toBe('Gợi ý mới')
})

test('ảnh vào kho rồi mà màn chưa kịp biết, đúng lúc đó đổi cả bộ chỗ: kho vẫn trỏ đúng ảnh mới', async ({ page }) => {
  await withoutAi(page)
  await compare(page)
  await button(page, 'Đạt rồi').click()
  await ready(page)
  const [old] = await images(page)
  await button(page, 'Cách chụp').click()
  await button(page, 'Tôi chụp xong rồi').click()
  await (await choosing(page, 'Chọn ảnh khác')).setFiles(SIDEWAYS)
  await expect(page.getByText('Mẫu cầm máy dọc')).toBeVisible()
  // Lượt cất ảnh ghi xong rồi hai giây sau app mới nghe
  await page.evaluate(() => {
    Object.defineProperty(IDBTransaction.prototype, 'oncomplete', {
      set(this: IDBTransaction, tell: (e: Event) => void) {
        const late = this.objectStoreNames.contains('poseStates') && this.objectStoreNames.contains('images')
        this.addEventListener('complete', (e) => (late ? setTimeout(() => tell.call(this, e), 2_000) : tell.call(this, e)))
      },
    })
  })
  await button(page, 'Đạt rồi').click()
  await button(page, 'Chỗ 3').click()
  await button(page, 'Chọn chỗ').click()
  await expect.poll(async () => (await marks(page))[2]!.image).not.toBe(old!.id)
  await button(page, 'Ghế').click()
  await expect.poll(() => newOnes(page)).toBe(4)
  await page.waitForTimeout(2_000)
  const [photo, ...more] = await images(page)
  expect(more).toEqual([])
  expect(photo!.said).toEqual([1600, 1200])
  expect((await marks(page)).filter((s) => s.done)).toEqual([{ id: 'mau-3', done: true, image: photo!.id }])
})

/** Hết chỗ cho ảnh, mà ghi vào rồi mới biết, như máy thật. width: chỉ hỏng ảnh rộng chừng đó */
const fullLate = (page: Page, width = 0) =>
  page.evaluate((width) => {
    const p = IDBObjectStore.prototype,
      { put } = p
    p.put = function (this: IDBObjectStore, ...a) {
      const asked = put.apply(this, a)
      if (this.name === 'images' && [0, a[0].width].includes(width)) asked.addEventListener('success', () => this.transaction.abort())
      return asked
    }
  }, width)

test('dáng vừa chụp cùng ảnh thì trong ngày không gợi ý lại, dù chỗ đó đã đổi sang dáng khác', async ({ page }) => {
  await withoutAi(page)
  await page.goto('/#/canh/mau?cho=1&hinh=canh')
  await ready(page)
  await button(page, 'Ghế').click()
  const title = (await page.locator('h2').textContent())!,
    poseIds = () => page.evaluate(async () => (await import(/* @vite-ignore */ '/src/data/db.ts' as string)).getScene('mau').then((s: { shots: { poseId: string }[] }) => s.shots.map((q) => q.poseId)))
  await expect.poll(() => newOnes(page)).toBe(5)
  const [pose] = (await poseIds()) as string[]
  await button(page, 'Cách chụp').click()
  await (await choosing(page)).setFiles(UPRIGHT)
  await expect(taken(page)).toBeVisible()
  await button(page, 'Đạt rồi').click()
  await expect(done(page)).toHaveCount(1)
  await button(page, 'Đổi dáng').click()
  await page.getByRole('group', { name: 'Đổi dáng' }).getByRole('button', { pressed: false }).nth(1).click()
  await expect(page.locator('h2')).not.toHaveText(title)
  await button(page, 'Tường').click()
  await button(page, 'Ghế').click()
  await expect.poll(async () => (await marks(page)).filter((s) => s.done).length).toBe(1)
  await page.waitForTimeout(500)
  expect(await poseIds()).not.toContain(pose)
})

test('đang cất ảnh mà bấm Chụp lại rồi Không so: ảnh cất hỏng thì dấu vừa đánh vẫn còn', async ({ page }) => {
  await compare(page)
  await fullLate(page)
  const release = await acceptAndLeave(page)
  await button(page, 'Cách chụp').click()
  await choosing(page)
  await button(page, 'Chụp lại').click()
  await choosing(page)
  // Hai nút nằm sát nhau: bấm liền là app coi như chạm đúp
  await page.waitForTimeout(400)
  await button(page, SKIP).click()
  await expect(done(page)).toHaveCount(1)
  await release()
  await expect(page.locator('.warn')).toHaveText([FULL])
  await expect(done(page)).toHaveCount(1)
  await expect.poll(async () => (await marks(page)).map((s) => s.done)).toEqual([false, false, true, false, false])
  expect(await images(page)).toEqual([])
})

test('hai lượt cất nối nhau, lượt trước hỏng, lượt sau được: ảnh sau nằm trong máy và không còn câu báo', async ({ page }) => {
  await compare(page)
  await fullLate(page, 1200)
  const release = await acceptAndLeave(page)
  await button(page, 'Cách chụp').click()
  await (await choosing(page)).setFiles(SIDEWAYS)
  await expect.poll(() => fit(page)).toEqual(['contain', 1600, 1200])
  await button(page, 'Đạt rồi').click()
  await expect(button(page, 'Đạt rồi')).toBeDisabled()
  await release()
  await expect(done(page)).toHaveCount(1)
  await expect.poll(async () => (await images(page)).map((i) => i.said)).toEqual([[1600, 1200]])
  await expect(page.locator('.warn')).toHaveCount(0)
})

test('cất hỏng sau khi đã lùi ra: dấu trở lại như cũ ở cả màn lẫn kho, và có câu báo', async ({ page }) => {
  await withoutAi(page)
  await compare(page)
  await fullLate(page)
  const release = await acceptAndLeave(page)
  await expect(done(page)).toHaveCount(1)
  // Đổi cả bộ lúc đang cất: lượt ghi này thì được, nó không được mang theo dấu của ảnh chưa vào máy
  await button(page, 'Ghế').click()
  await release()
  await expect(done(page)).toHaveCount(0)
  await expect.poll(() => newOnes(page)).toBe(4)
  await page.waitForTimeout(300)
  expect((await marks(page)).map((s) => s.done)).toEqual([false, false, false, false, false])
  expect(await images(page)).toEqual([])
  // Lượt đổi cả bộ vừa ghi được không làm câu này mất. Sang chỗ khác thì hết: ảnh đó cũng thôi giữ rồi
  await expect(page.locator('.warn')).toHaveText([FULL])
  await cards(page).nth(4).click()
  await expect(page.locator('.warn')).toHaveCount(0)
})

test('cất hỏng lúc đã lùi về bài: ảnh còn đó để cất lại, cất được thì hết báo. Dấu có từ trước thì vẫn còn', async ({ page }) => {
  await compare(page)
  await fill(page, 'images')
  await button(page, 'Đạt rồi').click()
  await expect(page.getByText(FULL)).toBeVisible()
  await button(page, 'Chỗ 3').click()
  await atStep(page, 'shoot-0')
  await expect(page.locator('.warn')).toHaveText([FULL])
  await choosing(page)
  await expect(taken(page)).toBeVisible()
  await fill(page, '')
  await button(page, 'Đạt rồi').click()
  await expect(cards(page).nth(2)).toHaveClass('shot')
  await expect(page.locator('.warn')).toHaveCount(0)
  expect(await images(page)).toHaveLength(1)
  await button(page, 'Cách chụp').click()
  await button(page, 'Tôi chụp xong rồi').click()
  await (await choosing(page, 'Chọn ảnh khác')).setFiles(SIDEWAYS)
  await expect(page.getByText('Mẫu cầm máy dọc')).toBeVisible()
  await fill(page, 'images')
  await button(page, 'Đạt rồi').click()
  await expect(page.getByText(FULL)).toBeVisible()
  await button(page, 'Chỗ 3').click()
  await button(page, 'Chọn chỗ').click()
  await expect(cards(page).nth(2)).toHaveClass('shot')
  expect((await marks(page))[2]!.done).toBe(true)
})

test('đổi cả bộ lúc máy đầy rồi máy có chỗ lại: Đạt rồi là được ngay, bộ chỗ cũng vào máy. Còn đầy thì nói như cũ, không cất lén về sau', async ({ page }) => {
  await withoutAi(page)
  await page.goto('/#/canh/mau?cho=1&hinh=canh')
  await ready(page)
  await fill(page, 'scenes')
  await button(page, 'Ghế').click()
  await expect(page.getByText(UNSAVED)).toBeVisible()
  await button(page, 'Cách chụp').click()
  await (await choosing(page)).setFiles(UPRIGHT)
  await expect(taken(page)).toBeVisible()
  await button(page, 'Đạt rồi').click()
  await expect(page.getByText(FULL)).toBeVisible()
  await expect(taken(page)).toBeVisible()
  // Có chỗ cho bộ chỗ mà chưa đủ cho ảnh: bộ chỗ vào máy, nhưng không mang theo dấu của ảnh chưa cất được
  await fill(page, 'images')
  await button(page, 'Đạt rồi').click()
  await expect.poll(() => newOnes(page)).toBe(5)
  await expect(page.getByText(FULL)).toBeVisible()
  expect((await marks(page)).map((s) => s.done)).toEqual([false, false, false, false, false])
  // Hết đầy mà chọn không so nữa: bộ chỗ và dấu vào máy, ảnh thì không
  await fill(page, '')
  await button(page, SKIP).click()
  await expect(page.getByText(UNSAVED)).toHaveCount(0)
  await expect.poll(async () => (await marks(page)).filter((s) => s.done).length).toBe(1)
  expect(await images(page)).toEqual([])
  // Lần này hết đầy trước khi bấm Đạt rồi
  await fill(page, 'scenes')
  await cards(page).nth(1).click()
  await button(page, 'Tường').click()
  await expect(page.getByText(UNSAVED)).toBeVisible()
  await button(page, 'Cách chụp').click()
  await (await choosing(page)).setFiles(UPRIGHT)
  await expect(taken(page)).toBeVisible()
  await fill(page, '')
  await button(page, 'Đạt rồi').click()
  await expect(cards(page).nth(1)).toHaveClass('shot')
  await expect(page.getByText(UNSAVED)).toHaveCount(0)
  const [photo, ...more] = await images(page)
  expect(more).toEqual([])
  expect((await marks(page)).map((s) => [s.done, s.image])).toEqual([[true, undefined], [true, photo!.id], [false, undefined], [false, undefined], [false, undefined]])
  await page.reload()
  await expect(cards(page).nth(1)).toHaveClass('shot')
})

test('lượt cất trước xong lúc đang so ảnh khác, đang mở ảnh khác hay đang xem lại: thứ đang thấy còn nguyên', async ({ page }) => {
  // Kho chậm, bấm Đạt rồi rồi lùi về bài và mở lại màn So
  const again = async () => {
    const release = await holdStore(page)
    await button(page, 'Đạt rồi').click()
    await button(page, 'Chỗ 3').click()
    await atStep(page, 'shoot-0')
    return release
  }
  await compare(page)
  let release = await again(),
    chooser = await choosing(page)
  await chooser.setFiles(SIDEWAYS)
  await expect.poll(() => fit(page)).toEqual(['contain', 1600, 1200])
  await release()
  await expect.poll(async () => (await images(page)).map((i) => i.said)).toEqual([[1200, 1600]])
  await page.waitForTimeout(300)
  expect(await fit(page)).toEqual(['contain', 1600, 1200])
  // Chọn ảnh mới xong đã lùi về bài: lượt trước xong lúc không màn So nào mở cũng vậy
  release = await again()
  await button(page, 'Tôi chụp xong rồi').click()
  await (await choosing(page, 'Chọn ảnh khác')).setFiles(UPRIGHT)
  await expect.poll(async () => (await fit(page)).slice(1)).toEqual([1200, 1600])
  await button(page, 'Chỗ 3').click()
  await atStep(page, 'shoot-0')
  await release()
  await expect.poll(async () => (await images(page)).map((i) => i.said)).toEqual([[1600, 1200]])
  await page.waitForTimeout(300)
  await button(page, 'Tôi chụp xong rồi').click()
  await expect.poll(async () => (await fit(page)).slice(1)).toEqual([1200, 1600])
  await (await choosing(page, 'Chọn ảnh khác')).setFiles(SIDEWAYS)
  await expect.poll(() => fit(page)).toEqual(['contain', 1600, 1200])
  // Cất ảnh mới, lại lùi ngay. Lần này ảnh thứ ba còn đang mở dở lúc lượt trước xong
  const [{ id: first }] = (await images(page)) as unknown as [{ id: string }]
  release = await again()
  await button(page, 'Tôi chụp xong rồi').click()
  chooser = await choosing(page, 'Chọn ảnh khác')
  await slowPhotos(page)
  await chooser.setFiles(UPRIGHT)
  await expect(button(page, 'Đạt rồi')).toBeDisabled()
  await release()
  await expect.poll(async () => (await marks(page))[2]!.image).not.toBe(first)
  await page.waitForTimeout(300)
  await letGo(page)
  await expect.poll(async () => (await fit(page)).slice(1)).toEqual([1200, 1600])
  // Không chọn gì, chỉ mở lại xem: ảnh vừa cất vẫn nằm đó
  release = await again()
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(taken(page)).toBeVisible()
  await release()
  await expect.poll(async () => (await images(page)).map((i) => i.said)).toEqual([[1200, 1600]])
  await page.waitForTimeout(300)
  await expect(taken(page)).toBeVisible()
  expect(await images(page)).toHaveLength(1)
})

test('ảnh hỏng: nói ra và chọn lại được. Đang có ảnh mà chọn nhầm ảnh hỏng thì ảnh cũ còn đó', async ({ page }) => {
  const SORRY = 'Không mở được ảnh này, thử ảnh JPEG hoặc PNG'
  await lessonAt(page)
  await (await choosing(page)).setFiles(BROKEN)
  await expect(page.getByText(SORRY)).toBeVisible()
  await (await choosing(page, PICK)).setFiles(UPRIGHT)
  await expect(taken(page)).toBeVisible()
  await expect(page.getByText(SORRY)).toHaveCount(0)
  await button(page, 'Chỗ 3').click()
  await (await choosing(page)).setFiles(BROKEN)
  await expect(page.getByText(SORRY)).toBeVisible()
  await expect(taken(page)).toBeVisible()
  expect((await fit(page)).slice(1)).toEqual([1200, 1600])
  // Mỗi lúc chỉ một câu báo, câu của việc vừa bấm
  await fill(page, 'images')
  await button(page, 'Đạt rồi').click()
  await expect(page.locator('.warn')).toHaveText([FULL])
  // Vì sao hỏng thì nằm ở sổ lỗi, để Long gửi cho Claude
  for (const where of ['Đọc ảnh vừa chụp', 'Cất ảnh vừa chụp']) expect(await log(page), where).toContain(where)
})

test('chọn ảnh khác mà máy đưa ảnh tới chậm, trong lúc đó đã bấm Đạt rồi cho ảnh cũ: ảnh cũ vào máy, ảnh mới còn đó để so', async ({ page }) => {
  await compare(page)
  await button(page, 'Đạt rồi').click()
  await expect(cards(page).nth(2)).toHaveClass('shot')
  await button(page, 'Cách chụp').click()
  await button(page, 'Tôi chụp xong rồi').click()
  await (await choosing(page, 'Chọn ảnh khác')).setFiles(UPRIGHT)
  await expect(button(page, 'Đạt rồi')).toBeEnabled()
  const [old] = await images(page),
    late = await choosing(page, 'Chọn ảnh khác'),
    release = await holdStore(page)
  await button(page, 'Đạt rồi').click()
  await late.setFiles(SIDEWAYS)
  await expect(page.getByText('Mẫu cầm máy dọc')).toBeVisible()
  await release()
  await expect(cards(page).nth(2)).toHaveClass('shot')
  await expect.poll(async () => (await images(page))[0]!.id).not.toBe(old!.id)
  expect((await images(page)).map((i) => i.said)).toEqual([[1200, 1600]])
  await button(page, 'Cách chụp').click()
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(page.getByText('Mẫu cầm máy dọc')).toBeVisible()
  await button(page, 'Đạt rồi').click()
  await expect.poll(async () => (await images(page)).map((i) => i.said)).toEqual([[1600, 1200]])
})

test('ảnh đã cất mà không mở lại được: nói ra, vẫn chọn được ảnh khác thay vào', async ({ page }) => {
  await compare(page)
  await button(page, 'Đạt rồi').click()
  await ready(page)
  const [old] = await images(page)
  await page.evaluate(() => {
    const p = IDBObjectStore.prototype as IDBObjectStore & { real?: IDBObjectStore['get'] },
      get = (p.real ??= p.get)
    p.get = function (this: IDBObjectStore, ...a) {
      if (this.name === 'images') throw new DOMException('Hỏng', 'UnknownError')
      return get.apply(this, a)
    }
  })
  await button(page, 'Cách chụp').click()
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(page.locator('.warn')).toHaveText(['Không mở được ảnh đã chụp.'])
  expect(await log(page)).toContain('Mở ảnh đã chụp')
  await expect(button(page, 'Đạt rồi')).toHaveCount(0)
  await page.evaluate(() => Object.assign(IDBObjectStore.prototype, { get: (IDBObjectStore.prototype as unknown as { real: IDBObjectStore['get'] }).real }))
  await (await choosing(page, PICK)).setFiles(SIDEWAYS)
  await expect(taken(page)).toBeVisible()
  await expect(page.locator('.warn')).toHaveCount(0)
  await button(page, 'Đạt rồi').click()
  await expect(cards(page).nth(2)).toHaveClass('shot')
  const all = await images(page)
  expect(all).toMatchObject([{ said: [1600, 1200] }])
  expect(all[0]!.id).not.toBe(old!.id)
})

test('tấm ảnh của cảnh hỏng: chỗ của mẫu nói ra, vẫn chọn ảnh và cất được', async ({ page }) => {
  await lessonAt(page)
  await page.evaluate(async () => {
    const file = '/src/data/db.ts',
      { db } = await import(/* @vite-ignore */ file),
      scene = await db.scenes.get('mau')
    scene.photos[1].blob = { bytes: new ArrayBuffer(9), type: 'image/jpeg' }
    await db.scenes.put(scene)
  })
  await page.goto('about:blank')
  await page.goto('/#/canh/mau/so?cho=3')
  await expect(page.locator('.compare').getByText('Không mở được tấm ảnh này.')).toBeVisible()
  await (await choosing(page, PICK)).setFiles(UPRIGHT)
  await expect(taken(page)).toBeVisible()
  await button(page, 'Đạt rồi').click()
  await expect(cards(page).nth(2)).toHaveClass('shot')
  expect(await images(page)).toHaveLength(1)
})

test('máy cất chậm: quá một giây thì nói Đang cất ảnh, trong lúc đó mọi nút của ảnh đều khóa. Chọn ảnh khác thì câu báo cũ hết', async ({ page }) => {
  await compare(page)
  await button(page, 'Đạt rồi').click()
  await ready(page)
  await button(page, 'Cách chụp').click()
  await button(page, 'Tôi chụp xong rồi').click()
  await (await choosing(page, 'Chọn ảnh khác')).setFiles(SIDEWAYS)
  await expect.poll(() => fit(page)).toEqual(['contain', 1600, 1200])
  await fill(page, 'images')
  await button(page, 'Đạt rồi').click()
  await expect(page.getByText(FULL)).toBeVisible()
  await (await choosing(page, 'Chọn ảnh khác')).setFiles(UPRIGHT)
  await expect.poll(() => fit(page)).toEqual(['cover', 1200, 1600])
  await expect(page.locator('.warn')).toHaveCount(0)
  await expect(button(page, SKIP)).toHaveCount(0)
  await button(page, 'Đạt rồi').click()
  await expect(page.getByText(FULL)).toBeVisible()
  await fill(page, '')
  const release = await holdStore(page)
  await record(page)
  await button(page, 'Đạt rồi').click()
  for (const name of ['Chọn ảnh khác', 'Chụp lại', 'Đạt rồi', SKIP]) await expect(button(page, name), name).toBeDisabled()
  await expect(page.getByText('Đang cất ảnh', { exact: true })).toBeVisible()
  // Đang thử lại thì chưa nói được hay hỏng
  await expect(page.locator('.warn')).toHaveCount(0)
  const seen = await recorded(page)
  expect(seen.map((s) => s.what)).toEqual(['ảnh', 'ảnh, Đang cất ảnh'])
  expect(seen[1]!.at - seen[0]!.at).toBeGreaterThan(900)
  await release()
  await expect(cards(page).nth(2)).toHaveClass('shot')
  expect((await images(page)).map((i) => i.said)).toEqual([[1200, 1600]])
})

/** Tấm ảnh chọn đầu tiên từ đây mở mãi không xong, tới khi gọi letGo. Các tấm sau mở như thường */
const slowPhotos = (page: Page) =>
  page.evaluate(() => {
    const real = window.createImageBitmap,
      gate = new Promise<void>((letGo) => Object.assign(window, { letGo }))
    window.createImageBitmap = (async (...asked: [Blob]) => ((window.createImageBitmap = real), await gate, real(...asked))) as typeof createImageBitmap
  })
const letGo = (page: Page) => page.evaluate(() => (window as unknown as { letGo: () => void }).letGo())

/** Ghi lại trên màn lần lượt có gì, từ đây. Ghi ngay trong trang: nhìn từ ngoài thì tay chậm hơn một giây là lỡ mất khúc giữa */
const record = (page: Page) =>
  page.evaluate((pick) => {
    const seen: { what: string; at: number }[] = [],
      look = () => {
        const button = [...document.querySelectorAll('button')].find((b) => b.textContent === pick),
          what = [document.querySelector('.compare img') && 'ảnh', ['Đang mở ảnh', 'Đang cất ảnh'].find((t) => document.querySelector('.dock')?.textContent?.includes(t)), button && (button.disabled ? 'nút chọn mờ' : 'nút chọn')].filter(Boolean).join(', ')
        if (what && seen.at(-1)?.what !== what) seen.push({ what, at: performance.now() })
      }
    look()
    new MutationObserver(look).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true })
    Object.assign(window, { seen })
  }, PICK)
const log = (page: Page) => page.evaluate(() => localStorage['so-dang.loi'] ?? '')
const recorded = (page: Page) => page.evaluate(() => (window as unknown as { seen: { what: string; at: number }[] }).seen)

test('ảnh mở chậm: quá một giây thì nói Đang mở ảnh, cả lúc vừa chọn lẫn lúc mở ảnh đã cất', async ({ page }) => {
  const words = page.getByText('Đang mở ảnh', { exact: true })
  await lessonAt(page)
  const chooser = await choosing(page)
  await expect(model(page)).toBeVisible()
  await slowPhotos(page)
  await record(page)
  await chooser.setFiles(UPRIGHT)
  await expect(words).toBeVisible()
  await letGo(page)
  await expect(taken(page)).toBeVisible()
  const first = await recorded(page)
  expect(first.map((s) => s.what)).toEqual(['nút chọn', 'nút chọn mờ', 'Đang mở ảnh, nút chọn mờ', 'ảnh'])
  expect(first[2]!.at - first[1]!.at).toBeGreaterThan(900)
  await button(page, 'Đạt rồi').click()
  await ready(page)
  await button(page, 'Cách chụp').click()
  await page.evaluate(() => {
    const p = IDBObjectStore.prototype,
      { get } = p
    // Đọc xong mà báo trễ hai giây
    p.get = function (this: IDBObjectStore, key: IDBValidKey) {
      const asked = get.call(this, key)
      if (this.name !== 'images') return asked
      const late = new EventTarget() as unknown as IDBRequest
      Object.defineProperties(late, { result: { get: () => asked.result }, error: { get: () => asked.error }, source: { value: this }, transaction: { value: this.transaction } })
      const store = this,
        until = Date.now() + 2_000
      asked.onsuccess = function wait(e) {
        if (Date.now() < until) store.count().onsuccess = wait
        else late.onsuccess?.call(late, { ...e, target: late, type: 'success', stopPropagation() {}, preventDefault() {} } as unknown as Event)
      }
      return late
    } as typeof p.get
  })
  await record(page)
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(taken(page)).toBeVisible()
  // Đang đọc ảnh cũ thì chưa mời chọn ảnh mới: nút hiện ra rồi biến mất là chớp mắt
  expect((await recorded(page)).map((s) => s.what)).toEqual(['Đang mở ảnh', 'ảnh'])
})

test('đang mở ảnh khác thì chưa bấm Đạt rồi được: bấm lúc đó là nhận nhầm ảnh cũ', async ({ page }) => {
  await compare(page)
  await button(page, 'Đạt rồi').click()
  await ready(page)
  await button(page, 'Cách chụp').click()
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(button(page, 'Đạt rồi')).toBeEnabled()
  const chooser = await choosing(page, 'Chọn ảnh khác')
  await slowPhotos(page)
  await chooser.setFiles(SIDEWAYS)
  await expect(button(page, 'Đạt rồi')).toBeDisabled()
  await letGo(page)
  await expect.poll(() => fit(page)).toEqual(['contain', 1600, 1200])
  await button(page, 'Đạt rồi').click()
  await expect.poll(async () => (await images(page)).map((i) => i.said)).toEqual([[1600, 1200]])
})

test('ảnh có mặt người không đi đâu cả: từ lúc chọn tới lúc cất, không yêu cầu nào ra ngoài app, không dấu vết ở sổ lỗi', async ({ page, context, baseURL }) => {
  await page.addInitScript((aiKey) => (localStorage['so-dang.cai-dat'] = JSON.stringify({ aiKey, aiConsentAt: '2026-12-24T03:00:00.000Z', autoPlay: true })), KEY)
  // Nghe ở cả trình duyệt: thứ đi qua service worker thì page không thấy
  const asked: string[] = []
  context.on('request', (r) => asked.push(r.url()))
  await compare(page)
  await links(page).first().click()
  await button(page, 'Về So với mẫu').click()
  await button(page, 'Đạt rồi').click()
  await expect(cards(page).nth(2)).toHaveClass('shot')
  await button(page, 'Cách chụp').click()
  await button(page, 'Tôi chụp xong rồi').click()
  await expect(taken(page)).toBeVisible()
  expect(asked.length).toBeGreaterThan(0)
  expect(asked.filter((u) => !u.startsWith(baseURL!) && !u.startsWith('blob:') && !u.startsWith('data:'))).toEqual([])
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => /loi|anh/.test(k)))).toEqual([])
})

test('màn vừa với máy 360, 390, 430 và cửa sổ thấp: không tràn ngang, cuộn được tới mọi thứ', async ({ page }) => {
  for (const [width, height] of [[360, 780], [390, 844], [430, 932], [390, 664]] as const) {
    await page.setViewportSize({ width, height })
    await compare(page)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `rộng ${width}`).toBe(width)
    const box = (await page.locator('.compare').boundingBox())!
    expect([Math.round(box.x), Math.round(box.width)]).toEqual([16, width - 32])
    // Câu dưới hình không nằm khuất sau hai nút khi đã cuộn hết
    await page.evaluate(() => scrollTo(0, 9999))
    const text = (await page.locator('.off').boundingBox())!,
      row = (await button(page, 'Đạt rồi').boundingBox())!
    expect(text.y + text.height, `${width} x ${height}`).toBeLessThanOrEqual(row.y)
    expect(row.height).toBeGreaterThanOrEqual(44)
  }
})

test('chữ to cỡ nào, máy rộng cỡ nào thì dấu phẩy cũng đi liền sau chữ, không rớt xuống đầu dòng, không trôi ra lề', async ({ page }) => {
  await compare(page)
  // Theo mẫu: liên kết nào vừa một dòng thì nằm trọn một dòng
  expect(await links(page).evaluateAll((all) => all.map((a) => a.getClientRects().length))).toEqual([1, 1])
  // Chạm như chạm nút: hai dòng liền nhau không có khe nào chạm hụt, chạm đúp không phóng to trang
  const [first, second] = await links(page).evaluateAll((all) => all.map((a) => a.getBoundingClientRect().toJSON() as DOMRect))
  expect(first!.bottom).toBeGreaterThanOrEqual(second!.top)
  await expect(links(page).first()).toHaveCSS('touch-action', 'manipulation')
  const strays = await page.locator('.off').evaluate((p) => {
    const found: string[] = [],
      letter = (text: Node, at: number) => {
        const r = document.createRange()
        r.setStart(text, at)
        r.setEnd(text, at + 1)
        return r.getBoundingClientRect()
      }
    for (let width = 280; width <= 400; width += 4)
      for (const size of [16, 18, 21, 24]) {
        Object.assign(p.style, { width: `${width}px`, fontSize: `${size}px` })
        for (const link of p.querySelectorAll('.link')) {
          const words = document.createTreeWalker(p, NodeFilter.SHOW_TEXT)
          words.currentNode = link.lastChild!
          const { textContent: said } = link,
            last = letter(link.lastChild!, link.lastChild!.textContent!.length - 1),
            next = words.nextNode()!,
            mark = letter(next, 0)
          if (!/^[,.]/.test(next.textContent!) || Math.abs(mark.left - last.right) > 1 || Math.abs(mark.bottom - last.bottom) > 2) found.push(`${width}, chữ ${size}: ${said}`)
        }
        // Chữ vẫn xuống dòng được
        if (p.scrollWidth > width) found.push(`${width}, chữ ${size}: tràn ${p.scrollWidth}`)
      }
    return found
  })
  expect(strays).toEqual([])
})
