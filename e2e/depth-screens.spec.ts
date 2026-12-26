// Phiếu 2-5: tắt, bật, so hai cách ở màn Cách chụp; hai tab chiều sâu và góc máy trong thư viện.
import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { firstOpen, serveBuilt, type BuiltApp } from './built-app'
import { PHOTOS } from './fake-google'
import { atStep, button, cards, dialog, doubleTap, middle, stage, steps, still, test } from './scene-page'

test.describe.configure({ mode: 'parallel' })

const DEEP = 'Có chiều sâu',
  PLAIN = 'Chụp thường',
  // Chỗ thứ mấy trong cảnh Phố đèn lồng, tên bài khi bật và khi tắt
  WAYS = [
    [1, 'Kéo nền lại gần', 'Toàn thân cao hơn'],
    [2, 'Đường dẫn vào người', 'Bước đi, nhìn sang bên'],
    [3, 'Khung trong khung', 'Cận mặt'],
    [4, 'Tiền cảnh che góc', 'Cận mặt'],
    [5, 'Tách khỏi nền', 'Nửa người'],
    [7, 'Soi bóng nước', 'Cảnh rộng, người nhỏ'],
  ] as const,
  LOW = 6,
  title = (page: Page) => page.getByRole('heading', { name: /^Bố cục: / }),
  called = (name: string) => `Bố cục: ${name.toLowerCase()}`,
  ways = (page: Page) => page.getByRole('group', { name: 'Chụp kiểu nào' }),
  open = async (page: Page, cho: number, hinh: 'canh' | 'chup' = 'chup') => {
    await page.goto(`/#/canh/mau-sau?cho=${cho}&hinh=${hinh}`)
    if (hinh === 'chup') await atStep(page, 'shoot-0')
    else await expect(stage(page)).toHaveAttribute('data-ready', /[12]/)
  },
  /** Cả bài: tên, từng câu, bảng dưới bài */
  whole = async (page: Page) => [await title(page).innerText(), ...(await steps(page).allInnerTexts()), await page.locator('dl.facts').innerText()],
  /** Chỗ thứ mấy như đang nằm trong máy, kèm chiều sâu */
  kept = (page: Page, cho: number) =>
    page.evaluate(async (i) => {
      const db = '/src/data/db.ts',
        { getScene } = await import(/* @vite-ignore */ db)
      return JSON.parse(JSON.stringify((await getScene('mau-sau')).shots[i]))
    }, cho - 1),
  /** Hình trên một canvas thu còn 48 × 60 ô, để so hai hình ở máy nét nào cũng như nhau */
  glance = (page: Page, selector: string) =>
    page.locator(selector).evaluate((c: HTMLCanvasElement) => {
      const s = document.createElement('canvas')
      s.width = 48
      s.height = 60
      const x = s.getContext('2d')!
      x.imageSmoothingQuality = 'high'
      x.drawImage(c, 0, 0, 48, 60)
      return [...x.getImageData(0, 0, 48, 60).data]
    }),
  /** Phông tới sau thì chữ rộng khác: đo bề rộng chữ phải đợi */
  lettered = (page: Page) => page.evaluate(() => document.fonts.ready.then(() => undefined)),
  /** Bao nhiêu trong 2880 ô đổi hẳn màu. Vẽ lại đúng hình cũ thì là 0 */
  apart = (a: number[], b: number[]) => a.filter((_, i) => i % 4 === 0 && [0, 1, 2].some((k) => Math.abs(a[i + k]! - b[i + k]!) > 10)).length

for (const [cho, name, plain] of WAYS)
  test(`${name}: tắt thì ra bài thường, bật lại đúng bài cũ, tải lại vẫn nhớ`, async ({ page }) => {
    await open(page, cho)
    await expect(title(page)).toHaveText(called(name))
    await expect(button(page, DEEP)).toHaveAttribute('aria-pressed', 'true')
    const before = await whole(page),
      { depth } = await kept(page, cho)
    expect(depth).toBeTruthy()
    await button(page, PLAIN).click()
    await expect(title(page)).toHaveText(called(plain))
    await expect(button(page, PLAIN)).toHaveAttribute('aria-pressed', 'true')
    await atStep(page, 'shoot-0')
    // AI viết chỗ người chụp đứng cho cách có chiều sâu, giờ không còn đúng
    await expect(page.locator('dl.facts dt')).toHaveText(['Sáng', 'Dọn'])
    const off = await whole(page)
    await expect.poll(async () => (await kept(page, cho)).depthOff).toBe(true)
    expect((await kept(page, cho)).depth).toEqual(depth)
    await page.reload()
    await atStep(page, 'shoot-0')
    expect(await whole(page)).toEqual(off)
    await button(page, DEEP).click()
    await expect(title(page)).toHaveText(called(name))
    await atStep(page, 'shoot-0')
    expect(await whole(page)).toEqual(before)
    await expect.poll(async () => (await kept(page, cho)).depthOff ?? false).toBe(false)
  })

