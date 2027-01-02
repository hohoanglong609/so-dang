// Khuôn dữ liệu lưu trong máy. Thời gian là chuỗi ISO 8601. id là UUID tạo ở máy.
// 32 dáng gốc nằm sẵn trong bộ máy vẽ (src/ve), không chép vào cơ sở dữ liệu.
import { z } from 'zod'
import type { FailReason } from '../ai/analyze'
import { compositions, poses } from '../ve'
import type { CameraHeight, DepthKind, Figure, People, Place, Pose, Prop, Spot } from '../ve'

export interface ScenePhoto {
  id: string
  /** JPEG đứng đúng chiều, cạnh dài tối đa 2048 px, đã bỏ EXIF */
  blob: Blob
  width: number
  height: number
  focal35: number
  horizon: number
}
/** edit và shot của Spot là phần người dùng đã chỉnh trên hình, lưu nguyên theo chỗ này */
export interface SceneShot extends Spot {
  id: string
  /** Chỉ số tấm ảnh, bắt đầu từ 0 */
  photo: number
  /** Cỡ người AI đặt lệch nhiều so với mặt sàn, nhắc người dùng xem lại */
  doubtful: boolean
  /** Người dùng đã dời, đổi hoặc chỉnh chỗ này: gợi ý mới không được thay */
  mine?: boolean
  /** Người dùng chọn chụp thường. Bỏ trống là đang dùng cách tạo chiều sâu ở depth, nếu chỗ này có */
  depthOff?: boolean
  /** Chụp xong lúc nào */
  doneAt?: string
  resultImageId?: string
}
export interface Scene {
  id: string
  title: string
  people: People
  note?: string
  place?: Place
  summary?: string
  warning?: string
  source: 'ai' | 'quy_tac' | 'mau'
  /** Vì sao cảnh này chưa có gợi ý của AI */
  reason?: FailReason
  /** Cảnh không có AI: món đồ để dựa người dùng đã chọn */
  prop?: Prop
  /** Gợi ý của AI về lúc người dùng đã vào cảnh: nằm chờ, họ chịu xem mới thay các chỗ đang có */
  offer?: AiOffer
  /** Đã nói không với gợi ý đang chờ: thôi mời, lúc nào muốn thì vẫn xem được */
  offerHidden?: boolean
  photos: ScenePhoto[]
  shots: SceneShot[]
  createdAt: string
  updatedAt: string
  deletedAt?: string
}
export interface AiOffer extends Pick<Scene, 'title' | 'summary' | 'warning' | 'place'> {
  horizons: number[]
  shots: SceneShot[]
}
/** Một dòng trong "Cảnh gần đây": đủ để vẽ danh sách mà không phải đọc ảnh gốc của cảnh */
export interface SceneCard {
  id: string
  title: string
  /** Mấy tấm ảnh, mấy chỗ đứng, chụp xong mấy chỗ */
  photos: number
  total: number
  done: number
  createdAt: string
  /** null: không thu nhỏ được */
  thumb: Blob | null
}
/** Dáng người dùng tự thêm: chữ và ảnh của họ, hình 3D mượn của một dáng gốc hoặc do họ tự chỉnh */
export interface CustomPose extends Pose {
  basePoseId: string
  /** Khung xương đã chỉnh trên dáng gốc. Không có thì dùng nguyên hình của dáng gốc */
  figure?: Figure
  tags: string[]
  coverImageId?: string
  createdAt: string
  updatedAt: string
  deletedAt?: string
}
export interface PoseState {
  poseId: string
  favorite: boolean
  shotAt?: string
  updatedAt: string
}
export interface StoredImage {
  id: string
  kind: 'dang_mau' | 'da_chup'
  blob: Blob
  thumb: Blob
  width: number
  height: number
  createdAt: string
  updatedAt: string
  deletedAt?: string
}

// Địa điểm đi kèm app. Mã điểm dùng trên đường dẫn, mã công thức giữ số của bài gốc.
const text = z.string().min(1)
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const cityInfo = { id: slug, name: text, gatheredOn: z.iso.date() }
const cityIndexItemSchema = z.strictObject({ ...cityInfo, placeCount: z.int().positive() })
export const cityIndexSchema = z.array(cityIndexItemSchema)
export type CityIndexItem = z.infer<typeof cityIndexItemSchema>

const recipeSchema = z.strictObject({
  id: z.string().regex(/^[A-Z]+-[1-9]\d*\.[1-9]\d*$/),
  title: text,
  level: z.enum(['moi', 'kho', 'thuong']),
  poses: z.array(z.enum(poses.map(p => p.id))),
  composition: z.enum(compositions.map(c => c.id)),
  zoom: z.enum(['05x', '1x', '2x', '3x']),
  height: z.enum(['ngang_goi', 'ngang_hong', 'ngang_nguc', 'ngang_mat', 'cao_hon_dau']) satisfies z.ZodType<CameraHeight | 'cao_hon_dau'>,
  depth: z.enum(['tach_nen', 'nen_xa', 'tien_canh', 'duong_dan', 'khung_trong_khung', 'phan_chieu', 'nen_cao'])
    .nullable() satisfies z.ZodType<DepthKind | 'nen_cao' | null>,
  scene: z.enum(['quan', 'pho', 'den-1', 'den-2', 'den-3', 'den-4']),
  stand: text,
  camera: text,
  look: text,
  move: text.optional(),
  mistakes: text,
  reuse: text.optional(),
})
export type PlaceRecipe = z.infer<typeof recipeSchema>

