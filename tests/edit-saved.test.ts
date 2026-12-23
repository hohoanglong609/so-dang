// Đã chỉnh là phải lưu được: nút "Về gốc" và nút "Xong" nhìn vào chính hình đã đổi, không nhìn vào việc câu chữ có đổi hay không.
import { describe, expect, it } from 'vitest'
import { applyPoseEdit, applyShotEdit, autoSide, editPose, editShot, setSide, type OverviewPhoto, type PoseEditor, type Spot } from '../src/ve'
import { sampleScene } from '../src/data/sample-scene'
import { moChinh } from '../src/ve/may/ve-chinh.js'

const photo: OverviewPhoto = { id: 'doc', image: null as never, width: 1650, height: 2200, focal35: 26, horizon: 0.5, number: 1 }
const spots = sampleScene.shots.map((s, i) => [i + 1, s.spot] as const)
const open = (s: Spot): PoseEditor => {
  const e = editPose(photo, s)
  e.resize(390, 590)
  return e
}
const turn = (e: PoseEditor, degrees: number) => {
  e.turnStart()
  e.turn(degrees)
  e.turnEnd()
}

describe('chỉnh dáng', () => {
  it.each(spots)('chỗ %i: xoay bàn tay rồi Xong thì hình đó được lưu', (_, s) => {
    const e = open(s)
    e.pick('tay')
    turn(e, 60)
    expect(e.changed).toBe(true)
    const saved = applyPoseEdit(s, e)
    expect(saved.edit?.figure).toEqual(e.result().figure)
    expect(open(JSON.parse(JSON.stringify(saved)) as Spot).changed).toBe(true)
  })
  it.each(spots)('chỗ %i: kéo một khuỷu tay rồi Xong thì hình đó được lưu', (_, s) => {
    // Sân thứ hai chỉ để biết khuỷu tay đang nằm đâu trên hình
    const E = moChinh({ anh: { id: 'a', hinh: null as never, w: 1650, h: 2200, focal35: 26 }, cho: { id: s.poseId, x: s.x, y: s.y, s: s.scale, lat: s.mirrored, ben: null } })
    E.doCo(390, 590)
    E.nhayToi()
    const e = open(s),
      [x, y] = E.cho().find((n: { phan: string }) => n.phan === 'khuyu')!.px as [number, number]
    for (let i = 0; i < 200 && e.tick(16); i++);
    e.grab(x, y)
    expect(e.part).toBe('tay')
    for (let i = 1; i <= 10; i++) e.drag(x - 4 * i, y)
    expect(e.release()).toBe('drag')
    expect(e.changed).toBe(true)
    expect(applyPoseEdit(s, e).edit?.figure).toEqual(e.result().figure)
  })
  it('xoay đầu một chút, chưa tới mức đổi câu, vẫn được lưu và câu giữ nguyên', () => {
    const s = spots[0]![1],
      e = open(s),
      was = e.result().model
    e.pick('dau')
    turn(e, 4)
    const saved = applyPoseEdit(s, e)
    expect(saved.edit).not.toBeNull()
    expect(saved.edit!.model).toEqual(was)
  })
  it('chạm mà không đổi gì, hoàn tác hết, hoặc Về gốc thì không coi là đã chỉnh', () => {
    const s = spots[3]![1],
      e = open(s)
    e.pick('dau')
    turn(e, 0)
    expect(e.changed).toBe(false)
    e.pick('tay')
    turn(e, 40)
    e.undo()
    expect(e.changed).toBe(false)
    e.redo()
    expect(e.changed).toBe(true)
    e.reset()
    expect(applyPoseEdit(s, e)).toEqual({ ...s, edit: null })
  })
  it('lật qua rồi lật lại thì như chưa chỉnh', () => {
    const e = open(spots[1]![1])
    e.mirror()
    expect(e.changed).toBe(true)
    e.mirror()
    expect(e.changed).toBe(false)
  })
})

describe('chỉnh cách chụp', () => {
  const other = (s: Spot) => (autoSide(s) === 'trai' ? 'phai' : 'trai')
  it.each(spots)('chỗ %i: đã đổi cột từ trước thì mở lại vẫn có Về gốc, bấm xong thì hết', (_, s) => {
    const e = editShot(photo, setSide(s, other(s)))
    e.resize(390, 580)
    expect(e.changed).toBe(true)
    e.reset()
    expect(e.changed).toBe(false)
    expect(applyShotEdit(s, e)).toEqual({ ...s, shot: null, side: null })
  })
  it('bấm qua cột khác rồi bấm về đúng cột app gợi ý thì không còn gì để Về gốc', () => {
    const s = spots[0]![1],
      e = editShot(photo, s)
    e.resize(390, 580)
    e.setSide(other(s))
    expect(e.changed).toBe(true)
    e.setSide(autoSide(s))
    expect(e.changed).toBe(false)
  })
})