test('kéo nền lại gần, chỉnh sang 1x: ra bài thường, không còn hai nút. Chỉnh lại 3x thì bài cũ trở lại', async ({ page }) => {
  await open(page, 1)
  const before = await whole(page),
    { depth } = await kept(page, 1),
    zoom = async (z: string) => {
      await button(page, 'Chỉnh cách chụp').click()
      await still(page)
      await button(page, z).click()
      await expect(button(page, z)).toHaveAttribute('aria-pressed', 'true')
      const told = await dialog(page).locator('.tell').innerText()
      await button(page, 'Xong').click()
      await expect(dialog(page)).toHaveCount(0)
      await atStep(page, 'shoot-0')
      return told
    }
  // Câu dưới hình trong màn chỉnh là câu của bài sắp ra, không còn nói tới tòa tháp
  const near = await zoom('1x')
  expect(near).not.toContain('tòa tháp')
  const lines = (await steps(page).allInnerTexts()).map((t) => t.split('\n').at(-1)!.trim())
  for (const said of near.split(/\. |\.$/).slice(1).filter(Boolean)) expect(lines).toContain(said)
  await expect(title(page)).toHaveText(called('Toàn thân cao hơn'))
  await expect(steps(page).filter({ hasText: '1x' })).toHaveText([/Để 1x$/])
  await expect(ways(page)).toHaveCount(0)
  await expect(page.getByText('nên bật lên cũng chưa có chiều sâu')).toHaveCount(0)
  await expect.poll(async () => (await kept(page, 1)).shot?.zoom).toBe('1x')
  expect((await kept(page, 1)).depth).toEqual(depth)
  // Màn chỉnh vẫn biết tòa tháp ở đâu: vừa chọn 3x là khung chừa chỗ cho nó, đúng như bài sắp ra
  const told = await zoom('3x')
  expect(told).toContain('tòa tháp')
  await expect(title(page)).toHaveText(called('Kéo nền lại gần'))
  await expect(button(page, DEEP)).toHaveAttribute('aria-pressed', 'true')
  expect(await whole(page)).toEqual(before)
})

test('vật cao, bài lấy trọn phía sau vốn để 1x: bấm 1x, hay 2x rồi 1x, thì bài và ba nút còn nguyên. 1x lưu từ bản cũ cũng vậy', async ({ page }) => {
  await open(page, 1)
  const put = async (shot: { zoom: string } | null) => {
    await page.evaluate(async (shot) => {
      const db = '/src/data/db.ts',
        { getScene, updateShot } = await import(/* @vite-ignore */ db),
        { id, depth } = (await getScene('mau-sau')).shots[0]
      await updateShot('mau-sau', id, { shot, depth: { ...depth, label: 'nhà thờ', box: [20, 300, 470, 700] } })
    }, shot)
    await page.reload()
    await atStep(page, 'shoot-0')
  }
  await put(null)
  await expect(title(page)).toHaveText(called('Lấy trọn phía sau'))
  const before = await whole(page)
  for (const zooms of [['1x'], ['2x', '1x']]) {
    await button(page, 'Chỉnh cách chụp').click()
    await still(page)
    for (const z of zooms) await button(page, z).click()
    await expect(dialog(page).locator('.tell')).toContainText('ngồi xuống, để máy ngang gối, bấm 1x')
    await button(page, 'Xong').click()
    await expect(dialog(page)).toHaveCount(0)
    await atStep(page, 'shoot-0')
    expect(await whole(page), zooms.join(' rồi ')).toEqual(before)
    await expect(ways(page)).toBeVisible()
  }
  await put({ zoom: '1x' })
  expect(await whole(page)).toEqual(before)
  await button(page, 'So hai cách').click()
  await expect(picks(page).locator('span')).toHaveText([/bấm 1x$/, /bấm 1x$/])
  await button(page, 'Đóng').click()
  // Mở màn chỉnh cũng thấy đúng bài đó
  await button(page, 'Chỉnh cách chụp').click()
  await expect(dialog(page).locator('.tell')).toContainText('ngồi xuống, để máy ngang gối, bấm 1x')
})

test('dải thẻ không ghi cỡ hình đoán rồi mới sửa: chữ hiện ra là đúng luôn', async ({ page }) => {
  // Ghi lại mọi chữ từng hiện dưới từng thẻ
  await page.addInitScript(() => {
    const seen: Record<number, string[]> = ((window as unknown as { seen: Record<number, string[]> }).seen = {})
    new MutationObserver(() =>
      document.querySelectorAll('.results button b').forEach((b, i) => {
        const text = b.textContent!.trim()
        if (text && !(seen[i] ??= []).includes(text)) seen[i]!.push(text)
      }),
    ).observe(document, { subtree: true, childList: true, characterData: true })
  })
  await open(page, 1, 'canh')
  // Máy chậm vẽ bảy người lâu hơn 15 giây, mà bài này không đo tốc độ
  await expect(page.locator('.results canvas[data-ready="1"]')).toHaveCount(7, { timeout: 60_000 })
  // Hình của thẻ xong trước, chữ hiện ở nhịp vẽ kế tiếp
  await expect(page.locator('.results button b').filter({ hasText: /\S/ })).toHaveCount(7)
  expect(await page.evaluate(() => Object.values((window as unknown as { seen: Record<number, string[]> }).seen).map((a) => a.join(', ')))).toEqual([
    'Toàn thân',
    'Cảnh rộng',
    'Cảnh rộng',
    'Cận mặt',
    'Nửa người',
    'Toàn thân',
    'Cảnh rộng',
  ])
})

