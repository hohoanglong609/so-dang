// Tên cảnh như hiện trên trang Cảnh.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { sceneName } from '../src/core/names'

describe('tên cảnh', () => {
  // Máy chạy bài thử hay đặt giờ UTC, lúc đó lấy nhầm giờ UTC cũng ra đúng
  const { TZ } = process.env
  beforeAll(() => void (process.env.TZ = 'Asia/Ho_Chi_Minh'))
  afterAll(() => void (TZ === undefined ? delete process.env.TZ : (process.env.TZ = TZ)))
  const at = (...t: [number, number, number, number, number]) => new Date(...t).toISOString()
  it('AI đã đặt tên thì dùng tên đó', () => {
    expect(sceneName('Phố tường vàng', at(2026, 11, 25, 10, 30))).toBe('Phố tường vàng')
  })
  it('chưa có tên thì gọi bằng ngày giờ tạo, theo giờ của máy', () => {
    expect(sceneName('Cảnh mới', at(2026, 11, 25, 10, 30))).toBe('Cảnh 25/12, 10:30')
    expect(sceneName('Cảnh mới', at(2027, 0, 3, 7, 5))).toBe('Cảnh 3/1, 07:05')
  })
})
