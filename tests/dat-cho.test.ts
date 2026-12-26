import { describe, expect, it } from 'vitest'
import { layDang, mayCuaAnh } from '../src/ve/may/hinh.js'
import { applyPoseEdit, changePose, defaultSpots, editPose, fitToBox, floorMatch, keepInside, mirrorSpot, moveSpot, pinchSpot, poseById, poses, registerPose, scaleSpot, shootLesson, snapToFloor, spotArea, visibleArea, type Box, type OverviewPhoto, type Spot } from '../src/ve'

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
  /** Kéo hết cỡ về bốn góc, và vào giữa sát mép dưới */
  const corners = (p: OverviewPhoto, from: Spot, ratio: number) => ([[-9, 9], [9, 9], [-9, 0], [0, 9]] as const).map(([dx, dy]) => moveSpot(p, from, dx, dy, ratio))
  it('đang đứng sát mép mà đổi sang dáng khác, lật người: chân vẫn trong hình, còn thấy từ nửa thân', () => {
    for (const p of [photo, wide, narrow])
      for (const pose of poses) {
        // Người đứng sẵn chiếm ít chỗ nên tới sát mép nhất
        const before = poses.find((q) => q.people === pose.people && q.posture === 'dung')!.id
        for (const at of corners(p, { ...defaultSpots(1, p)[0]!, poseId: before }, STAGE)) {
          const changed = keepInside(p, at, changePose(at, pose.id), STAGE)
          for (const to of [changed, keepInside(p, changed, mirrorSpot(changed), STAGE)])
            for (const one of look(p, to, STAGE)) {
              expect(one.feetOut, `${p.id} ${pose.id}`).toBe(0)
              expect(one.seen, `${p.id} ${pose.id}`).toBeGreaterThanOrEqual(0.5)
            }
        }
      }
  })
  it('đang nằm gọn trong hình thì đổi dáng, lật người không nhích chút nào', () => {
    for (const pose of poses) {
      const at = { ...defaultSpots(1, photo)[0]!, poseId: pose.id, x: 0.5, y: 0.7, scale: 0.2 / 1.5 }
      expect(keepInside(photo, at, at, STAGE), pose.id).toEqual(at)
      expect(keepInside(photo, at, mirrorSpot(at), STAGE), pose.id).toEqual({ ...at, mirrored: true })
    }
  })
  it('chụm to ở sát mép: chân vẫn trong hình, cỡ đúng theo hai ngón tới khi hết chỗ, không giật', () => {
    for (const p of [photo, wide, narrow])
      for (const poseId of ['dung-tay-dut-tui', 'ngoi-bet-om-goi', 'ngoi-bac-thang-chong-cam', 'hai-nguoi-khoac-vai', 'ba-nguoi-ngoi-so-le'])
        for (const at of corners(p, { ...defaultSpots(1, p)[0]!, poseId }, STAGE)) {
          let last = at
          for (let k = 1; k < 4; k *= 1.02) {
            const to = pinchSpot(p, at, k, STAGE)
            expect(Math.abs(to.x - last.x) + Math.abs(to.y - last.y), `${p.id} ${poseId} ${k}`).toBeLessThan(0.06)
            expect(to.scale).toBeGreaterThanOrEqual(last.scale - 1e-4)
            last = to
          }
          expect(pinchSpot(p, at, 1.2, STAGE).scale).toBeCloseTo(at.scale * 1.2, 6)
          for (const to of [pinchSpot(p, at, 1.2, STAGE), pinchSpot(p, at, 1.5, STAGE), last])
            for (const one of look(p, to, STAGE)) {
              expect(one.feetOut, `${p.id} ${poseId} ${to.scale}`).toBe(0)
              expect(one.seen, `${p.id} ${poseId} ${to.scale}`).toBeGreaterThanOrEqual(0.5)
            }
        }
  })
  it('chụm mà vẫn nằm gọn thì chỉ đổi cỡ. Người vốn ở ngoài mép thì vào dần, vừa chạm hai ngón không nhảy', () => {
    const at = spot({ y: 0.7, scale: 0.13 })
    expect(pinchSpot(photo, at, 1.4, STAGE)).toEqual({ ...at, scale: at.scale * 1.4 })
    const lost = spot({ poseId: 'ngoi-bet-om-goi', x: 0.02, y: 1.05, scale: 0.36 })
    expect(pinchSpot(photo, lost, 1, STAGE)).toMatchObject({ x: expect.closeTo(lost.x, 9), y: expect.closeTo(lost.y, 9), scale: lost.scale })
    const nudged = pinchSpot(photo, lost, 1.01, STAGE)
    expect(Math.abs(nudged.x - lost.x) + Math.abs(nudged.y - lost.y)).toBeLessThan(0.06)
    expect(look(photo, pinchSpot(photo, lost, 1.12, STAGE), STAGE)[0]!.feetOut).toBe(0)
    expect(look(photo, pinchSpot(photo, lost, 0.88, STAGE), STAGE)[0]!.feetOut).toBe(0)
  })
  it('người to sẵn, không chỗ nào trong hình chứa hết: chụm to thì đứng yên, chụm nhỏ tới lúc lọt mới vào hình, không văng lên chân trời', () => {
    for (const [poseId, y, scale] of [
      ['ngoi-bet-om-goi', 0.98, 0.8],
      ['hai-nguoi-nghieng-dau', 0.98, 0.8],
      ['hai-nguoi-nghieng-dau', 0.92, 0.6],
      ['dung-tay-dut-tui', 0.98, 0.6],
    ] as const) {
      const at = spot({ poseId, y, scale }),
        name = `${poseId} ${scale}`
      for (const k of [1.01, 1.2, 2]) {
        const to = pinchSpot(photo, at, k, STAGE)
        expect(to, `${name} x${k}`).toMatchObject({ x: at.x, y: at.y, scale: expect.closeTo(at.scale, 9) })
      }
      let entered = false
      for (let k = 0.98; k > 0.2; k *= 0.98) {
        const to = pinchSpot(photo, at, k, STAGE),
          people = look(photo, to, STAGE)
        expect(to.scale).toBeCloseTo(scale * k, 9)
        if (people.every((one) => one.feetOut === 0)) entered = true
        else expect([entered, to.x, to.y], `${name} x${k}`).toEqual([false, at.x, at.y])
        // Vào hình là chân ở gần mép dưới, không phải lơ lửng ngang chân trời
        if (to.y !== at.y) expect(to.y, `${name} x${k}`).toBeGreaterThan(0.62)
      }
      expect(entered, name).toBe(true)
    }
  })
  it('chỉnh cho chân duỗi ra ngoài hình thì người bị đẩy vào', () => {
    const [at] = corners(photo, spot({ poseId: 'dung-tay-dut-tui' }), STAGE),
      editor = editPose(photo, at!)
    editor.resize(390, 590)
    editor.pick('chan')
    let worst = 0
    for (const { id } of editor.presets) {
      editor.applyPreset(id)
      const to = keepInside(photo, at!, applyPoseEdit(at!, editor), STAGE),
        // Hình đã chỉnh chỉ bộ máy biết mã, nên ghi nó thành một dáng riêng để đo
        poseId = `do:${id}`
      registerPose({ ...poseById(at!.poseId)!, id: poseId }, at!.poseId, to.edit!.figure)
      expect(look(photo, { ...to, poseId, edit: null }, STAGE)[0]!.feetOut, id).toBe(0)
      worst = Math.max(worst, Math.hypot(to.x - at!.x, to.y - at!.y))
    }
    expect(worst).toBeGreaterThan(0.01)
  })
})

