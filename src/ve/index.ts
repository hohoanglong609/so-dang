// Cửa duy nhất từ app vào bộ máy vẽ. App chỉ import từ đây, không import từ ./may.
// Thư mục ./may là phần Long đã duyệt: không sửa. Test tests/may-ve.test.ts canh giữ điều đó.
import { veTrenAnh, veDang, doChup, vungCaCanh, layDang, daCo, mayCuaAnh, theoId, nhan, M } from './may/hinh.js'
import { soanChup, veBuoc, coDongTay, khoanhVat, laVom } from './may/chi-dan.js'
import { diemTu } from './may/chieu-sau.js'
import { soanDang } from './may/chi-dang.js'
import { BO_CUC, benHop } from './may/bo-cuc.js'
import * as boCuc from './may/bo-cuc.js'
import { datTheoHop, coTheoSan, choMacDinh } from './may/dat-cho.js'
import { o as choMau } from './may/canh.js'
import { DANG } from './may/dang.js'
import { moChinh } from './may/ve-chinh.js'
import { moChinhChup } from './may/chinh-chup.js'
import { THU_VIEN } from './may/du-lieu.js'
import { footingOf } from './footing'
import { createWarmer, type Frame } from './warm'
import type { AnhMay, ChoMay, MayRieng } from './may/kieu.js'
import type {
  Box,
  Composition,
  Depth,
  Figure,
  FigureStyle,
  Lesson,
  LessonStep,
  OverviewPhoto,
  People,
  Pose,
  PoseEdit,
  PoseEditor,
  ShootLesson,
  ShotEdit,
  ShotEditor,
  Side,
  Spot,
  Zoom,
} from './types'

export type * from './types'

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const MIN_SCALE = 0.05
export const MAX_SCALE = 0.9

/* ---------- Đổi kiểu dữ liệu của app sang kiểu của bộ máy ---------- */
const photos = new WeakMap<OverviewPhoto, AnhMay>()
function toPhoto(p: OverviewPhoto): AnhMay {
  let a = photos.get(p)
  if (!a) {
    a = { id: p.id, hinh: p.image, w: p.width, h: p.height, focal35: p.focal35, chanTroi: p.horizon, tam: p.number }
    photos.set(p, a)
  }
  return a
}
// Dáng đã chỉnh cũng là một dáng trong bộ máy: ghi vào một lần rồi nhớ theo chính đối tượng đó
const edited = new WeakMap<PoseEdit, string>()
let editCount = 0
function editId(e: PoseEdit): string {
  let id = edited.get(e)
  if (!id) {
    id = `chinh:${++editCount}`
    putFigure({ ...theoId[e.basePoseId]!, id, model: e.model }, e.basePoseId, e.figure, true)
    edited.set(e, id)
  }
  return id
}
// edited: dáng này là bản chỉnh của basePoseId, "Về gốc" thì trở lại dáng đó. Dáng người dùng tự lưu thì tự nó là gốc
function putFigure(pose: Pose, basePoseId: string, figure?: Figure, edited = false): void {
  const base = DANG[basePoseId]
  if (!base) throw new Error(`Không có dáng gốc ${basePoseId}`)
  if (figure && !isFigure(figure, pose.people)) throw new Error('Khung xương của dáng này bị hỏng')
  if (base.nguoi.length !== pose.people) throw new Error('Dáng gốc khác số người')
  DANG[pose.id] = figure ? { ...(figure as unknown as typeof base), ...(edited ? { tu: basePoseId, latGoc: figure.lat === true } : {}) } : base
  theoId[pose.id] = pose
}
/** Khung xương đọc từ file ngoài có dùng được không: đủ người, đủ tay chân, số nào cũng là số thật */
export function isFigure(value: unknown, people?: number): value is Figure {
  const v = value as { nguoi?: { L?: { chan?: unknown }; R?: { chan?: unknown } }[]; do?: unknown } | null
  if (!v || typeof v !== 'object' || !Array.isArray(v.nguoi) || typeof v.do !== 'string') return false
  if (v.nguoi.length < 1 || v.nguoi.length > 3 || (people && v.nguoi.length !== people)) return false
  const sane = (x: unknown): boolean => (typeof x === 'number' ? Number.isFinite(x) && Math.abs(x) < 1000 : x === null || typeof x !== 'object' ? true : Object.values(x).every(sane))
  return v.nguoi.every((p) => Array.isArray(p?.L?.chan) && Array.isArray(p?.R?.chan)) && sane(v.nguoi)
}
const toShot = (e: ShotEdit | null | undefined): MayRieng | undefined =>
  e
    ? clean({
        co: e.framing,
        khung: e.frame && { cao: e.frame.height, u: e.frame.faceX, v: e.frame.faceY },
        huong: e.orientation,
        zoom: e.zoom,
        cao: e.cameraHeight,
      })
    : undefined
const fromShot = (m: MayRieng | null): ShotEdit | null =>
  m && clean({ framing: m.co, frame: m.khung && { height: m.khung.cao, faceX: m.khung.u, faceY: m.khung.v }, orientation: m.huong, zoom: m.zoom, cameraHeight: m.cao })
