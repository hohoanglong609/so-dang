// Lọc và tìm trong thư viện dáng, SPEC mục 10.
import { describe, expect, it } from 'vitest'
import { byNeed, filterPoses, readFilter, writeFilter, type LibraryFilter } from '../src/core/filter'
import type { CustomPose, PoseState } from '../src/data/types'
import { poseById, poses, type Pose } from '../src/ve'

const ids = (list: readonly Pose[]) => list.map((p) => p.id)
const find = (f: LibraryFilter, states: PoseState[] = []) => ids(filterPoses(poses, states, f))
const state = (poseId: string, o: Partial<PoseState> = {}): PoseState => ({ poseId, favorite: false, updatedAt: '2026-12-24T00:00:00Z', ...o })
const mine = (o: Partial<CustomPose>): CustomPose => ({
  ...poseById('dung-tay-dut-tui')!,
  id: 'cua-toi',
  basePoseId: 'dung-tay-dut-tui',
  tags: [],
  createdAt: '2026-12-24T00:00:00Z',
  updatedAt: '2026-12-24T00:00:00Z',
  ...o,
})

describe('tìm theo chữ', () => {
  it('hoa hay thường, có dấu hay không cũng ra cùng kết quả', () => {
    const want = ['vin-lan-can-nhin-xa', 'gac-tay-lan-can']
    for (const text of ['lan can', 'LAN CAN', 'Lan  Can ', 'LAN CẠN']) expect(find({ text, people: 1 }), text).toEqual(want)
  })
  it('"tua" tìm thấy "Tựa tường"', () => {
    const got = find({ text: 'tua' })
    expect(got).toContain('tua-tuong-co-chan')
    expect(got).toContain('khoanh-tay-tua-tuong')
    expect(got).not.toContain('buoc-di-nhin-sang-ben')
  })
  it('"dựa" và "tựa" là một, "đưa" thì không', () => {
    for (const text of ['dựa tường', 'dua tuong', 'Tựa tường']) expect(find({ text, people: 1 }), text).toEqual(['tua-tuong-co-chan', 'khoanh-tay-tua-tuong'])
    expect(find({ text: 'tựa' })).not.toContain('dung-xoay-tay-dua-len')
    for (const title of ['Dựa cột đèn', 'Dựa cột đèn'.normalize('NFD')]) expect(ids(filterPoses([mine({ title })], [], { text: 'tựa cột' })), title).toEqual(['cua-toi'])
  })
  it('chữ đ gõ thành d vẫn ra, và ngược lại', () => {
    expect(find({ text: 'dut tui' })).toEqual(['dung-tay-dut-tui'])
    expect(find({ text: 'đút túi' })).toEqual(['dung-tay-dut-tui'])
  })
  it('chữ có dấu gõ kiểu ghép rời, như bàn phím iPhone có lúc gửi, cũng ra', () => {
    expect(find({ text: 'Tựa tường'.normalize('NFD') })).toEqual(find({ text: 'Tựa tường' }))
    expect(find({ text: 'Tựa tường' })).toContain('tua-tuong-co-chan')
  })
  it('gõ nhiều chữ thì phải có đủ, không cần đúng thứ tự', () => {
    expect(find({ text: 'cằm ngồi' })).toEqual(['ngoi-bac-thang-chong-cam', 'ngoi-xom-nghieng-nguoi'])
  })
  it('gõ dở một chữ vẫn ra, nhưng phải khớp từ đầu chữ', () => {
    expect(find({ text: 'xo' })).toEqual(['ngoi-xom-nghieng-nguoi', 'dung-xoay-tay-dua-len'])
    // "an" nằm giữa "chân", "lan", "bàn": không ai gõ "an" để tìm mấy chữ đó
    expect(find({ text: 'an' })).toEqual([])
  })
  it('dấu câu trong tên dáng và trong ô tìm không cản', () => {
    expect(find({ text: 'thả lỏng, tay' })).toEqual(['dung-tay-dut-tui'])
    expect(find({ text: 'lỏng tay' })).toEqual(['dung-tay-dut-tui'])
  })
  it('gõ tên đồ dựa thì ra cả dáng cần món đó mà tên không nhắc tới', () => {
    expect(find({ text: 'ghế', people: 1 })).toEqual(['ngoi-ghe-bat-cheo', 'ngoi-ban-om-ly', 'chong-cam-ben-ban'])
    expect(find({ text: 'bậc thềm', people: 1 })).toEqual(['ngoi-bac-thang-duoi-chan', 'ngoi-bac-thang-chong-cam'])
    // Dáng này đứng đâu cũng được, ghế chỉ là một chỗ trong nhiều chỗ
    expect(find({ text: 'ghế' })).not.toContain('hai-nguoi-cham-dau')
  })
  it('gõ số người thì ra dáng của đúng chừng đó người, dù tên dáng không nhắc', () => {
    for (const [text, people] of [
      ['hai người', 2],
      ['2 nguoi', 2],
      ['ba người', 3],
      ['3 người', 3],
      ['1 người', 1],
    ] as const)
      expect(find({ text }), text).toEqual(ids(poses.filter((p) => p.people === people)))
  })
  it('bỏ trống, hoặc chỉ có dấu cách và dấu câu, thì ra hết', () => {
    for (const text of ['', '   ', ' , ']) expect(find({ text })).toHaveLength(32)
  })
  it('không có dáng nào khớp thì ra danh sách rỗng', () => {
    expect(find({ text: 'trồng chuối' })).toEqual([])
  })
  it('tìm cả trong thẻ của dáng người dùng tự thêm', () => {
    const own = mine({ title: 'Dáng của Lan', tags: ['Đám cưới'] })
    expect(ids(filterPoses([...poses, own], [], { text: 'dam cuoi' }))).toEqual(['cua-toi'])
  })
})

