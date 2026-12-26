// Chữ và quy tắc nhỏ của màn cảnh, tách khỏi phần vẽ để test được. Câu chữ lấy nguyên văn SPEC mục 5.
import { isPlain } from './depth-off'
import { poseById, type Framing, type LessonStep, type Light, type Pose, type Prop, type Spot } from '../ve'

export const FRAMING_TEXT: Record<Framing, string> = { canh_rong: 'Cảnh rộng', toan_than: 'Toàn thân', nua_nguoi: 'Nửa người', can_mat: 'Cận mặt' }
export const LIGHT_TEXT: Record<Light, string> = {
  trai: 'Nguồn sáng bên trái màn hình',
  phai: 'Nguồn sáng bên phải màn hình',
  truoc: 'Nguồn sáng sau lưng người chụp',
  sau: 'Nguồn sáng sau lưng người mẫu, chạm vào mặt trên màn hình để lấy sáng',
  deu: 'Sáng đều, đứng hướng nào cũng được',
}
const FROM: Record<Light, string> = { trai: 'bên trái màn hình', phai: 'bên phải màn hình', truoc: 'sau lưng người chụp', sau: 'sau lưng người mẫu', deu: 'mọi phía' }
/** Nguồn sáng ở đâu, và nắng gắt hay mềm khi AI đã nói */
export function lightText({ light, sun }: Pick<Spot, 'light' | 'sun'>): string {
  if (sun === 'dinh') return 'Nắng trên đỉnh đầu, hốc mắt dễ tối. Đứng vào chỗ râm là đẹp nhất'
  if (sun === 'toi') return 'Chỗ này thiếu sáng. Đứng gần đèn, quay mặt về phía đèn'
  if (sun === 'gat' && light === 'truoc') return 'Nắng gắt sau lưng người chụp, người mẫu dễ nheo mắt'
  if (sun === 'gat' && light === 'sau') return 'Nắng gắt sau lưng người mẫu, chạm vào mặt trên màn hình để lấy sáng'
  if (sun === 'gat' || (sun === 'mem' && (light === 'trai' || light === 'phai' || light === 'truoc'))) return `${sun === 'gat' ? 'Nắng gắt' : 'Sáng mềm'} từ ${FROM[light]}`
  return LIGHT_TEXT[light]
}
/** Không có AI thì app không biết nắng ở đâu. Cách thử này ai cũng làm được ngay tại chỗ */
export const LIGHT_UNKNOWN = 'Giơ bàn tay ra rồi xoay người một vòng. Phía nào lòng bàn tay sáng đều thì quay mặt về phía đó'
const PROP_TEXT: Partial<Record<Prop, string>> = { ghe: 'ghế', tuong: 'bức tường', cau_thang: 'bậc thềm', cua_so: 'cửa sổ', lan_can: 'lan can' }

/** Dáng ghi "khong" hoặc "loi_di" thì đứng tự do được, đồ còn lại chỉ là gợi ý thêm (SPEC mục 7) */
export const standsFree = (pose: Pose): boolean => pose.props.includes('khong') || pose.props.includes('loi_di')
/** Món đồ dáng này phải có. Dáng dùng được nhiều món thì lấy món người dùng đã chọn để dựa, chưa ai chọn thì lấy món đầu */
export const mustHave = (pose: Pose, chosen?: Prop): Prop | undefined =>
  standsFree(pose) ? undefined : chosen && pose.props.includes(chosen) ? chosen : pose.props[0]

/** Tên món đồ dáng này phải có. null: đứng đâu cũng được */
export function propOf(pose: Pose, chosen?: Prop): string | null {
  const prop = mustHave(pose, chosen)
  return (prop && PROP_TEXT[prop]) ?? null
}

/** Tên món đồ phải kéo người tới, khi dáng cần đồ mà chỗ này do người dùng tự đặt */
export function neededProp(spot: Spot, chosen?: Prop): string | null {
  const pose = poseById(spot.poseId)
  return spot.stand === null && pose ? propOf(pose, chosen) : null
}
export const leansOnRailing = (pose: Pose, chosen?: Prop): boolean => mustHave(pose, chosen) === 'lan_can'

export const isLandscape = (spot: Spot): boolean => (spot.shot?.orientation ?? poseById(spot.poseId)?.photo.orientation) === 'ngang'

const upper = (t: string) => t.replace(/^./u, (c) => c.toUpperCase())
/** Bảng dưới bài Cách chụp: [tên dòng, câu]. lightKnown: có AI xem ảnh nên biết nguồn sáng */
export function shootFacts(spot: Spot & { depthOff?: boolean }, steps: readonly LessonStep[], lightKnown = true): [string, string][] {
  const clean = poseById(spot.poseId)?.photo.clean,
    rows: [string, string | false | null | undefined][] = [
      // Đang chụp thường thì câu này sai: AI viết nó cho cách có chiều sâu, ví dụ "Đứng ngay sau khóm lá"
      ['Đứng', !isPlain(spot) && spot.camera && upper(spot.camera.replace(/^Đứng /, ''))],
      ['Sáng', lightKnown ? lightText(spot) : LIGHT_UNKNOWN],
      // Bài đã có bước dọn đồ của chính cảnh này thì không nhắc câu chung
      ['Dọn', steps.some((s) => s.kind === 'don') ? null : clean && upper(clean.replace(/^Dọn /, ''))],
    ]
  return rows.filter((r): r is [string, string] => !!r[1])
}
