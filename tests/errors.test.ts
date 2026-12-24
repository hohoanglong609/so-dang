import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Errors = typeof import('../src/app/errors')
let kept: Map<string, string>, blocked: boolean, app: Errors, saveSettings: (typeof import('../src/data/settings'))['saveSettings']
const reopen = async () => {
  vi.resetModules()
  app = await import('../src/app/errors')
  ;({ saveSettings } = await import('../src/data/settings'))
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
  vi.useFakeTimers({ now: new Date('2026-12-24T04:00:00Z') })
  await reopen()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
const messages = () => app.recentErrors().map((e) => e.message)

describe('sổ lỗi', () => {
  it('lỗi mới nhất đứng trên, kèm lúc và chỗ xảy ra, tắt app mở lại vẫn còn', async () => {
    app.recordError('hỏng ảnh', '#/canh/mau')
    vi.setSystemTime(new Date('2026-12-24T04:05:00Z'))
    app.recordError('hỏng camera', '#/cai-dat/may')
    await reopen()
    expect(app.recentErrors()).toEqual([
      { at: '2026-12-24T04:05:00.000Z', where: '#/cai-dat/may', message: 'hỏng camera' },
      { at: '2026-12-24T04:00:00.000Z', where: '#/canh/mau', message: 'hỏng ảnh' },
    ])
  })

  it('chỉ giữ 20 lỗi mới nhất', () => {
    for (let i = 1; i <= 25; i++) app.recordError(`lỗi ${i}`, '#/')
    expect(messages()).toEqual(Array.from({ length: 20 }, (_, i) => `lỗi ${25 - i}`))
  })

  it('một lỗi lặp lại liên tục thì là một dòng có đếm số lần, không đẩy trôi các lỗi khác', () => {
    app.recordError('hỏng ảnh', '#/canh/mau')
    for (let i = 0; i < 50; i++) app.recordError('kéo hỏng', '#/canh/mau')
    expect(app.recentErrors()).toMatchObject([{ message: 'kéo hỏng', times: 50 }, { message: 'hỏng ảnh' }])
  })

  it('câu dài quá thì cắt, không ăn hết chỗ cất', () => {
    app.recordError('x'.repeat(5000), 'y'.repeat(5000))
    const [e] = app.recentErrors()
    expect(e!.message.length).toBeLessThanOrEqual(300)
    expect(e!.where.length).toBeLessThanOrEqual(120)
  })

  it('máy chặn chỗ cất thì vẫn nhớ tới khi đóng app, không ném lỗi chồng lên lỗi', () => {
    blocked = true
    app.recordError('hỏng ảnh', '#/')
    app.recordError('hỏng camera', '#/')
    expect(messages()).toEqual(['hỏng camera', 'hỏng ảnh'])
  })

  it('bản ghi hỏng thì bỏ phần hỏng', () => {
    app.recordError('hỏng ảnh', '#/')
    const [place] = [...kept.keys()]
    kept.set(place!, JSON.stringify([{ at: 5 }, null, ...JSON.parse(kept.get(place!)!)]))
    expect(messages()).toEqual(['hỏng ảnh'])
    kept.set(place!, '{hỏng')
    expect(messages()).toEqual([])
    app.recordError('hỏng camera', '#/')
    expect(messages()).toEqual(['hỏng camera'])
  })
})

describe('khóa AI không nằm trong lỗi', () => {
  const KEY = 'khoa-gia+cua/Long=123'
  it('khóa đang lưu thì che bằng ***, kể cả khi đổi dạng trong đường dẫn', () => {
    saveSettings({ aiKey: KEY })
    app.recordError(`Gọi hỏng với ${KEY}`, `#/x?key=${encodeURIComponent(KEY)}`)
    expect(app.recentErrors()).toMatchObject([{ message: 'Gọi hỏng với ***', where: '#/x?key=***' }])
    expect([...kept].filter(([k]) => k !== 'so-dang.cai-dat').join()).not.toContain('cua')
  })

  it('khóa dạng của Google mà chưa lưu ở Cài đặt cũng che: khóa dán ở trang chấm, khóa vừa xóa', () => {
    const old = `AIzaSy${'D4-_x'.repeat(7)}`.slice(0, 39),
      young = `AQ.Ab8${'Rn_-6'.repeat(10)}`
    app.recordError(`400 ${old} hỏng, ${young}.`, '#/thu/ai')
    expect(messages()).toEqual(['400 *** hỏng, ***'])
  })

  it('che trước rồi mới cắt: khóa nằm vắt qua chỗ cắt không lòi ra nửa đầu', () => {
    saveSettings({ aiKey: KEY })
    app.recordError('x'.repeat(290) + KEY, '#/')
    expect(messages()[0]).not.toContain('khoa')
  })

  it('dán nhầm cả trang chữ vào ô khóa: sổ lỗi vẫn ghi được', () => {
    saveSettings({ aiKey: 'dan-nham '.repeat(5000) })
    app.recordError('hỏng camera', '#/')
    expect(messages()).toEqual(['hỏng camera'])
  })

  it('mới gõ vài chữ vào ô khóa thì chưa phải khóa, không che nát câu lỗi', () => {
    saveSettings({ aiKey: 'a' })
    app.recordError('hỏng camera', '#/')
    expect(messages()).toEqual(['hỏng camera'])
  })
})

describe('bắt lỗi của cả app', () => {
  const watch = () => {
    const target = new EventTarget(),
      stop = app.watchErrors(target, () => '#/canh/mau')
    return { stop, fire: (kind: string, more: object) => target.dispatchEvent(Object.assign(new Event(kind), more)) }
  }
  it('lỗi không ai bắt và lời hứa hỏng đều vào sổ, kèm màn đang mở', () => {
    const { fire } = watch(),
      e = new TypeError('null is not an object')
    e.stack = 'draw@https://a.b/so-dang/assets/SceneScreen-Bq1xZ_9k.js:1:2345\nrun@https://a.b/x.js:1:1'
    fire('error', { message: 'Uncaught', error: e })
    // Lỗi do trình duyệt ném ra thì không có chỗ hỏng trong mã
    fire('unhandledrejection', { reason: Object.defineProperty(new DOMException('Không cho', 'NotAllowedError'), 'stack', { value: undefined }) })
    expect(app.recentErrors()).toMatchObject([
      { where: '#/canh/mau', message: 'NotAllowedError: Không cho' },
      { where: '#/canh/mau', message: 'TypeError: null is not an object (SceneScreen-Bq1xZ_9k.js:1:2345)' },
    ])
  })
  it('thứ ném ra không phải Error thì vẫn ghi được một câu', () => {
    const { fire } = watch()
    fire('error', { message: 'Script error.' })
    fire('unhandledrejection', { reason: 'chữ trần' })
    fire('unhandledrejection', { reason: { code: 7 } })
    fire('unhandledrejection', { reason: undefined })
    const loop: { self?: object } = {}
    loop.self = loop
    fire('unhandledrejection', { reason: loop })
    expect(messages()).toEqual(['[object Object]', 'Lỗi không rõ', '{"code":7}', 'chữ trần', 'Script error.'])
  })
  it('thôi canh thì thôi ghi', () => {
    const { stop, fire } = watch()
    stop()
    fire('error', { message: 'muộn rồi' })
    expect(messages()).toEqual([])
  })
})

it('lỗi đã có người bắt cũng ghi được, có tên lỗi và chỗ hỏng như lỗi không ai bắt', () => {
  const e = new RangeError('ngoài hình')
  e.stack = 'at draw (https://a.b/so-dang/assets/SceneScreen-Bq1xZ_9k.js:1:2345)'
  app.recordThrown(e, 'Mở cảnh')
  expect(app.recentErrors()).toMatchObject([{ where: 'Mở cảnh', message: 'RangeError: ngoài hình (SceneScreen-Bq1xZ_9k.js:1:2345)' }])
})
