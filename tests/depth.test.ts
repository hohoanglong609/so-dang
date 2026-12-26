// Chiều sâu, nắng và góc máy thấp: đọc từ câu trả lời của AI, rồi vào bài Cách chụp.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { readResult } from '../src/ai/read-result'
import { lightText } from '../src/core/scene-text'
import { depthScene } from '../src/data/sample-scene'
import { mayCuaAnh } from '../src/ve/may/hinh.js'
import { nenMoi } from '../src/ve/may/chieu-sau.js'
import { changePose, moveSpot, poseLesson, poses, shootLesson, type Box, type DepthKind, type OverviewPhoto, type Spot } from '../src/ve'

const photo = (number = 1): OverviewPhoto => ({ id: `den-${number}`, image: null as never, width: 1200, height: 1600, focal35: 24, horizon: 0.5, number })
const at = (kind: DepthKind): Spot => depthScene.shots.find((s) => s.spot.depth?.kind === kind)!.spot
const kinds = (s: Spot) => shootLesson(photo(), s).steps.map((b) => b.kind)
const facts = (s: Spot) => shootLesson(photo(), s).facts

describe('đọc chiều sâu, nắng, góc thấp từ AI', () => {
  const sample = JSON.parse(readFileSync(new URL('../mau/ket-qua-ai-mau.json', import.meta.url), 'utf8'))
  /** Người đứng giữa ảnh, đầu ở 450, chân ở 800 */
  const read = (o: Record<string, unknown>) => {
    const r = readResult(JSON.stringify({ ...sample, shots: [{ ...sample.shots[0], box_2d: [450, 430, 800, 570], ...o }] }), { photoCount: 3, people: 1, poses })
    if (!r.ok) throw new Error(r.errors.join())
    return r.scene.shots[0]!
  }
  const depth = (kind: string, box: Box | null, label = 'Cổng vòm') => read({ depth: { kind, label, box_2d: box } }).depth
  it.each<[DepthKind, Box]>([
    ['duong_dan', [540, 200, 1000, 800]],
    ['khung_trong_khung', [300, 250, 830, 750]],
    ['nen_xa', [250, 600, 560, 700]],
    ['tien_canh', [750, 0, 1000, 300]],
    ['tien_canh', [0, 700, 260, 1000]], // cành lá rủ từ trên xuống
    ['phan_chieu', [810, 200, 1000, 800]],
    ['tach_nen', [100, 0, 700, 1000]],
  ])('%s nằm đúng chỗ thì nhận', (kind, box) => {
    expect(depth(kind, box)).toEqual({ kind, label: 'cổng vòm', box })
  })
  it.each<[string, string, Box | null]>([
    ['đường không đi qua chỗ người đứng', 'duong_dan', [540, 700, 1000, 1000]],
    ['đường hết trước khi tới chân', 'duong_dan', [540, 200, 790, 800]],
    ['cổng thấp hơn đầu người', 'khung_trong_khung', [470, 250, 830, 750]],
    ['người đứng lệch ra ngoài cổng', 'khung_trong_khung', [300, 460, 830, 990]],
    ['vật ở xa mà lại gần hơn người', 'nen_xa', [250, 600, 820, 700]],
    ['cả bức tường thì không phải vật ở xa', 'nen_xa', [250, 0, 560, 1000]],
    ['tiền cảnh nằm sau lưng người', 'tien_canh', [500, 300, 700, 420]],
    ['vũng nước nằm sau lưng người', 'phan_chieu', [600, 200, 700, 800]],
    ['không có khung bao', 'nen_xa', null],
    ['khung bao toàn số 0', 'duong_dan', [0, 0, 0, 0]],
    ['cách lạ', 'mo_ao', [100, 100, 900, 900]],
    ['không dùng', 'khong', [0, 0, 0, 0]],
  ])('%s thì bỏ riêng phần chiều sâu', (_, kind, box) => {
    const s = read({ depth: { kind, label: 'cổng vòm', box_2d: box } })
    expect(s.depth).toBeNull()
    expect(s.poseId).toBe('dung-tay-dut-tui')
  })
  it('tách khỏi nền không cần khung bao', () => {
    expect(depth('tach_nen', null)).toEqual({ kind: 'tach_nen', label: 'cổng vòm', box: null })
  })
  it('tên vật đọc được giữa câu', () => {
    const name = (label: string) => depth('tach_nen', null, label)?.label
    expect(name('Tường vàng')).toBe('tường vàng')
    expect(name('Tháp Rùa')).toBe('Tháp Rùa')
    expect(name('Cây bên trái')).toBe('cây')
    expect(name('  ')).toBeUndefined()
  })
  it('nắng lạ thì coi như chưa biết, góc thấp chỉ nhận với dáng toàn thân', () => {
    expect(read({ sun: 'gat', low: true })).toMatchObject({ sun: 'gat', low: true })
    expect(read({ sun: 'mua', low: 'true' })).toMatchObject({ sun: null, low: false })
    expect(read({ pose_id: 'nhin-qua-vai', low: true }).low).toBe(false)
  })
  it('câu trả lời kiểu cũ, chưa có ba mục mới, vẫn đọc được', () => {
    expect(read({ sun: undefined, depth: undefined, low: undefined })).toMatchObject({ sun: null, depth: null, low: false })
  })
})

