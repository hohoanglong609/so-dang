// Hỏi AI về một cảnh: ghép câu lệnh, gọi, đọc câu trả lời, đổi mọi lỗi thành một lý do nói được bằng lời.
import type { People, Pose } from '../ve'
import { askGemini, type Ask } from './gemini'
import { noteBusy } from './models'
import { countCall, noteEmpty } from './quota'
import { buildPrompt, buildSchema, SYSTEM_PROMPT } from './prompt'
import { readResult, type AiScene } from './read-result'

export type FailReason = 'no_key' | 'bad_key' | 'quota' | 'timeout' | 'network' | 'bad_result' | 'cancelled'
/** model: model đã trả lời, hoặc model hỏi sau cùng nếu hỏng. ms: thời gian chờ riêng model đó */
export type Outcome = { ok: true; scene: AiScene; ms: number; model: string } | { ok: false; reason: FailReason; detail: string; model: string }
export interface AnalyzeInput {
  apiKey: string
  /** Hỏi lần lượt, lấy từ askOrder. Model nào bận, hết lượt, trả lời không đọc được hoặc đã bị Google bỏ thì hỏi model sau */
  models: readonly string[]
  photos: { base64: string }[]
  people: People
  note?: string
  poses: readonly Pose[]
}

const TIMEOUT = 90_000
/** Còn model khác để hỏi thì không chờ một model lâu hơn chừng này */
const PATIENCE = 40_000
const MAX_DETAIL = 400

/** Câu hiện ra cho người dùng, theo bảng ở SPEC mục 9. 'cancelled' không có trong bảng */
const TEXTS: Record<FailReason, string> = {
  no_key: 'Chưa có khóa AI. Đang gợi ý từ thư viện.',
  bad_key: 'Khóa AI chưa dùng được. Khóa mới tạo cần khoảng một phút mới chạy.',
  quota: 'AI đang bận hoặc hết lượt miễn phí. Đang gợi ý từ thư viện.',
  timeout: 'AI trả lời quá lâu. Đang gợi ý từ thư viện.',
  network: 'Đang mất mạng. Đang gợi ý từ thư viện.',
  bad_result: 'AI trả lời chưa dùng được. Đang gợi ý từ thư viện.',
  cancelled: 'Đã dừng hỏi AI. Đang gợi ý từ thư viện.',
}
export const failText = (reason: FailReason): string => TEXTS[reason]

/** Một model không trả lời được, app sắp hỏi model next */
export interface Skipped {
  model: string
  reason: FailReason
  detail: string
  next: string
}
export interface AnalyzeOptions {
  ask?: Ask
  timeoutMs?: number
  patienceMs?: number
  signal?: AbortSignal
  onSkip?: (s: Skipped) => void
}

/**
 * Hỏi AI. Không bao giờ ném lỗi.
 * Mỗi model gọi nhiều nhất 3 lần: khuôn bị chê quá phức tạp thì gửi lại khuôn nhẹ một lần, trả lời sai khuôn thì hỏi lại một lần.
 * Model bận thì không hỏi lại chính nó, vì lần gọi hỏng vẫn trừ vào lượt trong ngày. Tất cả chung một hạn giờ.
 * Lỗi của riêng một model thì sang model sau. Lỗi mà model nào cũng gặp (khóa sai, mất mạng, hết tiền) thì dừng luôn.
 */
