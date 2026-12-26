// Thư viện dáng, chín bố cục, một dáng và chọn nhanh: lọc, tìm, xem rồi lùi về, yêu thích, hai bài trên ảnh minh họa.
import { expect, type Page } from '@playwright/test'
import { firstOpen, serveBuilt, type BuiltApp } from './built-app'
import { atStep, button, doubleTap, drag, holdsSwipe, middle, onStage, say, slowReads, stage, steps, test } from './scene-page'

const cells = (page: Page) => page.locator('.poses li'),
  names = (page: Page) => cells(page).locator('a > b'),
  chips = (page: Page) => page.getByRole('group', { name: 'Lọc dáng' }).getByRole('button'),
  heart = (page: Page, title: string) => button(page, `Yêu thích: ${title}`),
  field = (page: Page) => page.getByRole('searchbox', { name: 'Tìm dáng' }),
  search = async (page: Page, text: string) => {
    await button(page, 'Tìm dáng').click()
    // Bàn phím hiện ngay: con trỏ đã nằm trong ô, gõ luôn được
    await expect(field(page)).toBeFocused()
    await page.keyboard.type(text)
  },
  scrolled = (page: Page) => page.evaluate(() => Math.round(scrollY)),
  /** Mở hẳn trang mới. Đổi mỗi phần sau dấu # thì trang không tải lại, câu kiểm ngay sau đó có thể trúng màn trước */
  fresh = async (page: Page, path: string) => {
    await page.goto('about:blank')
    await page.goto(`/#${path}`)
  }
const WALL = 'Tựa tường, một chân co',
  // Vẽ lần lượt cả lưới hình: máy chậm bốn lần thì 18 hình mất 20 giây, quá mức chờ 15 giây của một câu kiểm
  WHOLE_GRID = { timeout: 60_000 }

// Các bài không dùng chung gì với nhau, chạy song song cho nhanh
test.describe.configure({ mode: 'parallel' })

test('mở ra là dáng 1 người, bấm nút lọc nào thì ra đúng dáng đó', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Dáng', exact: true }).click()
  // Đang lọc sẵn 1 người thì tựa phải nói là chưa phải cả bộ
  const title = page.getByRole('heading', { level: 1 }),
    lines = page.getByRole('heading', { level: 2 })
  await expect(title).toHaveText('21 trong 32 dáng')
  await expect(cells(page)).toHaveCount(21)
  await expect(chips(page)).toHaveText(['1 người', 'Ghế', 'Tường', 'Cửa sổ', 'Bậc thềm', 'Lan can', 'Yêu thích'])
  await expect(button(page, '1 người')).toHaveAttribute('aria-pressed', 'true')
  // Bỏ chọn 1 người thì hiện cả bộ, và hiện thêm nút cho nhóm 2, 3 người
  await button(page, '1 người').click()
  await expect(cells(page)).toHaveCount(32)
  await expect(title).toHaveText('32 dáng')
  await expect(lines).toHaveCount(0)
  // Dáng phải có lan can đứng trước, dáng cũng dùng được ở đó đứng sau, mỗi nhóm một dòng chữ
  await button(page, 'Lan can').click()
  await expect(title).toHaveText('10 trong 32 dáng')
  await expect(lines).toHaveText(['Cần lan can', 'Cũng hợp'])
  await expect(page.locator('.poses').first().locator('a > b')).toHaveText(['Vịn lan can, nhìn ra xa', 'Gác tay lan can, quay mặt lại'])
  await expect(page.locator('.poses').last().locator('li')).toHaveCount(8)
  await button(page, 'Lan can').click()
  await button(page, '3 người').click()
  await expect(cells(page)).toHaveCount(5)
  await button(page, 'Lan can').click()
  await expect(lines).toHaveText(['Cũng hợp'])
  await expect(names(page)).toHaveText(['Đứng tựa, mỗi người một hướng', 'Đứng so le, vai chồng vai', 'Ba người chụm đầu'])
  // Hai món cùng lúc thì không có chỗ nào như vậy: chọn món khác là đổi món
  await button(page, 'Ghế').click()
  await expect(button(page, 'Lan can')).toHaveAttribute('aria-pressed', 'false')
  await expect(names(page)).toHaveText(['Ngồi so le ba độ cao', 'Đứng so le, vai chồng vai', 'Ba người chụm đầu'])
})

test('tìm theo tên trong cả bộ: không cần dấu, hoa hay thường, không khớp thì có nút Bỏ lọc', async ({ page }) => {
  await page.goto('/#/dang')
  // Dáng nhóm ở cuối không có chữ "lan can" trong tên, nhưng phải có chỗ tựa như vậy
  const railing = ['Vịn lan can, nhìn ra xa', 'Gác tay lan can, quay mặt lại', 'Đứng tựa, mỗi người một hướng']
  await search(page, 'lan can')
  await expect(cells(page).locator('a > b')).toHaveText(railing)
  await field(page).fill('LAN CAN')
  await expect(field(page)).toHaveValue('LAN CAN')
  await expect(cells(page).locator('a > b')).toHaveText(railing)
  await field(page).fill('tua')
  await expect(cells(page).filter({ hasText: WALL })).toBeVisible()
  // Nút 1 người chọn sẵn không được giấu dáng của nhóm
  await expect(cells(page).filter({ hasText: 'Tựa lưng vào nhau' })).toBeVisible()
  await field(page).fill('dựa tường')
  await expect(names(page)).toContainText([WALL, 'Khoanh tay tựa tường'])
  await field(page).fill('xe đạp')
  await expect(page.getByText('Không có dáng nào khớp.')).toBeVisible()
  await button(page, 'Bỏ lọc').click()
  await expect(cells(page)).toHaveCount(32)
  await expect(field(page)).toHaveCount(0)
  // Hủy thì về đúng bộ lọc trước khi tìm
  await button(page, '1 người').click()
  await search(page, 'ngoi')
  await expect(cells(page).filter({ hasText: 'Ngồi so le ba độ cao' })).toBeVisible()
  await button(page, 'Hủy').click()
  await expect(cells(page)).toHaveCount(21)
})

test('bộ lọc về đúng như trước: Hủy sau khi đã xem một dáng, bật rồi tắt Yêu thích', async ({ page }) => {
  await page.goto('/#/dang')
  // Bật rồi tắt Yêu thích
  await button(page, 'Yêu thích').click()
  await expect(cells(page)).toHaveCount(0)
  await button(page, 'Yêu thích').click()
  await expect(button(page, '1 người')).toHaveAttribute('aria-pressed', 'true')
  await expect(cells(page)).toHaveCount(21)
  // Tự bỏ chọn 1 người rồi mới tìm, giữa chừng mở một dáng
  await button(page, '1 người').click()
  await expect(cells(page)).toHaveCount(32)
  await search(page, 'ngoi')
  await page.getByRole('link', { name: 'Ngồi xổm, chống cằm' }).click()
  await button(page, 'Về thư viện dáng').click()
  await button(page, 'Hủy').click()
  await expect(cells(page)).toHaveCount(32)
  await expect(button(page, '1 người')).toHaveAttribute('aria-pressed', 'false')
  // Lần đó không chọn 1 người thì bật rồi tắt Yêu thích cũng không tự chọn
  await button(page, 'Yêu thích').click()
  await button(page, 'Yêu thích').click()
  await expect(cells(page)).toHaveCount(32)
})

