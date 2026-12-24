import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Ask, AskInput } from '../src/ai/gemini'
import { forgetBusy } from '../src/ai/models'
import { pingAi } from '../src/ai/ping'
import { forgetUsage, isEmpty, usageToday } from '../src/ai/quota'

const KEY = 'khoa-gia+ping/123',
  FIRST = 'gemini-3.5-flash-lite',
  SECOND = 'gemini-3.1-flash-lite'
type Reply = string | Error | ((i: AskInput) => Promise<string>)
function fake(...replies: Reply[]) {
  const calls: AskInput[] = [],
    ask: Ask = async (i) => {
      const r = replies[calls.length]
      calls.push(i)
      if (r === undefined) throw new Error('Gọi nhiều hơn dự tính')
      if (r instanceof Error) throw r
      return typeof r === 'string' ? r : r(i)
    }
  return { ask, calls, models: () => calls.map((c) => c.model) }
}
const failed = (status: number, message: string) => Object.assign(new Error(message), { status }),
  never = () => new Promise<string>(() => {}),
  busy = () => failed(503, 'The model is overloaded.')
beforeEach(() => {
  forgetUsage()
  forgetBusy()
})
afterEach(() => vi.useRealTimers())

describe('hỏi thử khóa AI', () => {
  it('hỏi một câu rất ngắn, không ảnh, bằng model có 500 lượt một ngày, và tính là một lượt', async () => {
    const { ask, calls } = fake('{"ok":true}')
    expect(await pingAi(`  ${KEY}\n`, undefined, { ask })).toEqual({ ok: true })
    expect(calls).toHaveLength(1)
    expect(calls[0]).toMatchObject({ apiKey: KEY, model: FIRST, images: [] })
    expect(calls[0]!.prompt.length + calls[0]!.system.length).toBeLessThan(120)
    expect(usageToday().calls).toBe(1)
  })

  it('chưa có khóa, hoặc khóa có chữ có dấu thì nói luôn, không gọi', async () => {
    const { ask, calls } = fake()
    expect(await pingAi('  ', undefined, { ask })).toEqual({ ok: false, reason: 'no_key' })
    expect(await pingAi('khóa của tôi', undefined, { ask })).toEqual({ ok: false, reason: 'bad_key' })
    // Dán nhầm cả trang chữ
    expect(await pingAi('x'.repeat(20_000), undefined, { ask })).toEqual({ ok: false, reason: 'bad_key' })
    expect(calls).toHaveLength(0)
    expect(usageToday().calls).toBe(0)
  })

  it.each([
    ['bận', 503, 'The model is overloaded.'],
    ['hết lượt', 429, 'Resource exhausted'],
    ['đã bị Google bỏ', 404, 'Model not found'],
  ])('model đầu %s thì thử model kia', async (_, status, message) => {
    const { ask, models } = fake(failed(status, message), '{"ok":true}')
    expect(await pingAi(KEY, undefined, { ask })).toEqual({ ok: true })
    expect(models()).toEqual([FIRST, SECOND])
    expect(usageToday().calls).toBe(2)
  })

  it('cả hai đều bận thì nói là bận', async () => {
    expect(await pingAi(KEY, undefined, { ask: fake(busy(), busy()).ask })).toEqual({ ok: false, reason: 'quota' })
    // Model sau bị bỏ thì lý do vẫn là model đầu bận: lát nữa hỏi lại còn được
    expect(await pingAi(KEY, undefined, { ask: fake(busy(), failed(404, 'Model not found')).ask })).toEqual({ ok: false, reason: 'quota' })
  })

  it.each([
    ['400 API key not valid', failed(400, 'API key not valid. Please pass a valid API key.'), 'bad_key'],
    ['403', failed(403, 'Permission denied'), 'bad_key'],
    ['mất mạng', new TypeError('Load failed'), 'network'],
  ])('lỗi mà model nào cũng gặp thì dừng luôn: %s', async (_, error, reason) => {
    const { ask, calls } = fake(error)
    expect(await pingAi(KEY, undefined, { ask })).toEqual({ ok: false, reason })
    expect(calls).toHaveLength(1)
  })

  it('model đầu bận, tới model kia mới lộ ra khóa sai hoặc mất mạng: nói đúng lý do sau', async () => {
    expect(await pingAi(KEY, undefined, { ask: fake(busy(), failed(400, 'API key not valid')).ask })).toEqual({ ok: false, reason: 'bad_key' })
    expect(await pingAi(KEY, undefined, { ask: fake(busy(), new TypeError('Load failed')).ask })).toEqual({ ok: false, reason: 'network' })
  })

  it('model đầu hết lượt trong ngày thì cả app nhớ, khỏi hỏi lại nó tới khi Google đếm lại', async () => {
    await pingAi(KEY, undefined, { ask: fake(failed(429, 'Quota exceeded: requests per day'), '{"ok":true}').ask })
    expect(isEmpty(FIRST)).toBe(true)
    expect(isEmpty(SECOND)).toBe(false)
  })

  it('im quá lâu thì thử model kia, cả hai im thì nói là quá lâu', async () => {
    vi.useFakeTimers()
    const { ask, models } = fake(never, never),
      asked = pingAi(KEY, undefined, { ask })
    await vi.advanceTimersByTimeAsync(60_000)
    expect(await asked).toEqual({ ok: false, reason: 'timeout' })
    expect(models()).toEqual([FIRST, SECOND])
  })

  it('rời màn giữa chừng thì thôi ngay, không hỏi tiếp model kia', async () => {
    const stop = new AbortController(),
      { ask, calls } = fake(never),
      asked = pingAi(KEY, stop.signal, { ask })
    stop.abort()
    expect(await asked).toEqual({ ok: false, reason: 'cancelled' })
    expect(calls).toHaveLength(1)
    expect(calls[0]!.signal.aborted).toBe(true)
    expect(await pingAi(KEY, stop.signal, { ask })).toEqual({ ok: false, reason: 'cancelled' })
    expect(calls).toHaveLength(1)
  })

  it('kể lại từng lần hỏng để ghi vào sổ lỗi, khóa đã che', async () => {
    const said: string[] = []
    await pingAi(KEY, undefined, { ask: fake(busy(), failed(400, `API key ${KEY} not valid`)).ask, onFail: (detail) => said.push(detail) })
    expect(said).toEqual([`${FIRST} 503 The model is overloaded.`, `${SECOND} 400 API key *** not valid.`])
    // Thư viện của Google để mã lỗi ngay đầu câu: không ghi hai lần
    await pingAi(KEY, undefined, { ask: fake(failed(400, '400 API key not valid')).ask, onFail: (detail) => said.push(detail) })
    expect(said.at(-1)).toBe(`${FIRST} 400 API key not valid.`)
  })
})