describe('bài chụp theo từng cách', () => {
  it.each<[DepthKind, string, string[], string]>([
    ['tach_nen', 'Tách khỏi nền', ['dung', 'may', 'zoom', 'sau', 'vach', 'cot', 'bam'], '2x'],
    ['tien_canh', 'Tiền cảnh che góc', ['dung', 'may', 'zoom', 'sau', 'vach', 'cot', 'bam'], '3x'],
    ['duong_dan', 'Đường dẫn vào người', ['dung', 'may', 'zoom', 'sau', 'cot', 'bam'], '1x'],
    ['khung_trong_khung', 'Khung trong khung', ['dung', 'may', 'zoom', 'sau', 'sang', 'bam'], '1x'],
    ['nen_xa', 'Kéo nền lại gần', ['dung', 'may', 'zoom', 'chan', 'sau', 'bam'], '3x'],
    ['phan_chieu', 'Soi bóng nước', ['dung', 'may', 'zoom', 'sau', 'cot', 'bam'], '1x'],
  ])('%s', (kind, title, want, zoom) => {
    const s = at(kind),
      a = shootLesson(photo(), s)
    expect(a.title).toBe(title)
    expect(a.steps.map((b) => b.kind)).toEqual(want)
    expect(a.facts).toMatchObject({ depth: kind, zoom })
    const words = a.steps.flatMap((b) => [...b.lines, b.note ?? ''])
    for (const w of words) expect(w).not.toMatch(/undefined|null|NaN|\$\{/)
    // Tên vật phải có mặt trong bài, người chụp mới biết nói tới cái gì
    expect(words.join(' ').toLowerCase()).toContain(s.depth!.label)
  })
  it('kéo nền: đứng xa hơn chỗ chụp tổng quát thì vật ở xa mới to lên, và chừa chỗ trống cho nó', () => {
    const f = facts(at('nen_xa'))
    expect(f).toMatchObject({ move: 'lui', side: 'trai' })
    expect(f.background).toBeGreaterThan(1.4)
    expect(f.background).toBeLessThan(2)
  })
  it('tiền cảnh: máy luôn đứng phía sau vật che góc', () => {
    const s = at('tien_canh'),
      p = photo(),
      { D, f, cao0 } = mayCuaAnh({ w: 1200, h: 1600, focal35: 24 } as never, { id: s.poseId, x: s.x, y: s.y, s: s.scale } as never),
      plant = (cao0 * f) / (s.depth!.box![2] * 1.6 - 800)
    expect(shootLesson(p, s).facts.meters).toBeGreaterThan(D - plant)
  })
  it('tiền cảnh nằm bên nào thì che góc bên đó, người không đứng cùng bên', () => {
    const s = at('tien_canh'),
      a = shootLesson(photo(), s)
    expect(a.steps.find((b) => b.kind === 'sau')!.note).toContain('che góc dưới bên trái')
    expect(a.facts.side).toBe('giua')
    const other = shootLesson(photo(), { ...s, depth: { ...s.depth!, box: [680, 605, 1000, 1000] } })
    expect(other.steps.find((b) => b.kind === 'sau')!.note).toContain('che góc dưới bên phải')
    expect(other.facts.side).toBe('trai')
  })
  it('cành lá rủ từ trên xuống thì che góc trên', () => {
    const s: Spot = { ...at('tien_canh'), depth: { kind: 'tien_canh', label: 'cành lá', box: [0, 600, 300, 1000] } }
    expect(shootLesson(photo(), s).steps.find((b) => b.kind === 'sau')!.note).toContain('che góc trên bên phải')
  })
  it('góc thấp: máy ngang gối, chỉ với dáng đứng toàn thân', () => {
    const s: Spot = { ...at('nen_xa'), depth: null, low: true }
    expect(facts(s).cameraHeight).toBe('ngang_goi')
    expect(shootLesson(photo(), s).title).toBe('Góc máy thấp')
    expect(shootLesson(photo(), s).steps[1]!.lines[0]).toContain('để máy ngang gối')
    expect(facts({ ...s, poseId: 'nhin-qua-vai' }).cameraHeight).toBe('ngang_mat')
    // Gần hơn hai mét thì chân phình to
    expect(facts(s).meters).toBeGreaterThanOrEqual(1.99)
  })
  it('góc thấp mà tự kéo khung: vẫn toàn thân thì máy vẫn thấp, vào sát nửa người thì thôi', () => {
    const low: Spot = { ...at('nen_xa'), depth: null, low: true },
      height = (h: number) => facts({ ...low, shot: { frame: { height: h, faceX: 0.5, faceY: 0.33 } } }).cameraHeight
    expect(height(2.7)).toBe('ngang_goi')
    expect(height(1.3)).not.toBe('ngang_goi')
  })
  it('ngược sáng và chỗ tối thì có thêm bước lấy sáng', () => {
    const s: Spot = { ...at('nen_xa'), depth: null }
    expect(kinds({ ...s, light: 'sau', sun: 'mem' })).toContain('sang')
    expect(kinds({ ...s, light: 'deu', sun: 'toi' })).toContain('sang')
    expect(kinds({ ...s, light: 'trai', sun: 'gat' })).not.toContain('sang')
  })
  it('nắng xiên thì nhắc người mẫu xoay mặt ra nắng', () => {
    const face = (o: Partial<Spot>) => poseLesson({ ...at('nen_xa'), ...o }).steps.at(-1)!.note
    expect(face({ light: 'trai', sun: 'gat' })).toBe('Xoay mặt về phía nắng tới khi hai má đều sáng')
    expect(face({ light: 'truoc', sun: 'gat' })).toMatch(/nhắm mắt/)
    expect(face({ light: 'trai', sun: 'mem' })).toBe(face({ light: 'trai', sun: null }))
  })
})

it('đổi sang dáng phải có ghế, có tường thì thôi tách khỏi nền, vì đồ đó không dời ra trước được. Năm cách kia giữ nguyên', () => {
  const kinds: DepthKind[] = ['tach_nen', 'tien_canh', 'duong_dan', 'khung_trong_khung', 'nen_xa', 'phan_chieu'],
    after = (poseId: string) => kinds.filter((k) => changePose(at(k), poseId).depth)
  for (const id of ['khoanh-tay-tua-tuong', 'ngoi-ban-om-ly', 'gac-tay-lan-can']) expect(after(id)).toEqual(kinds.slice(1))
  for (const id of ['nhin-qua-vai', 'dung-tay-dut-tui', 'dung-xoay-tay-dua-len']) expect(after(id)).toEqual(kinds)
  expect(changePose(at('nen_xa'), 'ngoi-ban-om-ly').depth).toEqual(at('nen_xa').depth)
})

describe('cách không còn hợp thì quay về bài thường', () => {
  const plain = (s: Spot) => facts(s).depth === null && !kinds(s).includes('sau')
  it('dáng ngồi bệt, nhóm ba người, khung ngang', () => {
    expect(plain(changePose(at('duong_dan'), 'ngoi-bet-om-goi'))).toBe(true)
    expect(plain(changePose(at('khung_trong_khung'), 'ba-nguoi-vai-chong-vai'))).toBe(true)
    expect(plain({ ...at('nen_xa'), shot: { orientation: 'ngang' } })).toBe(true)
    expect(plain(changePose(at('tach_nen'), 'khoanh-tay-tua-tuong'))).toBe(true)
  })
  it('người dùng đã tự kéo khung thì giữ khung của họ', () => {
    expect(plain({ ...at('duong_dan'), shot: { frame: { height: 2.4, faceX: 0.5, faceY: 0.33 } } })).toBe(true)
  })
  it('kéo người ra khỏi cổng, khỏi đường, hoặc bước lên trước cổng', () => {
    const p = photo()
    const out = moveSpot(p, at('khung_trong_khung'), 0.3, 0)
    expect(plain(out)).toBe(true)
    // Kéo về lại giữa cổng thì bài khung trong khung cũng trở lại
    expect(facts(moveSpot(p, out, -0.3, 0)).depth).toBe('khung_trong_khung')
    expect(plain(moveSpot(p, at('duong_dan'), 0.42, 0))).toBe(true)
    expect(facts(moveSpot(p, at('nen_xa'), 0.2, 0.05)).depth).toBe('nen_xa')
    expect(plain(moveSpot(p, at('khung_trong_khung'), 0, 0.15))).toBe(true)
    // Kéo thì chân không ra khỏi ảnh nên không qua được vũng nước chạm mép dưới. Cảnh lưu từ bản cũ thì có thể đã qua
    const wet = at('phan_chieu')
    expect(facts(moveSpot(p, wet, 0, 0.25)).depth).toBe('phan_chieu')
    expect(plain({ ...wet, y: wet.y + 0.25, scale: (wet.y + 0.25 - 0.5) / 1.5 })).toBe(true)
  })
})

describe('nền nhìn từ chỗ đặt máy mới', () => {
  // Máy cũ cao 1,5 m, cách người 4 m. Máy mới cao 0,6 m, lùi thêm 3 m rồi zoom cho người vẫn cao như cũ
  const f = 1000,
    D = 4,
    H = 1.5,
    D2 = 7,
    H2 = 0.6,
    f2 = (f * D2) / D,
    old = (X: number, Y: number, Z: number) => [500 + ((X - 0.4) * f) / Z, 800 + ((H - Y) * f) / Z] as const,
    chan = old(0.4, 0, D)[1],
    // người đứng ở X = 0,4 mét, ngay trước mặt máy
    now = (X: number, Y: number, Z: number) => [500 + ((X - 0.4) * f2) / (Z + D2 - D), chan + ((H2 - Y) * f2) / (Z + D2 - D) - (H2 * f2) / D2] as const,
    N = nenMoi([500, 800, chan], D2 / D, H2 / H)
  it.each([
    [0.4, D],
    [-2, 6],
    [3, 15],
    [1, 60],
    [0, 2.5],
  ])('điểm trên sàn ở ngang %d m, cách máy %d m rơi đúng chỗ phép chiếu nói', (X, Z) => {
    const [x, y] = N.san(...old(X, 0, Z)),
      [a, b] = now(X, 0, Z)
    expect(x).toBeCloseTo(a, 6)
    expect(y).toBeCloseTo(b, 6)
  })
  it('vật ở rất xa lệch dưới một phần trăm khung', () => {
    const [x, y] = N.xa(...old(80, 60, 900)),
      [a, b] = now(80, 60, 900)
    expect(Math.abs(x - a)).toBeLessThan(10)
    expect(Math.abs(y - b)).toBeLessThan(10)
  })
  it('đường chân trời cắt ngang người đúng tầm máy', () => {
    expect((chan - N.ch) / (f / D)).toBeCloseTo(H2, 6)
  })
})

it('câu về nắng: chưa biết kiểu nắng thì nói như cũ', () => {
  const say = (light: Spot['light'], sun: Spot['sun']) => lightText({ light, sun })
  expect(say('trai', null)).toBe('Nguồn sáng bên trái màn hình')
  expect(say('phai', 'gat')).toBe('Nắng gắt từ bên phải màn hình')
  expect(say('trai', 'mem')).toBe('Sáng mềm từ bên trái màn hình')
  expect(say('truoc', 'gat')).toContain('nheo mắt')
  expect(say('trai', 'dinh')).toContain('đỉnh đầu')
  expect(say('deu', 'toi')).toContain('thiếu sáng')
  expect(say('sau', 'mem')).toBe('Nguồn sáng sau lưng người mẫu, chạm vào mặt trên màn hình để lấy sáng')
})
