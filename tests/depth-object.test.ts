// Chạm hoặc khoanh một vật trên ảnh: app đoán đó là gì, vật nằm từ đâu tới đâu, người đứng đâu. Ảnh thử được tô bằng tay ngay trong file này.
import { describe, expect, it } from 'vitest'
import {
  average,
  boxFromLoop,
  boxFromTap,
  edgesOf,
  findBase,
  findLandmark,
  findOpening,
  findShore,
  guessFromLoop,
  guessFromTap,
  isLoop,
  labelOf,
  objectById,
  OBJECTS,
  reachDown,
  settle,
  type Edges,
  type Point,
} from '../src/core/depth-object'
import { shootLesson, type Box, type OverviewPhoto, type Spot } from '../src/ve'

const HZ = 500,
  photo: OverviewPhoto = { id: 'thu', image: null as never, width: 1200, height: 1600, focal35: 26, horizon: HZ / 1000, number: 1 },
  spot = (o: Partial<Spot> = {}): Spot => ({ poseId: 'dung-tay-dut-tui', x: 0.5, y: 0.8, scale: 0.2, mirrored: false, side: null, light: 'trai', stand: 'Đứng chỗ cũ', camera: 'Chỗ cũ', why: 'Vì vật cũ', clean: [], ...o })

type Color = [number, number, number]
const SKY: Color = [176, 200, 226],
  WALL: Color = [214, 196, 170],
  FLOOR: Color = [150, 140, 128],
  DARK: Color = [70, 60, 55],
  LEAF: Color = [70, 118, 48]
/** Tô một tấm ảnh 180 x 240. Mỗi mảng là một hàm: điểm (x, y) tính phần nghìn có nằm trong mảng không */
const draw = (...parts: [Color, (x: number, y: number) => boolean][]): Edges => {
  const w = 180,
    h = 240,
    d = new Uint8ClampedArray(w * h * 4)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const c = parts.findLast(([, inside]) => inside(((i + 0.5) / w) * 1000, ((j + 0.5) / h) * 1000))![0]
      d.set([...c, 255], (j * w + i) * 4)
    }
  return edgesOf(d, w, h)
}
const all = () => true,
  rect =
    ([top, left, bottom, right]: Box) =>
    (x: number, y: number) =>
      x > left && x < right && y > top && y < bottom,
  /** Vòm: chữ nhật, nửa trên là nửa hình tròn. Ảnh cao hơn rộng nên tính theo mét trên ảnh */
  arch =
    ([top, left, bottom, right]: Box) =>
    (x: number, y: number) => {
      const r = ((right - left) / 2) * 0.75,
        dx = (x - (left + right) / 2) * 0.75
      return x > left && x < right && y < bottom && (y > top + r || Math.hypot(dx, y - top - r) < r)
    },
  near = (got: readonly number[], want: readonly number[], off: number) => got.forEach((v, i) => expect(Math.abs(v - want[i]!), `${got} so với ${want}`).toBeLessThanOrEqual(off))

/** Phố nhìn qua cổng vòm rộng 2,2 mét, chân cổng cách máy chừng 4,5 mét */
const GATE: Box = [270, 270, 745, 730],
  street = draw([WALL, all], [FLOOR, (_, y) => y > 745], [SKY, arch(GATE)], [FLOOR, (x, y) => arch(GATE)(x, y) && y > 500])

describe('thu nhỏ ảnh', () => {
  /** Ảnh to gấp k lần, tô từng điểm bằng một hàm */
  const big = (w: number, h: number, k: number, shade: (x: number, y: number) => number) => {
    const d = new Uint8ClampedArray(w * k * h * k * 4)
    for (let y = 0; y < h * k; y++)
      for (let x = 0; x < w * k; x++) {
        const v = shade(x, y)
        d.set([v, v, v, 255], (y * w * k + x) * 4)
      }
    return d
  }
  it('mỗi điểm là trung bình của ô k x k', () => {
    const d = average(big(3, 2, 4, (x, y) => (x < 4 ? 10 : x < 8 ? 100 : 200) + (y < 4 ? 0 : 20)), 3, 2, 4)
    expect(d).toHaveLength(3 * 2 * 4)
    expect(Array.from(d).filter((_, i) => i % 4 === 0)).toEqual([10, 100, 200, 30, 120, 220])
    expect(Array.from(d).filter((_, i) => i % 4 === 3)).toEqual([255, 255, 255, 255, 255, 255])
  })
  it('vân nhỏ hơn một ô thì tan đi, không thành cạnh giả', () => {
    const e = edgesOf(average(big(20, 20, 8, (x, y) => ((x >> 1) + (y >> 1)) % 2 ? 230 : 20), 20, 20, 8), 20, 20)
    expect(Math.max(...e.gx, ...e.gy)).toBe(0)
  })
})

