// Sổ lỗi: giữ 20 lỗi mới nhất trong máy để màn Kiểm tra máy cho xem và chép ra. Khóa AI luôn che bằng ***.
import { hider } from '../ai/hide-key'
import { loadSettings } from '../data/settings'

export interface AppError {
  /** Lúc xảy ra, lần gần nhất */
  at: string
  /** Màn đang mở, hoặc việc đang làm */
  where: string
  message: string
  /** Lặp lại liền nhau mấy lần */
  times?: number
}
const PLACE = 'so-dang.loi',
  KEEP = 20,
  LONG = 300,
  /** Khóa dạng của Google, để che cả khóa chưa lưu ở Cài đặt: khóa dán ở trang chấm, khóa vừa xóa */
  GOOGLE_KEY = /AIza[\w-]{20,}|AQ\.[\w.-]{20,}/g
/** Máy chặn chỗ cất thì nhớ tới khi đóng app */
let pending: AppError[] | null = null

export function hideKeys(text: string): string {
  const { aiKey } = loadSettings()
  // Mới gõ vài chữ thì chưa phải khóa, che theo nó là nát hết câu
  return (aiKey.length < 8 ? text : hider(aiKey)(text)).replace(GOOGLE_KEY, '***')
}
const isError = (e: unknown): e is AppError => {
  const { at, where, message } = (e ?? {}) as Partial<AppError>
  return typeof at === 'string' && typeof where === 'string' && typeof message === 'string'
}
/** Lỗi mới nhất đứng đầu */
export function recentErrors(): AppError[] {
  if (pending) return pending
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(PLACE) ?? '[]')
    return Array.isArray(saved) ? saved.filter(isError) : []
  } catch {
    return []
  }
}
export function recordError(message: string, where: string): void {
  // Che rồi mới cắt: khóa nằm vắt qua chỗ cắt thì nửa đầu của nó không còn nhận ra được để che
  const now: AppError = { at: new Date().toISOString(), where: hideKeys(where).slice(0, 120), message: hideKeys(message).slice(0, LONG) },
    [last, ...older] = recentErrors(),
    same = last?.message === now.message && last.where === now.where,
    all = same ? [{ ...now, times: (last.times ?? 1) + 1 }, ...older] : [now, ...(last ? [last] : []), ...older].slice(0, KEEP)
  try {
    localStorage.setItem(PLACE, JSON.stringify(all))
    pending = null
  } catch {
    pending = all
  }
}

/** Một câu cho mọi thứ có thể bị ném ra, kèm chỗ hỏng trong mã nếu biết */
function describe(e: unknown): string {
  if (typeof e === 'string' && e) return e
  if (e instanceof Error || e instanceof DOMException) {
    const at = /[\w.-]+\.(?:js|tsx?):\d+:\d+/.exec(e.stack ?? '')?.[0]
    return `${e.name}: ${e.message}${at ? ` (${at})` : ''}`
  }
  if (e === undefined || e === null || e === '') return 'Lỗi không rõ'
  try {
    return JSON.stringify(e) ?? String(e)
  } catch {
    return String(e)
  }
}
/** Đường dẫn đang mở */
const here = () => location.hash || '#/'
/** Ghi một lỗi đã có người bắt: màn hình chỉ nói câu chung, còn chuyện gì thật sự hỏng thì nằm ở sổ lỗi */
export const recordThrown = (e: unknown, where = here()): void => recordError(describe(e), where)
/** Ghi mọi lỗi không ai bắt. Trả về hàm thôi canh */
export function watchErrors(target: EventTarget = window, where = here): () => void {
  const off = new AbortController(),
    { signal } = off
  target.addEventListener('error', (e) => recordThrown((e as ErrorEvent).error ?? (e as ErrorEvent).message, where()), { signal })
  target.addEventListener('unhandledrejection', (e) => recordThrown((e as PromiseRejectionEvent).reason, where()), { signal })
  return () => off.abort()
}
