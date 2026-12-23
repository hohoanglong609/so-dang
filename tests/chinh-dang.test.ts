// Chỉnh dáng ngay trên hình: kéo kiểu gì cũng ra một thân người đúng, và lời chỉ đổi theo đúng phần đã chỉnh.
import { describe, expect, it } from 'vitest'
import { applyPoseEdit, changePose, editPose, isFigure, mirrorSpot, poseById, poseLesson, poses, registerPose, type OverviewPhoto, type PoseEditor, type Spot } from '../src/ve'
import { moChinh } from '../src/ve/may/ve-chinh.js'
// @ts-expect-error phần tính bên trong, chỉ test dùng tới
import * as may from '../src/ve/may/chinh-dang.js'

const photo: OverviewPhoto = { id: 'doc', image: null as never, width: 1650, height: 2200, focal35: 26, horizon: 0.5, number: 1 }
const spot = (poseId: string, o: Partial<Spot> = {}): Spot => ({ poseId, x: 0.46, y: 0.86, scale: 0.24, mirrored: false, side: null, light: 'deu', stand: null, camera: null, why: null, clean: [], ...o })
const open = (s: Spot): PoseEditor => {
  const e = editPose(photo, s)
  e.resize(390, 590)
  return e
}
type V = [number, number, number]
type Joints = Record<string, V> & { S: number }
const inside = (poseId: string, mirrored = false) => {
  const s = spot(poseId)
  const E = moChinh({ anh: { id: 'a', hinh: null as never, w: 1650, h: 2200, focal35: 26 }, cho: { id: poseId, x: s.x, y: s.y, s: s.scale, lat: mirrored, ben: null } })
  E.doCo(390, 590)
  E.nhayToi()
  return E
}
const dist = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const BONES: [string, string, number][] = [
  ['vai', 'khuyu', 0.262],
  ['khuyu', 'tay', 0.232],
  ['hong', 'goi', 0.39],
  ['goi', 'co', 0.385],
]
function checkBody(p: Record<string, unknown>, where: string) {
  const J = may.khopCua(p) as Joints
  for (const [k, v] of Object.entries(J)) if (Array.isArray(v)) expect(v.every(Number.isFinite), `${where}: ${k}`).toBe(true)
  for (const s of ['L', 'R']) {
    for (const [a, b, l] of BONES) expect(Math.abs(dist(J[a + s]!, J[b + s]!) - l * J.S), `${where}: xương ${a}${s}`).toBeLessThan(0.002)
    expect(J['co' + s]![1], `${where}: chân ${s} lún sàn`).toBeGreaterThan(((p.dat as number) ?? 0) + 0.068 * J.S)
  }
}

describe('kéo ngẫu nhiên', () => {
  it.each(poses.map((p) => p.id))('%s: tay chân không co giãn, chân không lún sàn, hoàn tác về đúng chỗ cũ', (id) => {
    let seed = 11
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (const mirrored of [false, true]) {
      const E = inside(id, mirrored)
      for (let turn = 0; turn < 9; turn++) {
        if (turn === 5) {
          E.doiKieu('3d')
          E.nhayToi()
        }
        const all = E.cho(),
          from = all[Math.floor(rnd() * all.length)]!.px,
          before = JSON.stringify(E.S.nguoi)
        E.bat(from[0]!, from[1]!)
        let x = from[0]!,
          y = from[1]!
        const dx = (rnd() - 0.5) * 12,
          dy = (rnd() - 0.5) * 12
        for (let i = 0; i < 20; i++) {
          E.toi((x += dx), (y += dy))
          E.S.nguoi.forEach((p, k) => checkBody(p, `${id} người ${k + 1} lượt ${turn}`))
        }
        E.tha()
        expect(E.cauDangNoi().length).toBeLessThanOrEqual(60)
        const after = JSON.stringify(E.S.nguoi)
        if (after !== before) {
          E.lui()
          expect(JSON.stringify(E.S.nguoi)).toBe(before)
          E.tien()
          expect(JSON.stringify(E.S.nguoi)).toBe(after)
        }
      }
    }
  })
})

