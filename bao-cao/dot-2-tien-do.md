# Đợt 2: tiến độ và bàn giao

Cập nhật: 24/12/2026, 11 giờ 15. Đọc theo thứ tự: phiếu đang làm trong `TASKS.md`, file này, `git log`, `git status`, rồi làm từ "Bước tiếp theo". Không làm lại việc đã xong.

## Phiếu 2-0, nhánh `phieu/2-0`, yêu cầu gộp số 8

- [x] Câu ghi chú trong `src/ui/late-fonts.ts`. Đã thử lại bằng chính `loadFonts` trên Chrome 159: phông hỏng một lần, có mạng lại rồi gọi thêm hai lần vẫn nhận lỗi cũ, không hỏi mạng lần nào. Tải lại trang thì được.
- [x] Câu báo ảnh hỏng nằm giữa khung ảnh ở Chọn chỗ và Cách chụp (`src/app/screens/SceneScreen.tsx`, `.stage .lost` trong `src/ui/app.css`). Bài thử mới trong `e2e/scene-review.spec.ts` đỏ trên mã cũ.
- [x] `npm run check` xanh 456 test. `npm run e2e` xanh 96 trên 96 trên Chrome và WebKit.
- [x] Một agent khác đọc lại mã và bấm thử. Kết quả và cách xử lý ở `bao-cao/dot-2/bao-cao.md`.

## Phiếu 2-1, nhánh `phieu/2-1`

- [ ] Cài đặt trong máy: `src/data/settings.ts`
- [ ] Sổ lỗi: `src/app/errors.ts`
- [ ] Mở lại đúng chỗ đang xem: `src/app/resume.ts`
- [ ] Hỏi thử khóa AI: `src/ai/ping.ts`
- [ ] Ba màn: Cài đặt, Kiểm tra máy, Cách cài app; nối đường dẫn
- [ ] Bài thử: `e2e/settings.spec.ts`, mất mạng đủ 32 dáng
- [ ] Ảnh màn, báo cáo, bảng việc
- [ ] Agent khác đọc lại và bấm thử
- [ ] Yêu cầu gộp, GitHub xanh, gộp

## Bước tiếp theo

Làm tiếp phiếu 2-1 từ ô chưa đánh dấu đầu tiên ở trên. Kết quả lệnh gần nhất: chưa chạy lại từ sau phiếu 2-0.

Trưa 24/12/2026 lịch sử kho được viết lại để gỡ email của Long, nội dung từng lần ghi giữ nguyên. Bản chép nào lấy trước lúc đó thì `git fetch --prune` rồi `git switch -C main origin/main`. Không gộp, không đẩy nhánh hay lần ghi cũ còn trong máy.
