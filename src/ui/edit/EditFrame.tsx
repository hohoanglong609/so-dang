// Khung chung của hai màn chỉnh: hình lớn ở trên, nút Hủy, hoàn tác, Xong nằm trên hình, bảng điều khiển ở dưới.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { EditStage } from '../../ve'
import { screenChanged } from './second-tap'
import { runStage } from './stage-loop'

interface Props {
  title: string
  stage: EditStage
  /** Vẽ lại các nút sau khi sân đổi */
  refresh: () => void
  /** Lưu lại. Gọi khi bấm Xong, và khi màn bị đóng bằng nút lùi hay cử chỉ vuốt: phần đã chỉnh không bao giờ mất vì lỡ tay */
  onSave: () => void
  /** Trả về như lúc mở màn. Gọi khi bấm Hủy mà phần đang chỉnh đã được lưu tạm lúc ra khỏi app */
  onRestore: () => void
  onClose: () => void
  /** Hai cách nhìn, nút nằm ở đáy hình */
  views: { id: string; title: string }[]
  view: string
  onView: (id: string) => void
  /** Nút nhỏ nằm cùng hàng với hai nút cách nhìn */
  beside?: ReactNode
  /** Lời nhắc hiện vài giây rồi mờ đi */
  tip?: string | null
  warning?: string | null
  children: ReactNode
}
export function EditFrame({ title, stage, refresh, onSave, onRestore, onClose, views, view, onView, beside, tip, warning, children }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    loop = useRef<ReturnType<typeof runStage> | null>(null),
    dialog = useRef<HTMLDivElement>(null),
    save = useRef(onSave),
    settled = useRef(false), // đã bấm Xong hoặc đã bỏ
    kept = useRef(false), // đã lưu tạm, bản trong máy không còn là bản lúc mở màn
    [asking, setAsking] = useState(false)
  save.current = onSave
  useEffect(() => {
    const keep = () => {
        if (!settled.current && (stage.canUndo || kept.current)) save.current()
      },
      // Ra khỏi app thì iPhone có thể tải lại trang lúc nào không hay, không báo trước: lưu tạm ngay lúc này
      hide = () => {
        if (document.visibilityState !== 'hidden') return
        keep()
        kept.current ||= stage.canUndo
      }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      keep()
    }
  }, [stage])
  useLayoutEffect(() => {
    screenChanged()
    return screenChanged
  }, [])
  // Lỡ chạm Hủy thì chưa mất gì: phải chạm lần nữa trong ba giây
  useEffect(() => {
    if (!asking) return
    const t = setTimeout(() => setAsking(false), 3000)
    return () => clearTimeout(t)
  }, [asking])
  const cancel = () => {
      if (stage.canUndo && !asking) return setAsking(true)
      settled.current = true
      if (kept.current) onRestore()
      onClose()
    },
    done = () => {
      settled.current = true
      onSave()
      onClose()
    }
  useEffect(() => {
    const run = (loop.current = runStage(canvas.current!, stage, refresh))
    return () => run.stop()
  }, [stage, refresh])
  // Nút nào bấm xong cũng có thể đổi hình
  useEffect(() => loop.current?.redraw())
  // Trước khi trình duyệt vẽ: phím bấm ngay lúc màn vừa hiện không được rơi vào màn phía sau
  useLayoutEffect(() => {
    const before = document.activeElement as HTMLElement | null
    dialog.current?.focus()
    // Màn phía sau đứng yên và không bấm được trong lúc chỉnh
    const page = document.documentElement,
      app = document.getElementById('root')
    page.style.overflow = 'hidden'
    if (app) app.inert = true
    return () => {
      page.style.overflow = ''
      if (app) app.inert = false
      before?.focus?.()
    }
  }, [])
  const act = (f: () => void) => () => {
    f()
    refresh()
  }
  return createPortal(
    <div className="editor" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={dialog} onKeyDown={(e) => e.key === 'Escape' && cancel()}>
      <div className="board">
        <canvas ref={canvas} role="img" aria-label={title} />
        <div className="tools">
          <button className={asking ? 'sure' : undefined} aria-label={asking ? 'Chạm lần nữa để bỏ phần vừa chỉnh' : undefined} onClick={cancel}>
            {asking ? 'Bỏ luôn?' : 'Hủy'}
          </button>
          {stage.label && stage.busy ? (
            <p className="flag" role="status">
              {stage.label}
            </p>
          ) : (
            <span>
            <button className="round" aria-label="Hoàn tác" disabled={!stage.canUndo} onClick={act(() => stage.undo())}>
              <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9h11a5 5 0 0 1 0 10h-4M8 4.5 3.5 9 8 13.5" />
              </svg>
            </button>
            <button className="round" aria-label="Làm lại" disabled={!stage.canRedo} onClick={act(() => stage.redo())}>
              <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 9H9a5 5 0 0 0 0 10h4M16 4.5 20.5 9 16 13.5" />
              </svg>
            </button>
            {stage.changed && (
              <button aria-label="Bỏ hết chỉnh sửa, về như app gợi ý" onClick={act(() => stage.reset())}>
                Về gốc
              </button>
            )}
            </span>
          )}
          <button className="ok" onClick={done}>
            Xong
          </button>
        </div>
        {!stage.busy && (stage.label || warning) && (
          <p className={stage.label ? 'toast passing' : 'toast bad'} key={stage.label ?? warning} role="status">
            {stage.label ?? warning}
          </p>
        )}
        <div className="views">
          {tip && (
            <p className="tip" key={tip}>
              {tip}
            </p>
          )}
          <div className="line">
            {beside}
            <div className="switch" role="group" aria-label="Cách nhìn">
              {views.map((v) => (
                <button key={v.id} aria-pressed={v.id === view} onClick={act(() => onView(v.id))}>
                  {v.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="panel">{children}</div>
    </div>,
    document.body,
  )
}
