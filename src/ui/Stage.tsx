// Khung hình lớn trên cùng của màn cảnh, và canvas tự theo cỡ khung.
import { useEffect, useLayoutEffect, useRef, type ComponentProps, type ReactNode, type RefObject } from 'react'
import { Icon } from './Icon'
import { onLateFonts } from './late-fonts'

const MAX_WIDTH = 1300 // điểm ảnh. Rộng hơn thì iPhone vẽ chậm mà mắt không thấy khác
export const EDGE = 24 // iPhone coi vuốt từ mép vào chừng này là lùi trang

interface Props {
  onLeave?: () => void
  /** Nút lùi về đâu, đọc cho người dùng VoiceOver */
  leaveName?: string
  /** Nền hồng của hình người mẫu trong lúc chưa vẽ xong, thay cho nền tối của ảnh */
  light?: boolean
  children: ReactNode
}
export function Stage({ onLeave, leaveName = 'Về trang Cảnh', light = false, children }: Props) {
  const box = useRef<HTMLDivElement>(null)
  // Kéo người hay xoay hình từ sát mép màn hình thì đừng để iPhone lùi trang. Chỉ chặn ở mép, chỗ khác vẫn vuốt dọc để cuộn được
  useEffect(() => {
    const el = box.current!,
      guard = (e: TouchEvent) => {
        const x = e.touches[0]?.clientX ?? 99
        if (e.target instanceof HTMLCanvasElement && (x < EDGE || x > innerWidth - EDGE)) e.preventDefault()
      }
    el.addEventListener('touchstart', guard, { passive: false })
    return () => el.removeEventListener('touchstart', guard)
  }, [])
  return (
    <div className={light ? 'stage light' : 'stage'} ref={box}>
      {children}
      {onLeave && (
        <button className="leave" aria-label={leaveName} onClick={onLeave}>
          <Icon name="back" />
        </button>
      )}
    </div>
  )
}

/** Canvas rộng bằng khung nhân độ nét của máy. Đổi cỡ thì gọi paint để vẽ lại ngay */
export function StageCanvas({ canvas, paint, ...rest }: { canvas: RefObject<HTMLCanvasElement | null>; paint: () => void } & ComponentProps<'canvas'>) {
  const latest = useRef(paint)
  latest.current = paint
  useLayoutEffect(() => {
    const c = canvas.current!,
      fit = () => {
        const r = c.getBoundingClientRect()
        if (!r.width || !r.height) return
        const k = Math.min(devicePixelRatio || 1, 3, MAX_WIDTH / r.width),
          w = Math.round(r.width * k),
          h = Math.round(r.height * k)
        if (w === c.width && h === c.height) return
        c.width = w
        c.height = h
        latest.current()
      },
      watch = new ResizeObserver(fit)
    fit()
    watch.observe(c)
    const forget = onLateFonts(() => c.width && latest.current())
    return () => {
      watch.disconnect()
      forget()
    }
  }, [canvas])
  return <canvas ref={canvas} {...rest} />
}
