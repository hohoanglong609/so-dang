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
  twice = false, // hai lần chạm một chỗ mà chưa thấy click nào: click tới trước là của lần đầu
  eat = false,
  before = '' // màn đang mở lúc bấm

/** Không tính phần sau dấu hỏi: đổi thẻ, đổi nút lọc thì vẫn là màn đó */
const screen = () => location.hash.split('?')[0]!

const isSecond = (e: PointerEvent, tap: Tap) => e.timeStamp - tap.at < SOON && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < NEAR
const stop = (e: Event) => {
  e.preventDefault()
  e.stopImmediatePropagation()
}
addEventListener(
  'pointerdown',
  (e) => {
    eat = !!first && isSecond(e, first)
    if (!eat) first = null
    // Máy bận thì trình duyệt giao cả hai lần đặt tay rồi mới tới hai click
    twice = !!last && !last.over && isSecond(e, last)
    last = { x: e.clientX, y: e.clientY, at: e.timeStamp, over: false }
    if (eat) stop(e)
  },
  true,
)
addEventListener('pointercancel', () => last && (last.over = true), true)
addEventListener(
  'click',
  (e) => {
    before = screen()
    if (last) last.over = !twice
    twice = false
    // Click từ bàn phím hay trình đọc màn hình có detail bằng 0, không phải ngón tay
    if (eat && e.detail > 0) stop(e)
    eat = false
  },
  true,
)
// Nút vừa đưa sang màn khác. Máy nhanh thì cú sau trúng nút của màn mới, máy chậm thì nút cũ còn đó và chuyển thêm lần nữa
addEventListener('click', () => {
  if (screen() !== before) screenChanged()
})

/** Gọi ngay lúc màn vừa phủ lên hoặc vừa đóng. Nút đưa sang màn khác thì khỏi gọi */
export function screenChanged(): void {
  first = last
  // Ngón tay đã đặt xuống màn cũ mà chưa nhấc: click của nó sẽ rơi vào màn mới
  if (last && !last.over) eat = true
}
