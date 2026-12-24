import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { analyzeScene, failText, lighten, type FailReason, type Skipped } from '../src/ai/analyze'
import { askGemini, type Ask, type AskInput } from '../src/ai/gemini'
import { apiVersion, askOrder, AUTO, forgetBusy, MODELS, noteBusy, thinkingLevel } from '../src/ai/models'
import { forgetUsage, isEmpty, nextReset, noteEmpty, quotaDay, usageToday } from '../src/ai/quota'
import { buildSchema } from '../src/ai/prompt'
import { poses } from '../src/ve'

const sample = readFileSync(new URL('../mau/ket-qua-ai-mau.json', import.meta.url), 'utf8')
const KEY = 'khoa-thu+khong/that=1'
const input = { apiKey: KEY, models: ['gemini-4-hydrogen'], photos: ['a', 'b', 'c'].map((base64) => ({ base64 })), people: 1 as const, note: 'Áo trắng', poses }

/** Trả lời lần lượt theo danh sách. Là Error thì ném ra, là hàm thì gọi */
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
  return { ask, calls }
}
const failed = (status: number | undefined, message: string, more: object = {}) => Object.assign(new Error(message), { status }, more)
const never = () => new Promise<string>(() => {})
const run = async (o: Parameters<typeof analyzeScene>[1], change: Partial<typeof input> = {}) => {
  const r = await analyzeScene({ ...input, ...change }, o)
  return r.ok ? ('ok' as const) : r.reason
}

describe('hỏi AI', () => {
  it('gửi đủ câu lệnh, khuôn, ảnh theo thứ tự, chỉ dáng đúng số người', async () => {
    const { ask, calls } = fake(sample),
      r = await analyzeScene({ ...input, apiKey: `  ${KEY}\n` }, { ask })
    if (!r.ok) throw new Error(r.detail)
    expect(r.scene.shots).toHaveLength(5)
    expect(r.ms).toBeGreaterThanOrEqual(0)
    expect(calls).toHaveLength(1)
    const q = calls[0]!
    expect(q).toMatchObject({ apiKey: KEY, model: 'gemini-4-hydrogen', images: input.photos })
    expect(q.system).toContain('nhiếp ảnh gia')
    expect(q.prompt).toContain('Có 3 ảnh tổng quát')
    expect(q.prompt).toContain('Áo trắng')
    expect(q.prompt).toContain('"dung-tay-dut-tui"')
    expect(q.prompt).not.toContain('hai-nguoi')
    const one = poses.filter((p) => p.people === 1)
    expect(q.schema).toEqual(buildSchema({ photoCount: 3, poses: one }))
  })
  it('chưa có khóa thì không gọi', async () => {
    const { ask, calls } = fake()
    expect(await run({ ask }, { apiKey: '  ' })).toBe('no_key')
    expect(calls).toHaveLength(0)
  })
  it('khóa có dấu hoặc khoảng trắng ở giữa thì trình duyệt không gửi được, báo khóa sai luôn', async () => {
    const { ask, calls } = fake()
    expect(await run({ ask }, { apiKey: 'khóa của tôi' })).toBe('bad_key')
    // Dán nhầm cả trang chữ
    expect(await run({ ask }, { apiKey: 'x'.repeat(20_000) })).toBe('bad_key')
    expect(calls).toHaveLength(0)
  })
  it('sai khuôn một lần thì hỏi lại, đúng 2 lần gọi', async () => {
    const { ask, calls } = fake('xin chào', sample)
    expect(await run({ ask })).toBe('ok')
    expect(calls).toHaveLength(2)
    expect(calls[1]!.schema).toEqual(calls[0]!.schema)
  })
  it('sai khuôn hai lần thì thôi', async () => {
    const { ask, calls } = fake('xin chào', '{"shots":[]}'),
      r = await analyzeScene(input, { ask })
    expect(r).toMatchObject({ ok: false, reason: 'bad_result', detail: 'Không có chỗ nào' })
    expect(calls).toHaveLength(2)
  })
})

