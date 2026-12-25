// Bài Cách chụp khi không có ảnh chỗ thật (thư viện, chín bố cục, chọn nhanh) chạy trên ảnh minh họa, SPEC mục 7.
import { autoSide, compositionFor, compositions, registerPose, type Composition, type Pose, type Spot } from '../ve'
import { depthScene } from '../data/sample-scene'
import { shootFacts, standsFree } from './scene-text'

export interface Illustration {
  /** Đứng trên ảnh minh họa nào: hai ảnh của chín bố cục, bốn ảnh của cảnh Phố đèn lồng */
  scene: Composition['sample']['scene'] | `den-${1 | 2 | 3 | 4}`
  spot: Spot
}

// stand là chữ rỗng chứ không phải null: null nghĩa là người dùng tự đặt, khi đó bộ máy vẽ mờ thêm ghế, tường đè lên ảnh
const placed = (poseId: string, { sample: { scene, x, y, scale } }: Composition): Illustration => ({
  scene,
  spot: { poseId, x, y, scale, mirrored: false, side: null, light: 'trai', stand: '', camera: null, why: null, clean: [] },
})
/** Ví dụ đi kèm một bố cục */
export const compositionExample = (c: Composition): Illustration => placed(c.sample.poseId, c)

/** Bài mẫu của một thẻ chiều sâu, góc máy: đúng chỗ đó trong cảnh Phố đèn lồng */
export function depthExample(shot: number): Illustration {
  const { photo, spot } = depthScene.shots[shot]!
  return { scene: `den-${photo + 1}` as Illustration['scene'], spot }
}

/** Dáng đó một mình, để xem hình và chạy bài Tạo dáng: câu nào cũng là câu của dáng, không của chỗ nào */
export const alone = (pose: Pose): Spot => placed(pose.id, compositions[0]!).spot

const BORROWED = 'minh-hoa:'
/** Người trong hình là của dáng khác, không phải dáng đang xem */
export const borrowed = ({ spot }: Illustration): boolean => spot.poseId.startsWith(BORROWED)

/** Câu dưới tên bài khi người trong hình là của dáng khác: nói rõ thứ gì trong bài vẫn là của dáng đang xem */
export function borrowedNote(pose: Pose, at: Illustration): string | null {
  if (!borrowed(at)) return null
  // Bộ máy lấy độ cao máy theo người trong hình. Hai người ngồi thì mượn hai người đứng, bài thành ra nói "ngang mắt"
  if (pose.people === 2 && pose.posture === 'ngoi' && pose.photo.framing !== 'can_mat')
    return 'Người trong hình đang đứng. Dáng này ngồi thì giơ máy ngang mắt mình, chúc xuống một chút.'
  return 'Người trong hình làm dáng khác. Chỗ đứng, zoom, cách canh là của dáng này.'
}

/** Dáng đứng tự do thì tự nó đứng ở chỗ của bố cục toàn thân. Dáng cần đồ để dựa thì mượn người và chỗ của bố cục nó thuộc về */
export function illustrate(pose: Pose): Illustration {
  const itself = placed(pose.id, compositions.find((c) => c.id === 'toan_than')!)
  if (standsFree(pose)) return itself
  const c = compositionFor(itself.spot)
  if (c.sample.poseId === pose.id) return compositionExample(c)
  // Chỉ mượn hình: cỡ khung, zoom, câu nói lúc bấm vẫn là của dáng đang xem. Lấy cả dáng mẫu thì bài bảo người đang tựa tường "Đi chậm thôi"
  // Mã có tên bố cục: bộ máy nhớ hình theo mã, đổi bố cục mà giữ mã thì vẫn vẽ người cũ
  const id = `${BORROWED}${c.id}:${pose.id}`
  registerPose({ ...pose, id }, c.sample.poseId)
  const there = placed(id, c),
    [looks, shows] = [autoSide(itself.spot), autoSide(there.spot)]
  // Dáng nhìn sang bên kia so với người mẫu mượn: lật lại, để câu "chừa trống phía mặt đang nhìn" chỉ đúng bên
  if (looks !== shows && looks !== 'giua' && shows !== 'giua') there.spot.mirrored = true
  // Người mẫu mượn nhìn thẳng mà dáng này nhìn sang bên: đặt sẵn cột của dáng này, đừng để bài đưa vào giữa
  else if (looks !== shows) there.spot.side = looks
  return there
}

/** Bảng dưới bài. Không biết nắng ở chỗ người dùng ra sao, nên nói điều dáng này cần */
export const illustratedFacts = (pose: Pose): [string, string][] =>
  shootFacts(alone(pose), [], false).map(([name, line]) => [name, name === 'Sáng' ? pose.photo.light : line])