const clean = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T
const toSpot = (s: Spot, o = 0): ChoMay => ({
  id: s.edit ? editId(s.edit) : s.poseId,
  x: s.x,
  y: s.y,
  s: s.scale,
  lat: s.mirrored,
  ben: s.side,
  sang: s.light,
  cho: s.stand,
  chup: s.camera,
  vi: s.why,
  nang: s.sun ?? null,
  sau: s.depth ? { loai: s.depth.kind, ten: s.depth.label, hop: s.depth.box } : null,
  goc: s.low ? 'thap' : undefined,
  don: s.clean.map((c) => ({ ten: c.label, hop: c.box })),
  may: toShot(s.shot),
  mo: s.stand === null,
  o,
})

/* ---------- Bộ dáng ---------- */
export const poses: readonly Pose[] = THU_VIEN
/** Mã có thể đến từ đường dẫn gõ tay: "constructor" không phải là một dáng */
export const poseById = (id: string): Pose | undefined => (Object.hasOwn(theoId, id) ? theoId[id] : undefined)
/**
 * Thêm một dáng của người dùng. Không có figure thì mượn hình 3D của dáng gốc cùng số người, có thì dùng hình đã chỉnh.
 * Đã vẽ dáng nào rồi thì đừng ghi đè hình của nó, tạo id mới
 */
export function registerPose(pose: Pose, basePoseId: string, figure?: Figure): void {
  if (THU_VIEN.some((p) => p.id === pose.id)) throw new Error('Không ghi đè dáng gốc')
  putFigure(pose, basePoseId, figure)
}
/** Dựng người mẫu của một dáng, mất chừng 0,1 đến 0,4 giây. Gọi lần lượt từng dáng, giữa hai lần nhường cho màn hình vẽ */
export function buildFigure(target: string | Spot, mirrored = false): void {
  const [id, m] = figureOf(target, mirrored)
  layDang(id, m)
}
export function isBuilt(target: string | Spot, mirrored = false): boolean {
  const [id, m] = figureOf(target, mirrored)
  return daCo(id, m)
}
const figureOf = (t: string | Spot, mirrored: boolean): [string, boolean] => (typeof t === 'string' ? [t, mirrored] : [t.edit ? editId(t.edit) : t.poseId, t.mirrored])

/* ---------- Ảnh tổng quát với người mẫu đứng sẵn ---------- */
/** Vùng ảnh nhìn thấy khi vẽ lên canvas có tỉ lệ rộng / cao này: [trái, trên, phải, dưới], điểm ảnh của ảnh tổng quát */
export const visibleArea = (photo: OverviewPhoto, ratio: number): [number, number, number, number] => vungCaCanh(toPhoto(photo), ratio)
/** Vẽ ảnh tổng quát, người mẫu ở từng chỗ và bốn góc khung vàng của chỗ đang chọn. numbers: số in trên đầu từng chỗ */
export function drawSpots(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  o: { photo: OverviewPhoto; spots: Spot[]; selected: number; firstNumber?: number; draft?: boolean; figure?: FigureStyle },
): void {
  const anh = toPhoto(o.photo)
  veTrenAnh(ctx, width, height, {
    anh,
    ds: o.spots.map(toSpot),
    chon: o.selected,
    V: vungCaCanh(anh, width / height),
    kieu: o.figure ?? 'mau',
    nhap: o.draft ?? false,
    soDau: o.firstNumber ?? 1,
  })
}
/** Ảnh tổng quát với một người, và viền kèm tên quanh vật tạo chiều sâu. Con đường thì vẽ hai mép chụm về phía xa. grow: viền đã vẽ được mấy phần, 0..1 */
export function drawObject(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  o: { photo: OverviewPhoto; spot: Spot; object: Depth | null; grow?: number; draft?: boolean },
): void {
  const anh = toPhoto(o.photo),
    V = vungCaCanh(anh, width / height),
    k = width / (V[2] - V[0]),
    u = width / 390,
    object = o.object,
    box = object?.box,
    px = (x: number) => ((x / 1000) * anh.w - V[0]) * k,
    py = (y: number) => ((y / 1000) * anh.h - V[1]) * k,
    grow = clamp(o.grow ?? 1, 0, 1),
    path = object?.kind === 'duong_dan',
    outline = () => {
      if (!object || !box) return
      const [top, left, bottom, right] = box
      if (!path) {
        const area: [number, number, number, number] = [px(left), py(top), px(right), py(bottom)]
        return khoanhVat(ctx, area, u, grow, { vom: object.kind === 'khung_trong_khung' && laVom(object.label, area) })
      }
      const far = [px(diemTu([left, top, right, bottom], 1000)), py(anh.chanTroi! * 1000)] as const
      ctx.save()
      ctx.lineCap = 'round'
      for (const [wide, color] of [
        [8, 'rgba(16,32,47,.6)'],
        [4.5, M.khung],
      ] as const)
        for (const x of [px(left), px(right)]) {
          ctx.lineWidth = wide * u
          ctx.strokeStyle = color
          ctx.beginPath()
          ctx.moveTo(x, py(bottom))
          ctx.lineTo(x + (far[0] - x) * grow * 0.86, py(bottom) + (far[1] - py(bottom)) * grow * 0.86)
          ctx.stroke()
        }
      ctx.restore()
    },
    front = object?.kind === 'tien_canh' // vật ở trước người thì viền cũng nằm trước người
  veTrenAnh(ctx, width, height, { anh, ds: [toSpot(o.spot)], chon: 0, V, nhap: o.draft ?? false, dem: false, khung: false, duoi: front ? null : outline })
  if (front) outline()
  if (!object || !box || grow < 1) return
  // Tên vật nằm trên viền, không chui xuống dưới hàng nút ở đầu và cuối hình. Vật ở xa thì nóc là thứ cần nhìn: tên lên hẳn phía trên
  const room = 62 * u,
    lift = object.kind === 'nen_xa' ? 21 * u : 0
  nhan(ctx, object.label.charAt(0).toUpperCase() + object.label.slice(1), px((box[1] + box[3]) / 2), path ? py(box[2]) - 26 * u : py(box[0]) - lift, u, {
    nen: M.khung,
    mau: M.muc,
    co: 14,
    bien: [0, room, width, height - room],
  })
}
/** Vùng chạm của một người mẫu, 0..1 theo canvas có tỉ lệ rộng / cao này */
export function spotArea(photo: OverviewPhoto, spot: Spot, ratio: number): { left: number; top: number; width: number; height: number } {
  const anh = toPhoto(photo),
    V = vungCaCanh(anh, ratio),
    b = doChup(anh, toSpot(spot)).bao,
    w = V[2] - V[0],
    h = V[3] - V[1]
  return { left: (b[0] - V[0]) / w, top: (b[1] - V[1]) / h, width: (b[2] - b[0]) / w, height: (b[3] - b[1]) / h }
}
/**
 * Điểm (x, y) trên hình, 0..1, có chạm trúng thân người hay số trên đầu không. Hộp của spotArea rộng hơn người nhiều:
 * khung cận mặt nằm lọt trong hộp đó. reach: đầu ngón tay to chừng nào, tính theo chiều rộng hình
 */