export async function analyzeScene(input: AnalyzeInput, o: AnalyzeOptions = {}): Promise<Outcome> {
  let model = input.models[0] ?? ''
  const apiKey = input.apiKey.trim(),
    hide = hider(apiKey),
    clean = (detail: string) => hide(detail).slice(0, MAX_DETAIL),
    fail = (reason: FailReason, detail = ''): Outcome => ({ ok: false, reason, detail: clean(detail), model })
  if (!apiKey) return fail('no_key')
  // Khóa nằm trong header. Có dấu tiếng Việt hay khoảng trắng thì trình duyệt ném TypeError, dễ nhầm thành mất mạng
  if (/[^\x21-\x7e]/.test(apiKey)) return fail('bad_key', 'Khóa có ký tự lạ')
  if (o.signal?.aborted) return fail('cancelled')

  const ask = o.ask ?? askGemini,
    stop = new AbortController(),
    poses = input.poses.filter((p) => p.people === input.people),
    ctx = { photoCount: input.photos.length, people: input.people, poses },
    prompt = buildPrompt({ ...ctx, note: input.note })
  let ended: 'timeout' | 'cancelled' | null = null
  const end = (reason: 'timeout' | 'cancelled') => {
      ended ??= reason
      stop.abort()
    },
    cancel = () => end('cancelled'),
    timer = setTimeout(() => end('timeout'), o.timeoutMs ?? TIMEOUT),
    skipped: { model: string; reason: FailReason; why: string }[] = [],
    list = () => (skipped.length ? `${skipped.map((s) => `${s.model} ${s.why}`).join(', ')}.` : '')
  o.signal?.addEventListener('abort', cancel)

  /** Hỏi một model cho tới khi có câu trả lời đọc được. Lỗi khi gọi thì ném ra */
  const askOne = async (patience: number | null): Promise<Outcome> => {
    const started = performance.now(),
      left = () => (patience === null ? null : Math.max(0, patience - (performance.now() - started)))
    let schema = buildSchema(ctx),
      light = false,
      askedAgain = false
    for (;;) {
      let raw: string
      try {
        const now = schema
        countCall(model)
        raw = await race((signal) => ask({ apiKey, model, system: SYSTEM_PROMPT, prompt, schema: now, images: input.photos, signal }), stop.signal, left())
      } catch (e) {
        if (ended || light || !isRejectedRequest(e)) throw e
        light = true
        schema = lighten(schema)
        continue
      }
      const r = readResult(raw, ctx)
      if (r.ok) return { ok: true, scene: r.scene, ms: Math.round(performance.now() - started), model }
      if (askedAgain) return fail('bad_result', r.errors.join('; '))
      askedAgain = true
    }
  }
  try {
    for (let i = 0; ; i++) {
      const next = input.models[i + 1]
      let reason: FailReason, detail: string, why: string
      try {
        const r = await askOne(next === undefined ? null : (o.patienceMs ?? PATIENCE))
        if (r.ok) return r
        ;({ reason, detail } = r)
        why = 'sai khuôn'
      } catch (e) {
        if (ended) return fail(ended, ended === 'timeout' ? list() : '')
        const { status, detail: said, text } = describe(e)
        reason = reasonOf(e)
        detail = said
        why = String(status)
        // Model này không nhận khuôn, dù đã gửi khuôn nhẹ: model khác có thể nhận
        if (!isModelProblem(status) && !(next !== undefined && isRejectedRequest(e))) return fail(reason, detail)
        if (status === 429 && isDailyLimit(text)) noteEmpty(model)
        else if (isModelProblem(status)) noteBusy(model)
      }
      skipped.push({ model, reason, why })
      if (next === undefined) {
        if (skipped.length === 1) return fail(reason, detail)
        return fail(skipped.some((s) => s.reason === 'quota') ? 'quota' : reason, `${list()} ${detail}`)
      }
      o.onSkip?.({ model, reason, detail: clean(detail), next })
      model = next
    }
  } finally {
    clearTimeout(timer)
    o.signal?.removeEventListener('abort', cancel)
  }
}

/** Gọi một lần, chạy đua với tín hiệu dừng và với giờ, để bấm Dừng là dừng ngay cả khi lần gọi không nghe tín hiệu */
async function race(call: (signal: AbortSignal) => Promise<string>, outer: AbortSignal, ms: number | null): Promise<string> {
  const mine = new AbortController()
  let quit = () => {},
    clock: ReturnType<typeof setTimeout> | undefined
  const given = new Promise<never>((_, reject) => {
    quit = () => {
      mine.abort()
      reject(new Error('Đã dừng'))
    }
    if (ms !== null)
      clock = setTimeout(() => {
        mine.abort()
        reject(Object.assign(new Error('Chờ quá lâu mà chưa trả lời'), { status: 504 }))
      }, ms)
  })
  given.catch(() => {})
  if (outer.aborted) quit()
  outer.addEventListener('abort', quit)
  try {
    return await Promise.race([call(mine.signal), given])
  } finally {
    clearTimeout(clock)
    outer.removeEventListener('abort', quit)
  }
}

/* ---------- Khuôn nhẹ ---------- */
/** Google từ chối khuôn có quá nhiều nhánh. Số lượng phần tử và danh sách dáng chiếm nhiều nhánh nhất, mà readResult đã tự kiểm hai thứ đó */
export function lighten(schema: object): object {
  const walk = (v: unknown, key = ''): unknown => {
    if (Array.isArray(v)) return v.map((q) => walk(q))
    if (!v || typeof v !== 'object') return v
    return Object.fromEntries(
      Object.entries(v)
        .filter(([k]) => k !== 'minItems' && k !== 'maxItems' && !(key === 'pose_id' && k === 'enum'))
        .map(([k, q]) => [k, walk(q, k)]),
    )
  }
  return walk(schema) as object
}

