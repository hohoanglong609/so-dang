// Thước xoay: kéo ngang để xoay từng chút, phím mũi tên xoay 5 độ một lần.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { hold } from './stage-loop'

interface Props {
  label: string
  /** Mỗi điểm ảnh kéo ngang bằng mấy độ */
  rate?: number
  onStart: () => void
  /** Số độ tính từ onStart */
  onTurn: (degrees: number) => void
  onEnd: () => void
}
export function Dial({ label, rate = 0.4, onStart, onTurn, onEnd }: Props) {
  const from = useRef<number | null>(null),
    [shift, setShift] = useState(0),
    rest = useRef(0)
  const down = (e: PointerEvent<HTMLDivElement>) => {
      hold(e.currentTarget, e.pointerId)
      from.current = e.clientX
      onStart()
    },
    move = (e: PointerEvent<HTMLDivElement>) => {
      if (from.current === null) return
      const d = e.clientX - from.current
      setShift(rest.current + d)
      onTurn(d * rate)
    },
    up = (e: PointerEvent<HTMLDivElement>) => {
      if (from.current === null) return
      rest.current += e.clientX - from.current
      from.current = null
      onEnd()
    },
    key = (e: KeyboardEvent) => {
      const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]
      if (!d) return
      e.preventDefault()
      onStart()
      onTurn(d)
      onEnd()
      rest.current += d / rate
      setShift(rest.current)
    }
  return (
    <div className="dial" role="slider" aria-label={label} aria-valuenow={Math.round(shift * rate)} tabIndex={0} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
      <span>{label}</span>
      <i style={{ backgroundPositionX: `calc(50% + ${shift}px)` }} />
    </div>
  )
}
