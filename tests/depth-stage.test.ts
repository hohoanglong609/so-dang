// Sân chọn vật tạo chiều sâu, chạy không cần màn hình: chạm, khoanh, đổi tên, hoàn tác, và lúc vật không dùng được.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { depthScene } from '../src/data/sample-scene'
import { editDepth, type DepthEditor } from '../src/ui/edit/depth-stage'
import { OBJECTS } from '../src/core/depth-object'
import { poseById, poses, shootLesson, type OverviewPhoto, type Spot } from '../src/ve'

// Không có canvas thì không đọc được điểm ảnh: vật được đoán theo chỗ chạm, đúng như trên máy chặn đọc điểm ảnh
beforeAll(() => vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) }))
afterAll(() => void vi.unstubAllGlobals())

const photo: OverviewPhoto = { id: 'thu', image: null as never, width: 1200, height: 1600, focal35: 26, horizon: 0.5, number: 1 },
  spot = (o: Partial<Spot> = {}): Spot => ({ poseId: 'dung-tay-dut-tui', x: 0.4, y: 0.8, scale: 0.2, mirrored: false, side: null, light: 'trai', stand: 'Đứng chỗ cũ', camera: 'Chỗ cũ', why: 'Vì', clean: [], ...o }),
  /** Hình rộng 300 cao 400, ảnh 3:4 nằm vừa khít: 1 điểm = 1/300 bề rộng ảnh */
  open = (s: Spot): DepthEditor => {
    const e = editDepth(photo, s)
    e.resize(300, 400)
    return e
  },
  tap = (e: DepthEditor, x: number, y: number) => {
    e.grab(x * 300, y * 400)
    return e.release()
  },
  stroke = (e: DepthEditor, points: [number, number][]) => {
    e.grab(points[0]![0] * 300, points[0]![1] * 400)
    for (const [x, y] of points.slice(1)) e.drag(x * 300, y * 400)
    return e.release()
  },
  ring = (x: number, y: number, rx: number, ry: number): [number, number][] => Array.from({ length: 30 }, (_, i) => [x + rx * Math.cos((i / 29) * 6.3), y + ry * Math.sin((i / 29) * 6.3)]),
  way = (s: Spot) => shootLesson(photo, s).facts.depth

describe('chạm và khoanh', () => {
  it('chạm lối đi: có bài đường dẫn, người ra giữa đường, lưu lại là dùng được', () => {
    const e = open(spot())
    expect([e.object, e.summary, e.changed, e.canUndo]).toEqual([null, null, false, false])
    expect(tap(e, 0.5, 0.9)).toBe('tap')
    expect(e.object).toBe('loi_di')
    expect(e.summary).toEqual({ title: 'Đường dẫn vào người', stand: expect.stringContaining('hạ máy ngang hông'), align: 'Để lối đi chạy tới chân người' })
    const s = e.result()
    expect(way(s)).toBe('duong_dan')
    expect(s.x).toBeCloseTo(0.5, 2)
    expect(s).toMatchObject({ poseId: 'dung-tay-dut-tui', shot: null, stand: null })
  })
  it('khoanh quanh cổng thì khung vật là nét khoanh', () => {
    const e = open(spot())
    expect(stroke(e, ring(0.5, 0.5, 0.25, 0.25))).toBe('drag')
    expect(e.object).toBe('cong')
    const box = e.result().depth!.box!
    ;[250, 250, 750, 750].forEach((v, i) => expect(Math.abs(box[i]! - v)).toBeLessThan(12))
    expect(way(e.result())).toBe('khung_trong_khung')
  })
  it('quẹt một nét ngang qua vật thì tính như chạm vào giữa nét', () => {
    const a = open(spot()),
      b = open(spot())
    stroke(a, [[0.3, 0.9], [0.4, 0.9], [0.5, 0.9], [0.6, 0.9], [0.7, 0.9]])
    tap(b, 0.5, 0.9)
    expect(a.object).toBe('loi_di')
    expect(a.result().depth).toEqual(b.result().depth)
  })
  it('chạm ra ngoài tấm ảnh thì không tính', () => {
    const e = open(spot())
    e.resize(300, 600) // ảnh nằm giữa, trên dưới trống 100 điểm
    e.grab(150, 40)
    expect(e.release()).toBeNull()
    expect(e.canUndo).toBe(false)
  })
  it('đang xem Ảnh sẽ ra thì chạm không đổi gì, hai ngón đặt xuống thì bỏ nét đang vẽ', () => {
    const e = open(spot())
    e.setView('result')
    expect(tap(e, 0.5, 0.9)).toBeNull()
    e.setView('scene')
    e.grab(150, 300)
    e.drag(200, 300)
    expect(e.busy).toBe(true)
    e.pinchStart(150, 300)
    expect([e.busy, e.release(), e.canUndo]).toEqual([false, null, false])
  })
})

