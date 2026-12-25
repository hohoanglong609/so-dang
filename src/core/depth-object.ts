// Chạm hoặc khoanh một vật trên ảnh cảnh, app suy ra đó là gì, nằm từ đâu tới đâu, và người mẫu nên đứng đâu so với nó.
// Mọi toạ độ ở đây tính theo phần nghìn của ảnh, gốc ở góc trên bên trái. Không cần AI, không cần mạng.
import { moveSpot, type Box, type DepthKind, type OverviewPhoto, type Spot } from '../ve'

export interface DepthObject {
  id: string
  title: string
  kind: DepthKind
}
/** Chữ người dùng thấy là tên vật, không phải tên cách chụp. Tên này cũng nằm trong bài: "Canh cho thấy trọn cổng" */
export const OBJECTS: readonly DepthObject[] = [
  { id: 'loi_di', title: 'Lối đi', kind: 'duong_dan' },
  { id: 'con_duong', title: 'Con đường', kind: 'duong_dan' },
  { id: 'bac_thang', title: 'Bậc thang', kind: 'duong_dan' },
  { id: 'cay_cau', title: 'Cây cầu', kind: 'duong_dan' },
  { id: 'bo_bien', title: 'Bờ biển', kind: 'duong_dan' },
  { id: 'cong', title: 'Cổng', kind: 'khung_trong_khung' },
  { id: 'khung_cua', title: 'Khung cửa', kind: 'khung_trong_khung' },
  { id: 'vom_cay', title: 'Vòm cây', kind: 'khung_trong_khung' },
  { id: 'khom_hoa', title: 'Khóm hoa', kind: 'tien_canh' },
  { id: 'canh_la', title: 'Cành lá', kind: 'tien_canh' },
  { id: 'lan_can', title: 'Lan can', kind: 'tien_canh' },
  { id: 'cai_ban', title: 'Cái bàn', kind: 'tien_canh' },
  { id: 'toa_nha', title: 'Tòa nhà', kind: 'nen_xa' },
  { id: 'ngon_nui', title: 'Ngọn núi', kind: 'nen_xa' },
  { id: 'ngon_thap', title: 'Ngọn tháp', kind: 'nen_xa' },
  { id: 'cai_cay', title: 'Cái cây', kind: 'nen_xa' },
  { id: 'buc_tuong', title: 'Bức tường', kind: 'tach_nen' },
  { id: 'vung_nuoc', title: 'Vũng nước', kind: 'phan_chieu' },
  { id: 'san_bong', title: 'Sàn bóng', kind: 'phan_chieu' },
]
export const objectById = (id: string): DepthObject => OBJECTS.find((o) => o.id === id)!
export const labelOf = (o: DepthObject): string => o.title.charAt(0).toLowerCase() + o.title.slice(1)

export interface Point {
  x: number
  y: number
}
const { max, min, abs, round, hypot } = Math,
  clamp = (v: number, a: number, b: number) => max(a, min(b, v)),
  box = (top: number, left: number, bottom: number, right: number): Box => [top, left, bottom, right].map((v) => round(clamp(v, 0, 1000))) as unknown as Box

/* ---------- Cạnh của ảnh ---------- */
/** Ảnh thu nhỏ, mỗi điểm khác bên cạnh nó chừng nào theo chiều ngang (gx) và chiều dọc (gy), và có xanh màu lá không (leaf, 0 hoặc 1) */
export interface Edges {
  width: number
  height: number
  rgba: Uint8ClampedArray
  gx: Float32Array
  gy: Float32Array
  leaf: Uint8Array
}
/**
 * Thu ảnh nhỏ lại k lần: mỗi điểm mới là trung bình của một ô k x k điểm cũ. Không để trình duyệt tự thu nhỏ:
 * mỗi trình duyệt bỏ qua một số điểm khác nhau, vân gạch vân lá thành cạnh giả, và Safari nhận ra vật khác với Chrome
 */
