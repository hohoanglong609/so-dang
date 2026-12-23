// Đọc câu trả lời của AI. Không tin ngay: chỗ nào sai thì bỏ chỗ đó, giữ lại phần dùng được.
import { z } from 'zod'
import { autoSide, fitToBox, snapToFloor, type Box, type CleanItem, type Light, type OverviewPhoto, type People, type Place, type Pose, type Spot } from '../ve'
import { perPhoto } from './prompt'

export interface AiShot {
  poseId: string
  /** Chỉ số tấm ảnh, bắt đầu từ 0 */
  photo: number
  box: Box
  mirrored: boolean
  light: Light
  stand: string | null
  camera: string | null
  why: string | null
  clean: CleanItem[]
}
export interface AiScene {
  title: string
  summary: string
  place: Place | null
  warning: string
  /** Đường ngang tầm mắt của từng tấm, 0..1 */
  horizons: number[]
  shots: AiShot[]
  /** Vì sao bỏ từng chỗ, để ghi vào Kiểm tra máy và trang chấm */
  dropped: string[]
}
export type ReadResult = { ok: true; scene: AiScene } | { ok: false; errors: string[] }

const PLACES = ['cafe', 'duong_pho', 'thien_nhien', 'bien', 'kien_truc', 'trong_nha'] as const
const LIGHTS = ['trai', 'phai', 'truoc', 'sau', 'deu'] as const
const Result = z.object({
  scene: z.object({ title: z.string(), summary: z.string(), place: z.string(), warning: z.string() }).partial().catch({}),
  photos: z.array(z.object({ photo: z.coerce.number(), horizon: z.coerce.number() })).catch([]),
  shots: z.array(z.record(z.string(), z.unknown())),
})
const short = (v: unknown, max: number): string | null => {
  const t = typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : ''
  return t && t.length <= max ? t : t ? t.slice(0, max).replace(/\s\S*$/, '') : null
}
export const hasLeftRight = (t: string): boolean => /(^|[^\p{L}])(trái|phải)([^\p{L}]|$)/iu.test(t)

// Khoảng cách do app tính. AI mà nói lùi, tiến hay số bước thì dễ trái với bài chỉ, nên bỏ câu đó
const DISTANCE = /(^|[^\p{L}])(lùi|tiến)([^\p{L}]|$)|\d+\s*(bước|mét|m)([^\p{L}]|$)/iu

function readBox(v: unknown, minHeight: number, minWidth: number): Box | null {
  if (!Array.isArray(v) || v.length !== 4) return null
  const n = v.map(Number)
  if (n.some((q) => !Number.isFinite(q) || q < -40 || q > 1040)) return null
  const [a, b, c, d] = n.map((q) => Math.max(0, Math.min(1000, q))) as Box
  return c - a >= minHeight && d - b >= minWidth ? [a, b, c, d] : null
}
/** Phần giao nhau so với khung nhỏ hơn, 0..1 */
function overlap(a: Box, b: Box): number {
  const h = Math.min(a[2], b[2]) - Math.max(a[0], b[0]),
    w = Math.min(a[3], b[3]) - Math.max(a[1], b[1]),
    s = (q: Box) => (q[2] - q[0]) * (q[3] - q[1])
  return h > 0 && w > 0 ? (h * w) / Math.min(s(a), s(b)) : 0
}

export function readResult(raw: string, ctx: { photoCount: number; people: People; poses: readonly Pose[] }): ReadResult {
  let json: unknown
  try {
    json = JSON.parse(raw.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, ''))
  } catch {
    return { ok: false, errors: ['Không phải JSON'] }
  }
  const parsed = Result.safeParse(json)
  if (!parsed.success) return { ok: false, errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`) }
  const { scene, photos, shots } = parsed.data,
    kept: AiShot[] = [],
    dropped: string[] = []
  shots.forEach((s, i) => {
    const no = (why: string) => void dropped.push(`Chỗ ${i + 1}: ${why}`),
      pose = ctx.poses.find((p) => p.id === s.pose_id),
      photo = Number(s.photo) - 1,
      box = readBox(s.box_2d, 80, 20)
    if (!pose) return no(`không có dáng ${String(s.pose_id)}`)
    if (pose.people !== ctx.people) return no('dáng sai số người')
    if (!Number.isInteger(photo) || photo < 0 || photo >= ctx.photoCount) return no(`không có tấm ${String(s.photo)}`)
    if (!box) return no('khung bao sai')
    if (kept.some((k) => k.poseId === pose.id)) return no('trùng dáng')
    const same = kept.filter((k) => k.photo === photo)
    if (same.length >= perPhoto(ctx.photoCount)) return no(`tấm ${photo + 1} đã đủ chỗ`)
    if (same.some((k) => overlap(k.box, box) > 0.45)) return no('đè lên chỗ khác')
    const stand = short(s.stand, 60),
      camera = short(s.camera, 60),
      // Dáng nhìn sang bên: người đứng cột trái là đang nhìn sang phải, và ngược lại
      looks = { trai: 'phai', phai: 'trai', giua: 'may' }[autoSide(blank(pose.id))]
    kept.push({
      poseId: pose.id,
      photo,
      box,
      mirrored: looks !== 'may' && (s.facing === 'trai' || s.facing === 'phai') && s.facing !== looks,
      light: LIGHTS.find((l) => l === s.light) ?? 'deu',
      stand: stand && !hasLeftRight(stand) ? stand : null,
      camera: camera && !DISTANCE.test(camera) ? camera : null,
      why: short(s.why, 90),
      clean: (Array.isArray(s.clean) ? s.clean : []).slice(0, 2).flatMap((c: { label?: unknown; box_2d?: unknown } | null) => {
        const label = short(c?.label, 24),
          b = readBox(c?.box_2d, 5, 5)
        return label && b ? [{ label, box: b }] : []
      }),
    })
  })
  if (!kept.length) return { ok: false, errors: dropped.length ? dropped : ['Không có chỗ nào'] }
  return {
    ok: true,
    scene: {
      title: short(scene.title, 24) ?? 'Cảnh mới',
      summary: short(scene.summary, 160) ?? '',
      place: PLACES.find((p) => p === scene.place) ?? null,
      warning: short(scene.warning, 160) ?? '',
      horizons: Array.from({ length: ctx.photoCount }, (_, i) => {
        const h = photos.find((p) => p.photo === i + 1)?.horizon
        // Người dùng được dặn cầm máy thẳng nên đường này gần giữa ảnh. Số lệch xa là AI đoán sai
        return h !== undefined && h >= 380 && h <= 620 ? h / 1000 : 0.5
      }),
      shots: kept,
      dropped,
    },
  }
}
const blank = (poseId: string): Spot => ({ poseId, x: 0.5, y: 0.85, scale: 0.23, mirrored: false, side: null, light: 'deu', stand: null, camera: null, why: null, clean: [] })

/** Đổi một chỗ AI trả về thành chỗ đứng 3D. Phải dựng người mẫu nên mất 0,1 đến 0,4 giây: làm từng chỗ một, giữa hai chỗ nhường cho màn hình vẽ */
export function placeShot(shot: AiShot, photo: OverviewPhoto): { spot: Spot; doubtful: boolean } {
  const { poseId, mirrored, light, stand, camera, why, clean } = shot
  return snapToFloor(photo, fitToBox(photo, { ...blank(poseId), mirrored, light, stand, camera, why, clean }, shot.box))
}
