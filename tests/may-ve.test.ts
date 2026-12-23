// Canh giữ phần hình Long đã duyệt: mã không đổi, hai bài chỉ của cả 32 dáng ra đúng chữ và số.
// Test đỏ ở đây nghĩa là app đang làm lệch mẫu. Sửa app, không sửa mau/ và không sửa src/ve/may.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { autoSide, poseLesson, poses, shootLesson, type OverviewPhoto, type Spot } from '../src/ve'

const root = new URL('../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8').replace(/\r\n/g, '\n')
const table = JSON.parse(read('mau/bang-bai.json')) as {
  anh: Omit<OverviewPhoto, 'id' | 'image'>
  cho: Pick<Spot, 'x' | 'y' | 'scale' | 'mirrored' | 'side' | 'light'>
  dang: Record<string, { tuLat: string; baiDang: unknown; baiChup: { facts: Record<string, unknown> } }>
}
const photo: OverviewPhoto = { id: 'chuan', image: null as never, ...table.anh }
const spot = (poseId: string): Spot => ({ poseId, ...table.cho, stand: null, camera: null, why: null, clean: [] })
const r = (v: number) => Math.round(v * 1000) / 1000

describe('bộ máy vẽ', () => {
  it('giống từng ký tự với trang mẫu đã duyệt', () => {
    const hash = (s: string) => createHash('sha256').update(s).digest('hex')
    const files = readdirSync(new URL('src/ve/may', root)).filter((f) => f.endsWith('.js'))
    expect(files.length).toBe(15)
    for (const f of files) expect(hash(read(`src/ve/may/${f}`)), f).toBe(hash(read(`mau/trang-mau/${f}`)))
  })
  it('có đủ 32 dáng', () => {
    expect(poses.map((p) => p.id).sort()).toEqual(Object.keys(table.dang).sort())
  })
})

describe.each(poses.map((p) => p.id))('%s', (id) => {
  const want = table.dang[id]!
  it('bài tạo dáng đúng bảng', () => {
    const a = poseLesson(spot(id))
    expect({ title: a.title, steps: a.steps }).toEqual(want.baiDang)
  })
  it('bài cách chụp đúng bảng', () => {
    const b = shootLesson(photo, spot(id)),
      f = b.facts
    expect({
      title: b.title,
      steps: b.steps,
      facts: { ...f, meters: r(f.meters), frame: { x: r(f.frame.x), y: r(f.frame.y), width: r(f.frame.width), height: r(f.frame.height) } },
    }).toEqual(want.baiChup)
    expect(autoSide({ ...spot(id), mirrored: true })).toBe(want.tuLat)
  })
})