test('đang tìm mà bấm nút Dáng ở thanh dưới thì về thư viện như lúc mới mở', async ({ page }) => {
  await page.goto('/#/dang')
  await search(page, 'ngoi')
  await expect(page).toHaveURL(/chu=ngoi/)
  await page.evaluate(() => scrollTo(0, 600))
  await page.getByRole('link', { name: 'Dáng', exact: true }).click()
  await expect(field(page)).toHaveCount(0)
  await expect(cells(page)).toHaveCount(21)
  await expect.poll(() => scrolled(page)).toBe(0)
  // Chữ vừa gõ không được tự ghi lại lên đường dẫn
  await page.waitForTimeout(700)
  await expect(page).toHaveURL(/#\/dang$/)
  // Không lọc, không tìm gì mà bấm lần nữa thì vẫn là về đầu trang
  await page.evaluate(() => scrollTo(0, 600))
  await page.getByRole('link', { name: 'Dáng', exact: true }).click()
  await expect.poll(() => scrolled(page)).toBe(0)
})

test('mở một dáng rồi lùi về: còn nguyên chữ đang tìm, nút lọc và chỗ đang cuộn', async ({ page }) => {
  // Chrome tự cuộn về chỗ cũ, che mất phần của app. Tắt đi thì mới biết app có nhớ hay không
  await page.addInitScript(() => void (history.scrollRestoration = 'manual'))
  await page.goto('/#/dang')
  await search(page, 'ngoi')
  // Chạm ngay khi vừa gõ xong, chưa kịp ghi lên đường dẫn
  await page.getByRole('link', { name: 'Ngồi xổm, chống cằm' }).click()
  await expect(page.getByRole('heading', { name: 'Ngồi xổm, chống cằm' })).toBeVisible()
  await button(page, 'Về thư viện dáng').click()
  await expect(field(page)).toHaveValue('ngoi')
  const found = await cells(page).count()
  await page.reload()
  await expect(field(page)).toHaveValue('ngoi')
  await expect(cells(page)).toHaveCount(found)

  await button(page, 'Hủy').click()
  await expect(cells(page)).toHaveCount(21)
  await button(page, '1 người').click()
  await button(page, 'Lan can').click()
  await expect(cells(page)).toHaveCount(10)
  const last = cells(page).last()
  await last.scrollIntoViewIfNeeded()
  const before = await scrolled(page)
  expect(before).toBeGreaterThan(300)
  await last.getByRole('link').click()
  await expect(stage(page)).toHaveAttribute('data-angle', /./)
  expect(await scrolled(page)).toBe(0)
  await page.goBack()
  await expect(button(page, 'Lan can')).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => scrolled(page)).toBe(before)
  // Đang lọc theo Lan can thì cuộn lên phải nhìn thấy nút Lan can, dù nó nằm tận cuối dải
  await page.evaluate(() => scrollTo(0, 0))
  await expect(button(page, 'Lan can')).toBeInViewport({ ratio: 1 })
})

test('vừa gõ xong chạm ngay sang màn khác mà máy mở màn đó chậm: vẫn tới nơi, không bị kéo về danh sách', async ({ page }) => {
  await page.route(/(Pose|Settings)Screen\.tsx/, async (r) => {
    await new Promise((done) => setTimeout(done, 1200))
    await r.continue()
  })
  await page.goto('/#/dang')
  await search(page, 'ngoi')
  await page.getByRole('link', { name: 'Ngồi xổm, chống cằm' }).click()
  await page.waitForTimeout(2000)
  await expect(page.getByRole('heading', { name: 'Ngồi xổm, chống cằm' })).toBeVisible()
  await button(page, 'Về thư viện dáng').click()
  await expect(field(page)).toHaveValue('ngoi')
  await field(page).fill('dung')
  await page.getByRole('link', { name: 'Cài đặt' }).click()
  await page.waitForTimeout(2000)
  await expect(page.getByRole('heading', { name: 'Cài đặt', exact: true })).toBeVisible()
})

test('hình nhỏ: ô đang nhìn thấy vẽ trước, rồi mới tới các ô khác', async ({ page }) => {
  test.slow()
  await page.goto('/#/dang')
  const last = cells(page).last()
  await last.scrollIntoViewIfNeeded()
  await expect(last.locator('img')).toBeVisible()
  const drawn = await cells(page).evaluateAll((all) => all.map((li) => !!li.querySelector('img')))
  expect(drawn.slice(4, 12), 'ô giữa trang còn đang đợi').toContain(false)
  // Để yên thì vẽ hết. Mỗi dáng một hình, có người trong đó
  await expect(cells(page).locator('img')).toHaveCount(21, WHOLE_GRID)
  const pictures = await cells(page)
    .locator('img')
    .evaluateAll((all) =>
      Promise.all(
        (all as HTMLImageElement[]).map(async (img) => {
          await img.decode()
          const x = Object.assign(document.createElement('canvas'), { width: 50, height: 60 }).getContext('2d')!
          x.drawImage(img, 0, 0, 50, 60)
          const dots = x.getImageData(0, 0, 50, 60).data
          return { print: dots.join(), solid: dots.filter((v, i) => i % 4 === 3 && v > 200).length / 3000 }
        }),
      ),
    )
  expect(new Set(pictures.map((p) => p.print)).size).toBe(21)
  for (const p of pictures) expect(p.solid).toBeGreaterThan(0.08)
})

