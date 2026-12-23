// Chạm đúp vào một nút đổi màn: lần chạm thứ hai rơi trúng nút nào của màn mới nằm ngay đó. Bỏ qua lần chạm ấy.
const SOON = 400, // mili giây kể từ lần chạm đầu
  NEAR = 40 // điểm ảnh
interface Tap {
  x: number
  y: number
  at: number
  /** Trình duyệt đã báo click, hoặc sẽ không báo nữa */
  over: boolean
}
let last: Tap | null = null,
  first: Tap | null = null, // lần chạm vừa làm đổi màn
  eat = false

const stop = (e: Event) => {
  e.preventDefault()
  e.stopImmediatePropagation()
}
addEventListener(
  'pointerdown',
  (e) => {
    eat = !!first && e.timeStamp - first.at < SOON && Math.hypot(e.clientX - first.x, e.clientY - first.y) < NEAR
    if (!eat) first = null
    last = { x: e.clientX, y: e.clientY, at: e.timeStamp, over: false }
    if (eat) stop(e)
  },
  true,
)
addEventListener('pointercancel', () => last && (last.over = true), true)
addEventListener(
  'click',
  (e) => {
    if (last) last.over = true
    // Click từ bàn phím hay trình đọc màn hình có detail bằng 0, không phải ngón tay
    if (eat && e.detail > 0) stop(e)
    eat = false
  },
  true,
)

/** Gọi ngay lúc màn vừa phủ lên hoặc vừa đóng */
export function screenChanged(): void {
  first = last
  // Ngón tay đã đặt xuống màn cũ mà chưa nhấc: click của nó sẽ rơi vào màn mới
  if (last && !last.over) eat = true
}
