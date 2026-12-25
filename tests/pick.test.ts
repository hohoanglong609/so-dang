// Gợi ý không cần AI: chọn dáng hợp chỗ, rồi đặt vào ảnh cho đủ ba chỗ.
import { describe, expect, it } from 'vitest'
import { fillShots, pickPoses, shotLately, type PickQuery } from '../src/core/pick'
import { focalShare } from '../src/core/tilt'
import type { CustomPose, PoseState } from '../src/data/types'
import { defaultSpots, floorMatch, poseById, poses, shootLesson, type OverviewPhoto, type People, type Pose, type Spot } from '../src/ve'

const NOW = Date.parse('2026-12-22T12:00:00Z')
const HOUR = 3_600_000
const ids = (list: readonly Pose[]) => list.map((p) => p.id)
const pick = (q: PickQuery, states: PoseState[] = [], skip?: string[]) => ids(pickPoses(poses, q, states, NOW, skip))
const state = (poseId: string, o: Partial<PoseState> = {}): PoseState => ({ poseId, favorite: false, updatedAt: '2026-12-22T00:00:00Z', ...o })
const hoursAgo = (h: number) => new Date(NOW - h * HOUR).toISOString()

describe('chọn dáng', () => {
  it.each([
    ['cafe', 'ghe', 1, ['ngoi-ghe-bat-cheo', 'ngoi-ban-om-ly', 'chong-cam-ben-ban']],
    ['bien', 'lan_can', 1, ['vin-lan-can-nhin-xa', 'gac-tay-lan-can', 'gio-thoi-toc']],
    ['cafe', 'cua_so', 1, ['dung-canh-cua-so', 'tua-khung-cua-so', 'nghieng-mat-phia-sang']],
    ['duong_pho', 'cau_thang', 2, ['hai-nguoi-ngoi-lech', 'hai-nguoi-nghieng-dau', 'hai-nguoi-cham-dau']],
    ['thien_nhien', 'khong', 3, ['ba-nguoi-buoc-toi', 'ba-nguoi-vai-chong-vai', 'ba-nguoi-chum-dau']],
  ] as const)('%s, %s, %i người', (place, prop, people, want) => {
    expect(poses).toHaveLength(32)
    expect(pick({ people, place, prop })).toEqual(want)
  })
  it('bằng điểm thì theo id, không theo thứ tự trong bộ dáng', () => {
    const q = { people: 1, place: 'bien', prop: 'lan_can' } as const
    expect(ids(pickPoses([...poses].reverse(), q, [], NOW))).toEqual(pick(q))
  })
  it('dáng moi_noi chỉ được cộng một lần dù ghi thêm cả nơi đang đứng', () => {
    // Cộng hai lần thì dung-xoay-tay-dua-len được 4 điểm, vượt di-roi-ngoai-lai
    expect(pick({ people: 1, place: 'duong_pho' })[1]).toBe('di-roi-ngoai-lai')
  })
  it('không cho biết nơi chốn thì chỉ dáng moi_noi được điểm nơi chốn', () => {
    for (const id of pick({ people: 1 })) expect(poseById(id)!.scenes).toContain('moi_noi')
    expect(pick({ people: 1 })).toEqual(['buoc-di-nhin-sang-ben', 'di-roi-ngoai-lai', 'nghieng-mat-phia-sang'])
  })
  it('yêu thích được thêm một điểm', () => {
    const q = { people: 1, place: 'bien', prop: 'lan_can' } as const
    expect(pick(q, [state('nhin-qua-vai', { favorite: true })])[2]).toBe('nhin-qua-vai')
  })
  it('đúng từng mức điểm: đồ dựa 3, nơi chốn 2, yêu thích 1, vừa chụp trừ 3', () => {
    // Bốn dáng cùng cỡ khung nên thứ tự trả về là thứ tự điểm, bằng điểm thì id nhỏ đứng trước
    const make = (id: string, scenes: Pose['scenes'], props: Pose['props']): Pose => ({ ...poses.find((p) => p.people === 1)!, id, scenes, props }),
      order = (list: Pose[], states: PoseState[] = []) => ids(pickPoses(list, { people: 1, place: 'bien', prop: 'ghe' }, states, NOW)),
      prop = (id: string) => make(id, ['cafe'], ['ghe']),
      place = (id: string) => make(id, ['bien'], ['tuong']),
      none = (id: string) => make(id, ['cafe'], ['tuong']),
      liked = [state('a', { favorite: true })],
      shot = [state('a', { shotAt: hoursAgo(1) })]
    expect(order([place('a'), prop('b')])).toEqual(['b', 'a'])
    expect(order([none('a'), place('b')], liked)).toEqual(['b', 'a'])
    expect(order([place('a'), prop('b')], liked)).toEqual(['a', 'b'])
    expect(order([prop('a'), none('b')], shot)).toEqual(['a', 'b'])
    expect(order([none('a'), prop('b')], [state('b', { shotAt: hoursAgo(1) })])).toEqual(['a', 'b'])
    expect(order([prop('b'), place('c')], [state('c', { favorite: true })])).toEqual(['b', 'c'])
  })
  it('đã chụp trong 24 giờ thì bị trừ, quá 24 giờ thì thôi', () => {
    const q = { people: 1, place: 'bien', prop: 'lan_can' } as const
    expect(pick(q, [state('gio-thoi-toc', { shotAt: hoursAgo(23) })])[2]).toBe('nhin-qua-vai')
    expect(pick(q, [state('gio-thoi-toc', { shotAt: hoursAgo(25) })])[2]).toBe('gio-thoi-toc')
    expect(pick({ people: 1, place: 'cafe', prop: 'ghe' }, [state('ngoi-ghe-bat-cheo', { shotAt: hoursAgo(1) })])[0]).not.toBe('ngoi-ghe-bat-cheo')
    // Dấu tích ở Chọn nhanh theo đúng luật này
    const marked = (o?: Partial<PoseState>) => shotLately(o && state('gio-thoi-toc', o), NOW)
    expect([marked({ shotAt: hoursAgo(23) }), marked({ shotAt: hoursAgo(25) }), marked({ favorite: true }), marked()]).toEqual([true, false, false, false])
  })
  it('skip không bao giờ trả lại, kể cả khi hết dáng', () => {
    const q = { people: 3, place: 'thien_nhien', prop: 'khong' } as const,
      first = pick(q),
      second = pick(q, [], first)
    expect(second).toHaveLength(2)
    expect(second.some((id) => first.includes(id))).toBe(false)
    expect(pick(q, [], [...first, ...second])).toEqual([])
  })
  it('thiếu cỡ khung nào thì bù bằng dáng cao điểm kế tiếp, không trùng', () => {
    // Bỏ hết cận mặt của 1 người
    const noFace = poses.filter((p) => p.photo.framing !== 'can_mat'),
      got = pickPoses(noFace, { people: 1, place: 'cafe', prop: 'ghe' }, [], NOW)
    expect(ids(got)).toEqual(['ngoi-ghe-bat-cheo', 'ngoi-ban-om-ly', 'buoc-di-nhin-sang-ben'])
  })
  it('đúng số người, tối đa ba, không trùng, ở mọi nơi và mọi đồ dựa', () => {
    for (const people of [1, 2, 3] as const)
      for (const place of ['cafe', 'duong_pho', 'thien_nhien', 'bien', 'kien_truc', 'trong_nha', undefined] as const)
        for (const prop of ['ghe', 'tuong', 'cau_thang', 'cua_so', 'lan_can', 'loi_di', 'khong', undefined] as const) {
          const got = pickPoses(poses, { people, place, prop }, [], NOW)
          expect(new Set(ids(got)).size).toBe(3)
          expect(got.every((p) => p.people === people)).toBe(true)
        }
  })
  it('dáng người dùng đã xóa thì không gợi ý', () => {
    const own: CustomPose = { ...poseById('chong-cam-ben-ban')!, id: 'a-cua-toi', basePoseId: 'chong-cam-ben-ban', tags: [], createdAt: '', updatedAt: '' },
      q = { people: 1, place: 'cafe', prop: 'ghe' } as const
    expect(ids(pickPoses([...poses, own], q, [], NOW))[2]).toBe('a-cua-toi')
    expect(ids(pickPoses([...poses, { ...own, deletedAt: '2026-12-01T00:00:00Z' } as CustomPose], q, [], NOW))).not.toContain('a-cua-toi')
  })
})

