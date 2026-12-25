// iPhone ghi độ nghiêng của máy vào ảnh. Mẩu ghi chú dưới đây dựng bằng tay theo đúng khuôn của Apple, không lấy từ ảnh của ai
import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { floorHorizon, gravityIn, horizonOf, tiltOf, tiltText, type Gravity } from '../src/core/tilt'
import { readGravity } from '../src/data/read-tilt'

type Entry = { tag: number; type: number; count: number; value: number[] }
/** Ghi chú của Apple: "Apple iOS", bản 1, thứ tự byte, rồi các thẻ 12 byte. Số không vừa 4 byte thì nằm ở cuối, tính từ đầu ghi chú */
const note = (entries: Entry[], { little = false, cut = 0, name = 'Apple iOS\0' } = {}) => {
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
const other: Entry = { tag: 4, type: 9, count: 1, value: [1] },
  pull = (g: Gravity, o = {}) => note([other, { tag: 8, type: 10, count: 3, value: g.flatMap((x) => [Math.round(x * 10000), 10000]) }], o),
  close = (got: Gravity | null, want: Gravity) => want.forEach((x, i) => expect(got![i]).toBeCloseTo(x, 3))

describe('đọc hướng trọng lực trong ghi chú của Apple', () => {
  it('hai thứ tự byte đều đọc được', () => {
    close(gravityIn(pull([-0.0123, -0.9921, 0.1205])), [-0.0123, -0.9921, 0.1205])
    close(gravityIn(pull([-0.9918, -0.0508, 0.1261], { little: true })), [-0.9918, -0.0508, 0.1261])
  })
  it('mẩu ghi chú nằm lẫn trong vùng nhớ khác vẫn đọc đúng', () => {
    const n = pull([0, -1, 0.05]),
      big = new Uint8Array(n.length + 40)
    big.set(n, 24)
    close(gravityIn(big.subarray(24, 24 + n.length)), [0, -1, 0.05])
  })
  it('không phải ảnh iPhone, không có thẻ đó, bị cụt, mẫu số 0: thì thôi', () => {
    expect(gravityIn(null)).toBeNull()
    expect(gravityIn(undefined)).toBeNull()
    expect(gravityIn(new Uint8Array())).toBeNull()
    expect(gravityIn(pull([0, -1, 0], { name: 'Nikon\0\0\0\0\0' }))).toBeNull()
    expect(gravityIn(note([other]))).toBeNull()
    expect(gravityIn(pull([0, -1, 0], { cut: 12 }))).toBeNull()
    expect(gravityIn(note([{ tag: 8, type: 10, count: 3, value: [0, 1, -1, 1, 0, 0] }]))).toBeNull()
    expect(gravityIn(note([{ tag: 8, type: 10, count: 2, value: [0, 1, -1, 1] }]))).toBeNull()
    expect(gravityIn(note([{ tag: 8, type: 9, count: 3, value: [0, -1, 0] }]))).toBeNull()
  })
  it('máy đang vung mạnh lúc bấm thì số đo không phải trọng lực, bỏ', () => {
    expect(gravityIn(pull([0.6, -1.4, 0.5]))).toBeNull()
    expect(gravityIn(pull([0, -0.5, 0]))).toBeNull()
  })
})

describe('độ nghiêng và đường chân trời', () => {
  const portrait = { width: 1536, height: 2048, focal35: 24 },
    lean = (deg: number, [x, y] = [0, -1]): Gravity => [x! * Math.cos((deg * Math.PI) / 180), y! * Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  it('ngửa lên là số dương, chúi xuống là số âm', () => {
    expect(tiltOf(lean(7))).toBeCloseTo(7, 5)
    expect(tiltOf(lean(-12))).toBeCloseTo(-12, 5)
  })
  it('cầm thẳng thì đường chân trời ở giữa ảnh, ngửa lên thì nó tụt xuống, chúi xuống thì nó lên cao', () => {
    expect(horizonOf(lean(0), portrait)).toBeCloseTo(0.5, 5)
    // 24 mm trên phim cao 34,61 mm: 10 độ là 0,122 chiều cao ảnh
    expect(horizonOf(lean(10), portrait)).toBeCloseTo(0.6223, 3)
    expect(horizonOf(lean(-10), portrait)).toBeCloseTo(0.3777, 3)
  })
  it('cầm ngang, đầu máy bên nào cũng vậy, và ống kính dài thì lệch nhiều hơn', () => {
    const wide = { width: 2048, height: 1536, focal35: 24 }
    expect(horizonOf(lean(5, [-1, 0]), wide)).toBeCloseTo(horizonOf(lean(5, [1, 0]), wide), 6)
    expect(horizonOf(lean(5, [-1, 0]), wide)).toBeCloseTo(0.5809, 3)
    expect(horizonOf(lean(5), { ...portrait, focal35: 77 })).toBeGreaterThan(horizonOf(lean(5), portrait) + 0.1)
  })
  it('máy chúc thẳng xuống bàn hay ngửa lên trần thì không có đường chân trời trong ảnh', () => {
    expect(horizonOf(lean(-80), portrait)).toBeLessThan(0)
    expect(horizonOf(lean(80), portrait)).toBeGreaterThan(1)
    expect(Number.isFinite(horizonOf(lean(90), portrait))).toBe(true)
  })
})

describe('dùng trong app', () => {
  const portrait = { width: 1536, height: 2048, focal35: 24 },
    lean = (deg: number): Gravity => [0, -Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  it('nghiêng nhiều quá thì vẫn chừa chỗ cho mặt sàn, không có số thì coi như cầm thẳng', () => {
    expect(floorHorizon(null, portrait)).toBe(0.5)
    expect(floorHorizon(lean(8), portrait)).toBeCloseTo(horizonOf(lean(8), portrait), 6)
    expect(floorHorizon(lean(40), portrait)).toBe(0.85)
    expect(floorHorizon(lean(-60), portrait)).toBe(0.15)
  })
  it('câu nói cho người dùng', () => {
    expect(tiltText(null, portrait)).toBe('Ảnh này không ghi độ nghiêng của máy, app coi như cầm thẳng.')
    expect(tiltText(lean(0.8), portrait)).toBe('Lúc chụp tấm này máy cầm thẳng.')
    expect(tiltText(lean(7.2), portrait)).toBe('Lúc chụp tấm này máy ngửa lên 7 độ, app đã tính theo.')
    expect(tiltText(lean(-12), portrait)).toBe('Lúc chụp tấm này máy chúi xuống 12 độ, app đã tính theo.')
    expect(tiltText(lean(38), portrait)).toBe('Lúc chụp tấm này máy ngửa lên 38 độ, gần như không thấy mặt sàn. Chụp thẳng hơn thì chỗ đứng mới đúng.')
  })
})

describe('đọc từ file ảnh', () => {
  /** Ảnh mẫu của app, chèn thêm phần EXIF có ghi chú của Apple */
  const withNote = async (n: Uint8Array) => {
    const jpeg = new Uint8Array(await readFile(new URL('../public/canh-mau/pho-3.jpg', import.meta.url))),
      exif = new Uint8Array(10 + 44 + n.length),
      v = new DataView(exif.buffer),
      t = 10
    exif.set([0xff, 0xe1, (exif.length - 2) >> 8, (exif.length - 2) & 255, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 0x2a])
    v.setUint32(t + 4, 8)
    v.setUint16(t + 8, 1) // IFD0: một dòng, trỏ tới phần Exif
    v.setUint16(t + 10, 0x8769)
    v.setUint16(t + 12, 4)
    v.setUint32(t + 14, 1)
    v.setUint32(t + 18, 26)
    v.setUint16(t + 26, 1) // Exif: một dòng, MakerNote
    v.setUint16(t + 28, 0x927c)
    v.setUint16(t + 30, 7)
    v.setUint32(t + 32, n.length)
    v.setUint32(t + 36, 44)
    exif.set(n, t + 44)
    return new Blob([jpeg.slice(0, 2), exif, jpeg.slice(2)], { type: 'image/jpeg' })
  }
  it('ảnh iPhone thì có, ảnh thường và file hỏng thì không', async () => {
    close(await readGravity(await withNote(pull([-0.02, -0.985, 0.17]))), [-0.02, -0.985, 0.17])
    expect(await readGravity(new Blob([await readFile(new URL('../public/canh-mau/pho-1.jpg', import.meta.url))]))).toBeNull()
    expect(await readGravity(new Blob(['không phải ảnh']))).toBeNull()
    expect(await readGravity(new Blob([]))).toBeNull()
  })
})
