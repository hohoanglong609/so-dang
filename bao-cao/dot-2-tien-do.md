# Đợt 2: tiến độ và bàn giao

Cập nhật: 24/12/2026, 9 giờ 46. Đọc theo thứ tự: phiếu đang làm trong `TASKS.md`, file này, `git log`, `git status`, rồi làm từ "Bước tiếp theo". Không làm lại việc đã xong.

## Phiếu 2-0, nhánh `phieu/2-0`

- [x] Câu ghi chú trong `src/ui/late-fonts.ts`. Đã thử lại bằng chính `loadFonts` trên Chrome 159: phông hỏng một lần, có mạng lại rồi gọi thêm hai lần vẫn nhận lỗi cũ, không hỏi mạng lần nào. Tải lại trang thì được.
- [x] Câu báo ảnh hỏng nằm giữa khung ảnh ở Chọn chỗ và Cách chụp (`src/app/screens/SceneScreen.tsx`, `.stage .lost` trong `src/ui/app.css`). Bài thử mới trong `e2e/scene-review.spec.ts` đỏ trên mã cũ: ở 390 × 844 câu nằm từ điểm 856, dưới mép màn hình.
- [ ] Yêu cầu gộp, GitHub kiểm, gộp, trang web lên bản mới.

## Bước tiếp theo

Chạy trọn `npm run check` và `npm run e2e`, nhờ một agent khác đọc lại, chụp màn vào `bao-cao/dot-2/`, rồi mở yêu cầu gộp.
