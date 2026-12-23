// Đếm lượt hỏi AI trong ngày và nhớ model nào đã hết lượt, để ngoài đường khỏi mất thì giờ hỏi lại nó.
// Google đếm lượt theo ngày ở California: qua nửa đêm bên đó là đếm lại, tức 14 giờ hoặc 15 giờ ở Việt Nam.
const PLACE = 'so-dang.luot-ai'
const LA = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles',
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})
const HOUR = 3_600_000

function there(now: number): { day: string; passed: number } {
  const p = Object.fromEntries(LA.formatToParts(now).map((q) => [q.type, q.value]))
  return { day: `${p.year}-${p.month}-${p.day}`, passed: (+p.hour! * 60 + +p.minute!) * 60_000 + +p.second! * 1000 + (now % 1000) }
}
/** Ngày tính lượt của Google, dạng 2026-12-23 */
export const quotaDay = (now = Date.now()): string => there(now).day
/** Lúc Google đếm lại từ đầu */
export function nextReset(now = Date.now()): number {
  const { day, passed } = there(now),
    guess = now + 24 * HOUR - passed
  // Hôm đổi giờ mùa hè dài 23 hoặc 25 tiếng
  return [guess - HOUR, guess, guess + HOUR].find((t) => quotaDay(t - 1) === day && quotaDay(t) !== day) ?? guess
}

interface Tally {
  day: string
  calls: Record<string, number>
  empty: string[]
}
let tally: Tally | null = null
const blank = (day: string): Tally => ({ day, calls: {}, empty: [] })
function today(now: number): Tally {
  const day = quotaDay(now)
  if (!tally) {
    try {
      const saved = JSON.parse(localStorage.getItem(PLACE) ?? 'null') as Partial<Tally> | null
      if (saved && typeof saved.day === 'string' && saved.calls && Array.isArray(saved.empty)) tally = saved as Tally
    } catch {
      // máy chặn lưu trữ, hoặc bản ghi hỏng: đếm lại từ đầu, không sao
    }
  }
  if (tally?.day !== day) tally = blank(day)
  return tally
}
function save(): void {
  try {
    localStorage.setItem(PLACE, JSON.stringify(tally))
  } catch {
    // không lưu được thì chỉ nhớ tới khi đóng app
  }
}

/** Ghi một lần gọi. Lần hỏng cũng tính, vì Google có thể vẫn trừ lượt */
export function countCall(model: string, now = Date.now()): void {
  const t = today(now)
  t.calls[model] = (t.calls[model] ?? 0) + 1
  save()
}
/** Model đã hết lượt của ngày */
export function noteEmpty(model: string, now = Date.now()): void {
  const t = today(now)
  if (!t.empty.includes(model)) t.empty.push(model)
  save()
}
export const isEmpty = (model: string, now = Date.now()): boolean => today(now).empty.includes(model)
/** Hôm nay máy này đã hỏi mấy lần, và lúc nào Google đếm lại. Cho màn Cài đặt */
export const usageToday = (now = Date.now()): { calls: number; resetAt: number } => ({
  calls: Object.values(today(now).calls).reduce((a, b) => a + b, 0),
  resetAt: nextReset(now),
})
export function forgetUsage(): void {
  tally = null
  try {
    localStorage.removeItem(PLACE)
  } catch {
    // như trên
  }
}