test('góc máy thấp và cảnh không có chiều sâu thì không có hai nút', async ({ page }) => {
  await open(page, LOW)
  await expect(title(page)).toHaveText(called('Góc máy thấp'))
  await expect(ways(page)).toHaveCount(0)
  await page.goto('/#/canh/mau?cho=1&hinh=chup')
  await expect(title(page)).toHaveText(called('Toàn thân cao hơn'))
  await expect(ways(page)).toHaveCount(0)
})

test('cảnh không AI: nửa người và cận mặt có chiều sâu, toàn thân thì không, tựa tường thì không', async ({ page }) => {
  const pictures = page.locator('.results canvas[data-ready="1"]'),
    AHEAD = 'Đưa người mẫu ra trước ba bước',
    shots = () =>
      page.evaluate(async () => {
        const db = '/src/data/db.ts',
          { getScene } = await import(/* @vite-ignore */ db)
        return JSON.parse(JSON.stringify((await getScene(location.hash.split(/[/?]/)[2])).shots))
      }),
    go = async (card: number) => {
      await cards(page).nth(card).click()
      await button(page, 'Cách chụp').click()
      await atStep(page, 'shoot-0')
    }
  await page.goto('/#/canh/moi')
  await page.getByLabel('Ảnh của chỗ đó').setInputFiles(PHOTOS)
  await button(page, 'Gợi ý cho tôi').click()
  await expect(pictures).toHaveCount(3)
  for (const [card, deep] of [false, true, true].entries()) {
    await go(card)
    await expect(steps(page).filter({ hasText: AHEAD })).toHaveCount(deep ? 1 : 0)
    for (const name of [DEEP, PLAIN, 'So hai cách']) await expect(button(page, name)).toHaveCount(deep ? 1 : 0)
    await button(page, 'Chọn chỗ').click()
  }
  await button(page, 'Tường').click()
  await expect.poll(async () => (await shots()).map((s: { poseId: string; depth?: object }) => [s.poseId, !!s.depth])).toEqual([
    ['tua-tuong-co-chan', false],
    ['khoanh-tay-tua-tuong', false],
    ['nghieng-mat-phia-sang', true],
  ])
  await go(1)
  await expect(steps(page).filter({ hasText: AHEAD })).toHaveCount(0)
  await expect(ways(page)).toHaveCount(0)
  await button(page, 'Chọn chỗ').click()
  // Đang chụp thường mà đổi sang dáng phải có lan can: trong máy không còn cách cũ, cũng không còn dấu nằm trơ
  await go(2)
  await expect(title(page)).toHaveText(called('Tách khỏi nền'))
  await button(page, PLAIN).click()
  await expect(title(page)).toHaveText(called('Cận mặt'))
  await expect.poll(async () => (await shots())[2].depthOff).toBe(true)
  await button(page, 'Chọn chỗ').click()
  await button(page, 'Đổi dáng').click()
  await page.getByRole('group', { name: 'Đổi dáng' }).getByRole('button', { name: 'Gác tay lan can, quay mặt lại' }).click()
  await expect.poll(async () => (await shots())[2].poseId).toBe('gac-tay-lan-can')
  expect((await shots())[2].depth).toBeNull()
  expect((await shots())[2]).not.toHaveProperty('depthOff')
  await button(page, 'Cách chụp').click()
  await atStep(page, 'shoot-0')
  await expect(ways(page)).toHaveCount(0)
})

test('đang tắt thì dải thẻ, khung vàng và màn chỉnh đều theo cách thường', async ({ page }) => {
  const seen = async () => {
    await open(page, 2, 'canh')
    await expect(page.locator('.results canvas[data-ready="1"]')).toHaveCount(7)
    // Chiều cao ổn định rồi mới lấy hình: đủ hai người trên tấm 1
    await expect(stage(page)).toHaveAttribute('data-ready', '2')
    const card = await glance(page, '.results button:nth-child(2) canvas'),
      board = await glance(page, '.stage canvas'),
      name = await cards(page).nth(1).locator('b').innerText(),
      why = await page.getByText('Hai dãy nhà và lối đá').count()
    await button(page, 'Chỉnh cách chụp').click()
    await still(page)
    const tell = await dialog(page).locator('.tell').innerText()
    await dialog(page).getByRole('button', { name: 'Hủy' }).click()
    await expect(dialog(page)).toHaveCount(0)
    return { card, board, name, tell, why }
  }
  const on = await seen()
  expect(on).toMatchObject({ name: 'Cảnh rộng', why: 1 })
  expect(on.tell).toContain('bấm 1x')
  await button(page, 'Cách chụp').click()
  await button(page, PLAIN).click()
  await expect.poll(async () => (await kept(page, 2)).depthOff).toBe(true)
  const off = await seen()
  expect(off).toMatchObject({ name: 'Toàn thân', why: 0 })
  expect(off.tell).toContain('bấm 2x')
  expect(apart(on.card, off.card)).toBeGreaterThan(1000)
  // Trên tấm ảnh chỉ có khung vàng đổi, nét mảnh nên ít ô hơn
  expect(apart(on.board, off.board)).toBeGreaterThan(20)
})

