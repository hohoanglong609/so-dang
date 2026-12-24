# Phiếu 2-2: tiến độ và bàn giao

Nhánh `phieu/2-2`, tách từ nhánh chính sau phiếu 2-1. Đọc theo thứ tự: `viec/2-2.md`, file này, `git log`, `git status`, rồi làm từ "Bước tiếp theo".

Cập nhật: 24/12/2026, 18 giờ 16 giờ Việt Nam.

## Đã xong

- [x] Danh sách cảnh đọc nhẹ (`src/data/db.ts`, bảng `cards`)
- [x] Phần nối ảnh, AI, phần bù và cơ sở dữ liệu (`src/app/analyze-scene.ts`, `src/app/asking.ts`), kèm `tests/analyze-scene.test.ts`
- [x] Trang Cảnh, Cảnh mới, Chờ AI
- [x] Cảnh không có AI ở màn Chọn chỗ (`src/app/screens/NoAi.tsx`)
- [x] Các trang thử dời xuống cuối màn Kiểm tra máy, bài thử cũ đã đổi theo
- [x] Bài thử `e2e/new-scene.spec.ts`: 26 bài, đủ các nhánh của phiếu. Phần Google giả dùng chung nằm ở `e2e/fake-google.ts`
- [x] Bài mất mạng từ đầu trên bản đóng gói (`e2e/new-version.spec.ts`), đo "trong 5 giây"
- [x] Bấm thử từng dòng của phiếu ở 360, 390, 430, thử dùng sai
- [x] Ảnh màn, báo cáo, bảng việc

## Để phiếu 2-3 làm lúc gộp

Mẫu `02-canh.jpg` có hai thứ dẫn tới màn của phiếu 2-3, ở đây chưa hiện để khỏi có đường cụt:

- Trong `src/app/screens/HomeScreen.tsx`, ngay trước `<div className="grow" />`: `<Link className="link" to="/chon-nhanh" state={from('Cảnh')}>Không có mạng? Chọn nhanh một dáng</Link>`.
- Trong `src/ui/TabBar.tsx`: mục "Dáng" ở giữa, dẫn tới `/dang` (đã có sẵn dòng ghi chú ở đó).

Trang tạm `Start` trong `src/app/App.tsx` đã bỏ, `HomeScreen` thay nó. Phần 2-3 sửa trong `Start` thì bỏ theo, trừ dòng Chọn nhanh ở trên. Gộp thử hai nhánh thì vướng ở `TASKS.md`, `App.tsx`, `SceneScreen.tsx`, `LessonPlayer.tsx`, `app.css`. Năm file này đã vướng với nhánh chính từ sau phiếu 2-1.

## Đang dở

Không có.

## Bước tiếp theo

Phiên chính giao agent khác soát chéo, mở yêu cầu gộp, đợi GitHub chạy WebKit, rồi gộp.

## Kết quả lệnh gần nhất

- `npm run check`: xanh, 608 test trong 27 file.
- `npm run e2e` trên Chrome: xanh, 154 trên 154, 5,3 phút.
- Trọn bộ trên Chrome giả làm iPhone 14: xanh, 154 trên 154, 5,5 phút.
