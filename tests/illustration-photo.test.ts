// Hai ảnh minh họa đi kèm app, dùng cho bài Cách chụp khi không có ảnh chỗ thật.
import { readFileSync } from 'node:fs'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'

const file = (path: string) => new Response(readFileSync(`public/canh-mau/${path.split('/').pop()}`))
describe('ảnh minh họa', () => {
  let asked: string[], opened: { width: number; height: number }[], answer: (path: string) => Response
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
  it('máy chủ trả trang web thay cho ảnh thì cũng là lỗi', async () => {
    answer = () => new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } })
    await expect(openIllustration('quan')).rejects.toThrow()
  })
})
