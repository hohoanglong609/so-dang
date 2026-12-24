// Báo cáo máy dạng chữ, để Long dán vào khung chat. Khóa AI luôn che.
import { hideKeys, type AppError } from './errors'

const CLOCK = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }),
  DAY = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
/** 09:05 24/12/2026. Giờ ghi hỏng thì để nguyên chữ */
export function when(at: Date | string): string {
  const d = new Date(at)
  return Number.isNaN(+d) ? String(at) : `${CLOCK.format(d)} ${DAY.format(d)}`
}
/** rows: từng dòng [tên, chữ] đang thấy trên màn */
export function deviceReport(rows: readonly (readonly [string, string])[], errors: readonly AppError[], now = new Date()): string {
  return hideKeys(
    [
      `Sổ Dáng, báo cáo máy, ${when(now)}`,
      ...rows.map(([name, text]) => `${name}: ${text}`),
      '',
      errors.length ? `${errors.length} lỗi gần nhất:` : 'Chưa có lỗi nào.',
      ...errors.map((e) => `${when(e.at)}, ${e.where}: ${e.message}${e.times ? `, ${e.times} lần` : ''}`),
    ].join('\n'),
  )
}
