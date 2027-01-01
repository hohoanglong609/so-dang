import { describe, expect, it } from 'vitest'
import city from '../src/data/dia-diem/da-lat.json'
import data from '../src/data/video-mau/da-lat.json'
import { cityVideosSchema, spotVideoSchema } from '../src/data/types'
import { cityVideos, otherAngles, videosFor } from '../src/data/video-mau'

const places = [
  'ho-xuan-huong', 'doc-suong-nguyet-anh', 'doi-che-cau-dat', 'domaine-de-marie',
  'nha-tho-con-ga', 'ga-da-lat', 'ho-tuyen-lam', 'goc-hongkong',
]

describe('Video góc chụp Đà Lạt', () => {
  it('đọc đúng file, không thay thành phố lạ bằng Đà Lạt', async () => {
    expect(cityVideosSchema.parse(data)).toEqual(data)
    expect(data.cityId).toBe(city.id)
    expect(await cityVideos(city.id)).toEqual(data)
    expect(await cityVideos('khong-co')).toBeNull()
    expect(await videosFor('DL-999.1')).toEqual([])
    expect(await otherAngles('khong-co')).toEqual([])
  })

  it('đúng điểm, đúng công thức, không trùng mã hay liên kết', () => {
    const { videos, missing } = cityVideosSchema.parse(data)
    for (const { placeId, recipeId } of [...videos, ...missing]) {
      const place = city.places.find(p => p.id === placeId)
      expect(place, placeId).toBeDefined()
      if (recipeId !== null) expect(place!.recipes.map(r => r.id), placeId).toContain(recipeId)
    }
    expect(new Set(videos.map(v => v.id)).size).toBe(videos.length)
    expect(new Set(videos.map(v => v.url)).size).toBe(videos.length)
    expect(videos.some(v => v.recipeId !== null)).toBe(true)
    for (const v of videos) {
      const same = videos.filter(w => w.placeId === v.placeId && w.recipeId === v.recipeId &&
        (v.recipeId !== null || w.angle === v.angle))
      expect(same.length, v.id).toBeLessThanOrEqual(v.recipeId ? 5 : 3)
      expect(v.checkedOn >= v.postedOn && v.checkedOn <= data.gatheredOn, v.id).toBe(true)
    }
  })

  for (const id of places) {
    const place = city.places.find(p => p.id === id)!
    it(`${id} chỉ trả góc riêng của điểm`, async () => {
      expect(place).toBeDefined()
      const angles = data.videos.filter(v => v.placeId === id && v.recipeId === null)
      expect(await otherAngles(id)).toEqual(angles)
    })
    for (const recipe of place.recipes) {
      it(`${recipe.id} có video hoặc đúng một lý do còn thiếu`, async () => {
        const matches = (v: { placeId: string, recipeId: string | null }) =>
          v.placeId === id && v.recipeId === recipe.id
        const clips = data.videos.filter(matches)
        expect(data.missing.filter(matches)).toHaveLength(clips.length ? 0 : 1)
        expect(await videosFor(recipe.id)).toEqual(clips)
      })
    }
  }
})

describe('Khuôn video', () => {
  const sample = () => cityVideosSchema.parse(data).videos[0]!
  it.each([
    ['tiktok', 'https://www.tiktok.com/@qingindalat/video/7723819403917200648'],
    ['youtube', 'https://www.youtube.com/watch?v=abcdefghijk'],
    ['youtube', 'https://youtu.be/abcdefghijk'],
    ['facebook', 'https://www.facebook.com/reel/123'],
    ['instagram', 'https://www.instagram.com/reel/abc_1/'],
    ['instagram', 'https://www.instagram.com/p/abc-2/'],
  ])('chỉ nhận liên kết sạch của %s ở %s', (platform, url) => {
    const valid = { ...sample(), platform, url }
    expect(spotVideoSchema.safeParse(valid).success).toBe(true)
    for (const bad of [url.replace('https:', 'http:'), url + '?lang=vi', url + '&t=5', url + '#time']) {
      expect(spotVideoSchema.safeParse({ ...valid, url: bad }).success).toBe(false)
    }
    expect(spotVideoSchema.safeParse({ ...valid, platform: platform === 'youtube' ? 'tiktok' : 'youtube' }).success).toBe(false)
  })

  it.each([
    { platform: 'tiktok', url: 'https://vt.tiktok.com/abc' },
    { platform: 'tiktok', url: 'https://vm.tiktok.com/abc' },
    { platform: 'tiktok', url: 'https://www.tiktok.com/@abc/video/12abc' },
    { platform: 'youtube', url: 'https://www.youtube.com/watch?v=' },
    { platform: 'instagram', url: 'https://www.instagram.com/stories/a/' },
    { platform: 'facebook', url: 'https://www.facebook.com.evil.test/reel/123' },
    { recipeId: null, angle: undefined }, { recipeId: null, angle: ' ' },
    { postedOn: '2026-02-29' }, { checkedOn: '2026-04-31' },
    { postedOn: '2026-12-01', checkedOn: '2026-11-30' },
    { clipAt: '0:60' }, { clipAt: '1:2' }, { clipAt: '-1:00' },
    { where: ' ' }, { facing: 'Hồ #ĐàLạt' }, { landmark: '🌲' }, { author: '' },
    { when: 'Đẹp lắm' }, { when: 'Không rõ giờ quay. Thử lúc 7h' }, { when: 'Không rõ giờ quay. Gợi ý:' },
    { extra: true },
  ])('loại %j', patch => {
    expect(spotVideoSchema.safeParse({ ...sample(), ...patch }).success).toBe(false)
  })

  it('tách giờ quay và gợi ý', () => {
    for (const when of ['Không rõ giờ quay', 'Quay lúc 7h30 sáng', 'Không rõ giờ quay. Gợi ý: Chọn lúc có nắng xiên.']) {
      expect(spotVideoSchema.safeParse({ ...sample(), when }).success).toBe(true)
    }
  })

  it('không chấp nhận lý do hay từ khóa bỏ trống', () => {
    const missing = { placeId: places[0], recipeId: 'DL-9.1', tried: 'ghế ven hồ', reason: 'Không thấy ghế' }
    for (const key of ['tried', 'reason']) {
      expect(cityVideosSchema.safeParse({ ...data, missing: [{ ...missing, [key]: '  ' }] }).success).toBe(false)
    }
  })
})
