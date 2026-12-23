// Các model Gemini app dùng được và thứ tự hỏi.
// Tra tài liệu Google ngày 23/12/2026: cả năm đều có gói miễn phí, nhận ảnh, trả JSON theo khuôn, chịu mức suy nghĩ 'low'.
// Gói miễn phí hay báo 503 cả ngày với từng model. Mỗi model có hạn mức riêng, nên model này bận thì hỏi model khác.
export const MODELS = ['gemini-helium', 'gemini-robotics-er-2-preview', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-3.8-flash'] as const
/** Lựa chọn mặc định: app hỏi lần lượt theo thứ tự trên, model nào trả lời được thì dùng */
export const AUTO = 'tu-chon'

const REST = 10 * 60_000
const busyAt = new Map<string, number>()
/** Model vừa bận. Trong 10 phút tới để nó xếp cuối, khỏi chờ và khỏi mất thêm lượt */
export const noteBusy = (model: string, now = Date.now()): void => void busyAt.set(model, now)
export const forgetBusy = (): void => busyAt.clear()

/** Các model sẽ hỏi, theo thứ tự. Tên cất trong máy từ trước mà nay không còn trong danh sách thì coi như để app tự chọn */
export function askOrder(choice: string, now = Date.now()): string[] {
  if ((MODELS as readonly string[]).includes(choice)) return [choice]
  const resting = (m: string) => now - (busyAt.get(m) ?? -Infinity) < REST
  return [...MODELS.filter((m) => !resting(m)), ...MODELS.filter(resting)]
}