export function average(rgba: Uint8ClampedArray, width: number, height: number, k: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(width * height * 4),
    row = width * k * 4
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      for (let c = 0; c < 4; c++) {
        let sum = 0
        for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) sum += rgba[(y * k + j) * row + (x * k + i) * 4 + c]!
        out[(y * width + x) * 4 + c] = sum / (k * k)
      }
  return out
}
export function edgesOf(rgba: Uint8ClampedArray, width: number, height: number): Edges {
  const gx = new Float32Array(width * height),
    gy = new Float32Array(width * height),
    leaf = new Uint8Array(width * height),
    diff = (a: number, b: number) => max(abs(rgba[a]! - rgba[b]!), abs(rgba[a + 1]! - rgba[b + 1]!), abs(rgba[a + 2]! - rgba[b + 2]!))
  for (let y = 1; y < height - 1; y++)
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x
      gx[i] = diff((i - 1) * 4, (i + 1) * 4)
      gy[i] = diff((i - width) * 4, (i + width) * 4)
      const [r, g, b] = [rgba[i * 4]!, rgba[i * 4 + 1]!, rgba[i * 4 + 2]!]
      leaf[i] = g > r * 1.04 && g > b * 1.12 && g - min(r, b) > 9 ? 1 : 0
    }
  return { width, height, rgba, gx, gy, leaf }
}
/** Phần lá cây trong một vùng, 0..1 */
function greenIn({ width: w, height: h, leaf }: Edges, [top, left, bottom, right]: Box): number {
  let n = 0,
    all = 0
  for (let y = round((top / 1000) * h); y < min(h, (bottom / 1000) * h); y++)
    for (let x = round((left / 1000) * w); x < min(w, (right / 1000) * w); x++) {
      all++
      n += leaf[y * w + x]!
    }
  return n / max(1, all)
}
const around = ({ x, y }: Point, r: number): Box => box(y - r, x - r, y + r, x + r)
/** Màu trung bình của ô vuông quanh một điểm ảnh, mỗi phía k điểm */
function tone({ width: w, height: h, rgba }: Edges, cx: number, cy: number, k: number): number[] {
  const sum = [0, 0, 0]
  let n = 0
  for (let y = max(0, cy - k); y <= min(h - 1, cy + k); y++)
    for (let x = max(0, cx - k); x <= min(w - 1, cx + k); x++) {
      n++
      for (let c = 0; c < 3; c++) sum[c]! += rgba[(y * w + x) * 4 + c]!
    }
  return sum.map((v) => v / max(1, n))
}
const apart = (a: number[], b: number[]) => max(...a.map((v, c) => abs(v - b[c]!)))
/** Mặt nước soi trời: màu ở chỗ chạm cùng sắc với màu ở chỗ đối xứng qua đường chân trời, chỉ tối hơn chút */
function reflects(e: Edges, at: Point, horizon: number): boolean {
  const cx = round((at.x / 1000) * e.width),
    cy = round((at.y / 1000) * e.height),
    up = round((horizon / 500) * e.height) - cy
  if (up < 4) return false
  const here = tone(e, cx, cy, 4),
    there = tone(e, cx, up, 4)
  // Bê tông xám dưới trời xám cũng giống nhau, nên chỉ tính khi cả hai cùng ngả xanh da trời
  const blue = (c: number[]) => c[2]! - c[0]! > 12,
    sum = (c: number[]) => c[0]! + c[1]! + c[2]!,
    dim = sum(here) / max(1, sum(there))
  return blue(here) && blue(there) && dim > 0.5 && dim < 1.1 && here.every((v, c) => abs(v / sum(here) - there[c]! / sum(there)) < 0.02)
}
/** Hàng ngang rõ nhất trong khoảng [first, last], tính ở quanh cột x. highest: lấy hàng cao nhất trong số các hàng rõ ngang nhau. null khi không có hàng nào nổi bật */
function strongRow({ width: w, height: h, gy }: Edges, x: number, first: number, last: number, highest = false): number | null {
  const mid = round((x / 1000) * w),
    from = max(1, mid - round(w * 0.16)),
    to = min(w - 2, mid + round(w * 0.16)),
    rows: number[] = []
  for (let y = max(2, first); y <= min(h - 2, last); y++) {
    let sum = 0
    for (let i = from; i <= to; i++) sum += min(gy[y * w + i]!, 90)
    rows.push(sum / (to - from + 1))
  }
  if (rows.length < 4) return null
  const top = max(...rows),
    best = highest ? rows.findIndex((v) => v > top * 0.7) : rows.indexOf(top),
    usual = rows.reduce((a, b) => a + b, 0) / rows.length
  return top > max(14, usual * 1.9) ? ((max(2, first) + best) / h) * 1000 : null
}
const EYE = 1.5, // mét, máy cao chừng này khi chụp tấm tổng quát: từ đường chân trời xuống chân vật là 1,5 mét
  WIDE = [0.7, 6.5] as const, // mét, cổng và cửa rộng trong khoảng này
  TALL = 1.8 // mét, thấp hơn thì người không đứng lọt
