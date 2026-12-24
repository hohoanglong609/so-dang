import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AUTO } from '../src/ai/models'
import type { Settings } from '../src/data/settings'

/** Chỗ cất của trình duyệt. tab: phần của riêng thẻ này. blocked: chế độ riêng tư, nhắc tới là lỗi. full: đọc được, ghi thì hết chỗ */
let kept: Map<string, string>, tab: Map<string, string>, blocked: boolean, full: boolean
let loadSettings: () => Settings, saveSettings: (patch: Partial<Settings>) => boolean, LAB_KEY: string
/** Tắt hẳn app rồi mở lại: bộ nhớ của app mất, chỗ cất của trình duyệt còn */
const reopen = async () => {
  vi.resetModules()
  ;({ loadSettings, saveSettings, LAB_KEY } = await import('../src/data/settings'))
}
beforeEach(async () => {
  kept = new Map()
  tab = new Map()
  blocked = full = false
  vi.stubGlobal('localStorage', {
    getItem(k: string) {
      if (blocked) throw new DOMException('Bị chặn', 'SecurityError')
      return kept.get(k) ?? null
    },
    setItem(k: string, v: string) {
      if (blocked || full) throw new DOMException('Hết chỗ', 'QuotaExceededError')
      kept.set(k, v)
    },
  })
  vi.stubGlobal('sessionStorage', {
    removeItem(k: string) {
      if (blocked) throw new DOMException('Bị chặn', 'SecurityError')
      tab.delete(k)
    },
  })
  await reopen()
})
afterEach(() => vi.unstubAllGlobals())
const only = () => [...kept.keys()]

describe('cài đặt trong máy', () => {
  it('lần đầu mở app: chưa có khóa, để app tự chọn model, bài tự chạy', () => {
    expect(loadSettings()).toEqual({ aiKey: '', aiModel: AUTO, autoPlay: true })
  })

  it('dán khóa một lần, tắt hẳn app mở lại vẫn còn', async () => {
    expect(saveSettings({ aiKey: 'khoa-gia-123' })).toBe(true)
    await reopen()
    expect(loadSettings().aiKey).toBe('khoa-gia-123')
  })

  it('sửa một mục thì các mục khác giữ nguyên', () => {
    saveSettings({ aiKey: 'khoa-gia-123', autoPlay: false })
    saveSettings({ aiModel: 'gemini-3.8-flash', aiConsentAt: '2026-12-24T04:00:00.000Z' })
    expect(loadSettings()).toEqual({ aiKey: 'khoa-gia-123', aiModel: 'gemini-3.8-flash', autoPlay: false, aiConsentAt: '2026-12-24T04:00:00.000Z' })
  })

  it('khóa chép từ web hay dính khoảng trắng và xuống dòng ở hai đầu: bỏ đi', () => {
    saveSettings({ aiKey: ' \n khoa-gia-123\t\n' })
    expect(loadSettings().aiKey).toBe('khoa-gia-123')
  })

  it('xóa khóa thì trong máy không còn dấu vết của khóa, kể cả bản trang chấm giữ cho riêng thẻ này', () => {
    saveSettings({ aiKey: 'khoa-gia-123' })
    tab.set(LAB_KEY, 'khoa-gia-123')
    // Đổi mục khác thì không đụng tới khóa
    saveSettings({ autoPlay: false })
    expect(tab.get(LAB_KEY)).toBe('khoa-gia-123')
    saveSettings({ aiKey: '' })
    expect(loadSettings().aiKey).toBe('')
    expect([...kept.values(), ...tab.values()].join()).not.toContain('khoa-gia')
  })
})

describe('bản ghi hỏng', () => {
  it('không đọc được gì thì về mặc định', () => {
    saveSettings({ aiKey: 'khoa-gia-123' })
    const [place] = only()
    for (const broken of ['{hỏng', 'null', '[]', '7', '"chữ"']) {
      kept.set(place!, broken)
      expect(loadSettings(), broken).toEqual({ aiKey: '', aiModel: AUTO, autoPlay: true })
    }
  })

  it('mục nào còn đọc được thì giữ, mục hỏng về mặc định', () => {
    saveSettings({ aiKey: 'khoa-gia-123' })
    const [place] = only()
    kept.set(place!, JSON.stringify({ aiKey: 5, aiModel: 'model-nay-da-bo', autoPlay: false, aiConsentAt: '2026-12-24T04:00:00.000Z', lastExportAt: 9 }))
    expect(loadSettings()).toEqual({ aiKey: '', aiModel: AUTO, autoPlay: false, aiConsentAt: '2026-12-24T04:00:00.000Z' })
  })
})

describe('máy không cho cất', () => {
  it('hết chỗ thì báo chưa cất được, nhưng app vẫn dùng được khóa tới khi đóng', async () => {
    full = true
    expect(saveSettings({ aiKey: 'khoa-gia-123' })).toBe(false)
    expect(saveSettings({ autoPlay: false })).toBe(false)
    expect(loadSettings()).toMatchObject({ aiKey: 'khoa-gia-123', autoPlay: false })
    await reopen()
    expect(loadSettings().aiKey).toBe('')
  })

  it('có chỗ trở lại thì cất bù cả phần lần trước chưa cất được', async () => {
    full = true
    saveSettings({ aiKey: 'khoa-gia-123' })
    full = false
    expect(saveSettings({ autoPlay: false })).toBe(true)
    await reopen()
    expect(loadSettings()).toMatchObject({ aiKey: 'khoa-gia-123', autoPlay: false })
  })

  it('chế độ riêng tư chặn cả việc nhắc tới chỗ cất: không ném lỗi', () => {
    blocked = true
    expect(loadSettings()).toEqual({ aiKey: '', aiModel: AUTO, autoPlay: true })
    expect(saveSettings({ aiKey: 'khoa-gia-123' })).toBe(false)
    expect(loadSettings().aiKey).toBe('khoa-gia-123')
  })
})
