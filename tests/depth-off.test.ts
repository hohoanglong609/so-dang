// Tắt chiều sâu ở một chỗ: chỉ là một dấu. Tắt rồi bật lại phải ra đúng bài cũ, kể cả khi chỗ đó đã chỉnh.
import { describe, expect, it } from 'vitest'
import { spotInUse } from '../src/core/depth-off'
import { isKept } from '../src/core/kept'
import { shootFacts } from '../src/core/scene-text'
import { depthScene } from '../src/data/sample-scene'
import type { SceneShot } from '../src/data/types'
import { applyPoseEdit, applyShotEdit, editPose, editShot, mirrorSpot, setSide, shootLesson, type OverviewPhoto, type ShotEditor, type Spot } from '../src/ve'

const photo: OverviewPhoto = { id: 'den', image: null as never, width: 1200, height: 1600, focal35: 24, horizon: 0.5, number: 1 },
  asShot = (spot: Spot, more: Partial<SceneShot> = {}): SceneShot => ({ ...spot, id: 'x', photo: 0, doubtful: false, ...more }),
  lesson = (s: SceneShot) => {
    const { title, steps, facts } = shootLesson(photo, spotInUse(s))
    return { title, steps, facts }
  },
  framed = (spot: Spot, act: (e: ShotEditor) => void): Spot => {
    const e = editShot(photo, spot)
    act(e)
    return applyShotEdit(spot, e)
  },
  posed = (spot: Spot): Spot => {
    const e = editPose(photo, spot)
    e.resize(390, 520)
    e.pick('tay')
    e.applyPreset(e.presets.find((p) => !p.active)!.id)
    return applyPoseEdit(spot, e)
  },
  deep = depthScene.shots.flatMap(({ spot }) => (spot.depth ? [spot] : []))

// Mỗi cách một chỗ, mỗi chỗ thử lúc còn nguyên và lúc người dùng đã đụng vào
const CHANGES: [string, (s: Spot) => Spot][] = [
  ['còn nguyên', (s) => s],
  ['đã chỉnh dáng', posed],
  ['đã đổi zoom', (s) => framed(s, (e) => e.setZoom('2x'))],
  ['đã đổi cỡ khung', (s) => framed(s, (e) => e.setFraming('nua_nguoi'))],
  ['đã đổi độ cao máy', (s) => framed(s, (e) => e.setCameraHeight('ngang_nguc'))],
  ['đã kéo khung', (s) => ({ ...s, shot: { frame: { height: 2.4, faceX: 0.4, faceY: 0.3 } } })],
  ['đã đặt sang trái', (s) => setSide(s, 'trai')],
  ['đã đặt vào giữa', (s) => setSide(s, 'giua')],
  ['đã đặt sang phải', (s) => setSide(s, 'phai')],
  ['đã lật người', mirrorSpot],
]
describe.each(deep.map((s) => [s.depth!.kind, s] as const))('%s', (kind, spot) => {
  it.each(CHANGES)('%s: tắt là bài thường, bật lại là đúng bài cũ', (_, change) => {
    const on = asShot(change(spot)),
      off = { ...on, depthOff: true },
      before = lesson(on)
    expect(lesson(off)).toEqual(lesson({ ...on, depth: null }))
    expect(lesson(off).facts.depth).toBeNull()
    expect(lesson(off).steps.map((s) => s.kind)).not.toContain('sau')
    // Dấu tắt không đụng tới thứ gì khác của chỗ này
    expect(off.depth).toEqual(spot.depth)
    expect(lesson({ ...off, depthOff: undefined })).toEqual(before)
    expect(lesson({ ...off, depthOff: false })).toEqual(before)
  })
  it('cách đang dạy là cách của chính chỗ này', () => {
    expect(lesson(asShot(spot)).facts.depth).toBe(kind)
  })
  it('tắt thì không nhắc chỗ đứng AI viết cho cách có chiều sâu, nắng và dọn vẫn còn', () => {
    const on = asShot(spot),
      rows = (s: SceneShot) => shootFacts(s, lesson(s).steps).map(([name]) => name)
    expect(rows(on)).toEqual(['Đứng', 'Sáng', 'Dọn'])
    expect(rows({ ...on, depthOff: true })).toEqual(['Sáng', 'Dọn'])
  })
})

it('kéo nền lại gần mà tự chọn 1x thì ra bài thường, chọn lại 2x, 3x thì bài cũ trở lại', () => {
  const s = deep.find((d) => d.depth!.kind === 'nen_xa')!,
    zoomed = (z: '1x' | '2x' | '3x') => asShot(framed(s, (e) => e.setZoom(z))),
    near = zoomed('1x')
  // Bài kéo nền dặn "Đừng đứng gần rồi để 1x" mà bước sau lại là "Để 1x"
  expect(lesson(near)).toEqual(lesson({ ...near, depth: null }))
  expect(JSON.stringify(lesson(near).steps)).not.toContain('rồi để 1x')
  expect(shootFacts(near, lesson(near).steps).map(([name]) => name)).toEqual(['Sáng', 'Dọn'])
  // Hình trong màn chỉnh, lúc cách kéo nền vẫn còn, là đúng khung của bài
  expect(lesson(near).facts.frame).toEqual(shootLesson(photo, near).facts.frame)
  expect(near.depth).toEqual(s.depth)
  for (const z of ['2x', '3x'] as const) expect(lesson(zoomed(z)).facts.depth).toBe('nen_xa')
  // Các cách khác để 1x là đúng bài
  for (const d of deep) if (d !== s) expect(lesson(asShot(framed(d, (e) => e.setZoom('1x')))).facts.depth).toBe(d.depth!.kind)
})
it('không tắt thì trả đúng đối tượng cũ, để hình đã vẽ không phải vẽ lại', () => {
  const s = asShot(deep[0]!)
  expect(spotInUse(s)).toBe(s)
})
it('cảnh từ bản cũ, chỗ không có chiều sâu, vẫn như trước', () => {
  const { depth: _, ...old } = deep[0]!
  expect(lesson(asShot(old)).facts.depth).toBeNull()
  expect(spotInUse(asShot(old, { depthOff: true })).depth).toBeNull()
})
it('đang tắt chiều sâu là chỗ của người dùng, bật lại thì trả về cho app', () => {
  const s = asShot(deep[0]!)
  expect([s, { ...s, depthOff: true }, { ...s, depthOff: undefined }, { ...s, depthOff: false }].map(isKept)).toEqual([false, true, false, false])
})
it('hình so hai cách ghi số bước, số zoom khớp với câu trong bài', () => {
  for (const s of deep)
    for (const spot of [s, { ...s, depth: null }, framed(s, (e) => e.setZoom('2x')), posed(s)]) {
      // number là 0 thì bài nói thẳng "Đứng cách 3 bước"
      const { steps, facts } = shootLesson({ ...photo, number: 0 }, spot),
        now = editShot(photo, spot).summary
      expect(steps[1]!.lines[0]).toContain(`Đứng cách ${now.steps} bước,`)
      expect(now.zoom).toBe(facts.zoom)
    }
})
