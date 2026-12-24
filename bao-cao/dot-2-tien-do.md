# Đợt 2: tiến độ và bàn giao

Cập nhật: 24/12/2026, 16 giờ 30. Đọc theo thứ tự: phiếu đang làm trong `TASKS.md`, file này, `git log`, `git status`, rồi làm từ "Bước tiếp theo". Không làm lại việc đã xong.

## Phiếu 2-0, nhánh `phieu/2-0`, yêu cầu gộp số 8

- [x] Câu ghi chú trong `src/ui/late-fonts.ts`. Đã thử lại bằng chính `loadFonts` trên Chrome 159: phông hỏng một lần, có mạng lại rồi gọi thêm hai lần vẫn nhận lỗi cũ, không hỏi mạng lần nào. Tải lại trang thì được.
- [x] Câu báo ảnh hỏng nằm giữa khung ảnh ở Chọn chỗ và Cách chụp (`src/app/screens/SceneScreen.tsx`, `.stage .lost` trong `src/ui/app.css`). Bài thử mới trong `e2e/scene-review.spec.ts` đỏ trên mã cũ.
- [x] `npm run check` xanh 456 test. `npm run e2e` xanh 96 trên 96 trên Chrome và WebKit.
- [x] Một agent khác đọc lại mã và bấm thử. Kết quả và cách xử lý ở `bao-cao/dot-2/bao-cao.md`.

## Phiếu 2-1, nhánh `phieu/2-1`

- [x] Cài đặt trong máy: `src/data/settings.ts`
- [x] Sổ lỗi: `src/app/errors.ts`
- [x] Mở lại đúng chỗ đang xem: `src/app/resume.ts`
- [x] Hỏi thử khóa AI: `src/ai/ping.ts`
- [x] Ba màn: Cài đặt, Kiểm tra máy, Cách cài app; nối đường dẫn
- [x] Bài thử: `e2e/settings.spec.ts`, mất mạng đủ 32 dáng
- [x] Ảnh màn, báo cáo, bảng việc
- [x] Agent khác đọc lại và bấm thử, lỗi tìm ra đã sửa
- [x] Yêu cầu gộp số 9, GitHub xanh, đã gộp

## Phiếu 2-2, nhánh `phieu/2-2`

Tiến độ từng việc ở `bao-cao/dot-2-tien-do-2-2.md`.

- [x] Trang Cảnh, Cảnh mới, Chờ AI, cảnh không có AI
- [x] Một agent khác đọc lại và bấm thử, tìm ra 7 lỗi, đã sửa hết kèm bài thử
- [x] Ảnh màn, báo cáo, bảng việc
- [ ] Yêu cầu gộp, GitHub xanh, gộp

## Bước tiếp theo

Phiếu 2-2 đã xong phần mã. Còn: phiên chính mở yêu cầu gộp, GitHub xanh (WebKit chạy lần đầu ở đó), gộp, xem email của lần gộp có phải `noreply` không, xem trang web lên bản mới. Long đã nhắn "Làm liền": gộp xong thì sang phiếu kế trong bảng, 2-3, có sẵn nhánh `phieu/2-3`.

Trưa 24/12/2026 lịch sử kho được viết lại để gỡ email của Long, nội dung từng lần ghi giữ nguyên. Bản chép nào lấy trước lúc đó thì `git fetch --prune` rồi `git switch -C main origin/main`. Không gộp, không đẩy nhánh hay lần ghi cũ còn trong máy.
