// Màn xem trước tờ hướng dẫn gửi người chụp (SPEC mục 10, 11; phiếu 3-2).
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { buildSheet, type SheetInput } from './draw-sheet'

interface GuideSheetProps {
  input: SheetInput
  fileName: string
  onClose: () => void
}

interface ReadySheet {
  url: string
  file: File
  canSend: boolean
}

const isAbortError = (e: unknown): boolean =>
  (e instanceof DOMException || e instanceof Error) && e.name === 'AbortError'

const canShareFile = (file: File): boolean => {
  try {
    return (
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    )
  } catch {
    return false
  }
}

export function GuideSheet({ input, fileName, onClose }: GuideSheetProps) {
  // Giữ bản chụp lúc mở để màn cha vẽ lại không làm vẽ lại tờ đang xem
  const [snapshot] = useState(() => ({ input, fileName })),
    [result, setResult] = useState<ReadySheet | null>(null),
    [failed, setFailed] = useState(false),
    [shareFailed, setShareFailed] = useState(false),
    sending = useRef(false),
    dialog = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const before = document.activeElement as HTMLElement | null,
      page = document.documentElement,
      app = document.getElementById('root')
    dialog.current?.focus()
    page.style.overflow = 'hidden'
    if (app) app.inert = true
    return () => {
      page.style.overflow = ''
      if (app) app.inert = false
      before?.focus?.()
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let objectUrl: string | null = null
    setResult(null)
    setFailed(false)
    setShareFailed(false)
    sending.current = false
    void buildSheet(snapshot.input, controller.signal).then(
      (blob) => {
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        const file = new File([blob], snapshot.fileName, { type: 'image/jpeg' })
        setResult({ url: objectUrl, file, canSend: canShareFile(file) })
      },
      (e: unknown) => {
        if (controller.signal.aborted || isAbortError(e)) return
        setFailed(true)
      },
    )
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [snapshot])

  const canSend = result !== null && result.canSend && !shareFailed

  const handleAction = () => {
    if (!result) return
    if (canSend) {
      if (sending.current) return
      sending.current = true
      const finish = () => {
        sending.current = false
      }
      const fail = (e: unknown) => {
        sending.current = false
        if (!isAbortError(e)) setShareFailed(true)
      }
      // Gọi thẳng trong cú chạm, không await trước navigator.share (iPhone bắt buộc)
      try {
        void navigator.share({ files: [result.file] }).then(finish, fail)
      } catch (e) {
        fail(e)
      }
      return
    }
    const a = document.createElement('a')
    a.href = result.url
    a.download = snapshot.fileName
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  return createPortal(
    <div
      className="sheet-page"
      role="dialog"
      aria-modal="true"
      aria-label="Tờ hướng dẫn"
      tabIndex={-1}
      ref={dialog}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div className="sheet-head">
        <h2>Tờ hướng dẫn</h2>
        <button className="link" onClick={onClose}>
          Đóng
        </button>
      </div>
      <div className="sheet-body">
        {result ? (
          <img
            className="sheet-img"
            src={result.url}
            alt="Tờ hướng dẫn"
            data-cells={snapshot.input.lesson.steps.length}
          />
        ) : failed ? (
          <p className="warn sheet-status">Chưa vẽ được tờ hướng dẫn. Đóng rồi mở lại.</p>
        ) : (
          <p className="sheet-status" role="status">
            Đang vẽ tờ hướng dẫn
          </p>
        )}
      </div>
      <div className="sheet-foot">
        {shareFailed && (
          <p className="warn" style={{ marginBottom: 8 }}>
            Không mở được bảng chia sẻ. Lưu ảnh rồi gửi từ thư viện ảnh.
          </p>
        )}
        <button className="btn main big" disabled={!result} onClick={handleAction}>
          {result && !canSend ? 'Lưu ảnh' : 'Gửi'}
        </button>
      </div>
    </div>,
    document.body,
  )
}
