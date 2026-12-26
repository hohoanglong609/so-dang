// Dải thẻ: mỗi thẻ là tấm ảnh sẽ ra nếu chụp đúng ở chỗ đó. Cuối dải là những tấm chưa có ai, chạm thì thêm một chỗ.
import { useEffect, useRef, useState } from 'react'
import { drawResult, poseById, shootLesson, type Framing, type OverviewPhoto } from '../ve'
import type { SceneShot } from '../data/types'
import { FRAMING_TEXT, isLandscape } from '../core/scene-text'
import { Icon } from './Icon'
import { quiet } from './quiet'

const HEIGHT = 128, // theo .results canvas trong app.css
  SHARP = 3,
  widthOf = (wide: boolean) => Math.round(wide ? (HEIGHT * 4) / 3 : (HEIGHT * 3) / 4)

interface Props {
  shots: readonly SceneShot[]
  selected: number
  /** Các tấm của cảnh. Nhiều hơn một thì ghi thẻ thuộc tấm nào */
  photos: readonly { width: number; height: number }[]
  /** Mở một tấm ảnh tổng quát */
  load: (photo: number) => Promise<OverviewPhoto>
  /** Chỗ đứng đúng như đang chụp */
  inUse: (shot: SceneShot) => SceneShot
  onSelect: (index: number) => void
  /** Đặt người vào tấm chưa có ai */
  onAdd: (photo: number) => void
}
export function ResultStrip({ shots, selected, photos, load, inUse, onSelect, onAdd }: Props) {
  const box = useRef<HTMLDivElement>(null),
    drawn = useRef(new Map<string, SceneShot>()),
    chosen = useRef(selected),
    [framings, setFramings] = useState<Record<string, Framing>>({})
  chosen.current = selected
  useEffect(() => {
    let on = true
    void (async () => {
      const now = shots[chosen.current],
        rank = (s: SceneShot) => (s === now ? 0 : s.photo === now?.photo ? 1 : 2)
      for (const s of [...shots].sort((a, b) => rank(a) - rank(b))) {
        if (drawn.current.get(s.id) === s) continue
        await quiet()
        if (!on) return
        const photo = await load(s.photo).catch(() => null)
        if (!on) return
        const c = box.current?.querySelector<HTMLCanvasElement>(`canvas[data-shot="${CSS.escape(s.id)}"]`),
          x = c?.getContext('2d')
        if (!photo || !c || !x) continue
        const spot = inUse(s)
        drawResult(x, c.width, c.height, photo, spot)
        c.dataset.ready = '1'
        drawn.current.set(s.id, s)
        const { framing } = shootLesson(photo, spot).facts
        setFramings((all) => (all[s.id] === framing ? all : { ...all, [s.id]: framing }))
      }
      for (const c of box.current?.querySelectorAll<HTMLCanvasElement>('.add canvas:not([data-ready])') ?? []) {
        await quiet()
        if (!on) return
        const photo = await load(Number(c.dataset.photo)).catch(() => null),
          x = c.getContext('2d')
        if (!on) return
        if (!photo || !x) continue
        const k = Math.max(c.width / photo.width, c.height / photo.height),
          [w, h] = [photo.width * k, photo.height * k]
        x.imageSmoothingQuality = 'high'
        x.drawImage(photo.image, (c.width - w) / 2, (c.height - h) / 2, w, h)
        c.dataset.ready = '1'
      }
    })()
    return () => {
      on = false
    }
  }, [shots, load, inUse])
  // Thẻ đang chọn luôn nằm trong tầm mắt. Chỉ cuộn dải này, không cuộn cả trang.
  // Thêm một chỗ ở tấm đứng trước thì số thứ tự có khi vẫn vậy mà đã là thẻ khác
  useEffect(() => {
    const el = box.current,
      card = el?.children[selected] as HTMLElement | undefined
    if (el && card) el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: 'smooth' })
  }, [selected, shots[selected]?.id])
  return (
    <div className="results" role="group" aria-label="Các chỗ chụp" ref={box}>
      {shots.map((s, i) => {
        const wide = isLandscape(s),
          width = widthOf(wide),
          // Cách tạo chiều sâu có thể đổi cỡ hình của dáng, vẽ xong mới biết: để trống tới lúc đó, đừng ghi chữ rồi sửa lại
          known = framings[s.id] ?? (inUse(s).depth ? null : (s.shot?.framing ?? poseById(s.poseId)!.photo.framing)),
          framing = known && FRAMING_TEXT[known]
        return (
          <button key={s.id} className={s.doneAt ? 'shot' : undefined} aria-pressed={i === selected} aria-label={`Chỗ ${i + 1}${framing ? `, ${framing}` : ''}${photos.length > 1 ? `, tấm ${s.photo + 1}` : ''}${s.doneAt ? ', đã chụp' : ''}`} onClick={() => onSelect(i)}>
            <canvas key={wide ? 'ngang' : 'doc'} data-shot={s.id} width={width * SHARP} height={HEIGHT * SHARP} style={{ width }} />
            <i className="num" style={{ fontStyle: 'normal' }}>
              {i + 1}
            </i>
            <b>{framing ?? '\u00a0'}</b>
            {photos.length > 1 && <span>Tấm {s.photo + 1}</span>}
          </button>
        )
      })}
      {photos.map((p, i) => {
        if (shots.some((s) => s.photo === i)) return null
        const width = widthOf(p.width > p.height)
        return (
          <button key={i} className="add" aria-label={`Thêm chỗ, tấm ${i + 1}`} onClick={() => onAdd(i)}>
            <canvas data-photo={i} width={width * SHARP} height={HEIGHT * SHARP} style={{ width }} />
            <Icon name="add" />
            <b>Thêm chỗ</b>
            <span>Tấm {i + 1}</span>
          </button>
        )
      })}
    </div>
  )
}
