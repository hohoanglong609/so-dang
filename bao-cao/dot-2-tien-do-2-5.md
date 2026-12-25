# Tiến độ phiếu 2-5

Cập nhật: 11 giờ 04 ngày 25/12/2026, giờ Việt Nam.

Nhánh `phieu/2-5`, tách từ nhánh chính sau khi 2-2 và 2-3 đã gộp. Phần viết mã đã xong, mọi thứ đã đẩy lên nhánh.

## Đã xong

- Bốn ô của `viec/2-5.md`.
- Bài thử: `tests/depth-off.test.ts`, `tests/depth-cards.test.ts`, `e2e/depth-screens.spec.ts`.
- Ảnh màn ở 360, 390, 430, ảnh ghép cạnh mẫu, phần "Phiếu 2-5" trong báo cáo, `TASKS.md`.

## Bước tiếp theo

1. Một agent chưa viết phần này đọc lại mã và tự bấm thử. Ghi kết quả vào mục "Soát chéo" của phần "Phiếu 2-5" trong báo cáo.
2. Mở yêu cầu gộp, đợi GitHub. Xem kỹ nhật ký WebKit của `e2e/depth-screens.spec.ts`, nhất là bài "mất mạng ngay trong lần mở đầu tiên": bài nào đỏ lượt đầu rồi mới xanh cũng phải tìm nguyên nhân.
3. Gộp xong thì đổi trạng thái phiếu thành `xong`.

## Kết quả lệnh gần nhất

- `npm run check`: xanh, 790 test trong 34 file.
- `npm run e2e` trên máy cloud, Chrome: xanh, 236 trên 236.
- Trọn bộ trên Chrome giả làm iPhone 14: xanh, 236 trên 236.

Chi tiết: mục "Phiếu 2-5" trong `bao-cao/dot-2/bao-cao.md`.
