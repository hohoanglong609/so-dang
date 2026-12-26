// Tắt chiều sâu ở một chỗ: chỉ là một dấu. Tắt rồi bật lại phải ra đúng bài cũ, kể cả khi chỗ đó đã chỉnh.
import { describe, expect, it } from 'vitest'
import { isPlain, spotInUse } from '../src/core/depth-off'
import { isChanged, isKept } from '../src/core/kept'
import { shootFacts } from '../src/core/scene-text'
import { depthScene } from '../src/data/sample-scene'
import type { SceneShot } from '../src/data/types'
import { applyPoseEdit, applyShotEdit, editPose, editShot, mirrorSpot, setSide, shootLesson, type OverviewPhoto, type ShotEditor, type Spot } from '../src/ve'

const photo: OverviewPhoto = { id: 'den', image: null as never, width: 1200, height: 1600, focal35: 24, horizon: 0.5, number: 1 },
  asShot = (spot: Spot, more: Partial<SceneShot> = {}): SceneShot => ({ ...spot, id: 'x', photo: 0, doubtful: false, ...more }),
  lesson = (s: SceneShot) => {
    const { title, steps, facts } = shootLesson(photo, spotInUse(photo, s))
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
      rows = (s: SceneShot) => shootFacts(s, lesson(s).steps, true, isPlain(s, spotInUse(photo, s))).map(([name]) => name)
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
  expect(shootFacts(near, lesson(near).steps, true, isPlain(near, spotInUse(photo, near))).map(([name]) => name)).toEqual(['Sáng', 'Dọn'])
  // Hình trong màn chỉnh, lúc cách kéo nền vẫn còn, là đúng khung của bài
  expect(lesson(near).facts.frame).toEqual(shootLesson(photo, near).facts.frame)
  // Nút nào đang sáng trong màn chỉnh cũng là số của bài đó
  expect(editShot(photo, near).now).toEqual(editShot(photo, spotInUse(photo, near)).now)
  expect(near.depth).toEqual(s.depth)
  for (const z of ['2x', '3x'] as const) expect(lesson(zoomed(z)).facts.depth).toBe('nen_xa')
  // Bản cũ có khi lưu 0,5x: còn rộng hơn 1x, càng không phải kéo nền
  const wide = asShot({ ...s, shot: { zoom: '0.5x' } })
  expect(isPlain(wide, spotInUse(photo, wide))).toBe(true)
  expect(lesson(wide).facts.depth).toBeNull()
  // Các cách khác để 1x là đúng bài
  for (const d of deep) if (d !== s) expect(lesson(asShot(framed(d, (e) => e.setZoom('1x')))).facts.depth).toBe(d.depth!.kind)
})
describe('chỗ có vật cao, app vốn đã để 1x để lấy trọn nó', () => {
  const near = deep.find((d) => d.depth!.kind === 'nen_xa')!,
    tall: Spot = { ...near, depth: { ...near.depth!, label: 'nhà thờ', box: [20, 300, 470, 700] } },
    first = lesson(asShot(tall)),
    whole = 'Lấy trọn phía sau'
  it('chọn 1x là không đổi gì: bài còn nguyên, chỗ này vẫn là của app', () => {
    expect(first.title).toBe(whole)
    expect(first.facts.zoom).toBe('1x')
    const e = editShot(photo, tall),
      before = [e.now, e.summary]
    e.setZoom('1x')
    expect([e.now, e.summary]).toEqual(before)
    expect(e.canUndo).toBe(false)
    expect(e.changed).toBe(false)
    expect(isChanged(tall, applyShotEdit(tall, e))).toBe(false)
  })
  it('2x rồi về 1x cũng vậy. Số đã chọn khác thì vẫn giữ', () => {
    const there = framed(tall, (e) => e.setZoom('2x'))
    expect(there.shot).toEqual({ zoom: '2x' })
    expect(lesson(asShot(there)).title).toBe('Kéo nền lại gần')
    for (const back of [framed(there, (e) => e.setZoom('1x')), framed(tall, (e) => (e.setZoom('2x'), e.setZoom('1x')))]) {
      expect(back.shot).toBeNull()
      expect(lesson(asShot(back))).toEqual(first)
    }
    const high = framed(tall, (e) => (e.setCameraHeight('ngang_hong'), e.setZoom('1x')))
    expect(high.shot).toEqual({ cameraHeight: 'ngang_hong' })
    expect(lesson(asShot(high)).title).toBe(whole)
  })
  it('1x đã lưu từ bản cũ: mở lên là bài cũ trở lại, không phải bấm gì', () => {
    const old = asShot({ ...tall, shot: { zoom: '1x' } })
    expect(isPlain(old, spotInUse(photo, old))).toBe(false)
    expect(lesson(old)).toEqual(first)
    expect(lesson({ ...old, depthOff: true })).toEqual(lesson({ ...old, depth: null }))
    // Đổi cỡ mà app cũng phải lùi về 1x thì 1x vẫn là của app
    expect(lesson(asShot({ ...near, shot: { framing: 'nua_nguoi', zoom: '1x' } })).title).toBe(whole)
  })
})
describe('kéo khung ở chỗ kéo nền lại gần', () => {
  const near = deep.find((d) => d.depth!.kind === 'nen_xa')!,
    shift = (spot: Spot, dx: number) => {
      const e = editShot(photo, spot)
      e.resize(390, 520)
      e.grab(195, 300)
      e.drag(195 + dx, 300)
      e.release()
      return e
    }
  it('dời khung không đổi zoom: vẫn lùi xa bấm 3x, vẫn là bài kéo nền', () => {
    const e = shift(near, 30)
    expect(e.now.zoom).toBe('3x')
    expect(lesson(asShot(applyShotEdit(near, e)))).toMatchObject({ title: 'Kéo nền lại gần', facts: { zoom: '3x', depth: 'nen_xa' } })
    e.undo()
    expect(applyShotEdit(near, e).shot).toBeNull()
  })
  it('khung đã kéo mà bấm 1x thì là bài thường, không có bài nào vừa cấm 1x vừa bảo để 1x', () => {
    // Bản cũ lưu khung mà không lưu zoom: bộ máy tự lấy 1x
    const { frame } = applyShotEdit(near, shift(near, 30)).shot!
    for (const shot of [{ frame }, { frame, zoom: '1x' as const }]) {
      const s = asShot({ ...near, shot })
      expect(lesson(s)).toEqual(lesson({ ...s, depth: null }))
      expect(JSON.stringify(lesson(s).steps)).not.toContain('rồi để 1x')
    }
  })
})
it('không tắt thì trả đúng đối tượng cũ, để hình đã vẽ không phải vẽ lại', () => {
  const s = asShot(deep[0]!)
  expect(spotInUse(photo, s)).toBe(s)
})
it('cảnh từ bản cũ, chỗ không có chiều sâu, vẫn như trước', () => {
  const { depth: _, ...old } = deep[0]!
  expect(lesson(asShot(old)).facts.depth).toBeNull()
  expect(spotInUse(photo, asShot(old, { depthOff: true })).depth).toBeNull()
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
