import { describe, expect, it } from 'vitest'
import { addFail, addScene, ALL_MODELS, closeScene, EMPTY, exportTable, gradeSpot, overall, photoSet, loadTable, readTable, SAMPLE_ID, SAMPLE_MODEL, saveTable, summarize, type GradeTable, type SceneGrade } from '../src/dev/grades'

const scene = (id: string, o: Partial<SceneGrade> = {}, spots = 5): SceneGrade => ({
  id,
  at: '2026-12-23T05:00:00.000Z',
  model: 'gemini-4-hydrogen',
  people: 1,
  photoCount: 3,
  ms: 12_000,
  graded: false,
  spots: Array.from({ length: spots }, (_, i) => ({ poseId: `dang-${i}`, photo: 1 + (i >> 1), box: [100, 200, 800, 400], place: false, size: false, want: false, moved: false, doubtful: i === 0 })),
  dropped: ['Chỗ 6: khung bao sai'],
  ...o,
})
/** Chấm cảnh: mấy chỗ vừa đúng chỗ vừa đúng cỡ, có muốn chụp theo chỗ đầu không */
const graded = (t: GradeTable, id: string, good: number, want: boolean, o: Partial<SceneGrade> = {}) => {
  let n = closeScene(addScene(t, scene(id, o)), id)
  for (let i = 0; i < good; i++) n = gradeSpot(n, id, i, { place: true, size: true })
  return want ? gradeSpot(n, id, 0, { want: true }) : n
}

describe('chấm một cảnh', () => {
  it('cảnh mới có trong bảng nhưng chưa tính tới khi chấm', () => {
    const t = addScene(EMPTY, scene('a'))
    expect(summarize(t)).toMatchObject([{ model: 'gemini-4-hydrogen', scenes: 0, waiting: 1, spots: 0, good: 0 }])
    expect(summarize(gradeSpot(t, 'a', 1, { place: true }))).toMatchObject([{ scenes: 1, waiting: 0, spots: 5, good: 0 }])
    expect(EMPTY.scenes).toHaveLength(0)
  })
  it('cảnh không chỗ nào đạt vẫn phải tính, nếu không bảng đẹp hơn sự thật', () => {
    expect(summarize(closeScene(addScene(EMPTY, scene('a')), 'a'))).toMatchObject([{ scenes: 1, spots: 5, good: 0, want: 0 }])
  })
  it('chấm lại, thêm lại cùng một kết quả thì không cộng hai lần, không mất dấu đã chấm', () => {
    let t = graded(EMPTY, 'a', 2, true)
    t = addScene(t, scene('a'))
    t = gradeSpot(t, 'a', 0, { place: true })
    t = closeScene(t, 'a')
    expect(t.scenes).toHaveLength(1)
    expect(summarize(t)).toMatchObject([{ scenes: 1, spots: 5, good: 2, want: 1 }])
    t = gradeSpot(t, 'a', 0, { size: false })
    expect(summarize(t)).toMatchObject([{ scenes: 1, good: 1 }])
  })
  it('kéo người thì ghi lại, nhưng kéo chưa phải là chấm', () => {
    const t = gradeSpot(addScene(EMPTY, scene('a')), 'a', 2, { moved: true })
    expect(t.scenes[0]!.spots[2]!.moved).toBe(true)
    expect(t.scenes[0]!.graded).toBe(false)
    expect(summarize(closeScene(t, 'a'))).toMatchObject([{ moved: 1, doubtful: 1 }])
  })
  it('chỗ hoặc cảnh không có thì bỏ qua', () => {
    const t = addScene(EMPTY, scene('a'))
    expect(gradeSpot(t, 'b', 0, { place: true }).scenes).toEqual(t.scenes)
    expect(gradeSpot(t, 'a', 9, { place: true }).scenes[0]!.spots).toEqual(t.scenes[0]!.spots)
  })
})

