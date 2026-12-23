// Cảnh mẫu đi kèm app: xem thử được trọn luồng khi chưa có khóa AI, và là số liệu của các màn mẫu trong mau/man-hinh.
// Ba tấm ảnh dựng bằng Blender, ống kính 26 mm, máy cao 1,5 m.
import type { Spot } from '../ve'

export interface SampleShot {
  photo: number
  spot: Spot
}
const shot = (photo: number, poseId: string, x: number, y: number, o: Partial<Spot>): SampleShot => ({
  photo,
  spot: { poseId, x, y, scale: (y - 0.5) / 1.5, mirrored: false, side: null, light: 'trai', stand: null, camera: null, why: null, clean: [], ...o },
})
export const sampleScene = {
  title: 'Phố tường vàng',
  people: 1 as const,
  place: 'duong_pho' as const,
  photos: ['canh-mau/pho-1.jpg', 'canh-mau/pho-2.jpg', 'canh-mau/pho-3.jpg'],
  focal35: 26,
  horizon: 0.5,
  shots: [
    shot(0, 'dung-tay-dut-tui', 0.357, 0.882, {
      stand: 'Đứng trước tường vàng, cách tường hai bước',
      camera: 'Đứng giữa sân lát đá, quay về tường',
      why: 'Tường vàng trống làm nền, nắng xiên một bên.',
    }),
    shot(0, 'nhin-qua-vai', 0.158, 0.803, {
      stand: 'Đứng trước cửa sổ xanh, cách tường nửa bước',
      camera: 'Đứng đối diện cửa sổ xanh',
      why: 'Cửa xanh trên tường vàng, nền chỉ có hai màu.',
    }),
    shot(1, 'dung-xoay-tay-dua-len', 0.272, 0.796, {
      stand: 'Đứng dưới giàn hoa, trước cửa sổ xanh',
      camera: 'Đứng chếch phía bậc thềm, quay về giàn hoa',
      why: 'Giàn hoa giấy phủ trên đầu, cửa sổ xanh ở ngay phía sau.',
    }),
    shot(1, 'ngoi-bac-thang-chong-cam', 0.8, 0.817, {
      mirrored: true,
      stand: 'Ngồi bậc trên cùng, trước cửa gỗ',
      camera: 'Đứng trước bậc thềm, chếch về phía cửa',
      why: 'Cửa gỗ tạo khung viền quanh người.',
    }),
    shot(2, 'dung-ngua-mat-don-nang', 0.379, 0.82, {
      stand: 'Đứng giữa sân lát đá, cách tường ba bước',
      camera: 'Lùi ra hết sân, quay thẳng vào nhà',
      why: 'Thấy trọn giàn hoa, đèn lồng và cửa gỗ trong một tấm.',
    }),
  ],
}
