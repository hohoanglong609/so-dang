// Lúc nào một chỗ có chiều sâu lại được chụp như thường. Cách và vật AI tìm ra vẫn nằm nguyên trong kho, đổi lại là đúng bài cũ.
import type { SceneShot } from '../data/types'
import type { Spot } from '../ve'

type Shot = Spot & Pick<SceneShot, 'depthOff'>
/**
 * Người dùng chọn chụp thường, hoặc tự chọn 1x ở chỗ kéo nền lại gần. Kéo nền là lùi xa rồi bấm 2x, 3x:
 * giữ cách đó mà để 1x thì bài vừa dặn "Đừng đứng gần rồi để 1x" vừa bảo "Để 1x"
 */
export const isPlain = ({ depth, depthOff, shot }: Shot): boolean => !!depthOff || (depth?.kind === 'nen_xa' && (shot?.zoom === '1x' || shot?.zoom === '0.5x'))
/** Chỗ đứng đúng như đang chụp. Mọi nơi vẽ hình hoặc soạn bài của một chỗ đều lấy qua đây, để hình và lời không nói hai chuyện */
export const spotInUse = (shot: SceneShot): Spot => (isPlain(shot) ? { ...shot, depth: null } : shot)