export interface Opening {
  area: Box
  /** Mép trong của hai trụ và thanh ngang trên đầu */
  left: number
  right: number
  top: number
  /** Trong lòng khác màu bên ngoài chừng nào, lấy bên ít khác hơn, 0..255 */
  contrast: number
  /** Rộng hơn cửa mà bên ngoài hai trụ là trời: có khi đó là hai mép của cả tòa nhà */
  bare: boolean
  /** Cửa: đầu vuông và hẹp. Còn lại là cổng */
  door: boolean
  /** Rõ là cổng hay cửa, không cần hỏi lại */
  sure: boolean
}
/**
 * Hai trụ của một cái cổng: hai cạnh thẳng đứng dài, hai bên chỗ chạm, chân cùng nằm trên một hàng sàn.
 * Cổng đứng trên sàn và cao hơn mắt người chụp nên cạnh của nó luôn cắt ngang đường chân trời
 */
export function findOpening(e: Edges, at: Point, horizon: number): Opening | null {
  const { width: w, height: h, gx, gy } = e,
    hz = round((horizon / 1000) * h),
    tx = (at.x / 1000) * w,
    STRONG = 26,
    posts: { x: number; top: number; bottom: number; power: number; mean: number }[] = [],
    strong = (x: number, y: number) => max(gx[y * w + x - 1] ?? 0, gx[y * w + x] ?? 0, gx[y * w + x + 1] ?? 0)
  for (let x = 2; x < w - 2; x++) {
    let best = { top: hz, bottom: hz, sum: 0, n: 0 }
    const run = (dir: 1 | -1) => {
      let miss = 0,
        last = hz
      for (let y = hz; y > 1 && y < h - 2; y += dir) {
        const v = strong(x, y)
        best.sum += min(v, 90)
        best.n++
        if (v > STRONG) {
          last = y
          miss = 0
        } else if (++miss > h * 0.02) break
      }
      return last
    }
    best.top = run(-1)
    best.bottom = run(1)
    const long = best.bottom - best.top
    if (best.bottom > hz + h * 0.05 && long > h * 0.14) posts.push({ x, top: best.top, bottom: best.bottom, power: (best.sum / best.n) * long, mean: best.sum / best.n })
  }
  const pairs: { l: (typeof posts)[0]; r: (typeof posts)[0]; score: number }[] = []
  for (const l of posts)
    for (const r of posts) {
      if (l.x >= tx - w * 0.03 || r.x <= tx + w * 0.03) continue
      const wide = (r.x - l.x) / w,
        level = abs(l.bottom - r.bottom) / h
      if (wide < 0.14 || wide > 0.96 || level > 0.05) continue
      const near = (l.bottom + r.bottom) / 2 / h - horizon / 1000,
        meter = (near * h) / EYE
      if (r.x - l.x < WIDE[0] * meter || r.x - l.x > WIDE[1] * meter || (l.bottom + r.bottom) / 2 - max(l.top, r.top) < TALL * meter) continue
      pairs.push({ l, r, score: min(l.power, r.power) * (1 - level / 0.07) * (0.4 + near * 3) })
    }
  // Cặp trụ nào có thanh ngang hay vòm nối hai đầu thì chắc hơn
  const best = pairs
    .sort((a, b) => b.score - a.score)
    .slice(0, 40)
    .map(({ l, r, score }) => {
      const span = r.x - l.x,
        from = round(l.x + span * 0.35),
        to = round(l.x + span * 0.65),
        crest = (straight: number) => {
          let top = straight,
            power = 0
          // Vòm cong: đỉnh nằm cao hơn chỗ hai trụ hết thẳng, nhiều nhất nửa bề ngang
          for (let y = max(2, round(straight - span * 0.52)); y <= straight + h * 0.03; y++) {
            let sum = 0
            for (let x = from; x <= to; x++) sum += min(gy[y * w + x]!, 90)
            // Trên cửa thường còn mái hiên, đường gờ: cạnh nào gần đầu trụ hơn thì được tính nặng hơn
            const here = (sum / (to - from + 1)) * (1 - (0.55 * abs(straight - y)) / span)
            if (here > power) {
              power = here
              top = y
            }
          }
          return { top, power }
        },
        // Dây treo đèn, ống nước hay nối dài một bên mép cửa lên tới mái: tin bên ngắn hơn, trừ khi trên đầu nó trống trơn
        low = crest(max(l.top, r.top)),
        high = crest(min(l.top, r.top)),
        { top, power } = high.power > low.power * 1.5 ? high : low
      // Vòm thì có cạnh nằm dọc theo nửa vòng tròn. Cửa đầu vuông thì chỗ đó trống
      let curve = 0
      const mid = (l.x + r.x) / 2,
        reach = max(1, round(span * 0.035)),
        turns = [-60, -45, -30, 30, 45, 60]
      for (const turn of turns) {
        const cx = round(mid + (Math.sin((turn * Math.PI) / 180) * span) / 2),
          cy = round(top + ((1 - Math.cos((turn * Math.PI) / 180)) * span) / 2)
        let most = 0
        for (let y = cy - reach; y <= cy + reach; y++) for (let x = cx - reach; x <= cx + reach; x++) most = max(most, min(90, max(gx[y * w + x] ?? 0, gy[y * w + x] ?? 0)))
        curve += most / turns.length
      }
      return { l, r, top, power, curve, score: score * (0.35 + min(power, 70) / 70) }
    })
    .sort((a, b) => b.score - a.score)[0]
  if (!best) return null
  const { l, r, top, power, curve } = best,
    margin = ((r.x - l.x) / w) * 60,
    base = max(l.bottom, r.bottom) / h,
    area = box((top / h) * 1000 - margin * 0.75, (l.x / w) * 1000 - margin, base * 1000 + 4, (r.x / w) * 1000 + margin),
    near = base - horizon / 1000,
    wide = (((r.x - l.x) / h) * EYE) / near
  // Cửa vuông thì góc trên cùng màu với phần trong lòng, vòm thì góc trên cùng màu với tường bên ngoài. Vân gỗ trên cánh cửa cũng thành cạnh nằm dọc vòng cung, nên chỉ nhìn cạnh thì nhầm
  const span = r.x - l.x,
    middle = (top + base * h) / 2,
    color = (x: number, y: number) => tone(e, round(x), round(y), max(1, round(span * 0.04))),
    outside = [color(l.x - span * 0.1, middle), color(r.x + span * 0.1, middle)],
    contrast = min(apart(color(l.x + span * 0.09, middle), outside[0]!), apart(color(r.x - span * 0.09, middle), outside[1]!)),
    bare = wide > 2.6 && outside.every(([cr, cg, cb]) => cb! >= cr! - 12 && cr! + cg! + cb! > 300),
    corner = (x: number, inward: 1 | -1) => {
      const here = color(x + inward * span * 0.09, top + span * 0.09),
        wall = apart(here, color(x - inward * span * 0.1, top + span * 0.09))
      return wall / max(1, wall + apart(here, color(x + inward * span * 0.09, top + span * 0.5)))
    },
    square = corner(l.x, 1) + corner(r.x, -1) > 1
  // Chắc là cổng hay cửa: có thanh ngang nối hai đầu trụ, chỗ chạm nằm trong lòng nó, và chân ở gần. Cửa sổ thì chân lơ lửng, trông như một cái cổng ở xa.
  // Hai bức tường hai bên phố cũng thành một cặp cạnh, nhưng rộng hơn cổng và phía trên là trời
  return { area, left: (l.x / w) * 1000, right: (r.x / w) * 1000, top: (top / h) * 1000, contrast, bare, door: wide < 1.2 || (wide < 2.6 && (square || curve < 0.93 * min(l.mean, r.mean))), sure: power > (wide < 3.2 ? 45 : 60) && near > 0.18 && at.y > area[0] && at.y < area[2] }
}