describe('tìm cổng, cửa', () => {
  it('chạm chỗ nào trong lòng cổng cũng ra đúng cái cổng đó', () => {
    for (const at of [
      { x: 500, y: 400 },
      { x: 330, y: 600 },
      { x: 660, y: 700 },
    ]) {
      const o = findOpening(street, at, HZ)
      expect(o, JSON.stringify(at)).not.toBeNull()
      near(o!.area, GATE, 32)
      expect(o).toMatchObject({ sure: true, door: false })
    }
  })
  it('đầu vuông và hẹp thì là cửa', () => {
    const door: Box = [380, 520, 740, 760]
    const o = findOpening(draw([WALL, all], [FLOOR, (_, y) => y > 740], [DARK, rect(door)]), { x: 640, y: 560 }, HZ)
    near(o!.area, door, 24)
    expect(o).toMatchObject({ sure: true, door: true })
  })
  it('cánh cửa gỗ chạm nhiều ô, nhiều vân: vẫn là cửa, không thành cổng vòm', () => {
    const door: Box = [290, 520, 740, 780],
      carved = (x: number, y: number) => rect(door)(x, y) && (Math.floor(x / 22) + Math.floor(y / 22)) % 2 === 0
    const o = findOpening(draw([WALL, all], [FLOOR, (_, y) => y > 740], [DARK, rect(door)], [[150, 108, 74], carved]), { x: 650, y: 480 }, HZ)
    near(o!.area, door, 26)
    expect(o).toMatchObject({ sure: true, door: true })
  })
  it('dây treo đèn lồng nối dài mép cửa lên tới mái: khung vẫn dừng ở đầu cửa', () => {
    const door: Box = [290, 520, 740, 760],
      house = (...more: [Color, (x: number, y: number) => boolean][]) => draw([SKY, all], [WALL, (_, y) => y > 90], [FLOOR, (_, y) => y > 740], [DARK, rect(door)], ...more)
    for (const string of [rect([90, 512, 300, 524]), rect([90, 756, 300, 768])]) {
      const o = findOpening(house([DARK, string]), { x: 640, y: 480 }, HZ)
      near(o!.area, door, 26)
      expect(o).toMatchObject({ sure: true, door: true })
    }
  })
  it('một bên trụ bị cây che một khúc: vẫn lấy tới thanh ngang phía trên', () => {
    const o = findOpening(draw([WALL, all], [FLOOR, (_, y) => y > 745], [SKY, rect(GATE)], [WALL, rect([400, 260, 440, 330])]), { x: 500, y: 450 }, HZ)
    near(o!.area, GATE, 38)
  })
  it('chạm ngoài cổng thì không lấy cái cổng đó', () => {
    expect(findOpening(street, { x: 120, y: 450 }, HZ)).toBeNull()
  })
  it('hai dãy nhà hai bên phố, phía trên là trời: không chắc là cổng', () => {
    const e = draw([SKY, all], [FLOOR, (_, y) => y > 500], [WALL, rect([200, 0, 700, 200])], [WALL, rect([200, 800, 700, 1000])])
    expect(findOpening(e, { x: 500, y: 450 }, HZ)?.sure ?? false).toBe(false)
  })
  it('cửa sổ có chân lơ lửng trên tường: không chắc là cửa', () => {
    const e = draw([WALL, all], [FLOOR, (_, y) => y > 760], [DARK, rect([330, 380, 600, 640])])
    expect(findOpening(e, { x: 500, y: 450 }, HZ)?.sure ?? false).toBe(false)
  })
  it('to bằng cả tòa nhà thì không phải cổng', () => {
    expect(findOpening(draw([WALL, all], [DARK, rect([100, 60, 560, 940])]), { x: 500, y: 400 }, HZ)).toBeNull()
  })
})

