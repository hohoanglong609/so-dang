// Những cảnh AI đang xem, và những cảnh hỏi hụt. File này nhẹ, không kéo theo bộ máy vẽ hay phần gọi AI: trang Cảnh cần nó ngay lúc mở app.

/** Một lượt đang hỏi, sống ngoài màn hình: rời màn Chờ thì vẫn chạy */
export interface Asking {
  /** Bắt đầu lúc nào */
  since: number
  /** Câu báo khi có chuyện khác thường, như phải đổi model */
  step: string | null
  stop: () => void
  /** Xong mọi việc, kể cả ghi vào máy. Không ném lỗi */
  done: Promise<void>
}
let jobs: ReadonlyMap<string, Asking> = new Map()
const watchers = new Set<() => void>()

/** Mã cảnh và lượt đang hỏi của nó. Có đổi gì thì là một Map khác */
export const askingNow = (): ReadonlyMap<string, Asking> => jobs
export function setAsking(sceneId: string, job: Asking | null): void {
  const next = new Map(jobs)
  if (job) next.set(sceneId, job)
  else next.delete(sceneId)
  jobs = next
  for (const tell of watchers) tell()
}
export function onAsking(tell: () => void): () => void {
  watchers.add(tell)
  return () => void watchers.delete(tell)
}

/* ---------- Hỏi hụt ---------- */
// Mã cảnh và lúc bấm hỏi, ghi trước khi hỏi vì iPhone có thể tắt app giữa chừng. AI trả lời rồi thì gạch.
// Còn tên ở đây là được tự hỏi lại. Gạch tên trước rồi mới hỏi, nên mỗi lần bấm chỉ tự hỏi lại một lần.
const PLACE = 'so-dang.hoi-ai',
  KEEP = 2 * 3_600_000

function lost(): Record<string, number> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(PLACE) ?? '{}')
    return Object.fromEntries(Object.entries(saved ?? {}).filter(([, at]) => typeof at === 'number' && Math.abs(Date.now() - at) < KEEP))
  } catch {
    return {}
  }
}
function write(all: Record<string, number>): void {
  try {
    if (Object.keys(all).length) localStorage.setItem(PLACE, JSON.stringify(all))
    else localStorage.removeItem(PLACE)
  } catch {
    // máy chặn chỗ cất thì thôi tự hỏi lại, vẫn còn nút "Hỏi AI lại"
  }
}
/** Bỏ luôn những cảnh đã quá 2 giờ */
export function lostScenes(): string[] {
  const all = lost()
  write(all)
  return Object.keys(all)
}
export const noteAsked = (sceneId: string): void => write({ ...lost(), [sceneId]: Date.now() })
/** Khóa AI vừa bị xóa: dừng mọi lượt đang hỏi, gạch hết tên. Không dừng thì lượt đang chạy vẫn cầm khóa cũ gửi ảnh cho các model sau */
export function stopAll(): void {
  write({})
  for (const job of jobs.values()) job.stop()
}
/** false: không có tên */
export function crossOff(sceneId: string): boolean {
  const { [sceneId]: at, ...rest } = lost()
  if (at === undefined) return false
  write(rest)
  return true
}
