import type { Ref } from 'react'

interface Props<T> {
  label: string
  options: readonly (readonly [T, string])[]
  value: T | null
  onPick: (value: T) => void
  /** Chữ dài mà hàng hẹp: cột rộng hẹp theo chữ */
  fit?: boolean
  ref?: Ref<HTMLDivElement>
}
/** Nhóm nút chọn một: ba hình, số người, trái giữa phải */
export function Pick<T extends string | number>({ label, options, value, onPick, fit, ref }: Props<T>) {
  return (
    <div className={fit ? 'pick fit' : 'pick'} role="group" aria-label={label} ref={ref}>
      {options.map(([id, name]) => (
        <button key={id} aria-pressed={id === value} onClick={() => onPick(id)}>
          {name}
        </button>
      ))}
    </div>
  )
}
