// Cảnh mẫu đi kèm app: xem thử được trọn luồng khi chưa có khóa AI, và là số liệu của các màn mẫu trong mau/man-hinh.
// Ảnh dựng bằng Blender, máy cao 1,5 m. Phố tường vàng dùng ống kính 26 mm, phố đèn lồng 24 mm.
import type { Box, DepthKind, People, Place, Spot } from '../ve'

export interface SampleShot {
  photo: number
  spot: Spot
}
export interface SampleScene {
  title: string
  people: People
  place: Place
  /** Đường dẫn trong thư mục public */
  photos: string[]
  focal35: number
  horizon: number
  shots: SampleShot[]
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
      camera: 'Đứng ngoài sân, quay thẳng vào nhà',
      why: 'Thấy trọn giàn hoa, đèn lồng và cửa gỗ trong một tấm.',
    }),
  ],
}

const depth = (kind: DepthKind, label: string, box: Box) => ({ kind, label, box })
/** Cảnh mẫu thứ hai: sáu cách tạo chiều sâu và một góc máy thấp, dưới nắng xiên */
export const depthScene: SampleScene = {
  title: 'Phố đèn lồng',
  people: 1,
  place: 'duong_pho',
  photos: ['canh-mau/den-1.jpg', 'canh-mau/den-2.jpg', 'canh-mau/den-3.jpg', 'canh-mau/den-4.jpg'],
  focal35: 24,
  horizon: 0.5,
  shots: [
    shot(0, 'dung-tay-dut-tui', 0.364, 0.806, {
      light: 'truoc',
      sun: 'gat',
      depth: depth('nen_xa', 'tòa tháp', [342, 440, 525, 552]),
      stand: 'Đứng lệch khỏi giữa phố, lưng về phía tháp',
      camera: 'Đứng giữa phố, quay về tòa tháp',
      why: 'Tòa tháp và đèn lồng ở cuối phố, kéo lại gần là đầy nền.',
    }),
    shot(0, 'buoc-di-nhin-sang-ben', 0.5, 0.708, {
      light: 'truoc',
      sun: 'gat',
      depth: depth('duong_dan', 'lối đi lát đá', [530, 150, 1000, 850]),
      stand: 'Đi giữa lối lát đá, hướng về phía máy',
      camera: 'Đứng giữa lối đi, quay về tòa tháp',
      why: 'Hai dãy nhà và lối đá cùng chụm về phía người.',
    }),
    shot(1, 'gio-thoi-toc', 0.5, 0.7, {
      light: 'sau',
      sun: 'gat',
      depth: depth('khung_trong_khung', 'cổng vòm', [225, 245, 745, 760]),
      stand: 'Đứng qua khỏi cổng vòm hai bước, ngay giữa phố',
      camera: 'Đứng ngoài cổng, nhìn thẳng vào lòng vòm',
      why: 'Vòm đá ôm quanh người, phố sáng ở phía sau.',
    }),
    shot(2, 'nhin-qua-vai', 0.464, 0.774, {
      sun: 'gat',
      depth: depth('tien_canh', 'khóm dương xỉ', [680, 0, 1000, 395]),
      stand: 'Đứng giữa sân, lưng về phía tường vàng',
      camera: 'Đứng ngay sau khóm dương xỉ',
      why: 'Lá xanh mờ che một góc, phía sau chỉ còn tường vàng.',
    }),
    shot(2, 'dung-xoay-tay-dua-len', 0.762, 0.847, {
      sun: 'gat',
      depth: depth('tach_nen', 'tường vàng', [230, 0, 708, 1000]),
      stand: 'Đứng trước cửa gỗ, cách tường ba bước',
      camera: 'Đứng ngoài sân, quay về cửa gỗ',
      why: 'Cửa gỗ và tường vàng ấm màu, nắng xiên một bên mặt.',
    }),
    shot(3, 'dung-tay-dut-tui', 0.36, 0.7, {
      light: 'truoc',
      sun: 'gat',
      low: true,
      stand: 'Đứng giữa phố, qua khỏi vũng nước vài bước',
      camera: 'Đứng cạnh vũng nước, quay về tòa tháp',
      why: 'Hạ máy xuống thì người nổi hẳn lên nền trời.',
    }),
    shot(3, 'dung-ngua-mat-don-nang', 0.5, 0.731, {
      light: 'truoc',
      sun: 'gat',
      depth: depth('phan_chieu', 'vũng nước', [745, 167, 1000, 867]),
      stand: 'Đứng chỗ khô, ngay sau vũng nước',
      camera: 'Đứng trước vũng nước, quay về tòa tháp',
      why: 'Vũng nước soi trọn người và hai dãy nhà.',
    }),
  ],
}
/** Khóa là id của cảnh trong máy, cũng là đuôi đường dẫn /canh/... */
export const sampleScenes: Record<string, SampleScene> = { mau: sampleScene, 'mau-sau': depthScene }
export const isSample = (id: string): boolean => Object.hasOwn(sampleScenes, id)
