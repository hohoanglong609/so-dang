// Chỉnh cách chụp ngay trên khung ngắm: khung kéo tới đâu thì bài chỉ người chụp nói đúng tới đó.
import { describe, expect, it } from 'vitest'
import { applyShotEdit, editShot, moveSpot, poses, setSide, shootLesson, type OverviewPhoto, type ShotEditor, type Spot } from '../src/ve'
import { doChup } from '../src/ve/may/hinh.js'
import { mocNguoi } from '../src/ve/may/khung-rieng.js'
import type { ChoMay } from '../src/ve/may/kieu.js'

const photo: OverviewPhoto = { id: 'doc', image: null as never, width: 1650, height: 2200, focal35: 26, horizon: 0.5, number: 1 }
const spot = (o: Partial<Spot> = {}): Spot => ({ poseId: 'dung-tay-dut-tui', x: 0.46, y: 0.86, scale: 0.24, mirrored: false, side: null, light: 'deu', stand: null, camera: null, why: null, clean: [], ...o })
const open = (s = spot()): ShotEditor => {
  const e = editShot(photo, s)
  e.resize(390, 580)
  return e
}
const lines = (s: Spot) => shootLesson(photo, s).steps.map((q) => q.lines[0]!)
const pan = (e: ShotEditor, dx: number, dy: number) => {
  e.grab(195, 250)
  for (let i = 1; i <= 10; i++) e.drag(195 + (dx * i) / 10, 250 + (dy * i) / 10)
  e.release()
}
const zoomBy = (e: ShotEditor, k: number, x = 195, y = 200) => {
  e.pinchStart(x, y)
  e.pinch(k, 0, 0)
  e.pinchEnd()
  e.release()
}

describe('mở ra', () => {
  it('chưa đụng gì thì giống hệt gợi ý', () => {
    const e = open()
    expect(e.changed).toBe(false)
    expect(e.result()).toEqual({ shot: null, side: null })
    expect(e.now).toEqual({ framing: 'toan_than', orientation: 'doc', zoom: '1x', cameraHeight: 'ngang_hong', side: 'giua' })
    expect(shootLesson(photo, applyShotEdit(spot(), e)).steps).toEqual(shootLesson(photo, spot()).steps)
  })
})

describe('kéo khung', () => {
  it('kéo hình sang trái thì người về vạch dọc bên trái và bài nói đúng thế', () => {
    const e = open()
    pan(e, -52, 0)
    expect(e.now.side).toBe('trai')
    expect(e.result().shot!.frame!.faceX).toBeCloseTo(1 / 3, 6)
    expect(lines(applyShotEdit(spot(), e))).toContain('Đặt người ở vạch dọc bên trái')
  })
  it('thả tay thì vạch lưới nằm đúng một mốc trên người', () => {
    for (const dy of [-120, -70, -30, 20, 45]) {
      const e = open()
      pan(e, 0, dy)
      expect(e.summary.align.join(), String(dy)).toMatch(/Đưa vạch (trên|dưới) ngang (đỉnh đầu|chân mày|cằm|vai|eo|hông|đầu gối)|chân sát mép dưới/)
    }
  })
  it('chụm to nhỏ kiểu gì mép dưới cũng không cắt ngang gối, cổ chân, cổ', () => {
    for (let k = 0.5; k < 4; k *= 1.09) {
      const e = open()
      zoomBy(e, k)
      const phu = shootLesson(photo, applyShotEdit(spot(), e))
        .steps.map((q) => q.note ?? '')
        .join(' ')
      expect(phu, k.toFixed(2)).not.toContain('Đang cắt')
    }
  })
  it('vào gần thì tự đổi sang zoom lớn hơn để người chụp không phải đứng sát mặt', () => {
    const e = open()
    zoomBy(e, 3.2, 195, 170)
    expect(e.now.framing).toBe('can_mat')
    expect(e.now.zoom).not.toBe('1x')
    expect(e.summary.meters).toBeGreaterThan(0.8)
  })
  it('bỏ dở thì khung về chỗ cũ, hoàn tác về đúng gợi ý', () => {
    const e = open()
    e.grab(195, 250)
    e.drag(150, 220)
    e.cancel()
    expect(e.changed).toBe(false)
    pan(e, -60, -20)
    expect(e.changed).toBe(true)
    e.undo()
    expect(e.changed).toBe(false)
    e.redo()
    expect(e.changed).toBe(true)
    e.reset()
    expect(e.changed).toBe(false)
  })
})