/** Mép nước: hàng ngang rõ nhất nằm ngay trên chỗ chạm */
export function findShore(e: Edges, at: Point, horizon: number): number | null {
  const last = round((at.y / 1000) * e.height) - 2
  return strongRow(e, at.x, max(round((horizon / 1000 + 0.05) * e.height), last - round(e.height * 0.3)), last)
}
/** Chân tường: hàng ngang rõ đầu tiên dưới đường chân trời, dưới chỗ chạm */
export function findBase(e: Edges, at: Point, horizon: number): number | null {
  const first = round((max(horizon + 60, at.y + 20) / 1000) * e.height)
  return strongRow(e, at.x, first, round((horizon / 1000 + 0.42) * e.height), true)
}

export interface Landmark {
  area: Box
  /** Hai mép và nóc của chính nó, chưa chừa lề như area */
  left: number
  right: number
  crest: number
  /** Là tường chứ không phải vật ở xa. front: nhà ngay trước mặt. side: tường chạy dọc bên phố, mái dốc lên tới mép ảnh */
  wall: 'front' | 'side' | null
  /** Phần lá cây, 0..1 */
  green: number
}
/**
 * Vật cao in lên nền trời: từ mép trên ảnh đi xuống, chỗ gặp cạnh rõ đầu tiên là nóc. Từ chỗ chạm lần sang hai bên, tới cột nào nóc thấp hơn chỗ chạm là hết vật.
 * null khi phía trên không có trời trống
 */
