# Phiếu 2-2: tiến độ và bàn giao

Nhánh `phieu/2-2`, tách từ nhánh chính sau phiếu 2-1. Đọc theo thứ tự: `viec/2-2.md`, file này, `git log`, `git status`, rồi làm từ "Bước tiếp theo".

Cập nhật: 25/12/2026, 0 giờ 15 giờ Việt Nam.

## Đã xong

- [x] Danh sách cảnh đọc nhẹ (`src/data/db.ts`, bảng `cards`)
- [x] Phần nối ảnh, AI, phần bù và cơ sở dữ liệu (`src/app/analyze-scene.ts`, `src/app/asking.ts`), kèm `tests/analyze-scene.test.ts`
- [x] Trang Cảnh, Cảnh mới, Chờ AI
- [x] Cảnh không có AI ở màn Chọn chỗ (`src/app/screens/NoAi.tsx`)
- [x] Các trang thử dời xuống cuối màn Kiểm tra máy, bài thử cũ đã đổi theo
- [x] Bài thử `e2e/new-scene.spec.ts`: 40 bài, đủ các nhánh của phiếu. Phần Google giả dùng chung nằm ở `e2e/fake-google.ts`
- [x] Bài mất mạng từ đầu trên bản đóng gói (`e2e/new-version.spec.ts`), đo "trong 5 giây"
- [x] Bấm thử từng dòng của phiếu ở 360, 390, 430, thử dùng sai
- [x] Ảnh màn, báo cáo, bảng việc

## Để phiếu 2-3 làm lúc gộp

Mẫu `02-canh.jpg` có hai thứ dẫn tới màn của phiếu 2-3, ở đây chưa hiện để khỏi có đường cụt:

- Trong `src/app/screens/HomeScreen.tsx`, ngay trước `<div className="grow" />`: `<Link className="link" to="/chon-nhanh" state={from('Cảnh')}>Không có mạng? Chọn nhanh một dáng</Link>`.
- Trong `src/ui/TabBar.tsx`: mục "Dáng" ở giữa, dẫn tới `/dang` (đã có sẵn dòng ghi chú ở đó).

Trang tạm `Start` trong `src/app/App.tsx` đã bỏ, `HomeScreen` thay nó. Phần 2-3 sửa trong `Start` thì bỏ theo, trừ dòng Chọn nhanh ở trên. Gộp thử hai nhánh thì vướng ở `TASKS.md`, `App.tsx`, `SceneScreen.tsx`, `LessonPlayer.tsx`, `app.css`. Năm file này đã vướng với nhánh chính từ sau phiếu 2-1.

## Đã sửa theo bài soát độc lập

Bài soát tìm ra 7 lỗi, mỗi lỗi một lần ghi riêng.

- [x] 1. Chọn món đồ rồi chạm sàn liền tay thì mất chỗ vừa đặt. Giờ màn hình là bản đúng, kho chép theo (`SceneScreen.tsx`, `save-queue.ts`, `withPatch` trong `db.ts`). Bấm tay lại thì thấy thêm hai chỗ cùng họ trong `src/ui/edit/SpotBoard.tsx`, đã sửa kèm bài thử: cú chạm sàn vượt trước cú bấm món đồ lúc máy bận, và người bị thay lúc đang kéo.
- [x] 2. Lần mở app đầu tiên mà mất mạng thì "Không mở được màn này". Đã thêm `clientsClaim` trong `vite.config.ts`, ghi chú trong `new-version.ts` đã sửa theo.
- [x] 3. Nút lùi trải hết bề ngang. Đã thu lại bằng phần chữ (`.back` trong `app.css`), vẫn cao 44, hình đầu màn không đổi một điểm ảnh nào ở 360, 390 và 430.
- [x] 4. Máy đầy lúc nâng từ bản cũ thì trang Cảnh không hiện danh sách. Giờ không cất được dòng phụ hay ảnh thu nhỏ thì vẫn dùng thứ vừa tính (`addCard`, `addThumb` trong `db.ts`).
- [x] 5. Máy đầy lúc cất câu trả lời AI thì mất câu trả lời, làm lại tốn thêm lượt. Giờ câu đó được giữ trong bộ nhớ (`unwritten` trong `analyze-scene.ts`), "Làm lại" và "Hỏi AI lại" chỉ cất lại, không gọi AI. Trong lúc chưa cất được thì màn cảnh hiện câu đỏ.
- [x] 6. Xóa khóa lúc AI đang xem mà app vẫn gửi ảnh cho các model sau. Giờ Cài đặt gọi `stopAll` (`asking.ts`): dừng mọi lượt, gạch hết tên chờ hỏi lại. Lượt tự hỏi lại thì luôn đọc khóa đang có, không dùng khóa cũ.
- [x] 7. "Tải bản mới" ở trang Cảnh lúc AI đang xem làm mất lượt đang hỏi. Giờ AI xem xong thì nút mới hiện (`HomeScreen.tsx`).
- [x] Bài thử thêm, đã cố ý sửa hỏng từng dòng và thấy bài đỏ: AI báo hết lượt xong thì không hỏi thêm vòng nào; chỗ bù không trùng dáng AI đã chọn; "Gợi ý cho tôi" tắt khi còn đọc ảnh; ảnh thu nhỏ được truyền cho trang Cảnh.
- [x] Ghi vào báo cáo những chỗ biết mà không sửa, vào `TASKS.md` việc ảnh của cảnh đã xóa, và ghi chú cho phiếu 2-4 về kho bị iPhone ngắt.
- [x] Bấm tay lỗi 1 và 2 trên bản đóng gói, tốc độ thật và chậm 4 lần, mỗi mức ít nhất 8 lần. Không lượt nào lỗi, con số ở `bao-cao/dot-2/bao-cao.md`.
- [x] Chạy lại trọn bộ sau lần sửa cuối, xanh hết.

## Bước tiếp theo

Phần mã đã xong. Phiên chính mở yêu cầu gộp, đợi GitHub chạy WebKit, đọc lại thay đổi một lượt rồi gộp. WebKit đỏ thì xem trước các bài trong nhóm "chọn món đồ rồi làm tiếp liền tay": nhóm này gửi sự kiện chạm tự tạo, chưa chạy trên WebKit lần nào.

## Kết quả lệnh gần nhất

Sau lần sửa mã cuối cùng:

- `npm run check`: xanh, 623 test trong 27 file.
- `npm run e2e` trên Chrome: xanh, 172 trên 172, 5,5 phút.
- Trọn bộ trên Chrome giả làm iPhone 14: xanh, 172 trên 172, 5,5 phút.