export function touchesFigure(photo: OverviewPhoto, spot: Spot, ratio: number, x: number, y: number, reach: number): boolean {
  const anh = toPhoto(photo),
    c = toSpot(spot),
    [x0, y0, x1, y1] = vungCaCanh(anh, ratio),
    w = x1 - x0,
    px = x0 + x * w,
    py = y0 + y * (y1 - y0),
    { may } = mayCuaAnh(anh, c),
    D = layDang(c.id, c.lat) as { nguoi: { L: { P: ArrayLike<number> }[] }[]; mat: { x: number; z: number }; hop: number[] },
    near = (X: number, Y: number, Z: number, up: number, r: number) => {
      const q = may(X, Y, Z)
      return Math.hypot(q[0] - px, q[1] - up - py) < r
    }
  // Số nằm trên đỉnh đầu, cách 22 và to 15 điểm trên hình rộng 390
  if (near(D.mat.x, D.hop[4]!, D.mat.z, (22 / 390) * w, (18 / 390) * w)) return true
  return D.nguoi.some((n) =>
    n.L.some(({ P }) => {
      for (let i = 0; i < P.length; i += 9) if (near(P[i]!, P[i + 1]!, P[i + 2]!, 0, reach * w)) return true
      return false
    }),
  )
}
/** Đang chọn dáng nhóm thì mỗi chỗ khác chỉ hiện một vòng tròn có số trên sàn. Điểm (x, y) có chạm vào vòng đó không */
export function touchesRing(photo: OverviewPhoto, spot: Spot, ratio: number, x: number, y: number, reach: number): boolean {
  const anh = toPhoto(photo),
    [x0, y0, x1, y1] = vungCaCanh(anh, ratio),
    w = x1 - x0,
    C = mayCuaAnh(anh, toSpot(spot)),
    q = C.may(0, 0, 0),
    r = 0.27 * C.k0 // vòng vẽ rộng 0,27 mét, dẹt còn 0,42, như veTrenAnh
  return Math.hypot((x0 + x * w - q[0]) / (r + reach * w), (y0 + y * (y1 - y0) - q[1]) / (r * 0.42 + reach * w)) < 1
}

