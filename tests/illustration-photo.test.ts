// Hai ảnh minh họa đi kèm app, dùng cho bài Cách chụp khi không có ảnh chỗ thật.
import { readFileSync } from 'node:fs'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import type { Illustration } from '../src/core/illustration'

const file = (path: string) => new Response(readFileSync(`public/canh-mau/${path.split('/').pop()}`))
describe('ảnh minh họa', () => {
  let asked: string[], closed: unknown[], opened: { width: number; height: number }[], answer: (path: string) => Response | Promise<Response>
  const openIllustration = async (scene: Illustration['scene']) => (await import('../src/data/illustration-photo')).openIllustration(scene)
  beforeEach(() => {
    vi.resetModules()
    asked = []
    opened = []
    closed = []
    answer = file
    vi.stubGlobal('fetch', async (path: string) => {
      asked.push(path)
      return answer(path)
    })
    vi.stubGlobal('createImageBitmap', async () => {
      const image = { width: 1650, height: 2200, close: () => void closed.push(image) }
      opened.push(image)
      return image
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('mở đúng hai ảnh ghi trong phiếu, số thứ tự 0 để bài không nhắc tới tấm nào', async () => {
    const pho = await openIllustration('pho'),
      quan = await openIllustration('quan')
    expect(asked.map((p) => p.split('/').slice(-2).join('/'))).toEqual(['canh-mau/pho-1.jpg', 'canh-mau/quan-1.jpg'])
    expect(pho).toMatchObject({ image: opened[0], width: 1650, height: 2200, focal35: 26, horizon: 0.5, number: 0 })
    expect(quan).toMatchObject({ image: opened[1], width: 1650, height: 2200, focal35: 26, horizon: 0.5, number: 0 })
    expect(quan.id).not.toBe(pho.id)
  })
  it('bốn ảnh Phố đèn lồng chụp bằng ống kính khác, mỗi lúc chỉ giữ một tấm', async () => {
    const pho = await openIllustration('pho'),
      first = await openIllustration('den-1'),
      last = await openIllustration('den-4')
    expect(asked.slice(1).map((p) => p.split('/').slice(-2).join('/'))).toEqual(['canh-mau/den-1.jpg', 'canh-mau/den-4.jpg'])
    expect(last).toMatchObject({ width: 1200, height: 1600, focal35: 24, horizon: 0.5, number: 0 })
    expect(new Set([pho.id, first.id, last.id]).size).toBe(3)
    // Mở lại đúng tấm đang giữ thì không tải lại, hai ảnh của chín bố cục không bị đụng tới
    expect(await openIllustration('den-4')).toBe(last)
    expect(await openIllustration('pho')).toBe(pho)
    expect(closed).toEqual([first.image])
    // Tấm đã trả bộ nhớ thì mở lại từ đầu
    expect(await openIllustration('den-1')).not.toBe(first)
    expect(closed).toEqual([first.image, last.image])
  })
  it('gọi nhiều lần, kể cả cùng lúc, thì chỉ tải và mở một lần', async () => {
    const [a, b] = await Promise.all([openIllustration('pho'), openIllustration('pho')])
    expect(b).toBe(a)
    expect(await openIllustration('pho')).toBe(a)
    expect(opened).toHaveLength(1)
  })
  it('đứt mạng thì báo lỗi, có mạng lại thì gọi lần nữa là được', async () => {
    answer = () => {
      throw new TypeError('Failed to fetch')
    }
    await expect(openIllustration('pho')).rejects.toThrow()
    answer = file
    expect((await openIllustration('pho')).number).toBe(0)
  })
  describe('lần tải bị treo, không xong cũng không báo hỏng', () => {
    let arrive: (r: Response) => void
    beforeEach(() => {
      vi.useFakeTimers()
      answer = () => new Promise((done) => (arrive = done))
    })
    afterEach(() => void vi.useRealTimers())
    it('mở lại sau một lúc thì tải lần nữa, chưa lâu thì vẫn đợi lần đang tải', async () => {
      void openIllustration('pho')
      void openIllustration('pho')
      await vi.advanceTimersByTimeAsync(4000)
      void openIllustration('pho')
      await vi.advanceTimersByTimeAsync(0)
      expect(asked).toHaveLength(1)
      await vi.advanceTimersByTimeAsync(2000)
      answer = file
      expect((await openIllustration('pho')).number).toBe(0)
      expect(asked).toHaveLength(2)
    })
    it('lần đầu tới trước lần sau thì dùng luôn, không bỏ phí phần đã tải', async () => {
      const first = openIllustration('pho')
      await vi.advanceTimersByTimeAsync(6000)
      const slow = arrive
      const again = openIllustration('pho')
      await vi.advanceTimersByTimeAsync(0)
      slow(file('pho-1.jpg'))
      expect(await again).toBe(await first)
      // Có rồi thì để bao lâu cũng không tải lại
      await vi.advanceTimersByTimeAsync(60_000)
      expect(await openIllustration('pho')).toBe(await first)
      expect(asked).toHaveLength(2)
    })
    it('cả hai lần đều hỏng thì báo lỗi của mạng, rồi lần sau tải lại được', async () => {
      const fails: ((e: Error) => void)[] = []
      answer = () => new Promise((_, fail) => fails.push(fail))
      const first = openIllustration('pho')
      await vi.advanceTimersByTimeAsync(6000)
      const again = openIllustration('pho')
      await vi.advanceTimersByTimeAsync(0)
      for (const fail of fails) fail(new TypeError('Load failed'))
      await expect(first).rejects.toThrow('Load failed')
      await expect(again).rejects.toThrow('Load failed')
      answer = file
      expect((await openIllustration('pho')).number).toBe(0)
    })
  })
  it('máy chủ trả trang web thay cho ảnh thì cũng là lỗi', async () => {
    answer = () => new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } })
    await expect(openIllustration('quan')).rejects.toThrow()
  })
})