describe('đổi tên vật', () => {
  it('cùng loại thì chỉ đổi chữ, khác loại thì đo lại từ chỗ chạm', () => {
    const e = open(spot())
    tap(e, 0.5, 0.9)
    const path = e.result().depth!
    e.choose('bac_thang')
    expect(e.result().depth).toEqual({ ...path, label: 'bậc thang' })
    e.choose('vung_nuoc')
    expect(e.result().depth).toMatchObject({ kind: 'phan_chieu', label: 'vũng nước' })
    expect(e.result().depth!.box).not.toEqual(path.box)
    expect(way(e.result())).toBe('phan_chieu')
  })
  it('đã khoanh thì giữ nét khoanh dù đổi sang loại khác', () => {
    const e = open(spot())
    stroke(e, ring(0.5, 0.5, 0.25, 0.25))
    const box = e.result().depth!.box
    e.choose('khung_cua')
    expect(e.result().depth).toEqual({ kind: 'khung_trong_khung', label: 'khung cửa', box })
  })
  it('chưa chạm vào đâu mà chọn tên thì lấy chỗ vật đó hay nằm, tên nào cũng ra bài', () => {
    for (const [id, kind] of [
      ['con_duong', 'duong_dan'],
      ['cong', 'khung_trong_khung'],
      ['ngon_nui', 'nen_xa'],
      ['khom_hoa', 'tien_canh'],
      ['san_bong', 'phan_chieu'],
      ['buc_tuong', 'tach_nen'],
    ] as const) {
      const e = open(spot())
      e.choose(id)
      expect(e.problem, id).toBeNull()
      expect(way(e.result()), id).toBe(kind)
    }
  })
  it('chọn lại đúng tên đang có thì không thêm một bước hoàn tác', () => {
    const e = open(spot())
    tap(e, 0.5, 0.9)
    e.choose('loi_di')
    e.undo()
    expect(e.canUndo).toBe(false)
  })
})

describe('hoàn tác', () => {
  it('lùi, tới, về gốc', () => {
    const from = spot(),
      e = open(from)
    tap(e, 0.5, 0.9)
    e.choose('cong')
    e.undo()
    expect(e.object).toBe('loi_di')
    e.undo()
    expect([e.object, e.changed, e.canUndo, e.canRedo]).toEqual([null, false, false, true])
    expect(e.result()).toBe(from)
    e.redo()
    e.redo()
    expect(e.object).toBe('cong')
    e.reset()
    expect([e.object, e.changed, e.canUndo]).toEqual([null, false, true])
    expect(e.result()).toBe(from)
    e.undo()
    expect(e.object).toBe('cong')
  })
})

describe('cảnh AI đã chọn vật sẵn', () => {
  const gate = depthScene.shots.find((s) => s.spot.depth?.kind === 'khung_trong_khung')!.spot
  it('mở ra thấy bài đang có, tên riêng của AI thì không sáng nút nào', () => {
    const e = open(gate)
    expect([e.object, e.summary?.title, e.changed]).toEqual([null, 'Khung trong khung', false])
    expect(e.result()).toBe(gate)
    expect(open({ ...gate, depth: { ...gate.depth!, label: 'cổng' } }).object).toBe('cong')
  })
  it('AI chọn nhầm: chạm lại vật đúng thì bài soạn lại theo vật mới', () => {
    const e = open(gate)
    tap(e, 0.5, 0.92)
    expect(e.object).toBe('loi_di')
    expect(way(e.result())).toBe('duong_dan')
  })
  it('AI khoanh đúng mà gọi sai tên: chọn tên, khung giữ nguyên', () => {
    const e = open(gate)
    e.choose('vom_cay')
    expect(e.result().depth).toEqual({ kind: 'khung_trong_khung', label: 'vòm cây', box: gate.depth!.box })
  })
  it('khung đã tự kéo cho bài cũ thì bỏ, để bài mới tự tính khung', () => {
    const e = open({ ...gate, shot: { zoom: '3x', framing: 'nua_nguoi' } })
    tap(e, 0.5, 0.92)
    expect(e.result().shot).toBeNull()
  })
})