test('thả tim: không mở dáng, còn nguyên sau khi tải lại, lọc Yêu thích ra cả dáng của nhóm', async ({ page }) => {
  await page.goto('/#/dang')
  await button(page, 'Yêu thích').click()
  await expect(page.getByText('Chưa có dáng yêu thích nào. Chạm vào tim trên hình để giữ lại.')).toBeVisible()
  await button(page, 'Bỏ lọc').click()

  await heart(page, WALL).click()
  await expect(heart(page, WALL)).toHaveAttribute('aria-pressed', 'true')
  await expect(page).toHaveURL(/#\/dang\?/)
  await button(page, '2 người').click()
  await heart(page, 'Hai người đi cạnh nhau').click()
  await page.goto('/#/dang')
  await page.reload()
  await expect(heart(page, WALL)).toHaveAttribute('aria-pressed', 'true')
  // Nút 1 người đang chọn sẵn, không phải do Long chọn: bấm Yêu thích thì ra đủ dáng đã thả tim
  await button(page, 'Yêu thích').click()
  await expect(cells(page)).toHaveCount(2)
  await expect(names(page)).toHaveText([WALL, 'Hai người đi cạnh nhau'])
  // Bấm lần nữa là bỏ lọc, nút vẫn nằm yên dưới ngón tay
  await expect(button(page, 'Yêu thích')).toBeInViewport({ ratio: 1 })
  // Bỏ tim trong màn một dáng thì thư viện cũng bỏ
  await page.getByRole('link', { name: WALL }).click()
  await expect(heart(page, WALL)).toHaveAttribute('aria-pressed', 'true')
  await heart(page, WALL).click()
  await expect(heart(page, WALL)).toHaveAttribute('aria-pressed', 'false')
  await button(page, 'Về thư viện dáng').click()
  await expect(cells(page)).toHaveCount(1)
})

for (const [when, late] of [['máy báo hỏng liền', false], ['về tới nơi máy mới báo hỏng', true]] as const)
  test(`máy hết chỗ, thả tim rồi về trang Cảnh ngay, ${when}: mở lại Dáng lúc nào cũng thấy câu báo, đọc rồi thì thôi`, async ({ page }) => {
    await page.goto('/#/dang')
    await expect(cells(page)).toHaveCount(21)
    await page.clock.install()
    await page.evaluate((late) => {
      const { put, getAll } = IDBObjectStore.prototype,
        w = window as unknown as { reads: number }
      w.reads = 0
      IDBObjectStore.prototype.getAll = function (...asked) {
        w.reads++
        return getAll.apply(this, asked)
      }
      IDBObjectStore.prototype.put = function (value, key) {
        if (!late) throw new DOMException('đầy', 'QuotaExceededError')
        // Giữ lượt ghi mở tới khi thư viện đã đóng hẳn rồi mới bỏ
        let left = 20
        const wait = () => {
          if (!document.querySelector('.poses') && !left--) this.transaction.abort()
          else this.count().onsuccess = wait
        }
        wait()
        return put.call(this, value, key)
      }
      document.querySelector<HTMLElement>('.poses .heart')!.click()
      location.hash = '#/'
    }, late)
    // React tính giờ câu báo sau khi đã vẽ xong màn, chậm hơn chừng một khung hình. Vặn đồng hồ đúng khúc đó là câu báo già đi oan,
    // nên về Cảnh thì đợi có danh sách, vào Dáng thì đợi nó bắt đầu đọc tim
    const home = () => expect(page.getByRole('link', { name: 'Xem thử với cảnh mẫu' })).toBeVisible(),
      reads = () => page.evaluate(() => (window as unknown as { reads: number }).reads),
      library = async () => {
        const before = await reads()
        await page.getByRole('link', { name: 'Dáng', exact: true }).click()
        await expect.poll(reads).toBeGreaterThan(before)
      },
      sorry = page.getByText('Chưa lưu được dáng yêu thích.')
    await home()
    await page.clock.fastForward('01:00')
    await library()
    await expect(cells(page)).toHaveCount(21)
    await expect(sorry).toBeVisible()
    // Lướt qua chưa kịp đọc thì lần sau vẫn còn
    await page.getByRole('link', { name: 'Cảnh', exact: true }).click()
    await home()
    await library()
    await expect(sorry).toBeVisible()
    // Đọc rồi thì thôi
    await page.clock.fastForward('00:03')
    await page.getByRole('link', { name: 'Cảnh', exact: true }).click()
    await home()
    await library()
    await expect(cells(page)).toHaveCount(21)
    await expect(sorry).toHaveCount(0)
  })

test('máy hết chỗ, thả tim ở giữa trang: câu báo hiện ngay trước mắt', async ({ page }) => {
  await page.goto('/#/dang')
  await expect(cells(page)).toHaveCount(21)
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('đầy', 'QuotaExceededError')
    }
    scrollTo(0, 1500)
  })
  const far = cells(page).nth(13).locator('.heart')
  await far.click()
  const sorry = page.getByText('Chưa lưu được dáng yêu thích.')
  await expect(sorry).toBeInViewport({ ratio: 1 })
  await expect(far).toHaveAttribute('aria-pressed', 'false')

  // Đọc xong rồi sang màn khác thì thôi, không theo mãi
  await page.waitForTimeout(2100)
  await cells(page).nth(13).getByRole('link').click()
  await expect(button(page, 'Tạo dáng')).toBeVisible()
  await expect(sorry).toHaveCount(0)
  await page.goBack()
  await expect(cells(page)).toHaveCount(21)
  await expect(sorry).toHaveCount(0)
})

test('chín bố cục: mỗi thẻ một cặp hình, chạm vào chạy bài Cách chụp của bố cục đó', async ({ page }) => {
  test.slow()
  await page.goto('/#/dang')
  await button(page, '9 bố cục').click()
  await expect(page).toHaveURL(/xem=bo-cuc/)
  const cards = page.locator('.pairs li')
  await expect(cards.locator('b')).toHaveText(['Toàn thân cao hơn', 'Nửa người', 'Cận mặt', 'Ngồi ghế, bậc thềm', 'Ngồi xổm, ngồi bệt', 'Bước đi, nhìn sang bên', 'Cảnh rộng, người nhỏ', 'Hai người', 'Ba người'])
  await expect(cards.locator('img')).toHaveCount(18, WHOLE_GRID)
  const seats = cards.filter({ hasText: 'Ngồi ghế, bậc thềm' })
  await seats.scrollIntoViewIfNeeded()
  const before = await scrolled(page)
  await seats.getByRole('link').click()
  await atStep(page, 'shoot-0')
  await expect(page.getByRole('heading', { name: 'Bố cục: ngồi ghế, bậc thềm' })).toBeVisible()
  await expect(page.getByText('Ảnh minh họa')).toBeVisible()
  // Ảnh minh họa không phải tấm nào của Long
  expect(await steps(page).allInnerTexts()).not.toContainEqual(expect.stringMatching(/tấm \d/i))
  await button(page, 'Về chín bố cục').click()
  await expect(cards).toHaveCount(9)
  await expect.poll(() => scrolled(page)).toBe(before)
  // Mở thẳng bằng đường dẫn thì nút lùi vẫn về đúng chỗ
  await page.goto('/#/dang?xem=bo-cuc&bai=ba_nguoi')
  await page.reload()
  await atStep(page, 'shoot-0')
  await button(page, 'Về chín bố cục').click()
  await expect(cards).toHaveCount(9)
})

test('vừa mở ô tìm rồi sang chín bố cục: bài vẫn chạy từ bước đầu', async ({ page }) => {
  await page.goto('/#/dang')
  await button(page, 'Tìm dáng').click()
  await expect(field(page)).toBeFocused()
  await button(page, '9 bố cục').click()
  await page.locator('.pairs li').filter({ hasText: 'Ngồi ghế, bậc thềm' }).getByRole('link').click()
  await atStep(page, 'shoot-0')
  await expect(button(page, 'Tạm dừng')).toBeVisible()
  await atStep(page, 'shoot-1')
})
test('một dáng: kéo ngang thì hình xoay theo ngón tay, vuốt dọc và chạm thì không', async ({ page }) => {
  await page.goto('/#/dang/ngoi-ghe-bat-cheo')
  const angle = async () => Number(await stage(page).getAttribute('data-angle')),
    hint = page.getByText('Kéo ngang để xoay hình')
  await expect(stage(page)).toHaveAttribute('data-angle', '0.0')
  await expect(hint).toBeVisible()
  const [x, y] = await onStage(page, 0.4, 0.5),
    front = await stage(page).screenshot()
  await page.mouse.click(x, y)
  await drag(page, [x, y], [x + 2, y - 60])
  expect(await angle()).toBe(0)
  await expect(hint).toBeVisible()
  await drag(page, [x, y], [x + 100, y])
  expect(await angle()).toBeCloseTo(-60, 0)
  await expect(hint).toHaveCount(0)
  // Kéo tiếp là xoay tiếp từ góc đang nhìn, không bật về
  await drag(page, [x, y], [x - 50, y])
  expect(await angle()).toBeCloseTo(-30, 0)
  expect((await stage(page).screenshot()).equals(front)).toBe(false)
  await stage(page).focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  expect(await angle()).toBeCloseTo(0, 0)
  // Kéo từ sát mép màn hình thì iPhone không được hiểu là lùi trang
  expect(await holdsSwipe(stage(page), 5)).toBe(true)
  expect(await holdsSwipe(stage(page), 200)).toBe(false)
})

