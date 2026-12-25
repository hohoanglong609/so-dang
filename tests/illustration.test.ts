// Bài Cách chụp khi không có ảnh chỗ thật: người đứng ở đâu trên ảnh minh họa, SPEC mục 7.
import { beforeAll, describe, expect, it } from 'vitest'
import { alone, borrowed, borrowedNote, compositionExample, illustratedFacts, illustrate, type Illustration } from '../src/core/illustration'
import { standsFree } from '../src/core/scene-text'
import { autoSide, compositionFor, compositions, poseById, poseLesson, poses, registerPose, shootLesson, spotArea, type OverviewPhoto, type Pose, type Spot } from '../src/ve'

const photo: OverviewPhoto = { id: 'minh-hoa-thu', image: {} as CanvasImageSource, width: 1650, height: 2200, focal35: 26, horizon: 0.5, number: 0 }
const composition = (id: string) => compositions.find((c) => c.id === id)!
const lesson = ({ spot }: Illustration) => shootLesson(photo, spot)
const say = (e: Illustration) => lesson(e).steps.at(-1)!.lines[0]
const own = (p: Pose): Spot => ({ ...illustrate(poseById('dung-tay-dut-tui')!).spot, poseId: p.id })
const area = (spot: Spot) => spotArea(photo, spot, 3 / 4)
const needy = poses.filter((p) => !standsFree(p) && !compositions.some((c) => c.sample.poseId === p.id))

describe('bố cục của một dáng', () => {
  it('đúng bố cục mà bài Cách chụp dạy, cả 32 dáng, cả khi lật người', () => {
    for (const p of poses)
      for (const mirrored of [false, true]) {
        const spot = { ...own(p), mirrored }
        expect(compositionFor(spot).id, `${p.id} ${mirrored}`).toBe(shootLesson(photo, spot).facts.compositionId)
      }
  })
})

describe('dáng đứng tự do', () => {
  it('chính dáng đó, đứng ở chỗ của bố cục toàn thân', () => {
    const { x, y, scale } = composition('toan_than').sample,
      free = poses.filter(standsFree)
    expect(free).toHaveLength(14)
    for (const p of free) expect(illustrate(p), p.id).toMatchObject({ scene: 'pho', spot: { poseId: p.id, x, y, scale, mirrored: false } })
  })
})