describe('kiểu có sẵn', () => {
  it('áp kiểu nào lên dáng nào cũng ra người đúng, câu ngắn và không có trái phải', () => {
    for (const p of poses) {
      const e = open(spot(p.id))
      for (const part of ['dau', 'nguoi', 'tay', 'chan'] as const) {
        e.pick(part)
        expect(e.presets.length, `${p.id} ${part}`).toBeGreaterThan(1)
        for (const k of e.presets) {
          e.applyPreset(k.id)
          const lines = e.result().model.flatMap((m) => [m.legs, m.body, m.hands, m.face])
          for (const t of lines) {
            expect(t.length, `${p.id} ${k.id}: ${t}`).toBeLessThanOrEqual(60)
            expect(t, `${p.id} ${k.id}`).not.toMatch(/(^|\s)(trái|phải)(\s|,|$)/i)
          }
          ;(e.result().figure.nguoi as Record<string, unknown>[]).forEach((q) => checkBody(q, `${p.id} ${k.id}`))
        }
      }
    }
  })
  it('chọn lại phần đang chọn thì đổi sang tay kia', () => {
    const e = open(spot('nghieng-mat-phia-sang'))
    e.pick('tay')
    e.applyPreset('hong')
    e.pick('tay')
    expect(e.presets.find((k) => k.active)).toBeUndefined()
    e.applyPreset('tui')
    expect(e.sentence).toBe('Một tay đút túi quần, tay kia chống hông')
  })
  it('đứng thì có Đút túi, ngồi thì có Lên gối', () => {
    const titles = (id: string) => {
      const e = open(spot(id))
      e.pick('tay')
      return e.presets.map((k) => k.title)
    }
    expect(titles('dung-tay-dut-tui')).toContain('Đút túi')
    expect(titles('dung-tay-dut-tui')).not.toContain('Lên gối')
    expect(titles('ngoi-ghe-bat-cheo')).toContain('Lên gối')
    expect(titles('ngoi-ghe-bat-cheo')).not.toContain('Đút túi')
  })
})

describe('kéo tay', () => {
  const drag = (to: (all: ReturnType<ReturnType<typeof inside>['cho']>) => number[]) => {
    const E = inside('nghieng-mat-phia-sang'),
      all = E.cho(),
      a = all.find((n) => n.phan === 'tay' && n.ben === 'L')!.px,
      b = to(all)
    E.bat(a[0]!, a[1]!)
    for (let i = 1; i <= 24; i++) E.toi(a[0]! + ((b[0]! - a[0]!) * i) / 24, a[1]! + ((b[1]! - a[1]!) * i) / 24)
    const label = E.S.nhan
    E.tha()
    return { E, label }
  }
  it('đưa lên gần cằm thì tay chống cằm', () => {
    const { E, label } = drag((all) => {
      const head = all.find((n) => n.phan === 'dau')!.px,
        chest = all.find((n) => n.phan === 'nguc')!.px
      return [head[0]!, head[1]! + (chest[1]! - head[1]!) * 0.72]
    })
    expect(label).toBe('Chống cằm')
    expect(E.cauDangNoi()).toContain('chống nhẹ dưới cằm')
  })
  it('đưa ra xa người thì tay dang ra, không hít vào đâu', () => {
    const { E, label } = drag((all) => {
      const chest = all.find((n) => n.phan === 'nguc')!.px
      return [chest[0]! - 170, chest[1]! + 10]
    })
    expect(label).toBeNull()
    expect(E.cauDangNoi()).toMatch(/dang ngang sang bên|đưa nhẹ ra xa người/)
  })
})

