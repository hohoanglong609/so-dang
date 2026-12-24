// Hai ảnh minh họa đi kèm app, dùng cho bài Cách chụp khi không có ảnh chỗ thật.
import { readFileSync } from 'node:fs'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'

const file = (path: string) => new Response(readFileSync(`public/canh-mau/${path.split('/').pop()}`))
describe('ảnh minh họa', () => {
  let asked: string[], opened: { width: number; height: number }[], answer: (path: string) => Response | Promise<Response>
  const openIllustration = async (scene: 'pho' | 'quan') => (await import('../src/data/illustration-photo')).openIllustration(scene)
  beforeEach(() => {
    vi.resetModules()
    asked = []
    opened = []
    answer = file
    vi.stubGlobal('fetch', async (path: string) => {
      asked.push(path)
      return answer(path)
    })
    vi.stubGlobal('createImageBitmap', async () => {
      const image = { width: 1650, height: 2200, close() {} }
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
