// Hình "Chọn chỗ": người mẫu đứng trong ảnh. Kéo để đổi chỗ, chụm hai ngón để đổi cỡ,
// chạm người đang chọn để chỉnh dáng, chạm vào khung vàng để chỉnh cách chụp.
import { useCallback, useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { buildFigure, drawSpots, isBuilt, moveSpot, scaleSpot, shootLesson, spotArea, visibleArea, type OverviewPhoto, type Spot } from '../../ve'
import { onLateFonts } from '../late-fonts'
import { hold } from './stage-loop'

const SLOP = 6 // đi quá chừng này điểm ảnh mới tính là kéo
interface Props {
  photo: OverviewPhoto
  /** Các chỗ nằm trên tấm này */
  spots: Spot[]
  selected: number
  firstNumber: number
  onSelect: (index: number) => void
  /** Chạm vào người đang chọn */
  onOpenPose: () => void
  /** Chạm vào khung vàng, chỗ không có người */
  onOpenShot: () => void
  onMove: (spot: Spot) => void
}
export function SpotBoard({ photo, spots, selected, firstNumber, onSelect, onOpenPose, onOpenShot, onMove }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    live = useRef<Spot | null>(null),
    drag = useRef<{ from: Spot; points: Map<number, { x: number; y: number }>; at: { x: number; y: number }; gap: number; far: number } | null>(null),
    tap = useRef<{ x: number; y: number } | null>(null), // vừa chạm vào khung vàng
    frame = useRef(0)
  const paint = useCallback(
    (draft: boolean) => {
      const c = canvas.current,
        x = c?.getContext('2d')
      if (!c || !x || !c.width) return
      // Đi xa thì lời chỉ chỗ cũ bị bỏ và bộ máy dựng lại hình, khựng một nhịp. Để tới lúc nhả tay mới làm
      const now = live.current && (draft ? { ...live.current, stand: spots[selected]!.stand } : live.current),
        all = now ? spots.map((s, i) => (i === selected ? now : s)) : spots,
        ready = all.map((s, i) => ({ s, i })).filter(({ s, i }) => i === selected || isBuilt(s))
      drawSpots(x, c.width, c.height, { photo, spots: ready.map((r) => r.s), selected: ready.findIndex((r) => r.i === selected), firstNumber, draft })
      c.dataset.ready = String(ready.length)
    },
    [photo, spots, selected, firstNumber],
  )
  useEffect(() => {
    live.current = null
    let on = true
    const c = canvas.current!,
      size = () => {
        const r = c.getBoundingClientRect(),
          k = Math.min(devicePixelRatio || 1, 3, 1300 / r.width)
        c.width = Math.round(r.width * k)
        c.height = Math.round(r.height * k)
        paint(false)
      },
      watch = new ResizeObserver(size)
    watch.observe(c)
    const forget = onLateFonts(() => paint(false))
    // Dáng còn thiếu thì dựng dần, giữa hai dáng nhường cho màn hình vẽ
    void (async () => {
      for (const s of [spots[selected]!, ...spots]) {
        if (isBuilt(s)) continue
        await new Promise((r) => setTimeout(r, 20))
        if (!on) return
        buildFigure(s)
        paint(false)
      }
    })()
    return () => {
      on = false
      watch.disconnect()
      forget()
      cancelAnimationFrame(frame.current)
      frame.current = 0
    }
  }, [paint, spots, selected])

  const at = (e: PointerEvent) => {
      const r = canvas.current!.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    },
    hit = (p: { x: number; y: number }) => {
      const r = canvas.current!.getBoundingClientRect(),
        order = [selected, ...spots.map((_, i) => i).filter((i) => i !== selected)]
      return order.find((i) => {
        const a = spotArea(photo, spots[i]!, r.width / r.height),
          pad = 10
        return p.x > a.left * r.width - pad && p.x < (a.left + a.width) * r.width + pad && p.y > a.top * r.height - 34 && p.y < (a.top + a.height) * r.height + pad
      })
    },
    gap = (m: Map<number, { x: number; y: number }>) => {
      const [a, b] = [...m.values()]
      return a && b ? Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) : 0
    }
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    const p = at(e)
    if (drag.current) {
      if (drag.current.points.size > 1) return
      drag.current.points.set(e.pointerId, p)
      drag.current.from = live.current ?? spots[selected]!
      drag.current.gap = gap(drag.current.points)
      drag.current.far = 99
      return
    }
    const i = hit(p)
    if (i === undefined) {
      tap.current = inFrame(p) ? p : null
      return
    }
    hold(e.currentTarget, e.pointerId)
    if (i !== selected) return onSelect(i)
    drag.current = { from: spots[i]!, points: new Map([[e.pointerId, p]]), at: p, gap: 0, far: 0 }
  }
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current
    if (!d?.points.has(e.pointerId)) return
    const p = at(e),
      r = canvas.current!.getBoundingClientRect()
    d.points.set(e.pointerId, p)
    // Chụm xong thì hai ngón không bao giờ rời hình cùng lúc: ngón còn lại không tính nữa, nếu không người co về cỡ nhỏ nhất
    if (d.gap && d.points.size < 2) return
    if (d.gap) live.current = scaleSpot(d.from, gap(d.points) / d.gap)
    else {
      d.far = Math.max(d.far, Math.hypot(p.x - d.at.x, p.y - d.at.y))
      if (d.far < SLOP) return
      const [x0, y0, x1, y1] = visibleArea(photo, r.width / r.height)
      live.current = moveSpot(photo, d.from, ((p.x - d.at.x) / r.width) * ((x1 - x0) / photo.width), ((p.y - d.at.y) / r.height) * ((y1 - y0) / photo.height))
    }
    frame.current ||= requestAnimationFrame(() => {
      frame.current = 0
      paint(true)
    })
  }
  const inFrame = (p: { x: number; y: number }) => {
    const r = canvas.current!.getBoundingClientRect(),
      [x0, y0, x1, y1] = visibleArea(photo, r.width / r.height),
      f = shootLesson(photo, spots[selected]!).facts.frame,
      x = x0 + (p.x / r.width) * (x1 - x0),
      y = y0 + (p.y / r.height) * (y1 - y0),
      pad = (16 / r.width) * (x1 - x0)
    return x > f.x - pad && x < f.x + f.width + pad && y > f.y - pad && y < f.y + f.height + pad
  }
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    const t = tap.current,
      d = drag.current
    tap.current = null
    if (t && !d && e.type === 'pointerup') {
      const p = at(e)
      if (Math.hypot(p.x - t.x, p.y - t.y) < SLOP * 1.5) onOpenShot()
      return
    }
    if (!d?.points.delete(e.pointerId)) return
    if (d.points.size) return
    drag.current = null
    cancelAnimationFrame(frame.current)
    frame.current = 0
    if (live.current) onMove(live.current)
    else if (e.type === 'pointerup' && d.far < SLOP) onOpenPose()
  }
  const key = (e: KeyboardEvent) => {
    const d = ({ ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.012], ArrowDown: [0, 0.012] } as Record<string, [number, number]>)[e.key]
    if (e.key === 'Enter') return onOpenPose()
    if (!d) return
    e.preventDefault()
    onMove(moveSpot(photo, spots[selected]!, d[0], d[1]))
  }
  return (
    <canvas
      ref={canvas}
      tabIndex={0}
      role="img"
      aria-label={`Chỗ ${firstNumber + selected}. Kéo để đổi chỗ, chạm người để chỉnh dáng, chạm khung vàng để chỉnh cách chụp`}
      style={{ touchAction: 'none' }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    />
  )
}
