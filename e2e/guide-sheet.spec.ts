// Thử màn xem trước tờ hướng dẫn gửi người chụp (phiếu 3-2).
import { mkdirSync, writeFileSync } from 'node:fs'
import { expect } from '@playwright/test'
import { atStep, button, test } from './scene-page'

test('mở tờ hướng dẫn từ bài Cách chụp, vẽ xong 1080 px, đóng lại không còn dialog', async ({ page }, testInfo) => {
  await page.goto('/#/canh/mau?cho=3&hinh=chup')
  await atStep(page, 'shoot-0')

  const start = Date.now()
  await button(page, 'Gửi bài này cho người chụp').click()

  const sheet = page.getByRole('dialog', { name: 'Tờ hướng dẫn' })
  await expect(sheet).toBeVisible()

  const send = sheet.getByRole('button', { name: 'Gửi', exact: true })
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
