import { describe, expect, it } from 'vitest'
import { changePose, poseById, poses, shootLesson, type OverviewPhoto, type Prop, type Spot } from '../src/ve'
import { LIGHT_TEXT, LIGHT_UNKNOWN, isLandscape, leansOnRailing, neededProp, propOf, shootFacts } from '../src/core/scene-text'
import { sampleScene } from '../src/data/sample-scene'

const photo: OverviewPhoto = { id: 'chu', image: null as never, width: 1650, height: 2200, focal35: 26, horizon: 0.5, number: 1 }
const own = (poseId: string): Spot => ({ poseId, x: 0.46, y: 0.86, scale: 0.24, mirrored: false, side: null, light: 'deu', stand: null, camera: null, why: null, clean: [] })

describe('dáng cần đồ để dựa', () => {
  it.each([
    ['ngoi-ghe-bat-cheo', 'ghế'],
    ['tua-tuong-co-chan', 'bức tường'],
    ['ngoi-bac-thang-chong-cam', 'bậc thềm'],
    ['dung-canh-cua-so', 'cửa sổ'],
    ['gac-tay-lan-can', 'lan can'],
    ['hai-nguoi-ngoi-lech', 'ghế'],
    ['dung-tay-dut-tui', null], // đứng chỗ trống nào cũng được
    ['ngoi-bet-om-goi', null], // bậc thềm là tùy chọn
    ['nhin-qua-vai', null], // có lối đi là đứng được
    ['dung-xoay-tay-dua-len', null], // không ghi đồ gì
  ])('%s: %s', (id, want) => {
    expect(neededProp(own(id))).toBe(want)
    expect(propOf(poseById(id)!)).toBe(want)
  })
  it('AI đã chỉ chỗ thì đồ có sẵn ở đó, không nhắc', () => {
    expect(neededProp({ ...own('ngoi-ghe-bat-cheo'), stand: 'Ngồi ghế cạnh cửa sổ' })).toBeNull()
  })
  it('đổi dáng thì tính theo dáng mới', () => {
    expect(neededProp(changePose(sampleScene.shots[0]!.spot, 'ngoi-ban-om-ly'))).toBe('ghế')
  })
  it('người dùng đã chọn món để dựa: dáng dùng được món đó thì nói đúng món đó, không nói món khác', () => {
    const name: Partial<Record<Prop, string>> = { ghe: 'ghế', tuong: 'bức tường', cau_thang: 'bậc thềm', cua_so: 'cửa sổ', lan_can: 'lan can' }
    for (const p of poses)
      for (const prop of Object.keys(name) as Prop[]) {
        const want = propOf(p) && p.props.includes(prop) ? name[prop]! : propOf(p)
        expect(propOf(p, prop), `${p.id}, ${prop}`).toBe(want)
        expect(neededProp(own(p.id), prop), `${p.id}, ${prop}`).toBe(want)
      }
    expect(propOf(poseById('hai-nguoi-ngoi-lech')!, 'cau_thang')).toBe('bậc thềm')
    // Dáng không dùng được món đó, hoặc chỗ này không có gì: nói món dáng vẫn cần
    expect(propOf(poseById('ngoi-ghe-bat-cheo')!, 'lan_can')).toBe('ghế')
    expect(propOf(poseById('ngoi-ghe-bat-cheo')!, 'khong')).toBe('ghế')
  })
  it('chọn lan can cho dáng tựa đâu cũng được thì là đang tựa lan can: phải có câu an toàn', () => {
    const three = poseById('ba-nguoi-tua-so-le')!
    expect(leansOnRailing(three)).toBe(false)
    expect(leansOnRailing(three, 'lan_can')).toBe(true)
    expect(three.safety).toBeTruthy()
    expect(leansOnRailing(three, 'tuong')).toBe(false)
    expect(leansOnRailing(poseById('nhin-qua-vai')!, 'lan_can')).toBe(false)
  })
  it('câu an toàn chỉ hiện ở dáng thật sự tựa lan can', () => {
    const shown = poses.filter((p) => leansOnRailing(p)).map((p) => p.id)
    expect(shown).toEqual(['vin-lan-can-nhin-xa', 'gac-tay-lan-can'])
    for (const id of shown) expect(poseById(id)!.safety).toBeTruthy()
  })
})

describe('bảng Đứng, Sáng, Dọn', () => {
  const facts = (s: Spot) => shootFacts(s, shootLesson(photo, s).steps)
  it('bỏ chữ Đứng và chữ Dọn ở đầu câu vì tên dòng đã nói', () => {
    const f = facts(sampleScene.shots[0]!.spot)
    expect(f[0]).toEqual(['Đứng', 'Giữa sân lát đá, quay về tường'])
    expect(f[1]).toEqual(['Sáng', LIGHT_TEXT.trai])
    expect(f[2]![0]).toBe('Dọn')
    expect(f[2]![1]).not.toMatch(/^Dọn /)
    expect(f[2]![1]).toMatch(/^\p{Lu}/u)
  })
  it('không có AI thì không đoán nguồn sáng, chỉ cách thử bằng bàn tay', () => {
    const s = own('dung-tay-dut-tui')
    expect(shootFacts(s, shootLesson(photo, s).steps, false)).toContainEqual(['Sáng', LIGHT_UNKNOWN])
  })
  it('câu không bắt đầu bằng chữ Đứng thì giữ nguyên', () => {
    expect(facts(sampleScene.shots[4]!.spot)[0]).toEqual(['Đứng', 'Ngoài sân, quay thẳng vào nhà'])
  })
  it('chưa có câu chỉ chỗ thì bỏ dòng Đứng; bài đã có bước dọn thì bỏ dòng Dọn', () => {
    expect(facts(own('dung-tay-dut-tui')).map((f) => f[0])).toEqual(['Sáng', 'Dọn'])
    const s: Spot = { ...own('dung-tay-dut-tui'), clean: [{ label: 'thùng rác', box: [700, 420, 860, 520] }] }
    expect(shootLesson(photo, s).steps.some((b) => b.kind === 'don')).toBe(true)
    expect(facts(s).map((f) => f[0])).toEqual(['Sáng'])
  })
})

describe('khung dọc hay ngang', () => {
  it('khớp với khung bộ máy tính ra, cho cả 32 dáng', () => {
    for (const p of poses) {
      const f = shootLesson(photo, own(p.id)).facts.frame
      expect(f.width > f.height, p.id).toBe(isLandscape(own(p.id)))
    }
  })
  it('người dùng đã xoay máy thì theo người dùng', () => {
    expect(isLandscape({ ...own('dung-tay-dut-tui'), shot: { orientation: 'ngang' } })).toBe(true)
  })
})