test('một dáng: xem hình, bài Tạo dáng rồi đưa máy cho người chụp', async ({ page }) => {
  await page.goto('/#/dang')
  await page.getByRole('link', { name: WALL }).click()
  await expect(page.getByRole('heading', { name: WALL })).toBeVisible()
  await expect(page.getByText('Toàn thân, cần bức tường')).toBeVisible()
  await button(page, 'Tạo dáng').click()
  await atStep(page, 'pose-0')
  await expect(steps(page)).toHaveCount(6)
  await expect(steps(page).nth(1)).toContainText('Chỗ')
  await button(page, 'Đưa máy cho người chụp').click()
  await atStep(page, 'shoot-0')
  await expect(button(page, 'Cách chụp')).toHaveAttribute('aria-pressed', 'true')
  expect(await scrolled(page)).toBe(0)
  // Tải lại thì vẫn ở bài này, lùi một lần là về thư viện chứ không lần lượt qua từng hình
  await page.reload()
  await atStep(page, 'shoot-0')
  await button(page, 'Về thư viện dáng').click()
  await expect(cells(page)).toHaveCount(21)
})

test('bài Cách chụp trong thư viện: đổi chỗ đứng, không nói chuyện của ảnh thật', async ({ page }) => {
  await page.goto('/#/dang/dung-tay-dut-tui?hinh=chup')
  await atStep(page, 'shoot-0')
  await expect(page.locator('.facts dt')).toHaveText(['Sáng', 'Dọn'])
  await expect(page.getByText(/ra ngoài ảnh/)).toHaveCount(0)
  const side = page.getByRole('group', { name: 'Đặt người ở' }),
    column = steps(page).nth(4)
  await expect(column).toContainText('cột giữa')
  await expect(side.getByRole('button', { name: 'Giữa' })).toHaveAttribute('aria-pressed', 'true')
  await side.getByRole('button', { name: 'Trái' }).click()
  // Bài soạn lại và đứng ngay ở bước vừa đổi
  await expect(column).toContainText('trái')
  await expect(column).toHaveAttribute('aria-current', 'step')
  await expect(say(page)).toContainText('trái')
})

test('dáng phải mượn người của dáng khác thì nói rõ, dáng đứng tự do thì không cần nói', async ({ page }) => {
  const told = page.getByText('Người trong hình làm dáng khác. Chỗ đứng, zoom, cách canh là của dáng này.')
  await page.goto('/#/dang/tua-tuong-co-chan?hinh=chup')
  await atStep(page, 'shoot-0')
  await expect(told).toBeVisible()
  for (const id of ['dung-tay-dut-tui', 'ngoi-ghe-bat-cheo']) {
    await fresh(page, `/dang/${id}?hinh=chup`)
    await atStep(page, 'shoot-0')
    await expect(told).toHaveCount(0)
  }
})

test('dáng tựa lan can luôn có câu an toàn, ở cả ba hình', async ({ page }) => {
  await page.goto('/#/dang/gac-tay-lan-can')
  const safety = page.getByText('Không ngồi hay trèo lên lan can, không tì mạnh.')
  await expect(stage(page)).toHaveAttribute('data-angle', /./)
  await expect(safety).toBeVisible()
  for (const [view, step] of [['Tạo dáng', 'pose-0'], ['Cách chụp', 'shoot-0']] as const) {
    await button(page, view).click()
    await atStep(page, step)
    await expect(safety).toBeVisible()
  }
})

test('đường dẫn của dáng không có thì nói rõ và có lối về', async ({ page }) => {
  await page.goto('/#/dang/khong-co-dang-nay')
  await expect(page.getByText('Không thấy dáng này trong máy.')).toBeVisible()
  await button(page, 'Về thư viện dáng').click()
  await expect(cells(page)).toHaveCount(21)
  await page.goto('/#/khong-co-trang-nay')
  await expect(page.getByRole('heading', { name: 'Cảnh', exact: true })).toBeVisible()
})

test('vừa mở app: nút Chọn nhanh đợi danh sách cảnh ra rồi mới hiện, khỏi trượt đi dưới ngón tay. Kho im quá lâu thì vẫn hiện', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { answer?: boolean; late: (() => void)[] },
      { openKeyCursor } = IDBIndex.prototype,
      { setTimeout: set } = window
    // Kho chỉ trả lời khi được cho phép
    IDBIndex.prototype.openKeyCursor = function (...asked) {
      const held = {} as IDBRequest<IDBCursor | null>,
        wait = () => {
          if (w.answer) openKeyCursor.apply(this, asked).onsuccess = (e) => held.onsuccess!(e)
          else this.count().onsuccess = wait
        }
      wait()
      return held
    }
    w.late = []
    window.setTimeout = ((f: () => void, ms?: number) => (ms === 1000 ? w.late.push(f) : set(f, ms))) as typeof setTimeout
  })
  const quick = page.getByRole('link', { name: 'Không có mạng? Chọn nhanh một dáng' }),
    sample = page.getByRole('link', { name: 'Xem thử với cảnh mẫu' }),
    waited = () => page.evaluate(() => (window as unknown as { late: unknown[] }).late.length)
  await page.goto('/')
  await expect.poll(waited).toBeGreaterThan(0)
  await expect(quick).toHaveCount(0)
  await page.evaluate(() => ((window as unknown as { answer: boolean }).answer = true))
  await expect(sample).toBeVisible()
  await expect(quick).toBeVisible()
  await page.reload()
  await expect.poll(waited).toBeGreaterThan(0)
  await expect(quick).toHaveCount(0)
  await page.evaluate(() => (window as unknown as { late: (() => void)[] }).late.forEach((f) => f()))
  await quick.click()
  await expect(page.getByRole('heading', { name: 'Đang ở đâu?' })).toBeVisible()
})

test('chọn nhanh: ba câu, lùi từng câu, đổi ba dáng khác, xem một dáng rồi quay lại vẫn ba dáng đó', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Không có mạng? Chọn nhanh một dáng' }).click()
  const ask = (text: string) => expect(page.getByRole('heading', { level: 1 })).toHaveText(text),
    picked = page.locator('.picked li'),
    shown = () => picked.locator('b').allInnerTexts()
  await ask('Đang ở đâu?')
  await button(page, 'Quán cà phê').click()
  await ask('Có gì để dựa vào?')
  await button(page, 'Câu trước').click()
  await ask('Đang ở đâu?')
  await button(page, 'Biển').click()
  await button(page, 'Bỏ qua').click()
  await ask('Mấy người?')
  await button(page, '1 người').click()
  await expect(picked).toHaveCount(3)
  await expect(picked.locator('img')).toHaveCount(3)
  const first = await shown()
  await button(page, 'Đổi 3 dáng khác').click()
  await expect.poll(async () => (await shown()).filter((t) => first.includes(t))).toEqual([])
  const second = await shown()
  await picked.nth(1).getByRole('link').click()
  await expect(page.getByRole('heading', { name: second[1]! })).toBeVisible()
  await button(page, 'Về 3 dáng vừa ra').click()
  await expect.poll(shown).toEqual(second)
  // Đổi dáng không tạo thêm trang: lùi là về câu hỏi, rồi về tới trang Cảnh
  for (const question of ['Mấy người?', 'Có gì để dựa vào?', 'Đang ở đâu?']) {
    // Mấy nút lùi nằm cùng một góc. Bấm liền một chỗ dưới 0,4 giây thì tính là chạm đúp
    await page.waitForTimeout(450)
    await button(page, 'Câu trước').click()
    await ask(question)
  }
  await page.waitForTimeout(450)
  await button(page, 'Cảnh').click()
  await ask('Cảnh')
})

