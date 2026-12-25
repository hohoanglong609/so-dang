// Gợi ý không cần AI: chọn ba dáng hợp chỗ, rồi đặt vào ảnh cho đủ ba chỗ đứng. Luật chấm điểm ở SPEC mục 7.
import { defaultSpots, poseById, type Depth, type Framing, type OverviewPhoto, type People, type Place, type Pose, type Prop, type Spot } from '../ve'
import type { CustomPose, PoseState } from '../data/types'
import { standsFree } from './scene-text'
import { tiltAt } from './tilt'

export interface PickQuery {
  people: People
  place?: Place
  prop?: Prop
}
export interface PlacedSpot {
  spot: Spot
  photo: number
  doubtful: boolean
}
const DAY = 24 * 3_600_000
const SIZES: Framing[] = ['toan_than', 'nua_nguoi', 'can_mat']
export const ENOUGH = 3

/** Đã chụp trong 24 giờ qua */
export const shotLately = (s: PoseState | undefined, now: number): boolean => !!s?.shotAt && now - Date.parse(s.shotAt) < DAY

/** Tối đa ba dáng: tốt nhất của từng cỡ khung, thiếu cỡ nào thì bù bằng dáng cao điểm kế tiếp */
export function pickPoses(poses: readonly Pose[], q: PickQuery, states: PoseState[], now: number, skip: string[] = []): Pose[] {
  const known = new Map(states.map((s) => [s.poseId, s])),
    score = (p: Pose) => {
      const s = known.get(p.id)
      return (
        (q.prop && p.props.includes(q.prop) ? 3 : 0) +
        (p.scenes.includes('moi_noi') || (q.place && p.scenes.includes(q.place)) ? 2 : 0) +
        (s?.favorite ? 1 : 0) -
        (shotLately(s, now) ? 3 : 0)
      )
    },
    ranked = poses
      .filter((p) => p.people === q.people && !skip.includes(p.id) && !(p as Partial<CustomPose>).deletedAt)
      .map((pose) => ({ pose, points: score(pose) }))
      .sort((a, b) => b.points - a.points || (a.pose.id < b.pose.id ? -1 : 1))
      .map((r) => r.pose),
    best = SIZES.flatMap((size) => ranked.find((p) => p.photo.framing === size) ?? [])
  return [...best, ...ranked.filter((p) => !best.includes(p))].slice(0, ENOUGH)
}

/** Máy ngửa quá chừng này độ là người chụp đang muốn lấy một thứ cao như tòa nhà, hàng cây. Lệch ít hơn thì chỉ là cầm không thẳng tay */
const AIMED_UP = 7
const looksUp = (photo: OverviewPhoto): boolean => tiltAt(photo) > AIMED_UP
/** Dáng đủ chỗ cho cả người lẫn thứ cao phía sau */
const fitsTall = (pose: Pose): boolean => pose.photo.framing === 'toan_than' && pose.photo.orientation === 'doc'

/** Hai cách tạo chiều sâu không cần biết trong ảnh có vật gì: giữ trọn thứ cao phía sau, và tách người khỏi nền. Toàn thân ở tấm chụp thẳng thì thôi, để còn thấy cảnh. Ghế, tường thì không dời người ra trước được */
function depthFor(pose: Pose, photo: OverviewPhoto): { depth?: Depth } {
  if (looksUp(photo) && fitsTall(pose)) return { depth: { kind: 'nen_xa', label: 'cảnh phía sau', box: [30, 120, Math.round(photo.horizon * 1000) + 10, 880] } }
  const near = pose.photo.framing === 'nua_nguoi' || pose.photo.framing === 'can_mat'
  return near && standsFree(pose) ? { depth: { kind: 'tach_nen', label: 'nền phía sau', box: null } } : {}
}

/** Giữ nguyên các chỗ đã có, bù cho đủ count, tấm nào ít chỗ nhất thì bù trước. Chỗ bù lấy hướng sáng AI đã thấy trên chính tấm đó */
export function fillShots(valid: PlacedSpot[], picks: Pose[], photos: OverviewPhoto[], people: People, count = ENOUGH): PlacedSpot[] {
  const out = [...valid],
    used = valid.map((v) => v.spot.poseId),
    // Dáng được chọn trước, thiếu thì lấy ba dáng hợp mọi nơi của bộ máy: cộng lại luôn đủ để bù
    ids = [...new Set([...picks.filter((p) => p.people === people).map((p) => p.id), ...defaultSpots(people, photos[0]!).map((s) => s.poseId)])].filter((id) => !used.includes(id)),
    on = (photo: number) => out.filter((v) => v.photo === photo)
  for (const id of ids) {
    if (out.length >= count) break
    const pose = poseById(id)!,
      // Tấm ít chỗ nhất trước, nên cảnh nhiều tấm không tấm nào quá hai chỗ. Bằng nhau thì toàn thân vào tấm ngửa máy, dáng chụp gần vào tấm chụp thẳng
      rank = (i: number) => 2 * on(i).length + (looksUp(photos[i]!) === fitsTall(pose) ? 0 : 1),
      photo = photos.reduce((best, _, i) => (rank(i) < rank(best) ? i : best), 0),
      // Bộ máy có ba vị trí cố định: giữa, trái, phải. Lấy vị trí cách xa người đã đứng sẵn nhất, bằng nhau thì theo thứ tự đó
      room = (s: Spot) => Math.round(100 * Math.min(1, ...on(photo).map((v) => Math.abs(v.spot.x - s.x)))),
      spot = defaultSpots(people, photos[photo]!, [id, id, id]).reduce((best, s) => (room(s) > room(best) ? s : best)),
      seen = valid.find((v) => v.photo === photo)?.spot
    out.push({ spot: { ...spot, ...depthFor(pose, photos[photo]!), light: seen?.light ?? spot.light, ...(seen?.sun ? { sun: seen.sun } : {}) }, photo, doubtful: false })
  }
  return out
}