describe('dáng cần đồ để dựa', () => {
  let drawn: { p: Pose; e: Illustration }[]
  beforeAll(() => {
    drawn = needy.map((p) => ({ p, e: illustrate(p) }))
  })
  it('hình là người và chỗ của bố cục tương ứng, không phải người ngồi giữa phố', () => {
    expect(needy).toHaveLength(14)
    for (const { p, e } of drawn) {
      const { sample } = compositionFor(own(p)),
        there = { ...e.spot, poseId: sample.poseId }
      expect(e.scene, p.id).toBe(sample.scene)
      expect(area(e.spot), p.id).toEqual(area(there))
      expect(e.spot, p.id).toMatchObject({ x: sample.x, y: sample.y, scale: sample.scale })
    }
  })
  it('lời vẫn là của dáng đang xem: câu nói lúc bấm, zoom, dọc hay ngang', () => {
    for (const { p, e } of drawn) {
      expect(say(e), p.id).toBe(`Nói "${p.photo.say}"`)
      expect(lesson(e).facts, p.id).toMatchObject({ zoom: p.photo.zoom, orientation: p.photo.orientation, framing: p.photo.framing })
    }
    // Lấy nguyên dáng mẫu của bố cục thì bài bảo người đang tựa tường đi chậm lại
    expect(say(drawn.find(({ p }) => p.id === 'tua-tuong-co-chan')!.e)).toBe('Nói "Nhìn xa ra kia, đừng nhìn máy"')
  })
  it('mọi bước giống bài của chính dáng đó. Hình mượn làm khác chỗ nào thì câu dưới tên bài nói rõ chỗ đó', () => {
    const steps = (spot: Spot) => shootLesson(photo, spot).steps.map((s) => [s.kind, s.lines[0]]),
      higher = 'giơ máy ngang mắt mình',
      told: string[] = []
    for (const { p, e } of drawn) {
      const shown = steps(e.spot),
        mine = steps({ ...e.spot, poseId: p.id, mirrored: false, side: null }),
        note = borrowedNote(p, e)!
      if (note.includes(higher)) {
        told.push(p.id)
        // Hai người đứng thay cho hai người ngồi: chỉ độ cao máy là khác
        expect(mine.find(([kind]) => kind === 'may')![1], p.id).toContain(higher)
        expect(shown.filter(([kind]) => kind !== 'may'), p.id).toEqual(mine.filter(([kind]) => kind !== 'may'))
      } else expect(shown, p.id).toEqual(mine)
    }
    expect(told).toEqual(['hai-nguoi-ngoi-lech', 'hai-nguoi-nghieng-dau'])
  })
  it('dáng nhìn sang bên nào thì người trong hình nhìn sang bên đó, để câu chừa trống không bị ngược', () => {
    for (const id of ['tua-khung-cua-so', 'dung-canh-cua-so', 'tua-tuong-co-chan', 'vin-lan-can-nhin-xa']) {
      const p = poseById(id)!
      expect(autoSide(illustrate(p).spot), id).toBe(autoSide(own(p)))
    }
  })
  it('không vẽ thêm món đồ mờ đè lên ảnh: chỗ này do app đặt, không phải người dùng tự đặt', () => {
    for (const p of poses) expect(illustrate(p).spot.stand, p.id).not.toBeNull()
  })
  it('biết hình nào có người mượn của dáng khác, để màn nói rõ', () => {
    expect(poses.filter((p) => borrowed(illustrate(p)))).toEqual(needy)
    for (const c of compositions) expect(borrowed(compositionExample(c)), c.id).toBe(false)
    for (const p of poses) expect(!!borrowedNote(p, illustrate(p)), p.id).toBe(needy.includes(p))
  })
  it('dáng đang là mẫu của bố cục thì giữ nguyên dáng đó', () => {
    expect(illustrate(poseById('ngoi-ghe-bat-cheo')!)).toMatchObject({ scene: 'quan', spot: { poseId: 'ngoi-ghe-bat-cheo' } })
    expect(illustrate(poseById('ngoi-xom-nghieng-nguoi')!)).toMatchObject({ scene: 'pho', spot: { poseId: 'ngoi-xom-nghieng-nguoi' } })
  })
  it('không đụng tới bộ dáng gốc, gọi lại bao nhiêu lần cũng vậy', () => {
    const before = JSON.stringify(poses)
    for (const p of needy) expect(illustrate(p)).toEqual(illustrate(p))
    expect(JSON.stringify(poses)).toBe(before)
    for (const p of needy) expect(poseById(p.id)).toBe(p)
  })
  it('dáng của người dùng sửa xong thì bài theo bản mới', () => {
    const mine = { ...poseById('ngoi-ban-om-ly')!, id: 'cua-toi-ly' }
    registerPose(mine, 'ngoi-ban-om-ly')
    expect(say(illustrate(mine))).toBe('Nói "Nhìn xuống ly, giờ ngước lên"')
    const later = { ...mine, photo: { ...mine.photo, say: 'Cười lên' } }
    registerPose(later, 'ngoi-ban-om-ly')
    expect(say(illustrate(later))).toBe('Nói "Cười lên"')
  })
  it('dáng của người dùng đổi cỡ khung sang bố cục khác thì người trong hình cũng đổi, dù hình cũ đã vẽ rồi', () => {
    const mine = { ...poseById('ngoi-ban-om-ly')!, id: 'cua-toi-ban' }
    registerPose(mine, 'ngoi-ban-om-ly')
    const sitting = area(illustrate(mine).spot),
      close: Pose = { ...mine, photo: { ...mine.photo, framing: 'can_mat' } }
    registerPose(close, 'ngoi-ban-om-ly')
    const { spot } = illustrate(close)
    expect(area(spot)).toEqual(area(compositionExample(composition('can_mat')).spot))
    expect(area(spot)).not.toEqual(sitting)
  })
})

describe('dáng một mình, để xem hình và chạy bài Tạo dáng', () => {
  it('sáu bước, câu nào cũng lấy từ chính dáng đó', () => {
    for (const p of poses) {
      const { steps, title } = poseLesson(alone(p)),
        own = p.model.flatMap((m) => [m.place, m.legs, m.body, m.hands, m.face])
      expect(title).toBe(p.title)
      expect(steps, p.id).toHaveLength(6)
      for (const s of steps.slice(1)) {
        for (const line of s.lines) expect(own, p.id).toContain(line)
        // Câu phụ chỉ có khi biết nắng ở chỗ đó ra sao
        expect(s.note, p.id).toBeNull()
      }
    }
  })
})

describe('bài trên ảnh minh họa', () => {
  it('nói thẳng đứng cách mấy bước, không nhắc tới tấm ảnh nào', () => {
    for (const p of poses) {
      const stand = lesson(illustrate(p)).steps.find((s) => s.kind === 'may')!
      expect(stand.lines[0], p.id).toMatch(/^Đứng cách \d+ bước, /)
      expect(stand.note, p.id).not.toMatch(/tấm/)
    }
  })
  it('chín bố cục: đúng dáng và chỗ ghi trong mẫu', () => {
    for (const c of compositions) {
      const e = compositionExample(c)
      expect(e, c.id).toMatchObject({ scene: c.sample.scene, spot: { poseId: c.sample.poseId, x: c.sample.x, y: c.sample.y, scale: c.sample.scale } })
      expect(lesson(e).facts.compositionId).toBe(c.id)
      expect(lesson(e).title).toBe(c.title)
    }
  })
  it('bảng Sáng, Dọn nói điều dáng này cần, không tả nắng trong ảnh minh họa', () => {
    const p = poseById('ngoi-ghe-bat-cheo')!
    expect(illustratedFacts(p)).toEqual([
      ['Sáng', 'Để nguồn sáng ở một bên mặt'],
      ['Dọn', 'Ly cốc, túi, giấy trên ghế'],
    ])
  })
})