describe('lọc theo nút', () => {
  it('đúng số dáng từng cỡ nhóm trong bộ gốc', () => {
    expect(find({})).toHaveLength(32)
    expect(find({ people: 1 })).toHaveLength(21)
    expect(find({ people: 2 })).toHaveLength(6)
    expect(find({ people: 3 })).toEqual(['ba-nguoi-buoc-toi', 'ba-nguoi-ngoi-so-le', 'ba-nguoi-tua-so-le', 'ba-nguoi-vai-chong-vai', 'ba-nguoi-chum-dau'])
  })
  it('theo đồ dựa: mọi dáng dùng được món đó', () => {
    expect(find({ prop: 'cua_so', people: 1 })).toEqual(['dung-canh-cua-so', 'tua-khung-cua-so', 'nghieng-mat-phia-sang'])
    expect(find({ prop: 'ghe', people: 2 })).toEqual(['hai-nguoi-ngoi-lech', 'hai-nguoi-nghieng-dau', 'hai-nguoi-cham-dau'])
  })
  it('theo đồ dựa: dáng bắt buộc có món đó đứng trước, dáng cũng dùng được ở đó đứng sau', () => {
    const show = (f: LibraryFilter) => byNeed(filterPoses(poses, [], f), f.prop).map(([line, list]) => [line, ids(list)])
    expect(show({ prop: 'lan_can', people: 1 })).toEqual([
      ['Cần lan can', ['vin-lan-can-nhin-xa', 'gac-tay-lan-can']],
      ['Cũng hợp', ['gio-thoi-toc', 'nhin-qua-vai']],
    ])
    // Không có dáng nào ở một nhóm thì không có dòng của nhóm đó
    expect(show({ prop: 'ghe', people: 1 }).map(([line]) => line)).toEqual(['Cần ghế'])
    expect(show({ prop: 'lan_can', people: 3 }).map(([line]) => line)).toEqual(['Cũng hợp'])
    expect(show({ prop: 'lan_can', text: 'xe đạp' })).toEqual([])
    // Không lọc theo đồ dựa thì là một danh sách, không có dòng nào
    expect(show({ people: 3 })).toEqual([[null, find({ people: 3 })]])
    for (const prop of ['ghe', 'tuong', 'cua_so', 'cau_thang', 'lan_can'] as const)
      expect(show({ prop }).flatMap(([, list]) => list).toSorted()).toEqual(find({ prop }).toSorted())
  })
  it('theo cỡ khung', () => {
    expect(find({ framing: 'canh_rong' })).toEqual(['dung-ngua-mat-don-nang'])
  })
  it('yêu thích: chỉ dáng đang được thả tim', () => {
    const states = [state('gio-thoi-toc', { favorite: true }), state('nhin-qua-vai', { shotAt: '2026-12-24T00:00:00Z' }), state('ba-nguoi-chum-dau', { favorite: true })]
    expect(find({ favorite: true }, states)).toEqual(['gio-thoi-toc', 'ba-nguoi-chum-dau'])
    expect(find({ favorite: true, people: 3 }, states)).toEqual(['ba-nguoi-chum-dau'])
    expect(find({ favorite: true })).toEqual([])
    // Không bấm Yêu thích thì tim không ảnh hưởng gì
    expect(find({ people: 1 }, states)).toHaveLength(21)
  })
  it('chọn nhiều nút thì phải đúng hết', () => {
    expect(find({ people: 1, prop: 'tuong', framing: 'nua_nguoi', text: 'khoanh' })).toEqual(['khoanh-tay-tua-tuong'])
    expect(find({ people: 2, prop: 'tuong', text: 'khoanh' })).toEqual([])
  })
  it('giữ thứ tự của bộ dáng, không trả lại dáng đã xóa, không đổi danh sách gửi vào', () => {
    const list = [mine({ id: 'da-xoa', deletedAt: '2026-12-24T00:00:00Z' }), ...poses, mine({})],
      before = ids(list),
      got = ids(filterPoses(list, [], { people: 1 }))
    expect(got).toEqual([...find({ people: 1 }), 'cua-toi'])
    expect(ids(list)).toEqual(before)
  })
})

describe('bộ lọc trên đường dẫn', () => {
  const round = (f: LibraryFilter) => readFilter(writeFilter(new URLSearchParams(), f))
  it('mới mở thì lọc 1 người, như mẫu 11', () => {
    expect(readFilter(new URLSearchParams())).toEqual({ people: 1 })
  })
  it('ghi ra rồi đọc lại thì y như cũ', () => {
    const all: LibraryFilter[] = [
      { people: 1 },
      {},
      { people: 3 },
      { prop: 'lan_can' },
      { people: 2, prop: 'ghe', favorite: true },
      { text: 'tựa tường', people: 1 },
      { text: 'cằm & "vai" 100%' },
    ]
    for (const f of all) expect(round(f), JSON.stringify(f)).toEqual(f)
  })
  it('bộ lọc lúc mới mở thì đường dẫn để trống, phần khác của đường dẫn giữ nguyên', () => {
    expect(writeFilter(new URLSearchParams(), { people: 1 }).toString()).toBe('')
    const kept = writeFilter(new URLSearchParams('xem=bo-cuc&do=ghe'), { people: 1 })
    expect(kept.toString()).toBe('xem=bo-cuc')
  })
  it('đường dẫn ghi bậy thì bỏ qua phần bậy', () => {
    expect(readFilter(new URLSearchParams('nguoi=9&do=xe_tang&tim=co&chu='))).toEqual({ people: 1 })
    expect(readFilter(new URLSearchParams('nguoi=constructor&do=toString'))).toEqual({ people: 1 })
  })
})
