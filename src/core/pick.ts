// Gợi ý không cần AI: chọn ba dáng hợp chỗ, rồi đặt vào ảnh cho đủ ba chỗ đứng. Luật chấm điểm ở SPEC mục 7.
import { defaultSpots, keepInside, poseById, type Depth, type Framing, type OverviewPhoto, type People, type Place, type Pose, type Prop, type Spot } from '../ve'
import type { CustomPose, PoseState } from '../data/types'
import { standsFree } from './scene-text'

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

/** Tối đa ba dáng: tốt nhất của từng cỡ khung, thiếu cỡ nào thì bù bằng dáng cao điểm kế tiếp. "Không có gì" để dựa thì hết dáng đứng tự do mới tới dáng cần đồ */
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
    bySize = (list: Pose[]) => {
      const best = SIZES.flatMap((size) => list.find((p) => p.photo.framing === size) ?? [])
      return [...best, ...list.filter((p) => !best.includes(p))]
    }
  return (q.prop === 'khong' ? [...bySize(ranked.filter(standsFree)), ...bySize(ranked.filter((p) => !standsFree(p)))] : bySize(ranked)).slice(0, ENOUGH)
}

/** Cách tạo chiều sâu duy nhất không cần biết trong ảnh có vật gì. Toàn thân thì thôi, để còn thấy cảnh. Ghế, tường thì không dời người ra trước được */
const depthFor = (pose: Pose): { depth?: Depth } =>
  (pose.photo.framing === 'nua_nguoi' || pose.photo.framing === 'can_mat') && standsFree(pose) ? { depth: { kind: 'tach_nen', label: 'nền phía sau', box: null } } : {}

/**
 * Giữ nguyên các chỗ đã có, bù cho đủ count, tấm nào ít chỗ nhất thì bù trước. Chỗ bù lấy hướng sáng AI đã thấy trên chính tấm đó.
 * ratio: tỉ lệ rộng / cao của khung hình lớn. Không nói thì tính như thấy trọn tấm ảnh
 */
export function fillShots(valid: PlacedSpot[], picks: Pose[], photos: OverviewPhoto[], people: People, count = ENOUGH, ratio?: number): PlacedSpot[] {
  const out = [...valid],
    used = valid.map((v) => v.spot.poseId),
    // Dáng được chọn trước, thiếu thì lấy ba dáng hợp mọi nơi của bộ máy: cộng lại luôn đủ để bù
    ids = [...new Set([...picks.filter((p) => p.people === people).map((p) => p.id), ...defaultSpots(people, photos[0]!).map((s) => s.poseId)])].filter((id) => !used.includes(id)),
    on = (photo: number) => out.filter((v) => v.photo === photo)
  for (const id of ids) {
    if (out.length >= count) break
    // Tấm ít chỗ nhất trước, nên cảnh nhiều tấm không tấm nào quá hai chỗ
    const photo = photos.reduce((best, _, i) => (on(i).length < on(best).length ? i : best), 0),
      // Bộ máy có ba vị trí cố định: giữa, trái, phải. Lấy vị trí cách xa người đã đứng sẵn nhất, bằng nhau thì theo thứ tự đó
      room = (s: Spot) => Math.round(100 * Math.min(1, ...on(photo).map((v) => Math.abs(v.spot.x - s.x)))),
      at = defaultSpots(people, photos[photo]!, [id, id, id]).reduce((best, s) => (room(s) > room(best) ? s : best)),
      // Vị trí cố định không biết dáng nào duỗi chân, nhóm nào đứng rộng
      spot = keepInside(photos[photo]!, at, at, ratio),
      seen = valid.find((v) => v.photo === photo)?.spot
    out.push({ spot: { ...spot, ...depthFor(poseById(id)!), light: seen?.light ?? spot.light, ...(seen?.sun ? { sun: seen.sun } : {}) }, photo, doubtful: false })
  }
  return out
}