describe('lỗi khi gọi', () => {
  it.each<[string, Error, FailReason]>([
    ['429', failed(429, 'quota_exceeded'), 'quota'],
    ['500', failed(500, 'api_error'), 'quota'],
    ['503', failed(503, 'service_unavailable'), 'quota'],
    ['529 cũng là quá tải', failed(529, 'overloaded'), 'quota'],
    ['402: hết tiền trả trước', failed(402, 'payment_required'), 'quota'],
    ['401', failed(401, 'authentication'), 'bad_key'],
    ['403', failed(403, 'permission_denied'), 'bad_key'],
    ['400 vì khóa', failed(400, 'API key not valid. Please pass a valid API key.'), 'bad_key'],
    ['400 vì khóa, chữ thường, nằm trong thân lỗi', failed(400, 'Bad Request', { error: { error: { code: 'invalid_request', message: 'Your api key expired' } } }), 'bad_key'],
    ['mất mạng', new TypeError('Failed to fetch'), 'network'],
    ['mất mạng, thư viện bọc lại', Object.assign(new Error('Connection error.'), { cause: Object.assign(new Error('x'), { cause: new TypeError('Load failed') }) }), 'network'],
    ['504: máy chủ hết giờ', failed(504, 'deadline_exceeded'), 'timeout'],
    ['mã lỗi nằm ở lớp trong', Object.assign(new Error('Interrupted'), { cause: failed(429, 'rate_limit_exceeded') }), 'quota'],
    ['không có model', failed(404, 'model_not_found'), 'bad_result'],
    ['400 vì dự án chưa đủ điều kiện', failed(400, 'failed_precondition'), 'bad_result'],
    ['lỗi lạ', new Error('gì đó'), 'bad_result'],
  ])('%s, không gọi lại', async (_, error, reason) => {
    const { ask, calls } = fake(error)
    expect(await run({ ask })).toBe(reason)
    expect(calls).toHaveLength(1)
  })
  it('ném thứ không phải Error vẫn ra kết quả', async () => {
    expect(await run({ ask: () => Promise.reject('hỏng') })).toBe('bad_result')
    expect(await run({ ask: () => Promise.reject(undefined) })).toBe('bad_result')
  })
  it('hàm gọi ném lỗi ngay, chưa kịp trả Promise', async () => {
    const ask = (() => {
      throw new TypeError('hỏng')
    }) as Ask
    expect(await run({ ask })).toBe('network')
  })
})

