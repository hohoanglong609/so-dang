# Tiến độ phiếu 2-4

Nhánh `phieu/2-4`, tách từ nhánh chính ngày 26/12/2026 (`7a868a5`).

## Đã xong

- Lỗi "The image source is detached": `SceneScreen.tsx`, bài thử ở `e2e/scene-review.spec.ts` ("cảnh năm tấm").
- Bảng Duet: 1, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 19, 20. Mục 2, 3, 4, 5, 13, 18 (khung chat sửa trong bộ máy) đã mở xem lại, đều đúng.
- Danh sách 2-5: 1, 5, 8 và nhãn thẻ đã sửa. 9, 11 không dựng lại được. 7 cố ý. 2, 3, 4, 6, 10 thuộc bộ máy và ảnh khóa.
- Lỗi nhỏ đã biết: nút áp lên thẻ đang chọn lúc bấm; chọn món đồ ghi vào máy trước khi vẽ (0,55 giây còn 0,2 giây, máy chậm 4 lần thì 2,4 còn 0,95); "Không gửi" rồi lùi ngay; mở lại app lúc đang chỉnh, đang so thì nút lùi đóng tấm phủ; danh sách cảnh tự đọc lại; câu báo tim để dành cho màn sau; bấm lại không thành hai cảnh; "Tải phần hỏi AI" thôi ghi vào sổ lỗi.
- `e2e/edit.spec.ts` "chạm người, chạm khung vàng…" từng đỏ một lần trên WebKit: bài thử bấm Escape rồi Enter ngay, lúc màn chỉnh chưa kịp đóng. Làm chậm bước lùi 15 tới 80 mili giây thì bài cũ đỏ 5 trên 36, đúng dòng cuối. Bài mới đợi màn chỉnh đóng.

## Đang dở

- Bốn chỗ làm hỏng mà chưa bài nào đỏ (`owed`, đọc từng ảnh một, `disableAutoOpen`, `updatedAt`), `depth-screens` yếu trên WebKit.

## Bước tiếp theo

Đi hết bảng màn, tắt mạng từng bước, câu báo lỗi, tìm chuỗi cấm, trọn quy trình, so mẫu, làm hỏng thử, trọn bộ hai trình duyệt, chụp ảnh, báo cáo.

## Kết quả lệnh gần nhất

- `npx vitest run`: 1001 bài xanh.
- Chrome và WebKit: `scene`, `scene-review`, `scene-mishaps`, `no-ai`, `edit`, `depth-screens` 101 xanh mỗi bên. `new-scene`, `library`, `settings`: bài mới xanh cả hai.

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
