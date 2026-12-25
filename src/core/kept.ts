// Chỗ nào là của người dùng: gợi ý mới không được thay.
import type { SceneShot } from '../data/types'
import type { Spot } from '../ve'

/** Đã dời, đã đổi, đã chỉnh, đã chụp, hoặc đang tắt chiều sâu. Bật lại thì không còn gì của người dùng, nên không ghi vào mine */
export const isKept = (q: SceneShot): boolean => q.mine === true || q.depthOff === true || q.doneAt !== undefined

/** Chỗ này có khác đi thật không. Mở màn chỉnh rồi bấm Xong mà không động gì thì vẫn là chỗ của app */
export const isChanged = (before: Spot, after: Spot): boolean =>
  !!after.edit || !!after.shot || (['poseId', 'x', 'y', 'scale', 'mirrored', 'side'] as const).some((k) => after[k] !== before[k])
