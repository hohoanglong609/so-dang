# Tiến độ phiếu 3-1

Nhánh `phieu/3-1`, tách từ nhánh chính (`25bff89`).

## Cách làm

- `/canh/:id/so` là đường dẫn con của màn cảnh: màn cảnh vẫn nằm trong bộ nhớ nên chỗ vừa chỉnh mà chưa lưu được không mất, và mẫu vẽ đúng bản đang thấy. Màn cảnh đưa dữ liệu cho `MatchScreen` qua `useOutlet`.
- Ô chọn ảnh nằm ngoài mọi màn, trong `src/app/taken-photo.ts`, mở ngay trong cú chạm. Ảnh đang so nằm trong bộ nhớ, bỏ khi sang chỗ khác hoặc ra khỏi cảnh.
- `saveResult` trong `src/data/db.ts` cất ảnh, đánh dấu, bỏ ảnh cũ trong một lượt ghi.
- Bài thử: `tests/off-steps.test.ts`, `e2e/match.spec.ts`, thêm bài trong `tests/data.test.ts`, `tests/revive.test.ts`, `tests/resume.test.ts`, `e2e/background.spec.ts`. Chụp xong một chỗ mà không so thì dùng `markShot` trong `e2e/scene-page.ts`.

## Đã xong

- Mọi ô trong `viec/3-1.md`, làm hỏng thử, ảnh ở `bao-cao/dot-3/`, báo cáo, `TASKS.md`.

## Sửa theo lượt soát chéo

Danh sách ở mục "Soát chéo" của `bao-cao/dot-3/bao-cao.md` (viết sau cùng). Thứ tự làm, xong thì đánh dấu:

- [x] Mất dấu và ảnh vừa cất khi máy lưu chậm: dấu hiện ngay lúc bấm (`keep` trong `SceneScreen`), ghi cả bộ thì dấu và mã ảnh lấy của kho (`withMarks` trong `src/core/kept.ts`), ảnh không còn chỗ nào trỏ tới bị xóa trong cùng lượt ghi (`editScene` trong `db.ts`).
- [x] "Đạt rồi" hỏng mãi: ghi bù cả bộ bằng `writeAll` trước khi cất ảnh.
- [x] Lượt cất trước xong thì không bỏ ảnh mới đang so.
- [x] Ảnh đã cất đọc hỏng, chạm đúp "Chọn ảnh vừa chụp", dấu phẩy rớt dòng, "Đang cất ảnh", vuốt đi tới sau "Đạt rồi".
- [x] 20 chỗ làm hỏng mà không bài nào thấy.
- [ ] Chạy cuối: `match.spec.ts` 6 lượt WebKit, chậm tay trọn file, bài đo dòng chữ, `npm run check`, trọn bộ Chrome, trọn bộ WebKit. Báo cáo, `TASKS.md`.

## Bước tiếp theo

- Mã và bài thử đã xong, đang chạy lượt cuối. Còn: điền con số vào "Lệnh đã chạy" của báo cáo và dòng nhật ký trong `TASKS.md`, đổi phiếu thành `xong`.
