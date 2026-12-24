# Tiến độ phiếu 2-3

Nhánh `phieu/2-3`, tách từ `663f752` trên nhánh chính. Phiên khác đang làm 2-1 trên `phieu/2-1`, file tiến độ của phiên đó là `bao-cao/dot-2-tien-do.md`.

## Đã xong

- Đọc phiếu, SPEC mục 4, 7, 10, 12, mẫu `11-dang.jpg` và `06-tao-dang.jpg`.
- Phần logic, test đỏ trước rồi mới viết mã: lọc và tìm (`src/core/filter.ts`), chỗ đứng trên ảnh minh họa (`src/core/illustration.ts`), ba câu hỏi và 3 dáng kế (`src/core/quick-pick.ts`), ô nào vẽ trước (`src/core/nearest.ts`), giữ hình đã vẽ (`src/data/drawings.ts`), mở ảnh minh họa (`src/data/illustration-photo.ts`).
- Ba màn: `LibraryScreen.tsx` (32 dáng, 9 bố cục, bài của từng bố cục), `PoseScreen.tsx` (Xem dáng, Tạo dáng, Cách chụp), `QuickPickScreen.tsx`. Đã nối đường dẫn trong `src/app/App.tsx`.
- `e2e/library.spec.ts`: 20 bài, có bài mất mạng trên bản đã đóng gói.

## Đang dở

Xem lại màn ở 360 và 430, viết báo cáo.

## Bước tiếp theo

1. Agent khác soát mã và bấm thử theo mục "Đạt khi".
2. Phiếu 2-1 gộp xong thì lấy nhánh chính về. Chỗ sẽ vướng: `SceneScreen.tsx`, `LessonPlayer.tsx`, `App.tsx`, `app.css`, `TabBar.tsx`. Phải thêm lại nút Dáng vào thanh dưới, và cho ba bài của phiếu này theo cài đặt tự chạy bài.
3. Mở yêu cầu gộp, đợi GitHub xanh, gộp.

## Kết quả lệnh gần nhất

- `npm run check`: xanh, 521 test trong 22 file (trước khi thêm vài test sau cùng).
- `npm run e2e` trên máy cloud, Chrome: xanh, 113 trên 113.
