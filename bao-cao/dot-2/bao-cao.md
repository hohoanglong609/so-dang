# Báo cáo đợt 2: trọn quy trình trên iPhone

Mỗi phiếu một mục. Ảnh màn ở `man/`, 390 × 844, chỉ dùng cảnh mẫu. Ảnh đặt cạnh mẫu ở `ghep/`.

## Phiếu 2-0: chạy thử đường cloud

Phiếu: `viec/2-0.md`. Làm ngày 24/12/2026, trên cloud.

### Đã làm

- Tấm ảnh của cảnh không mở được thì câu "Không mở được tấm ảnh này. Chọn chỗ ở tấm khác." đứng giữa khung ảnh, ở Chọn chỗ và Cách chụp. Đo lúc vừa mở Chọn chỗ ở 390 × 844: trước kia câu nằm từ điểm 856 tới 907, dưới mép màn hình; nay từ 202 tới 253. Ở 360 × 780 và 430 × 932 câu cũng nằm trọn trong khung.
- Bài thử mới "tấm ảnh hỏng: câu báo nằm trong khung ảnh, vừa mở là thấy, ở cả ba cỡ máy" trong `e2e/scene-review.spec.ts`. Chạy trên mã cũ thì đỏ, trên mã mới thì xanh.
- Câu ghi chú trong `src/ui/late-fonts.ts` nay ghi đúng: phông hỏng một lần thì gọi lại vẫn nhận lỗi cũ, tải lại trang mới hết. Mã giữ nguyên. Đã thử bằng chính `loadFonts` trên Chrome 159: có mạng lại rồi gọi thêm hai lần vẫn lỗi, không hỏi mạng lần nào; tải lại trang thì được.

### Soát chéo

Một agent chưa viết phần này đọc lại mã và tự bấm thử trên Chrome: bốn cỡ máy, thêm ba cỡ đặt như app đã cài, bấm nhanh qua lại giữa tấm hỏng và tấm lành, xem hết hai bài của cảnh mẫu. Không tìm thấy lỗi trong phần app của phiếu. Có ba điểm nhẹ:

- Bài thử mới chưa bắt được trường hợp câu báo lóe lên lúc ảnh lành đang mở. Đã thêm đoạn giữ ảnh lành chưa cho mở rồi đòi không có câu báo. Cố ý làm sai mã ở Chọn chỗ, rồi ở Cách chụp: lần nào bài cũng đỏ.
- `TASKS.md` chưa ghi chỗ tự quyết, nhật ký, trạng thái. Đã ghi.
- Một lỗi có từ trước, xem mục dưới.

### Lỗi có từ trước, ngoài phiếu, chưa sửa

Cảnh năm tấm, tấm 2 hỏng: mở chỗ 1, bấm thẻ 2, đợi thẻ 3, 4, 5 có hình rồi bấm lại thẻ 1. Có lúc app vẽ một tấm ảnh đã đóng, bảng điều khiển báo "The image source is detached", rồi hình tự vẽ lại đúng. Lặp 10 lần trên Chrome: mã cũ gặp 7 lần, mã mới 9 lần, lần nào hình cuối cùng cũng đúng.

Nguyên nhân: lúc xem tấm hỏng, `photo` trong `src/app/screens/SceneScreen.tsx` vẫn nhớ tấm xem trước đó, còn kho ảnh trong `src/data/overview.ts` chỉ giữ ba tấm nên đã đóng tấm ấy. Hướng sửa, chưa thử: mở tấm mới không được thì bỏ luôn tấm đang nhớ.

### Chỗ tự quyết

- Ở Tạo dáng khung trên cùng là người mẫu, không phải tấm ảnh, và bài vẫn xem được. Câu báo ở đó nằm dưới bài như cũ, phải cuộn mới thấy.
- Phiếu ghi `xong` ngay trong yêu cầu gộp của nó, để gộp xong là bảng trên nhánh chính đúng luôn.

### So với mẫu

Chưa có mẫu cho lúc ảnh hỏng, nên `ghep/2-0-anh-hong.jpg` đặt cạnh mẫu `05-chon-cho.jpg`. Ba nút chuyển hình, dải thẻ, hai nút chỉnh, tên dáng nằm đúng chỗ như mẫu. Khung ảnh nền tối, chữ trắng, cùng màu với nền chữ của dòng nhắc trong mẫu. Hai thẻ thuộc tấm hỏng để trống và hai nút chỉnh mờ đi, như ở đợt 1.

### Lệnh đã chạy

| Lệnh | Kết quả |
| --- | --- |
| `npm run check` | xanh, 456 test trong 17 file |
| `npm run e2e` trên máy cloud, Chrome 159 | xanh, 96 trên 96. Chia ba phần chạy cùng lúc, 4,1 phút |
| Bản đã đóng gói (`dist/`), đặt ở thư mục con `/so-dang/` như trên trang web: từ trang đầu bấm "Xem thử với cảnh mẫu", để hai bài tự chạy hết | tới bước cuối cả hai bài, "Tôi chụp xong rồi" đưa về Chọn chỗ và có dấu đã chụp, bảng điều khiển không có lỗi |
| GitHub, yêu cầu gộp số 8 | kiểm kiểu, test, build xanh. Bấm thử trên Chrome 96 trên 96, trên WebKit 96 trên 96. Sau lần đó chỉ thêm một đoạn vào bài thử và viết báo cáo |

### Chưa thử được

iPhone thật.
