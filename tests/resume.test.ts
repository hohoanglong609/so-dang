import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Resume = typeof import('../src/app/resume')
let kept: Map<string, string>, blocked: boolean, app: Resume
/** iPhone nạp lại app: mọi thứ app đang nhớ mất hết, chỉ còn chỗ cất của trình duyệt */
const reopen = async () => {
  vi.resetModules()
  app = await import('../src/app/resume')
}
beforeEach(async () => {
  kept = new Map()
  blocked = false
  const touch = () => {
    if (blocked) throw new DOMException('Bị chặn', 'SecurityError')
  }
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (touch(), kept.get(k) ?? null),
    setItem: (k: string, v: string) => (touch(), void kept.set(k, v)),
  })
  await reopen()
})
afterEach(() => vi.unstubAllGlobals())

const NOW = Date.parse('2026-12-24T04:00:00Z'),
  MINUTE = 60_000,
  DANG = '/canh/mau?cho=2&hinh=dang'

describe('nhớ đường dẫn đang mở', () => {
  it('mở lại trong 2 giờ thì về đúng cảnh, chỗ, hình, bước', async () => {
    app.rememberPlace(`${DANG}&buoc=3`, NOW)
    await reopen()
    expect(app.placeToRestore(NOW + 5 * MINUTE)).toBe(`${DANG}&buoc=3`)
    expect(app.placeToRestore(NOW + 120 * MINUTE)).toBe(`${DANG}&buoc=3`)
  })

  it('quá 2 giờ thì thôi, mở từ trang Cảnh', () => {
    app.rememberPlace(DANG, NOW)
    expect(app.placeToRestore(NOW + 121 * MINUTE)).toBeNull()
  })

  it('đi tới đâu nhớ tới đó, về trang Cảnh rồi mới đóng thì mở lại ở trang Cảnh', () => {
    app.rememberPlace(DANG, NOW)
    app.rememberPlace('/cai-dat', NOW + MINUTE)
    expect(app.placeToRestore(NOW + 2 * MINUTE)).toBe('/cai-dat')
    for (const home of ['/', '', '/?x=1']) {
      app.rememberPlace(DANG, NOW)
      app.rememberPlace(home, NOW + MINUTE)
      expect(app.placeToRestore(NOW + 2 * MINUTE), `"${home}"`).toBeNull()
    }
  })

  it('xem một chỗ thật lâu rồi mới cất máy: 2 giờ tính từ lúc cất', () => {
    app.rememberPlace(DANG, NOW)
    app.stillHere(NOW + 110 * MINUTE)
    expect(app.placeToRestore(NOW + 200 * MINUTE)).toBe(DANG)
  })

  it('đồng hồ của máy bị chỉnh lùi vài phút thì vẫn về được', () => {
    app.rememberPlace(DANG, NOW)
    expect(app.placeToRestore(NOW - 3 * MINUTE)).toBe(DANG)
  })

  it('chưa nhớ gì, bản ghi hỏng, máy chặn chỗ cất: mở từ trang Cảnh, không ném lỗi', () => {
    expect(app.placeToRestore(NOW)).toBeNull()
    app.stillHere(NOW)
    expect(app.placeToRestore(NOW)).toBeNull()
    app.rememberPlace(DANG, NOW)
    const [place] = [...kept.keys()]
    for (const broken of ['{hỏng', 'null', '7', '{"url":5,"at":1}', `{"url":"${DANG}"}`]) {
      kept.set(place!, broken)
      expect(app.placeToRestore(NOW), broken).toBeNull()
    }
    blocked = true
    app.rememberPlace(DANG, NOW)
    app.stillHere(NOW)
    expect(app.placeToRestore(NOW)).toBeNull()
  })
})