describe('model bận thì hỏi model khác', () => {
  beforeEach(forgetBusy)
  const three = ['a', 'b', 'c'],
    ask3 = async (replies: Reply[], o: Parameters<typeof analyzeScene>[1] = {}) => {
      const { ask, calls } = fake(...replies),
        skipped: Skipped[] = [],
        r = await analyzeScene({ ...input, models: three }, { ask, onSkip: (s) => skipped.push(s), ...o })
      return { r, asked: calls.map((c) => c.model), calls, skipped }
    }
  it.each<[string, Error, FailReason]>([
    ['503 quá tải', failed(503, 'service_unavailable'), 'quota'],
    ['500', failed(500, 'api_error'), 'quota'],
    ['429 hết lượt của model đó', failed(429, 'quota_exceeded'), 'quota'],
    ['504', failed(504, 'deadline_exceeded'), 'timeout'],
    ['404 Google đã bỏ model', failed(404, 'model_not_found'), 'bad_result'],
  ])('%s: sang model sau, mỗi model một lần gọi', async (_, error, reason) => {
    const { r, asked, skipped } = await ask3([error, sample])
    expect(r).toMatchObject({ ok: true, model: 'b' })
    expect(asked).toEqual(['a', 'b'])
    expect(skipped).toMatchObject([{ model: 'a', reason, next: 'b' }])
    expect(skipped[0]!.detail).toContain(error.message)
  })
  it.each<[string, Error, FailReason]>([
    ['khóa sai', failed(401, 'authentication'), 'bad_key'],
    ['mất mạng', new TypeError('Failed to fetch'), 'network'],
    ['tài khoản hết tiền trả trước', failed(402, 'payment_required'), 'quota'],
    ['dự án chưa đủ điều kiện', failed(400, 'failed_precondition'), 'bad_result'],
  ])('%s: model nào cũng vậy nên dừng luôn', async (_, error, reason) => {
    const { r, asked, skipped } = await ask3([error])
    expect(r).toMatchObject({ ok: false, reason, model: 'a' })
    expect(asked).toEqual(['a'])
    expect(skipped).toEqual([])
  })
  it('bận cả thì kể đủ tên và mã lỗi, không hỏi vòng hai', async () => {
    const { r, asked } = await ask3([failed(503, 'x'), failed(429, 'y'), failed(404, 'Không có model c')])
    expect(r).toMatchObject({ ok: false, reason: 'quota', model: 'c', detail: 'a 503, b 429, c 404. Không có model c.' })
    expect(asked).toEqual(three)
  })
  it('model đầu bận, model sau báo khóa sai thì nói khóa sai', async () => {
    expect((await ask3([failed(503, 'x'), failed(403, 'permission_denied')])).r).toMatchObject({ ok: false, reason: 'bad_key', model: 'b' })
  })
  it('model trả lời hỏng hai lần thì hỏi model sau, không coi nó là bận', async () => {
    const { r, asked, skipped } = await ask3(['xin chào', 'vẫn hỏng', sample])
    expect(r).toMatchObject({ ok: true, model: 'b' })
    expect(asked).toEqual(['a', 'a', 'b'])
    expect(skipped).toMatchObject([{ model: 'a', reason: 'bad_result', next: 'b' }])
  })
  it('model chê cả khuôn nhẹ thì hỏi model sau', async () => {
    const no = failed(400, 'Không nhận khuôn', { error: { error: { code: 'invalid_request', message: 'Không nhận khuôn' } } }),
      { r, asked, skipped } = await ask3([no, no, sample])
    expect(r).toMatchObject({ ok: true, model: 'b' })
    expect(asked).toEqual(['a', 'a', 'b'])
    expect(skipped).toMatchObject([{ model: 'a', reason: 'bad_result' }])
  })
  it('model bận rồi model cuối trả lời hỏng: kể đủ hai chuyện', async () => {
    const { r } = await ask3([failed(503, 'x'), 'hỏng', 'hỏng', 'hỏng', 'hỏng'])
    expect(r).toMatchObject({ ok: false, reason: 'quota', model: 'c' })
    expect((r as { detail: string }).detail).toMatch(/^a 503, b sai khuôn, c sai khuôn\./)
  })
  it('sang model mới thì gửi lại khuôn đủ, và được hỏi lại một lần nếu sai khuôn', async () => {
    const complex = failed(400, 'x', { error: { error: { code: 'invalid_request', message: 'The schema is too complex' } } }),
      { r, asked, calls } = await ask3([complex, failed(503, 'x'), 'xin chào', sample])
    expect(r).toMatchObject({ ok: true, model: 'b' })
    expect(asked).toEqual(['a', 'a', 'b', 'b'])
    expect(calls[1]!.schema).toEqual(lighten(calls[0]!.schema))
    expect(calls[2]!.schema).toEqual(calls[0]!.schema)
  })
  it('model im quá lâu thì bỏ, model cuối được chờ tới hết giờ', async () => {
    const late = () => new Promise<string>((r) => setTimeout(() => r(sample), 80)),
      { r, asked, calls, skipped } = await ask3([never, never, late], { patienceMs: 20, timeoutMs: 2000 })
    expect(r).toMatchObject({ ok: true, model: 'c' })
    expect(asked).toEqual(three)
    expect(calls.map((c) => c.signal.aborted)).toEqual([true, true, false])
    expect(skipped.map((s) => s.reason)).toEqual(['timeout', 'timeout'])
  })
  it('chờ một model tính chung cả lần hỏi lại', async () => {
    const slow = (text: string, ms: number) => () => new Promise<string>((r) => setTimeout(() => r(text), ms)),
      { asked } = await ask3([slow('xin chào', 60), never, sample], { patienceMs: 100 })
    expect(asked).toEqual(['a', 'a', 'b'])
  })
  it('hết giờ chung thì dừng, dù còn model chưa hỏi', async () => {
    const { r, asked } = await ask3([failed(503, 'x'), never], { timeoutMs: 30 })
    expect(r).toMatchObject({ ok: false, reason: 'timeout', model: 'b', detail: 'a 503.' })
    expect(asked).toEqual(['a', 'b'])
  })
  it('bấm dừng giữa chừng thì không hỏi model nào nữa', async () => {
    const user = new AbortController(),
      { r, asked } = await ask3([failed(503, 'x'), never], { signal: (setTimeout(() => user.abort(), 20), user.signal) })
    expect(r).toMatchObject({ ok: false, reason: 'cancelled' })
    expect(asked).toEqual(['a', 'b'])
  })
  it('lời báo lúc đổi model cũng che khóa', async () => {
    const { skipped } = await ask3([failed(503, `Bận, khóa ${KEY}`), sample])
    expect(skipped[0]!.detail).toBe('Bận, khóa ***.')
  })
})