describe('kéo chân', () => {
  const pull = (part: string, side: 'L' | 'R', dx: number, dy: number, first?: string) => {
    const E = inside('dung-tay-dut-tui')
    if (first) {
      E.chonPhan('chan')
      if (E.S.chon!.ben !== side) E.chonPhan('chan')
      E.apKieu(first)
    }
    const find = () => E.cho().find((n) => n.phan === part && n.ben === side)!.px,
      before = may.khopCua(E.S.nguoi[0]) as Joints,
      a = find()
    E.bat(a[0]!, a[1]!)
    for (let i = 1; i <= 16; i++) E.toi(a[0]! + (dx * i) / 16, a[1]! + (dy * i) / 16)
    E.tha()
    const b = find()
    return { E, before, after: may.khopCua(E.S.nguoi[0]) as Joints, miss: Math.hypot(b[0]! - a[0]! - dx, b[1]! - a[1]! - dy) }
  }
  it.each(['L', 'R'] as const)('nhấc gối %s: gối đi đúng theo ngón tay và co ra phía máy', (side) => {
    for (const dy of [-20, -45, -75]) {
      const { E, after, miss } = pull('goi', side, 6, dy)
      expect(miss, String(dy)).toBeLessThan(3)
      expect(after['goi' + side]![2] - after['hong' + side]![2], String(dy)).toBeGreaterThan(0.1)
      expect(E.cauDangNoi()).toBe('Co một gối lên, đứng bằng chân kia')
    }
  })
  it('bước rộng: hông đi theo tới giữa hai chân, người không khuỵu xuống', () => {
    const { before, after } = pull('chan', 'L', -70, 10),
      [a, b] = [after.coL![0], after.coR![0]]
    expect(b - a).toBeGreaterThan(0.45)
    expect(after.hongG![0]).toBeGreaterThan(a + 0.12)
    expect(after.hongG![0]).toBeLessThan(b - 0.12)
    expect(before.hongG![1] - after.hongG![1]).toBeLessThan(0.12)
  })
  it('hạ chân đang co xuống đất thì người vẫn đứng cao như cũ', () => {
    const { before, after } = pull('chan', 'R', 40, 120, 'coi')
    expect(after.coR![1]).toBeLessThan(0.1)
    expect(Math.abs(before.hongG![1] - after.hongG![1])).toBeLessThan(0.05)
  })
})

