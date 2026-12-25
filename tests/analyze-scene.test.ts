// Nối ảnh, AI, phần bù và cơ sở dữ liệu: AI im, hỏng, hay về muộn thì cảnh vẫn có chỗ đứng, và phần người dùng đã chỉnh không bao giờ mất.
// AI ở đây luôn là giả, không bài nào gọi ra ngoài.
import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { analyzeScene, type AnalyzeInput, type AnalyzeOptions, type FailReason, type Outcome } from '../src/ai/analyze'
import { MODELS, forgetBusy } from '../src/ai/models'
import { placeShot, readResult, type AiScene } from '../src/ai/read-result'
import { addSpot, askAi, askLostOnes, finishAsking, isAnswered, runAnalysis, stopAsking, takeOffer, useRules, watchLostOnes } from '../src/app/analyze-scene'
import { askingNow, onAsking, stopAll } from '../src/app/asking'
import { recentErrors } from '../src/app/errors'
import { pickPoses } from '../src/core/pick'
import type { Gravity } from '../src/core/tilt'
import { createScene, db, deleteScene, getScene, markDone, setShots, updateShot } from '../src/data/db'
import { shrink } from '../src/data/images'
import { saveSettings } from '../src/data/settings'
import type { PoseState, SceneShot } from '../src/data/types'
import { poseById, poses, type OverviewPhoto, type People, type Prop } from '../src/ve'
import { lean } from './apple-note'

vi.mock('../src/ai/analyze', async (real) => ({ ...(await real<typeof import('../src/ai/analyze')>()), analyzeScene: vi.fn() }))
vi.mock('../src/data/images', async (real) => ({ ...(await real<typeof import('../src/data/images')>()), shrink: vi.fn() }))

const ask = vi.mocked(analyzeScene),
  small = vi.mocked(shrink),
  sample = readResult(readFileSync('mau/ket-qua-ai-mau.json', 'utf8'), { photoCount: 3, people: 1, poses }) as { ok: true; scene: AiScene },
  answer = (scene: Partial<AiScene> = {}): Outcome => ({ ok: true, scene: { ...sample.scene, ...scene }, ms: 1, model: 'm' }),
  fail = (reason: FailReason): Outcome => ({ ok: false, reason, detail: `chi tiết ${reason}`, model: 'm' }),
  blob = (mark: number) => new Blob([new Uint8Array([mark])], { type: 'image/jpeg' }),
  newScene = (o: { photos?: number; people?: People; note?: string; gravity?: Gravity } = {}) =>
    createScene({ people: o.people ?? 1, note: o.note, photos: Array.from({ length: o.photos ?? 3 }, (_, i) => ({ blob: blob(i + 1), width: 1536, height: 2048, focal35: 26, gravity: o.gravity ?? null, wide: false })) }),
  read = async (id: string) => (await getScene(id))!,
  run = (id: string, o: Partial<{ onStep: (t: string) => void; signal: AbortSignal }> = {}) => runAnalysis(id, { onStep: () => {}, signal: new AbortController().signal, ...o }),
  posesOf = (shots: SceneShot[]) => shots.map((s) => s.poseId),
  photosOf = (shots: SceneShot[]) => shots.map((s) => s.photo),
  propsOf = (s: SceneShot) => poseById(s.poseId)!.props,
  /** Một lượt hỏi dừng lại chờ tới khi bài thử cho trả lời */
  held = () => {
    let give!: (r: Outcome) => void
    const wait = new Promise<Outcome>((r) => (give = r))
    ask.mockImplementationOnce(() => wait)
    return give
  }

/** Trang giả: có mạng hay không, đang hiện hay bị che, và ba sự kiện mà app canh */
const page = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState }),
  net = { onLine: true },
  hide = () => ((page.visibilityState = 'hidden'), page.dispatchEvent(new Event('visibilitychange'))),
  show = () => ((page.visibilityState = 'visible'), page.dispatchEvent(new Event('visibilitychange'))),
  offline = () => (net.onLine = false),
  online = () => ((net.onLine = true), page.dispatchEvent(new Event('online')))
let kept: Map<string, string>

