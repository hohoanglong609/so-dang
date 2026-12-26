// Hình "Chọn chỗ": người mẫu đứng trong ảnh. Kéo để đổi chỗ, chụm hai ngón để đổi cỡ,
// chạm người đang chọn để chỉnh dáng, chạm vào khung vàng để chỉnh cách chụp.
// Cảnh chưa có AI đặt người thì chạm vào sàn là người đang chọn tới đứng ở đó.
import { useCallback, useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { buildFigure, drawSpots, isBuilt, moveSpot, pinchSpot, poseById, shootLesson, spotArea, touchesFigure, touchesRing, visibleArea, type OverviewPhoto, type Spot } from '../../ve'
import { onLateFonts } from '../late-fonts'
import { letStore } from '../quiet'
import { hold } from './stage-loop'

const SLOP = 6, // đi quá chừng này điểm ảnh mới tính là kéo
  FINGER = 12, // chạm cách thân người chừng này vẫn là chạm người
  FAR_FLOOR = 0.12, // sàn tính từ chừng này dưới đường chân trời, tức cách máy khoảng 9 mét trở vào
  NO_CLICK = 300 // mili giây kể từ lúc nhấc tay mà chưa có click thì coi như sẽ không có
/** Các ngón đang đặt trên hình. on: ngón đầu đặt vào người đang chọn, vào khung vàng, vào sàn, hay chỗ khác */
interface Touch {
  on: 'person' | 'frame' | 'floor' | 'none'
  from: Spot
  /** Kéo, chụm tới giờ thì người thành ra sao. Chưa nhúc nhích thì chưa có */
  turn?: (s: Spot) => Spot
  points: Map<number, { x: number; y: number }>
  at: { x: number; y: number }
  gap: number
  far: number
}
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
  /** Chạm vào sàn thì người đang chọn tới đứng ở đó. Chỉ bật khi chỗ đứng do app đoán: cảnh có AI mà lỡ tay chạm thì mất chỗ AI đã chọn */
  tapFloor?: boolean
}
export function SpotBoard({ photo, spots, selected, firstNumber, onSelect, onOpenPose, onOpenShot, onMove, tapFloor = false }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    live = useRef<Spot | null>(null),
    drag = useRef<Touch | null>(null),
    floor = useRef<{ x: number; y: number } | null>(null), // vừa chạm sàn ở đây, đang đợi click
    frame = useRef(0)
  const paint = useCallback(
    (draft: boolean) => {
      const c = canvas.current,
        x = c?.getContext('2d')
      if (!c || !x || !c.width) return
      // Đi xa thì lời chỉ chỗ cũ bị bỏ và bộ máy dựng lại hình, khựng một nhịp. Để tới lúc nhả tay mới làm
      const now = live.current && (draft ? { ...live.current, stand: spots[selected]!.stand } : live.current),
        all = now ? spots.map((s, i) => (i === selected ? now : s)) : spots
      // Người chưa dựng xong thì chưa vẽ. Bộ máy đánh số liền nhau, nên chỉ lấy một dải liền quanh người đang chọn
      let start = selected,
        end = selected + 1
      while (start > 0 && isBuilt(all[start - 1]!)) start--
      while (end < all.length && isBuilt(all[end]!)) end++
      drawSpots(x, c.width, c.height, { photo, spots: all.slice(start, end), selected: selected - start, firstNumber: firstNumber + start, draft })
      c.dataset.ready = String(end - start)
    },
    [photo, spots, selected, firstNumber],
  )
  useEffect(() => {
    const d = drag.current
    // Đang kéo mà người bị thay, vì click của món đồ bấm ngay trước đó giờ mới tới: người mới đi tiếp theo tay
    if (d) d.from = spots[selected]!
    live.current = d?.turn?.(d.from) ?? null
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
        await letStore()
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
        others = spots.map((_, i) => i).filter((i) => i !== selected),
        order = [selected, ...others],
        inBox = (i: number) => {
          const a = spotArea(photo, spots[i]!, r.width / r.height),
            pad = 10
          return p.x > a.left * r.width - pad && p.x < (a.left + a.width) * r.width + pad && p.y > a.top * r.height - 34 && p.y < (a.top + a.height) * r.height + pad
        }
      // Đang chọn dáng nhóm thì các chỗ khác chỉ hiện vòng tròn có số trên sàn, vòng sau đè vòng trước.
      // Thân nhóm che lên vòng nên chạm sát thân là nhóm, ngoài ra trúng vòng nào thì là chỗ đó
      if (poseById(spots[selected]!.poseId)!.people > 1) {
        const ring = (reach: number) => [...others].reverse().find((i) => touchesRing(photo, spots[i]!, r.width / r.height, p.x / r.width, p.y / r.height, reach / r.width))
        if (onBody(selected, p, 4)) return selected
        return ring(0) ?? (onBody(selected, p) ? selected : (ring(FINGER) ?? (inBox(selected) ? selected : undefined)))
      }
      // Hộp của hai người đứng sát nhau chồng lên nhau: chạm trúng thân ai thì là người đó, không trúng ai mới xét hộp
      return order.find((i) => (i === selected || isBuilt(spots[i]!)) && onBody(i, p)) ?? order.find(inBox)
    },
    onBody = (i: number, p: { x: number; y: number }, reach = FINGER) => {
      const r = canvas.current!.getBoundingClientRect()
      return touchesFigure(photo, spots[i]!, r.width / r.height, p.x / r.width, p.y / r.height, reach / r.width)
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
      drag.current.turn = undefined
      drag.current.gap = gap(drag.current.points)
      drag.current.far = 99
      return
    }
    hold(e.currentTarget, e.pointerId)
    const i = hit(p)
    // Ghi cả ngón đặt ngoài người: người nhỏ hơn hai đầu ngón tay nên lúc chụm thường có một ngón ở ngoài
    const on = i === selected ? 'person' : i !== undefined ? 'none' : tapFloor && onFloor(p) ? 'floor' : inFrame(p) ? 'frame' : 'none'
    drag.current = { on, from: spots[selected]!, points: new Map([[e.pointerId, p]]), at: p, gap: 0, far: 0 }
    if (i !== undefined && i !== selected) onSelect(i)
  }
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current
    if (!d?.points.has(e.pointerId)) return
    const p = at(e),
      r = canvas.current!.getBoundingClientRect()
    d.points.set(e.pointerId, p)
    // Chụm xong thì hai ngón không bao giờ rời hình cùng lúc: ngón còn lại không tính nữa, nếu không người co về cỡ nhỏ nhất
    if (d.gap && d.points.size < 2) return
    if (d.gap) {
      const k = gap(d.points) / d.gap
      d.turn = (s) => pinchSpot(photo, s, k, r.width / r.height)
    } else {
      d.far = Math.max(d.far, Math.hypot(p.x - d.at.x, p.y - d.at.y))
      if (d.on !== 'person' || d.far < SLOP) return
      const [x0, y0, x1, y1] = visibleArea(photo, r.width / r.height),
        dx = ((p.x - d.at.x) / r.width) * ((x1 - x0) / photo.width),
        dy = ((p.y - d.at.y) / r.height) * ((y1 - y0) / photo.height)
      d.turn = (s) => moveSpot(photo, s, dx, dy, r.width / r.height)
    }
    live.current = d.turn(d.from)
    frame.current ||= requestAnimationFrame(() => {
      frame.current = 0
      paint(true)
    })
  }
  const ratio = () => {
    const r = canvas.current!.getBoundingClientRect()
    return r.width / r.height
  }
  /** Điểm chạm tính theo điểm ảnh của tấm ảnh. px: một điểm màn hình bằng mấy điểm ảnh */
  const inPhoto = (p: { x: number; y: number }) => {
    const r = canvas.current!.getBoundingClientRect(),
      [x0, y0, x1, y1] = visibleArea(photo, r.width / r.height)
    return { x: x0 + (p.x / r.width) * (x1 - x0), y: y0 + (p.y / r.height) * (y1 - y0), px: (x1 - x0) / r.width }
  }
  /** Từ chân người đứng xa nhất trở xuống: cao hơn nữa thì là tường, là trời, chạm vào không có nghĩa là muốn đứng ở đó */
  const onFloor = (p: { x: number; y: number }) => {
    const { x, y } = inPhoto(p)
    return x >= 0 && x <= photo.width && y <= photo.height && y / photo.height > photo.horizon + FAR_FLOOR
  }
  const inFrame = (p: { x: number; y: number }) => {
    const f = shootLesson(photo, spots[selected]!).facts.frame,
      { x, y, px } = inPhoto(p),
      pad = 16 * px
    return x > f.x - pad && x < f.x + f.width + pad && y > f.y - pad && y < f.y + f.height + pad
  }
  /** Người đang chọn tới đứng ở chỗ vừa chạm */
  const toFloor = () => {
      const p = floor.current
      floor.current = null
      if (!p) return
      const { x, y } = inPhoto(p),
        s = spots[selected]!
      onMove(moveSpot(photo, s, x / photo.width - s.x, y / photo.height - s.y, ratio()))
    },
    latest = useRef(toFloor)
  latest.current = toFloor
  useEffect(() => () => void (floor.current = null), [])
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current
    if (!d?.points.delete(e.pointerId)) return
    if (d.points.size) return
    drag.current = null
    cancelAnimationFrame(frame.current)
    frame.current = 0
    if (live.current) return onMove(live.current)
    if (e.type !== 'pointerup' || d.on === 'none' || d.far >= (d.on === 'frame' ? SLOP * 1.5 : SLOP)) return
    if (d.on === 'floor') {
      // Đợi click rồi mới dời. Máy đang bận dựng người thì các cú chạm dồn lại, và click của món đồ bấm trước đó tới sau cả lúc nhấc tay này:
      // dời ngay là dời người sắp bị thay. Chạm giữ lâu, chạm sát mép màn hình thì không có click
      floor.current = d.at
      return void setTimeout(() => latest.current(), NO_CLICK)
    }
    // Khung cận mặt nằm lọt trong vùng kéo của người: chạm trúng thân người mới là chỉnh dáng
    if (d.on === 'frame' || (inFrame(d.at) && !onBody(selected, d.at))) onOpenShot()
    else onOpenPose()
  }
  const key = (e: KeyboardEvent) => {
    const d = ({ ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.012], ArrowDown: [0, 0.012] } as Record<string, [number, number]>)[e.key]
    if (e.key === 'Enter') return onOpenPose()
    if (!d) return
    e.preventDefault()
    onMove(moveSpot(photo, spots[selected]!, d[0], d[1], ratio()))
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
      onClick={toFloor}
      onKeyDown={key}
    />
  )
}