/* ---------- Đặt người vào ảnh ---------- */
/** Luật mép chung của kéo, chụm, đổi dáng: chân ai cũng ở lại trong phần ảnh đang thấy, không ai khuất quá nửa thân */
function edgesOf(photo: OverviewPhoto, spot: Spot, ratio: number) {
  const h = photo.horizon,
    anh = toPhoto(photo),
    [, seenFrom, , seenTo] = vungCaCanh(anh, ratio),
    bottom = Math.min(photo.height, seenTo) + photo.height * 1e-6, // số lẻ lệch chừng này thì mắt không thấy
    top = Math.max(0, seenFrom),
    c = toSpot(spot),
    people = footingOf(c.id, c.lat),
    fits = (s: Spot) => {
      const { may } = mayCuaAnh(anh, toSpot(s))
      return people.every((p) => may(0, p.low, p.front)[1] <= bottom)
    },
    /** Dời ngang được từ đâu tới đâu. Nhóm rộng hơn cả tấm ảnh thì số đầu lớn hơn số sau */
    span = (s: Spot, margin: number): [number, number] => {
      const { may, f, k0 } = mayCuaAnh(anh, toSpot(s)),
        /** Điểm đứng ở đâu thì điểm này của dáng vừa chạm mép */
        reach = (X: number, Z: number, edge: number) => {
          const [px, , d] = may(X, 0, Z)
          return s.x + ((edge - px) * d * k0) / (f * photo.width)
        }
      return [
        Math.max(margin, ...people.flatMap((p) => [reach(p.left, p.front, 0), reach(p.middle, 0, 0)])),
        Math.min(1 - margin, ...people.flatMap((p) => [reach(p.right, p.front, photo.width), reach(p.middle, 0, photo.width)])),
      ]
    }
  return {
    /** Lùi khỏi mép dưới tới khi chân người đứng trước nhất còn trong ảnh. at: ở độ cao y thì người ra sao. Vừa sẵn thì giữ nguyên */
    lift(at: (y: number) => Spot, y: number): Spot {
      if (fits(at(y))) return at(y)
      // Càng gần máy chân càng xuống thấp: dò tới chỗ gần nhất còn vừa
      let far = h
      for (let near = y, i = 0; i < 20; i++) {
        const mid = (near + far) / 2
        if (fits(at(mid))) far = mid
        else near = mid
      }
      return at(far)
    },
    /** Rộng hơn cả tấm ảnh thì hai mép đổi chỗ cho nhau, vẫn kéo qua lại được */
    across: (s: Spot, margin: number) => span(s, margin).sort((a, b) => a - b) as [number, number],
    /** Lọt trọn trong hình: chân vừa bề ngang và trên mép dưới, thấy đỉnh đầu mọi người */
    holds(s: Spot): boolean {
      const [least, most] = span(s, -Infinity),
        { may } = mayCuaAnh(anh, toSpot(s))
      return least <= most && fits(s) && people.every((p) => may(0, p.high, 0)[1] >= top)
    },
  }
}
/** Đi xa thì nhỏ lại, tới gần thì to ra */
const onFloor =
  (from: Spot, h: number) =>
  (y: number): Spot =>
    y === from.y ? from : { ...from, y, scale: clamp((from.scale * (y - h)) / Math.max(0.02, from.y - h), MIN_SCALE, MAX_SCALE) }
/** Dời chỗ đứng trên mặt sàn. dx, dy là phần chiều rộng, chiều cao ảnh. ratio: tỉ lệ rộng / cao của hình đang xem. Kéo quá mép thì dừng ở mép */
export function moveSpot(photo: OverviewPhoto, from: Spot, dx: number, dy: number, ratio = photo.width / photo.height): Spot {
  const h = photo.horizon,
    edges = edgesOf(photo, from, ratio),
    close = edges.lift(onFloor(from, h), Math.max(from.y + dy, h + 0.08))
  return withWords(photo, from, { ...close, x: clamp(from.x + dx, ...edges.across(close, 0.02)) })
}
/** Đẩy vào vừa đủ. Đang nằm gọn thì không nhích chút nào */
function inside(edges: ReturnType<typeof edgesOf>, spot: Spot, at: (y: number) => Spot): Spot {
  const close = edges.lift(at, spot.y),
    x = clamp(close.x, ...edges.across(close, -Infinity))
  return Math.abs(x - close.x) < 1e-6 ? close : { ...close, x }
}
/** Vừa đổi dáng, lật người hoặc chỉnh tay chân: dáng mới chiếm chỗ khác dáng cũ, thò ra ngoài hình thì đẩy vào. from: chỗ đứng trước khi đổi */
export const keepInside = (photo: OverviewPhoto, from: Spot, to: Spot, ratio = photo.width / photo.height): Spot =>
  withWords(photo, from, inside(edgesOf(photo, to, ratio), to, onFloor(to, photo.horizon)))
/** Chụm hai ngón: to ra mà chân chạm mép dưới thì người lùi lên, hết chỗ trong hình thì thôi to */
export function pinchSpot(photo: OverviewPhoto, from: Spot, factor: number, ratio: number): Spot {
  const edges = edgesOf(photo, from, ratio),
    // Chụm là sửa cỡ, không phải bước đi: lùi lên mà cỡ giữ nguyên.
    // To tới mức lùi đâu cũng không lọt thì để yên một chỗ: cố đẩy vào là người văng lên tận chân trời
    sized = (k: number) => {
      const s = scaleSpot(from, k),
        to = inside(edges, s, (y) => ({ ...s, y }))
      return edges.holds(to) ? to : s
    }
  let k = factor
  if (factor > 1 && !edges.holds(sized(factor)))
    for (let small = 1, big = factor, i = 0; i < 16; i++) {
      const mid = (small + big) / 2
      if (edges.holds(sized(mid))) small = mid
      else big = mid
      k = small
    }
  // Người vốn đã ở ngoài mép thì vào dần theo tay: vừa nhúc nhích mà nhảy cả quãng vào là giật
  const to = sized(k),
    start = sized(1),
    rest = Math.max(0, 1 - Math.abs(Math.log(factor)) / 0.1),
    home = from.origin ?? from
  return withWords(
    photo,
    { ...from, origin: { x: home.x, y: home.y, scale: (home.scale * to.scale) / from.scale } },
    { ...to, x: to.x - (start.x - from.x) * rest, y: to.y - (start.y - from.y) * rest },
  )
}
/**
 * AI viết lời riêng cho chỗ nó đặt người: đi xa chỗ đó hơn một bước thì lời không còn đúng. So với chỗ gốc chứ không so với lần kéo ngay trước,
 * nếu không thì nhích nhiều lần ngắn là đi hết tấm ảnh mà lời vẫn còn. Cảnh cũ chưa ghi chỗ gốc thì lấy chỗ đang đứng
 */