describe('tìm vật cao in lên nền trời', () => {
  /** Tháp ở cuối phố, mái hai bên cao dần về phía máy */
  const TOWER: Box = [330, 440, 510, 560],
    alley = draw([SKY, all], [WALL, (x, y) => y > 60 + 0.95 * (x < 500 ? x : 1000 - x) && Math.abs(x - 500) > 60], [WALL, rect([330, 440, 560, 560])], [FLOOR, (_, y) => y > 560])
  it('chạm vào tháp thì khoanh trọn tháp, không lấn sang mái nhà hai bên', () => {
    for (const y of [360, 420, 470]) near(findLandmark(alley, { x: 500, y }, HZ)!.area, TOWER, 30)
  })
  it('chạm hụt lên trời, ngay trên nóc, vẫn lấy tháp đó', () => {
    near(findLandmark(alley, { x: 505, y: 240 }, HZ)!.area, TOWER, 30)
  })
  it('nhà ngay trước mặt, mái chạy hết bề rộng ảnh', () => {
    const e = draw([SKY, (_, y) => y < 120], [WALL, (_, y) => y >= 120], [FLOOR, (_, y) => y > 740])
    expect(findLandmark(e, { x: 400, y: 300 }, HZ)).toMatchObject({ wall: 'front' })
    expect(findLandmark(alley, { x: 500, y: 420 }, HZ)).toMatchObject({ wall: null })
  })
  it('tường nhà chạy dọc bên phố, mái cao dần ra mép ảnh: là tường, không cắt ra một khúc làm tháp', () => {
    for (const x of [60, 120, 200, 850, 930])
      for (const y of [330, 400, 460]) {
        expect(findLandmark(alley, { x, y }, HZ), `${x},${y}`).toMatchObject({ wall: 'side' })
        expect(guessFromTap(photo, spot(), { x, y }, alley), `${x},${y}`).toBe('buc_tuong')
      }
  })
  it('chạm thân nhà thờ có mái vòm cao hơn ở giữa: lấy trọn cả nhà thờ', () => {
    const church = draw([SKY, all], [WALL, rect([300, 200, 560, 800])], [WALL, (x, y) => y > 120 + Math.abs(x - 500) * 1.05 && y < 320], [FLOOR, (_, y) => y > 560])
    for (const at of [
      { x: 260, y: 420 },
      { x: 700, y: 380 },
      { x: 500, y: 450 },
    ]) {
      const o = findLandmark(church, at, HZ)!
      near(o.area, [120, 200, 510, 800], 26)
      expect(o.wall).toBeNull()
      expect(guessFromTap(photo, spot(), at, church)).toBe('toa_nha')
    }
  })
  it('không thấy trời thì thôi', () => {
    expect(findLandmark(draw([WALL, all], [DARK, rect([0, 300, 500, 500])], [FLOOR, (_, y) => y > 740]), { x: 400, y: 300 }, HZ)).toBeNull()
  })
  it('biết phần xanh lá để phân biệt cái cây với tòa nhà', () => {
    const tree = draw([SKY, all], [FLOOR, (_, y) => y > 520], [LEAF, rect([250, 400, 520, 700])])
    expect(findLandmark(tree, { x: 550, y: 380 }, HZ)!.green).toBeGreaterThan(0.8)
    expect(findLandmark(alley, { x: 500, y: 420 }, HZ)!.green).toBeLessThan(0.1)
  })
})

describe('mép nước, chân tường', () => {
  const pond = draw([SKY, all], [WALL, rect([300, 0, 700, 1000])], [FLOOR, rect([700, 0, 800, 1000])], [[150, 172, 196], (_, y) => y > 800])
  it('mép nước nằm ngay trên chỗ chạm', () => {
    expect(Math.abs(findShore(pond, { x: 500, y: 900 }, HZ)! - 800)).toBeLessThan(10)
  })
  it('chân tường nằm dưới chỗ chạm', () => {
    expect(Math.abs(findBase(pond, { x: 500, y: 420 }, HZ)! - 700)).toBeLessThan(10)
  })
  it('mặt sàn trơn thì không bịa ra mép', () => {
    const plain = draw([SKY, all], [FLOOR, (_, y) => y > 500])
    expect(findShore(plain, { x: 500, y: 900 }, HZ)).toBeNull()
    expect(findBase(plain, { x: 500, y: 400 }, HZ)).toBeNull()
  })
})