describe('nút bấm', () => {
  it.each([
    ['can_mat', 'Cận mặt'],
    ['nua_nguoi', 'Nửa người'],
    ['toan_than', 'Toàn thân'],
    ['canh_rong', 'Cảnh rộng'],
  ] as const)('cỡ khung %s', (id, title) => {
    const e = open()
    e.setFraming(id)
    expect(e.now.framing).toBe(id)
    expect(e.summary.title).toBe(title)
    expect(shootLesson(photo, applyShotEdit(spot(), e)).facts.framing).toBe(id)
  })
  it('đổi zoom thì khung giữ nguyên, chỗ đứng đổi', () => {
    const e = open(),
      a = shootLesson(photo, spot()).facts
    e.setZoom('2x')
    const b = shootLesson(photo, applyShotEdit(spot(), e)).facts
    expect(b.frame).toEqual(a.frame)
    expect(b.meters / a.meters).toBeCloseTo(2, 6)
  })
  it('lùi một bước rồi tiến một bước thì về đúng số bước cũ', () => {
    const e = open(),
      n = e.summary.steps
    e.walk(1)
    expect(e.summary.steps).toBe(n + 1)
    e.walk(-1)
    expect(e.summary.steps).toBe(n)
    e.walk(-20)
    expect(e.summary.steps).toBe(1)
  })
  it('độ cao máy đi vào câu chỉ người chụp', () => {
    const e = open()
    e.setCameraHeight('ngang_goi')
    expect(lines(applyShotEdit(spot(), e))[1]).toMatch(/ngồi xuống, để máy ngang gối$/)
    e.setCameraHeight('ngang_hong')
    expect(lines(applyShotEdit(spot(), e))[1]).toMatch(/hạ máy ngang hông$/)
  })
  it('cầm ngang rồi đặt người sang phải', () => {
    const e = open()
    e.setOrientation('ngang')
    e.setSide('phai')
    const f = shootLesson(photo, applyShotEdit(spot(), e)).facts
    expect(f.orientation).toBe('ngang')
    expect(f.side).toBe('phai')
    expect(f.frame.width / f.frame.height).toBeCloseTo(4 / 3, 6)
  })
})

describe('cột đặt người', () => {
  const SIDES = ['trai', 'giua', 'phai'] as const,
    AT = { trai: 1 / 3, giua: 1 / 2, phai: 2 / 3 }
  it('đứng sát mép tấm ảnh vẫn vào đúng cột đã chọn, lời nói đúng cột đó', () => {
    for (const x of [0.15, 0.3, 0.7, 0.85])
      for (const framing of ['toan_than', 'nua_nguoi', 'can_mat'] as const)
        for (const orientation of ['doc', 'ngang'] as const)
          for (const side of SIDES) {
            const s = spot({ x }),
              e = open(s),
              where = `${x} ${framing} ${orientation} ${side}`
            e.setFraming(framing)
            e.setOrientation(orientation)
            e.setSide(side)
            expect(e.now.side, where).toBe(side)
            const l = shootLesson(photo, applyShotEdit(s, e)),
              f = l.facts.frame
            // mặt lệch bàn chân không quá 10 cm
            expect(Math.abs(x * photo.width - f.x - AT[side] * f.width) / (s.scale * photo.height), where).toBeLessThan(0.1)
            expect(l.steps.map((q) => q.lines[0]).join(), where).toMatch({ trai: /vạch dọc bên trái/, giua: /cột giữa/, phai: /vạch dọc bên phải/ }[side])
          }
  })
  it('nút Trái, Giữa, Phải ngoài màn cảnh dời đúng khung đã tự kéo', () => {
    const e = open()
    pan(e, -80, -30)
    const s = applyShotEdit(spot(), e),
      f = s.shot!.frame!
    expect(setSide(s, 'phai').shot!.frame).toEqual({ ...f, faceX: 2 / 3 })
    expect(lines(setSide(s, 'phai'))).toContain('Đặt người ở vạch dọc bên phải')
    expect(setSide(spot(), 'trai')).toEqual({ ...spot(), side: 'trai' })
  })
  it('đổi cỡ khung thì giữ cột đã đặt', () => {
    const e = open()
    e.setSide('phai')
    e.setFraming('nua_nguoi')
    expect(e.now.side).toBe('phai')
    pan(e, -52 * 2, 0)
    expect(e.now.side).toBe('trai')
    e.setFraming('can_mat')
    expect(e.now.side).toBe('trai')
  })
})