function withWords(photo: OverviewPhoto, from: Spot, to: Spot): Spot {
  if (to.stand === null) return to
  const { x, y, scale } = from.origin ?? from
  return metersApart(photo, { ...from, x, y, scale }, to) > 0.7 ? { ...to, stand: null, camera: null, why: null, origin: undefined } : { ...to, origin: { x, y, scale } }
}
function metersApart(photo: OverviewPhoto, a: Spot, b: Spot): number {
  const p = toPhoto(photo),
    at = (s: Spot) => [((s.x - 0.5) * photo.width) / (s.scale * photo.height), mayCuaAnh(p, { ...toSpot(s), may: undefined }).D] as const,
    [ax, az] = at(a),
    [bx, bz] = at(b)
  return Math.hypot(ax - bx, az - bz)
}
export const scaleSpot = (from: Spot, factor: number): Spot => ({ ...from, scale: clamp(from.scale * factor, MIN_SCALE, MAX_SCALE) })
export function mirrorSpot(s: Spot): Spot {
  const side: Record<Side, Side> = { trai: 'phai', phai: 'trai', giua: 'giua' }
  const frame = s.shot?.frame && { ...s.shot.frame, faceX: 1 - s.shot.frame.faceX }
  return { ...s, mirrored: !s.mirrored, side: s.side && side[s.side], ...(frame ? { shot: { ...s.shot, frame } } : {}) }
}
/** Đặt người ở cột nào của khung. Khung đã tự kéo thì dời ngang chính khung đó */
export const setSide = (s: Spot, side: Side): Spot => ({
  ...s,
  side,
  ...(s.shot?.frame ? { shot: { ...s.shot, frame: { ...s.shot.frame, faceX: { trai: 1 / 3, giua: 1 / 2, phai: 2 / 3 }[side] } } } : {}),
})
/** Đổi dáng tại chỗ. Lời AI viết riêng cho dáng cũ và những gì đã chỉnh trên dáng cũ thì bỏ, chỗ cần dọn thì giữ */
export function changePose(s: Spot, poseId: string): Spot {
  const props = poseById(poseId)?.props ?? [],
    // Ghế, tường không dời ra trước nền được: dáng phải có chúng thì thôi tách khỏi nền
    fixed = props.length > 0 && !props.includes('khong') && !props.includes('loi_di')
  return { ...s, poseId, mirrored: false, side: null, stand: null, camera: null, why: null, origin: undefined, edit: null, shot: null, ...(fixed && s.depth?.kind === 'tach_nen' ? { depth: null } : {}) }
}
/** Đổi khung bao AI trả về thành chỗ đứng: dò tới khi người mẫu 3D vừa khít khung */
export function fitToBox(photo: OverviewPhoto, spot: Spot, box: Box): Spot {
  const c = datTheoHop(toPhoto(photo), toSpot(spot), box)
  return { ...spot, x: c.x, y: c.y, scale: c.s }
}
/** Cỡ người so với cỡ đúng nếu đứng trên mặt sàn. 1 là khớp, dưới 1 là nhỏ quá, 0 là chân nằm trên đường chân trời */
export function floorMatch(photo: OverviewPhoto, spot: Spot): number {
  const right = coTheoSan(toPhoto(photo), spot.y)
  return right > 0.02 ? spot.scale / right : 0
}
/** Lệch dưới 28% thì chỉnh về cỡ đúng theo mặt sàn. Lệch hơn thì giữ, vì có thể đang đứng trên bậc cao; lệch quá nhiều thì đánh dấu để nhắc người dùng xem lại */
export function snapToFloor(photo: OverviewPhoto, spot: Spot): { spot: Spot; doubtful: boolean } {
  const k = floorMatch(photo, spot)
  if (k > 0.78 && k < 1.28) return { spot: { ...spot, scale: spot.scale / k }, doubtful: false }
  return { spot, doubtful: k < 0.6 || k > 1.75 }
}
/** Tiêu cự của tấm ảnh chia cho chiều cao tấm ảnh: máy ngửa thêm một chút thì mọi thứ tụt xuống chừng này lần chiều cao ảnh */
export const focalShare = ({ width, height, focal35 }: Pick<OverviewPhoto, 'width' | 'height' | 'focal35'>): number =>
  mayCuaAnh({ id: '', hinh: null as never, w: width, h: height, focal35 }, { id: '', x: 0.5, y: 1, s: 1, lat: false, ben: null }).f / height
