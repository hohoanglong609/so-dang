# Tiến độ phiếu 2-4

Nhánh `phieu/2-4`, tách từ nhánh chính ngày 26/12/2026 (`7a868a5`).

## Đã xong

- Lỗi "The image source is detached": `SceneScreen.tsx`, bài thử ở `e2e/scene-review.spec.ts` ("cảnh năm tấm").
- Bảng Duet mục 7, 9, 10, 11, 19: thư viện và Chọn nhanh.

## Đang dở

- Bảng Duet mục 12, 14, 17, 15, 16, 8, 20, 1, 6.

## Bước tiếp theo

Theo thứ tự: phần còn lại của bảng Duet, danh sách 2-5, lỗi nhỏ 2-1, 2-2, 2-6, đi hết bảng màn, tắt mạng từng bước, câu báo lỗi, trọn quy trình, so mẫu, làm hỏng thử, chụp ảnh, báo cáo.

## Kết quả lệnh gần nhất

- `npm run check`: xanh, 978 bài.
- `e2e/library.spec.ts`: xanh trên Chrome và WebKit của máy.

## Ghi lại cho báo cáo

- Mục 7: ba dáng không ghi gì ở `props` (Ngồi xổm, Đứng xoay người, Đứng ngửa mặt) không ra khi chọn "Không có gì", vì bảng nói chỉ lấy dáng có `khong` hoặc `loi_di`. Khung chat cần xem: có nên ghi `khong` cho ba dáng này.
- Mục 7: chọn "Không có gì" với ba người thì chỉ có đúng ba dáng, nên không có nút đổi.
- Mục 11: con số nằm ở tựa, nút "32 dáng" giữ như mẫu.
