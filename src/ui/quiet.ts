// Việc nặng (dựng người mẫu, vẽ thẻ) chờ lúc tay đang nghỉ, để đang kéo thì hình không khựng.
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
/** Nhường cho màn hình vẽ một nhịp, và chờ tới khi tay đã rời hình */
export async function quiet(): Promise<void> {
  do await new Promise((r) => setTimeout(r, 30))
  while (fingers.size || performance.now() - lastTouch < 150)
}