test('đang tắt mà kéo người, lật người, chỉnh dáng, chỉnh khung: chiều sâu trong máy còn nguyên, bật lại vẫn dùng được', async ({ page }) => {
  await open(page, 1)
  const { depth } = await kept(page, 1)
  await button(page, PLAIN).click()
  await button(page, 'Chỉnh cách chụp').click()
  await still(page)
  await dialog(page).getByRole('button', { name: 'Ngực' }).click()
  await dialog(page).getByRole('button', { name: 'Xong' }).click()
  await expect(dialog(page)).toHaveCount(0)
  await expect.poll(async () => (await kept(page, 1)).shot?.cameraHeight).toBe('ngang_nguc')
  await expect(steps(page).nth(1)).toContainText('ngang ngực')
  await button(page, 'Chọn chỗ').click()
  await expect(stage(page)).toHaveAttribute('data-ready', '2')
  await button(page, 'Chỉnh dáng').click()
  await still(page)
  await dialog(page).getByRole('button', { name: 'Tay', exact: true }).click()
  await dialog(page).getByRole('button', { name: 'Chống hông', exact: true }).click()
  await dialog(page).getByRole('button', { name: 'Xong' }).click()
  await expect(page.locator('h2')).toContainText(', đã chỉnh')
  await button(page, 'Lật người').click()
  await stage(page).focus()
  await page.keyboard.press('ArrowRight')
  await expect.poll(async () => (await kept(page, 1)).x).toBeCloseTo(0.384, 3)
  const now = await kept(page, 1)
  expect(now).toMatchObject({ depth, depthOff: true, mirrored: true, mine: true })
  expect(now.edit).toBeTruthy()
  await button(page, 'Cách chụp').click()
  await expect(title(page)).toHaveText(called('Toàn thân cao hơn'))
  // So hai cách trên chính chỗ đã chỉnh, rồi chọn lại cách có chiều sâu
  await button(page, 'So hai cách').click()
  await drawn(page)
  await expect(picks(page).nth(0)).toHaveAttribute('aria-pressed', 'true')
  await picks(page).nth(1).click()
  await expect(title(page)).toHaveText(called('Kéo nền lại gần'))
  await expect(steps(page).nth(1)).toContainText('ngang ngực')
  await expect.poll(async () => (await kept(page, 1)).depthOff ?? false).toBe(false)
  expect(await kept(page, 1)).toMatchObject({ depth, edit: now.edit, shot: now.shot, x: now.x })
})

