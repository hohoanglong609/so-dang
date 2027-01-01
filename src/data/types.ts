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

// Video góc chụp. Chỉ lưu liên kết gốc, không kèm tham số chia sẻ.
const videoUrls = {
  tiktok: /^https:\/\/www\.tiktok\.com\/@[\w.]+\/video\/[0-9]+$/,
  youtube: /^https:\/\/(?:www\.youtube\.com\/watch\?v=|youtu\.be\/)[\w-]{11}$/,
  facebook: /^https:\/\/www\.facebook\.com\/(?:[\w.-]+\/)*[\w-]+\/?$/,
  instagram: /^https:\/\/www\.instagram\.com\/(?:reel|p)\/[\w-]+\/?$/,
}
const videoText = z.string().trim().min(1).regex(/^[^#\r\n\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]+$/u)
const videoTarget = {
  placeId: slug,
  recipeId: z.string().regex(/^DL-[1-9]\d*\.[1-9]\d*$/).nullable(),
}

function describesTime(value: string) {
  const [time, tip, ...rest] = value.split(/\.? Gợi ý: /)
  if (!time || rest.length || (tip !== undefined && !tip.trim()) || /gợi ý/i.test(time)) return false
  if (time === 'Không rõ giờ quay') return true
  return !time.startsWith('Không rõ') &&
    /(?:^|\s)(?:(?:[01]?\d|2[0-3])(?:h(?:[0-5]\d)?|:[0-5]\d| giờ)|sáng|trưa|chiều|tối|đêm|bình minh|hoàng hôn)(?:\s|[.,–-]|$)/i.test(time)
}

export const spotVideoSchema = z.strictObject({
  ...videoTarget,
  id: slug.startsWith('v-'),
  angle: videoText.max(80).optional(),
  url: z.string(),
  platform: z.enum(['tiktok', 'youtube', 'facebook', 'instagram']),
  author: videoText,
  postedOn: z.iso.date(),
  clipAt: z.string().regex(/^\d+:[0-5]\d$/),
  landmark: videoText,
  where: videoText,
  facing: videoText,
  when: videoText.refine(describesTime),
  checkedOn: z.iso.date(),
}).refine(v => v.recipeId !== null || !!v.angle, { path: ['angle'] })
  .refine(v => videoUrls[v.platform].test(v.url), { path: ['url'] })
  .refine(v => v.checkedOn >= v.postedOn, { path: ['checkedOn'] })
export type SpotVideo = z.infer<typeof spotVideoSchema>

export const missingVideoSchema = z.strictObject({
  ...videoTarget,
  tried: videoText,
  reason: videoText,
})
export type MissingVideo = z.infer<typeof missingVideoSchema>

export const cityVideosSchema = z.strictObject({
  cityId: slug,
  gatheredOn: z.iso.date(),
  videos: z.array(spotVideoSchema),
  missing: z.array(missingVideoSchema),
})
export type CityVideos = z.infer<typeof cityVideosSchema>