export function findLandmark(e: Edges, at: Point, horizon: number): Landmark | null {
  const { width: w, height: h, rgba, gx, gy, leaf } = e,
    hz = round((horizon / 1000) * h),
    tx = clamp(round((at.x / 1000) * w), 2, w - 3),
    ty = (at.y / 1000) * h,
    roof = new Float32Array(w)
  for (let x = 1; x < w - 1; x++) {
    let y = 2
    while (y < hz && max(gx[y * w + x]!, gy[y * w + x]!) < 44) y++
    roof[x] = y
  }
  roof[0] = roof[1]!
  roof[w - 1] = roof[w - 2]!
  const reach = round(w * 0.06),
    near = roof.slice(max(0, tx - reach), tx + reach + 1),
    peak = min(...near)
  if (peak < h * 0.025 || peak > hz - h * 0.04) return null
  // Phía trên phải là trời: sáng hoặc ngả xanh da trời. Lá cây, tường tối thì không phải
  const start = max(0, tx - reach) + near.indexOf(peak)
  let sky = 0
  for (let y = 1; y < peak; y++) {
    const i = y * w + start,
      [cr, cg, cb] = [rgba[i * 4]!, rgba[i * 4 + 1]!, rgba[i * 4 + 2]!]
    if (!leaf[i] && (cb >= cr - 12 || cr + cg + cb > 420)) sky++
  }
  if (sky < (peak - 1) * 0.7) return null
  const trace = (level: number) => {
      let left = start,
        right = start,
        top = start
      while (left > 0 && roof[left - 1]! < level) if (roof[--left]! < roof[top]!) top = left
      while (right < w - 1 && roof[right + 1]! < level) if (roof[++right]! < roof[top]!) top = right
      return { left, right, top, level }
    },
    low = clamp(ty, peak + h * 0.05, hz),
    whole = trace(low),
    alone = () => roof[seen.top]! >= peak - h * 0.012
  // Lần ở ngang tầm chỗ chạm trước. Vướng thứ cao hơn nóc của vật này thì đã lần sang nhà bên cạnh: nâng lên gần nóc hơn rồi lần lại
  let seen = whole
  for (let k = 1; k <= 5 && !alone(); k++) seen = trace(low + ((peak + h * 0.05 - low) * k) / 5)
  // Lên sát nóc mà vẫn dính với thứ cao hơn thì chỗ chạm là thân của chính nó, như nhà thờ có mái vòm ở giữa: lấy trọn
  if (!alone()) seen = whole
  const { left, right, top, level } = seen,
    crest = roof[top]!,
    spare = max(14, (80 - ((right - left) / w) * 1000) / 2),
    line = roof.slice(left, right + 1).sort(),
    usual = line[line.length >> 1]! - crest // phần lớn mái thấp hơn nóc chừng này
  let green = 0,
    all = 0
  for (let x = left; x <= right; x++)
    for (let y = roof[x]!; y < hz; y++) {
      all++
      green += leaf[y * w + x]!
    }
  return {
    area: box((crest / h) * 1000 - 12, (left / w) * 1000 - spare, horizon + 10, (right / w) * 1000 + spare),
    left: (left / w) * 1000,
    right: (right / w) * 1000,
    crest: (crest / h) * 1000,
    wall: right - left > w * 0.9 && usual < h * 0.1 ? 'front' : (top < w * 0.05 || top > w * 0.95 || crest < h * 0.025) && usual > (level - crest) * 0.25 ? 'side' : null,
    green: green / max(1, all),
  }
}

