// Hai ảnh minh họa cho bài Cách chụp khi không có ảnh chỗ thật (SPEC mục 7). Nằm sẵn trong app nên mất mạng vẫn mở được.
import type { Composition, OverviewPhoto } from '../ve'
import { loadSample } from './db'
import { decode } from './images'
import { sampleScene } from './sample-scene'

type Name = Composition['sample']['scene']
const opened = new Map<Name, Promise<OverviewPhoto>>()

/** Gọi lại thì trả đúng tấm cũ. Lần hỏng không nhớ, gọi lần nữa là tải lại */
export function openIllustration(name: Name): Promise<OverviewPhoto> {
  let photo = opened.get(name)
  if (!photo) {
    photo = open(name)
    opened.set(name, photo)
    photo.catch(() => opened.delete(name))
  }
  return photo
}
async function open(name: Name): Promise<OverviewPhoto> {
  // Hai tấm chụp cùng một máy ảo với cảnh Phố tường vàng
  const { blob, width, height, focal35, horizon } = await loadSample(`canh-mau/${name}-1.jpg`, sampleScene)
  // number là 0: bộ máy biết đây không phải chỗ thật, bài nói đứng cách mấy bước chứ không nhắc tấm nào
  return { id: `minh-hoa-${name}`, image: await decode(new Blob([blob.bytes], { type: blob.type })), width, height, focal35, horizon, number: 0 }
}
