/** Nhóm nút chọn một: ba hình, số người, trái giữa phải */
export function Pick<T extends string | number>({ label, options, value, onPick }: { label: string; options: readonly (readonly [T, string])[]; value: T | null; onPick: (value: T) => void }) {
  return (
    <div className="pick" role="group" aria-label={label}>
      {options.map(([id, name]) => (
        <button key={id} aria-pressed={id === value} onClick={() => onPick(id)}>
          {name}
        </button>
      ))}
    </div>
  )
}
