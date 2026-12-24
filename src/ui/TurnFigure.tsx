// Người mẫu đã vào dáng, kéo ngang để xoay quanh. Là hình cuối của bài Tạo dáng, xoay nhanh chậm y như trong bài.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { poseLesson, type Spot } from '../ve'
import { hold } from './edit/stage-loop'
import { KEY_TURN, RATE, SLOP } from './LessonPlayer'
import { Stage, StageCanvas } from './Stage'
import { useBuilt } from './use-built'

const POSED = 1.5 // giây ở bước cuối: người đã lên đủ màu, dấu tích chưa hiện

interface Props {
  spot: Spot
  title: string
  onLeave: () => void
  leaveName: string
}
export function TurnFigure({ spot, title, onLeave, leaveName }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    angle = useRef(0),
    frame = useRef(0),
    touch = useRef<{ id: number; x: number; angle: number; far: number } | null>(null),
    built = useBuilt(spot),
    lesson = useMemo(() => (built ? poseLesson(spot) : null), [built, spot]),
    [turned, setTurned] = useState(false)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const draw = (draft = false) => {
    const c = canvas.current
    if (!lesson || !c?.width) return
    lesson.draw(c.getContext('2d')!, c.width, c.height, { step: lesson.steps.length - 1, time: POSED, angle: angle.current, draft })
    c.dataset.angle = angle.current.toFixed(1)
  }
  const turnTo = (to: number) => {
    angle.current = to
    setTurned(true)
    frame.current ||= requestAnimationFrame(() => {
      frame.current = 0
      draw(true)
    })
  }
  const settle = () => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
    draw()
  }
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (touch.current || e.button > 0) return
    hold(e.currentTarget, e.pointerId)
    touch.current = { id: e.pointerId, x: e.clientX, angle: angle.current, far: 0 }
  }
  const move = (e: PointerEvent) => {
    const t = touch.current
    if (t?.id !== e.pointerId) return
    const dx = e.clientX - t.x
    t.far = Math.max(t.far, Math.abs(dx))
    if (t.far >= SLOP) turnTo(t.angle + RATE.pose * dx)
  }
  const up = (e: PointerEvent) => {
    const t = touch.current
    if (t?.id !== e.pointerId) return
    touch.current = null
    if (t.far >= SLOP) settle()
  }
  const key = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (!d) return
    e.preventDefault()
    turnTo(angle.current + d * KEY_TURN)
    settle()
  }
  return (
    <Stage onLeave={onLeave} leaveName={leaveName} light>
      {lesson && (
        <>
          <StageCanvas
            canvas={canvas}
            paint={draw}
            tabIndex={0}
            role="img"
            aria-label={`${title}. Phím mũi tên để xoay`}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onKeyDown={key}
          />
          {!turned && <div className="hint">Kéo ngang để xoay hình</div>}
        </>
      )}
    </Stage>
  )
}
