// Chỗ nào là của người dùng: gợi ý mới không được thay.
import type { SceneShot } from '../data/types'
import type { Spot } from '../ve'

/** Đã dời, đã đổi, đã chỉnh, đã chụp, hoặc đang tắt chiều sâu. Bật lại thì không còn gì của người dùng, nên không ghi vào mine */
export const isKept = (q: SceneShot): boolean => q.mine === true || q.depthOff === true || q.doneAt !== undefined

/** Để ghi cả bộ chỗ: dấu đã chụp và mã ảnh lấy của kho. Hai thứ đó chỉ do lượt đánh dấu, lượt cất ảnh ghi, màn hình có khi chưa biết ảnh vừa vào kho, có khi đã hiện dấu mà ảnh còn đang cất */
export const withMarks = (shots: SceneShot[], stored: SceneShot[]): SceneShot[] =>
  shots.map(({ doneAt, resultImageId, ...s }) => {
    const q = stored.find((v) => v.id === s.id)
    return { ...s, ...(q?.doneAt && { doneAt: q.doneAt }), ...(q?.resultImageId && { resultImageId: q.resultImageId }) }
  })

/** Chỗ này có khác đi thật không. Mở màn chỉnh rồi bấm Xong mà không động gì thì vẫn là chỗ của app */
export const isChanged = (before: Spot, after: Spot): boolean =>
  !!after.edit || !!after.shot || (['poseId', 'x', 'y', 'scale', 'mirrored', 'side'] as const).some((k) => after[k] !== before[k])