test('đang tắt mà kéo người ra khỏi lối đi: nói trước là bật lên cũng chưa có chiều sâu, kéo về thì có lại', async ({ page }) => {
  await open(page, 2)
  await button(page, PLAIN).click()
  await expect(button(page, 'So hai cách')).toBeVisible()
  await button(page, 'Chọn chỗ').click()
  // Đợi đúng hình của Chọn chỗ: đặt con trỏ vào hình của bài sắp bị gỡ thì phím mũi tên không tới người
  await expect(stage(page)).toHaveAttribute('data-ready', '2')
  await stage(page).focus()
  // Đi hẳn khỏi lối đi lát đá
  for (let i = 0; i < 22; i++) await page.keyboard.press('ArrowRight')
  await expect.poll(async () => (await kept(page, 2)).x).toBeGreaterThan(0.93)
  await button(page, 'Cách chụp').click()
  await expect(button(page, PLAIN)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Đã đổi dáng, đổi khung hoặc dời người, nên bật lên cũng chưa có chiều sâu.')).toBeVisible()
  await expect(button(page, 'So hai cách')).toHaveCount(0)
  // Bật thì hết hai nút, vì bài đang là bài thường. Kéo người về lối đi thì bài cũ trở lại
  await button(page, DEEP).click()
  await expect(ways(page)).toHaveCount(0)
  await button(page, 'Chọn chỗ').click()
  await expect(stage(page)).toHaveAttribute('data-ready', '2')
  await stage(page).focus()
  for (let i = 0; i < 22; i++) await page.keyboard.press('ArrowLeft')
  await expect.poll(async () => (await kept(page, 2)).x).toBeLessThan(0.55)
  await button(page, 'Cách chụp').click()
  await expect(title(page)).toHaveText(called('Đường dẫn vào người'))
  await expect(ways(page)).toBeVisible()
})

test('bấm qua lại hai nút thật nhanh lúc bài đang chạy: hình, chữ và máy cùng theo lần bấm cuối', async ({ page }) => {
  await open(page, 3)
  await steps(page).nth(2).click()
  // Mỗi cú cách nhau một khung hình: ngón tay nhanh mấy thì giữa hai cú app cũng kịp vẽ lại
  const press = (times: number) =>
    page.evaluate(
      async ({ names, times }) => {
        for (let i = 0; i < times; i++) {
          ;[...document.querySelectorAll('button')].find((b) => b.textContent === names[i % 2])!.click()
          await new Promise(requestAnimationFrame)
        }
      },
      { names: [PLAIN, DEEP], times },
    )
  await press(9)
  await expect(title(page)).toHaveText(called('Cận mặt'))
  await expect(button(page, PLAIN)).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(async () => (await kept(page, 3)).depthOff).toBe(true)
  await press(8)
  await expect(title(page)).toHaveText(called('Khung trong khung'))
  await expect(button(page, DEEP)).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(async () => (await kept(page, 3)).depthOff ?? false).toBe(false)
  // Bấm lại nút đang chọn thì bài không chạy lại từ đầu: vẫn đang dừng ở bước đó
  await steps(page).nth(3).click()
  await button(page, 'Tạm dừng').click()
  await button(page, DEEP).click()
  await expect(button(page, 'Chạy tiếp')).toBeVisible()
  await atStep(page, 'shoot-3')
})

/** Phần nằm sau tấm so hai cách: có bấm được không, có cuộn được không, bài chạy tới đâu */
const behind = (page: Page) =>
    page.evaluate(() => ({
      locked: document.getElementById('root')!.inert,
      scroll: getComputedStyle(document.documentElement).overflowY,
      played: [...document.querySelectorAll<HTMLElement>('.bars i')].map((i) => i.style.transform),
    })),
  sheet = (page: Page) => page.getByRole('dialog', { name: 'So hai cách' }),
  picks = (page: Page) => sheet(page).locator('.both button'),
  drawn = (page: Page) => expect(sheet(page).locator('canvas[data-ready="1"]')).toHaveCount(2)

test('so hai cách: trái là chụp thường, phải là có chiều sâu, chạm hình nào thì theo cách đó', async ({ page }) => {
  await open(page, 1)
  await button(page, 'So hai cách').click()
  await drawn(page)
  await expect(picks(page).locator('b')).toHaveText([PLAIN, DEEP])
  await expect(picks(page).locator('span')).toHaveText(['Cách 3 bước, bấm 1x', 'Cách 8 bước, bấm 3x'])
  await expect(picks(page).nth(1)).toHaveAttribute('aria-pressed', 'true')
  expect(apart(await glance(page, '.both button:nth-child(1) canvas'), await glance(page, '.both button:nth-child(2) canvas'))).toBeGreaterThan(1000)
  // Phía sau đứng yên: bài đang chạy dở thì dừng, trang không cuộn, không bấm được nút nào
  const held = await behind(page)
  expect(held).toMatchObject({ locked: true, scroll: 'hidden' })
  await page.waitForTimeout(300)
  expect(await behind(page)).toEqual(held)
  await picks(page).nth(0).click()
  await expect(sheet(page)).toHaveCount(0)
  await expect(title(page)).toHaveText(called('Toàn thân cao hơn'))
  await expect.poll(async () => (await kept(page, 1)).depthOff).toBe(true)
  // Đang chụp thường thì hình bên trái được khoanh, chọn hình bên phải là về bài cũ
  await button(page, 'So hai cách').click()
  await drawn(page)
  await expect(picks(page).nth(0)).toHaveAttribute('aria-pressed', 'true')
  await picks(page).nth(1).click()
  await expect(title(page)).toHaveText(called('Kéo nền lại gần'))
  await expect(page).toHaveURL(/cho=1&hinh=chup$/)
})

test('đang so mà bấm lùi, Đóng, chạm ra ngoài, bấm Escape: chỉ đóng hình so sánh, bài vẫn ở bước đang xem', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => (location.hash = '#/canh/mau-sau?cho=4&hinh=chup'))
  await atStep(page, 'shoot-0')
  await steps(page).nth(2).click()
  await button(page, 'Tạm dừng').click()
  const closes = [
    () => page.goBack(),
    () => sheet(page).getByRole('button', { name: 'Đóng' }).click(),
    () => page.touchscreen.tap(195, 60),
    () => page.keyboard.press('Escape'),
    // Bấm hai lần liền một nhịp: chỉ lùi một bước
    () =>
      page.evaluate(() => {
        const b = [...document.querySelectorAll<HTMLElement>('.versus .link')][0]!
        b.click()
        b.click()
      }),
  ]
  for (const close of closes) {
    await button(page, 'So hai cách').click()
    await expect(sheet(page)).toBeVisible()
    await close()
    await expect(sheet(page)).toHaveCount(0)
    await expect(title(page)).toHaveText(called('Tiền cảnh che góc'))
    await atStep(page, 'shoot-2')
    await expect(page).toHaveURL(/cho=4&hinh=chup$/)
    // Chạm lại đúng chỗ cũ trong 0,4 giây thì app coi là chạm đúp và bỏ qua
    await page.waitForTimeout(400)
  }
  // Bấm mở hai lần liền một nhịp cũng chỉ mở một lần: lùi một bước là về bài
  await button(page, 'So hai cách').evaluate((b: HTMLElement) => {
    b.click()
    b.click()
  })
  await expect(sheet(page)).toBeVisible()
  await page.goBack()
  await expect(sheet(page)).toHaveCount(0)
  await atStep(page, 'shoot-2')
  // Màn phía sau bấm lại được, và lùi thêm lần nữa mới rời khỏi cảnh
  await button(page, 'Chạy tiếp').click()
  await expect(button(page, 'Tạm dừng')).toBeVisible()
  await page.goBack()
  await expect(button(page, 'Chụp cảnh mới')).toBeVisible()
})

