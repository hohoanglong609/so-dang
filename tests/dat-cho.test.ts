import { describe, expect, it } from 'vitest'
import { layDang, mayCuaAnh } from '../src/ve/may/hinh.js'
import { defaultSpots, fitToBox, floorMatch, mirrorSpot, moveSpot, poses, scaleSpot, shootLesson, snapToFloor, spotArea, visibleArea, type Box, type OverviewPhoto, type Spot } from '../src/ve'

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

describe('kéo người quá mép ảnh', () => {
  /** Từng người trong dáng, chiếu lên ảnh: điểm chạm đất nào lọt ra ngoài vùng đang thấy, và còn thấy mấy phần thân */
  const look = (p: OverviewPhoto, s: Spot, ratio: number) => {
    const [x0, y0, x1, y1] = visibleArea(p, ratio),
      { may } = mayCuaAnh({ id: p.id, hinh: null as never, w: p.width, h: p.height, focal35: p.focal35, chanTroi: p.horizon }, { id: s.poseId, x: s.x, y: s.y, s: s.scale, lat: s.mirrored, ben: null }),
      spare = 0.004 * p.height,
      inside = ([x, y]: number[], more = 0) => x! >= Math.max(0, x0) - more && x! <= Math.min(p.width, x1) + more && y! >= Math.max(0, y0) - more && y! <= Math.min(p.height, y1) + more
    return (layDang(s.poseId, s.mirrored) as { nguoi: { L: { P: ArrayLike<number> }[] }[] }).nguoi.map((n) => {
      const points = n.L.flatMap(({ P }) => Array.from({ length: P.length / 3 }, (_, i) => [P[i * 3]!, P[i * 3 + 1]!, P[i * 3 + 2]!] as const)),
        ground = Math.min(...points.map((q) => q[1])) + 0.05,
        across = points.map((q) => may(...q)[0]!),
        [from, to] = [Math.min(...across), Math.max(...across)]
      return {
        width: (Math.min(to, p.width, x1) - Math.max(from, 0, x0)) / (to - from),
        feetOut: points.filter((q) => q[1] < ground && !inside(may(...q), spare)).length,
        seen: points.filter((q) => inside(may(...q))).length / points.length,
      }
    })
  }
  const tilted = { ...photo, id: 'ngua', horizon: 0.85 },
    narrow = { ...photo, id: 'hep', width: 1080, height: 1920 },
    STAGE = 390 / 456
  it.each(['dung-tay-dut-tui', 'ngoi-bet-om-goi', 'hai-nguoi-khoac-vai', 'ba-nguoi-ngoi-so-le'])('chân ở lại trong phần ảnh đang thấy, còn thấy từ nửa thân trở lên: %s', (poseId) => {
    for (const p of [photo, wide, tilted, { ...photo, id: 'chui', horizon: 0.15 }])
      for (const ratio of [p.width / p.height, STAGE])
        for (const [dx, dy] of [[-9, 0], [9, 0], [0, 9], [-9, 9], [9, 9], [-9, -9], [9, -9]] as const)
          for (const mirrored of [false, true]) {
            const from = { ...defaultSpots(1, p)[0]!, poseId, mirrored },
              to = moveSpot(p, from, dx, dy, ratio)
            for (const one of look(p, to, ratio)) {
              expect(one.feetOut, `${p.id} ${ratio} ${dx} ${dy}`).toBe(0)
              expect(one.seen, `${p.id} ${ratio} ${dx} ${dy}`).toBeGreaterThanOrEqual(0.5)
            }
          }
  })
  it('ngồi bắt chéo chân thì thân nằm ngoài hẳn đế giày: chân còn trong ảnh mà thân ra quá nửa thì vẫn dừng', () => {
    for (const mirrored of [false, true])
      for (const dx of [-9, 9]) {
        const to = moveSpot(narrow, spot({ poseId: 'ngoi-ghe-bat-cheo', y: 0.95, scale: 0.7, mirrored }), dx, 0)
        expect(look(narrow, to, 9 / 16)[0]!.width).toBeGreaterThan(0.42)
      }
  })
  it('dừng sát mép chứ không dừng sớm: người đứng một mình tới gần hết bề rộng', () => {
    const at = (dx: number) => moveSpot(photo, spot({ y: 0.7, scale: 0.13 }), dx, 0).x
    expect(at(-9)).toBeLessThan(0.08)
    expect(at(9)).toBeGreaterThan(0.92)
  })
  it('ảnh ngửa máy, chân trời thấp: nhóm ba người vẫn kéo được cả bốn phía', () => {
    const from = { ...defaultSpots(3, tilted)[0]! },
      moved = (dx: number, dy: number) => moveSpot(tilted, from, dx, dy)
    expect(moved(0.1, 0).x).toBeCloseTo(from.x + 0.1, 6)
    expect(moved(-0.1, 0).x).toBeCloseTo(from.x - 0.1, 6)
    expect(moved(0, -0.02).y).toBeCloseTo(from.y - 0.02, 6)
    expect(moved(0, 0.01).y).toBeCloseTo(from.y + 0.01, 6)
  })
  it('nhóm to hơn cả tấm ảnh thì vẫn kéo qua lại được, và người đã ở ngoài mép thì kéo là vào', () => {
    const huge = spot({ poseId: 'ba-nguoi-ngoi-so-le', y: 0.9, scale: 0.9 }),
      left = moveSpot(photo, huge, -9, 0).x,
      right = moveSpot(photo, huge, 9, 0).x
    expect(right - left).toBeGreaterThan(0.05)
    // Ảnh hẹp 9:16: hàng chân ba người dài hơn cả bề ngang ảnh
    const row = spot({ poseId: 'ba-nguoi-buoc-toi', y: 0.95, scale: 0.9 })
    expect(moveSpot(narrow, row, 9, 0).x - moveSpot(narrow, row, -9, 0).x).toBeGreaterThan(0.02)
    expect(look(photo, moveSpot(photo, spot({ x: 1.3, y: 1.1 }), 0, 0), 0.75)[0]!.feetOut).toBe(0)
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