describe('sa bàn chỗ đứng', () => {
  it('kéo nền thì xoay sa bàn, không đổi cách chụp', () => {
    const e = open()
    e.setView('place')
    e.grab(20, 80)
    e.drag(90, 120)
    e.release()
    expect(e.changed).toBe(false)
  })
})

describe('dời chỗ đã chỉnh', () => {
  it('khung đi theo người, lời AI viết cho chỗ cũ thì bỏ khi đi xa', () => {
    const e = open()
    pan(e, -52, 0)
    const s = applyShotEdit(spot({ stand: 'Đứng trước tường', camera: 'Đứng giữa sân', why: 'Nền trống.' }), e),
      near = moveSpot(photo, s, 0.02, 0),
      far = moveSpot(photo, s, 0.3, -0.05)
    expect(near.stand).toBe('Đứng trước tường')
    expect([far.stand, far.camera, far.why]).toEqual([null, null, null])
    expect(far.shot).toEqual(s.shot)
    expect(shootLesson(photo, far).facts.side).toBe('trai')
  })
})

describe('soát đợt 1', () => {
  const IDS = ['dung-tay-dut-tui', 'nhin-qua-vai', 'dung-xoay-tay-dua-len', 'ngoi-bac-thang-chong-cam', 'dung-ngua-mat-don-nang']
  const machine = (s: Spot): ChoMay => {
    const f = s.shot!.frame!
    return { id: s.poseId, x: s.x, y: s.y, s: s.scale, lat: s.mirrored, ben: s.side, may: { khung: { cao: f.height, u: f.faceX, v: f.faceY }, huong: s.shot!.orientation, zoom: s.shot!.zoom, cao: s.shot!.cameraHeight } } as ChoMay
  }
  /** Vạch và mốc mà câu nói tới lệch nhau bao nhiêu phần khung */
  const off = (s: Spot): number => {
    const step = shootLesson(photo, s).steps.find((q) => q.kind === 'vach' || q.kind === 'chan')!
    const m = /Đưa vạch (trên|dưới) ngang (.+)$/.exec(step.lines[0]!)
    const Q = doChup({ id: 'doc', hinh: null as never, w: 1650, h: 2200, focal35: 26, chanTroi: 0.5, tam: 1 }, machine(s)),
      at = mocNguoi(Q).find((v: { ten: string }) => v.ten === (m ? m[2] : 'bàn chân'))!
    return Math.abs((at.y - Q.khung.y) / Q.khung.h - (m ? (m[1] === 'trên' ? 1 / 3 : 2 / 3) : 0.94))
  }
  it('kéo lên xuống tới đâu, thả tay cũng có một mốc nằm đúng vạch mà câu nói', () => {
    for (const poseId of IDS)
      for (let dy = -150; dy <= 150; dy += 12.5) {
        const s = spot({ poseId }),
          e = open(s)
        pan(e, 0, dy)
        const after = applyShotEdit(s, e)
        if (after.shot?.frame) expect(off(after), `${poseId} ${dy}`).toBeLessThan(0.005)
      }
  })
  it('kéo lệch khỏi cột rồi đổi cỡ thì về cột gần nhất, không nhảy sang cột bấm trước', () => {
    const e = open()
    e.setSide('phai')
    pan(e, -130, 0)
    e.setFraming('nua_nguoi')
    expect(e.now.side).toBe('trai')
  })
  it('bấm Trái, Phải thì người nằm về đúng phía đó và câu nói đúng phía đó, đủ 1 người, đủ cỡ khung', () => {
    for (const p of poses.filter((v) => v.people === 1))
      for (const framing of ['can_mat', 'nua_nguoi', 'toan_than'] as const)
        for (const side of ['trai', 'phai'] as const) {
          const s = setSide({ ...spot({ poseId: p.id }), shot: { framing } }, side),
            said = lines(s).join('. '),
            where = `${p.id} ${framing} ${side}`
          expect(said, where).toContain(side === 'trai' ? 'trái' : 'phải')
          expect(said, where).not.toContain('chính giữa.')
        }
  })
})
