// Các model app dùng được và thứ tự hỏi. Cùng một khóa Gemini gọi được cả chín.
// Tra tài liệu Google ngày 23/12/2026: cả chín có gói miễn phí, nhận ảnh, gọi được bằng Interactions API.
// Gói miễn phí hay báo 503 cả ngày với từng model. Mỗi model có hạn mức riêng, nên model này bận thì hỏi model khác.
// Lượt một ngày trong tài khoản của Long, xem ở aistudio.google.com/rate-limit cùng ngày: sáu model đầu 20 lượt mỗi model, hai bản Flash-Lite 500, Gemma 14.400.
// Model giỏi đứng trước, model nhẹ đứng sau. Gemma chưa ai thử trên ảnh cảnh thật.
import { isEmpty } from './quota'

export const MODELS = [
  'gemini-helium',
  'gemini-robotics-er-2-preview',
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3-flash-preview',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemma-4-31b-it',
] as const
/** Câu nói thường cho từng model, hiện trong Cài đặt thay cho tên */
export const MODEL_WORDS: Record<(typeof MODELS)[number], string> = {
  'gemini-helium': 'Giỏi nhất, app hỏi trước tiên',
  'gemini-robotics-er-2-preview': 'Quen nhìn vị trí, bản thử',
  'gemini-4-hydrogen': 'Giỏi, hay bận',
  'gemini-3.8-flash': 'Nhanh, dùng hằng ngày',
  'gemini-3.6-flash': 'Nhanh, đời trước',
  'gemini-3-flash-preview': 'Nhanh, đời đầu, bản thử',
  'gemini-3.5-flash-lite': 'Nhẹ, hỏi được nhiều lần',
  'gemini-3.1-flash-lite': 'Nhẹ, đời trước, hỏi được nhiều lần',
  'gemma-4-31b-it': 'Hỏi được nhiều lần nhất',
}
/** Lựa chọn mặc định: app hỏi lần lượt theo thứ tự trên, model nào trả lời được thì dùng */
export const AUTO = 'tu-chon'

const isGemma = (model: string) => model.startsWith('gemma-')
/** Gemma chỉ có bật và tắt suy nghĩ, không có mức 'low' */
export const thinkingLevel = (model: string): 'low' | 'minimal' => (isGemma(model) ? 'minimal' : 'low')
/** Thư viện mặc định gọi v1, mà model bản thử và Gemma chỉ chắc có ở v1beta */
export const apiVersion = (model: string): 'v1beta' | undefined => (model.endsWith('-preview') || isGemma(model) ? 'v1beta' : undefined)

const REST = 10 * 60_000
const busyAt = new Map<string, number>()
/** Model vừa bận. Trong 10 phút tới để nó xếp cuối, khỏi chờ và khỏi mất thêm lượt */
export const noteBusy = (model: string, now = Date.now()): void => void busyAt.set(model, now)
export const forgetBusy = (): void => busyAt.clear()

/** Các model sẽ hỏi, theo thứ tự. Model vừa bận xuống dưới, model hết lượt trong ngày xuống cuối. Tên cất trong máy từ trước mà nay không còn trong danh sách thì coi như để app tự chọn */
export function askOrder(choice: string, now = Date.now()): string[] {
  if ((MODELS as readonly string[]).includes(choice)) return [choice]
  const rank = (m: string) => (isEmpty(m, now) ? 2 : now - (busyAt.get(m) ?? -Infinity) < REST ? 1 : 0)
  return [0, 1, 2].flatMap((r) => MODELS.filter((m) => rank(m) === r))
}