beforeEach(async () => {
  kept = new Map()
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) })
  vi.stubGlobal('sessionStorage', { removeItem: () => {} })
  vi.stubGlobal('navigator', net)
  vi.stubGlobal('document', page)
  vi.stubGlobal('location', { hash: '#/' })
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page))
  net.onLine = true
  page.visibilityState = 'visible'
  forgetBusy()
  ask.mockReset()
  small.mockReset()
  small.mockImplementation(async (b) => ({ blob: b, width: 768, height: 1024 }))
  await Promise.all(db.tables.map((t) => t.clear()))
  saveSettings({ aiKey: 'khoa-bia-de-thu', aiConsentAt: '2026-12-24T00:00:00.000Z' })
})
afterEach(async () => {
  for (const [id, job] of askingNow()) {
    stopAsking(id)
    await job.done
  }
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('AI trả lời được', () => {
  it('cảnh có đủ tên, nơi chốn, đường chân trời và năm chỗ, đúng thứ tự AI chọn', async () => {
    ask.mockResolvedValue(answer({ horizons: [0.48, 0.5, 0.52] }))
    const { id } = await newScene()
    expect(await run(id)).toEqual({ source: 'ai' })
    const s = await read(id)
    expect(s).toMatchObject({ source: 'ai', title: 'Phố tường vàng', place: 'duong_pho', summary: sample.scene.summary })
    expect(s.photos.map((p) => p.horizon)).toEqual([0.48, 0.5, 0.52])
    expect(posesOf(s.shots)).toEqual(sample.scene.shots.map((q) => q.poseId))
    expect(photosOf(s.shots)).toEqual([0, 0, 1, 1, 2])
    expect(new Set(s.shots.map((q) => q.id)).size).toBe(5)
    expect(s.shots[0]).toMatchObject({ light: 'trai', sun: 'gat', stand: 'Đứng trước tường vàng, cách tường hai bước', doubtful: false })
    expect([s.reason, s.offer]).toEqual([undefined, undefined])
  })
  it('ảnh có ghi máy ngửa 8 độ: cỡ người tính theo số đo, không theo số AI đoán, bỏ qua gợi ý rồi hỏi lại cũng vậy', async () => {
    ask.mockResolvedValue(answer({ horizons: [0.5, 0.5, 0.5] }))
    const { id } = await newScene({ gravity: lean(8) }),
      flat = await newScene()
    await run(id)
    await run(flat.id)
    const s = await read(id),
      h = s.photos[0]!.horizon
    expect(h).toBeCloseTo(0.6055, 3)
    expect(s.photos.map((p) => p.horizon)).toEqual([h, h, h])
    const real: OverviewPhoto = { id: 'do', image: null as never, width: 1536, height: 2048, focal35: 26, horizon: h, number: null }
    expect(s.shots.map((q) => q.scale)).toEqual(sample.scene.shots.map((q) => placeShot(q, real).spot.scale))
    expect(s.shots.map((q) => q.scale)).not.toEqual((await read(flat.id)).shots.map((q) => q.scale))
    await setShots(id, { shots: [] })
    await run(id)
    expect((await read(id)).photos[0]!.horizon).toBe(h)
  })
  it('máy ngửa 25 độ mà không có AI: người đứng ở đáy ảnh, cao chưa tới một phần sáu ảnh', async () => {
    const { id } = await newScene({ gravity: lean(25) })
    await useRules(id)
    const { shots, photos } = await read(id)
    expect(shots).toHaveLength(3)
    expect(photos[0]!.horizon).toBeCloseTo(0.85, 2)
    for (const q of shots) {
      expect(q.y, q.poseId).toBeGreaterThan(0.9)
      expect(q.scale * 1.62, q.poseId).toBeLessThan(1 / 6)
    }
  })
  it('gửi ảnh cạnh dài 1024, chất lượng 0,8, theo thứ tự tấm, kèm số người và ghi chú, hỏi theo model đã chọn', async () => {
    ask.mockResolvedValue(answer())
    await run((await newScene({ note: 'Áo trắng' })).id)
    expect(small.mock.calls.map(([, side, quality]) => [side, quality])).toEqual(Array(3).fill([1024, 0.8]))
    const [input] = ask.mock.calls[0]!
    expect(input).toMatchObject({ apiKey: 'khoa-bia-de-thu', people: 1, note: 'Áo trắng', models: [...MODELS] } satisfies Partial<AnalyzeInput>)
    // Chỉ có phần base64, không có "data:" đứng trước
    expect(input.photos.map((p) => atob(p.base64))).toEqual(['\x01', '\x02', '\x03'])
    expect(input.poses).toHaveLength(32)
    saveSettings({ aiModel: MODELS[3] })
    await run((await newScene()).id)
    expect(ask.mock.calls[1]![0].models).toEqual([MODELS[3]])
  })
  it('đổi model thì báo ra câu không có tên model', async () => {
    ask.mockImplementation(async (_: AnalyzeInput, o?: AnalyzeOptions) => {
      o!.onSkip!({ model: 'a', reason: 'quota', detail: '', next: 'b' })
      return answer()
    })
    const said: string[] = []
    await run((await newScene()).id, { onStep: (t) => said.push(t) })
    expect(said).toEqual(['AI này đang bận, đang hỏi AI khác'])
  })
  it('chỉ một chỗ dùng được thì bù cho đủ ba, mỗi tấm một chỗ, chỗ của AI đứng trước và không trùng dáng', async () => {
    ask.mockResolvedValue(answer({ shots: sample.scene.shots.slice(2, 3), dropped: ['Chỗ 1: trùng dáng'] }))
    const { id } = await newScene()
    await run(id)
    const { shots, source } = await read(id)
    expect(source).toBe('ai')
    expect(shots[0]!.poseId).toBe(sample.scene.shots[2]!.poseId)
    expect(photosOf(shots).sort()).toEqual([0, 1, 2])
    expect(new Set(posesOf(shots)).size).toBe(3)
    // Vì sao bỏ chỗ nào thì nằm ở sổ lỗi, cho Long chép ra
    expect(recentErrors()[0]!.message).toContain('Chỗ 1: trùng dáng')
  })
  it('chỗ bù là những dáng hợp nhất trong số AI chưa chọn', async () => {
    const at = { people: 1, place: sample.scene.place! } as const,
      // AI chọn đúng dáng mà thư viện cũng xếp đầu
      [first] = pickPoses(poses, at, [], Date.now()),
      next = pickPoses(poses, at, [], Date.now(), [first!.id]).slice(0, 2)
    ask.mockResolvedValue(answer({ shots: [{ ...sample.scene.shots[0]!, poseId: first!.id }] }))
    const { id } = await newScene()
    await run(id)
    expect(posesOf((await read(id)).shots).sort()).toEqual([first!, ...next].map((p) => p.id).sort())
  })
})

it('ghi xong rồi kho mới đứt, chưa kịp báo: chạy lại không đẻ ra câu "Có gợi ý từ AI" thừa', async () => {
  const { id } = await newScene(),
    start = db.transaction.bind(db) as (...a: unknown[]) => Promise<unknown>
  let writes = 0
  ask.mockResolvedValue(answer())
  vi.spyOn(db, 'transaction').mockImplementation((async (...a: unknown[]) => {
    const done = await start(...a)
    if (a[0] === 'rw' && ++writes === 1) throw new DOMException('Connection to Indexed Database server lost. Refresh the page to try again', 'UnknownError')
    return done
  }) as never)
  expect(await run(id)).toEqual({ source: 'ai' })
  expect(writes).toBe(2)
  const { source, shots, offer } = await read(id)
  expect([source, shots.length, offer ?? null]).toEqual(['ai', 5, null])
})

it('AI vừa trả lời mà đọc kho hỏng: chỉ thiếu phần tim và dáng đã chụp, câu trả lời vẫn dùng', async () => {
  const { id } = await newScene()
  ask.mockImplementation(async () => {
    vi.spyOn(db.poseStates, 'toArray').mockRejectedValue(new Error('Kho hỏng'))
    return answer()
  })
  expect(await run(id)).toEqual({ source: 'ai' })
  expect((await read(id)).shots).toHaveLength(5)
})

describe('AI không trả lời được', () => {
  it.each(['bad_key', 'quota', 'timeout', 'network', 'bad_result', 'cancelled'] as const)('%s: cảnh vẫn có người đứng trên cả ba tấm, và nhớ lý do', async (reason) => {
    ask.mockResolvedValue(fail(reason))
    const { id } = await newScene()
    expect(await run(id)).toEqual({ source: 'quy_tac', reason })
    const s = await read(id)
    expect(s).toMatchObject({ source: 'quy_tac', reason })
    expect(photosOf(s.shots)).toEqual([0, 1, 2])
    expect(new Set(posesOf(s.shots)).size).toBe(3)
    for (const q of s.shots) expect(poseById(q.poseId)!.people).toBe(1)
  })
  it('đúng số người mẫu, cảnh một tấm thì cả ba chỗ trên tấm đó', async () => {
    ask.mockResolvedValue(fail('quota'))
    const { id } = await newScene({ photos: 1, people: 2 })
    await run(id)
    const { shots } = await read(id)
    expect(photosOf(shots)).toEqual([0, 0, 0])
    for (const q of shots) expect(poseById(q.poseId)!.people).toBe(2)
  })
  it.each([
    ['chưa có khóa', 'no_key', () => saveSettings({ aiKey: '' })],
    ['chưa đồng ý gửi ảnh', 'cancelled', () => saveSettings({ aiConsentAt: undefined })],
    ['đang mất mạng', 'network', offline],
  ] as const)('%s thì không gửi gì đi, không động tới ảnh, dùng thư viện ngay', async (_, reason, given) => {
    given()
    const { id } = await newScene()
    expect(await run(id)).toEqual({ source: 'quy_tac', reason })
    expect((await read(id)).shots).toHaveLength(3)
    expect(ask).not.toHaveBeenCalled()
    expect(small).not.toHaveBeenCalled()
  })
  it('dừng lúc đang thu nhỏ ảnh thì không gửi gì đi', async () => {
    const stop = new AbortController(),
      { id } = await newScene()
    small.mockImplementationOnce(async (b) => (stop.abort(), { blob: b, width: 1, height: 1 }))
    ask.mockImplementation(async (_, o) => (o!.signal!.aborted ? fail('cancelled') : answer()))
    expect(await run(id, { signal: stop.signal })).toEqual({ source: 'quy_tac', reason: 'cancelled' })
    expect(small).toHaveBeenCalledTimes(1)
  })
  it('máy hết bộ nhớ lúc thu nhỏ ảnh: vẫn có gợi ý từ thư viện, lý do thật nằm ở sổ lỗi', async () => {
    small.mockRejectedValue(new Error('Máy hết bộ nhớ khi thu nhỏ ảnh'))
    const { id } = await newScene()
    expect(await run(id)).toEqual({ source: 'quy_tac', reason: 'bad_result' })
    expect((await read(id)).shots).toHaveLength(3)
    expect(recentErrors()[0]!.message).toContain('Máy hết bộ nhớ')
  })
  it('AI hỏng vì gì thì ghi vào sổ lỗi. Tự dừng hoặc chưa có khóa thì không phải lỗi', async () => {
    ask.mockResolvedValueOnce(fail('quota')).mockResolvedValueOnce(fail('cancelled'))
    await run((await newScene()).id)
    expect(recentErrors()[0]).toMatchObject({ where: 'Hỏi AI', message: 'quota: chi tiết quota' })
    await run((await newScene()).id)
    saveSettings({ aiKey: '' })
    await run((await newScene()).id)
    expect(recentErrors()).toHaveLength(1)
  })
})

describe('gợi ý không cần AI', () => {
  it('chọn món đồ để dựa thì dáng đổi theo, nhớ món đã chọn, lý do giữ nguyên', async () => {
    ask.mockResolvedValue(fail('quota'))
    const { id } = await newScene()
    await run(id)
    for (const prop of ['ghe', 'lan_can', 'khong'] satisfies Prop[]) {
      await useRules(id, prop)
      const s = await read(id)
      expect(s).toMatchObject({ prop, reason: 'quota', source: 'quy_tac' })
      expect(photosOf(s.shots)).toEqual([0, 1, 2])
      expect(s.shots.filter((q) => propsOf(q).includes(prop)).length, prop).toBeGreaterThanOrEqual(1)
    }
  })
  it('chỗ đã dời, đã chỉnh, đã chụp thì giữ nguyên và giữ đúng số thứ tự, chỉ đổi chỗ chưa ai đụng', async () => {
    const { id } = await newScene()
    await useRules(id)
    const before = (await read(id)).shots
    await updateShot(id, before[1]!.id, { x: 0.31, mine: true })
    await useRules(id, 'ghe')
    const after = (await read(id)).shots
    expect(after[1]).toEqual({ ...before[1], x: 0.31, mine: true })
    expect(photosOf(after)).toEqual([0, 1, 2])
    expect(after.map((q) => before.some((b) => b.id === q.id))).toEqual([false, true, false])
    await markDone(id, after[2]!.id)
    await useRules(id, 'tuong')
    const last = (await read(id)).shots
    expect(last.map((q) => q.id === after.find((a) => a.photo === q.photo)!.id)).toEqual([false, true, true])
    expect(new Set(posesOf(last)).size).toBe(3)
  })
  it('cả ba đứng trên một tấm: chỗ giữ lại không đổi số', async () => {
    const { id } = await newScene({ photos: 1 })
    await useRules(id)
    const last = (await read(id)).shots[2]!
    await updateShot(id, last.id, { mine: true })
    await useRules(id, 'ghe')
    expect((await read(id)).shots.map((q) => q.id === last.id)).toEqual([false, false, true])
  })
  it('không chọn món nào mà cảnh đã có chỗ thì không đổi gì. Cảnh của AI thì không bao giờ bị thay', async () => {
    const { id } = await newScene()
    await useRules(id)
    const first = await read(id)
    expect(first).toMatchObject({ source: 'quy_tac', reason: 'cancelled' })
    await useRules(id)
    expect((await read(id)).shots).toEqual(first.shots)
    ask.mockResolvedValue(answer())
    const ai = await newScene()
    await run(ai.id)
    const want = await read(ai.id)
    await useRules(ai.id)
    await useRules(ai.id, 'ghe')
    expect(await read(ai.id)).toEqual(want)
  })
})

describe('AI về sau khi đã vào cảnh', () => {
  const late = async (o: Partial<AiScene> = {}) => {
    const { id } = await newScene()
    await useRules(id)
    ask.mockResolvedValue(answer(o))
    expect(await run(id)).toEqual({ source: 'ai' })
    return id
  }
  it('gợi ý nằm chờ, các chỗ đang có không đổi', async () => {
    const { id } = await newScene()
    await useRules(id)
    const before = await read(id)
    ask.mockResolvedValue(answer())
    await run(id)
    const s = await read(id)
    expect(s).toMatchObject({ source: 'quy_tac', title: 'Cảnh mới', shots: before.shots })
    expect(posesOf(s.offer!.shots)).toEqual(sample.scene.shots.map((q) => q.poseId))
    expect(s.offer!.title).toBe('Phố tường vàng')
  })
  it('chịu xem: thay chỗ chưa ai đụng, giữ chỗ đã chỉnh và đã chụp ở trước, chỗ của AI nối vào sau', async () => {
    const id = await late({ horizons: [0.47, 0.5, 0.53] }),
      [moved, done, plain] = (await read(id)).shots as [SceneShot, SceneShot, SceneShot]
    await updateShot(id, moved.id, { x: 0.3, mine: true })
    await markDone(id, done.id)
    await setShots(id, takeOffer)
    const s = await read(id),
      ids = s.shots.map((q) => q.id)
    expect(s).toMatchObject({ source: 'ai', title: 'Phố tường vàng', place: 'duong_pho' })
    expect([s.reason, s.offer]).toEqual([undefined, undefined])
    expect(s.photos.map((p) => p.horizon)).toEqual([0.47, 0.5, 0.53])
    expect(s.shots).toHaveLength(7)
    expect(ids).not.toContain(plain.id)
    // Cùng tấm thì nằm liền nhau, chỗ của người dùng đứng trước
    expect(photosOf(s.shots)).toEqual([0, 0, 0, 1, 1, 1, 2])
    expect([ids.indexOf(moved.id), ids.indexOf(done.id)]).toEqual([0, 3])
    // Cảnh này giờ biết nắng ở đâu: chỗ giữ lại lấy theo chỗ AI trên chính tấm đó
    expect(s.shots[0]).toMatchObject({ x: 0.3, light: s.shots[1]!.light, sun: s.shots[1]!.sun })
  })
  it('không xem thì cất đi chứ không vứt: các chỗ đang có vẫn vậy, lúc nào xem cũng được, không hỏi thêm', async () => {
    const id = await late(),
      { offer, shots } = await read(id)
    await setShots(id, { offerHidden: true })
    // Đổi thứ khác trong cảnh thì dấu vẫn còn
    await setShots(id, { prop: 'ghe' })
    expect(await read(id)).toMatchObject({ source: 'quy_tac', offerHidden: true, offer, shots })
    const asked = ask.mock.calls.length
    await setShots(id, takeOffer)
    const s = await read(id)
    expect(s).toMatchObject({ source: 'ai', title: 'Phố tường vàng' })
    expect([s.offer, s.offerHidden]).toEqual([undefined, undefined])
    expect(posesOf(s.shots)).toEqual(sample.scene.shots.map((q) => q.poseId))
    expect(ask).toHaveBeenCalledTimes(asked)
  })
  it('đã nói không, sau đó AI có câu trả lời mới: mời lại từ đầu', async () => {
    const id = await late()
    await setShots(id, { offerHidden: true })
    ask.mockResolvedValue(answer({ title: 'Lần hai' }))
    await run(id)
    const s = await read(id)
    expect([s.offer!.title, s.offerHidden]).toEqual(['Lần hai', undefined])
  })
  it('hỏi lại mà hỏng thì chỉ đổi lý do', async () => {
    const { id } = await newScene()
    await useRules(id)
    const before = (await read(id)).shots
    ask.mockResolvedValue(fail('quota'))
    await run(id)
    expect(await read(id)).toMatchObject({ reason: 'quota', shots: before })
  })
})

describe('thêm chỗ ở tấm chưa có ai', () => {
  const add = async (id: string, photo: number, states: PoseState[] = []) => {
    const { shots, at } = addSpot(await read(id), states, photo)
    await setShots(id, { shots })
    return { at, spot: shots[at]!, shots: (await read(id)).shots }
  }
  it('đúng tấm đó, giữa tấm, dáng cảnh chưa dùng. Là chỗ của người dùng, các chỗ cũ không đổi', async () => {
    const { id } = await newScene({ photos: 5 })
    await useRules(id)
    const before = (await read(id)).shots
    expect(photosOf(before)).toEqual([0, 1, 2])
    const last = await add(id, 4)
    expect(last.at).toBe(3)
    expect(last.spot).toMatchObject({ photo: 4, x: 0.5, mine: true, doubtful: false })
    expect(last.shots).toEqual([...before, last.spot])
    // Tấm 4 đứng trước tấm 5, nên chỗ vừa thêm mang số 4, chỗ kia thành số 5
    const next = await add(id, 3)
    expect(next.at).toBe(3)
    expect(next.shots).toEqual([...before, next.spot, last.spot])
    expect(new Set(posesOf(next.shots)).size).toBe(5)
    expect(new Set(next.shots.map((q) => q.id)).size).toBe(5)
  })
  it('AI đặt tấm đẹp nhất lên trước: chỗ mới đứng sau tấm số nhỏ hơn, các chỗ của AI giữ thứ tự', async () => {
    const [a, , b] = sample.scene.shots
    ask.mockResolvedValue(answer({ shots: [{ ...b!, photo: 3 }, { ...a!, photo: 1 }, { ...sample.scene.shots[4]!, photo: 1 }] }))
    const { id } = await newScene({ photos: 5 })
    await run(id)
    expect(photosOf((await read(id)).shots)).toEqual([3, 1, 1])
    expect(photosOf((await add(id, 2)).shots)).toEqual([3, 1, 1, 2])
    expect((await add(id, 0)).at).toBe(0)
    expect(photosOf((await add(id, 4)).shots)).toEqual([0, 3, 1, 1, 2, 4])
    expect(await read(id)).toMatchObject({ source: 'ai', title: 'Phố tường vàng' })
  })
  it('chọn như lúc gợi ý: hợp món để dựa, né dáng vừa chụp', async () => {
    const { id } = await newScene({ photos: 4 })
    await useRules(id, 'ghe')
    const first = (await add(id, 3)).spot.poseId,
      s = await read(id),
      without = { ...s, shots: s.shots.filter((q) => q.photo !== 3) },
      shotAt = new Date().toISOString()
    expect(pickPoses(poses, { people: 1, prop: 'ghe' }, [], Date.now(), posesOf(without.shots))[0]!.id).toBe(first)
    const other = addSpot(without, [{ poseId: first, favorite: false, shotAt, updatedAt: shotAt }], 3)
    expect(other.shots[other.at]!.poseId).not.toBe(first)
  })
  it('ba người chỉ có năm dáng: hết dáng mới thì vẫn có người đứng ở tấm đó', async () => {
    const { id } = await newScene({ photos: 4, people: 3 })
    await useRules(id)
    const s = await read(id),
      all = poses.filter((p) => p.people === 3).map((p) => ({ ...s.shots[0]!, id: p.id, poseId: p.id })),
      { shots, at } = addSpot({ ...s, shots: all }, [], 3)
    expect(shots).toHaveLength(6)
    expect(poseById(shots[at]!.poseId)!.people).toBe(3)
  })
  it('thêm rồi mới chọn món để dựa: chỗ đã thêm ở lại, ba chỗ của app đổi dáng, không mất chỗ nào', async () => {
    const { id } = await newScene({ photos: 5 })
    await useRules(id)
    const old = (await add(id, 4), await add(id, 3)).shots
    await useRules(id, 'ghe')
    const { shots } = await read(id)
    expect(photosOf(shots)).toEqual([0, 1, 2, 3, 4])
    expect(shots.slice(3)).toEqual(old.slice(3))
    for (const q of shots.slice(0, 3)) expect(propsOf(q)).toContain('ghe')
    expect(new Set(posesOf(shots)).size).toBe(5)
  })
  it('AI về sau: chỗ đã thêm không bị thay', async () => {
    const { id } = await newScene({ photos: 4 })
    await useRules(id)
    const { spot } = await add(id, 3)
    ask.mockResolvedValue(answer())
    await run(id)
    await setShots(id, takeOffer)
    const { shots } = await read(id)
    expect(shots).toHaveLength(6)
    expect(shots.filter((q) => q.photo === 3)).toEqual([spot])
  })
})

describe('một lượt hỏi sống ngoài màn hình', () => {
  it('bấm hai lần, mở lại màn: vẫn một lượt. Xong thì thôi báo đang hỏi', async () => {
    const give = held(),
      { id } = await newScene(),
      changes = vi.fn(),
      off = onAsking(changes),
      first = askAi(id)
    expect(askAi(id)).toBe(first)
    expect(askingNow().get(id)).toMatchObject({ step: null })
    await vi.waitFor(() => expect(ask).toHaveBeenCalledTimes(1))
    ask.mock.calls[0]![1]!.onSkip!({ model: 'a', reason: 'quota', detail: '', next: 'b' })
    expect(askingNow().get(id)).toMatchObject({ step: 'AI này đang bận, đang hỏi AI khác', since: first.since })
    give(answer())
    await first.done
    expect(askingNow().has(id)).toBe(false)
    expect(changes).toHaveBeenCalledTimes(3)
    expect(ask).toHaveBeenCalledTimes(1)
    expect((await read(id)).source).toBe('ai')
    off()
  })
  it('hai cảnh hỏi cùng lúc: của ai về nấy', async () => {
    const [a, b] = [await newScene(), await newScene()],
      [giveA, giveB] = [held(), held()]
    askAi(a.id)
    await vi.waitFor(() => expect(ask).toHaveBeenCalledTimes(1))
    askAi(b.id)
    await vi.waitFor(() => expect(ask).toHaveBeenCalledTimes(2))
    giveB(answer({ title: 'Cảnh hai' }))
    await vi.waitFor(() => expect(askingNow().has(b.id)).toBe(false))
    expect(askingNow().has(a.id)).toBe(true)
    giveA(fail('quota'))
    await askingNow().get(a.id)!.done
    expect([(await read(a.id)).source, (await read(b.id)).title]).toEqual(['quy_tac', 'Cảnh hai'])
  })
  it('bấm Dừng: thôi hỏi, dùng thư viện', async () => {
    ask.mockImplementation((_, o) => new Promise((r) => o!.signal!.addEventListener('abort', () => r(fail('cancelled')))))
    const { id } = await newScene(),
      job = askAi(id)
    await vi.waitFor(() => expect(ask).toHaveBeenCalled())
    job.stop()
    await job.done
    expect(await read(id)).toMatchObject({ source: 'quy_tac', reason: 'cancelled' })
  })
  it('xóa cảnh lúc AI đang xem: không ghi gì nữa, không coi là lỗi', async () => {
    const give = held(),
      { id } = await newScene(),
      job = askAi(id)
    await vi.waitFor(() => expect(ask).toHaveBeenCalled())
    await deleteScene(id)
    stopAsking(id)
    give(answer())
    await job.done
    expect(await getScene(id)).toBeUndefined()
    expect(recentErrors()).toEqual([])
    expect(kept.has('so-dang.hoi-ai')).toBe(false)
  })
  it('màn Chờ: đợi lượt đang chạy, xong là cảnh có chỗ đứng', async () => {
    const give = held(),
      { id } = await newScene()
    askAi(id)
    const done = finishAsking(id)
    await vi.waitFor(() => expect(ask).toHaveBeenCalled())
    give(answer())
    await done
    expect((await read(id)).source).toBe('ai')
  })
  it('máy không cho ghi: lượt hỏi kết thúc êm, màn Chờ nhận được lỗi để nói ra và bấm làm lại được', async () => {
    ask.mockResolvedValue(answer())
    const { id } = await newScene(),
      full = vi.spyOn(db.scenes, 'put').mockRejectedValue(new DOMException('Hết chỗ', 'QuotaExceededError'))
    askAi(id)
    await expect(finishAsking(id)).rejects.toThrow('Hết chỗ')
    expect(askingNow().has(id)).toBe(false)
    expect(recentErrors()[0]!.message).toContain('Hết chỗ')
    full.mockRestore()
    await finishAsking(id)
    expect(await read(id)).toMatchObject({ source: 'ai', title: 'Phố tường vàng' })
  })
  it('chỉ hỏng lần ghi của AI: vẫn có gợi ý từ thư viện, và không đổ oan là mất mạng', async () => {
    ask.mockResolvedValue(answer())
    const { id } = await newScene()
    vi.spyOn(db.scenes, 'put').mockRejectedValueOnce(new DOMException('Hết chỗ', 'QuotaExceededError'))
    askAi(id)
    await finishAsking(id)
    expect(await read(id)).toMatchObject({ source: 'quy_tac', reason: 'cancelled' })
  })
})

describe('máy đầy đúng lúc cất câu trả lời của AI', () => {
  const fill = () => vi.spyOn(db.scenes, 'put').mockRejectedValue(new DOMException('Hết chỗ', 'QuotaExceededError'))
  beforeEach(() => void ask.mockResolvedValue(answer()))
  it('màn Chờ: "Làm lại" bao nhiêu lần cũng là cất lại câu đó, không hỏi thêm, lúc mất mạng cũng được', async () => {
    const { id } = await newScene(),
      full = fill()
    askAi(id)
    for (let i = 0; i < 4; i++) await expect(finishAsking(id)).rejects.toThrow('Hết chỗ')
    expect(ask).toHaveBeenCalledTimes(1)
    offline()
    full.mockRestore()
    await finishAsking(id)
    expect(await read(id)).toMatchObject({ source: 'ai', title: 'Phố tường vàng' })
    expect(ask).toHaveBeenCalledTimes(1)
  })
  it('đã vào cảnh: "Hỏi AI lại" là cất lại câu đó, xóa khóa rồi cũng được. Cất xong thì lần sau hỏi là hỏi thật', async () => {
    const { id } = await newScene()
    await useRules(id)
    const full = fill()
    for (let i = 0; i < 3; i++) await askAi(id).done
    expect([ask.mock.calls.length, isAnswered(id), (await read(id)).offer]).toEqual([1, true, undefined])
    full.mockRestore()
    saveSettings({ aiKey: '' })
    await askAi(id).done
    expect((await read(id)).offer!.title).toBe('Phố tường vàng')
    expect([ask.mock.calls.length, isAnswered(id)]).toEqual([1, false])
    saveSettings({ aiKey: 'khoa-bia-de-thu' })
    await askAi(id).done
    expect(ask).toHaveBeenCalledTimes(2)
  })
  it('đi xóa bớt rồi quay lại app: tự cất lại câu đó, không hỏi thêm', async () => {
    const off = watchLostOnes(),
      { id } = await newScene(),
      full = fill()
    askAi(id)
    await expect(finishAsking(id)).rejects.toThrow('Hết chỗ')
    hide()
    full.mockRestore()
    show()
    await askingNow().get(id)!.done
    expect((await read(id)).source).toBe('ai')
    expect(ask).toHaveBeenCalledTimes(1)
    off()
  })
  it('xóa cảnh thì bỏ câu đang giữ, xóa đúng lúc đang cất cũng vậy', async () => {
    const [a, b] = [await newScene(), await newScene()],
      full = fill()
    await askAi(a.id).done
    await deleteScene(a.id)
    stopAsking(a.id)
    full.mockRestore()
    const give = held(),
      job = askAi(b.id)
    await vi.waitFor(() => expect(ask).toHaveBeenCalledTimes(2))
    await deleteScene(b.id)
    give(answer())
    await job.done
    expect([isAnswered(a.id), isAnswered(b.id)]).toEqual([false, false])
  })
})

describe('tự hỏi lại đúng một lần', () => {
  const HOUR = 3_600_000
  const lose = async () => {
    ask.mockResolvedValueOnce(fail('network'))
    const { id } = await newScene()
    await askAi(id).done
    expect(await read(id)).toMatchObject({ source: 'quy_tac', reason: 'network' })
    return id
  }
  const settle = async () => {
    for (const job of askingNow().values()) await job.done
  }
  let off = () => {}
  beforeEach(() => (off = watchLostOnes()))
  afterEach(() => off())

  it('có mạng lại thì hỏi lại, kết quả nằm chờ người dùng chịu xem', async () => {
    const id = await lose()
    offline()
    ask.mockResolvedValue(answer())
    online()
    expect(askingNow().has(id)).toBe(true)
    await settle()
    expect(ask).toHaveBeenCalledTimes(2)
    expect((await read(id)).offer!.title).toBe('Phố tường vàng')
    online()
    show()
    expect(askingNow().size).toBe(0)
  })
  it('lần hỏi lại cũng mất mạng thì thôi, không hỏi lần thứ ba', async () => {
    await lose()
    ask.mockResolvedValue(fail('network'))
    for (let i = 0; i < 3; i++) {
      online()
      await settle()
    }
    expect(ask).toHaveBeenCalledTimes(2)
  })
  it('tự tay bấm hỏi lại thì được tính lại từ đầu', async () => {
    const id = await lose()
    ask.mockResolvedValue(fail('network'))
    online()
    await settle()
    await askAi(id).done
    online()
    await settle()
    expect(ask).toHaveBeenCalledTimes(4)
  })
  it('tắt mạng từ đầu rồi có mạng: hỏi lại', async () => {
    offline()
    const { id } = await newScene()
    await askAi(id).done
    expect(ask).not.toHaveBeenCalled()
    show()
    expect(askingNow().size).toBe(0)
    ask.mockResolvedValue(answer())
    online()
    await settle()
    expect((await read(id)).offer).toBeDefined()
  })
  it('mở lại app trong 2 giờ thì hỏi lại, quá 2 giờ thì thôi và quên luôn', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-24T08:00:00Z'))
    const [a, b] = [await lose(), await lose()]
    expect(a).not.toBe(b)
    ask.mockResolvedValue(fail('network'))
    vi.setSystemTime(Date.now() + 1.9 * HOUR)
    askLostOnes()
    await settle()
    expect(ask).toHaveBeenCalledTimes(4)
    const c = await lose()
    vi.setSystemTime(Date.now() + 2.1 * HOUR)
    askLostOnes()
    expect(askingNow().has(c)).toBe(false)
    vi.setSystemTime(Date.now() - 2 * HOUR)
    askLostOnes()
    expect(askingNow().has(c)).toBe(false)
  })
  it('app bị tắt lúc đang hỏi: mở lại thì hỏi lại', async () => {
    const { id } = await newScene()
    // Như lần mở app trước đã ghi tên cảnh rồi bị tắt ngang
    kept.set('so-dang.hoi-ai', JSON.stringify({ [id]: Date.now() - 60_000 }))
    ask.mockResolvedValue(answer())
    await finishAsking(id)
    expect(ask).toHaveBeenCalledTimes(1)
    expect((await read(id)).source).toBe('ai')
  })
  it('app bị tắt lúc đang hỏi, mở lại vẫn chưa có mạng: dùng thư viện trước, có mạng thì mới hỏi', async () => {
    const { id } = await newScene()
    kept.set('so-dang.hoi-ai', JSON.stringify({ [id]: Date.now() - 60_000 }))
    offline()
    await finishAsking(id)
    expect(await read(id)).toMatchObject({ source: 'quy_tac', reason: 'network' })
    ask.mockResolvedValue(answer())
    online()
    await settle()
    expect((await read(id)).offer).toBeDefined()
  })
  it.each(['quota', 'bad_key', 'timeout', 'bad_result', 'cancelled'] as const)('hỏng vì %s thì không tự hỏi lại', async (reason) => {
    ask.mockResolvedValue(fail(reason))
    await askAi((await newScene()).id).done
    online()
    show()
    expect(ask).toHaveBeenCalledTimes(1)
  })
  it.each(['network', 'timeout'] as const)('đang hỏi mà app bị che, iPhone cắt mạng (%s): quay lại thì hỏi tiếp ngay, không hiện gợi ý thư viện giữa chừng', async (reason) => {
    const give = held(),
      { id } = await newScene(),
      job = askAi(id)
    await vi.waitFor(() => expect(ask).toHaveBeenCalled())
    hide()
    show()
    ask.mockResolvedValue(answer())
    give(fail(reason))
    await job.done
    expect(ask).toHaveBeenCalledTimes(2)
    expect(await read(id)).toMatchObject({ source: 'ai' })
    expect((await read(id)).offer).toBeUndefined()
  })
  it.each(['quota', 'bad_key', 'bad_result', 'cancelled'] as const)('đang hỏi mà app bị che rồi mở lại, có mạng lại, nhưng AI đã trả lời là %s: không hỏi thêm vòng nào', async (reason) => {
    const give = held(),
      { id } = await newScene(),
      job = askAi(id)
    await vi.waitFor(() => expect(ask).toHaveBeenCalled())
    hide()
    show()
    online()
    give(fail(reason))
    await job.done
    online()
    show()
    await settle()
    expect(ask).toHaveBeenCalledTimes(1)
    expect(await read(id)).toMatchObject({ source: 'quy_tac', reason })
  })
  it('lượt hỏi hỏng trong lúc app còn bị che: đợi app hiện lại mới hỏi', async () => {
    const give = held(),
      { id } = await newScene(),
      job = askAi(id)
    await vi.waitFor(() => expect(ask).toHaveBeenCalled())
    hide()
    give(fail('timeout'))
    await job.done
    expect(ask).toHaveBeenCalledTimes(1)
    ask.mockResolvedValue(answer())
    show()
    await settle()
    expect(ask).toHaveBeenCalledTimes(2)
    expect((await read(id)).offer).toBeDefined()
  })
  it('xóa khóa lúc AI đang xem: dừng mọi lượt, có mạng lại hay dán khóa mới cũng không tự hỏi cảnh nào', async () => {
    const missed = await lose(),
      [a, b] = [await newScene(), await newScene()]
    ask.mockImplementation((_, o) => new Promise((r) => o!.signal!.addEventListener('abort', () => r(fail('cancelled')))))
    askAi(a.id)
    askAi(b.id)
    await vi.waitFor(() => expect(ask).toHaveBeenCalledTimes(3))
    saveSettings({ aiKey: '' })
    stopAll()
    await settle()
    for (const { id } of [a, b]) expect(await read(id)).toMatchObject({ source: 'quy_tac', reason: 'cancelled' })
    saveSettings({ aiKey: 'khoa-moi-cung-bia' })
    online()
    show()
    expect(askingNow().size).toBe(0)
    expect(ask).toHaveBeenCalledTimes(3)
    expect(await read(missed)).toMatchObject({ reason: 'network' })
  })
  it('đổi khóa trong lúc mất mạng: hỏi tiếp bằng khóa đang có, không dùng khóa cũ', async () => {
    const give = held(),
      { id } = await newScene(),
      job = askAi(id)
    await vi.waitFor(() => expect(ask).toHaveBeenCalled())
    saveSettings({ aiKey: 'khoa-moi-cung-bia' })
    online()
    ask.mockResolvedValue(answer())
    give(fail('network'))
    await job.done
    expect(ask.mock.calls.map(([q]) => q.apiKey)).toEqual(['khoa-bia-de-thu', 'khoa-moi-cung-bia'])
  })
  it('xóa cảnh rồi thì không hỏi lại nữa', async () => {
    const id = await lose()
    await deleteScene(id)
    stopAsking(id)
    online()
    expect(askingNow().size).toBe(0)
  })
  it('chỗ cất bị hỏng hoặc bị chặn thì coi như không có gì để hỏi lại', () => {
    kept.set('so-dang.hoi-ai', '{hỏng')
    expect(askLostOnes).not.toThrow()
    kept.set('so-dang.hoi-ai', '[1]')
    expect(askLostOnes).not.toThrow()
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('chặn') }, setItem: () => { throw new Error('chặn') } })
    expect(askLostOnes).not.toThrow()
    expect(askingNow().size).toBe(0)
  })
})