describe('thứ tự hỏi', () => {
  beforeEach(forgetBusy)
  it('tự chọn thì hỏi đủ, chọn riêng thì chỉ hỏi model đó, tên lạ thì tự chọn', () => {
    expect(askOrder(AUTO)).toEqual([...MODELS])
    expect(askOrder(AUTO)[0]).toBe('gemini-helium')
    expect(askOrder('gemini-3.8-flash')).toEqual(['gemini-3.8-flash'])
    expect(askOrder('gemini-4-argon')).toEqual([...MODELS])
  })
  it('model vừa bận xếp cuối trong 10 phút, rồi về chỗ cũ', () => {
    const now = 1_800_000_000_000
    noteBusy('gemini-helium', now)
    expect(askOrder(AUTO, now + 60_000)).toEqual([...MODELS.slice(1), 'gemini-helium'])
    expect(askOrder('gemini-helium', now)).toEqual(['gemini-helium'])
    expect(askOrder(AUTO, now + 10 * 60_000)).toEqual([...MODELS])
  })
  it('hỏi mà gặp model bận thì lần sau tự tránh', async () => {
    const { ask } = fake(failed(503, 'x'), sample)
    expect(await run({ ask }, { models: askOrder(AUTO) })).toBe('ok')
    expect(askOrder(AUTO)).toEqual([...MODELS.slice(1), 'gemini-helium'])
  })
})

