// Trình chạy từng bước, dùng chung cho Tạo dáng và Cách chụp. Nhịp và thao tác tay y như mau/trang-mau/app.js.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import type { Lesson, LessonStep } from '../ve'
import type { LessonPlayer as Player } from '../core/lesson-player'
import { loadSettings } from '../data/settings'
import { hold } from './edit/stage-loop'
import { Stage, StageCanvas } from './Stage'
import { useLesson, type LessonStart } from './use-lesson'

export const SLOP = 6, // đi quá chừng này điểm ảnh mới tính là kéo
  KEY_TURN = 15, // độ
  RATE = { pose: -0.6, shoot: -0.35 } // độ mỗi điểm ảnh
const SWIPE = 40,
  TAP_MS = 350,
  SHIRTS = ['#E27A9C', '#4FA3B8', '#F0B740']
const BUTTON = {
  pause: { name: 'Tạm dừng', path: 'M6 4h4v16H6zM14 4h4v16h-4z' },
  play: { name: 'Chạy tiếp', path: 'M7 3.5v17l14-8.5z' },
  replay: { name: 'Xem lại từ đầu', path: 'M12 5V1L6 6l6 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z' },
}
const text = (s: LessonStep) => s.lines.join('. ')

interface Props {
  lesson: Lesson
  /** Bài soạn lại vì đổi một chi tiết: vào thẳng bước này, giữ nguyên góc đang nhìn */
  start?: LessonStart | null
  /** Đang ở bước mấy. Gọi lúc mở bài và mỗi lần qua bước */
  onStep?: (step: number) => void
  /** Màn khác đang phủ lên: đồng hồ đứng lại */
  covered?: boolean
  heading: string
  /** Câu nhỏ dưới tên bài */
  about?: string
  /** Liên kết cạnh tên bài */
  link?: ReactNode
  /** Nằm ngay dưới tên bài: hai cách chụp */
  choice?: ReactNode
  /** Câu đỏ */
  warnings?: readonly string[]
  /** Nằm giữa hình và vạch tiến độ: nút chuyển ba hình */
  between?: ReactNode
  /** Nằm dưới danh sách bước */
  children?: ReactNode
  onLeave?: () => void
  leaveName?: string
  /** Chữ nhỏ ở góc dưới hình */
  hint?: string
}
export function LessonPlayer({ lesson, start = null, onStep, covered = false, heading, about, link, choice, warnings = [], between, children, onLeave, leaveName, hint }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    bars = useRef<HTMLDivElement>(null),
    view = useRef({ lesson, angle: lesson.angle }),
    turnFrame = useRef(0),
    // Bài nào cũng theo mục "Tự chạy bài" trong Cài đặt. Chọn Không thì đứng yên ở bước đầu, bấm nút tròn mới chạy
    [autoPlay] = useState(() => loadSettings().autoPlay),
    touch = useRef<{ id: number; x: number; angle: number; far: number; at: number } | null>(null)
  if (view.current.lesson !== lesson) view.current = { lesson, angle: start ? view.current.angle : lesson.angle }

  const draw = (p: Player, draft = false) => {
      const c = canvas.current,
        x = c?.getContext('2d')
      if (!c || !x || !c.width) return
      lesson.draw(x, c.width, c.height, { step: p.step, time: p.time, angle: view.current.angle, draft })
      c.dataset.step = `${lesson.kind}-${p.step}`
      c.dataset.angle = view.current.angle.toFixed(1)
    },
    { player, freeze, go, toggle, settle } = useLesson(lesson, start ?? { step: 0, autoPlay }, {
      draw,
      idle: (p) => !!canvas.current?.width && lesson.prepare(p.step, canvas.current.width, canvas.current.height, { angle: view.current.angle }),
      progress: (p) => bars.current?.querySelectorAll('i').forEach((bar, i) => (bar.style.transform = `scaleX(${p.progress(i)})`)),
    }),
    now = lesson.steps[player.step]!,
    button = BUTTON[player.button]

  useEffect(() => onStep?.(player.step), [player.step, onStep])
  useEffect(() => freeze('che', covered), [covered, freeze])
  useEffect(() => {
    // Máy bận thì hai tin "đã khuất", "đã hiện lại" tới chung một lượt: tin cuối mới đúng với lúc này
    const watch = new IntersectionObserver((told) => freeze('khuat', !told.at(-1)!.isIntersecting), { threshold: 0.15 })
    watch.observe(canvas.current!)
    return () => watch.disconnect()
  }, [freeze])
  useEffect(() => () => cancelAnimationFrame(turnFrame.current), [])

  const turnTo = (angle: number) => {
    // Vừa bắt đầu xoay thì bài dừng, hình về lúc đã xong bước
    if (player.playing || !player.settled) settle()
    view.current.angle = lesson.clampAngle(angle)
    turnFrame.current ||= requestAnimationFrame(() => {
      turnFrame.current = 0
      draw(player, true)
    })
  }
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (touch.current || e.button > 0) return
    hold(e.currentTarget, e.pointerId)
    touch.current = { id: e.pointerId, x: e.clientX, angle: view.current.angle, far: 0, at: performance.now() }
    freeze('tay', true)
  }
  const move = (e: PointerEvent) => {
    const t = touch.current
    if (t?.id !== e.pointerId) return
    const dx = e.clientX - t.x
    t.far = Math.max(t.far, Math.abs(dx))
    if (t.far >= SLOP && lesson.canRotate(player.step)) turnTo(t.angle + RATE[lesson.kind] * dx)
  }
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    const t = touch.current
    if (t?.id !== e.pointerId) return
    touch.current = null
    freeze('tay', false)
    if (t.far >= SLOP && lesson.canRotate(player.step)) {
      cancelAnimationFrame(turnFrame.current)
      turnFrame.current = 0
      return draw(player)
    }
    if (e.type !== 'pointerup') return
    if (t.far >= SWIPE) return go(player.step - Math.sign(e.clientX - t.x))
    if (t.far < 10 && performance.now() - t.at < TAP_MS) {
      const r = e.currentTarget.getBoundingClientRect()
      go(player.step + (e.clientX - r.left < r.width / 3 ? -1 : 1))
    }
  }
  const key = (e: KeyboardEvent) => {
    if (e.key === ' ') {
      e.preventDefault()
      return toggle()
    }
    const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (!d) return
    e.preventDefault()
    if (e.shiftKey && lesson.canRotate(player.step)) turnTo(view.current.angle + d * KEY_TURN)
    else go(player.step + d)
  }
  return (
    <>
      <Stage onLeave={onLeave} leaveName={leaveName} light={lesson.kind === 'pose'}>
        <StageCanvas
          canvas={canvas}
          paint={() => draw(player)}
          tabIndex={0}
          role="img"
          aria-label={`${lesson.kind === 'pose' ? 'Tạo dáng' : 'Cách chụp'}: ${lesson.title}`}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onKeyDown={key}
        />
        <button className="play" aria-label={button.name} onClick={toggle}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={button.path} />
          </svg>
        </button>
        {hint && <div className="hint">{hint}</div>}
      </Stage>
      {between}
      <div className="bars" role="group" aria-label="Các bước" ref={bars}>
        {lesson.steps.map((s, i) => (
          <button key={i} aria-label={`Bước ${i + 1}: ${text(s)}`} aria-current={i === player.step ? 'step' : undefined} onClick={() => go(i)}>
            <i />
          </button>
        ))}
      </div>
      <div className="say" style={{ marginTop: 6 }} aria-live="polite">
        {now.lines.length > 1
          ? now.lines.map((line, i) => (
              <div key={i} className="each" style={{ '--who': SHIRTS[i] } as object}>
                <p>{line}</p>
              </div>
            ))
          : now.lines.map((line) => <p key={line}>{line}</p>)}
        {(now.note ?? now.part) && <p className="note">{now.note ?? now.part}</p>}
      </div>
      {warnings.map((w) => (
        <p key={w} className="warn" style={{ marginTop: 8 }}>
          {w}
        </p>
      ))}
      {/* Bài không có liên kết bên phải thì tên bài vẫn cách câu trên một khoảng như mẫu */}
      <div className="head" style={{ marginTop: 2, minHeight: 44 }}>
        <h3>{heading}</h3>
        {link}
      </div>
      {about && <p className="small">{about}</p>}
      {choice}
      <ol className="steps">
        {lesson.steps.map((s, i) => (
          <li key={i}>
            <button
              className={i === 0 ? 'dont' : undefined}
              aria-current={i === player.step ? 'step' : undefined}
              onClick={() => {
                go(i)
                canvas.current!.scrollIntoView({ block: 'nearest' })
              }}
            >
              <b>{i || ''}</b>
              <span>
                {s.part && <strong>{s.part} </strong>}
                {text(s)}
              </span>
            </button>
          </li>
        ))}
      </ol>
      {children}
    </>
  )
}