describe('cộng dồn theo model', () => {
  it('mốc 8 trong 10 chỗ và 8 trong 10 cảnh, đủ 10 cảnh mới kết luận', () => {
    let t = EMPTY
    for (let i = 0; i < 10; i++) t = graded(t, `c${i}`, 4, i < 8)
    expect(summarize(t)).toMatchObject([{ scenes: 10, spots: 50, good: 40, want: 8, spotsPass: true, scenesPass: true, enough: true }])
    expect(summarize(gradeSpot(t, 'c0', 0, { size: false }))).toMatchObject([{ good: 39, spotsPass: false, scenesPass: true }])
    expect(summarize({ ...t, scenes: t.scenes.slice(0, 9) })).toMatchObject([{ enough: false }])
  })
  it('muốn chụp theo chỗ nào cũng tính, không riêng chỗ đầu', () => {
    expect(summarize(gradeSpot(addScene(EMPTY, scene('a')), 'a', 3, { want: true }))).toMatchObject([{ want: 1, scenesPass: true }])
  })
  it('cảnh chưa chấm không giúp cho đủ 10 cảnh', () => {
    let t = EMPTY
    for (let i = 0; i < 9; i++) t = graded(t, `c${i}`, 5, true)
    t = addScene(addScene(t, scene('x')), scene('y'))
    expect(summarize(t)).toMatchObject([{ scenes: 9, waiting: 2, enough: false }])
  })
  it('hỏi lại trên cùng bộ ảnh thì vẫn tính điểm, nhưng không thành cảnh mới', () => {
    let t = EMPTY
    for (let i = 0; i < 10; i++) t = graded(t, `c${i}`, 5, true, { set: 'mot-cho' })
    expect(summarize(t)).toMatchObject([{ scenes: 1, answers: 10, spots: 50, good: 50, want: 10, enough: false }])
    for (let i = 0; i < 9; i++) t = graded(t, `d${i}`, 5, true, { set: `cho-${i}` })
    expect(summarize(t)).toMatchObject([{ scenes: 10, answers: 19, want: 19, enough: true }])
  })
  it('chỗ AI đặt hỏng phải hiện trong tổng, chỉ tính cảnh đã chấm', () => {
    const t = addScene(graded(EMPTY, 'a', 1, true, { dropped: ['Chỗ 2: sai', 'Chỗ 3: sai'] }), scene('b'))
    expect(summarize(t)).toMatchObject([{ dropped: 2 }])
  })
  it('mỗi model một nhóm, kết quả mẫu nằm riêng ở cuối', () => {
    let t = graded(EMPTY, SAMPLE_ID, 5, true, { model: SAMPLE_MODEL, ms: 0 })
    t = graded(t, 'a', 1, false, { model: 'gemini-3.8-flash', ms: 10_000 })
    t = graded(t, 'b', 3, true, { model: 'gemini-3.8-flash', ms: 20_000 })
    t = graded(t, 'c', 5, true)
    const s = summarize(t)
    expect(s.map((m) => [m.model, m.scenes, m.good, m.sample])).toEqual([
      ['gemini-3.8-flash', 2, 4, false],
      ['gemini-4-hydrogen', 1, 5, false],
      [SAMPLE_MODEL, 1, 5, true],
    ])
    expect(s[0]!.averageMs).toBe(15_000)
  })
  it('app đổi qua lại giữa các model thì mốc tính trên tổng, không tính kết quả mẫu', () => {
    let t = graded(EMPTY, SAMPLE_ID, 5, true, { model: SAMPLE_MODEL })
    for (let i = 0; i < 6; i++) t = graded(t, `a${i}`, 4, true, { model: 'gemini-helium' })
    expect(overall(t)).toBeNull()
    for (let i = 0; i < 4; i++) t = graded(t, `b${i}`, 4, i < 2, { model: 'gemini-robotics-er-2-preview' })
    t = addFail(t, { at: '2026-12-23T05:00:00.000Z', model: 'gemini-4-hydrogen', reason: 'quota', detail: '' })
    expect(overall(t)).toMatchObject({ model: ALL_MODELS, sample: false, scenes: 10, spots: 50, good: 40, want: 8, spotsPass: true, scenesPass: true, enough: true, fails: { quota: 1 } })
    expect(summarize(t).map((m) => m.enough)).toEqual([false, false, false, false])
  })
  it('một bộ ảnh hỏi hai model vẫn là một cảnh', () => {
    const t = graded(graded(EMPTY, 'a', 5, true, { set: 'x' }), 'b', 5, true, { set: 'x', model: 'gemini-helium' })
    expect(overall(t)).toMatchObject({ scenes: 1, answers: 2 })
  })
  it('lần gọi hỏng đếm theo lý do, không lẫn vào số cảnh', () => {
    let t = addFail(EMPTY, { at: '2026-12-23T05:00:00.000Z', model: 'm', reason: 'quota', detail: '' })
    t = addFail(addFail(t, { ...t.fails[0]! }), { ...t.fails[0]!, reason: 'timeout' })
    expect(summarize(t)).toMatchObject([{ model: 'm', scenes: 0, waiting: 0, fails: { quota: 2, timeout: 1 }, spotsPass: false, scenesPass: false, averageMs: null }])
  })
})