/* ---------- Đoán đó là gì ---------- */
const feet = (s: Spot) => s.y * 1000
/** Vật đứng riêng trên nền trời là gì. null khi không có, hoặc đó là tường ngay trước mặt */
function standing(photo: OverviewPhoto, tall: Landmark | null): string | null {
  if (!tall || tall.wall) return null
  const [top, left, bottom, right] = tall.area,
    slim = (right - left) * photo.width < (bottom - top) * photo.height * 0.62
  return tall.green > 0.3 ? 'cai_cay' : slim ? 'ngon_thap' : 'toa_nha'
}
/** Cổng hay cửa ở chỗ chạm. Mặt tiền nhà thờ, tòa nhà cũng đầy nét dọc nét ngang, nên phải so với vật đứng trên nền trời ở chỗ đó */
function gateway(edges: Edges, at: Point, horizon: number, tall: Landmark | null): string | null {
  const o = findOpening(edges, at, horizon)
  if (!o?.sure) return null
  if (tall && !tall.wall) {
    const inside = tall.left < o.left - 20 && tall.right > o.right + 20
    if (o.top - tall.crest < 70) {
      // Nóc của nó cũng là đầu cổng. Hai trụ trùng luôn hai mép ngoài, bên ngoài là trời, thì đó là cả tòa nhà
      if (o.bare && abs(tall.left - o.left) < 14 && abs(tall.right - o.right) < 14) return null
    } else if (!inside || o.contrast < 50) return null // cửa của một tòa nhà cao hơn nó thì trong ngoài phải khác màu rõ ở cả hai mép
  }
  return o.door ? 'khung_cua' : 'cong'
}
/** Chạm một cái thì chỉ biết một điểm: xét nó có nằm trong lòng một cái cổng không, rồi tới nằm trên trời, trên sàn, sát mép hay ngay trước chân người */
export function guessFromTap(photo: OverviewPhoto, spot: Spot, at: Point, edges: Edges | null): string {
  const hz = photo.horizon * 1000,
    side = min(at.x, 1000 - at.x),
    tall = edges && findLandmark(edges, at, hz),
    gate = edges && gateway(edges, at, hz, tall)
  if (gate) return gate
  const green = edges !== null && greenIn(edges, around(at, 28)) > 0.42
  if (at.y > hz + 40) {
    if (green) return 'khom_hoa'
    if (edges && reflects(edges, at, hz)) return 'vung_nuoc'
    return side < 230 && at.y > feet(spot) - 40 ? 'khom_hoa' : 'loi_di'
  }
  if (tall?.wall === 'side' && !green) return 'buc_tuong'
  const far = standing(photo, tall)
  if (far) return far
  if (at.y < 130 || (side < 130 && at.y < hz - 60) || green) return 'canh_la'
  return 'buc_tuong'
}
/** Khoanh thì biết cả bề ngang, bề cao, chân vật nằm ở đâu */
export function guessFromLoop(photo: OverviewPhoto, spot: Spot, [top, left, bottom, right]: Box, edges: Edges | null): string {
  const hz = photo.horizon * 1000,
    w = right - left,
    h = bottom - top,
    edge = left < 40 || right > 960
  if (top > hz - 30) {
    if (edge && w < 520 && bottom > feet(spot) - 40) return 'khom_hoa'
    return w > h * 1.5 && h < 330 && top > hz + 60 ? 'vung_nuoc' : 'loi_di'
  }
  if (bottom > hz + 70 && h > 300 && w > 180 && !(edge && w < 430)) {
    const at = { x: (left + right) / 2, y: (top + bottom) / 2 },
      tall = edges && findLandmark(edges, at, hz),
      gate = edges && gateway(edges, at, hz, tall)
    if (gate) return gate
    // Nét khoanh ôm trọn một vật đứng trên nền trời
    return (tall && tall.crest > top - 40 && tall.left > left - 60 && tall.right < right + 60 && standing(photo, tall)) || 'cong'
  }
  if (top < 40 || (edge && bottom > feet(spot))) return top < 40 ? 'canh_la' : 'khom_hoa'
  return 'toa_nha'
}

