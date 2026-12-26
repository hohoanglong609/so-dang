// Thẻ của hai tab "Chiều sâu" và "Góc máy" trong thư viện. Câu rút từ hai bảng ở SPEC mục 15: người mẫu làm gì, người chụp làm gì.

export interface DepthCard {
  id: string
  group: 'chieu_sau' | 'goc_may' | 'anh_sang'
  title: string
  /** Một câu, nói việc cần làm */
  line: string
  /** Đường dẫn ảnh trong thư mục public */
  good: string
  /** Có thì thẻ là một cặp sai và đúng */
  bad?: string
  /** Bài mẫu chạy ở chỗ thứ mấy của depthScene, đếm từ 0 */
  shot?: number
}
const at = (name: string) => `goc-may/${name}.jpg`

export const DEPTH_CARDS: readonly DepthCard[] = [
  // Hai thẻ có cặp đứng trước vì chiếm trọn hàng
  { id: 'tach_nen', group: 'chieu_sau', title: 'Tách khỏi nền', line: 'Người mẫu đứng cách nền ba bước trở lên, người chụp bấm 2x rồi chuyển qua Chân dung.', bad: at('sau-satnen'), good: at('sau-tachnen'), shot: 4 },
  // Cùng một người, cùng một cỡ, chỉ khác chỗ người chụp đứng: để 1x thì tháp nhỏ xíu, lùi xa bấm 3x thì tháp to hẳn lên
  { id: 'nen_xa', group: 'chieu_sau', title: 'Kéo nền lại gần', line: 'Người mẫu đứng yên, người chụp lùi xa rồi bấm 3x cho vật ở xa to lên.', bad: at('ok-1x'), good: at('ok-3x'), shot: 0 },
  { id: 'tien_canh', group: 'chieu_sau', title: 'Tiền cảnh che góc', line: 'Người mẫu đứng cách khóm lá hai ba bước, người chụp đưa máy sát lá rồi bấm 2x hoặc 3x.', good: at('sau-tiencanh'), shot: 3 },
  { id: 'duong_dan', group: 'chieu_sau', title: 'Đường dẫn vào người', line: 'Người mẫu đứng ngay trên lối đi, người chụp để 1x, máy ngang hông, chừa mặt đường trước chân.', good: at('sau-duongdan'), shot: 1 },
  { id: 'khung_trong_khung', group: 'chieu_sau', title: 'Khung trong khung', line: 'Người mẫu qua khỏi khung một hai bước, người chụp để 1x, máy ngang ngực, lấy trọn khung.', good: at('sau-khung'), shot: 2 },
  { id: 'phan_chieu', group: 'chieu_sau', title: 'Soi bóng nước', line: 'Người mẫu đứng chỗ khô sau mép nước, người chụp để 1x, ngồi xuống, đưa máy sát mặt nước.', good: at('sau-phanchieu'), shot: 6 },

  { id: 'ngang_goi', group: 'goc_may', title: 'Máy ngang gối', line: 'Chỉ dùng khi trên đầu có trời, mái, tán lá đẹp, người mẫu đứng toàn thân, máy cách từ 2 mét.', good: at('cao-goi'), shot: 5 },
  { id: 'ngang_hong', group: 'goc_may', title: 'Máy ngang hông', line: 'Chụp toàn thân thì cứ hạ máy ngang hông, trên đầu có gì đẹp mới xuống ngang gối.', good: at('cao-hong') },
  { id: 'ngang_mat', group: 'goc_may', title: 'Máy ngang mắt', line: 'Chụp nửa người, cận mặt thì nâng máy ngang mắt.', good: at('cao-mat') },
  { id: 'cao_hon_dau', group: 'goc_may', title: 'Máy cao hơn đầu', line: 'Chỉ dùng cho dáng ngồi, người đứng sẽ thành đầu to, chân ngắn.', good: at('cao-dau') },
  { id: '05x', group: 'goc_may', title: 'Zoom 0,5x', line: 'Đừng dùng để chụp người, mặt dễ méo, tay chân gần mép bị kéo dài.', good: at('ok-05x') },
  { id: '1x', group: 'goc_may', title: 'Zoom 1x', line: 'Để 1x khi muốn thấy cả lối đi, cổng vòm, vũng nước quanh người.', good: at('ok-1x') },
  { id: '2x', group: 'goc_may', title: 'Zoom 2x', line: 'Bấm 2x khi sau lưng người mẫu là tường, hàng rào, bụi cây.', good: at('ok-2x') },
  { id: '3x', group: 'goc_may', title: 'Zoom 3x', line: 'Lùi xa rồi mới bấm 3x, vật ở xa to lên, người giữ nguyên cỡ.', good: at('ok-3x') },

  { id: 'mem', group: 'anh_sang', title: 'Sáng mềm', line: 'Mặt sáng đều, người mẫu đứng quay hướng nào cũng chụp được.', good: at('sang-mem') },
  { id: 'ngang', group: 'anh_sang', title: 'Nắng một bên', line: 'Người mẫu xoay mặt về phía nắng tới khi hai má đều sáng.', good: at('sang-ngang') },
  { id: 'nguoc', group: 'anh_sang', title: 'Ngược sáng', line: 'Chạm giữ vào mặt trên màn hình, kéo hình mặt trời nhỏ cạnh ô vàng lên tới khi thấy rõ mắt.', good: at('sang-nguoc') },
  { id: 'dinh', group: 'anh_sang', title: 'Nắng trên đỉnh đầu', line: 'Hốc mắt dễ tối, đưa người mẫu vào chỗ râm là đẹp nhất.', good: at('sang-dinh') },
]