describe('bù cho đủ ba chỗ', () => {
  const photo = (i: number): OverviewPhoto => ({ id: `tam-${i}`, image: null as never, width: 1650, height: 2200, focal35: 26, horizon: 0.5, number: i + 1 }),
    three = [0, 1, 2].map(photo),
    one = [{ ...photo(0), number: null }],
    picks = pickPoses(poses, { people: 1, place: 'cafe', prop: 'ghe' }, [], NOW),
    placed = (at: number, o: Partial<Spot> = {}) => ({
      spot: { poseId: 'dung-tay-dut-tui', x: 0.4, y: 0.8, scale: 0.2, mirrored: true, side: null, light: 'trai' as const, stand: 'Đứng cạnh cửa', camera: null, why: null, clean: [], ...o },
      photo: at,
      doubtful: true,
    }),
    apart = (list: { spot: Spot; photo: number }[]) => {
      for (const [i, a] of list.entries()) for (const b of list.slice(i + 1)) if (a.photo === b.photo) expect(Math.abs(a.spot.x - b.spot.x)).toBeGreaterThan(0.13)
    }

  it('chưa có chỗ nào: cảnh một tấm thì ba chỗ trên tấm đó', () => {
    const got = fillShots([], picks, one, 1)
    expect(got.map((g) => g.photo)).toEqual([0, 0, 0])
    expect(got.map((g) => g.spot)).toEqual(defaultSpots(1, one[0]!, ids(picks)))
    expect(got.every((g) => !g.doubtful)).toBe(true)
  })
  it('chưa có chỗ nào: cảnh ba tấm thì mỗi tấm một chỗ, đứng giữa', () => {
    const got = fillShots([], picks, three, 1)
    expect(got.map((g) => g.photo)).toEqual([0, 1, 2])
    expect(got.map((g) => g.spot.x)).toEqual([0.5, 0.5, 0.5])
    expect(got.map((g) => g.spot.poseId)).toEqual(ids(picks))
    expect(fillShots([], picks, three.slice(0, 2), 1).map((g) => g.photo)).toEqual([0, 1, 0])
  })
  it('chỗ bù lấy hướng sáng AI thấy trên cùng tấm, tấm khác chụp từ góc khác nên không lấy', () => {
    const got = fillShots([placed(0)], picks, three.slice(0, 2), 1)
    expect(got.map((g) => [g.photo, g.spot.light])).toEqual([
      [0, 'trai'],
      [1, 'deu'],
      [0, 'trai'],
    ])
  })
  it('có 1 chỗ ở tấm 1 của cảnh ba tấm thì bù ở tấm 2 và 3, chỗ cũ giữ nguyên', () => {
    const v = placed(0),
      got = fillShots([v], picks, three, 1)
    expect(got[0]).toBe(v)
    expect(got.map((g) => g.photo)).toEqual([0, 1, 2])
    expect(got.slice(1).map((g) => g.spot.poseId)).toEqual(ids(picks).slice(0, 2))
  })
  it('tấm nào chưa có chỗ thì được bù trước', () => {
    expect(fillShots([placed(2)], picks, three, 1).map((g) => g.photo)).toEqual([2, 0, 1])
    expect(fillShots([placed(1), placed(1, { x: 0.8, poseId: 'nhin-qua-vai' })], picks, three, 1).map((g) => g.photo)).toEqual([1, 1, 0])
  })
  it('nhiều tấm thì mỗi tấm tối đa 2 chỗ, một tấm thì tối đa 3', () => {
    const two = three.slice(0, 2),
      got = fillShots([placed(0)], picks, two, 1)
    expect(got.map((g) => g.photo).sort()).toEqual([0, 0, 1])
    apart(got)
    expect(fillShots([placed(0)], picks, one, 1).map((g) => g.photo)).toEqual([0, 0, 0])
  })
  it('đủ ba chỗ thì không thêm, chỗ cũ không bị đổi', () => {
    const v = [placed(0), placed(1, { poseId: 'nhin-qua-vai' }), placed(2, { poseId: 'gio-thoi-toc' }), placed(2, { x: 0.8, poseId: 'di-roi-ngoai-lai' })],
      copy = structuredClone(v)
    expect(fillShots(v, picks, three, 1)).toEqual(copy)
    expect(v).toEqual(copy)
  })
  it('hai người đứng sẵn ở đâu thì người bù cũng không đè lên', () => {
    for (let x = 0.05; x < 1; x += 0.05) apart(fillShots([placed(0, { x })], picks, one, 1))
  })
  it('không lặp lại dáng đã có, thiếu dáng thì lấy dáng hợp mọi nơi đúng số người', () => {
    for (const people of [1, 2, 3] as People[]) {
      const some = pickPoses(poses, { people }, [], NOW)
      for (const list of [[], some.slice(0, 1), some, [...some.slice(0, 1), ...some.slice(0, 1)], picks]) {
        const valid = some.slice(0, 1).map((p) => placed(0, { poseId: p.id }))
        for (const v of [[], valid]) {
          const got = fillShots(v, list, three, people)
          expect(got).toHaveLength(3)
          expect(new Set(got.map((g) => g.spot.poseId)).size).toBe(3)
          expect(got.every((g) => poseById(g.spot.poseId)!.people === people)).toBe(true)
          apart(got)
        }
      }
    }
  })
  describe('tấm chụp ngửa máy lên để lấy thứ gì đó cao', () => {
    const up = (i: number, horizon = 0.7): OverviewPhoto => ({ ...photo(i), horizon }),
      full = pickPoses(poses, { people: 1 }, [], NOW),
      fits = (p: Pose) => p.photo.framing === 'toan_than' && p.photo.orientation === 'doc'
    it('dáng toàn thân giữ trọn cảnh phía sau, bài chụp dùng được thật', () => {
      for (const horizon of [0.6, 0.72, 0.85])
        for (const p of poses.filter(fits)) {
          const { spot } = fillShots([], [p], [up(0, horizon)], p.people)[0]!
          expect(spot.depth, p.id).toEqual({ kind: 'nen_xa', label: 'cảnh phía sau', box: [30, 120, Math.round(horizon * 1000) + 10, 880] })
          expect(shootLesson(up(0, horizon), spot).facts.depth, `${p.id} ở ${horizon}`).toBe('nen_xa')
        }
    })
    it('máy cầm gần thẳng, dáng chụp gần, nhóm chụp ngang: như cũ', () => {
      const depthOf = (p: Pose, horizon: number) => fillShots([], [p], [up(0, horizon)], p.people)[0]!.spot.depth?.kind
      for (const p of poses) {
        expect(depthOf(p, 0.57), p.id).toBe(depthOf(p, 0.5))
        if (!fits(p)) expect(depthOf(p, 0.7), p.id).toBe(depthOf(p, 0.5))
      }
    })
    it('tính theo độ nghiêng của máy: chụp ngang, chụp 0,5x cũng một mức như nhau', () => {
      const at = (deg: number, o: Partial<OverviewPhoto>) => {
        const lens = { ...photo(0), ...o },
          pose = poseById('dung-tay-dut-tui')!
        return fillShots([], [pose], [{ ...lens, horizon: 0.5 + Math.tan((deg * Math.PI) / 180) * focalShare(lens) }], 1)[0]!.spot.depth?.kind
      }
      for (const o of [{}, { width: 2200, height: 1650 }, { focal35: 13 }, { focal35: 24, width: 2200, height: 1650 }]) {
        expect(at(5, o), JSON.stringify(o)).toBeUndefined()
        expect(at(9, o), JSON.stringify(o)).toBe('nen_xa')
        expect(at(-12, o), JSON.stringify(o)).toBeUndefined()
      }
    })
    it('dáng toàn thân vào đúng tấm ngửa máy, dáng chụp gần vào tấm chụp thẳng', () => {
      expect(full.map((p) => p.photo.framing)).toEqual(['toan_than', 'nua_nguoi', 'can_mat'])
      for (const at of [0, 1, 2]) {
        const got = fillShots([], full, [0, 1, 2].map((i) => (i === at ? up(i) : photo(i))), 1),
          tall = got.find((g) => g.photo === at)!
        expect(got.map((g) => g.photo).sort(), `tấm ${at}`).toEqual([0, 1, 2])
        expect(poseById(tall.spot.poseId)!.photo.framing, `tấm ${at}`).toBe('toan_than')
      }
      // Không tấm nào ngửa, hay tấm nào cũng ngửa: theo thứ tự tấm như cũ
      expect(fillShots([], full, three, 1).map((g) => g.photo)).toEqual([0, 1, 2])
      expect(fillShots([], full, [0, 1, 2].map((i) => up(i)), 1).map((g) => g.photo)).toEqual([0, 1, 2])
    })
  })
  describe('nửa người, cận mặt đứng tự do thì kèm cách tách khỏi nền', () => {
    const alone = (p: Pose): Spot => fillShots([], [p], one, p.people)[0]!.spot,
      lesson = (s: Spot) => {
        const { title, steps, facts } = shootLesson(one[0]!, s)
        return { title, steps, facts }
      }
    it('toàn thân thì không, để còn thấy cảnh. Dáng phải có ghế, có tường cũng không', () => {
      const deep = poses.filter((p) => alone(p).depth)
      expect(ids(deep)).toEqual([
        'di-roi-ngoai-lai',
        'nghieng-mat-phia-sang',
        'gio-thoi-toc',
        'nhin-qua-vai',
        'hai-nguoi-khoac-vai',
        'hai-nguoi-cham-dau',
        'ba-nguoi-vai-chong-vai',
        'ba-nguoi-chum-dau',
      ])
      for (const p of deep) expect(alone(p).depth).toEqual({ kind: 'tach_nen', label: 'nền phía sau', box: null })
    })
    it('một người: bài có bước đưa ra trước ba bước. Chỗ đã có sẵn thì không thêm gì', () => {
      const got = fillShots([placed(0, { poseId: 'nhin-qua-vai' })], pickPoses(poses, { people: 1 }, [], NOW), three, 1),
        says = got.map((g) => lesson(g.spot).steps.some((s) => s.lines.join(' ') === 'Đưa người mẫu ra trước ba bước'))
      expect(got.map((g) => poseById(g.spot.poseId)!.photo.framing)).toEqual(['can_mat', 'toan_than', 'nua_nguoi'])
      expect(says).toEqual([false, false, true])
    })
    it('hai, ba người cầm máy ngang: bộ máy tự bỏ, bài ra y như khi không có', () => {
      for (const p of poses.filter((p) => p.people > 1 && p.photo.orientation === 'ngang')) {
        const spot = alone(p)
        expect(lesson(spot)).toEqual(lesson({ ...spot, depth: null }))
        expect(lesson(spot).facts.depth).toBeNull()
      }
    })
  })
  it('người bù đứng đúng cỡ theo mặt sàn của tấm đó', () => {
    const tilted = [photo(0), { ...photo(1), horizon: 0.42 }, { ...photo(2), width: 2200, height: 1650 }]
    for (const g of fillShots([placed(0)], picks, tilted, 1).slice(1)) expect(floorMatch(tilted[g.photo]!, g.spot)).toBeCloseTo(1, 6)
  })
})
