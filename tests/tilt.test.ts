// iPhone ghi độ nghiêng của máy vào ảnh. Mẩu ghi chú dưới đây dựng bằng tay theo đúng khuôn của Apple, không lấy từ ảnh của ai
import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { floorHorizon, focalShare, gravityIn, horizonOf, offFloor, tiltAt, tiltOf, tiltText, trueHorizon, type Gravity } from '../src/core/tilt'
import { readCamera } from '../src/data/images'
import { mayCuaAnh } from '../src/ve/may/hinh.js'
import { lean, note, other, pull, withNote } from './apple-note'

const close = (got: Gravity | null, want: Gravity) => want.forEach((x, i) => expect(got![i]).toBeCloseTo(x, 3))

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
  const portrait = { width: 1536, height: 2048, focal35: 24 }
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
  it('từ đường chân trời suy ngược ra đúng độ nghiêng', () => {
    for (const lens of [portrait, { width: 2048, height: 1536, focal35: 13 }, { ...portrait, focal35: 77 }])
      for (const deg of [-15, 0, 7, 22]) expect(tiltAt({ ...lens, horizon: horizonOf(lean(deg), lens) })).toBeCloseTo(deg, 6)
  })
  it('tiêu cự tính theo chiều cao ảnh đúng bằng số bộ máy vẽ đang dùng', () => {
    for (const [width, height] of [[1536, 2048], [2048, 1536], [1080, 1920], [1920, 1080], [1000, 1000]] as const)
      for (const focal35 of [13, 24, 77]) {
        const engine = mayCuaAnh({ id: '', hinh: null as never, w: width, h: height, focal35 }, { id: '', x: 0.5, y: 1, s: 1, lat: false, ben: null })
        expect(focalShare({ width, height, focal35 }), `${width} × ${height}, ${focal35} mm`).toBeCloseTo(engine.f / height, 9)
      }
  })
  it('máy chúc thẳng xuống bàn hay ngửa lên trần thì không có đường chân trời trong ảnh', () => {
    expect(horizonOf(lean(-80), portrait)).toBeLessThan(0)
    expect(horizonOf(lean(80), portrait)).toBeGreaterThan(1)
    expect(Number.isFinite(horizonOf(lean(90), portrait))).toBe(true)
  })
})

describe('dùng trong app', () => {
  const portrait = { width: 1536, height: 2048, focal35: 24 }
  it('nghiêng nhiều quá thì vẫn chừa chỗ cho mặt sàn, không có số thì coi như cầm thẳng', () => {
    expect(floorHorizon(null, portrait)).toBe(0.5)
    expect(floorHorizon(lean(8), portrait)).toBeCloseTo(horizonOf(lean(8), portrait), 6)
    expect(floorHorizon(lean(40), portrait)).toBe(0.85)
    expect(floorHorizon(lean(-60), portrait)).toBe(0.15)
  })
  it('tấm nào không thấy mặt sàn, tấm nào chỉ thấy mặt sàn', () => {
    expect([null, lean(0), lean(20), lean(-20)].map((g) => offFloor(g, portrait))).toEqual([null, null, null, null])
    expect(offFloor(lean(30), portrait)).toBe('up')
    expect(offFloor(lean(-30), portrait)).toBe('down')
  })
  it('đã đo thì giữ số đo, chưa đo thì nghe theo AI, AI không nói thì để nguyên', () => {
    expect(trueHorizon({ horizon: 0.61, level: true }, 0.5)).toBe(0.61)
    expect(trueHorizon({ horizon: 0.5 }, 0.46)).toBe(0.46)
    expect(trueHorizon({ horizon: 0.46 }, undefined)).toBe(0.46)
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
  const sample = async (name: string) => new Uint8Array(await readFile(new URL(`../public/canh-mau/${name}`, import.meta.url)))
  it('ảnh iPhone: tiêu cự và độ nghiêng trong cùng một lần đọc', async () => {
    const camera = await readCamera(new Blob([withNote(await sample('pho-3.jpg'), pull([-0.02, -0.985, 0.17]), 77)]))
    expect(camera.focal35).toBe(77)
    close(camera.gravity, [-0.02, -0.985, 0.17])
  })
  it('ghi chú hỏng thì vẫn còn tiêu cự', async () => {
    expect(await readCamera(new Blob([withNote(await sample('pho-3.jpg'), pull([0, -1, 0], { cut: 12 }), 48)]))).toEqual({ focal35: 48, gravity: null })
  })
  it('ảnh thường, file hỏng, file rỗng: coi như 1x, cầm thẳng', async () => {
    for (const part of [await sample('pho-1.jpg'), 'không phải ảnh', '']) expect(await readCamera(new Blob([part]))).toEqual({ focal35: 26, gravity: null })
  })
})
