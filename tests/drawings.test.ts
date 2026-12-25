// Hình nhỏ của thư viện: ô nào vẽ trước, và giữ lại hình đã vẽ cho lần sau.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nearest, type Box } from '../src/core/nearest'
import { drawingShelf } from '../src/data/drawings'

describe('ô nào vẽ trước', () => {
  const at = (top: number, left = 0): Box => ({ top, bottom: top + 200, left }),
    order = (cells: Record<string, Box>, height = 800) => {
      const left = new Set(Object.keys(cells)),
        out: string[] = []
      for (let i = Object.keys(cells).length; i; i--) {
        const next = nearest(left, (name) => cells[name]!, height)!
        left.delete(next)
        out.push(next)
      }
      return out
    }
  it('ô đang nhìn thấy trước, từ trên xuống, trái sang phải', () => {
    expect(order({ d: at(300, 200), a: at(0), c: at(300), b: at(0, 200) })).toEqual(['a', 'b', 'c', 'd'])
  })
  it('rồi tới ô gần màn hình nhất, dù nằm trên hay nằm dưới', () => {
    // Đã cuộn xuống giữa trang
    expect(order({ farAbove: at(-900), above: at(-260), seen: at(100), below: at(840), farBelow: at(1500) })).toEqual(['seen', 'below', 'above', 'farAbove', 'farBelow'])
  })
  it('ô mới hé ra một phần cũng là đang nhìn thấy', () => {
    expect(order({ below: at(801), peek: at(-199), low: at(799) })).toEqual(['peek', 'low', 'below'])
  })
  it('hết ô thì không còn gì', () => {
    expect(nearest([], () => at(0), 800)).toBeUndefined()
  })
})

/* Kho hình của trình duyệt, chỉ phần app dùng */
class FakeCaches {
  all = new Map<string, Map<string, Response>>()
  full = false
  async open(name: string) {
    const kept = this.all.get(name) ?? new Map<string, Response>()
    this.all.set(name, kept)
    return {
      match: async (key: string) => kept.get(key)?.clone(),
      put: async (key: string, r: Response) => {
        if (this.full) throw new DOMException('hết chỗ', 'QuotaExceededError')
        kept.set(key, r)
      },
    }
  }
  keys = async () => [...this.all.keys()]
  delete = async (name: string) => this.all.delete(name)
}
describe('giữ hình đã vẽ', () => {
  const png = (text: string) => new Blob([text], { type: 'image/png' })
  let disk: FakeCaches, made: Map<string, Blob>
  beforeEach(() => {
    disk = new FakeCaches()
    made = new Map()
    vi.stubGlobal('caches', disk)
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
      const url = `blob:${made.size + 1}`
      made.set(url, b as Blob)
      return url
    })
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
  const read = (url: string | null | undefined) => made.get(url ?? '')?.text()

  it('vẽ một lần, sau đó có ngay không phải chờ', async () => {
    const shelf = drawingShelf('ban-1')
    expect(shelf.at('dang/a')).toBeUndefined()
    expect(await shelf.find('dang/a')).toBeNull()
    const saving = shelf.keep('dang/a', png('A')),
      // Có hình để hiện ngay, không đợi ghi xong
      url = shelf.at('dang/a')
    expect(await read(url)).toBe('A')
    await saving
    expect(shelf.at('dang/a')).toBe(url)
    expect(await shelf.find('dang/a')).toBe(url)
  })
  it('đóng app mở lại thì lấy hình cũ trong máy ra, không vẽ lại', async () => {
    await drawingShelf('ban-1').keep('dang/a', png('A'))
    const again = drawingShelf('ban-1')
    expect(again.at('dang/a')).toBeUndefined()
    const url = await again.find('dang/a')
    expect(await read(url)).toBe('A')
    expect(again.at('dang/a')).toBe(url)
  })
  it('đường dẫn đang giữ bị hỏng: bỏ đi rồi tìm lại thì có đường dẫn khác, cùng hình', async () => {
    const shelf = drawingShelf('ban-1')
    await shelf.keep('dang/a', png('A'))
    const dead = shelf.at('dang/a')
    shelf.drop('dang/a')
    expect(shelf.at('dang/a')).toBeUndefined()
    const url = await shelf.find('dang/a')
    expect(url).not.toBe(dead)
    expect(await read(url)).toBe('A')
  })
  it('app lên bản mới thì bỏ hình cũ, không đụng kho của phần khác', async () => {
    await disk.open('workbox-precache')
    await drawingShelf('ban-1').keep('dang/a', png('A'))
    const newer = drawingShelf('ban-2')
    expect(await newer.find('dang/a')).toBeNull()
    await newer.keep('dang/a', png('B'))
    expect((await disk.keys()).filter((k) => k.includes('ban-1'))).toEqual([])
    expect(await disk.keys()).toContain('workbox-precache')
    expect(await read(await drawingShelf('ban-2').find('dang/a'))).toBe('B')
  })
  it('mở qua Wi-Fi trong nhà không có kho của trình duyệt: vẫn giữ được trong lúc app đang mở', async () => {
    vi.stubGlobal('caches', undefined)
    const shelf = drawingShelf('ban-1')
    expect(await shelf.find('dang/a')).toBeNull()
    await shelf.keep('dang/a', png('A'))
    expect(await read(await shelf.find('dang/a'))).toBe('A')
  })
  it('đang viết mã thì không cất vào máy: sửa cách vẽ rồi tải lại phải thấy hình mới', async () => {
    const shelf = drawingShelf(null)
    await shelf.keep('dang/a', png('A'))
    expect(await read(await shelf.find('dang/a'))).toBe('A')
    expect(await disk.keys()).toEqual([])
    expect(await drawingShelf(null).find('dang/a')).toBeNull()
  })
  it('máy hết chỗ hoặc chặn kho: hình vẫn ra, không báo lỗi', async () => {
    disk.full = true
    const shelf = drawingShelf('ban-1')
    await shelf.keep('dang/a', png('A'))
    expect(await read(shelf.at('dang/a'))).toBe('A')
    disk.open = async () => {
      throw new DOMException('chặn', 'SecurityError')
    }
    const blocked = drawingShelf('ban-1')
    expect(await blocked.find('dang/a')).toBeNull()
    await blocked.keep('dang/a', png('B'))
    expect(await read(blocked.at('dang/a'))).toBe('B')
  })
  it('kho không trả lời thì coi như chưa có, để còn vẽ', async () => {
    vi.useFakeTimers()
    disk.open = () => new Promise(() => undefined)
    const found = drawingShelf('ban-1').find('dang/a')
    await vi.advanceTimersByTimeAsync(1000)
    expect(await found).toBeNull()
    vi.useRealTimers()
  })
  it('hỏi một hình nhiều lần cùng lúc thì chỉ mở một lần', async () => {
    await drawingShelf('ban-1').keep('dang/a', png('A'))
    const again = drawingShelf('ban-1'),
      before = made.size
    const urls = await Promise.all([again.find('dang/a'), again.find('dang/a')])
    expect(urls[0]).toBe(urls[1])
    expect(made.size).toBe(before + 1)
  })
})
