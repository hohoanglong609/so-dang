import { test } from '@playwright/test'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
test('sheet', async ({ page }) => {
  test.setTimeout(120000)
  const dir = process.env.SHEET_DIR!, all = readdirSync(dir).filter((f) => f.endsWith('.jpg') && new RegExp(process.env.SHEET_RE ?? '.').test(f)).sort()
  const per = +(process.env.SHEET_PER ?? 12)
  for (let k = 0; k * per < all.length; k++) {
    const part = all.slice(k * per, k * per + per)
    const url = await page.evaluate(async (list) => {
      const cols = 6, W = 300, H = 650, c = document.createElement('canvas'); c.width = cols * (W + 10); c.height = Math.ceil(list.length / cols) * (H + 34)
      const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; x.font = '15px sans-serif'
      for (const [i, [n, u]] of list.entries()) { const m = new Image(); m.src = u!; await m.decode(); const X = (i % cols) * (W + 10), Y = Math.floor(i / cols) * (H + 34); x.fillText(n!, X + 4, Y + 20); x.drawImage(m, X, Y + 28, W, W * m.height / m.width) }
      return c.toDataURL('image/jpeg', 0.85)
    }, part.map((f) => [f, 'data:image/jpeg;base64,' + readFileSync(`${dir}/${f}`).toString('base64')]))
    writeFileSync(`${process.env.TEMP}/sheet-${k + 1}.jpg`, Buffer.from(url.split(',')[1]!, 'base64'))
  }
})
