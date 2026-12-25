// So hai cách chụp cùng một chỗ: trái là chụp thường, phải là có chiều sâu. Chạm hình nào thì chụp theo cách đó.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useSearchParams } from 'react-router-dom'
import { drawResult, shootLesson, type OverviewPhoto, type Spot } from '../ve'
import { isLandscape } from '../core/scene-text'
import { screenChanged } from './edit/second-tap'
import { quiet } from './quiet'
import { from, useLeave } from './use-leave'

/** Mở bằng đường dẫn (&so=1) như màn chỉnh: vuốt lùi trên iPhone, nút lùi trên Android thì đóng hình so sánh, không rời khỏi cảnh */
export function useComparing() {
  const [params, setParams] = useSearchParams(),
    location = useLocation(),
    without = new URLSearchParams(params),
    // Đang chuyển mà màn chưa kịp vẽ lại: bấm thêm lần nữa thì bỏ qua, nếu không thành hai bước lùi
    moving = useRef(false)
  without.delete('so')
  const { onLeave } = useLeave(`?${without}`, ''),
    once = (go: () => void) => () => {
      if (moving.current) return
      moving.current = true
      go()
    }
  useLayoutEffect(() => {
    moving.current = false
  }, [location])
  return {
    comparing: params.has('so'),
    open: once(() => setParams({ ...Object.fromEntries(params), so: '1' }, { state: from('cách chụp') })),
    close: once(onLeave),
  }
}

interface Props {
  photo: OverviewPhoto
  /** Cùng một chỗ, chụp thường và có chiều sâu */
  plain: Spot
  deep: Spot
  /** Đang chụp thường */
  off: boolean
  onPick: (off: boolean) => void
  onClose: () => void
}
export function Compare({ photo, plain, deep, off, onPick, onClose }: Props) {
  const dialog = useRef<HTMLDivElement>(null),
    // Lấy một lần lúc mở: vừa chọn xong thì chỗ đổi theo, hai hình không được vẽ lại giữa lúc đang đóng
    [ways] = useState(() =>
      ([
        [true, 'Chụp thường', plain],
        [false, 'Có chiều sâu', deep],
      ] as const).map(([off, name, spot]) => {
        const { away, zoom } = shootLesson(photo, spot).facts
        return { off, name, line: `Cách ${away} bước, bấm ${zoom}`, wide: isLandscape(spot), draw: (c: HTMLCanvasElement) => drawResult(c.getContext('2d')!, c.width, c.height, photo, spot) }
      }),
    )
  useLayoutEffect(() => {
    // Màn phía sau đứng yên, không bấm được, và chạm đúp vào nút mở thì lần chạm thứ hai không rơi trúng hình nào
    const before = document.activeElement as HTMLElement | null,
      page = document.documentElement,
      app = document.getElementById('root')
    screenChanged()
    dialog.current?.focus()
    page.style.overflow = 'hidden'
    if (app) app.inert = true
    return () => {
      screenChanged()
      page.style.overflow = ''
      if (app) app.inert = false
      before?.focus?.()
    }
  }, [])
  useEffect(() => {
    let on = true
    const all = [...dialog.current!.querySelectorAll('canvas')]
    void (async () => {
      for (const [i, c] of all.entries()) {
        await quiet()
        if (!on) return
        const { width, height } = c.getBoundingClientRect(),
          k = Math.min(devicePixelRatio || 1, 3)
        c.width = Math.round(width * k)
        c.height = Math.round(height * k)
        ways[i]!.draw(c)
        c.dataset.ready = '1'
      }
    })()
    return () => {
      on = false
      for (const c of all) c.width = c.height = 0
    }
  }, [ways])
  return createPortal(
    <div className="versus" role="dialog" aria-modal="true" aria-label="So hai cách" tabIndex={-1} ref={dialog} onKeyDown={(e) => e.key === 'Escape' && onClose()} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div>
        <div className="head">
          <h2>So hai cách</h2>
          <button className="link" onClick={onClose}>
            Đóng
          </button>
        </div>
        <p className="small">Chạm hình nào thì chụp theo cách đó.</p>
        <div className="both">
          {ways.map((w) => (
            <button
              key={w.name}
              aria-pressed={w.off === off}
              onClick={() => {
                onPick(w.off)
                onClose()
              }}
            >
              <canvas style={{ aspectRatio: w.wide ? '4 / 3' : '3 / 4' }} />
              <b>{w.name}</b>
              <span>{w.line}</span>
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  )
}
