// Phần dưới danh sách bước của bài Cách chụp, SPEC mục 5.
import type { Side } from '../ve'
import { Pick } from './Pick'

const SIDES = [
  ['trai', 'Trái'],
  ['giua', 'Giữa'],
  ['phai', 'Phải'],
] as const satisfies readonly (readonly [Side, string])[]

interface Props {
  /** Bảng Đứng, Sáng, Dọn: [tên dòng, câu] */
  facts: readonly (readonly [string, string])[]
  /** Người đang đứng ở cột nào. null: bài này không đổi được cột */
  side: Side | null
  onSide: (side: Side) => void
}
export function ShootDetails({ facts, side, onSide }: Props) {
  return (
    <>
      <dl className="facts" style={{ marginTop: 12 }}>
        {facts.map(([name, line]) => (
          <div key={name} style={{ display: 'contents' }}>
            <dt>{name}</dt>
            <dd>{line}</dd>
          </div>
        ))}
      </dl>
      {side && (
        <div style={{ marginTop: 14 }}>
          <h3>Đặt người ở</h3>
          <Pick label="Đặt người ở" options={SIDES} value={side} onPick={onSide} />
        </div>
      )}
      <p className="small" style={{ marginTop: 14 }}>
        Máy chưa hiện lưới? Vào Cài đặt, mục Camera, bật Lưới và thước cân bằng.
      </p>
    </>
  )
}
