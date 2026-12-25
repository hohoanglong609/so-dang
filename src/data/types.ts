// Khuôn dữ liệu lưu trong máy. Thời gian là chuỗi ISO 8601. id là UUID tạo ở máy.
// 32 dáng gốc nằm sẵn trong bộ máy vẽ (src/ve), không chép vào cơ sở dữ liệu.
import type { FailReason } from '../ai/analyze'
import type { Figure, People, Place, Pose, Prop, Spot } from '../ve'

export interface ScenePhoto {
  id: string
  /** JPEG đứng đúng chiều, cạnh dài tối đa 2048 px, đã bỏ EXIF */
  blob: Blob
  width: number
  height: number
  focal35: number
  horizon: number
  /** Đường chân trời tính từ độ nghiêng iPhone ghi trong ảnh. Không có dấu này thì nó là số đoán, AI trả lời thì được thay */
  level?: true
}
/** edit và shot của Spot là phần người dùng đã chỉnh trên hình, lưu nguyên theo chỗ này */
export interface SceneShot extends Spot {
  id: string
  /** Chỉ số tấm ảnh, bắt đầu từ 0 */
  photo: number
  /** Cỡ người AI đặt lệch nhiều so với mặt sàn, nhắc người dùng xem lại */
  doubtful: boolean
  /** Người dùng đã dời, đổi hoặc chỉnh chỗ này: gợi ý mới không được thay */
  mine?: boolean
  /** Người dùng chọn chụp thường. Bỏ trống là đang dùng cách tạo chiều sâu ở depth, nếu chỗ này có */
  depthOff?: boolean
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
  /** Vì sao cảnh này chưa có gợi ý của AI */
  reason?: FailReason
  /** Cảnh không có AI: món đồ để dựa người dùng đã chọn */
  prop?: Prop
  /** Gợi ý của AI về lúc người dùng đã vào cảnh: nằm chờ, họ chịu xem mới thay các chỗ đang có */
  offer?: AiOffer
  /** Đã nói không với gợi ý đang chờ: thôi mời, lúc nào muốn thì vẫn xem được */
  offerHidden?: boolean
  photos: ScenePhoto[]
  shots: SceneShot[]
  createdAt: string
  updatedAt: string
  deletedAt?: string
}
export interface AiOffer extends Pick<Scene, 'title' | 'summary' | 'warning' | 'place'> {
  horizons: number[]
  shots: SceneShot[]
}
/** Một dòng trong "Cảnh gần đây": đủ để vẽ danh sách mà không phải đọc ảnh gốc của cảnh */
export interface SceneCard {
  id: string
  title: string
  /** Mấy tấm ảnh, mấy chỗ đứng, chụp xong mấy chỗ */
  photos: number
  total: number
  done: number
  /** null: không thu nhỏ được */
  thumb: Blob | null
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