/** Ba chỗ dùng được ở mọi nơi, khi không có AI. poseIds: thay bằng dáng khác, tối đa ba */
export const defaultSpots = (people: People, photo: OverviewPhoto, poseIds?: string[]): Spot[] =>
  choMacDinh(people, toPhoto(photo), poseIds).map((c) => ({
    poseId: c.id,
    x: c.x,
    y: c.y,
    scale: c.s,
    mirrored: false,
    side: null,
    light: 'deu',
    stand: null,
    camera: null,
    why: null,
    clean: [],
  }))

/* ---------- Hai bài chỉ ---------- */
const step = (b: { loai: string; ten?: string; chu?: string; phu?: string; dong?: string[]; dai: number; ms: number }): LessonStep => ({
  kind: b.loai,
  part: b.ten ?? null,
  lines: b.dong ?? [b.chu ?? ''],
  note: b.phu ?? null,
  seconds: b.dai,
  holdMs: b.ms,
})
/** Giấy nháp để vẽ thử. Xong là trả bộ nhớ ngay, iPhone không tự dọn kịp */
function onScratch(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): void {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const x = c.getContext('2d')
  if (x) draw(x)
  c.width = c.height = 0
}
/** Bài cho người mẫu: từ đứng thẳng đơ, từng phần chuyển vào dáng */
export function poseLesson(spot: Spot): Lesson {
  const bai = soanDang(toSpot(spot)),
    last = bai.buoc.length - 1,
    // Bộ máy tự làm trước phần chuyển dáng, còn thiếu hình mở đầu của mỗi bước và hình cuối bài
    warm = createWarmer<FigureStyle>(
      (i): Frame[] => (i >= last ? [] : i + 1 === last ? [[last, 0], [last, 99]] : [[i + 1, 0]]),
      ([i, s], w, h, o) => onScratch(w, h, (x) => bai.ve(x, w, h, { i, s, goc: o.angle ?? 0, kieu: o.figure ?? 'mau', u: w / 390 })),
    )
  return {
    kind: 'pose',
    title: bai.d.title,
    steps: bai.buoc.map(step),
    angle: 0,
    canRotate: () => true,
    clampAngle: (a) => a,
    draw: (ctx, width, height, o) =>
      bai.ve(ctx, width, height, { i: o.step, s: o.time, goc: o.angle ?? 0, kieu: o.figure ?? 'mau', nhap: o.draft ?? false, u: width / 390 }),
    prepare: (i, width, height, o) =>
      warm(i, width, height, o) || bai.chuan(i, { w: width, h: height, goc: o.angle ?? 0, kieu: o.figure ?? 'mau', u: width / 390 }),
  }
}
/** Bài cho người chụp: đừng làm gì, đứng đâu, cầm máy sao, zoom mấy, canh vạch nào, bấm lúc nào */
export function shootLesson(photo: OverviewPhoto, spot: Spot): ShootLesson {
  const bai = soanChup(toPhoto(photo), toSpot(spot)),
    Q = bai.Q,
    g = Q.d.photo,
    warm = createWarmer<FigureStyle>(
      (i): Frame[] => (i + 1 < bai.buoc.length ? [[i + 1, 0], [i + 1, 99]] : []),
      ([i, s], w, h, o) => onScratch(w, h, (x) => veBuoc(x, w, h, bai, { i, s, goc: o.angle ?? 34, kieu: o.figure ?? 'mau' })),
    )
  return {
    kind: 'shoot',
    title: bai.ten,
    steps: bai.buoc.map(step),
    angle: 34,
    canRotate: (i) => coDongTay(bai, i),
    clampAngle: (a) => clamp(a, -70, 70),
    draw: (ctx, width, height, o) =>
      veBuoc(ctx, width, height, bai, {
        i: o.step,
        s: o.time,
        goc: o.angle ?? 34,
        kieu: o.figure ?? 'mau',
        luoi: o.grid ?? true,
        chu: o.labels ?? true,
        nhap: o.draft ?? false,
      }),
    prepare: warm,
    facts: {
      compositionId: bai.ma,
      framing: g.framing,
      orientation: g.orientation,
      zoom: g.zoom,
      cameraHeight: Q.cao,
      side: Q.ben,
      move: Q.di.huong,
      steps: Q.di.buoc,
      meters: Q.can.m,
      tooClose: Q.can.gan,
      outside: Q.thieu,
      depth: Q.sau?.loai ?? null,
      background: Q.sau?.phong ?? 1,
      centered: !!Q.sau?.K.rieng,
      frame: { x: Q.khung.x, y: Q.khung.y, width: Q.khung.w, height: Q.khung.h },
    },
  }
}
/** Tấm ảnh sẽ ra sao khi chụp đúng. grid: thêm lưới một phần ba. marks: thêm vạch canh và dấu tích, chỉ dùng ở thẻ bố cục */
export function drawResult(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  photo: OverviewPhoto,
  spot: Spot,
  o: { grid?: boolean; marks?: boolean } = {},
): void {
  const bai = soanChup(toPhoto(photo), toSpot(spot))
  veBuoc(ctx, width, height, bai, { i: bai.buoc.length - 1, chu: false, gon: true, luoi: o.grid ?? false, dau: o.marks ?? false })
}
/** Hình "đừng làm" cỡ nhỏ, đi cặp với drawResult */
export function drawMistake(ctx: CanvasRenderingContext2D, width: number, height: number, photo: OverviewPhoto, spot: Spot): void {
  veBuoc(ctx, width, height, soanChup(toPhoto(photo), toSpot(spot)), { i: 0, chu: false, gon: true })
}
/** Hình nhỏ của một dáng cho thư viện, nền trong */
export function drawPoseThumb(ctx: CanvasRenderingContext2D, width: number, height: number, target: string | Spot, mirrored = false): void {
  const [id, lat] = figureOf(target, mirrored)
  veDang(ctx, width, height, { id, lat, tho: 1.8, nen: false, net2: 2, le: [0.07, 0.06], u: width / 230 })
}
/** App tự đặt người ở cột nào khi side là null */
export function autoSide(spot: Spot): Side {
  const c = toSpot(spot),
    p = theoId[c.id]
  if (!p) throw new Error(`Không có dáng ${spot.poseId}`)
  return benHop(p, c)
}