test('chọn món để dựa ở Chọn nhanh hay ở thư viện: thẻ và màn một dáng đều nói đúng món đó', async ({ page }) => {
  const three = 'Đứng tựa, mỗi người một hướng',
    lines = page.getByText('Toàn thân, cần lan can')
  await page.goto('/#/chon-nhanh?noi=bien&dua=lan_can&nguoi=3')
  await expect(page.locator('.picked li').filter({ hasText: three })).toContainText('Toàn thân, cần lan can')
  await page.getByRole('link', { name: three }).click()
  await expect(lines).toBeVisible()
  await expect(page.getByText('Không ngồi hay trèo lên lan can, không tì mạnh.')).toBeVisible()
  // Đổi hình rồi về, tải lại trang: vẫn là món đó
  await button(page, 'Cách chụp').click()
  await expect(page.getByText('Không ngồi hay trèo lên lan can, không tì mạnh.')).toBeVisible()
  await button(page, 'Xem dáng').click()
  await page.reload()
  await expect(lines).toBeVisible()

  await fresh(page, '/dang?nguoi=3&do=lan_can')
  await page.getByRole('link', { name: three }).click()
  await expect(lines).toBeVisible()
  // Mở thẳng, không ai chọn món nào thì nói món đầu của dáng
  await fresh(page, '/dang/ba-nguoi-tua-so-le')
  await expect(page.getByText('Toàn thân, cần bức tường')).toBeVisible()
})
test('chọn nhanh, không có gì để dựa: không ra dáng cần ghế, hết dáng mới thì xem lại từ đầu', async ({ page }) => {
  await page.goto('/#/chon-nhanh')
  await button(page, 'Biển').click()
  await expect(button(page, 'Lan can')).toBeVisible()
  await expect(button(page, 'Lối đi')).toHaveCount(0)
  await button(page, 'Không có gì').click()
  await button(page, '2 người').click()
  const picked = page.locator('.picked li'),
    shown = () => picked.locator('b').allInnerTexts()
  await expect(picked).toHaveCount(3)
  const first = await shown()
  // Bốn dáng hai người không cần đồ dựa: lần đổi đầu ra dáng thứ tư, sau đó là hết
  await button(page, 'Đổi 3 dáng khác').click()
  await expect.poll(async () => (await shown()).filter((t) => !first.includes(t))).toHaveLength(1)
  await expect(page.locator('.picked')).not.toContainText('cần')
  await expect(button(page, 'Đổi 3 dáng khác')).toHaveCount(0)
  await button(page, 'Xem lại từ đầu').click()
  await expect(picked.locator('b')).toHaveText(first)
  await expect(button(page, 'Đổi 3 dáng khác')).toBeVisible()
  // Ba người thì chỉ có đúng ba dáng: không có gì để đổi, không có nút bấm vào không ra gì
  await fresh(page, '/chon-nhanh?noi=bien&dua=khong&nguoi=3')
  await expect(picked).toHaveCount(3)
  await expect(page.locator('.dock')).toHaveCount(0)
})

