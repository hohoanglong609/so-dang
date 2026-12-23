// Nối ngón tay và nhịp vẽ của trình duyệt với một sân chỉnh. Không dính tới React.
// Đang kéo thì mỗi khung hình vẽ nháp một lần, tay dừng một chút thì vẽ kỹ.
import type { EditStage } from '../../ve'
import { onLateFonts } from '../late-fonts'

const FINE_AFTER = 90 // mili giây
const TELL_EVERY = 90 // chữ và nút trên màn viết lại nhiều nhất chừng này một lần
const MAX_WIDTH = 1300 // điểm ảnh, canvas rộng hơn nữa thì iPhone vẽ chậm mà mắt không thấy khác

/** Giữ ngón tay cho canvas dù nó trượt ra ngoài. Ngón vừa nhấc mất thì trình duyệt báo lỗi, bỏ qua được */
export function hold(el: Element, pointerId: number): void {
  try {
    el.setPointerCapture(pointerId)
  } catch {
    // không còn ngón đó nữa
  }
}

export function runStage(canvas: HTMLCanvasElement, stage: EditStage, onChange: () => void): { redraw(): void; stop(): void } {
  const ctx = canvas.getContext('2d')!,
    fingers = new Map<number, { x: number; y: number }>()
  let frame = 0,
    last = 0,
    dirty = true,
    moved = false,
    fineAt = 0,
    lastTold = 0,
    untold = false, // ngón tay vừa làm hình đổi mà chữ chưa theo kịp
    pinch: { x: number; y: number; d: number } | null = null,
    locked = false // vừa nhả một trong hai ngón, ngón còn lại không tính cho tới khi nhấc hết

  const ask = () => {
    if (!frame) frame = requestAnimationFrame(step)
  }
  const middle = () => {
    const [a, b] = [...fingers.values()] as [{ x: number; y: number }, { x: number; y: number }]
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }
  }
  function step(now: number) {
    frame = 0
    const ms = last ? Math.min(60, now - last) : 16
    last = now
    if (moved) {
      moved = false
      if (pinch && fingers.size > 1) {
        const m = middle()
        stage.pinch(m.d / pinch.d, m.x - pinch.x, m.y - pinch.y)
        dirty = untold = true
      } else if (!locked && fingers.size === 1) {
        const [p] = fingers.values()
        if (p && stage.drag(p.x, p.y)) dirty = untold = true
      }
    }
    if (stage.tick(ms)) dirty = untold = true
    const drew = dirty
    if (dirty) {
      dirty = false
      stage.draw(ctx, canvas.width, canvas.height, { draft: true })
      canvas.dataset.state = 'draft'
      fineAt = now + FINE_AFTER
      ask()
    } else if (fineAt && now >= fineAt && !fingers.size) {
      fineAt = 0
      last = 0
      stage.draw(ctx, canvas.width, canvas.height, { draft: false })
      canvas.dataset.state = 'fine'
      untold = false
      onChange()
    } else if (fineAt || fingers.size) ask()
    else last = 0
    // Nút bấm xong cũng gọi vẽ lại, nên vẽ lại không được tính là "chữ chưa theo kịp", nếu không thành vòng lặp
    if ((drew || untold) && now - lastTold > TELL_EVERY) {
      lastTold = now
      untold = false
      onChange()
    }
  }
  const at = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const down = (e: PointerEvent) => {
    if (e.button > 0 || fingers.size > 1) return
    e.preventDefault()
    hold(canvas, e.pointerId)
    const p = at(e)
    fingers.set(e.pointerId, p)
    if (fingers.size === 1) {
      locked = false
      stage.grab(p.x, p.y)
    } else {
      stage.cancel()
      pinch = middle()
      stage.pinchStart(pinch.x, pinch.y)
    }
    dirty = true
    lastTold = 0
    ask()
  }
  const move = (e: PointerEvent) => {
    if (!fingers.has(e.pointerId)) return
    fingers.set(e.pointerId, at(e))
    moved = true
    ask()
  }
  const lift = (e: PointerEvent) => {
    if (!fingers.has(e.pointerId)) return
    if (e.type === 'pointerup' && moved && !pinch && !locked) {
      // nhả tay giữa hai khung hình: đi nốt tới chỗ cuối
      const p = at(e)
      stage.drag(p.x, p.y)
    }
    moved = false
    fingers.delete(e.pointerId)
    if (pinch) {
      pinch = null
      stage.pinchEnd()
      stage.release()
      locked = fingers.size > 0
    } else if (!locked) {
      if (e.type === 'pointerup') stage.release()
      else stage.cancel()
    }
    dirty = true
    lastTold = 0
    ask()
  }
  const size = () => {
    const r = canvas.getBoundingClientRect()
    if (!r.width || !r.height) return
    const k = Math.min(devicePixelRatio || 1, 3, MAX_WIDTH / r.width)
    canvas.width = Math.round(r.width * k)
    canvas.height = Math.round(r.height * k)
    stage.resize(r.width, r.height)
    dirty = true
    ask()
  }
  // iPhone: kéo từ mép màn hình là cử chỉ lùi trang, chạm giữ là hiện kính lúp. Đang chỉnh thì chặn cả hai
  const own = (e: TouchEvent) => e.preventDefault()
  const watch = new ResizeObserver(size)
  watch.observe(canvas)
  canvas.addEventListener('touchstart', own, { passive: false })
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', lift)
  canvas.addEventListener('pointercancel', lift)
  size()
  const redraw = () => {
      dirty = true
      ask()
    },
    forget = onLateFonts(redraw)
  return {
    redraw,
    stop() {
      cancelAnimationFrame(frame)
      watch.disconnect()
      forget()
      canvas.removeEventListener('touchstart', own)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', lift)
      canvas.removeEventListener('pointercancel', lift)
    },
  }
}