describe('kết quả', () => {
  it('chưa chỉnh gì thì chỗ đứng giữ nguyên', () => {
    const s = spot('gio-thoi-toc', { mirrored: true }),
      e = open(s)
    expect(e.changed).toBe(false)
    expect(applyPoseEdit(s, e)).toEqual({ ...s, edit: null })
  })
  it('chỉ câu của phần đã chỉnh mới đổi, bài tạo dáng chạy theo dáng mới', () => {
    const s = spot('dung-tay-dut-tui'),
      e = open(s)
    e.pick('chan')
    e.applyPreset('cheo')
    const t = applyPoseEdit(s, e),
      old = poseLesson(s).steps.map((q) => q.lines),
      now = poseLesson(t).steps.map((q) => q.lines)
    expect(now[2]).toEqual(['Bắt chéo một chân ra trước'])
    expect([now[1], now[4], now[5]]).toEqual([old[1], old[4], old[5]])
    expect(poseLesson(t).title).toBe(poseById('dung-tay-dut-tui')!.title)
  })
  it('lưu thành JSON rồi đọc lại vẫn là dáng đó', () => {
    const s = spot('ngoi-ghe-bat-cheo'),
      e = open(s)
    e.pick('tay')
    e.applyPreset('cam')
    e.turnStart()
    e.turn(20)
    e.turnEnd()
    const t = applyPoseEdit(s, e),
      back = JSON.parse(JSON.stringify(t)) as Spot
    expect(poseLesson(back).steps).toEqual(poseLesson(t).steps)
    expect(back.edit!.figure).toEqual(t.edit!.figure)
    const again = open(back)
    expect(again.changed).toBe(true)
    again.reset()
    expect(applyPoseEdit(back, again)).toEqual({ ...s, edit: null })
  })
  it('chỉnh trên dáng đang lật rồi về gốc thì vẫn đang lật', () => {
    const s = spot('dung-canh-cua-so', { mirrored: true }),
      e = open(s)
    e.pick('dau')
    e.applyPreset('may')
    const t = applyPoseEdit(s, e)
    expect(t.mirrored).toBe(false)
    const again = open(t)
    again.reset()
    expect(applyPoseEdit(t, again).mirrored).toBe(true)
  })
  it('dáng nhóm: kéo ra xa nhau thì thôi bảo chạm vai, khoác vai', () => {
    for (const p of poses.filter((v) => v.people === 2)) {
      const s = spot(p.id),
        e = open(s)
      for (let i = 0; i < 8; i++) e.spread(0.08)
      const said = poseLesson(applyPoseEdit(s, e))
        .steps.slice(1)
        .flatMap((q) => q.lines)
        .join('. ')
      expect(said, p.id).toMatch(/cách nhau (nửa|một) bước/)
      expect(said, p.id).not.toMatch(/chạm nhau|sát nhau|khoác vai|chồng nhẹ|chạm vai|chạm lưng|Chạm đầu|chạm nhẹ, cười|nắm nhau|Ôm vai/)
    }
  })
  it('dáng nhóm: đổi một người thì mỗi người một câu, phần không ai đổi giữ câu chung', () => {
    const s = spot('hai-nguoi-khoac-vai'),
      e = open(s)
    e.pick('chan')
    e.applyPreset('cheo')
    const t = poseLesson(applyPoseEdit(s, e)).steps
    expect(t[2]!.lines).toHaveLength(2)
    expect(t[5]!.lines).toEqual(poseLesson(s).steps[5]!.lines)
  })
  it('đổi dáng thì bỏ phần đã chỉnh', () => {
    const s = spot('gio-thoi-toc'),
      e = open(s)
    e.pick('tay')
    e.applyPreset('gio')
    expect(changePose(applyPoseEdit(s, e), 'nhin-qua-vai')).toMatchObject({ edit: null, shot: null })
  })
  it('lật chỗ đã chỉnh hai lần thì về như cũ', () => {
    const s = spot('gio-thoi-toc', { shot: { frame: { height: 1.4, faceX: 0.3, faceY: 0.33 } } })
    expect(mirrorSpot(s).shot!.frame!.faceX).toBeCloseTo(0.7, 9)
    expect(mirrorSpot(mirrorSpot(s)).shot!.frame!.faceX).toBeCloseTo(0.3, 9)
  })
  it('lưu thành dáng của người dùng, từ chối khung xương hỏng', () => {
    const e = open(spot('gio-thoi-toc'))
    e.pick('tay')
    e.applyPreset('vay')
    const r = e.result(),
      pose = { ...poseById('gio-thoi-toc')!, id: 'cua-toi-1', title: 'Vẫy chào', model: r.model }
    registerPose(pose, r.basePoseId, r.figure)
    expect(poseLesson(spot('cua-toi-1')).title).toBe('Vẫy chào')
    // dáng tự lưu cũng là một dáng gốc: mở ra thì chưa đổi gì, chỉnh tiếp rồi "Về gốc" thì về đúng nó
    const mine = spot('cua-toi-1'),
      again = open(mine)
    expect(again.changed).toBe(false)
    again.pick('chan')
    again.applyPreset('cheo')
    const t = JSON.parse(JSON.stringify(applyPoseEdit(mine, again))) as Spot
    expect(t.edit!.basePoseId).toBe('cua-toi-1')
    expect(poseLesson(t).title).toBe('Vẫy chào')
    expect(poseLesson(t).steps[4]!.lines).toEqual(poseLesson(mine).steps[4]!.lines)
    const back = open(t)
    back.reset()
    expect(applyPoseEdit(t, back)).toEqual({ ...mine, edit: null })
    expect(isFigure(r.figure, 1)).toBe(true)
    expect(isFigure(r.figure, 2)).toBe(false)
    expect(isFigure({ ...r.figure, nguoi: [{ L: { chan: [NaN, 0] }, R: { chan: [0, 0] } }] })).toBe(false)
    expect(isFigure({ do: 'khong' })).toBe(false)
    expect(() => registerPose({ ...pose, id: 'cua-toi-2' }, r.basePoseId, { do: 'khong', nguoi: [] })).toThrow()
  })
})