describe('chạm một cái thì đoán', () => {
  const plain = draw([WALL, all], [FLOOR, (_, y) => y > 740]),
    pond = draw([SKY, all], [WALL, rect([300, 0, 700, 1000])], [FLOOR, rect([700, 0, 800, 1000])], [[150, 172, 196], (_, y) => y > 800]),
    grey = draw([[208, 210, 212], all], [WALL, rect([300, 0, 700, 1000])], [[150, 151, 153], (_, y) => y > 700]),
    plant = draw([WALL, all], [FLOOR, (_, y) => y > 740], [LEAF, rect([640, 0, 1000, 300])], [LEAF, rect([0, 700, 330, 1000])]),
    guess = (e: Edges | null, x: number, y: number) => guessFromTap(photo, spot(), { x, y }, e)
  it.each<[string, Edges | null, number, number, string]>([
    ['lòng cổng', street, 500, 400, 'cong'],
    ['mặt đường', street, 500, 900, 'loi_di'],
    ['tường', plain, 500, 380, 'buc_tuong'],
    ['nước soi trời', pond, 500, 900, 'vung_nuoc'],
    ['đường nhựa xám dưới trời xám', grey, 500, 900, 'loi_di'],
    ['bụi cây ở góc dưới', plant, 150, 850, 'khom_hoa'],
    ['cành lá ở góc trên', plant, 860, 150, 'canh_la'],
    ['vật lạ sát mép dưới', plain, 940, 900, 'khom_hoa'],
    ['không đọc được điểm ảnh, chạm trên cao', null, 500, 400, 'buc_tuong'],
    ['không đọc được điểm ảnh, chạm sàn', null, 500, 900, 'loi_di'],
  ])('%s', (_, e, x, y, want) => {
    expect(guess(e, x, y)).toBe(want)
  })
  it('tháp, tòa nhà, cây, nhà trước mặt', () => {
    const tower = draw([SKY, all], [WALL, rect([200, 420, 520, 580])], [FLOOR, (_, y) => y > 520]),
      tree = draw([SKY, all], [LEAF, rect([250, 400, 520, 700])], [FLOOR, (_, y) => y > 520]),
      block = draw([SKY, all], [WALL, rect([300, 200, 520, 800])], [FLOOR, (_, y) => y > 520]),
      house = draw([SKY, all], [WALL, (_, y) => y > 120], [FLOOR, (_, y) => y > 740])
    expect(guess(tower, 500, 300)).toBe('ngon_thap')
    expect(guess(block, 500, 400)).toBe('toa_nha')
    expect(guess(tree, 550, 350)).toBe('cai_cay')
    expect(guess(house, 500, 300)).toBe('buc_tuong')
  })
})

describe('nét cột trên mặt tiền không phải là cửa', () => {
  /** Hai nét cột và một đường gờ, trong hay ngoài đều cùng màu tường */
  const lines: [Color, (x: number, y: number) => boolean][] = [
      [DARK, rect([330, 404, 740, 416])],
      [DARK, rect([330, 594, 740, 606])],
      [DARK, rect([326, 404, 340, 606])],
    ],
    floor: [Color, (x: number, y: number) => boolean] = [FLOOR, (_, y) => y > 740],
    palace = draw([SKY, all], [WALL, rect([150, 180, 740, 820])], ...lines, floor),
    house = draw([SKY, all], [WALL, (_, y) => y > 110], ...lines, floor),
    at = { x: 505, y: 480 }
  it('tòa nhà đứng riêng trên nền trời: chạm hay khoanh đều ra tòa nhà', () => {
    expect(guessFromTap(photo, spot(), at, palace)).toBe('toa_nha')
    expect(guessFromLoop(photo, spot(), [130, 160, 760, 840], palace)).toBe('toa_nha')
  })
  it('nhà ngay trước mặt có cửa cùng màu tường: vẫn là cửa', () => {
    expect(guessFromTap(photo, spot(), at, house)).toBe('khung_cua')
  })
  it('cửa thật trên tòa nhà đứng riêng: chạm vào cửa thì ra cửa, chạm chỗ khác ra tòa nhà', () => {
    const e = draw([SKY, all], [WALL, rect([150, 180, 740, 820])], [DARK, rect([380, 420, 740, 600])], floor)
    expect(guessFromTap(photo, spot(), { x: 510, y: 560 }, e)).toBe('khung_cua')
    expect(guessFromTap(photo, spot(), { x: 700, y: 300 }, e)).toBe('toa_nha')
  })
})