test('chạm đúp vào "So hai cách" không chọn nhầm hình, mở rồi đóng liền không để lại hình đang vẽ dở', async ({ page }) => {
  await doubleTap(page, 200, async () => {
    await page.goto('about:blank')
    await open(page, 2)
    await steps(page).nth(1).scrollIntoViewIfNeeded()
    return middle(button(page, 'So hai cách'))
  })
  await drawn(page)
  await expect(picks(page).nth(1)).toHaveAttribute('aria-pressed', 'true')
  expect((await kept(page, 2)).depthOff ?? false).toBe(false)
  const canvases = await sheet(page).locator('canvas').elementHandles()
  await page.goBack()
  await expect(sheet(page)).toHaveCount(0)
  // Trả bộ nhớ của hai hình
  for (const c of canvases) expect(await c.evaluate((el) => [(el as HTMLCanvasElement).width, (el as HTMLCanvasElement).height])).toEqual([0, 0])
  await button(page, 'So hai cách').click()
  await page.goBack()
  await expect(sheet(page)).toHaveCount(0)
  await expect(title(page)).toHaveText(called('Đường dẫn vào người'))
})

test('chạm đúp vào một hình đang so: chọn cách đó rồi thôi, không nhảy luôn sang bước nằm ngay phía sau', async ({ page }) => {
  await doubleTap(page, 150, async () => {
    await page.goto('about:blank')
    await open(page, 1)
    // Cuộn cho các bước của bài nằm ở nửa dưới, đúng chỗ tấm so hai cách sẽ phủ lên
    await button(page, 'So hai cách').evaluate((b) => scrollBy(0, b.getBoundingClientRect().top - innerHeight * 0.55))
    await button(page, 'So hai cách').click()
    await drawn(page)
    // Chỗ vừa nằm trên hình bên trái, vừa nằm trên một bước của bài phía sau
    const spot = await page.evaluate(() => {
      const card = document.querySelector('.both button')!.getBoundingClientRect()
      for (const step of [...document.querySelectorAll('.steps button')].slice(1)) {
        const { top, bottom } = step.getBoundingClientRect(),
          y = (top + bottom) / 2
        if (y > card.top + 20 && y < card.bottom - 20) return [card.left + card.width / 2, y] as const
      }
      return null
    })
    expect(spot, 'có một bước nằm sau hình bên trái').not.toBeNull()
    return spot!
  })
  await expect(title(page)).toHaveText(called('Toàn thân cao hơn'))
  await atStep(page, 'shoot-0')
})

test('tải lại lúc đang so: hình so sánh mở lại, đóng thì vẫn ở cảnh đó', async ({ page }) => {
  await open(page, 7)
  await button(page, 'So hai cách').click()
  await drawn(page)
  await page.reload()
  await drawn(page)
  await sheet(page).getByRole('button', { name: 'Đóng' }).click()
  await expect(sheet(page)).toHaveCount(0)
  await expect(title(page)).toHaveText(called('Soi bóng nước'))
  // Đường dẫn cũ trỏ vào chỗ không có hai cách thì tự về bài, không kẹt
  await page.goto('about:blank')
  await page.goto(`/#/canh/mau-sau?cho=${LOW}&hinh=chup&so=1`)
  await expect(title(page)).toHaveText(called('Góc máy thấp'))
  await expect(sheet(page)).toHaveCount(0)
  await expect(page).toHaveURL(/hinh=chup$/)
  await button(page, 'Tạm dừng').click()
})

test('cảnh của AI: chỗ AI gắn chiều sâu thì có hai nút, chỗ không gắn thì không, kể cả ở màn hẹp và khi máy bật Giảm chuyển động', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 360, height: 664 })
  await page.goto('/#/canh/mau?cho=1&hinh=canh')
  await expect(stage(page)).toHaveAttribute('data-ready', '2')
  const answer = JSON.parse(readFileSync('mau/ket-qua-ai-mau.json', 'utf8'))
  answer.shots[0].depth = { kind: 'tach_nen', label: 'tường vàng', box_2d: [200, 100, 800, 900] }
  await page.evaluate(async (raw) => {
    const [reader, store, engine] = ['/src/ai/read-result.ts', '/src/data/db.ts', '/src/ve/index.ts'],
      { readResult, placeShot } = await import(/* @vite-ignore */ reader!),
      { db } = await import(/* @vite-ignore */ store!),
      { poses } = await import(/* @vite-ignore */ engine!),
      sample = await db.scenes.get('mau'),
      { scene } = readResult(raw, { photoCount: 3, people: 1, poses })
    const shots = scene.shots.map((a: { photo: number }, i: number) => {
      const { id, width, height, focal35, horizon } = sample.photos[a.photo]
      return { ...placeShot(a, { id: `${id}@thu`, image: null, width, height, focal35, horizon, number: 1 }).spot, id: `ai-${i}`, photo: a.photo, doubtful: false }
    })
    await db.scenes.put({ ...sample, id: 'cua-ai', source: 'ai', shots })
  }, JSON.stringify(answer))
  await page.goto('about:blank')
  await page.goto('/#/canh/cua-ai?cho=1&hinh=chup')
  await atStep(page, 'shoot-0')
  await expect(title(page)).toHaveText(called('Tách khỏi nền'))
  await expect(steps(page)).toContainText(['Đừng đứng dính vào tường vàng'])
  for (const b of await page.locator('.ways button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await button(page, 'So hai cách').click()
  await drawn(page)
  // Cả hai hình, dòng chữ và nút Đóng đều nằm trong màn thấp
  for (const part of [picks(page).nth(0), picks(page).nth(1), sheet(page).getByRole('button', { name: 'Đóng' })]) await expect(part).toBeInViewport({ ratio: 1 })
  await picks(page).nth(0).click()
  await expect(title(page)).toHaveText(called('Toàn thân cao hơn'))
  // Chữ nằm giữa nút chứ không tràn về một bên, và hàng nút không dính vào tên bài khi tên xuống hai dòng
  await lettered(page)
  const room = await page.evaluate(() => {
    const text = (e: Element) => {
      const r = document.createRange()
      r.selectNodeContents(e)
      return r.getBoundingClientRect()
    }
    return {
      uneven: [...document.querySelectorAll('.ways .pick button')].map((b) => Math.abs(text(b).left - b.getBoundingClientRect().left - (b.getBoundingClientRect().right - text(b).right))),
      below: document.querySelector('.ways')!.getBoundingClientRect().top - text(document.querySelector('.head h3')!).bottom,
    }
  })
  for (const px of room.uneven) expect(px).toBeLessThan(2)
  expect(room.below).toBeGreaterThanOrEqual(5)
  await button(page, 'Chọn chỗ').click()
  await cards(page).nth(1).click()
  await button(page, 'Cách chụp').click()
  await atStep(page, 'shoot-0')
  await expect(ways(page)).toHaveCount(0)
})