describe('mở app', () => {
  it('bước gắn vào cuối đường dẫn để nhớ, bước đầu thì không cần', () => {
    expect(app.withStep(DANG, 3)).toBe(`${DANG}&buoc=3`)
    expect(app.withStep('/canh/mau', 2)).toBe('/canh/mau?buoc=2')
    expect(app.withStep(DANG, 0)).toBe(DANG)
  })

  it('app mở từ trang đầu: đi tới chỗ cũ, đường dẫn thật không mang theo bước', async () => {
    app.rememberPlace(`${DANG}&buoc=3`, NOW)
    await reopen()
    expect(app.openLastPlace('/', NOW + MINUTE)).toBe(DANG)
    expect(app.stepAtOpen(DANG)).toBe(3)
  })

  it('đang mở tấm phủ thì phía sau là cảnh đó, để nút lùi đóng tấm phủ chứ không ra khỏi cảnh', () => {
    expect(app.entriesTo('/canh/a?cho=3&hinh=canh&chinh=dang')).toEqual(['/canh/a?cho=3&hinh=canh', '/canh/a?cho=3&hinh=canh&chinh=dang'])
    expect(app.entriesTo('/canh/a?chinh=chup')).toEqual(['/canh/a', '/canh/a?chinh=chup'])
    expect(app.entriesTo('/canh/a?cho=1&hinh=chup&so=1')).toEqual(['/canh/a?cho=1&hinh=chup', '/canh/a?cho=1&hinh=chup&so=1'])
    expect(app.entriesTo('/canh/a/so?cho=3')).toEqual(['/canh/a?cho=3&hinh=chup', '/canh/a/so?cho=3'])
    expect(app.entriesTo('/canh/a/so')).toEqual(['/canh/a?hinh=chup', '/canh/a/so'])
    for (const plain of ['/canh/a?cho=3&hinh=chup', '/dang?xem=bo-cuc&bai=nua_nguoi', '/cai-dat']) expect(app.entriesTo(plain)).toEqual([plain])
  })

  it('iPhone nạp lại ngay trang đang mở: ở yên, vẫn về đúng bước', async () => {
    app.rememberPlace(`${DANG}&buoc=3`, NOW)
    await reopen()
    expect(app.openLastPlace(DANG, NOW + MINUTE)).toBeNull()
    expect(app.stepAtOpen(DANG)).toBe(3)
  })

  it('mở bằng một đường dẫn khác thì theo đường dẫn đó, không lấy bước của bài cũ', async () => {
    app.rememberPlace(`${DANG}&buoc=3`, NOW)
    await reopen()
    expect(app.openLastPlace('/canh/mau?cho=4&hinh=dang', NOW + MINUTE)).toBeNull()
    expect(app.stepAtOpen('/canh/mau?cho=4&hinh=dang')).toBe(0)
  })

  it('quá 2 giờ mà trang đang mở vẫn là bài đó: xem lại từ đầu', async () => {
    app.rememberPlace(`${DANG}&buoc=3`, NOW)
    await reopen()
    expect(app.openLastPlace(DANG, NOW + 121 * MINUTE)).toBeNull()
    expect(app.stepAtOpen(DANG)).toBe(0)
  })

  it('chỉ dùng cho lần mở app: đi chỗ khác rồi quay lại thì bài chạy từ đầu', async () => {
    app.rememberPlace(`${DANG}&buoc=3`, NOW)
    await reopen()
    app.openLastPlace('/', NOW + MINUTE)
    app.rememberPlace(DANG, NOW + MINUTE)
    expect(app.stepAtOpen(DANG)).toBe(3)
    app.rememberPlace('/canh/mau?cho=2&hinh=chup', NOW + MINUTE)
    app.rememberPlace(DANG, NOW + MINUTE)
    expect(app.stepAtOpen(DANG)).toBe(0)
  })

  it('bước nhớ sai kiểu thì xem từ đầu', async () => {
    for (const bad of ['x', '-2', '1.5']) {
      app.rememberPlace(`${DANG}&buoc=${bad}`, NOW)
      await reopen()
      expect(app.openLastPlace('/', NOW)).toBe(DANG)
      expect(app.stepAtOpen(DANG), bad).toBe(0)
    }
  })
})
