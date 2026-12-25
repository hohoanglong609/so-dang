// Ảnh minh họa cho bài Cách chụp khi không có ảnh chỗ thật (SPEC mục 7). Nằm sẵn trong app nên mất mạng vẫn mở được.
import type { Illustration } from '../core/illustration'
import type { OverviewPhoto } from '../ve'
import { loadSample } from './db'
import { decode, release, type Decoded } from './images'
import { depthScene, sampleScene } from './sample-scene'

type Name = Illustration['scene']
const isDeep = (name: Name) => name.startsWith('den-')
interface Opened {
  photo: Promise<OverviewPhoto>
  /** Lúc bắt đầu tải. Tải xong thì là Infinity: không bao giờ lâu nữa */
  since: number
}
const opened = new Map<Name, Opened>()
/** Quá chừng này mili giây mà ảnh chưa tới thì coi như mạng yếu */
export const LONG_WAIT = 5000

/** Gọi lại thì trả đúng tấm cũ. Lần hỏng không nhớ, lần treo quá lâu cũng không đợi mãi: gọi lần nữa là tải lại */
export function openIllustration(name: Name): Promise<OverviewPhoto> {
  const last = opened.get(name)
  if (last && Date.now() - last.since < LONG_WAIT) return last.photo
  const fresh = open(name),
    // Lần tải trước có thể sắp xong: lần nào tới trước thì dùng. Cả hai cùng hỏng thì báo lỗi của lần này
    now: Opened = { since: Date.now(), photo: last ? Promise.any([last.photo, fresh]).catch(() => fresh) : fresh }
  // Bốn ảnh Phố đèn lồng mỗi lúc chỉ một bài dùng tới: mở tấm khác thì trả bộ nhớ của tấm trước
  if (isDeep(name))
    for (const [other, { photo }] of opened)
      if (other !== name && isDeep(other)) {
        opened.delete(other)
        photo.then((p) => release(p.image as Decoded), () => undefined)
      }
  opened.set(name, now)
  now.photo.then(
    () => (now.since = Infinity),
    () => opened.get(name) === now && opened.delete(name),
  )
  return now.photo
}
async function open(name: Name): Promise<OverviewPhoto> {
  // Hai tấm kia chụp cùng một máy ảo với cảnh Phố tường vàng
  const { blob, width, height, focal35, horizon } = await (isDeep(name) ? loadSample(`canh-mau/${name}.jpg`, depthScene) : loadSample(`canh-mau/${name}-1.jpg`, sampleScene))
  // number là 0: bộ máy biết đây không phải chỗ thật, bài nói đứng cách mấy bước chứ không nhắc tấm nào
  return { id: `minh-hoa-${name}`, image: await decode(new Blob([blob.bytes], { type: blob.type })), width, height, focal35, horizon, number: 0 }
}
