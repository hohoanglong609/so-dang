# Tiến độ phiếu 2-3

Cập nhật: 25/12/2026, 0 giờ 30, giờ Việt Nam. **Đang có phiên làm phiếu này, đẩy nhánh đều tay. Phiên khác đừng làm trùng.**

Nhánh `phieu/2-3`. Đã lấy phiếu 2-1 từ nhánh chính về, gỡ xong chỗ vướng, `npm run check` xanh.

## Đã xong

- Phần logic, test đỏ trước rồi mới viết mã: lọc và tìm (`src/core/filter.ts`), chỗ đứng trên ảnh minh họa (`src/core/illustration.ts`), ba câu hỏi và 3 dáng kế (`src/core/quick-pick.ts`), ô nào vẽ trước (`src/core/nearest.ts`), giữ hình đã vẽ (`src/data/drawings.ts`), mở ảnh minh họa (`src/data/illustration-photo.ts`).
- Ba màn: `LibraryScreen.tsx` (32 dáng, 9 bố cục, bài của từng bố cục), `PoseScreen.tsx` (Xem dáng, Tạo dáng, Cách chụp), `QuickPickScreen.tsx`. Đã nối đường dẫn trong `src/app/App.tsx`, nút Dáng đã về thanh dưới.
- Bài trong thư viện nhớ bước đang xem và theo mục "Tự chạy bài" như bài của cảnh: `src/app/use-lesson-place.ts`, màn cảnh cũng dùng chung.
- `e2e/library.spec.ts`: 24 bài, có hai bài trên bản đã đóng gói.
- Xem ở 360, 390, 430, ghép với mẫu `11`, `06`, `07`, `08`, `03`. Ảnh ở `bao-cao/dot-2/man/2-3-*.jpg` và `ghep/2-3-*.jpg`.

## Đang dở

Agent khác đang soát mã và bấm thử theo mục "Đạt khi". Trọn bộ `npm run e2e` đang chạy lại sau khi trộn với 2-1.

## Bước tiếp theo

1. Sửa lỗi người soát tìm ra, viết test trước.
2. Phiếu 2-2 gộp xong thì lấy nhánh chính về. Đã diễn thử, vướng ba file: `TASKS.md`, `App.tsx` (bỏ trang tạm `Start`), `SceneScreen.tsx`. Thêm dòng "Không có mạng? Chọn nhanh một dáng" vào `HomeScreen.tsx`, ngay trên thanh dưới, như mẫu `02`.
3. Chụp lại ảnh màn, viết mục "Phiếu 2-3" trong `bao-cao/dot-2/bao-cao.md`, đánh dấu ô trong phiếu, đổi trạng thái trong `TASKS.md`.
4. Mở yêu cầu gộp, đợi GitHub xanh, gộp.

## Kết quả lệnh gần nhất

- `npm run check`: xanh, 613 test trong 30 file, sau khi trộn với 2-1.
- `npm run e2e` trên máy cloud, Chrome: xanh, 113 trên 113, trước khi trộn. Đang chạy lại.
