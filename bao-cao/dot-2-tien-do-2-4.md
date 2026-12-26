# Tiến độ phiếu 2-4

Nhánh `phieu/2-4`, tách từ nhánh chính ngày 26/12/2026 (`7a868a5`).

## Đã xong

- Lỗi "The image source is detached": `SceneScreen.tsx`, bài thử ở `e2e/scene-review.spec.ts` ("cảnh năm tấm").
- Bảng Duet: 1, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 19, 20.

## Đang dở

- Danh sách 2-5.

## Bước tiếp theo

Theo thứ tự: danh sách 2-5, xem lại mục 2, 3, 4, 5, 13, 18 trong app, lỗi nhỏ 2-1, 2-2, 2-6, đi hết bảng màn, tắt mạng từng bước, câu báo lỗi, trọn quy trình, so mẫu, làm hỏng thử, chụp ảnh, báo cáo.

## Kết quả lệnh gần nhất

- `npx vitest run`: 993 bài xanh.
- Chrome: `scene`, `scene-mishaps`, `scene-review`, `no-ai`, `edit`, `depth-screens` 98 xanh; `new-scene` 59, `settings` xanh.
- WebKit: `scene`, `scene-mishaps`, `scene-review`, `no-ai`, `edit` 68 xanh; `new-scene` 59, `library` 43 xanh.

## Ghi lại cho báo cáo

- Mục 1: `moveSpot` nhận thêm tỉ lệ của hình. Chân ai cũng nằm trong phần ảnh đang thấy, thân khuất tối đa một nửa. Người đang ở ngoài mép (cảnh cũ) thì chạm kéo là vào lại. Hai bài thử cũ dựa vào việc kéo chân ra khỏi ảnh đã đổi cách dựng: `e2e/scene.spec.ts` "sát máy" (đổi sang dáng lấy khung rộng), `tests/depth.test.ts` "vũng nước" (dựng thẳng chỗ đứng ngoài ảnh). Hết đường kéo là "Đứng yên" hoặc "Lùi 1 bước" tùy dáng, vì chân không ra khỏi ảnh được nữa.
- Mục 6: chân ở quá ba phần tư chiều cao ảnh thì câu nhắc lên đầu hình, cạnh nút lùi.
- Mục 7: ba dáng không ghi gì ở `props` (Ngồi xổm, Đứng xoay người, Đứng ngửa mặt) không ra khi chọn "Không có gì", vì bảng nói chỉ lấy dáng có `khong` hoặc `loi_di`. Khung chat cần xem: có nên ghi `khong` cho ba dáng này.
- Mục 7: chọn "Không có gì" với ba người thì chỉ có đúng ba dáng, nên không có nút đổi.
- Mục 8: trong Cài đặt chưa hề có cách lấy khóa, nên lấy câu ở TASKS mục Khóa AI. Dán khóa xong quay lại thì câu "Chưa có khóa AI" đổi thành "Đang gợi ý từ thư viện."
- Mục 11: con số nằm ở tựa, nút "32 dáng" giữ như mẫu.
- Mục 14: ô đầy mà gõ thêm thì thôi nhận chữ. Enter là xong, không xuống dòng.
- Mục 17: hai tấm thì vẫn câu "Thêm góc khác thì gợi ý sẽ đa dạng hơn" như SPEC mục 3.
- Mục 20: ô chọn hiện câu nói thường, tên model nằm dòng nhỏ bên dưới. Ô chọn của máy không cho hai dòng trong một lựa chọn.
