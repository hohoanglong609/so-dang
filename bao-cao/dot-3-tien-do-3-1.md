# Tiến độ phiếu 3-1

Nhánh `phieu/3-1`, tách từ nhánh chính (`25bff89`).

## Cách làm

- `/canh/:id/so` là đường dẫn con của màn cảnh: màn cảnh vẫn nằm trong bộ nhớ nên chỗ vừa chỉnh mà chưa lưu được không mất, và mẫu vẽ đúng bản đang thấy.
- Ô chọn ảnh nằm ngoài mọi màn, trong `src/app/taken-photo.ts`, mở ngay trong cú chạm. Ảnh đang so nằm trong bộ nhớ, bỏ khi sang chỗ khác hoặc ra khỏi cảnh.
- `saveResult` trong `src/data/db.ts` cất ảnh, đánh dấu, bỏ ảnh cũ trong một lượt ghi.

## Đã xong

- `src/core/off-steps.ts`, `src/data/result-photo.ts`, `saveResult`, `getImage` đọc trong một phiên, `entriesTo` cho màn So. Có bài thử.

## Bước tiếp theo

- `taken-photo.ts`, `MatchScreen.tsx`, nối nút "Tôi chụp xong rồi", sửa các bài thử cũ bấm nút đó, viết `e2e/match.spec.ts`.