test('chọn nhanh: chạm đúp thì chỉ qua một câu, lùi cũng chỉ một câu', async ({ page }) => {
  test.slow()
  const ask = (text: string) => expect(page.getByRole('heading', { level: 1 })).toHaveText(text),
    on = (path: string, name: string) => async () => {
      await fresh(page, `/chon-nhanh${path}`)
      return middle(button(page, name))
    }
  for (const gap of [80, 250]) {
    await doubleTap(page, gap, on('', 'Biển'))
    await ask('Có gì để dựa vào?')
  }
  // Đợi một nhịp rồi chạm đúng chỗ đó thì là trả lời thật
  await button(page, 'Lan can').click()
  await ask('Mấy người?')
  // Ở câu cuối, nút "Đổi 3 dáng khác" hiện ra đúng chỗ của "Bỏ qua": chạm đúp mà nhận cả hai thì ba dáng đầu trôi mất
  await doubleTap(page, 120, on('?noi=bien&dua=lan_can', 'Bỏ qua'))
  await ask('Thử 3 dáng này')
  expect(/dang=([^&]*)/.exec(decodeURIComponent(page.url()))![1]!.split(',')).toHaveLength(3)
  // Nút lùi: không văng ra trang đầu
  await doubleTap(page, 150, async () => {
    await fresh(page, '/chon-nhanh')
    await button(page, 'Biển').click()
    await button(page, 'Bỏ qua').click()
    return middle(button(page, 'Câu trước'))
  })
  await ask('Có gì để dựa vào?')
})
test('chạm đúp nút lùi ở màn một dáng: chỉ về ba dáng vừa ra, không lùi thêm một câu', async ({ page }) => {
  test.slow()
  for (const gap of [80, 250]) {
    await doubleTap(page, gap, async () => {
      // Đi từng câu như người dùng thì phía sau mới còn câu trước để lùi nhầm vào
      await fresh(page, '/chon-nhanh')
      for (const name of ['Biển', 'Bỏ qua', '1 người']) await button(page, name).click()
      await page.locator('.picked a').first().click()
      await expect(stage(page)).toHaveAttribute('data-angle', /./)
      return middle(button(page, 'Về 3 dáng vừa ra'))
    })
    await expect(page.getByRole('heading', { level: 1 }), `hai cú cách ${gap}`).toHaveText('Thử 3 dáng này')
  }
})
test.describe('Tôi chụp xong rồi, dáng không thuộc cảnh nào', () => {
  const PICKED = '/chon-nhanh?noi=bien&dua=khong&nguoi=1',
    picked = (page: Page) => page.locator('.picked li'),
    /** Những dáng đang có dấu tích */
    ticked = (page: Page) => picked(page).filter({ has: page.getByRole('img', { name: 'Đã chụp' }) }).locator('b'),
    done = (page: Page) => button(page, 'Tôi chụp xong rồi'),
    inStore = (page: Page): Promise<{ poseId: string; favorite: boolean; shotAt?: string }[]> =>
      page.evaluate(async () => {
        const db = '/src/data/db.ts'
        return (await import(/* @vite-ignore */ db)).poseStates()
      })

  test('từ Chọn nhanh: lùi về đúng ba dáng đó, dáng vừa chụp có dấu tích ở góc hình, quá 24 giờ thì hết', async ({ page }) => {
    await page.goto(`/#${PICKED}`)
    await expect(picked(page).locator('img')).toHaveCount(3)
    await expect(page).toHaveURL(/dang=/)
    const shown = await picked(page).locator('b').allInnerTexts(),
      three = page.url()
    await expect(ticked(page)).toHaveCount(0)
    await picked(page).nth(2).getByRole('link').click()
    await expect(stage(page)).toHaveAttribute('data-angle', /./)
    // Xem hình, xem bài Tạo dáng thì chưa chụp gì
    await expect(done(page)).toHaveCount(0)
    // Nút này nằm gần đúng chỗ vừa chạm thẻ. Chạm lại trong 0,4 giây thì app coi là chạm đúp và bỏ qua
    await page.waitForTimeout(400)
    await button(page, 'Tạo dáng').click()
    await atStep(page, 'pose-0')
    await expect(done(page)).toHaveCount(0)
    await button(page, 'Đưa máy cho người chụp').click()
    await atStep(page, 'shoot-0')
    await done(page).click()

    await expect(picked(page).locator('b')).toHaveText(shown)
    await expect(ticked(page)).toHaveText([shown[2]!])
    // Dấu nằm trọn trong góc trên bên phải của tấm hình
    const [mark, picture] = await Promise.all([picked(page).nth(2).getByRole('img', { name: 'Đã chụp' }).boundingBox(), picked(page).nth(2).locator('img').boundingBox()])
    expect(mark!.x + mark!.width).toBeLessThan(picture!.x + picture!.width)
    expect(mark!.x).toBeGreaterThan(picture!.x + picture!.width / 2)
    expect(mark!.y).toBeGreaterThan(picture!.y)
    expect(mark!.y + mark!.height).toBeLessThan(picture!.y + picture!.height / 2)
    await page.reload()
    await expect(ticked(page)).toHaveText([shown[2]!])
    // Lần chọn sau thì né dáng vừa chụp
    await fresh(page, PICKED)
    await expect(picked(page)).toHaveCount(3)
    expect(await picked(page).locator('b').allInnerTexts()).not.toContain(shown[2])

    const { shotAt } = (await inStore(page))[0]!
    for (const [hours, marks] of [[23, 1], [25, 0]] as const) {
      await page.clock.setFixedTime(Date.parse(shotAt!) + hours * 3_600_000)
      await page.goto('about:blank')
      await page.goto(three)
      await expect(picked(page).locator('b')).toHaveText(shown)
      await expect(picked(page).locator('img')).toHaveCount(3)
      await expect(ticked(page), `sau ${hours} giờ`).toHaveCount(marks)
    }
  })

  test('từ thư viện: về đúng chỗ đang lọc, giữ tim. Mở thẳng bằng đường dẫn thì về thư viện', async ({ page }) => {
    await page.goto('/#/dang')
    await heart(page, WALL).click()
    await button(page, 'Tường').click()
    await expect(cells(page)).toHaveCount(4)
    const listed = await names(page).allInnerTexts()
    await page.getByRole('link', { name: WALL }).click()
    await button(page, 'Cách chụp').click()
    await atStep(page, 'shoot-0')
    await done(page).click()
    await expect(names(page)).toHaveText(listed)
    await expect(button(page, 'Tường')).toHaveAttribute('aria-pressed', 'true')
    await expect(heart(page, WALL)).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => inStore(page)).toMatchObject([{ poseId: 'tua-tuong-co-chan', favorite: true, shotAt: expect.any(String) }])

    await fresh(page, '/dang/hai-nguoi-di-canh-nhau?hinh=chup')
    await atStep(page, 'shoot-0')
    await done(page).click()
    await expect(cells(page)).toHaveCount(21)
    await expect.poll(async () => (await inStore(page)).map((s) => s.poseId).sort()).toEqual(['hai-nguoi-di-canh-nhau', 'tua-tuong-co-chan'])
  })

  test('bài của chín bố cục, chiều sâu, góc máy không có nút này', async ({ page }) => {
    for (const path of ['bo-cuc&bai=ngoi', 'chieu-sau&bai=tien_canh', 'goc-may&bai=ngang_goi']) {
      await fresh(page, `/dang?xem=${path}`)
      await atStep(page, 'shoot-0')
      await expect(page.locator('dl')).toBeVisible()
      await expect(done(page)).toHaveCount(0)
    }
  })

  test('chạm đúp: về đúng ba dáng vừa ra, không đổi sang ba dáng khác, không lùi thêm bước nữa', async ({ page }) => {
    test.slow()
    for (const gap of [80, 250]) {
      await doubleTap(page, gap, async () => {
        await fresh(page, PICKED)
        await picked(page).first().getByRole('link').click()
        await button(page, 'Cách chụp').click()
        await atStep(page, 'shoot-0')
        await done(page).scrollIntoViewIfNeeded()
        return middle(done(page))
      })
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thử 3 dáng này')
      expect(/dang=([^&]*)/.exec(decodeURIComponent(page.url()))![1]!.split(',')).toHaveLength(3)
      await expect(ticked(page)).toHaveCount(1)
    }
  })

  test('máy hết chỗ: vẫn về màn trước, có câu báo, không giữ dấu tích giả. Có chỗ rồi bấm lại thì được', async ({ page }) => {
    // Màn thấp: về lại thì trang đang cuộn dở, câu báo mà trôi theo đầu trang là không ai thấy
    await page.setViewportSize({ width: 390, height: 520 })
    await page.goto(`/#${PICKED}`)
    await expect(picked(page).locator('img')).toHaveCount(3)
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = () => {
        throw new DOMException('đầy', 'QuotaExceededError')
      }
      Object.assign(window, { freeUp: () => (IDBObjectStore.prototype.put = put) })
    })
    const shoot = async () => {
        await page.evaluate(() => scrollTo(0, 999))
        await picked(page).last().getByRole('link').click()
        await button(page, 'Cách chụp').click()
        await atStep(page, 'shoot-0')
        await done(page).click()
        await expect(picked(page)).toHaveCount(3)
        await expect.poll(() => scrolled(page)).toBeGreaterThan(120)
      },
      sorry = page.getByText('Chưa lưu được thay đổi vừa rồi. Máy có thể đã hết chỗ trống, xóa bớt rồi làm lại.')
    await shoot()
    await expect(sorry).toBeInViewport({ ratio: 1 })
    await expect(ticked(page)).toHaveCount(0)
    // Máy báo hỏng trước khi màn trước kịp hiện ra thì câu báo vẫn phải theo sang màn đó
    await page.evaluate(() => {
      const go = history.go.bind(history)
      history.go = (n) => void setTimeout(() => go(n), 400)
    })
    await shoot()
    await expect(sorry).toBeInViewport({ ratio: 1 })
    await page.evaluate(() => (window as unknown as { freeUp: () => void }).freeUp())
    await shoot()
    await expect(ticked(page)).toHaveCount(1)
    await expect(sorry).toHaveCount(0)
  })
})
for (const [where, path, card] of [
  ['thư viện', '/dang', '.poses li'],
  ['chín bố cục', '/dang?xem=bo-cuc', '.pairs li'],
  ['chọn nhanh', '/chon-nhanh?noi=bien&dua=khong&nguoi=1', '.picked li'],
] as const)
  test(`${where}: đang đặt tay lên thẻ thì hình vừa vẽ xong, nhấc tay ra vẫn mở được`, async ({ page }) => {
    type Gate = { give: () => void; drawn?: boolean }
    await page.addInitScript(() => {
      // Hình vẽ xong nhưng chưa hiện, tới lúc gọi give
      const toBlob = HTMLCanvasElement.prototype.toBlob,
        open = new Promise<void>((r) => ((window as unknown as Gate).give = r))
      HTMLCanvasElement.prototype.toBlob = function (done, ...rest) {
        const hold = (image: Blob | null) => {
          ;(window as unknown as Gate).drawn = true
          void open.then(() => done(image))
        }
        toBlob.call(this, hold, ...rest)
      }
    })
    await page.goto(`/#${path}`)
    // Tay đang đặt thì app không vẽ hình mới, nên đợi hình đầu vẽ xong rồi mới đặt tay
    await page.waitForFunction(() => (window as unknown as Gate).drawn)
    const first = page.locator(card).first()
    await page.mouse.move(...(await middle(first.locator('canvas').first())))
    await page.mouse.down()
    await page.evaluate(() => (window as unknown as Gate).give())
    await expect(first.locator('img').first()).toBeVisible()
    await page.mouse.up()
    await expect(page.locator('.stage')).toBeVisible()
  })
