import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Trip, TripVideo } from '../src/data/types'
import { parseTrip, tripVideoSchema } from '../src/data/trips'
import { clipLabel, embedUrl, seekMessage, videoId } from '../src/data/trip-video'

const trip = (): Trip => JSON.parse(readFileSync('src/data/trips/da-lat-6-7-1.json', 'utf8'))
const video = (over: Partial<TripVideo> = {}): TripVideo => ({
  platform: 'tiktok',
  url: 'https://www.tiktok.com/@abc.d_1/video/7723819403917200648',
  author: '@abc.d_1',
  postedOn: '2026-12-10',
  clipAt: 12,
  look: 'đứng quay lưng, áo len be, váy trắng dài',
  light: 'chiều, nắng vàng thấp',
  checkedOn: '2027-01-02',
  ...over,
})
const ok = (v: unknown) => tripVideoSchema.safeParse(v).success

describe('khuôn video mẫu', () => {
  it.each([
    ['tiktok', 'https://www.tiktok.com/@abc/video/7723819403917200648', '7723819403917200648'],
    ['youtube', 'https://www.youtube.com/shorts/abcdefghijk', 'abcdefghijk'],
    ['youtube', 'https://www.youtube.com/watch?v=abcdefghi-_', 'abcdefghi-_'],
    ['facebook', 'https://www.facebook.com/reel/2789198914880041', '2789198914880041'],
    ['instagram', 'https://www.instagram.com/reel/Cx_1-a', 'Cx_1-a'],
  ] as const)('%s nhận đường dẫn gốc sạch và lấy đúng mã', (platform, url, id) => {
    const v = video({ platform, url })
    expect(ok(v)).toBe(true)
    expect(videoId(v)).toBe(id)
    for (const bad of [url.replace('https', 'http'), url + '?lang=vi', url + '&t=3', url + '#a']) expect(ok(video({ platform, url: bad })), bad).toBe(false)
  })

  it.each([
    { url: 'https://vt.tiktok.com/abc' }, { platform: 'youtube' as const }, { clipAt: -1 }, { clipAt: 1.5 },
    { look: ' ' }, { author: '' }, { postedOn: '2026-02-30' }, { postedOn: '2027-01-03' },
  ])('loại %j', over => expect(ok(video(over))).toBe(false))

  it('mỗi góc 1 đến 3 video, không lặp', () => {
    const put = (videos: TripVideo[]) => {
      const t = trip()
      t.spots[0]!.angles[0]!.videos = videos
      return parseTrip(t)
    }
    const other = (n: number) => video({ url: `https://www.tiktok.com/@abc/video/772381940391720064${n}` })
    expect(put([video()])).not.toBeNull()
    expect(put([other(1), other(2), other(3)])).not.toBeNull()
    expect(put([])).toBeNull()
    expect(put([other(1), other(2), other(3), other(4)])).toBeNull()
    expect(put([video(), video({ clipAt: 20 })])).toBeNull()
  })
})

describe('khung nhúng chính thức, tua tới đúng giây', () => {
  it('TikTok tua bằng tin nhắn gửi vào khung', () => {
    expect(embedUrl(video())).toMatch(/^https:\/\/www\.tiktok\.com\/player\/v1\/7723819403917200648\?/)
    expect(seekMessage(video())).toEqual({ type: 'seekTo', value: 12, 'x-tiktok-player': true })
  })
  it('YouTube và Facebook tua ngay trên đường dẫn, Instagram không tua được', () => {
    expect(embedUrl(video({ platform: 'youtube', url: 'https://www.youtube.com/shorts/abcdefghijk' })))
      .toBe('https://www.youtube-nocookie.com/embed/abcdefghijk?start=12&playsinline=1&rel=0')
    const fb = new URL(embedUrl(video({ platform: 'facebook', url: 'https://www.facebook.com/reel/27' })))
    expect(fb.origin + fb.pathname).toBe('https://www.facebook.com/plugins/video.php')
    expect([fb.searchParams.get('href'), fb.searchParams.get('t')]).toEqual(['https://www.facebook.com/reel/27', '12'])
    expect(embedUrl(video({ platform: 'instagram', url: 'https://www.instagram.com/reel/Cx1' }))).toBe('https://www.instagram.com/reel/Cx1/embed/')
    expect(seekMessage(video({ platform: 'youtube' }))).toBeNull()
  })
  it('ghi giây dễ đọc', () => {
    expect([0, 12, 75].map(clipLabel)).toEqual(['giây 0', 'giây 12', '1:15'])
  })
})

it('dữ liệu thật: đã soát, không dùng lại một giây cho hai góc', () => {
  const clips = trip().spots.flatMap(s => s.angles.flatMap(a => a.videos ?? []))
  for (const v of clips) expect(v.checkedOn >= '2027-01-02', v.url).toBe(true)
  const keys = clips.map(v => `${videoId(v)}@${v.clipAt}`)
  expect(new Set(keys).size).toBe(keys.length)
})
