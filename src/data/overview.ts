// Kho ảnh tổng quát đã giải mã. Mỗi tấm mở ra chừng 12 MB nên chỉ giữ ba tấm gọi gần nhất.
import type { OverviewPhoto } from '../ve'
import { decode, release, type Decoded } from './images'
import type { Scene } from './types'

const KEEP = 3
interface Held {
  decoding: Promise<Decoded>
  /** Có khi đã giải mã xong */
  image?: Decoded
  /** Số lượt gọi đang chờ nhận tấm này */
  waiting: number
  photo?: OverviewPhoto
}
// Map giữ thứ tự ghi vào: đầu là tấm lâu chưa gọi nhất
const held = new Map<string, Held>()

/**
 * Mở một tấm của cảnh để vẽ. Gọi lại thì trả đúng đối tượng cũ, chừng nào đường chân trời chưa đổi.
 * Ảnh chỉ dùng được khi còn là một trong ba tấm gọi gần nhất: cần nhiều tấm thì mở từng tấm, vẽ xong rồi mở tấm sau, đừng gom bằng Promise.all.
 */
export async function openPhoto(scene: Scene, index: number): Promise<OverviewPhoto> {
  const p = scene.photos[index]
  if (!p) throw new Error(`Cảnh này không có tấm ${index + 1}`)
  const h = held.get(p.id) ?? start(p.blob)
  held.delete(p.id)
  held.set(p.id, h)
  h.waiting++
  let image: Decoded
  try {
    image = await h.decoding
  } catch (cause) {
    // Không nhớ lần hỏng, lần sau thử lại từ đầu
    if (held.get(p.id) === h) held.delete(p.id)
    throw new Error(`Không mở được tấm ${index + 1} của cảnh này, tạo cảnh mới từ ảnh gốc`, { cause })
  } finally {
    h.waiting--
  }
  trim(h)
  if (h.photo?.horizon !== p.horizon)
    h.photo = {
      // Bộ máy vẽ nhớ theo id, đổi đường chân trời thì phải là id khác
      id: `${p.id}@${p.horizon}`,
      image,
      width: p.width,
      height: p.height,
      focal35: p.focal35,
      horizon: p.horizon,
      number: scene.photos.length > 1 ? index + 1 : null,
    }
  return h.photo!
}
function start(blob: Blob): Held {
  const h: Held = { decoding: decode(blob).then((image) => (h.image = image)), waiting: 0 }
  return h
}
/** Bỏ bớt cho còn ba tấm. Tấm sắp trao cho người gọi mà đã cũ thì chỉ bỏ khỏi kho, không đóng: đóng rồi thì người gọi vẽ sẽ báo lỗi */
function trim(giving: Held): void {
  const ready = [...held].filter(([, h]) => h.image)
  for (const [id, h] of ready.slice(0, Math.max(0, ready.length - KEEP))) {
    held.delete(id)
    if (h !== giving && !h.waiting) release(h.image!)
  }
}
