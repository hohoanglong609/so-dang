import { describe, expect, it } from 'vitest'
import { defaultSpots, fitToBox, floorMatch, mirrorSpot, moveSpot, poses, scaleSpot, shootLesson, snapToFloor, spotArea, type Box, type OverviewPhoto, type Spot } from '../src/ve'

const photo: OverviewPhoto = { id: 'doc', image: null as never, width: 1650, height: 2200, focal35: 26, horizon: 0.5, number: 1 }
const wide: OverviewPhoto = { ...photo, id: 'ngang', width: 2200, height: 1650 }
const spot = (o: Partial<Spot> = {}): Spot => ({
  poseId: 'dung-tay-dut-tui',
  x: 0.5,
  y: 0.86,
  scale: 0.24,
  mirrored: false,
  side: null,
  light: 'deu',
  stand: null,
  camera: null,
  why: null,
  clean: [],
  ...o,
})

describe('đặt người vào ảnh', () => {
  it('kéo ra xa thì nhỏ lại theo mặt sàn, kéo về chỗ cũ thì như cũ', () => {
    const a = spot(),
      b = moveSpot(photo, a, 0.1, -0.16)
    expect(b.scale).toBeCloseTo((0.24 * 0.2) / 0.36, 6)
    expect(floorMatch(photo, b)).toBeCloseTo(floorMatch(photo, a), 6)
    const c = moveSpot(photo, b, -0.1, 0.16)
    expect(c.scale).toBeCloseTo(a.scale, 6)
    expect(c.x).toBeCloseTo(a.x, 6)
  })
  it('không cho chân vượt lên trên đường chân trời', () => {
    expect(moveSpot(photo, spot(), 0, -5).y).toBeCloseTo(0.58, 6)
    expect(scaleSpot(spot(), 99).scale).toBe(0.9)
  })
  it.each(['dung-tay-dut-tui', 'ngoi-ghe-bat-cheo', 'hai-nguoi-khoac-vai', 'ba-nguoi-ngoi-so-le'])('khung bao của AI khớp với người 3D: %s', (poseId) => {
    const box: Box = [420, 330, 860, 610]
    const s = fitToBox(photo, spot({ poseId }), box),
      a = spotArea(photo, s, photo.width / photo.height)
    // spotArea rộng hơn người một chút vì là hộp chữ nhật quanh hình 3D, nên chỉ so cạnh trên, cạnh dưới và tâm
    expect(a.top).toBeGreaterThan(0.38)
    expect(a.top).toBeLessThan(0.43)
    expect(a.top + a.height).toBeGreaterThan(0.84)
    expect(a.top + a.height).toBeLessThan(0.9)
    expect(Math.abs(a.left + a.width / 2 - 0.47)).toBeLessThan(0.05)
  })
  it('cỡ người lệch ít thì kéo về đúng mặt sàn, lệch nhiều thì giữ và đánh dấu', () => {
    const near = snapToFloor(photo, spot({ scale: 0.24 * 0.85 }))
    expect(near).toMatchObject({ doubtful: false })
    expect(near.spot.scale).toBeCloseTo(0.24, 6)
    expect(snapToFloor(photo, spot({ scale: 0.24 * 0.5 }))).toMatchObject({ doubtful: true, spot: { scale: 0.12 } })
    expect(snapToFloor(photo, spot({ scale: 0.24 * 1.5 }))).toMatchObject({ doubtful: false, spot: { scale: 0.24 * 1.5 } })
    expect(snapToFloor(photo, spot({ y: 0.45 }))).toMatchObject({ doubtful: true })
  })
  it('chỗ mặc định đứng đúng cỡ và nằm trong ảnh, cả ảnh dọc và ảnh ngang', () => {
    for (const p of [photo, wide, { ...photo, horizon: 0.42 }])
      for (const n of [1, 2, 3] as const) {
        const s = defaultSpots(n, p)
        expect(s).toHaveLength(3)
        for (const q of s) {
          expect(floorMatch(p, q)).toBeCloseTo(1, 6)
          expect(poses.find((d) => d.id === q.poseId)?.people).toBe(n)
          const a = spotArea(p, q, p.width / p.height)
          expect(a.top).toBeGreaterThan(0)
          expect(a.top + a.height).toBeLessThan(1.06)
        }
      }
  })
  it('lật hai lần thì về như cũ', () => {
    const s = spot({ side: 'trai' })
    expect(mirrorSpot(s)).toMatchObject({ mirrored: true, side: 'phai' })
    expect(mirrorSpot(mirrorSpot(s))).toEqual(s)
  })
  it('chỉ có một tấm thì bài chụp không nhắc số tấm', () => {
    const one = shootLesson({ ...photo, id: 'mot', number: null }, spot())
    expect(one.steps.map((b) => b.note).join(' ')).not.toMatch(/tấm \d/)
    expect(shootLesson({ ...photo, id: 'ba', number: 3 }, spot()).steps[1]!.note).toMatch(/chỗ đã chụp tấm 3/)
    const zero = shootLesson({ ...photo, id: 'khong', number: 0 }, spot()).steps[1]!
    expect(zero.lines[0]).toBe('Đứng cách 3 bước, hạ máy ngang hông')
    expect(zero.note).toMatch(/^Quỳ một gối là vừa tầm, máy chỉ hơi ngửa\. Khoảng 1,8\sm\.$/)
  })
})

describe('chữ hướng dẫn', () => {
  const lines = poses.flatMap((p) => p.model.flatMap(({ who, ...m }) => Object.values(m).map((t) => [p.id, t] as const)))
  it('mỗi câu tối đa 60 ký tự', () => {
    expect(lines.filter(([, t]) => t.length > 60)).toEqual([])
  })
  it('phần người mẫu không dùng chữ trái, phải', () => {
    expect(lines.filter(([, t]) => /(^|[^\p{L}])(trái|phải)([^\p{L}]|$)/iu.test(t))).toEqual([])
  })
})
