// Cài đặt của app trên máy này. Nằm riêng ở localStorage, ngoài bốn bảng dữ liệu, nên khóa AI không theo cảnh vào file sao lưu.
import { AUTO, MODELS } from '../ai/models'

export interface Settings {
  aiKey: string
  /** Tên model, hoặc AUTO để app tự chọn */
  aiModel: string
  /** Lúc đồng ý gửi ảnh cho Google */
  aiConsentAt?: string
  autoPlay: boolean
  lastExportAt?: string
}
const PLACE = 'so-dang.cai-dat'
/** Khóa dán ở trang chấm (src/dev/AiLab.tsx) nằm ở đây trong sessionStorage, đóng thẻ là mất */
export const LAB_KEY = 'so-dang.khoa-ai-thu'
/** Phần máy chưa cho cất: chế độ riêng tư hoặc hết chỗ. Nhớ tới khi đóng app */
let pending: Settings | null = null

/** Mục nào hỏng thì mục đó về mặc định, các mục khác giữ nguyên */
function read(raw: string | null): Settings {
  let saved: Partial<Record<keyof Settings, unknown>> = {}
  try {
    saved = JSON.parse(raw ?? 'null') ?? {}
  } catch {
    // bản ghi hỏng: như lần đầu mở app
  }
  const { aiKey, aiModel, aiConsentAt, autoPlay, lastExportAt } = saved
  return {
    aiKey: typeof aiKey === 'string' ? aiKey : '',
    aiModel: MODELS.find((m) => m === aiModel) ?? AUTO,
    autoPlay: typeof autoPlay === 'boolean' ? autoPlay : true,
    ...(typeof aiConsentAt === 'string' && { aiConsentAt }),
    ...(typeof lastExportAt === 'string' && { lastExportAt }),
  }
}
export function loadSettings(): Settings {
  if (pending) return pending
  try {
    return read(localStorage.getItem(PLACE))
  } catch {
    return read(null)
  }
}
/** Sửa vài mục. false: máy không cho cất, đóng app là mất */
export function saveSettings(patch: Partial<Settings>): boolean {
  const next = { ...loadSettings(), ...patch }
  next.aiKey = next.aiKey.trim()
  try {
    // Xóa khóa là xóa mọi bản còn trong máy
    if (patch.aiKey !== undefined && !next.aiKey) sessionStorage.removeItem(LAB_KEY)
    localStorage.setItem(PLACE, JSON.stringify(next))
    pending = null
    return true
  } catch {
    pending = next
    return false
  }
}
