# Phiếu 2-2: tiến độ và bàn giao

Nhánh `phieu/2-2`, tách từ nhánh chính sau phiếu 2-1. Đọc theo thứ tự: `viec/2-2.md`, file này, `git log`, `git status`, rồi làm từ "Bước tiếp theo".

Cập nhật: 24/12/2026, 17 giờ 14 giờ Việt Nam.

## Đã xong

- [x] Danh sách cảnh đọc nhẹ (`src/data/db.ts`, bảng `cards`)
- [x] Phần nối ảnh, AI, phần bù và cơ sở dữ liệu (`src/app/analyze-scene.ts`, `src/app/asking.ts`), kèm `tests/analyze-scene.test.ts`
- [x] Trang Cảnh, Cảnh mới, Chờ AI: chạy trọn luồng với Google giả, đã nhìn ở 390 × 844
- [x] Cảnh không có AI ở màn Chọn chỗ (`src/app/screens/NoAi.tsx`)
- [x] Các trang thử dời xuống cuối màn Kiểm tra máy, bài thử cũ đã đổi theo
- [ ] Bài thử `e2e/new-scene.spec.ts`
- [ ] Bấm thử từng dòng của phiếu ở 360, 390, 430, thử dùng sai
- [ ] Đo "trong 5 giây" trên bản đóng gói
- [ ] Ảnh màn, báo cáo, bảng việc

## Để phiếu 2-3 làm lúc gộp

Mẫu `02-canh.jpg` có hai thứ dẫn tới màn của phiếu 2-3, ở đây chưa hiện để khỏi có đường cụt:

- Trong `src/app/screens/HomeScreen.tsx`, ngay trước `<div className="grow" />`: dòng "Không có mạng? Chọn nhanh một dáng", dẫn tới `/chon-nhanh`, kiểu `<Link className="link" to="/chon-nhanh">`.
- Trong `src/ui/TabBar.tsx`: mục "Dáng" ở giữa, dẫn tới `/dang` (đã có sẵn dòng ghi chú ở đó).

## Đang dở

Viết `e2e/new-scene.spec.ts`.

## Bước tiếp theo

Bài thử trình duyệt đủ các nhánh của phiếu, rồi bấm thử tay từng dòng ở ba bề rộng.

## Kết quả lệnh gần nhất

- `npx vitest run`: 27 file, 607 bài, xanh.
- `npx playwright test` bốn file cũ có đụng tới (scene, depth, scene-mishaps, no-ai): 49/49 xanh.