describe('vật chưa dùng được', () => {
  it('ngồi bệt thì báo, đổi sang dáng đứng là có bài', () => {
    const e = open(spot({ poseId: 'ngoi-bet-om-goi' }))
    expect(poseById('ngoi-bet-om-goi')).toBeDefined()
    tap(e, 0.5, 0.9)
    expect([e.problem, e.canStand, e.summary]).toEqual(['Dáng này chưa hợp với lối đi', true, null])
    expect(way(e.result())).toBeNull()
    e.stand()
    expect([e.problem, e.canStand]).toEqual([null, false])
    expect(way(e.result())).toBe('duong_dan')
    e.undo()
    expect(e.canStand).toBe(true)
  })
  it('ba người: có vật xa và vật che góc, chưa có cổng, đường, nước', () => {
    const three = spot({ poseId: 'ba-nguoi-vai-chong-vai' })
    expect(poseById(three.poseId)?.people).toBe(3)
    const e = open(three)
    e.choose('cong')
    expect([e.problem, e.canStand]).toEqual(['Ba người thì chưa có bài với cổng', false])
    e.choose('toa_nha')
    expect(e.problem).toBeNull()
  })
  it('dáng nào gặp vật nào cũng có lối ra: có bài ngay, đổi dáng đứng là có, hoặc nói rõ vì sao', () => {
    const told: Record<string, number> = {}
    for (const p of poses)
      for (const o of OBJECTS) {
        const e = open(spot({ poseId: p.id }))
        e.choose(o.id)
        const name = `${p.id} với ${o.id}`
        if (e.canStand) {
          expect(e.problem, name).toMatch(/^Dáng này chưa hợp với /)
          e.stand()
        }
        if (e.problem) told[`${p.people} người`] = (told[`${p.people} người`] ?? 0) + 1
        else expect(way(e.result()), name).toBe(o.kind)
      }
    // Chỉ nhóm ba người mới có vật không dùng được
    expect(Object.keys(told)).toEqual(['3 người'])
  })
  it('khoanh một vật lơ lửng ở xa rồi gọi nó là khóm hoa', () => {
    const e = open(spot())
    stroke(e, ring(0.5, 0.35, 0.1, 0.06))
    e.choose('khom_hoa')
    expect([e.problem, e.canStand]).toEqual(['Khóm hoa ở xa quá, chọn thứ gần máy hơn', false])
  })
  it('bấm Xong lúc vật đang chọn không dùng được thì lưu lần chọn được gần nhất', () => {
    const e = open(spot())
    tap(e, 0.5, 0.9)
    const good = e.result()
    stroke(e, ring(0.5, 0.35, 0.1, 0.06))
    e.choose('khom_hoa')
    expect(e.problem).not.toBeNull()
    expect(e.result().depth).toMatchObject({ kind: 'nen_xa' })
    const only = open(spot({ poseId: 'ngoi-bet-om-goi' }))
    tap(only, 0.5, 0.9)
    expect(only.result().depth).toBeUndefined()
    expect(good.depth!.kind).toBe('duong_dan')
  })
  it('dáng hay cầm máy ngang thì cầm dọc lại để có bài', () => {
    const wide = spot({ shot: { orientation: 'ngang' } }),
      e = open(wide)
    expect(e.landscape).toBe(true)
    tap(e, 0.5, 0.9)
    expect([e.problem, e.landscape]).toEqual([null, false])
  })
  it('vật không dùng được thì ảnh sẽ ra vẫn là ảnh của lần chọn trước, đúng chiều dọc ngang của nó', () => {
    const e = open(spot({ shot: { orientation: 'ngang' } }))
    stroke(e, ring(0.5, 0.35, 0.1, 0.06))
    e.choose('khom_hoa')
    expect(e.problem).not.toBeNull()
    e.undo()
    e.undo()
    expect(e.landscape).toBe(true)
    e.redo()
    expect(e.landscape).toBe(false)
    const only = open(spot({ shot: { orientation: 'ngang' }, poseId: 'ngoi-bet-om-goi' }))
    tap(only, 0.5, 0.9)
    expect([only.problem === null, only.landscape]).toEqual([false, true])
  })
})
