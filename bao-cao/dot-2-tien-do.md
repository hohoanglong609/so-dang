# Đợt 2: tiến độ và bàn giao

Cập nhật: 24/12/2026, 9 giờ 55. Đọc theo thứ tự: phiếu đang làm trong `TASKS.md`, file này, `git log`, `git status`, rồi làm từ "Bước tiếp theo". Không làm lại việc đã xong.

## Phiếu 2-0, nhánh `phieu/2-0`

- [x] Câu ghi chú trong `src/ui/late-fonts.ts`. Đã thử lại bằng chính `loadFonts` trên Chrome 159: phông hỏng một lần, có mạng lại rồi gọi thêm hai lần vẫn nhận lỗi cũ, không hỏi mạng lần nào. Tải lại trang thì được.
- [x] Câu báo ảnh hỏng nằm giữa khung ảnh ở Chọn chỗ và Cách chụp (`src/app/screens/SceneScreen.tsx`, `.stage .lost` trong `src/ui/app.css`). Bài thử mới trong `e2e/scene-review.spec.ts` đỏ trên mã cũ: ở 390 × 844 câu nằm từ điểm 856, dưới mép màn hình.
- [x] `npm run check` xanh 456 test. `npm run e2e` xanh 96 trên 96 bằng Chrome, chia ba phần chạy cùng lúc (`--shard`).
- [x] Ảnh màn và ảnh đặt cạnh mẫu trong `bao-cao/dot-2/`.
- [ ] Một agent khác đọc lại mã và bấm thử.
- [ ] Yêu cầu gộp, GitHub kiểm, gộp, trang web lên bản mới.

## Bước tiếp theo

Sửa những gì agent soát tìm ra, ghi vào mục "Soát chéo" của `bao-cao/dot-2/bao-cao.md`. Cập nhật `TASKS.md` và đánh dấu ô cuối trong `viec/2-0.md`. Đợi GitHub xanh ba việc, đọc lại toàn bộ thay đổi, gộp kiểu "squash", xem trang web.
