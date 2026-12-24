// Hỏi thử trước khi đi: khóa AI còn trả lời không. Một câu rất ngắn, không ảnh, nên nhanh và gần như không tốn gì.
import { describe, isDailyLimit, isModelProblem, race, reasonOf, type FailReason } from './analyze'
import { askGemini, type Ask } from './gemini'
import { hider } from './hide-key'
import { noteBusy } from './models'
import { countCall, noteEmpty } from './quota'

/** Hai bản Flash-Lite có 500 lượt một ngày mỗi model, hỏi thử ở đây thì không lạm vào 20 lượt của model giỏi */
const PING_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'],
  PATIENCE = 15_000
const QUESTION = {
  system: 'Trả lời thật ngắn.',
  prompt: 'Bạn có nghe không? Có thì ok là true.',
  schema: { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'] },
  images: [],
}
interface PingOptions {
  ask?: Ask
  /** Mỗi lần gọi hỏng, kể cả lần sau đó model kia trả lời được. Khóa đã che */
  onFail?: (detail: string) => void
}

/** Không bao giờ ném lỗi. Model đầu bận hoặc im quá lâu thì thử model kia, khóa sai hay mất mạng thì dừng luôn */
export async function pingAi(apiKey: string, signal?: AbortSignal, { ask = askGemini, onFail }: PingOptions = {}): Promise<{ ok: true } | { ok: false; reason: FailReason }> {
  const key = apiKey.trim(),
    hide = hider(key),
    stop = signal ?? new AbortController().signal,
    fail = (reason: FailReason) => ({ ok: false, reason }) as const
  if (!key) return fail('no_key')
  // Như analyzeScene: khóa đi trong header, có ký tự lạ thì trình duyệt không gửi được
  if (/[^\x21-\x7e]/.test(key)) return fail('bad_key')
  const reasons: FailReason[] = []
  for (const model of PING_MODELS) {
    if (stop.aborted) return fail('cancelled')
    try {
      countCall(model)
      await race((s) => ask({ ...QUESTION, apiKey: key, model, signal: s }), stop, PATIENCE)
      return { ok: true }
    } catch (e) {
      if (stop.aborted) return fail('cancelled')
      const { status, detail, text } = describe(e),
        reason = reasonOf(e)
      onFail?.(hide([model, detail.startsWith(`${status} `) ? null : status, detail].filter(Boolean).join(' ')))
      if (!isModelProblem(status)) return fail(reason)
      reasons.push(reason)
      if (status === 429 && isDailyLimit(text)) noteEmpty(model)
      else noteBusy(model)
    }
  }
  return fail(reasons.includes('quota') ? 'quota' : reasons.at(-1)!)
}