const placeSpotSchema = z.strictObject({
  id: slug,
  name: text,
  order: z.int().positive(),
  kind: z.enum(['doi', 'ho', 'rung', 'cong_trinh', 'pho', 'quan', 'vuon_hoa', 'thac', 'cho_dem', 'duong_ray']),
  place: z.enum(['cafe', 'duong_pho', 'thien_nhien', 'bien', 'kien_truc', 'trong_nha']) satisfies z.ZodType<Place>,
  when: text,
  ticket: text.optional(),
  note: text.optional(),
  season: z.strictObject({ months: z.array(z.int().min(1).max(12)).min(1), text }).optional(),
  outfit: z.strictObject({ style: text, good: text, avoid: text, props: text.optional() }),
  recipes: z.array(recipeSchema).min(2).max(4).refine(recipes =>
    recipes.filter(r => r.level === 'moi').length === 1 && recipes.filter(r => r.level === 'kho').length === 1,
  ),
  sources: z.array(z.strictObject({ name: text, url: z.httpUrl(), date: text })),
  unverified: z.array(text).optional(),
})
export type PlaceSpot = z.infer<typeof placeSpotSchema>

export const citySchema = z.strictObject({
  ...cityInfo,
  places: z.array(placeSpotSchema).min(1),
  unverified: z.array(text),
}).refine(({ places }) => {
  const recipeIds = places.flatMap(p => p.recipes.map(r => r.id))
  return new Set(places.map(p => p.id)).size === places.length && new Set(recipeIds).size === recipeIds.length
})
export type City = z.infer<typeof citySchema>

// Lịch một chuyến đi: các chỗ chụp theo thứ tự ngày, gắn vào điểm có sẵn của thành phố khi trùng.
const lens = z.enum(['0,5x', '1x', '2x', '3x'])
const blockSchema = z.strictObject({ title: text, lines: z.array(text).min(1) })
const tripVideoUrls = {
  tiktok: /^https:\/\/www\.tiktok\.com\/@[\w.]+\/video\/(\d+)$/,
  youtube: /^https:\/\/www\.youtube\.com\/(?:shorts\/|watch\?v=)([\w-]{11})$/,
  facebook: /^https:\/\/www\.facebook\.com\/reel\/(\d+)$/,
  instagram: /^https:\/\/www\.instagram\.com\/reel\/([\w-]+)$/,
}
/** Mã video trong đường dẫn gốc; null khi đường dẫn không đúng nền tảng hoặc còn kèm tham số chia sẻ */
export const tripVideoId = (v: { platform: keyof typeof tripVideoUrls; url: string }) => tripVideoUrls[v.platform].exec(v.url)?.[1] ?? null
/** Video của người khác quay đúng góc này. Chỉ lưu đường dẫn, không lưu hình */
export const tripVideoSchema = z.strictObject({
  platform: z.enum(['tiktok', 'youtube', 'facebook', 'instagram']),
  url: z.string(),
  author: text,
  postedOn: z.iso.date(),
  /** Giây thấy đúng góc */
  clipAt: z.int().nonnegative(),
  /** Dáng và đồ thấy trong hình */
  look: z.string().trim().min(1),
  /** Giờ trong ngày, đoán từ ánh sáng */
  light: text,
  checkedOn: z.iso.date(),
}).refine(v => tripVideoId(v) !== null, { path: ['url'] })
  .refine(v => v.checkedOn >= v.postedOn, { path: ['checkedOn'] })
export type TripVideo = z.infer<typeof tripVideoSchema>
const angleSchema = z.strictObject({
  title: text,
  time: text,
  /** Người mẫu đứng đâu, làm gì */
  model: text,
  /** Người chụp đứng đâu, máy cao bao nhiêu */
  camera: text,
  zoom: z.array(lens),
  lens: text,
  outfit: text,
  note: text.optional(),
  /** Chưa thấy ai chụp đúng kiểu này */
  suggested: z.literal(true).optional(),
  videos: z.array(tripVideoSchema).min(1).max(3)
    .refine(list => new Set(list.map(v => v.url)).size === list.length).optional(),
}).refine(a => a.zoom.every(x => a.lens.includes(x)))
const tripSpotSchema = z.strictObject({
  number: z.int().positive(),
  name: text,
  day: z.int().positive(),
  time: text,
  places: z.array(slug),
  before: z.array(blockSchema),
  angles: z.array(angleSchema).min(1),
  /** Gợi ý đồ, rút từ các video mẫu của chỗ này */
  outfits: z.array(text).min(1).optional(),
  after: z.array(blockSchema),
})
export const tripSchema = z.strictObject({
  id: slug,
  cityId: slug,
  title: text,
  madeOn: z.iso.date(),
  summary: z.array(text).min(1),
  days: z.array(z.strictObject({
    title: text,
    rows: z.array(z.strictObject({ time: text, what: text, travel: text.optional(), spot: z.int().positive().optional() })).min(1),
    note: text.optional(),
  })).min(1),
  planB: z.array(text),
  spots: z.array(tripSpotSchema).min(1),
  bring: text,
  tips: z.array(text),
  unverified: z.array(text),
}).refine(({ spots, days }) =>
  spots.every((s, i) => s.number === i + 1 && s.day <= days.length) &&
  days.every(d => d.rows.every(r => r.spot === undefined || r.spot <= spots.length)))
export type Trip = z.infer<typeof tripSchema>
export type TripSpot = Trip['spots'][number]
export type TripAngle = TripSpot['angles'][number]