describe('lời AI viết cho chỗ nó đặt người', () => {
  const at = spot({ x: 0.3, y: 0.7, scale: 0.13, stand: 'Đứng cạnh chậu cây', camera: 'Đứng giữa lối', why: 'Có lá che một góc' }),
    kept = (s: Spot) => s.stand === at.stand && s.camera === at.camera && s.why === at.why,
    gone = (s: Spot) => s.stand === null && s.camera === null && s.why === null,
    drag = (s: Spot, dx: number, dy = 0) => moveSpot(photo, s, dx, dy, 0.85)
  it('nhích nhiều lần ngắn cũng là đi xa: tính từ chỗ AI đặt, không tính từ lần kéo ngay trước', () => {
    let s = at
    const step = 0.03
    expect(kept(drag(at, step))).toBe(true)
    for (let i = 0; i < 9; i++) s = drag(s, step)
    expect(gone(s)).toBe(true)
    expect(s.origin).toBeUndefined()
    // Ra xa dần cũng vậy
    let away = at
    for (let i = 0; i < 6; i++) away = drag(away, 0, -0.01)
    expect(gone(away)).toBe(true)
  })
  it('nhích quanh chỗ cũ, về lại gần chỗ cũ thì lời còn nguyên', () => {
    let s = at
    for (const dx of [0.03, 0.03, -0.03, -0.03, -0.03, 0.03]) s = drag(s, dx)
    expect(kept(s)).toBe(true)
    // Cùng một lần đặt tay thì hình nào cũng tính từ chỗ lúc đặt tay
    expect(gone(drag(at, 0.4))).toBe(true)
    expect(kept(drag(at, 0.001))).toBe(true)
  })
  it('chụm là sửa cỡ người, không phải bước đi: lời còn, nhích thêm một chút vẫn còn', () => {
    const big = pinchSpot(photo, at, 1.5, 0.85)
    expect(big.scale).toBeCloseTo(at.scale * 1.5, 9)
    expect(kept(big)).toBe(true)
    expect(kept(drag(big, 0.03))).toBe(true)
    expect(gone(drag(drag(big, 0.15), 0.15))).toBe(true)
  })
  it('đổi dáng thì bỏ lời và bỏ luôn chỗ gốc', () => {
    const next = changePose(drag(at, 0.03), 'nhin-qua-vai')
    expect(gone(next)).toBe(true)
    expect(next.origin).toBeUndefined()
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