describe('khoanh quanh vật', () => {
  const ring = ([top, left, bottom, right]: Box, n = 40): Point[] =>
    Array.from({ length: n }, (_, i) => ({ x: (left + right) / 2 + ((right - left) / 2) * Math.cos((i / n) * 7), y: (top + bottom) / 2 + ((bottom - top) / 2) * Math.sin((i / n) * 7) }))
  it('khung vật là khung của nét, bỏ một điểm quệt ra ngoài', () => {
    const at: Box = [300, 400, 700, 800]
    near(boxFromLoop(ring(at)), at, 6)
    const slip = [...ring(at, 120), { x: 995, y: 5 }]
    near(boxFromLoop(slip), at, 6)
  })
  it('nét ngắn hay nét gạch thẳng thì chưa phải khoanh', () => {
    expect(isLoop(ring([300, 400, 700, 800]))).toBe(true)
    expect(isLoop(ring([300, 400, 320, 420]))).toBe(false)
    expect(isLoop(Array.from({ length: 30 }, (_, i) => ({ x: 200 + i * 15, y: 500 + (i % 3) })))).toBe(false)
  })
  it('nét chạy ra ngoài ảnh thì cắt ở mép', () => {
    expect(boxFromLoop([{ x: -80, y: -40 }, { x: 500, y: 1100 }, { x: 300, y: 300 }])).toEqual([0, 0, 1000, 500])
  })
  it.each<[string, Box, string]>([
    ['từ trên đầu xuống tới sàn', [260, 250, 760, 740], 'cong'],
    ['cao, ở xa', [200, 400, 520, 600], 'toa_nha'],
    ['dẹt, nằm dưới sàn', [780, 200, 960, 800], 'vung_nuoc'],
    ['dài, nằm dưới sàn', [530, 250, 1000, 750], 'loi_di'],
    ['góc dưới', [700, 0, 1000, 300], 'khom_hoa'],
    ['góc trên', [0, 600, 260, 1000], 'canh_la'],
  ])('%s', (_, box, want) => {
    expect(guessFromLoop(photo, spot(), box, null)).toBe(want)
  })
  it('khoanh quanh cửa thì là khung cửa, quanh cổng vòm thì là cổng, khoanh rộng ra ngoài cũng vậy', () => {
    const door: Box = [380, 520, 740, 760],
      e = draw([WALL, all], [FLOOR, (_, y) => y > 740], [DARK, rect(door)])
    expect(guessFromLoop(photo, spot(), door, e)).toBe('khung_cua')
    expect(guessFromLoop(photo, spot(), [330, 460, 790, 820], e)).toBe('khung_cua')
    expect(guessFromLoop(photo, spot(), GATE, street)).toBe('cong')
    expect(guessFromLoop(photo, spot(), [230, 220, 780, 790], street)).toBe('cong')
  })
})

