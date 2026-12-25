// Dải thẻ: mỗi thẻ là tấm ảnh sẽ ra nếu chụp đúng ở chỗ đó.
import { useEffect, useRef, useState } from 'react'
import { drawResult, poseById, shootLesson, type Framing, type OverviewPhoto } from '../ve'
import type { SceneShot } from '../data/types'
import { spotInUse } from '../core/depth-off'
import { FRAMING_TEXT, isLandscape } from '../core/scene-text'
import { quiet } from './quiet'

const HEIGHT = 128, // theo .results canvas trong app.css
  SHARP = 3

interface Props {
  shots: readonly SceneShot[]
  selected: number
  /** Cảnh có nhiều tấm thì ghi thẻ thuộc tấm nào */
  photoCount: number
  /** Mở một tấm ảnh tổng quát */
  load: (photo: number) => Promise<OverviewPhoto>
  onSelect: (index: number) => void
}
export function ResultStrip({ shots, selected, photoCount, load, onSelect }: Props) {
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
        const spot = spotInUse(s)
        drawResult(x, c.width, c.height, photo, spot)
        c.dataset.ready = '1'
        drawn.current.set(s.id, s)
        const { framing } = shootLesson(photo, spot).facts
        setFramings((all) => (all[s.id] === framing ? all : { ...all, [s.id]: framing }))
      }
    })()
    return () => {
      on = false
    }
  }, [shots, load])
  // Thẻ đang chọn luôn nằm trong tầm mắt. Chỉ cuộn dải này, không cuộn cả trang
  useEffect(() => {
    const el = box.current,
      card = el?.children[selected] as HTMLElement | undefined
    if (el && card) el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: 'smooth' })
  }, [selected])
  return (
    <div className="results" role="group" aria-label="Các chỗ chụp" ref={box}>
      {shots.map((s, i) => {
        const wide = isLandscape(s),
          width = Math.round(wide ? (HEIGHT * 4) / 3 : (HEIGHT * 3) / 4),
          framing = FRAMING_TEXT[framings[s.id] ?? s.shot?.framing ?? poseById(s.poseId)!.photo.framing]
        return (
          <button key={s.id} className={s.doneAt ? 'shot' : undefined} aria-pressed={i === selected} aria-label={`Chỗ ${i + 1}, ${framing}${photoCount > 1 ? `, tấm ${s.photo + 1}` : ''}${s.doneAt ? ', đã chụp' : ''}`} onClick={() => onSelect(i)}>
            <canvas key={wide ? 'ngang' : 'doc'} data-shot={s.id} width={width * SHARP} height={HEIGHT * SHARP} style={{ width }} />
            <i className="num" style={{ fontStyle: 'normal' }}>
              {i + 1}
            </i>
            <b>{framing}</b>
            {photoCount > 1 && <span>Tấm {s.photo + 1}</span>}
          </button>
        )
      })}
    </div>
  )
}
