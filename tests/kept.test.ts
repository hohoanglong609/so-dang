// Chỗ nào là của người dùng: gợi ý mới không được thay.
import { describe, expect, it } from 'vitest'
import { isChanged, isKept } from '../src/core/kept'
import type { SceneShot } from '../src/data/types'
import { applyPoseEdit, applyShotEdit, changePose, defaultSpots, editPose, editShot, mirrorSpot, moveSpot, poses, scaleSpot, setSide, type OverviewPhoto } from '../src/ve'

const photo: OverviewPhoto = { id: 'a', image: null as never, width: 1536, height: 2048, focal35: 26, horizon: 0.5, number: 1 },
  [spot] = defaultSpots(1, photo) as [ReturnType<typeof defaultSpots>[number]],
  shot = (more: Partial<SceneShot> = {}): SceneShot => ({ ...spot, id: 'x', photo: 0, doubtful: false, ...more })

describe('chỗ của người dùng', () => {
  it('đã đụng vào hoặc đã chụp thì giữ, còn lại là gợi ý của app', () => {
    expect([shot(), shot({ mine: false }), shot({ mine: true }), shot({ doneAt: '2026-12-24T00:00:00.000Z' })].map(isKept)).toEqual([false, false, true, true])
  })
  it('mở màn chỉnh rồi bấm Xong mà không động gì thì chưa đổi, với dáng nào cũng vậy', () => {
    for (const p of poses) {
      const s = { ...spot, poseId: p.id }
      expect(isChanged(s, applyPoseEdit(s, editPose(photo, s))), p.id).toBe(false)
      expect(isChanged(s, applyShotEdit(s, editShot(photo, s))), p.id).toBe(false)
    }
  })
  it('dời, đổi cỡ, đổi dáng, lật, đổi cột, chỉnh cách chụp thì đã đổi', () => {
    const editor = editShot(photo, spot)
    editor.setZoom('3x')
    const after = [moveSpot(photo, spot, 0.1, 0), scaleSpot(spot, 1.2), changePose(spot, 'nhin-qua-vai'), mirrorSpot(spot), setSide(spot, 'trai'), applyShotEdit(spot, editor)]
    expect(after.map((s) => isChanged(spot, s))).toEqual(after.map(() => true))
  })
})