/* ---------- Thư viện: hai tab mới ---------- */
const tabs = (page: Page) => page.getByRole('group', { name: 'Xem gì' }).getByRole('button'),
  tiles = (page: Page) => page.locator('.cards > li'),
  tile = (page: Page, name: string) => tiles(page).filter({ has: page.locator('b').getByText(name, { exact: true }) }),
  /** Ảnh nào cũng hiện ra được. Ảnh để loading=lazy, nên kéo hết trang */
  allShown = async (page: Page, count: number) => {
    const pictures = page.locator('.cards img')
    await expect(pictures).toHaveCount(count)
    for (const img of await pictures.all()) {
      await img.scrollIntoViewIfNeeded()
      await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(660)
    }
  }

test('bốn tab của thư viện vừa một hàng, tab nào mở mới tải ảnh tab đó', async ({ page }) => {
  const asked: string[] = []
  page.on('request', (r) => r.url().includes('/goc-may/') && asked.push(r.url().split('/').pop()!))
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/#/dang')
  await expect(tabs(page)).toHaveText(['32 dáng', '9 bố cục', 'Chiều sâu', 'Góc máy'])
  await lettered(page)
  for (const t of await tabs(page).all()) {
    const { cut, height } = await t.evaluate((e) => ({ cut: e.scrollWidth > e.clientWidth, height: e.getBoundingClientRect().height }))
    expect([cut, height >= 44]).toEqual([false, true])
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  expect(asked).toEqual([])
  await button(page, 'Chiều sâu').click()
  await expect(tiles(page).locator('b')).toHaveText(['Tách khỏi nền', 'Kéo nền lại gần', 'Tiền cảnh che góc', 'Đường dẫn vào người', 'Khung trong khung', 'Soi bóng nước'])
  await allShown(page, 8)
  expect(asked.filter((f) => /^(cao|sang)-/.test(f))).toEqual([])
  // Cặp sai và đúng: dấu của hình bên trái đỏ, hình bên phải xanh
  const marks = await tile(page, 'Tách khỏi nền').locator('i').evaluateAll((all) => all.map((i) => [i.querySelector('img')!.src.split('/').pop(), getComputedStyle(i, '::after').backgroundColor]))
  expect(marks).toEqual([
    ['sau-satnen.jpg', 'rgb(255, 59, 48)'],
    ['sau-tachnen.jpg', 'rgb(26, 127, 73)'],
  ])
  await button(page, 'Góc máy').click()
  await expect(page).toHaveURL(/xem=goc-may$/)
  await expect(page.getByRole('heading', { name: 'Nắng', exact: true })).toBeVisible()
  await allShown(page, 12)
  // Thẻ nào có bài thì chạm được
  await expect(tiles(page).getByRole('link')).toHaveCount(1)
  await button(page, '32 dáng').click()
  await expect(page).toHaveURL(/#\/dang$/)
})

for (const [cho, name] of [...WAYS, [LOW, 'Góc máy thấp']] as const)
  test(`thẻ ${name}: chạm vào thì bài mẫu tự chạy hết, lùi về đúng tab đang xem`, async ({ page }) => {
    test.slow()
    const [tab, card] = cho === LOW ? ['Góc máy', 'Máy ngang gối'] : ['Chiều sâu', name]
    await page.goto('/#/dang')
    await button(page, tab).click()
    await tile(page, card).getByRole('link').click()
    await atStep(page, 'shoot-0')
    await expect(title(page)).toHaveText(called(name))
    await expect(page.getByText('Ảnh minh họa', { exact: true })).toBeVisible()
    // Không phải chỗ thật: bài nói đứng cách mấy bước, không bảo đi tới từ tấm nào
    await expect(steps(page).nth(1)).toContainText(/^1\s*Đứng cách \d+ bước, /)
    // Bảng dưới bài nói về đúng chỗ trong hình
    await expect(page.locator('dl.facts dt')).toHaveText(['Đứng', 'Sáng', 'Dọn'])
    await expect(page.locator('dl.facts')).toContainText('Nắng gắt')
    await expect(ways(page)).toHaveCount(0)
    await expect(button(page, 'Xem lại từ đầu')).toBeVisible({ timeout: 60_000 })
    await atStep(page, `shoot-${(await steps(page).count()) - 1}`)
    await button(page, `Về ${tab}`).click()
    // Về đúng chỗ vừa chạm, không bị đưa lên đầu trang
    await expect(tile(page, card)).toBeInViewport()
    await expect(button(page, tab)).toHaveAttribute('aria-pressed', 'true')
  })

test('mở thẳng bằng đường dẫn, tải lại, thẻ lạ, chạm đúp vào thẻ', async ({ page }) => {
  await page.goto('/#/dang?xem=chieu-sau&bai=tien_canh')
  await atStep(page, 'shoot-0')
  await steps(page).nth(3).click()
  await button(page, 'Tạm dừng').click()
  await page.reload()
  await atStep(page, 'shoot-3')
  await expect(title(page)).toHaveText(called('Tiền cảnh che góc'))
  await button(page, 'Về Chiều sâu').click()
  await expect(tiles(page)).toHaveCount(6)
  // Thẻ không có bài, hoặc thẻ của tab khác: ở lại tab
  for (const path of ['goc-may&bai=mem', 'goc-may&bai=tach_nen', 'chieu-sau&bai=khong-co']) {
    await page.goto('about:blank')
    await page.goto(`/#/dang?xem=${path}`)
    await expect(tabs(page)).toHaveCount(4)
    await expect(tiles(page).first()).toBeVisible()
  }
  // Lần chạm thứ hai rơi vào giữa hình của bài: không được bỏ qua bước đầu
  await doubleTap(page, 60, async () => {
    await page.goto('about:blank')
    await page.goto('/#/dang?xem=chieu-sau')
    const { x, y } = (await tile(page, 'Tách khỏi nền').boundingBox())!
    return [x + 250, y + 100]
  })
  await atStep(page, 'shoot-0')
  await expect(title(page)).toHaveText(called('Tách khỏi nền'))
})

test.describe('mất mạng', () => {
  test.describe.configure({ mode: 'serial' })
  let app: BuiltApp
  test.use({ allowed: [/Failed to load resource|net::ERR|Load failed|could not connect|sw\.js/i] })
  test.beforeAll(async () => {
    app = await serveBuilt()
  })
  test.afterAll(() => app.close())
  const look = async (page: Page) => {
    await page.goto(`${app.home}#/dang?xem=chieu-sau`)
    await allShown(page, 8)
    await button(page, 'Góc máy').click()
    await allShown(page, 12)
    await tile(page, 'Máy ngang gối').getByRole('link').click()
    await atStep(page, 'shoot-0')
  }
  test('mất mạng ngay trong lần mở đầu tiên, ảnh của hai tab vẫn hiện', async ({ page }) => {
    test.slow()
    await firstOpen(page, app)
    app.offline = true
    await look(page)
    app.offline = false
  })
  test('mở lại app lúc mất mạng: ảnh lấy từ phần cất sẵn, không hỏi ra mạng', async ({ page }) => {
    test.slow()
    await firstOpen(page, app)
    await page.goto('about:blank')
    app.offline = true
    app.missed = []
    await look(page)
    expect(app.missed.filter((name) => name !== 'sw.js')).toEqual([])
    app.offline = false
  })
})

test('trình duyệt không mở được ảnh bằng thẻ <img> thì app tự lấy lại một lần', async ({ page, allowed }) => {
  allowed.push(/Failed to load resource|net::ERR/)
  await page.route('**/goc-may/*.jpg', (r) => (r.request().resourceType() === 'image' ? r.abort() : r.continue()))
  await page.goto('/#/dang?xem=chieu-sau')
  await allShown(page, 8)
  // Lấy lại cũng không được, như lúc trạm wifi trả trang đăng nhập thay cho ảnh: hỏi nhiều nhất hai lần rồi thôi, chữ vẫn còn
  const asked: Record<string, number> = {}
  await page.route(/goc-may\/(cao|sang)-.*jpg$/, (r) => {
    const url = r.request().url()
    asked[url] = (asked[url] ?? 0) + 1
    return r.fulfill({ contentType: 'text/html', body: 'Đăng nhập wifi' })
  })
  await button(page, 'Góc máy').click()
  await expect(tile(page, 'Máy ngang hông')).toContainText('Chụp toàn thân thì cứ hạ máy ngang hông, trên đầu có gì đẹp mới xuống ngang gối.')
  for (const img of await page.locator('.cards img').all()) await img.scrollIntoViewIfNeeded()
  await expect.poll(() => Object.keys(asked).length).toBe(8)
  await page.waitForTimeout(500)
  expect(Math.max(...Object.values(asked))).toBeLessThanOrEqual(2)
})