test('chạm đúp một thẻ: màn vừa mở vẫn nguyên như lúc mở, không bấm nhầm nút nằm dưới ngón tay', async ({ page }) => {
  test.slow()
  const like = page.getByRole('button', { name: /^Yêu thích/ }),
    /** Cuộn cho một thẻ nằm ngay dưới chỗ sắp chạm */
    under = (path: string, card: string, [x, y]: readonly [number, number]) => async () => {
      // Lượt trước hai cú cách nhau quá xa thì cú sau là chạm thật vào tim: xóa kho trong máy rồi mới thử lại
      await page.evaluate(async () => {
        for (const { name } of await indexedDB.databases())
          await new Promise((done, fail) => {
            const asked = indexedDB.deleteDatabase(name!)
            asked.onsuccess = done
            asked.onerror = fail
          })
      })
      await fresh(page, path)
      await expect(page.locator(card).first()).toBeVisible()
      const found = await page.evaluate(
        ([x, y, card]) => {
          for (let i = 0; i < 12; i++, scrollBy(0, 40)) if (document.elementFromPoint(x, y)?.closest(card)) return true
          return false
        },
        [x, y, card] as const,
      )
      expect(found, `${path} có thẻ ở ${x}, ${y}`).toBe(true)
      return [x, y] as const
    }
  // Đo trước xem ở màn một dáng thì tim và nút Cách chụp nằm đâu, rồi chạm đúp đúng chỗ đó ở màn trước
  await fresh(page, '/dang/vin-lan-can-nhin-xa')
  const heartAt = await middle(like),
    shootAt = await middle(button(page, 'Cách chụp'))
  for (const [path, card, at] of [
    ['/dang', '.poses a', heartAt],
    ['/dang', '.poses a', shootAt],
    ['/chon-nhanh?noi=bien&dua=khong&nguoi=1', '.picked a', shootAt],
  ] as const) {
    await doubleTap(page, 150, under(path, card, at))
    await expect(button(page, 'Xem dáng')).toHaveAttribute('aria-pressed', 'true')
    await expect(like).toHaveAttribute('aria-pressed', 'false')
  }
})
test('kho dữ liệu trong máy trả lời chậm mà đã chạm tim: tim cũ vẫn hiện đủ', async ({ page }) => {
  await page.goto('/#/dang')
  await heart(page, WALL).click()
  await expect(heart(page, WALL)).toHaveAttribute('aria-pressed', 'true')
  // Từ đây mỗi lần đọc trọn kho thì 2 giây sau mới có câu trả lời
  await slowReads(page)
  await page.reload()
  const other = heart(page, 'Đứng xoay người, một tay đưa lên')
  await other.click()
  await expect(heart(page, WALL)).toHaveAttribute('aria-pressed', 'false')
  await expect(other).toHaveAttribute('aria-pressed', 'true')
  // Đọc xong thì hiện đủ cả hai
  await expect(heart(page, WALL)).toHaveAttribute('aria-pressed', 'true')
  await expect(other).toHaveAttribute('aria-pressed', 'true')
})
test('kho dữ liệu trong máy không trả lời: chọn nhanh vẫn ra 3 dáng', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => new EventTarget() as IDBOpenDBRequest
  })
  await page.goto('/#/chon-nhanh?noi=bien&dua=khong&nguoi=1')
  await expect(page.locator('.picked img')).toHaveCount(3)
})

test('ảnh minh họa tải mãi chưa xong thì hình 32 dáng vẫn hiện', async ({ page }) => {
  // Mạng yếu: đã hỏi mà không có câu trả lời, cũng không báo lỗi
  await page.route('**/canh-mau/*.jpg', () => undefined)
  await page.goto('/#/dang?xem=bo-cuc')
  await expect(page.locator('.pairs li')).toHaveCount(9)
  await page.waitForTimeout(500)
  await button(page, '32 dáng').click()
  await expect(cells(page).first().locator('img')).toBeVisible()
  // Chỗ cần ảnh thì nói đang đợi gì, không để ô trống và khung tối
  const slow = page.getByText('Ảnh minh họa chưa tải xong.')
  await button(page, '9 bố cục').click()
  await expect(slow).toBeVisible()
  await fresh(page, '/dang?xem=bo-cuc&bai=ngoi')
  await expect(slow).toBeVisible()
})

test('rời Thư viện đúng lúc ảnh minh họa vừa tải xong: quay lại vẫn vẽ được hình', async ({ page }) => {
  let arrive = () => {}
  const late = new Promise<void>((ok) => (arrive = ok))
  await page.route('**/canh-mau/*.jpg', async (r) => (await late, r.continue()))
  // Máy đang bận: màn đã gỡ khỏi trang mà lệnh dọn của React tới trễ hai giây, ảnh về đúng khúc đó
  await page.addInitScript(() => {
    const post = MessagePort.prototype.postMessage as (...x: unknown[]) => void
    MessagePort.prototype.postMessage = function (...x: unknown[]) {
      if (!document.body?.dataset.busy || document.querySelector('.pairs')) return post.apply(this, x)
      delete document.body.dataset.busy
      setTimeout(() => post.apply(this, x), 2000)
    }
  })
  await page.goto('/#/dang?xem=bo-cuc')
  await expect(page.locator('.pairs li')).toHaveCount(9)
  await page.evaluate(() => (document.body.dataset.busy = 'có'))
  await page.getByRole('link', { name: 'Cài đặt' }).click()
  await expect(page.locator('.pairs')).toHaveCount(0)
  const photo = page.waitForResponse('**/canh-mau/*.jpg')
  arrive()
  await photo
  await page.getByRole('link', { name: 'Dáng', exact: true }).click()
  await expect(cells(page).first().locator('img')).toBeVisible()
})

test.describe('không tải được ảnh minh họa', () => {
  test.use({ allowed: [/canh-mau|Failed to load resource/] })
  test('nói phải làm gì, bài Tạo dáng vẫn xem được, có mạng lại thì mở lại là được', async ({ page }) => {
    await page.route('**/canh-mau/*.jpg', (r) => r.abort())
    await page.goto('/#/dang/ngoi-ghe-bat-cheo?hinh=chup')
    await expect(page.getByText('Không mở được ảnh minh họa.\nKiểm tra mạng rồi mở lại.')).toBeVisible()
    await button(page, 'Tạo dáng').click()
    await atStep(page, 'pose-0')
    await page.unroute('**/canh-mau/*.jpg')
    await button(page, 'Cách chụp').click()
    await atStep(page, 'shoot-0')
    // Lý do hỏng nằm trong sổ lỗi, để Long chép gửi được
    await fresh(page, '/cai-dat/may')
    await expect(page.locator('.log')).toContainText('Mở ảnh minh họa')
  })
  test('chín bố cục nói vì sao ô còn trống, có mạng lại thì mở lại là có hình', async ({ page }) => {
    test.slow()
    await page.route('**/canh-mau/*.jpg', (r) => r.abort())
    await page.goto('/#/dang?xem=bo-cuc')
    const lost = page.getByText('Không mở được ảnh minh họa. Kiểm tra mạng rồi mở lại.')
    await expect(lost).toBeVisible()
    await page.unroute('**/canh-mau/*.jpg')
    await button(page, '32 dáng').click()
    await button(page, '9 bố cục').click()
    await expect(page.locator('.pairs img')).toHaveCount(18, WHOLE_GRID)
    await expect(lost).toHaveCount(0)
  })
})

