// Người dùng chọn chụp thường ở một chỗ có chiều sâu. Đó chỉ là một dấu: cách và vật AI tìm ra vẫn nằm nguyên, bật lại là đúng bài cũ.
import type { SceneShot } from '../data/types'
import type { Spot } from '../ve'

/** Chỗ đứng đúng như đang chụp. Mọi nơi vẽ hình hoặc soạn bài của một chỗ đều lấy qua đây, để hình và lời không nói hai chuyện */
export const spotInUse = (shot: SceneShot): Spot => (shot.depthOff ? { ...shot, depth: null } : shot)
