import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hasRoom, judgeCamera, opensOffline, type CameraSample } from '../src/app/device-checks'

const MB = 1_000_000
beforeEach(() => vi.useRealTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** Ngăn riêng của app trên máy còn free byte trống. quota: mức trình duyệt nói, trên iPhone luôn lớn hơn chỗ trống thật nhiều lần */
function disk({ free = 1000 * MB, quota = 60_000 * MB, usage = 30 * MB, old = false, broken = '' } = {}) {
  const files = new Map<string, number>(old ? [['so-dang-do-cho-trong', 90 * MB]] : []),
    seen = { most: 0, pieces: 0 },
    used = () => [...files.values()].reduce((a, b) => a + b, 0)
  const root = {
    async removeEntry(name: string) {
      if (!files.delete(name)) throw new DOMException('Không có', 'NotFoundError')
    },
    async getFileHandle(name: string) {
      if (broken === 'file') throw new DOMException('Không cho', 'SecurityError')
      files.set(name, 0)
      return {
        async createWritable() {
          if (broken === 'writer') throw new TypeError('createWritable is not a function')
          let size = 0
          return {
            async write(piece: Uint8Array) {
              if (broken === 'slow') await new Promise(() => {})
              if (used() + size + piece.length > free) throw new DOMException('Hết chỗ', 'UnknownError')
              size += piece.length
              seen.pieces++
              seen.most = Math.max(seen.most, piece.length)
            },
            async close() {
              files.set(name, size)
            },
            async abort() {},
          }
        },
        getFile: async () => ({ size: files.get(name) }),
      }
    },
  }
  vi.stubGlobal('navigator', {
    storage: {
      estimate: async () => ({ quota, usage }),
      ...(broken !== 'none' && { getDirectory: async () => root }),
    },
  })
  return { files, seen }
}

describe('máy còn chỗ trống không', () => {
  it('ghi thử đủ chừng đó rồi xóa ngay', async () => {
    const { files, seen } = disk()
    expect(await hasRoom(200 * MB)).toBe(true)
    expect(files.size).toBe(0)
    // Ghi từng miếng nhỏ, không giữ cả 200 MB trong bộ nhớ
    expect(seen.most).toBeLessThanOrEqual(10 * MB)
    expect(seen.pieces).toBeGreaterThan(10)
  })

  it('máy gần đầy mà trình duyệt vẫn nói còn cả chục GB: ghi thử mới biết', async () => {
    const { files } = disk({ free: 120 * MB })
    expect(await hasRoom(200 * MB)).toBe(false)
    expect(files.size).toBe(0)
  })

  it('trình duyệt nói còn ít hơn thế thì khỏi ghi thử', async () => {
    const { seen } = disk({ quota: 150 * MB })
    expect(await hasRoom(200 * MB)).toBe(false)
    expect(seen.pieces).toBe(0)
  })

  it('lần trước đang ghi dở thì app bị tắt: xóa phần còn sót rồi mới đo', async () => {
    const { files } = disk({ free: 250 * MB, old: true })
    expect(await hasRoom(200 * MB)).toBe(true)
    expect(files.size).toBe(0)
  })

  it.each(['none', 'file', 'writer'])('trình duyệt không cho ghi thử (%s) thì nói là không đo được, không đoán', async (broken) => {
    const { files } = disk({ broken })
    expect(await hasRoom(200 * MB)).toBeNull()
    expect(files.size).toBe(0)
  })

  it('trình duyệt không có gì để đo', async () => {
    vi.stubGlobal('navigator', {})
    expect(await hasRoom(200 * MB)).toBeNull()
  })

  it('ghi lâu quá thì thôi, và dọn sạch', async () => {
    vi.useFakeTimers()
    const { files } = disk({ broken: 'slow' }),
      asked = hasRoom(200 * MB)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(await asked).toBeNull()
    expect(files.size).toBe(0)
  })

  it('rời màn giữa chừng thì ngừng ghi và dọn sạch', async () => {
    const { files, seen } = disk(),
      stop = new AbortController(),
      asked = hasRoom(200 * MB, stop.signal)
    stop.abort()
    expect(await asked).toBeNull()
    expect(files.size).toBe(0)
    expect(seen.pieces).toBeLessThan(5)
  })
})

describe('app mở được khi mất mạng không', () => {
  const PAGE = 'https://a.b/so-dang/',
    FILES = ['index.html', 'assets/index-Bu658w-N.js', 'assets/index-F_3sqER7.css', 'canh-mau/pho-1.jpg'].map((f) => PAGE + f)
  /** Trang đang mở, phần giữ file (worker) và những file đã giữ */
  function page({ worker = 'active' as 'active' | 'installing' | 'none' | 'unsupported', kept = FILES } = {}) {
    let finish = () => {}
    const app = { active: worker === 'active' ? {} : null },
      ready = worker === 'active' ? Promise.resolve(app) : new Promise<object>((r) => (finish = () => r(app)))
    vi.stubGlobal('navigator', worker === 'unsupported' ? {} : { serviceWorker: { ready, getRegistration: async () => (worker === 'none' ? undefined : app) } })
    // Tên file giữ trong máy có thêm đuôi ?__WB_REVISION__=
    vi.stubGlobal('caches', { match: async (url: string, o?: { ignoreSearch?: boolean }) => (o?.ignoreSearch && kept.includes(url) ? {} : undefined) })
    vi.stubGlobal('document', { baseURI: PAGE, querySelectorAll: () => [{ src: FILES[1] }, { href: FILES[2] }, { src: 'https://la.com/x.js' }] })
    vi.stubGlobal('location', { origin: 'https://a.b' })
    return { finish: () => finish() }
  }
  it('đã giữ đủ file', async () => {
    page()
    expect(await opensOffline()).toBe('yes')
  })
  it('thiếu một file thì chưa được', async () => {
    for (const lost of FILES) {
      page({ kept: FILES.filter((f) => f !== lost) })
      expect(await opensOffline(), lost).toBe('no')
    }
  })
  it('đang tải dở thì đợi tải xong', async () => {
    vi.useFakeTimers()
    const { finish } = page({ worker: 'installing' }),
      asked = opensOffline()
    await vi.advanceTimersByTimeAsync(5000)
    finish()
    expect(await asked).toBe('yes')
  })
  it('đợi mãi chưa xong thì nói là còn đang tải', async () => {
    vi.useFakeTimers()
    page({ worker: 'installing' })
    const asked = opensOffline()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(await asked).toBe('loading')
  })
  it('trình duyệt không có phần giữ file, hoặc trang chưa gắn phần đó: không được, và không phải chờ lâu', async () => {
    page({ worker: 'unsupported' })
    expect(await opensOffline()).toBe('no')
    vi.useFakeTimers()
    page({ worker: 'none' })
    const asked = opensOffline()
    await vi.advanceTimersByTimeAsync(4000)
    expect(await asked).toBe('no')
  })
  it('trình duyệt chặn phần giữ file: nói chưa được, không ném lỗi làm dòng kiểm tra quay mãi', async () => {
    page()
    const blocked = async () => {
      throw new DOMException('Bị chặn', 'SecurityError')
    }
    vi.stubGlobal('navigator', { serviceWorker: { ready: new Promise(() => {}), getRegistration: blocked } })
    expect(await opensOffline()).toBe('no')
  })
})

describe('camera chạy trong app được bao lâu', () => {
  /** Mỗi 0,25 giây xem một lần: khung hình có mới không, có tối đen không */
  const run = (seconds: number, change: (at: number) => Partial<CameraSample> = () => ({})): CameraSample[] =>
    Array.from({ length: seconds * 4 }, (_, i) => ({ at: (i + 1) * 250, frame: i + 1, dark: false, ended: false, ...change((i + 1) * 250) }))
  it('hình chạy đều đủ 5 giây', () => {
    expect(judgeCamera(run(5))).toEqual({ ok: true })
  })
  it('lên hình một giây rồi tối đen: lỗi hay gặp của app cài trên iPhone', () => {
    expect(judgeCamera(run(5, (at) => ({ dark: at > 1000 })))).toEqual({ ok: false, how: 'dark', seconds: 1 })
  })
  it('hình đứng yên từ giây thứ hai', () => {
    expect(judgeCamera(run(5, (at) => (at > 2000 ? { frame: 8 } : {})))).toEqual({ ok: false, how: 'frozen', seconds: 2 })
  })
  it('máy tắt camera giữa chừng', () => {
    expect(judgeCamera(run(5, (at) => ({ ended: at > 1500 })))).toEqual({ ok: false, how: 'ended', seconds: 1.5 })
  })
  it('chưa bao giờ lên hình', () => {
    expect(judgeCamera(run(5, () => ({ frame: 0 })))).toEqual({ ok: false, how: 'nothing', seconds: 0 })
  })
  it('hình lên chậm, hoặc khựng một nhịp, vẫn là chạy được', () => {
    expect(judgeCamera(run(5, (at) => (at <= 750 ? { frame: 0, dark: true } : {})))).toEqual({ ok: true })
    expect(judgeCamera(run(5, (at) => (at === 2500 ? { frame: 9 } : {})))).toEqual({ ok: true })
    expect(judgeCamera(run(5, (at) => ({ dark: at === 3000 })))).toEqual({ ok: true })
  })
})