/* ---------- Vật nằm từ đâu tới đâu ---------- */
/** Chạm một cái: đoán khung vật theo loại vật, có cạnh rõ trong ảnh thì bắt theo cạnh */
export function boxFromTap(photo: OverviewPhoto, spot: Spot, at: Point, kind: DepthKind, edges: Edges | null): Box {
  const hz = photo.horizon * 1000,
    y = feet(spot),
    { x: tx, y: ty } = at
  if (kind === 'duong_dan') {
    // Đường chạy về điểm tụ ở giữa ảnh: từ điểm chạm kéo dài tới mép dưới ảnh
    const low = clamp(500 + ((tx - 500) * (1000 - hz)) / max(60, ty - hz), 150, 850)
    return box(hz + 30, low - 350, 1000, low + 350)
  }
  if (kind === 'khung_trong_khung') {
    const found = edges && findOpening(edges, at, hz)
    if (found) return found.area
    // Không thấy hai trụ: lấy cỡ một cái cổng rộng 2,2 mét, cao 2,7 mét ở ngay trước người mẫu
    const base = clamp(y + 12, hz + 90, 1000),
      meter = (base - hz) / 1.5,
      half = (1.1 * meter * photo.height) / photo.width
    return box(base - 2.7 * meter, tx - half, base, tx + half)
  }
  if (kind === 'phan_chieu') {
    const shore = (edges && findShore(edges, at, hz)) ?? max(hz + 80, ty - 70)
    return box(shore, tx - 330, 1000, tx + 330)
  }
  if (kind === 'tien_canh') {
    const left = tx < 500,
      reach = min(460, (left ? tx : 1000 - tx) + 170)
    if (ty < hz && ty < 420) return box(0, left ? 0 : 1000 - reach, ty + 170, left ? reach : 1000)
    return box(ty - 170, left ? 0 : 1000 - reach, max(ty + 150 > 860 ? 1000 : ty + 150, y + 25), left ? reach : 1000)
  }
  const tall = edges && findLandmark(edges, at, hz)?.area
  if (kind === 'tach_nen') return box(tall?.[0] ?? 0, 0, (edges && findBase(edges, at, hz)) ?? max(hz + 80, y - 90), 1000)
  if (tall) return tall
  const up = min(ty, hz + 20)
  return box(up - 130, tx - 95, min(up + 130, hz + 60), tx + 95)
}
/** Nét khoanh: bỏ hai phần trăm lệch nhất ở mỗi phía, vì đầu nét và cuối nét hay quệt ra ngoài */
export function boxFromLoop(points: readonly Point[]): Box {
  const cut = (v: number[]) => {
      const s = v.sort((a, b) => a - b),
        k = Math.floor(s.length * 0.02)
      return [s[k]!, s[s.length - 1 - k]!] as const
    },
    [left, right] = cut(points.map((p) => p.x)),
    [top, bottom] = cut(points.map((p) => p.y))
  return box(top, left, bottom, right)
}
/** Kéo tay ngắn quá thì là chạm hơi trượt, chưa phải khoanh */
export const isLoop = (points: readonly Point[]): boolean => {
  const [top, left, bottom, right] = boxFromLoop(points)
  return points.length > 6 && right - left > 45 && bottom - top > 35
}