describe('hết lượt trong ngày', () => {
  const now = Date.UTC(2026, 11, 23, 15, 0) // 22 giờ ở Việt Nam, 7 giờ sáng ở California
  beforeEach(() => {
    forgetBusy()
    forgetUsage()
  })
  it('ngày của Google bắt đầu lúc 15 giờ ở Việt Nam vào mùa đông, 14 giờ vào mùa hè', () => {
    expect(quotaDay(now)).toBe('2026-12-23')
    expect(new Date(nextReset(now)).toISOString()).toBe('2026-12-24T08:00:00.000Z')
    expect(new Date(nextReset(Date.UTC(2027, 6, 1, 3, 30))).toISOString()).toBe('2027-07-01T07:00:00.000Z')
    // hai ngày đổi giờ: dài 23 tiếng và 25 tiếng
    expect(new Date(nextReset(Date.UTC(2027, 2, 14, 8, 30))).toISOString()).toBe('2027-03-15T07:00:00.000Z')
    expect(new Date(nextReset(Date.UTC(2027, 10, 7, 7, 30))).toISOString()).toBe('2027-11-08T08:00:00.000Z')
  })
  it('model hết lượt xếp sau cả model đang bận, tới lúc đếm lại thì về chỗ cũ', () => {
    noteEmpty('gemini-helium', now)
    noteBusy('gemini-4-hydrogen', now)
    const order = askOrder(AUTO, now + 60_000)
    expect(order.slice(-2)).toEqual(['gemini-4-hydrogen', 'gemini-helium'])
    expect(order).toHaveLength(MODELS.length)
    expect(askOrder(AUTO, nextReset(now))).toEqual([...MODELS])
  })
  it('đọc được câu báo hết lượt của ngày, khác với hỏi dồn trong một phút', async () => {
    const day = failed(429, 'Quota exceeded for quota metric GenerateRequestsPerDayPerProjectPerModel-FreeTier, limit: 20'),
      minute = failed(429, 'Quota exceeded, limit: 5. Please retry in 32s.')
    await run({ ask: fake(day, minute, sample).ask }, { models: ['gemini-helium', 'gemini-4-hydrogen', 'gemini-3.8-flash'] })
    expect([isEmpty('gemini-helium'), isEmpty('gemini-4-hydrogen')]).toEqual([true, false])
    expect(askOrder(AUTO).slice(-2)).toEqual(['gemini-4-hydrogen', 'gemini-helium'])
  })
  it('đếm mọi lần gọi, kể cả lần hỏng, qua ngày thì đếm lại', async () => {
    await run({ ask: fake(failed(503, 'x'), 'hỏng', sample).ask }, { models: ['a', 'b'] })
    expect(usageToday().calls).toBe(3)
    expect(usageToday(nextReset()).calls).toBe(0)
  })
})

describe('khuôn quá phức tạp', () => {
  const tooComplex = () => failed(400, '400 The schema is too complex', { error: { error: { code: 'invalid_request', message: 'The schema is too complex' } } })
  it('gọi lại một lần với khuôn nhẹ', async () => {
    const { ask, calls } = fake(tooComplex(), sample)
    expect(await run({ ask })).toBe('ok')
    expect(calls).toHaveLength(2)
    const [full, light] = calls.map((c) => JSON.stringify(c.schema))
    expect(full).toMatch(/minItems/)
    expect(light).not.toMatch(/minItems|maxItems/)
    expect(calls[1]!.schema).toEqual(lighten(calls[0]!.schema))
  })
  it('chữ INVALID_ARGUMENT kiểu cũ cũng nhận ra', async () => {
    const { ask, calls } = fake(failed(400, '{"error":{"code":400,"status":"INVALID_ARGUMENT"}}'), sample)
    expect(await run({ ask })).toBe('ok')
    expect(calls).toHaveLength(2)
  })
  it('khuôn nhẹ vẫn bị từ chối thì thôi', async () => {
    const { ask, calls } = fake(tooComplex(), tooComplex())
    expect(await run({ ask })).toBe('bad_result')
    expect(calls).toHaveLength(2)
  })
  it('khuôn nhẹ mà trả lời sai khuôn thì vẫn còn một lần hỏi lại', async () => {
    const good = fake(tooComplex(), 'xin chào', sample)
    expect(await run({ ask: good.ask })).toBe('ok')
    expect(good.calls).toHaveLength(3)
    expect(good.calls[2]!.schema).toEqual(good.calls[1]!.schema)
    const bad = fake(tooComplex(), 'xin chào', 'xin chào')
    expect(await run({ ask: bad.ask })).toBe('bad_result')
    expect(bad.calls).toHaveLength(3)
  })
  it('bỏ đúng ba thứ, không đụng khuôn gốc', () => {
    const full = buildSchema({ photoCount: 3, poses: poses.filter((p) => p.people === 1) }),
      before = JSON.stringify(full),
      light = lighten(full) as any,
      shot = light.properties.shots.items
    expect(JSON.stringify(full)).toBe(before)
    expect(shot.properties.pose_id).toEqual({ type: 'string' })
    expect(shot.properties.facing.enum).toEqual(['trai', 'phai', 'may'])
    expect(light.properties.scene.properties.place.enum).toHaveLength(6)
    expect(shot.required).toContain('pose_id')
    expect(shot.properties.box_2d.items).toEqual({ type: 'integer' })
  })
})

