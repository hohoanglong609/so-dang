// App đang mở từ đâu, và có phải chỉ cách cài trước không. Dữ liệu trong Safari không chuyển sang app đã cài (SPEC mục 11), nên cài xong mới dùng.
import { isIphoneSafari } from '../core/device'

const PLACE = 'so-dang.dung-tam-safari'
let skipped = false

/** Đang mở từ màn hình chính. standalone: phần riêng của Safari trên iPhone */
export const isInstalled = (): boolean => (navigator as { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches
/** Mở qua http trong nhà là bản xem thử từ laptop, cài về thì tắt laptop là hết dùng */
export const canInstall = (): boolean => isSecureContext && isIphoneSafari(navigator.userAgent) && !isInstalled()
/** Mở trang Cảnh thì hiện Cách cài app trước */
export function installDue(): boolean {
  if (!canInstall() || skipped) return false
  try {
    return sessionStorage.getItem(PLACE) === null
  } catch {
    return true
  }
}
/** Vẫn muốn dùng trong Safari: thẻ này thôi hiện, mở thẻ khác thì hiện lại */
export function skipInstall(): void {
  skipped = true
  try {
    sessionStorage.setItem(PLACE, '1')
  } catch {
    // máy chặn chỗ cất thì tải lại trang phải bấm lần nữa, không sao
  }
}
