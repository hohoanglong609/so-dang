import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildPrompt, buildSchema, perPhoto, shotCount } from '../src/ai/prompt'
import { hasLeftRight, placeShot, readResult } from '../src/ai/read-result'
import { sampleScene } from '../src/data/sample-scene'
import { poses, type OverviewPhoto } from '../src/ve'

const sample = () => JSON.parse(readFileSync(new URL('../mau/ket-qua-ai-mau.json', import.meta.url), 'utf8'))
const ctx = { photoCount: 3, people: 1 as const, poses }
const read = (change: (j: any) => void = () => {}) => {
  const j = sample()
  change(j)
  const r = readResult(JSON.stringify(j), ctx)
  if (!r.ok) throw new Error(r.errors.join('; '))
  return r.scene
}
const photos: OverviewPhoto[] = [
  [1650, 2200],
  [1200, 1600],
  [1600, 1200],
].map(([width, height], i) => ({ id: `mau-${i}`, image: null as never, width: width!, height: height!, focal35: 26, horizon: 0.5, number: i + 1 }))

describe('câu lệnh', () => {
  it('số chỗ xin theo số ảnh', () => {
    expect([1, 2, 3, 4, 5].map(shotCount)).toEqual([3, 4, 5, 6, 6])
    expect([1, 2, 3, 4, 5].map(perPhoto)).toEqual([3, 2, 2, 2, 2])
    for (const n of [1, 2, 3, 4, 5]) expect(shotCount(n)).toBeLessThanOrEqual(n * perPhoto(n))
  })
  it('đủ dữ kiện và không sót biến', () => {
    const p = buildPrompt({ photoCount: 3, people: 1, note: ' Áo trắng ', poses: poses.filter((q) => q.people === 1) })
    expect(p).toContain('Có 3 ảnh tổng quát')
    expect(p).toContain('Ghi chú của người dùng: Áo trắng.')
    expect(p).toContain('Trả về đúng 5 chỗ chụp')
    expect(p).toContain('"dung-tay-dut-tui"')
    expect(p).not.toContain('hai-nguoi')
    expect(p).not.toMatch(/undefined|\$\{|null/)
    expect(buildPrompt({ photoCount: 1, people: 2, poses })).toContain('Ghi chú của người dùng: không có.')
  })
  it('khuôn trả lời khớp với kết quả mẫu', () => {
    const s = JSON.parse(JSON.stringify(buildSchema({ photoCount: 3, poses }))) as any,
      shot = s.properties.shots.items
    expect(shot.properties.pose_id.enum).toHaveLength(32)
    expect(Object.keys(sample().shots[0]).sort()).toEqual([...shot.required].sort())
    expect(Object.keys(sample().scene).sort()).toEqual([...s.properties.scene.required].sort())
    expect(s.properties.shots.maxItems).toBe(sample().shots.length)
  })
})

describe('đọc câu trả lời', () => {
  it('chỗ người chụp mà nói lùi, tiến, số bước thì bỏ, vì app tự tính', () => {
    const at = (camera: string) => read((j) => (j.shots[0].camera = camera)).shots[0]!.camera
    for (const t of ['Lùi ra hết sân, quay vào nhà', 'Đứng giữa sân, tiến gần cửa', 'Cách cửa 3 bước', 'Đứng xa 2 m']) expect(at(t), t).toBeNull()
    expect(at('Đứng giữa sân, quay về tường')).toBe('Đứng giữa sân, quay về tường')
  })
  it('nhận trọn kết quả mẫu', () => {
    const s = read()
    expect(s.shots).toHaveLength(5)
    expect(s.dropped).toEqual([])
    expect(s).toMatchObject({ title: 'Phố tường vàng', place: 'duong_pho', horizons: [0.5, 0.5, 0.5] })
    expect(s.shots.map((q) => q.photo)).toEqual([0, 0, 1, 1, 2])
  })
  it('đọc được cả khi AI bọc trong khối mã', () => {
    expect(readResult('```json\n' + JSON.stringify(sample()) + '\n```', ctx).ok).toBe(true)
  })
  it.each<[string, (j: any) => void, RegExp]>([
    ['dáng lạ', (j) => (j.shots[0].pose_id = 'khong-co'), /không có dáng/],
    ['dáng sai số người', (j) => (j.shots[0].pose_id = 'hai-nguoi-khoac-vai'), /sai số người/],
    ['khung ngược', (j) => (j.shots[0].box_2d = [770, 539, 529, 744]), /khung bao sai/],
    ['khung quá thấp', (j) => (j.shots[0].box_2d = [500, 500, 560, 540]), /khung bao sai/],
    ['ảnh không có thật', (j) => (j.shots[0].photo = 7), /không có tấm 7/],
    ['trùng dáng', (j) => (j.shots[1].pose_id = j.shots[0].pose_id), /trùng dáng/],
    ['quá nhiều chỗ trong một tấm', (j) => (j.shots[2].photo = 1), /đã đủ chỗ/],
    ['đè lên nhau', (j) => (j.shots[1].box_2d = j.shots[0].box_2d), /đè lên/],
  ])('bỏ riêng chỗ sai: %s', (_, change, why) => {
    const s = read(change)
    expect(s.shots).toHaveLength(4)
    expect(s.dropped).toHaveLength(1)
    expect(s.dropped[0]).toMatch(why)
  })
  it('câu chỉ chỗ có trái phải thì bỏ câu đó, giữ chỗ', () => {
    const s = read((j) => (j.shots[0].stand = 'Đứng bên trái cửa sổ'))
    expect(s.shots).toHaveLength(5)
    expect(s.shots[0]!.stand).toBeNull()
    expect(hasLeftRight('Đứng chỗ có trái cây')).toBe(true) // chấp nhận bỏ nhầm câu này
    expect(hasLeftRight('Đứng trước cửa gỗ')).toBe(false)
  })
  it('đường ngang tầm mắt chỉ nhận số gần giữa ảnh', () => {
    expect(read((j) => ((j.photos[0].horizon = 460), (j.photos[1].horizon = 900), j.photos.pop())).horizons).toEqual([0.46, 0.5, 0.5])
  })
  it('lật dáng khi AI muốn nhìn về phía kia', () => {
    const turn = (facing: string) => read((j) => Object.assign(j.shots[0], { pose_id: 'buoc-di-nhin-sang-ben', facing })).shots[0]!.mirrored
    expect(turn('trai')).not.toBe(turn('phai'))
    expect(turn('may')).toBe(false)
  })
  it('không dùng được thì báo lý do, không ném lỗi', () => {
    expect(readResult('xin chào', ctx)).toEqual({ ok: false, errors: ['Không phải JSON'] })
    expect(readResult('{"shots":"a"}', ctx).ok).toBe(false)
    expect(readResult('{"shots":[]}', ctx)).toEqual({ ok: false, errors: ['Không có chỗ nào'] })
    expect(readResult('{"shots":[null]}', ctx).ok).toBe(false)
  })
})

describe('đổi khung bao thành chỗ đứng', () => {
  it('ra đúng cảnh mẫu', () => {
    read().shots.forEach((q, i) => {
      // Dáng ngồi bậc thềm trong cảnh mẫu được lật, AI không có cách nói điều đó khi dáng nhìn vào máy
      const want = sampleScene.shots[i]!.spot,
        { spot, doubtful } = placeShot({ ...q, mirrored: want.mirrored }, photos[q.photo]!)
      expect(doubtful, want.poseId).toBe(false)
      expect(Math.abs(spot.x - want.x), want.poseId).toBeLessThan(0.006)
      expect(Math.abs(spot.y - want.y), want.poseId).toBeLessThan(0.006)
      expect(spot.scale / want.scale).toBeGreaterThan(0.97)
      expect(spot.scale / want.scale).toBeLessThan(1.03)
    })
  })
})
