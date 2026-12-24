import { describe, expect, it } from 'vitest'
import { iosVersion, isIphoneSafari } from '../src/core/device'

const IPHONE = (os: string) => `Mozilla/5.0 (iPhone; CPU iPhone OS ${os} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)`
/** Từ iOS 26 Safari giữ nguyên số 18.x ở phần iPhone OS, số thật nằm ở Version */
const SAFARI_27 = `${IPHONE('18_7')} Version/27.0 Mobile/15E148 Safari/604.1`,
  SAFARI_18 = `${IPHONE('18_5')} Version/18.5 Mobile/15E148 Safari/604.1`,
  CHROME = `${IPHONE('26_0_0')} CriOS/138.0.7204.119 Mobile/15E148 Safari/604.1`,
  FIREFOX = `${IPHONE('26_1')} FxiOS/140.2 Mobile/15E148 Safari/604.1`,
  EDGE = `${IPHONE('18_7')} Version/26.0 EdgiOS/138.0.0.0 Mobile/15E148 Safari/604.1`,
  /** App đã cài, hoặc trang mở trong Zalo, Facebook: không có Version, không có Safari */
  INSTALLED = `${IPHONE('18_7')} Mobile/15E148`,
  WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36',
  MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15'

describe('nhận ra Safari trên iPhone', () => {
  it('đúng Safari thì nhận, vì chỉ Safari mới có nút ba vạch trong lời chỉ', () => {
    for (const ua of [SAFARI_27, SAFARI_18]) expect(isIphoneSafari(ua), ua).toBe(true)
  })
  it('trình duyệt khác, trang mở trong Zalo hay Facebook, app đã cài, máy tính: không phải', () => {
    for (const ua of [CHROME, FIREFOX, EDGE, INSTALLED, `${INSTALLED} Zalo iOS/570`, WINDOWS, MAC, '']) expect(isIphoneSafari(ua), ua).toBe(false)
  })
})

describe('phiên bản iOS', () => {
  it('Safari từ iOS 26: lấy số thật ở Version, không lấy số 18.7 đã đứng yên', () => {
    expect(iosVersion(SAFARI_27, 27)).toBe('27.0')
    expect(iosVersion(EDGE, 26)).toBe('26.0')
  })
  it('Safari đời trước và các trình duyệt khác: lấy số iPhone OS', () => {
    expect(iosVersion(SAFARI_18, 0)).toBe('18.5')
    expect(iosVersion(CHROME, 26)).toBe('26.0.0')
    expect(iosVersion(FIREFOX, 26)).toBe('26.1')
  })
  it('app đã cài không cho biết số thật: chỉ nói tới mức chắc chắn', () => {
    expect(iosVersion(INSTALLED, 27)).toBe('27 trở lên')
    expect(iosVersion(INSTALLED, 26)).toBe('26 trở lên')
    expect(iosVersion(INSTALLED, 0)).toBe('18.7')
  })
  it('không phải iPhone thì không có', () => {
    for (const ua of [WINDOWS, MAC, '']) expect(iosVersion(ua, 27), ua).toBeNull()
  })
})
