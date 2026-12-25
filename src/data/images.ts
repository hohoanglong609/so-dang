// Ảnh người dùng chọn: đọc tiêu cự và độ nghiêng của máy từ file gốc, rồi vẽ lại thành JPEG nhỏ, đứng đúng chiều, không còn EXIF.
import { gravityIn, type Gravity } from '../core/tilt'

export interface NewPhoto {
  blob: Blob
  width: number
  height: number
  focal35: number
  /** Máy nghiêng thế nào lúc chụp. null: ảnh không ghi */
  gravity: Gravity | null
  /** Chụp 0,5x: tiêu cự dưới 20 */
  wide: boolean
}
export type Decoded = ImageBitmap | HTMLImageElement

// Safari để nội dung của Blob cùng tiến trình với kho dữ liệu. Kho đứt lúc app nằm nền thì mọi Blob đang giữ cũng rỗng ruột, nên nhớ thêm byte để dựng lại
const bytesOf = new WeakMap<Blob, ArrayBuffer>()
export function fromBytes(bytes: ArrayBuffer, type: string): Blob {
  const blob = new Blob([bytes], { type })
  bytesOf.set(blob, bytes)
  return blob
}
export const toBytes = async (blob: Blob): Promise<ArrayBuffer> => bytesOf.get(blob) ?? blob.arrayBuffer()
/** Bản chắc chắn mở được lúc này. Không có byte để dựng lại thì đành dùng chính nó */
export function fresh(blob: Blob): Blob {
  const bytes = bytesOf.get(blob)
  return bytes ? new Blob([bytes], { type: blob.type }) : blob
}

const LONG_SIDE = 2048
const QUALITY = 0.85
const USUAL_FOCAL = 26
const NO_MEMORY = 'Máy hết bộ nhớ khi thu nhỏ ảnh, đóng bớt ứng dụng rồi thử lại'

export async function readPhoto(file: Blob): Promise<NewPhoto> {
  const camera = await readCamera(file)
  return { ...(await shrink(file, LONG_SIDE, QUALITY)), ...camera, wide: camera.focal35 < 20 }
}

let line: Promise<unknown> = Promise.resolve()
/** Vẽ lại thành JPEG, cạnh dài tối đa longSide, không bao giờ phóng to. Gọi nhiều tấm một lúc thì làm lần lượt: ảnh gốc 24 triệu điểm ảnh mở ra chiếm gần 100 MB, iPhone không chịu nổi năm tấm */
export function shrink(blob: Blob, longSide: number, quality: number): Promise<{ blob: Blob; width: number; height: number }> {
  const job = line.then(() => redraw(blob, longSide, quality))
  line = job.catch(() => {})
  return job
}
async function redraw(blob: Blob, longSide: number, quality: number) {
  const image = await decode(blob).catch((cause) => {
      throw new Error('Không mở được ảnh này, thử ảnh JPEG hoặc PNG', { cause })
    }),
    full = sizeOf(image),
    { width, height } = fitSize(full.width, full.height, longSide),
    canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  // Safari đang giữ quá nhiều canvas thì không cho thêm
  if (!ctx) throw new Error(NO_MEMORY)
  ctx.imageSmoothingQuality = 'high'
  // JPEG không có nền trong, để trống thì PNG nền trong thành đen
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(image, 0, 0, width, height)
  release(image)
  const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality))
  // Trả bộ nhớ ngay, iPhone giữ canvas cũ rất lâu
  canvas.width = canvas.height = 0
  if (!small) throw new Error(NO_MEMORY)
  return { blob: fromBytes(await small.arrayBuffer(), small.type), width, height }
}

/** Mở ảnh, đã xoay đúng chiều theo EXIF. Dùng xong thì gọi release */
export async function decode(blob: Blob): Promise<Decoded> {
  try {
    return await createImageBitmap(fresh(blob), { imageOrientation: 'from-image' })
  } catch {
    // Có ảnh, có máy chỉ mở được bằng thẻ <img>. Dựng lại lần nữa: kho đứt đúng lúc đang mở thì bản vừa đưa cũng hỏng theo
    const url = URL.createObjectURL(fresh(blob))
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      return image
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}
/** Không kèm phần "data:image/jpeg;base64," đứng trước */
export async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await toBytes(blob))
  let text = ''
  // Trải cả tấm ảnh ra làm tham số một lần thì trình duyệt báo quá sâu
  for (let i = 0; i < bytes.length; i += 32_768) text += String.fromCharCode(...bytes.subarray(i, i + 32_768))
  return btoa(text)
}
export const release = (image: Decoded): void => {
  if ('close' in image) image.close()
}
export const sizeOf = (image: Decoded): { width: number; height: number } =>
  'naturalWidth' in image ? { width: image.naturalWidth, height: image.naturalHeight } : { width: image.width, height: image.height }

export function fitSize(width: number, height: number, longSide: number): { width: number; height: number } {
  const k = Math.min(1, longSide / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) }
}

/** Không đọc được, hoặc số vô lý, thì coi như ống kính 1x của iPhone */
export const focalFrom = (value: unknown): number => (typeof value === 'number' && value >= 10 && value <= 200 ? value : USUAL_FOCAL)
/** Đọc từ file gốc: ảnh thu nhỏ không còn EXIF */
export async function readCamera(file: Blob): Promise<Pick<NewPhoto, 'focal35' | 'gravity'>> {
  try {
    const { default: exifr } = await import('exifr'),
      tags = await exifr.parse(await file.arrayBuffer(), { pick: ['FocalLengthIn35mmFormat', 'MakerNote'], makerNote: true })
    return { focal35: focalFrom(tags?.FocalLengthIn35mmFormat), gravity: gravityIn(tags?.makerNote) }
  } catch {
    // Ảnh chụp màn hình, ảnh qua Zalo không có EXIF. Hỏng thật thì bước thu nhỏ sẽ báo
    return { focal35: USUAL_FOCAL, gravity: null }
  }
}

/** Cỡ ảnh ghi ở đầu file JPEG, khỏi phải giải mã cả tấm. Không phải JPEG thì null */
export function jpegSize(b: Uint8Array): { width: number; height: number } | null {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null
  const word = (i: number) => (b[i]! << 8) | b[i + 1]!
  for (let i = 2; i + 8 < b.length && b[i] === 0xff; i += 2 + word(i + 2)) {
    const kind = b[i + 1]!
    // C0 tới CF là khối ghi cỡ ảnh, trừ C4, C8, CC
    if (kind >= 0xc0 && kind <= 0xcf && kind !== 0xc4 && kind !== 0xc8 && kind !== 0xcc) return { height: word(i + 5), width: word(i + 7) }
  }
  return null
}
