# Tiến độ phiếu 2-5

Cập nhật: 10 giờ 05 ngày 25/12/2026, giờ Việt Nam. **Đang có phiên làm phiếu này. Phiên khác đừng làm trùng.**

Nhánh `phieu/2-5`, tách từ nhánh chính sau khi 2-2 và 2-3 đã gộp.

## Đã xong

- Dấu tắt chiều sâu (`src/core/depth-off.ts`), hai nút "Có chiều sâu" và "Chụp thường", "So hai cách" (`src/ui/Compare.tsx`).
- Hai tab "Chiều sâu" và "Góc máy" trong thư viện, 18 thẻ (`src/core/depth-cards.ts`), bài mẫu trên cảnh Phố đèn lồng.
- Bài thử: `tests/depth-off.test.ts`, `tests/depth-cards.test.ts`, `e2e/depth-screens.spec.ts`.
- Ảnh màn ở 360, 390, 430 và ảnh ghép cạnh mẫu.

## Đang dở

- Chạy trọn bộ `npm run e2e` lần cuối.
- Viết phần "Phiếu 2-5" trong báo cáo và `TASKS.md`.

## Bước tiếp theo

Bộ thử xanh thì đánh dấu các ô trong `viec/2-5.md`, giao cho agent khác soát chéo, rồi mới mở yêu cầu gộp.

## Kết quả lệnh gần nhất

- `npm run check`: xanh, 790 test trong 34 file.
- `npm run e2e` trên máy cloud, Chrome: xanh, 236 trên 236, trước hai lần chỉnh khoảng cách cuối cùng. Đang chạy lại.