/* ---------- Đọc lỗi ---------- */
interface Loose {
  message?: unknown
  name?: unknown
  status?: unknown
  statusCode?: unknown
  code?: unknown
  error?: unknown
  body?: unknown
  cause?: unknown
}
const loose = (v: unknown): Loose => (v && typeof v === 'object' ? v : {})
/** Thư viện bọc lỗi nhiều lớp: mã HTTP ở lớp ngoài, còn TypeError của fetch nằm sâu trong cause */
function layers(e: unknown): unknown[] {
  const all: unknown[] = []
  for (let q = e; q !== undefined && q !== null && all.length < 6 && !all.includes(q); q = loose(q).cause) all.push(q)
  return all
}
function describe(e: unknown): { status: number | null; names: string[]; detail: string; text: string } {
  const all = layers(e),
    // Google trả {"error":{"code","message"}}, thư viện cất nguyên vào error
    inner = all.flatMap((q) => [loose(q).error, loose(loose(q).error).error]).map(loose),
    said = [...all.map((q) => (typeof q === 'string' ? q : loose(q).message)), ...inner.flatMap((q) => [q.message, q.code])].filter((t): t is string => typeof t === 'string' && t !== ''),
    status = all.flatMap((q) => [loose(q).status, loose(q).statusCode]).find((n): n is number => typeof n === 'number')
  return {
    status: status ?? null,
    names: all.map((q) => String(loose(q).name ?? '')),
    detail: said
      .filter((t, i) => !said.slice(0, i).some((before) => before.includes(t)))
      .map((t) => (/[.!?]$/.test(t) ? t : `${t}.`))
      .join(' '),
    text: [...said, ...all.map((q) => loose(q).body).filter((t) => typeof t === 'string')].join(' '),
  }
}
function reasonOf(e: unknown): FailReason {
  const { status, names, text } = describe(e)
  if (status !== null) {
    if (status === 401 || status === 403 || (status === 400 && isKeyProblem(text))) return 'bad_key'
    if (status === 408 || status === 504) return 'timeout'
    // 402 là hết tiền trả trước, 5xx là máy chủ trục trặc: với người dùng đều là "đang bận hoặc hết lượt"
    if (status === 429 || status === 402 || status >= 500) return 'quota'
    return 'bad_result'
  }
  if (names.includes('AbortError')) return 'cancelled'
  if (names.includes('TimeoutError')) return 'timeout'
  // fetch hỏng là TypeError trên mọi trình duyệt, chỉ khác câu chữ
  if (layers(e).some((q) => q instanceof TypeError)) return 'network'
  // Lỗi lạ, model không có thật, dự án chưa đủ điều kiện: mạng và khóa không sai, chỉ là không có câu trả lời dùng được
  return 'bad_result'
}
/** Lỗi của riêng một model: bận, hết lượt của nó, im quá lâu, hoặc Google đã bỏ nó. 402 là hết tiền của cả tài khoản nên không tính */
const isModelProblem = (status: number | null): boolean => status !== null && (status === 404 || status === 408 || status === 429 || status >= 500)
/** 429 có hai loại: hỏi dồn trong một phút thì lát sau hết, còn hết lượt trong ngày thì phải đợi tới lúc Google đếm lại */
const isDailyLimit = (text: string): boolean => /per[ _-]?day|daily|retry in \d+ ?h/i.test(text)
const isKeyProblem = (text: string): boolean => /api[ _-]?key/i.test(text)
/** 400 vì nội dung gửi đi, không phải vì khóa. Tài liệu ghi INVALID_ARGUMENT, máy chủ của Interactions API trả mã invalid_request */
function isRejectedRequest(e: unknown): boolean {
  const { status, text } = describe(e)
  return status === 400 && !isKeyProblem(text) && /invalid[ _](argument|request)/i.test(text)
}

/* ---------- Che khóa ---------- */
/** Che khóa bằng ***, kể cả khi khóa bị đổi dạng trong đường dẫn (%2B) hoặc trong JSON lồng nhau (\u002b, \/) */
function hider(key: string): (text: string) => string {
  if (!key) return (text) => text
  const pattern = [...key].map((c) => {
    const hex = c.charCodeAt(0).toString(16).padStart(2, '0')
    return `(?:\\\\*${c.replace(/[^A-Za-z0-9]/, '\\$&')}|%(?:25)*${hex}|\\\\+u00${hex})`
  })
  const find = new RegExp(pattern.join(''), 'gi')
  return (text) => text.replace(find, '***')
}
