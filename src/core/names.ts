// Tên nơi chốn và đồ dựa như ghi trên nút: thư viện dáng (mẫu 11) và Chọn nhanh (SPEC mục 7). Tên cảnh như hiện trên trang Cảnh.
import type { People, Place, Prop } from '../ve'

export const PLACE_NAME: Record<Place, string> = {
  cafe: 'Quán cà phê',
  duong_pho: 'Đường phố',
  thien_nhien: 'Thiên nhiên',
  bien: 'Biển',
  kien_truc: 'Công trình đẹp',
  trong_nha: 'Trong nhà',
}
export const PROP_NAME: Record<Prop, string> = {
  ghe: 'Ghế',
  tuong: 'Tường',
  cau_thang: 'Bậc thềm',
  cua_so: 'Cửa sổ',
  lan_can: 'Lan can',
  loi_di: 'Lối đi',
  khong: 'Không có gì',
}
export const PEOPLE_NAME: Record<People, string> = { 1: '1 người', 2: '2 người', 3: '3 người' }

const two = (n: number) => String(n).padStart(2, '0')
/** Kho ghi "Cảnh mới" cho cảnh AI chưa đặt tên. Trên màn gọi bằng ngày giờ tạo, theo giờ của máy, để ba cảnh liền nhau khỏi trùng tên */
export function sceneName(title: string, createdAt: string): string {
  if (title !== 'Cảnh mới') return title
  const at = new Date(createdAt)
  return `Cảnh ${at.getDate()}/${at.getMonth() + 1}, ${two(at.getHours())}:${two(at.getMinutes())}`
}