/* ---------- Người mẫu đứng đâu so với vật ---------- */
/** Khung vật vừa khoanh có thể thiếu phần chạm sàn: đường và nước thì kéo tới mép dưới ảnh, vì người chụp đứng ngay đó */
export function reachDown(photo: OverviewPhoto, kind: DepthKind, [top, left, bottom, right]: Box): Box {
  const hz = photo.horizon * 1000
  if (kind === 'duong_dan') return box(max(top, hz + 20), left, 1000, right)
  if (kind === 'phan_chieu') return box(max(top, hz + 60), left, 1000, right)
  if (kind === 'nen_xa') return box(top, left, min(bottom, hz + 120), right)
  return box(top, left, bottom, right)
}
/** Dời người tới chỗ dùng được vật này: đứng trên đường, đứng trong lòng cổng, đứng ngay sau mép nước. Hợp sẵn thì đứng yên */
export function settle(photo: OverviewPhoto, spot: Spot, object: DepthObject, area: Box): Spot {
  const h = photo.horizon,
    [top, left, bottom, right] = area.map((v) => v / 1000) as unknown as Box,
    middle = (left + right) / 2
  let { x, y } = spot
  if (object.kind === 'duong_dan') {
    // Đường nhỏ dần về phía xa. Đứng gần quá thì không còn mặt đường trước chân
    y = clamp(y, h + 0.13, min((1 + 0.5 * h) / 1.5, bottom - 0.02))
    const far = clamp(0.5, left + (right - left) * 0.1, right - (right - left) * 0.1) // chỗ hai mép đường chụm lại, như bộ máy vẽ
    x = far + ((middle - far) * (y - h)) / (1 - h)
  } else if (object.kind === 'khung_trong_khung') {
    if (abs(x - middle) > (right - left) * 0.12) x = middle
    const gate = max(0.05, bottom - h),
      past = (m: number) => h + 1.1 / (1.1 / gate + m) // qua khỏi cổng m mét. 1,1 là tiêu cự của ảnh nhân độ cao máy
    // Cửa thì đứng ngay ngưỡng, vì cánh cửa có khi đang đóng. Cổng thì đi qua chừng một mét rưỡi
    if (object.id === 'khung_cua') y = h + gate - 0.004
    else if (y > past(0.6)) y = past(1.4)
  } else if (object.kind === 'phan_chieu') {
    x = clamp(x, left + (right - left) * 0.2, right - (right - left) * 0.2)
    if (y > top - 0.004 || y < top - 0.09) y = top - 0.012
  } else if (object.kind === 'nen_xa') {
    y = max(y, bottom + 0.03)
    // Đứng ngay trước một tòa tháp hẹp thì che mất nó: bước sang bên. Vật rộng thì hai bên người vẫn thấy
    const half = (right - left) / 2,
      side = x > middle + 0.02 ? 1 : -1
    if (half < 0.15 && abs(x - middle) < half * 0.6 + 0.03) x = clamp(middle + side * (half + 0.08), 0.12, 0.88)
  } else if (object.kind === 'tach_nen') {
    // Bước ra khỏi tường hơn hai mét, nhưng còn chừa hai mét cho người chụp
    const wall = 1.1 / max(0.05, bottom - h)
    y = max(y, h + 1.1 / max(2.6, wall - 2.2))
  }
  else if (top > 0.02 && bottom < y + 0.01) y = max(h + 0.12, bottom - 0.02)
  const moved = hypot(x - spot.x, y - spot.y) > 0.004 ? moveSpot(photo, spot, x - spot.x, y - spot.y) : spot
  // Lời AI viết là về vật cũ, không còn đúng nữa
  return { ...moved, depth: { kind: object.kind, label: labelOf(object), box: area }, stand: null, camera: null, why: null }
}