/* ---------- Chỉnh ngay trên hình ---------- */
const lifted = (v: 'cham' | 'keo' | null) => (v === 'cham' ? 'tap' : v === 'keo' ? 'drag' : null)
/** Hai khung xương có cùng một hình không. Lật qua lật lại hay lưu rồi đọc lại thì số lẻ phía sau có thể lệch */
function sameShape(a: unknown, b: unknown): boolean {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-6
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return (a ?? null) === (b ?? null)
  const [p, q] = [a as Record<string, unknown>, b as Record<string, unknown>]
  return [...new Set([...Object.keys(p), ...Object.keys(q)])].every((k) => sameShape(p[k], q[k]))
}
/** Mở sân chỉnh dáng cho một chỗ. Sân giữ trạng thái riêng, chỗ đứng gốc không đổi tới khi gọi result() */
export function editPose(photo: OverviewPhoto, spot: Spot): PoseEditor {
  const E = moChinh({ anh: toPhoto(photo), cho: toSpot(spot) }),
    S = E.S,
    // Dáng app gợi ý. Bộ máy có daChinh(), nhưng hàm đó chỉ hỏi câu chữ có phải đổi không: bỏ qua khuỷu, bàn tay, xoay nhẹ
    plain = moChinh({ anh: toPhoto(photo), cho: toSpot({ ...spot, poseId: spot.edit?.basePoseId ?? spot.poseId, mirrored: E.latGoc, edit: null }) }).ketQua().nguoi
  return {
    resize: E.doCo,
    tick: E.nhip,
    draw: (ctx, w, h, o = {}) => E.ve(ctx, w, h, { nhap: o.draft, kieuAo: o.figure }),
    grab: (x, y) => void E.bat(x, y),
    drag: E.toi,
    release: () => lifted(E.tha()),
    cancel: E.bo,
    pinchStart: E.batChum,
    pinch: E.chum,
    pinchEnd: E.thaChum,
    undo: () => void E.lui(),
    redo: () => void E.tien(),
    reset: E.veGoc,
    mirror: E.lat,
    pick: E.chonPhan,
    applyPreset: E.apKieu,
    turnStart: E.batXoay,
    turn: E.xoay,
    turnEnd: E.thaXoay,
    setView: (v) => E.doiKieu(v === 'orbit' ? '3d' : 'anh'),
    keepAngle: E.layHuong,
    spread: E.sat,
    result() {
      const { tu, model, ...figure } = E.ketQua()
      return { basePoseId: tu, model, figure: JSON.parse(JSON.stringify(figure)) as Figure }
    },
    get canUndo() {
      return S.lui.length > 0
    },
    get canRedo() {
      return S.toi.length > 0
    },
    get changed() {
      return !sameShape(S.nguoi, plain)
    },
    get busy() {
      return E.dangKeo() !== null
    },
    get label() {
      return S.nhan
    },
    get part() {
      return E.nhomPhan()
    },
    get presets() {
      return E.kieuDang().map((k) => ({ id: k.id, title: k.ten, active: k.dang, bothArms: k.haiTay }))
    },
    get turnLabel() {
      return E.tenXoay()
    },
    get view() {
      return S.kieu === '3d' ? 'orbit' : 'photo'
    },
    get person() {
      return S.ai
    },
    get people() {
      return S.nguoi.length
    },
    baseMirrored: E.latGoc,
    get sentence() {
      return E.cauDangNoi()
    },
    get unstable() {
      return E.deNga()
    },
  }
}
/** Chỗ đứng sau khi chỉnh dáng. Dáng không khác gợi ý thì trả về không có edit */
export const applyPoseEdit = (spot: Spot, editor: PoseEditor): Spot =>
  editor.changed ? { ...spot, mirrored: false, edit: editor.result() } : { ...spot, mirrored: editor.baseMirrored, edit: null }

