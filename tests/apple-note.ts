// Ghi chú của Apple trong ảnh iPhone, dựng bằng tay theo đúng khuôn, không lấy từ ảnh của ai. Dùng chung cho bài thử và bài bấm.
import type { Gravity } from '../src/core/tilt'

export type Entry = { tag: number; type: number; count: number; value: number[] }
/** "Apple iOS", bản 1, thứ tự byte, rồi các thẻ 12 byte. Số không vừa 4 byte thì nằm ở cuối, tính từ đầu ghi chú */
export const note = (entries: Entry[], { little = false, cut = 0, name = 'Apple iOS\0' } = {}): Uint8Array<ArrayBuffer> => {
  const data = 16 + entries.length * 12 + 4,
    out = new Uint8Array(data + entries.length * 24),
    v = new DataView(out.buffer)
  out.set(new TextEncoder().encode(name))
  v.setUint16(10, 1)
  out.set(new TextEncoder().encode(little ? 'II' : 'MM'), 12)
  v.setUint16(14, entries.length, little)
  entries.forEach((e, i) => {
    const at = 16 + i * 12,
      far = data + i * 24
    v.setUint16(at, e.tag, little)
    v.setUint16(at + 2, e.type, little)
    v.setUint32(at + 4, e.count, little)
    v.setUint32(at + 8, far, little)
    e.value.forEach((n, k) => v.setInt32(far + k * 4, n, little))
  })
  return out.slice(0, out.length - cut)
}
export const other: Entry = { tag: 4, type: 9, count: 1, value: [1] }
export const pull = (g: Gravity, o = {}) => note([other, { tag: 8, type: 10, count: 3, value: g.flatMap((x) => [Math.round(x * 10000), 10000]) }], o)
/** Máy ngửa lên chừng này độ, số âm là chúi xuống. Mặc định cầm dọc */
export const lean = (deg: number, [x, y] = [0, -1]): Gravity => {
  const a = (deg * Math.PI) / 180
  return [x! * Math.cos(a), y! * Math.cos(a), Math.sin(a)]
}
/** Chèn vào sau hai byte đầu của một tấm JPEG phần EXIF có ghi chú đó, và tiêu cự */
export const withNote = (jpeg: Uint8Array, n: Uint8Array, focal = 24): Uint8Array<ArrayBuffer> => {
  const exif = new Uint8Array(10 + 56 + n.length),
    v = new DataView(exif.buffer),
    t = 10, // mọi vị trí trong EXIF tính từ đây
    long = (at: number, tag: number, type: number, count: number, value: number) => {
      v.setUint16(t + at, tag)
      v.setUint16(t + at + 2, type)
      v.setUint32(t + at + 4, count)
      v.setUint32(t + at + 8, value)
    }
  exif.set([0xff, 0xe1, (exif.length - 2) >> 8, (exif.length - 2) & 255, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8])
  v.setUint16(t + 8, 1) // phần đầu: một dòng, trỏ tới phần Exif
  long(10, 0x8769, 4, 1, 26)
  v.setUint16(t + 26, 2) // phần Exif: ghi chú của hãng, rồi tiêu cự
  long(28, 0x927c, 7, n.length, 56)
  long(40, 0xa405, 3, 1, focal << 16)
  exif.set(n, t + 56)
  const out = new Uint8Array(jpeg.length + exif.length)
  out.set(jpeg.subarray(0, 2))
  out.set(exif, 2)
  out.set(jpeg.subarray(2), 2 + exif.length)
  return out
}
