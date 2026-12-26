// Từng người trong một dáng chiếm chỗ nào. Dùng để giữ chân người trong hình lúc kéo, chụm, đổi dáng.
// Đo từ hình 3D thì phải dựng người, mất 0,1 đến 0,4 giây ngay dưới ngón tay vừa bấm. Nên dáng gốc có số đo sẵn trong footings.json.
import { layDang } from './may/hinh.js'
import measured from './footings.json'

/** Mét, tính từ điểm đứng: bề ngang phần chạm đất, đế giày, mép gần máy nhất, giữa thân, đỉnh đầu hoặc tay giơ cao nhất */
export interface Footing {
  left: number
  right: number
  low: number
  front: number
  middle: number
  high: number
}
type Figure = { nguoi: { L: { P: ArrayLike<number> }[] }[] }
const round = (v: number) => Math.round(v * 1e4) / 1e4

/** Đo trên hình 3D. detail: lưới thưa mấy lần, 1 là đủ nét */
export const measure = (id: string, detail = 1): Footing[] =>
  (layDang(id, false, detail) as Figure).nguoi.map(({ L }) => {
    const over = (axis: number, ceiling = Infinity) => {
        let [min, max] = [Infinity, -Infinity]
        for (const { P } of L)
          for (let i = 0; i < P.length; i += 3)
            if (P[i + 1]! <= ceiling) {
              min = Math.min(min, P[i + axis]!)
              max = Math.max(max, P[i + axis]!)
            }
        return [min, max] as const
      },
      [low, high] = over(1),
      [left, right] = over(0, low + 0.05),
      [bodyLeft, bodyRight] = over(0)
    return { left: round(left), right: round(right), low: round(low), front: round(over(2, low + 0.05)[1]), middle: round((bodyLeft + bodyRight) / 2), high: round(high) }
  })

const known = new Map<string, Footing[]>(Object.entries(measured))
/** Dáng đã chỉnh thì đo trên lưới thưa: nhanh gấp ba, lệch chưa tới nửa phân */
const ROUGH = 2
export function footingOf(id: string, mirrored: boolean): Footing[] {
  let all = known.get(id)
  if (!all) known.set(id, (all = measure(id, ROUGH)))
  return mirrored ? all.map((p) => ({ ...p, left: -p.right, right: -p.left, middle: -p.middle })) : all
}