test('Cài đặt chọn không tự chạy bài thì cả ba bài của thư viện đứng yên chờ bấm', async ({ page }) => {
  await page.goto('/#/cai-dat')
  await button(page, 'Không').click()
  for (const [path, step] of [
    ['/dang/ngoi-ghe-bat-cheo?hinh=dang', 'pose-0'],
    ['/dang/ngoi-ghe-bat-cheo?hinh=chup', 'shoot-0'],
    ['/dang?xem=bo-cuc&bai=ngoi', 'shoot-0'],
  ] as const) {
    await page.goto(`/#${path}`)
    await atStep(page, step)
    await expect(button(page, 'Chạy tiếp'), path).toBeVisible()
  }
})

test('iPhone tắt app lúc đang xem trong thư viện: mở lại đúng dáng, đúng bài, đúng bước', async ({ page }) => {
  const closeAndOpen = () => page.goto('/')
  for (const [path, step] of [
    ['/dang/ngoi-ghe-bat-cheo?hinh=dang', 'pose-3'],
    ['/dang/ngoi-ghe-bat-cheo?hinh=chup', 'shoot-2'],
    ['/dang?xem=bo-cuc&bai=ngoi', 'shoot-4'],
  ] as const) {
    await fresh(page, path)
    await steps(page).nth(+step.at(-1)!).click()
    await atStep(page, step)
    await closeAndOpen()
    await atStep(page, step)
    await expect(button(page, 'Chạy tiếp'), path).toBeVisible()
    expect(page.url().endsWith(`#${path}`), path).toBe(true)
  }
  // Mở lại thì không còn biết đã vào từ đâu: nút lùi vẫn về đúng danh sách, không thoát app
  await button(page, 'Về chín bố cục').click()
  await expect(page.locator('.pairs li')).toHaveCount(9)
  // Đang chọn nhanh thì vẫn ba dáng vừa ra
  await fresh(page, '/chon-nhanh?noi=bien&dua=khong&nguoi=1')
  await expect(page.locator('.picked img')).toHaveCount(3)
  const shown = await page.locator('.picked b').allInnerTexts()
  await closeAndOpen()
  await expect(page.locator('.picked b')).toHaveText(shown)
})

test('đường dẫn gõ sai: nói không thấy dáng, kể cả khi trùng tên có sẵn của JavaScript', async ({ page }) => {
  for (const id of ['khong-co', 'constructor', '__proto__', 'toString']) {
    await fresh(page, `/dang/${id}`)
    await expect(page.getByText('Không thấy dáng này trong máy.'), id).toBeVisible()
  }
})

for (const width of [360, 390, 430])
  test(`rộng ${width}: không màn nào tràn ngang, nút đủ to để chạm`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    for (const path of [
      '/dang',
      '/dang?nguoi=het&chu=ngoi',
      '/dang?xem=bo-cuc',
      '/dang?xem=bo-cuc&bai=ngoi',
      '/dang/hai-nguoi-ngoi-lech',
      '/dang/gac-tay-lan-can?hinh=dang',
      '/dang/gac-tay-lan-can?hinh=chup',
      '/dang/khong-co',
      '/chon-nhanh',
      '/chon-nhanh?noi=bien',
      '/chon-nhanh?noi=bien&dua=bo-qua',
      '/chon-nhanh?noi=bien&dua=bo-qua&nguoi=1',
    ]) {
      await fresh(page, path)
      await expect(page.locator('main')).toBeVisible()
      if (/bai=|dang\/(hai|gac)/.test(path)) await expect(stage(page)).toHaveAttribute('data-angle', /./)
      const { wide, small } = await page.evaluate(() => ({
        wide: document.documentElement.scrollWidth - innerWidth,
        small: [...document.querySelectorAll('main button, main a, nav a')]
          .filter((e) => !e.closest('.bars'))
          .map((e) => ({ name: e.getAttribute('aria-label') ?? e.textContent, height: Math.round(e.getBoundingClientRect().height), width: Math.round(e.getBoundingClientRect().width) }))
          .filter((b) => b.height < 44 || b.width < 44),
      }))
      expect(wide, path).toBeLessThanOrEqual(0)
      expect(small, path).toEqual([])
    }
  })

test.describe('bản đã đóng gói', () => {
  // Chung một bản build: chạy lần lượt trong một tiến trình
  test.describe.configure({ mode: 'default' })
  test.use({ allowed: [/Failed to load resource|network connection was lost|sw\.js/] })
  let app: BuiltApp
  test.beforeAll(async () => {
    app = await serveBuilt()
  })
  test.afterAll(() => app?.close())
  test.beforeEach(() => {
    app.offline = false
    app.missed = []
  })

  test('mất mạng: từ lúc mở app tới lúc thấy 3 dáng dưới 15 giây, rồi xem được trọn bài', async ({ page }) => {
    test.slow()
    await firstOpen(page, app)
    await page.goto('about:blank')
    app.offline = true
    const start = Date.now()
    await page.goto(app.home)
    await page.getByRole('link', { name: 'Không có mạng? Chọn nhanh một dáng' }).click()
    // Tự nhiên nhất khi đứng ngoài trời: biển, không có gì để dựa, hai người
    for (const name of ['Biển', 'Không có gì', '2 người']) await button(page, name).click()
    await expect(page.locator('.picked img')).toHaveCount(3)
    const seconds = (Date.now() - start) / 1000
    test.info().annotations.push({ type: 'giây tới 3 dáng', description: seconds.toFixed(1) })
    expect(seconds).toBeLessThan(15)

    await page.locator('.picked a').first().click()
    await button(page, 'Tạo dáng').click()
    await atStep(page, 'pose-0')
    await button(page, 'Cách chụp').click()
    await atStep(page, 'shoot-0')
    await page.goto(`${app.home}#/dang?xem=bo-cuc`)
    await expect(page.locator('.pairs img')).toHaveCount(18, WHOLE_GRID)
    // Chỉ còn câu hỏi "có bản mới chưa" là đi ra mạng
    expect(app.missed.filter((name) => name !== 'sw.js')).toEqual([])
  })

  test('hình nhỏ vẽ rồi thì lần sau mở là có ngay, không vẽ lại hình nào', async ({ page }) => {
    test.slow()
    await page.addInitScript(() => {
      const draw = HTMLCanvasElement.prototype.toBlob
      Object.assign(window, { drawn: 0 })
      HTMLCanvasElement.prototype.toBlob = function (...args) {
        ;(window as unknown as { drawn: number }).drawn++
        return draw.apply(this, args)
      }
    })
    const drawn = () => page.evaluate(() => (window as unknown as { drawn: number }).drawn),
      kept = () =>
        page.evaluate(async () => {
          const name = (await caches.keys()).find((k) => k.startsWith('so-dang-hinh-'))
          return name ? (await (await caches.open(name)).keys()).length : 0
        })
    await page.goto(`${app.home}#/dang`)
    await expect(cells(page).locator('img')).toHaveCount(21, WHOLE_GRID)
    expect(await drawn()).toBe(21)
    await expect.poll(kept).toBe(21)
    await page.reload()
    await expect(cells(page).locator('img')).toHaveCount(21)
    expect(await drawn()).toBe(0)
  })
})
