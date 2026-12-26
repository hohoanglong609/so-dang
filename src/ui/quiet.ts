// Việc nặng (dựng người mẫu, vẽ thẻ) chờ lúc tay đang nghỉ, để đang kéo thì hình không khựng.
import { isStoring } from '../data/revive'

const fingers = new Set<number>()
let lastTouch = -1e9
if (typeof window !== 'undefined') {
  const lift = (e: PointerEvent) => {
    fingers.delete(e.pointerId)
    lastTouch = performance.now()
  }
  addEventListener('pointerdown', (e) => {
    if (e.isPrimary) fingers.clear() // ngón cũ nhấc lên ngoài cửa sổ thì trình duyệt không báo
    fingers.add(e.pointerId)
  }, true)
  addEventListener('pointerup', lift, true)
  addEventListener('pointercancel', lift, true)
}
const beat = (ms: number) => new Promise((r) => setTimeout(r, ms))
/**
 * Nhường cho màn hình vẽ một nhịp. Đang ghi dở thì nhường tới khi ghi xong, tối đa 10 nhịp: mỗi bước ghi cần máy rảnh một chút,
 * việc nặng chen vào giữa là thứ vừa bấm nằm ngoài kho tới nửa giây, tắt app lúc đó là mất
 */
export async function letStore(): Promise<void> {
  let beats = 10
  do await beat(20)
  while (isStoring() && --beats)
}
/** Như trên, và chờ tới khi tay đã rời hình */
export async function quiet(): Promise<void> {
  do await beat(30)
  while (fingers.size || performance.now() - lastTouch < 150)
  await letStore()
}
