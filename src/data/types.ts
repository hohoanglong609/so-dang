// Khuôn dữ liệu lưu trong máy. Thời gian là chuỗi ISO 8601. id là UUID tạo ở máy.
// 32 dáng gốc nằm sẵn trong bộ máy vẽ (src/ve), không chép vào cơ sở dữ liệu.
import type { Figure, People, Place, Pose, Spot } from '../ve'

export interface ScenePhoto {
  id: string
  /** JPEG đứng đúng chiều, cạnh dài tối đa 2048 px, đã bỏ EXIF */
  blob: Blob
  width: number
  height: number
  focal35: number
  horizon: number
}
/** edit và shot của Spot là phần người dùng đã chỉnh trên hình, lưu nguyên theo chỗ này */
export interface SceneShot extends Spot {
  id: string
  /** Chỉ số tấm ảnh, bắt đầu từ 0 */
  photo: number
  /** Cỡ người AI đặt lệch nhiều so với mặt sàn, nhắc người dùng xem lại */
  doubtful: boolean
  /** Chụp xong lúc nào */
  doneAt?: string
  resultImageId?: string
}
export interface Scene {
  id: string
  title: string
  people: People
  note?: string
  place?: Place
  summary?: string
  warning?: string
  source: 'ai' | 'quy_tac' | 'mau'
  photos: ScenePhoto[]
  shots: SceneShot[]
  createdAt: string
  updatedAt: string
  deletedAt?: string
}
/** Dáng người dùng tự thêm: chữ và ảnh của họ, hình 3D mượn của một dáng gốc hoặc do họ tự chỉnh */
export interface CustomPose extends Pose {
  basePoseId: string
  /** Khung xương đã chỉnh trên dáng gốc. Không có thì dùng nguyên hình của dáng gốc */
  figure?: Figure
  tags: string[]
  coverImageId?: string
  createdAt: string
  updatedAt: string
  deletedAt?: string
}
export interface PoseState {
  poseId: string
  favorite: boolean
  shotAt?: string
  updatedAt: string
}
export interface StoredImage {
  id: string
  kind: 'dang_mau' | 'da_chup'
  blob: Blob
  thumb: Blob
  width: number
  height: number
  createdAt: string
  updatedAt: string
  deletedAt?: string
}