/** Bấm zoom mấy ở chỗ này: số người dùng chọn, không chọn thì số bộ máy tự lấy */
export const zoomOf = (photo: OverviewPhoto, spot: Spot): Zoom => doChup(toPhoto(photo), toSpot(spot)).d.photo.zoom
/** Mở sân chỉnh cách chụp cho một chỗ */
export function editShot(photo: OverviewPhoto, spot: Spot): ShotEditor {
  const E = moChinhChup({ anh: toPhoto(photo), cho: toSpot(spot) }),
    // Khuôn của bộ máy không khai hai ô này: phần người dùng đã chỉnh, cột người đứng
    S = E.S as typeof E.S & { may: MayRieng; ben: Side | null },
    far = spot.depth?.kind === 'nen_xa',
    now = () => JSON.stringify([S.may, S.ben]),
    /** Vật ở xa cao quá thì bộ máy tự để 1x cho thấy trọn nó. Người dùng cũng chọn 1x thì là không đổi gì, không phải bỏ bài đó */
    setZoom = (z: Zoom) => {
      E.datZoom(z)
      if (!far || z !== '1x' || S.may.khung) return
      const { zoom: _, ...rest } = S.may,
        chosen = S.may
      S.may = rest
      if (E.dangChon().zoom !== z) S.may = chosen
      if (S.lui.at(-1) === now()) S.lui.pop()
    },
    /** Kéo nền lại gần là lùi xa rồi bấm 2x, 3x. Khung tự kéo mà chưa ai chọn zoom thì bộ máy lấy zoom khác, nhích khung một chút là mất cả bài */
    keepZoom = <T,>(move: () => T): T => {
      const { zoom } = E.dangChon(),
        r = move()
      if (far && S.may.khung && !S.may.zoom && zoom !== '1x') S.may.zoom = zoom
      return r
    }
  return {
    resize: E.doCo,
    tick: E.nhip,
    draw: (ctx, w, h, o = {}) => E.ve(ctx, w, h, { nhap: o.draft, kieuAo: o.figure }),
    grab: (x, y) => void E.bat(x, y),
    drag: (x, y) => keepZoom(() => E.toi(x, y)),
    release: () => lifted(E.tha()),
    cancel: E.bo,
    pinchStart: E.batChum,
    pinch: (k, dx, dy) => keepZoom(() => E.chum(k, dx, dy)),
    pinchEnd: E.thaChum,
    undo: E.lui,
    redo: E.tien,
    reset: E.veGoc,
    setView: (v) => E.doiKieu(v === 'place' ? 'dung' : 'khung'),
    setFraming: E.datCo,
    setSide: E.datBen,
    setOrientation: E.datHuong,
    setZoom,
    setCameraHeight: E.datCao,
    walk: E.buoc,
    result() {
      const r = E.ketQua()
      return { shot: fromShot(r.may), side: r.ben }
    },
    get canUndo() {
      return S.lui.length > 0
    },
    get canRedo() {
      return S.toi.length > 0
    },
    get changed() {
      const { may, ben } = E.ketQua()
      return may !== null || (ben !== null && ben !== autoSide(spot))
    },
    get busy() {
      return E.dangKeo() !== null
    },
    get label() {
      return S.nhac
    },
    get view() {
      return S.kieu === 'dung' ? 'place' : 'frame'
    },
    get now() {
      const c = E.dangChon()
      return { framing: c.co, orientation: c.huong, zoom: c.zoom, cameraHeight: c.cao, side: c.ben }
    },
    get summary() {
      const t = E.tomTat()
      return { stand: t.dung, meters: t.xa, steps: t.buoc, zoom: t.zoom, align: t.canh, tooClose: t.gan, outside: t.thieu, cropped: t.cat, title: t.ten }
    },
  }
}
export const applyShotEdit = (spot: Spot, editor: ShotEditor): Spot => ({ ...spot, ...editor.result() })

/* ---------- Chín bố cục ---------- */
export const compositions: readonly Composition[] = Object.entries(BO_CUC).map(([id, b]) => {
  const [poseId, scene, X, D] = b.mau,
    c = choMau(X, D, poseId)
  return { id, title: b.ten, dont: b.dung[1], dontWhy: b.dung[2], sample: { poseId, scene, x: c.x, y: c.y, scale: c.s } }
})
/** Dáng ở chỗ này thuộc bố cục nào trong chín bố cục. Chưa tính phần người dùng tự chỉnh cách chụp (shot) */
export function compositionFor(spot: Spot): Composition {
  const c = toSpot(spot),
    p = theoId[c.id]
  if (!p) throw new Error(`Không có dáng ${spot.poseId}`)
  // bo-cuc.d.ts nằm trong thư mục khóa và chưa khai báo hàm này
  const { chonBoCuc } = boCuc as unknown as { chonBoCuc: (pose: Pose, cho: ChoMay) => string },
    id = chonBoCuc(p, c)
  return compositions.find((q) => q.id === id)!
}