describe('nhận ra bộ ảnh đã hỏi', () => {
  const photo = (...b: number[]) => new Uint8Array(b).buffer
  it('chọn lại đúng các ảnh đó, dù khác thứ tự, thì là một bộ', () => {
    expect(photoSet([photo(1, 2), photo(3, 4)])).toBe(photoSet([photo(3, 4), photo(1, 2)]))
  })
  it('khác một ảnh, thiếu một ảnh, hay lặp ảnh thì là bộ khác', () => {
    const all = [[photo(1, 2), photo(3, 4)], [photo(1, 2), photo(3, 5)], [photo(1, 2)], [photo(1, 2), photo(1, 2)], [photo(2, 1), photo(3, 4)]].map(photoSet)
    expect(new Set(all).size).toBe(5)
  })
})

describe('cất trong máy', () => {
  const memory = (first?: string) => {
    const kept = new Map(first === undefined ? [] : [['so-dang.bang-cham-ai', first]])
    return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), kept } as unknown as Storage & { kept: Map<string, string> }
  }
  it('ghi rồi đọc lại y nguyên, đúng một khóa', () => {
    const m = memory(),
      t = addFail(graded(EMPTY, 'a', 2, true), { at: '2026-12-23T05:00:00.000Z', model: 'm', reason: 'quota', detail: 'Hết lượt' })
    expect(saveTable(t, () => m)).toBe(true)
    expect(loadTable(() => m)).toEqual(t)
    expect(m.kept.size).toBe(1)
  })
  it.each([undefined, '', '{', 'null', '[]', '"a"', '{"scenes":5}', '{"scenes":[null,3,{"id":"a"}],"fails":{}}'])('nội dung hỏng %j thì coi như trống', (raw) => {
    expect(readTable(raw ?? null)).toEqual(EMPTY)
  })
  it('dòng cũ chưa ghi bộ ảnh vẫn đọc được, mỗi dòng là một cảnh', () => {
    const t = readTable(JSON.stringify(graded(graded(EMPTY, 'a', 1, false), 'b', 1, false)))
    expect(summarize(t)).toMatchObject([{ scenes: 2, answers: 2 }])
  })
  it('hỏng một cảnh thì giữ các cảnh còn lại', () => {
    const t = graded(EMPTY, 'a', 1, false),
      raw = JSON.stringify({ ...t, scenes: [{ id: 'hong', spots: 'x' }, ...t.scenes, t.scenes[0]] })
    expect(readTable(raw).scenes).toEqual(t.scenes)
  })
  it('máy không cho cất thì không ném lỗi', () => {
    const blocked = () => {
        throw new DOMException('The operation is insecure.', 'SecurityError')
      },
      full = { getItem: () => null, setItem: () => blocked() } as unknown as Storage
    expect(loadTable(blocked)).toEqual(EMPTY)
    expect(saveTable(EMPTY, blocked)).toBe(false)
    expect(saveTable(EMPTY, () => full)).toBe(false)
  })
})

describe('tải bảng chấm', () => {
  it('đủ mục, chỉ có số liệu chấm', () => {
    const t = addFail(gradeSpot(graded(EMPTY, 'a', 2, true), 'a', 0, { moved: true }), { at: '2026-12-23T05:00:00.000Z', model: 'm', reason: 'quota', detail: 'Hết lượt' }),
      j = JSON.parse(exportTable(t, new Date('2026-12-23T06:00:00Z')))
    expect(j.exportedAt).toBe('2026-12-23T06:00:00.000Z')
    expect(j.totals).toHaveLength(2)
    expect(j.scenes).toEqual(t.scenes)
    expect(j.fails).toEqual(t.fails)
    expect(Object.keys(j.scenes[0]).sort()).toEqual(['at', 'dropped', 'graded', 'id', 'model', 'ms', 'people', 'photoCount', 'spots'])
    expect(Object.keys(j.scenes[0].spots[0]).sort()).toEqual(['box', 'doubtful', 'moved', 'photo', 'place', 'poseId', 'size', 'want'])
  })
})
