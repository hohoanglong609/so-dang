import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1',
  CHROME = SAFARI.replace('Version/27.0', 'CriOS/138.0.7204.119')

/** Một thẻ mới mở. kept: ngăn của thẻ, null là máy chặn */
async function tab({ ua = SAFARI, standalone = undefined as boolean | undefined, display = false, secure = true, kept = new Map<string, string>() as Map<string, string> | null } = {}) {
  vi.resetModules()
  vi.stubGlobal('navigator', { userAgent: ua, standalone })
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: display && q === '(display-mode: standalone)' }))
  vi.stubGlobal('isSecureContext', secure)
  vi.stubGlobal('sessionStorage', {
    getItem(k: string) {
      if (!kept) throw new DOMException('Bị chặn', 'SecurityError')
      return kept.get(k) ?? null
    },
    setItem(k: string, v: string) {
      if (!kept) throw new DOMException('Bị chặn', 'SecurityError')
      kept.set(k, v)
    },
  })
  return import('../src/app/install')
}
beforeEach(() => vi.unstubAllGlobals())
afterEach(() => vi.unstubAllGlobals())

describe('khi nào phải hiện Cách cài app', () => {
  it('Safari trên iPhone mà chưa cài', async () => {
    const app = await tab()
    expect(app.isInstalled()).toBe(false)
    expect(app.canInstall()).toBe(true)
    expect(app.installDue()).toBe(true)
  })
  it('đã cài rồi thì không', async () => {
    for (const how of [{ standalone: true }, { display: true }]) {
      const app = await tab({ ...how, ua: SAFARI })
      expect(app.isInstalled()).toBe(true)
      expect(app.canInstall()).toBe(false)
      expect(app.installDue()).toBe(false)
    }
  })
  it('trình duyệt khác thì không: ba bước chỉ đúng với Safari', async () => {
    expect((await tab({ ua: CHROME })).canInstall()).toBe(false)
    expect((await tab({ ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/138.0.0.0 Safari/537.36' })).canInstall()).toBe(false)
  })
  it('mở qua Wi-Fi trong nhà thì không: đó là bản xem thử, tắt laptop là hết', async () => {
    expect((await tab({ secure: false })).canInstall()).toBe(false)
  })
  it('bấm dùng tạm trong Safari: thẻ này thôi hiện, tải lại cũng vậy, vẫn vào xem cách cài được', async () => {
    const kept = new Map<string, string>(),
      app = await tab({ kept })
    app.skipInstall()
    expect(app.installDue()).toBe(false)
    const again = await tab({ kept })
    expect(again.installDue()).toBe(false)
    expect(again.canInstall()).toBe(true)
    expect((await tab()).installDue()).toBe(true)
  })
  it('máy chặn chỗ cất: bấm dùng tạm vẫn vào được', async () => {
    const app = await tab({ kept: null })
    expect(app.installDue()).toBe(true)
    app.skipInstall()
    expect(app.installDue()).toBe(false)
  })
})