describe('dời người cho hợp với vật', () => {
  const taps = [120, 300, 500, 700, 880].flatMap((x) => [60, 250, 420, 560, 700, 850, 970].map((y) => ({ x, y }))),
    places = [
      [0.5, 0.75],
      [0.15, 0.95],
      [0.85, 0.62],
    ] as const
  it.each(OBJECTS.map((o) => [o.title, o] as const))('%s: chạm đâu cũng ra bài, người ở đâu cũng dời được', (_, o) => {
    for (const e of [null, street])
      for (const at of taps)
        for (const [x, y] of places) {
          const from = spot({ x, y, scale: (y - 0.5) / 1.5 }),
            box = boxFromTap(photo, from, at, o.kind, e),
            to = settle(photo, from, o, box)
          // Vật che góc phải nằm gần máy hơn người, hoặc rủ từ trên xuống. Chạm lưng chừng trời thì không có vật nào như vậy
          if (o.kind === 'tien_canh' && at.y < 560 && at.y >= 420) continue
          expect(shootLesson(photo, to).facts.depth, `${o.id} chạm ${at.x},${at.y} người ${x},${y} khung ${box}`).toBe(o.kind)
          expect(to.x).toBeGreaterThan(0)
          expect(to.x).toBeLessThan(1)
          expect(to.y).toBeLessThan(1)
        }
  })
  it('đã hợp thì đứng yên, và cỡ người đi theo chỗ đứng khi phải dời', () => {
    const o = objectById('cong'),
      still = settle(photo, spot({ x: 0.5, y: 0.7, scale: 0.2 / 1.5 }), o, [270, 270, 745, 730])
    expect([still.x, still.y]).toEqual([0.5, 0.7])
    const moved = settle(photo, spot(), o, [270, 270, 745, 730])
    expect(moved.y).toBeLessThan(0.745)
    expect(moved.scale).toBeLessThan(spot().scale)
  })
  it('cửa thì đứng ngay ngưỡng, vì cánh cửa có khi đang đóng', () => {
    const s = settle(photo, spot(), objectById('khung_cua'), [380, 520, 740, 760])
    expect(s.y).toBeCloseTo(0.736, 3)
    expect(s.x).toBeCloseTo(0.64, 2)
  })
  it('đứng ngay trước ngọn tháp hẹp thì bước sang bên cho thấy tháp, tòa nhà rộng thì đứng yên', () => {
    const tower = objectById('ngon_thap'),
      x = (from: number, box: Box) => settle(photo, spot({ x: from }), tower, box).x
    expect(x(0.5, [330, 430, 510, 570])).toBeCloseTo(0.35, 2)
    expect(x(0.55, [330, 430, 510, 570])).toBeCloseTo(0.65, 2)
    expect(x(0.3, [330, 430, 510, 570])).toBe(0.3)
    expect(x(0.5, [80, 200, 510, 800])).toBe(0.5)
  })
  it('tường thì bước ra xa tường, đang ở xa sẵn thì thôi', () => {
    const wall = objectById('buc_tuong'),
      close = settle(photo, spot({ y: 0.74, scale: 0.16 }), wall, [0, 0, 730, 1000]),
      far = settle(photo, spot({ y: 0.95, scale: 0.3 }), wall, [0, 0, 730, 1000])
    expect(close.y).toBeGreaterThan(0.85)
    expect(far.y).toBe(0.95)
  })
  it('đường: đứng xa tít thì kéo lại gần, đứng sát máy thì lùi vào cho còn mặt đường trước chân', () => {
    const path = objectById('loi_di'),
      at = (y: number) => settle(photo, spot({ y, scale: (y - 0.5) / 1.5 }), path, [530, 200, 1000, 800]).y
    expect(at(0.55)).toBeCloseTo(0.63, 3)
    expect(at(0.72)).toBe(0.72)
    expect(at(0.97)).toBeCloseTo(0.833, 2)
  })
  it('nước: đứng chỗ khô ngay sau mép, không đứng dưới nước', () => {
    const pond = objectById('vung_nuoc'),
      at = (y: number) => settle(photo, spot({ y, scale: (y - 0.5) / 1.5 }), pond, [780, 200, 1000, 800]).y
    expect(at(0.9)).toBeCloseTo(0.768, 3)
    expect(at(0.6)).toBeCloseTo(0.768, 3)
    expect(at(0.74)).toBe(0.74)
  })
  it('câu AI viết về vật cũ thì bỏ', () => {
    expect(settle(photo, spot(), objectById('loi_di'), [530, 200, 1000, 800])).toMatchObject({ stand: null, camera: null, why: null, depth: { kind: 'duong_dan', label: 'lối đi', box: [530, 200, 1000, 800] } })
  })
  it('đường và nước khoanh thiếu thì kéo tới sát chân máy', () => {
    expect(reachDown(photo, 'duong_dan', [400, 300, 800, 700])).toEqual([520, 300, 1000, 700])
    expect(reachDown(photo, 'phan_chieu', [780, 300, 900, 700])).toEqual([780, 300, 1000, 700])
    expect(reachDown(photo, 'nen_xa', [100, 300, 900, 700])).toEqual([100, 300, 620, 700])
    expect(reachDown(photo, 'tien_canh', [700, 0, 900, 300])).toEqual([700, 0, 900, 300])
  })
})

it('tên vật đọc được giữa câu và không trùng nhau', () => {
  expect(OBJECTS.map(labelOf)).toEqual([...new Set(OBJECTS.map((o) => o.title.toLowerCase()))])
  expect(new Set(OBJECTS.map((o) => o.id)).size).toBe(OBJECTS.length)
})
