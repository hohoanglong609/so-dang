// Lúc nào một chỗ có chiều sâu lại được chụp như thường. Cách và vật AI tìm ra vẫn nằm nguyên trong kho, đổi lại là đúng bài cũ.
import type { SceneShot } from '../data/types'
import { zoomOf, type OverviewPhoto, type Spot } from '../ve'

type Shot = Spot & Pick<SceneShot, 'depthOff'>
/**
 * Chỗ đứng đúng như đang chụp. Mọi nơi vẽ hình hoặc soạn bài của một chỗ đều lấy qua đây, để hình và lời không nói hai chuyện.
 * photo chỉ cần cỡ ảnh. Bỏ chiều sâu khi người dùng chọn chụp thường, hoặc tự để 1x ở chỗ kéo nền lại gần. Kéo nền là lùi xa rồi bấm 2x, 3x:
 * giữ cách đó mà để 1x thì bài vừa dặn "Đừng đứng gần rồi để 1x" vừa bảo "Để 1x"
 */
export function spotInUse<S extends Shot>(photo: OverviewPhoto, shot: S): S {
  if (shot.depthOff) return { ...shot, depth: null }
  const { zoom, ...rest } = shot.shot ?? {}
  if (shot.depth?.kind !== 'nen_xa' || !(zoom || rest.frame) || isFar(zoom ?? zoomOf(photo, shot))) return shot
  if (!rest.frame) {
    // Vật cao quá thì chính app để 1x cho thấy trọn nó: người dùng cũng chọn 1x là không đổi gì
    const free: S = { ...shot, shot: Object.keys(rest).length ? rest : null }
    if (!isFar(zoomOf(photo, free))) return free
  }
  return { ...shot, depth: null }
}
const isFar = (zoom: string) => zoom === '2x' || zoom === '3x'
/** Đang chụp như thường: lời AI viết cho cách có chiều sâu không còn đúng. used: chỗ đó sau khi qua spotInUse */
export const isPlain = (shot: Shot, used: Spot): boolean => !!shot.depthOff || (!!shot.depth && !used.depth)
