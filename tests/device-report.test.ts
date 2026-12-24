import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deviceReport } from '../src/app/device-report'
import { saveSettings } from '../src/data/settings'

const KEY = 'khoa-gia+kiem/thu.123'
beforeEach(() => {
  const kept = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) })
})
const NOW = new Date(2026, 11, 24, 9, 5)

describe('báo cáo chép ra', () => {
  it('đủ từng dòng đang thấy trên màn, và từng lỗi kèm chỗ xảy ra', () => {
    const text = deviceReport(
      [
        ['Phiên bản iOS', '27.0'],
        ['Đang mở từ', 'Màn hình chính'],
      ],
      [
        { at: new Date(2026, 11, 24, 8, 30).toISOString(), where: '#/canh/mau?cho=1&hinh=dang', message: 'TypeError: hỏng (SceneScreen.js:1:2)', times: 3 },
        { at: new Date(2026, 11, 23, 21, 0).toISOString(), where: 'Hỏi thử khóa AI', message: 'gemini-3.5-flash-lite 503' },
      ],
      NOW,
    )
    expect(text.split('\n')).toEqual([
      'Sổ Dáng, báo cáo máy, 09:05 24/12/2026',
      'Phiên bản iOS: 27.0',
      'Đang mở từ: Màn hình chính',
      '',
      '2 lỗi gần nhất:',
      '08:30 24/12/2026, #/canh/mau?cho=1&hinh=dang: TypeError: hỏng (SceneScreen.js:1:2), 3 lần',
      '21:00 23/12/2026, Hỏi thử khóa AI: gemini-3.5-flash-lite 503',
    ])
  })
  it('chưa có lỗi', () => {
    expect(deviceReport([], [], NOW)).toMatch(/Chưa có lỗi nào\.$/)
  })
  it('khóa AI không bao giờ lọt ra, dù nằm ở dòng nào', () => {
    saveSettings({ aiKey: KEY })
    const text = deviceReport([['Máy', `abc ${KEY}`]], [{ at: NOW.toISOString(), where: KEY, message: `?key=${encodeURIComponent(KEY)}` }], NOW)
    expect(text).not.toContain(KEY)
    expect(text).not.toContain(encodeURIComponent(KEY))
    expect(text.match(/\*\*\*/g)).toHaveLength(3)
  })
  it('giờ hỏng trong sổ lỗi không làm hỏng cả báo cáo', () => {
    expect(deviceReport([], [{ at: 'hôm qua', where: 'đâu đó', message: 'gì đó' }], NOW)).toContain('đâu đó: gì đó')
  })
})
