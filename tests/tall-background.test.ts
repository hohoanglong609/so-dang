// Vật ở xa mà cao: nhà thờ, tòa nhà, ngọn tháp đứng gần. Zoom vào thì mất đỉnh, nên bài đổi sang ngồi xuống và để 1x.
import { describe, expect, it } from 'vitest'
import { depthScene } from '../src/data/sample-scene'
import { doChup } from '../src/ve/may/hinh.js'
import { nenMoi } from '../src/ve/may/chieu-sau.js'
import { shootLesson, type Box, type OverviewPhoto, type Spot } from '../src/ve'

const base = depthScene.shots.find((s) => s.spot.depth?.kind === 'nen_xa')!.spot

describe('vật ở xa mà cao', () => {
  const place = (horizon: number): OverviewPhoto => ({ id: `cao-${horizon}`, image: null as never, width: 1200, height: 1600, focal35: 26, horizon, number: 1 }),
    stand = (horizon: number, y: number, box: Box, o: Partial<Spot> = {}): Spot => ({ ...base, poseId: 'dung-tay-dut-tui', x: 0.5, y, scale: (y - horizon) / 1.5, depth: { kind: 'nen_xa', label: 'tòa nhà', box }, low: false, ...o }),
    TALL: [string, number, number, Box][] = [
      ['tháp bên trái phố', 0.56, 0.86, [60, 95, 570, 245]],
      ['nhà thờ ngửa máy chụp', 0.85, 0.96, [85, 60, 860, 960]],
      ['nhà cao giữa ảnh', 0.5, 0.8, [40, 300, 510, 700]],
    ],
    /** Nóc vật nằm ở đâu trong khung sẽ chụp: 0 là mép trên, 1 là mép dưới */
    roof = (p: OverviewPhoto, s: Spot) => {
      const Q = doChup({ id: p.id, hinh: p.image, w: p.width, h: p.height, focal35: p.focal35, chanTroi: p.horizon, tam: 1 }, { id: s.poseId, x: s.x, y: s.y, s: s.scale, lat: false, ben: null, sang: s.light, nang: null, don: [], sau: { loai: 'nen_xa', ten: 'tòa nhà', hop: s.depth!.box }, may: s.shot?.orientation && { huong: s.shot.orientation } } as never) as never as {
          mat: { x: number }
          sau: { phong: number }
          ha: number
          khung: { y: number; h: number }
        },
        N = nenMoi([Q.mat.x, p.horizon * p.height, s.y * p.height], Q.sau.phong, Q.ha)
      return (N.xa(0, (s.depth!.box![0] / 1000) * p.height)[1] - Q.khung.y) / Q.khung.h
    }
  it.each(TALL)('%s: để 1x, ngồi xuống, lấy trọn nó phía sau', (_, hz, y, box) => {
    const p = place(hz),
      s = stand(hz, y, box),
      l = shootLesson(p, s)
    expect(l.title).toBe('Lấy trọn phía sau')
    expect(l.facts).toMatchObject({ depth: 'nen_xa', zoom: '1x', framing: 'toan_than', cameraHeight: 'ngang_goi', orientation: 'doc' })
    expect(l.steps[0]!.lines[0]).toBe('Đừng cắt mất đỉnh tòa nhà')
    expect(l.steps.find((b) => b.kind === 'sau')!.lines[0]).toBe('Canh cho thấy trọn tòa nhà')
    expect(l.facts.meters).toBeCloseTo(2.9, 1)
    // Nóc nằm trong khung, dưới mép trên, và người vẫn đứng trong khung chứ không thành cái chấm
    expect(roof(p, s)).toBeGreaterThan(0.01)
    expect(roof(p, s)).toBeLessThan(0.45)
  })
  it('đặt người ở cột nào cho khung khỏi thò ra ngoài tấm ảnh, và chừa chỗ cho vật', () => {
    const box: Box = [40, 330, 510, 670],
      side = (x: number) => shootLesson(place(0.5), { ...stand(0.5, 0.8, box), x }).facts.side
    expect([side(0.22), side(0.5), side(0.78)]).toEqual(['trai', 'giua', 'phai'])
  })
  it('đỉnh vẫn lọt khung khi zoom thì dạy như cũ: lùi xa rồi zoom', () => {
    const s = stand(0.5, 0.8, [342, 440, 525, 552])
    expect(shootLesson(place(0.5), s)).toMatchObject({ title: 'Kéo nền lại gần', facts: { zoom: '3x' } })
    expect(roof(place(0.5), s)).toBeGreaterThan(0.01)
  })
  it('đã tự chọn zoom hay tự kéo khung thì theo người dùng', () => {
    const [, hz, y, box] = TALL[0]!
    expect(shootLesson(place(hz), stand(hz, y, box, { shot: { zoom: '3x' } }))).toMatchObject({ title: 'Kéo nền lại gần', facts: { zoom: '3x' } })
  })
  it('hai người, ba người, dáng ngồi cũng lấy được trọn vật', () => {
    const [, hz, y, box] = TALL[0]!
    for (const poseId of ['hai-nguoi-di-canh-nhau', 'ba-nguoi-vai-chong-vai', 'ngoi-ghe-bat-cheo']) {
      const s = stand(hz, y, box, { poseId, shot: { orientation: 'doc' } })
      expect(shootLesson(place(hz), s).title, poseId).toBe('Lấy trọn phía sau')
      expect(roof(place(hz), s), poseId).toBeGreaterThan(0.01)
    }
  })
})