describe('dừng và quá giờ', () => {
  it('quá giờ, kể cả khi hàm gọi lờ tín hiệu dừng', async () => {
    const { ask, calls } = fake(never)
    expect(await run({ ask, timeoutMs: 20 })).toBe('timeout')
    expect(calls).toHaveLength(1)
    expect(calls[0]!.signal.aborted).toBe(true)
  })
  it('không dặn gì thì chờ 90 giây', async () => {
    vi.useFakeTimers()
    try {
      let ended = ''
      void run({ ask: fake(never).ask }).then((r) => (ended = r))
      await vi.advanceTimersByTimeAsync(89_900)
      expect(ended).toBe('')
      await vi.advanceTimersByTimeAsync(200)
      expect(ended).toBe('timeout')
    } finally {
      vi.useRealTimers()
    }
  })
  it('giờ tính chung cho cả lần hỏi lại', async () => {
    const slow = (text: string, ms: number) => () => new Promise<string>((r) => setTimeout(() => r(text), ms)),
      { ask, calls } = fake(slow('xin chào', 60), slow(sample, 60))
    expect(await run({ ask, timeoutMs: 90 })).toBe('timeout')
    expect(calls).toHaveLength(2)
  })
  it('bấm dừng giữa chừng', async () => {
    const user = new AbortController(),
      { ask, calls } = fake(never)
    setTimeout(() => user.abort(), 10)
    expect(await run({ ask, signal: user.signal })).toBe('cancelled')
    expect(calls[0]!.signal.aborted).toBe(true)
  })
  it('đã dừng từ trước thì không gọi', async () => {
    const { ask, calls } = fake(sample)
    expect(await run({ ask, signal: AbortSignal.abort() })).toBe('cancelled')
    expect(calls).toHaveLength(0)
  })
  it('hàm gọi ném AbortError theo tín hiệu thì vẫn đúng lý do', async () => {
    const obedient = (i: AskInput) =>
      new Promise<string>((_, no) => i.signal.addEventListener('abort', () => no(Object.assign(new Error('aborted'), { name: 'AbortError' }))))
    const user = new AbortController()
    setTimeout(() => user.abort(), 10)
    expect(await run({ ask: fake(obedient).ask, signal: user.signal })).toBe('cancelled')
    expect(await run({ ask: fake(obedient).ask, timeoutMs: 10 })).toBe('timeout')
  })
  it('xong việc thì dọn đồng hồ và tai nghe', async () => {
    vi.useFakeTimers()
    try {
      const user = new AbortController(),
        add = vi.spyOn(user.signal, 'addEventListener'),
        remove = vi.spyOn(user.signal, 'removeEventListener')
      expect(await run({ ask: fake(sample).ask, signal: user.signal })).toBe('ok')
      expect(await run({ ask: fake(new Error('hỏng')).ask, signal: user.signal })).toBe('bad_result')
      expect(vi.getTimerCount()).toBe(0)
      expect(add).toHaveBeenCalledTimes(2)
      expect(remove).toHaveBeenCalledTimes(2)
      expect(remove.mock.calls[0]![1]).toBe(add.mock.calls[0]![1])
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('khóa không lọt ra ngoài', () => {
  const nested = JSON.stringify({ error: { message: JSON.stringify({ url: `https://x/?key=${encodeURIComponent(KEY)}`, key: KEY }) } })
  it.each<[string, Error]>([
    ['nguyên văn', failed(429, `Hết lượt cho khóa ${KEY}`)],
    ['trong đường dẫn', new TypeError(`Failed to fetch https://x/?key=${encodeURIComponent(KEY)}&a=1`)],
    ['trong đường dẫn, mã viết thường', new TypeError(`https://x/?key=${encodeURIComponent(KEY).replace(/%../g, (h) => h.toLowerCase())}`)],
    ['trong JSON lồng nhau', failed(401, nested)],
    ['trong thân lỗi', failed(400, 'Bad Request', { error: { error: { message: `API key ${KEY} not valid` } } })],
    ['ngay chỗ cắt bớt chữ', failed(500, 'x'.repeat(390) + KEY + 'y'.repeat(200))],
  ])('%s', async (_, error) => {
    const r = await analyzeScene(input, { ask: fake(error).ask })
    if (r.ok) throw new Error('phải lỗi')
    for (const leak of [KEY, encodeURIComponent(KEY), encodeURIComponent(KEY).toLowerCase(), KEY.slice(0, 10)]) expect(r.detail).not.toContain(leak)
    expect(r.detail).toContain('***')
  })
  it('AI chép lại khóa trong câu trả lời', async () => {
    const j = JSON.parse(sample) as { shots: { pose_id: string }[] }
    j.shots.forEach((s) => (s.pose_id = KEY))
    const r = await analyzeScene(input, { ask: fake(JSON.stringify(j), JSON.stringify(j)).ask })
    expect(r).toMatchObject({ ok: false, reason: 'bad_result' })
    expect(JSON.stringify(r)).not.toContain(KEY)
  })
})

it('câu báo lỗi đúng bảng trong SPEC mục 9', () => {
  const spec = readFileSync(new URL('../SPEC.md', import.meta.url), 'utf8')
  for (const r of ['no_key', 'bad_key', 'quota', 'timeout', 'network', 'bad_result'] as const) expect(spec, r).toContain(`| ${failText(r)} |`)
  expect(new Set(['no_key', 'bad_key', 'quota', 'timeout', 'network', 'bad_result', 'cancelled'].map((r) => failText(r as FailReason))).size).toBe(7)
  expect(failText('cancelled')).not.toMatch(/!|xin lỗi/i)
})

// Chạy đúng thư viện của Google, chỉ thay phần mạng. Không có lần gọi thật nào
describe('gọi Gemini qua thư viện', () => {
  afterEach(() => vi.unstubAllGlobals())
  const net = (answer: () => Response | Promise<Response>) => {
    const sent: Request[] = []
    vi.stubGlobal('fetch', async (r: Request) => {
      sent.push(r.clone())
      return answer()
    })
    return sent
  }
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  const done = (text: string) =>
    json(200, { id: '', object: 'interaction', status: 'completed', model: 'gemini-4-hydrogen', created: '2026-12-23T00:00:00Z', updated: '2026-12-23T00:00:00Z', steps: [{ type: 'thought', signature: 'x' }, { type: 'model_output', content: [{ type: 'text', text }] }] })

  it('gửi đúng tên trường và đọc được câu trả lời', async () => {
    const warn = vi.spyOn(console, 'warn'),
      error = vi.spyOn(console, 'error'),
      sent = net(() => done(sample))
    expect(await run({ ask: askGemini })).toBe('ok')
    expect(sent).toHaveLength(1)
    const q = sent[0]!,
      body = (await q.json()) as any
    expect(q.method).toBe('POST')
    expect(q.url).toBe('https://generativelanguage.googleapis.com/v1/interactions')
    expect(q.headers.get('x-goog-api-key')).toBe(KEY)
    expect(q.headers.get('api-revision')).toBeNull()
    expect(Object.keys(body).sort()).toEqual(['generation_config', 'input', 'model', 'response_format', 'store', 'system_instruction'])
    expect(body).toMatchObject({ model: 'gemini-4-hydrogen', store: false, generation_config: { thinking_level: 'low' }, response_format: { type: 'text', mime_type: 'application/json' } })
    expect(body.response_format.schema.properties.shots.minItems).toBe(5)
    expect(body.input.map((p: any) => p.type)).toEqual(['text', 'image', 'image', 'image'])
    expect(body.input[1]).toEqual({ type: 'image', data: 'a', mime_type: 'image/jpeg' })
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
  })
  it('model bản thử chỉ có ở v1beta', async () => {
    const sent = net(() => done(sample))
    expect(await run({ ask: askGemini }, { models: ['gemini-robotics-er-2-preview'] })).toBe('ok')
    expect(sent[0]!.url).toBe('https://generativelanguage.googleapis.com/v1beta/interactions')
  })
  it('Gemma cũng gọi v1beta, và chỉ nhận tắt suy nghĩ', async () => {
    const sent = net(() => done(sample))
    expect(await run({ ask: askGemini }, { models: ['gemma-4-31b-it'] })).toBe('ok')
    expect(sent[0]!.url).toContain('/v1beta/')
    expect((await sent[0]!.json()) as any).toMatchObject({ model: 'gemma-4-31b-it', generation_config: { thinking_level: 'minimal' } })
    expect(MODELS.filter((m) => thinkingLevel(m) !== 'low')).toEqual(['gemma-4-31b-it'])
    expect(MODELS.filter((m) => apiVersion(m) === 'v1beta')).toEqual(['gemini-robotics-er-2-preview', 'gemini-3-flash-preview', 'gemma-4-31b-it'])
  })
  it.each<[number, string, string, FailReason]>([
    [429, 'quota_exceeded', 'You exceeded your current quota', 'quota'],
    [503, 'service_unavailable', 'The model is overloaded', 'quota'],
    [401, 'authentication', 'Invalid key', 'bad_key'],
    [400, 'invalid_request', 'API key not valid. Please pass a valid API key.', 'bad_key'],
  ])('lỗi %i chỉ gọi một lần', async (status, code, message, reason) => {
    const sent = net(() => json(status, { error: { code, message } })),
      r = await analyzeScene(input, { ask: askGemini })
    expect(r).toMatchObject({ ok: false, reason })
    if (!r.ok) expect(r.detail).toContain(message)
    if (!r.ok) expect(r.detail).not.toContain('..')
    expect(sent).toHaveLength(1)
  })
  it('mất mạng chỉ gọi một lần, câu lỗi của Safari cũng nhận ra', async () => {
    for (const text of ['Failed to fetch', 'Load failed', 'NetworkError when attempting to fetch resource.']) {
      const sent = net(() => Promise.reject(new TypeError(text)))
      expect(await run({ ask: askGemini })).toBe('network')
      expect(sent).toHaveLength(1)
    }
  })
  it('khuôn bị từ chối thì gửi khuôn nhẹ', async () => {
    let n = 0
    const sent = net(() => (n++ ? done(sample) : json(400, { error: { code: 'invalid_request', message: 'The specified schema produces a constraint that has too many states' } })))
    expect(await run({ ask: askGemini })).toBe('ok')
    expect(sent).toHaveLength(2)
    expect(await sent[1]!.text()).not.toMatch(/minItems|maxItems/)
  })
  it('bấm dừng thì yêu cầu mạng cũng dừng', async () => {
    const user = new AbortController()
    let request: Request | undefined
    vi.stubGlobal('fetch', (r: Request) => {
      request = r
      return new Promise((_, no) => r.signal.addEventListener('abort', () => no(r.signal.reason)))
    })
    setTimeout(() => user.abort(), 200)
    expect(await run({ ask: askGemini, signal: user.signal })).toBe('cancelled')
    expect(request?.signal.aborted).toBe(true)
  })
  it('trả lời trống thì tính là sai khuôn', async () => {
    const sent = net(() => json(200, { id: '', status: 'failed', steps: [] }))
    expect(await run({ ask: askGemini })).toBe('bad_result')
    expect(sent).toHaveLength(2)
  })
})
