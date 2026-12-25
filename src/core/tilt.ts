// iPhone ghi vào mỗi tấm ảnh lúc chụp máy đang nghiêng thế nào. Biết độ nghiêng là biết đường chân trời, khỏi cần AI đoán, không cần mạng.
import type { OverviewPhoto } from '../ve'

/** Hướng trọng lực, đơn vị g, theo trục của máy: x sang phải màn hình, y lên đầu máy, z từ màn hình ra mặt người cầm. Cầm dọc thẳng đứng là [0, -1, 0] */
export type Gravity = [number, number, number]

type Lens = Pick<OverviewPhoto, 'width' | 'height' | 'focal35'>

const NAME = 'Apple iOS\0',
  TAG = 8, // thẻ ghi hướng trọng lực
  SIGNED_RATIONAL = 10

/** Tìm hướng trọng lực trong ghi chú riêng của Apple (EXIF MakerNote). null: không phải ảnh iPhone, thiếu số, hoặc máy đang vung nên số đo không phải trọng lực */
export function gravityIn(note: Uint8Array | null | undefined): Gravity | null {
  if (!note || note.length < 16 || [...NAME].some((c, i) => note[i] !== c.charCodeAt(0))) return null
  const v = new DataView(note.buffer, note.byteOffset, note.byteLength),
    little = note[12] === 0x49, // "II" thì byte thấp đứng trước, "MM" thì ngược lại
    count = v.getUint16(14, little)
  for (let i = 0; i < count; i++) {
    const at = 16 + i * 12
    if (at + 12 > note.length) return null
    if (v.getUint16(at, little) !== TAG) continue
    const from = v.getUint32(at + 8, little)
    if (v.getUint16(at + 2, little) !== SIGNED_RATIONAL || v.getUint32(at + 4, little) !== 3 || from + 24 > note.length) return null
    const g = [0, 1, 2].map((k) => v.getInt32(from + k * 8, little) / v.getInt32(from + k * 8 + 4, little)) as Gravity,
      size = Math.hypot(...g)
    return size > 0.8 && size < 1.2 ? g : null
  }
  return null
}
/** Máy ngửa lên bao nhiêu độ. Số âm là chúi xuống */
export const tiltOf = (g: Gravity): number => (Math.asin(g[2] / Math.hypot(...g)) * 180) / Math.PI
/** Phim 35 mm cắt về ảnh 4:3 thì cạnh dài, cạnh ngắn còn chừng này mm. Đúng hai số của bộ máy vẽ, có bài thử canh cho khớp. Không lấy thẳng từ đó: kho dữ liệu dùng file này ngay lúc mở app, kéo theo bộ máy vẽ thì app mở chậm */
const LONG = 34.61,
  SHORT = 25.96
/** Tiêu cự chia cho chiều cao tấm ảnh: máy ngửa thêm một chút thì mọi thứ tụt xuống chừng này lần chiều cao ảnh */
export function focalShare({ width, height, focal35 }: Lens): number {
  const tall = height > width
  return focal35 / Math.min(tall ? LONG : SHORT, ((tall ? SHORT : LONG) * height) / width)
}
/** Đường chân trời nằm ở đâu theo chiều dọc ảnh, 0 là mép trên, 1 là mép dưới. Ngoài khoảng đó là không có trong ảnh */
export function horizonOf(g: Gravity, photo: Lens): number {
  const along = Math.max(0.05, Math.hypot(g[0], g[1])) // phần trọng lực nằm dọc theo mặt ảnh
  return 0.5 + (g[2] / along) * focalShare(photo)
}

/** Ngược lại: biết đường chân trời ở đâu thì suy ra máy ngửa bao nhiêu độ. Tính được cả với tấm mà AI cho biết đường chân trời */
export const tiltAt = (photo: Lens & { horizon: number }): number => (Math.atan((photo.horizon - 0.5) / focalShare(photo)) * 180) / Math.PI

const ROOM = [0.15, 0.85] as const // đường chân trời ngoài khoảng này thì không còn mặt sàn để đứng, hoặc chỉ còn mặt sàn

/** Đường chân trời dùng để đặt người mẫu. Không biết máy nghiêng thế nào thì coi như cầm thẳng */
export const floorHorizon = (g: Gravity | null, photo: Lens): number => (g ? Math.min(ROOM[1], Math.max(ROOM[0], horizonOf(g, photo))) : 0.5)
/** up: ngửa quá, không thấy mặt sàn. down: chúi quá, chỉ thấy mặt sàn */
export function offFloor(g: Gravity | null, photo: Lens): 'up' | 'down' | null {
  const h = g ? horizonOf(g, photo) : 0.5
  return h > ROOM[1] ? 'up' : h < ROOM[0] ? 'down' : null
}
/** Đường chân trời của một tấm sau khi AI trả lời: tấm đã đo thì giữ số đo, tấm chưa đo thì nghe theo AI */
export const trueHorizon = (photo: { horizon: number; level?: true }, guess: number | undefined): number => (photo.level ? photo.horizon : (guess ?? photo.horizon))
export function tiltText(g: Gravity | null, photo: Lens): string {
  if (!g) return 'Ảnh này không ghi độ nghiêng của máy, app coi như cầm thẳng.'
  const deg = Math.round(tiltOf(g)),
    off = offFloor(g, photo)
  if (Math.abs(deg) < 2) return 'Lúc chụp tấm này máy cầm thẳng.'
  return (
    `Lúc chụp tấm này máy ${deg > 0 ? 'ngửa lên' : 'chúi xuống'} ${Math.abs(deg)} độ, ` +
    (off === 'up' ? 'gần như không thấy mặt sàn. Chụp thẳng hơn thì chỗ đứng mới đúng.' : off === 'down' ? 'chỉ thấy mặt sàn. Chụp thẳng hơn thì mới thấy cảnh phía sau.' : 'app đã tính theo.')
  )
}
