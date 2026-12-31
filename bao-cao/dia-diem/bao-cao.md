# Địa điểm Đà Lạt · ba màn

Từ **Cảnh**, chạm **Đi chụp ở đâu? Xem các điểm đẹp** rồi chọn **Đà Lạt**. Gõ `nguyet anh` để thấy Dốc Sương Nguyệt Ánh. Có thể mở thẳng `#/dia-diem/da-lat/doi-che-cau-dat?cong-thuc=DL-1.1`.

## Đã làm

- Ba màn chỉ nạp khi cần. Danh sách theo thứ tự trong dữ liệu, lọc tên không dấu, báo ngoài mùa theo tháng trên máy. Quay lại từ điểm vẫn còn chữ đã tìm.
- Mỗi điểm có giờ nên tới, vé, lưu ý, trang phục, công thức, nguồn và câu chưa xác minh nếu có. Thẻ cho người mới đứng trước, rồi đến thẻ khó. Mỗi thẻ dùng hình và bài minh họa của dáng đầu. Bấm tên cách tạo chiều sâu để xem đúng bài trong thư viện.
- Đã cập nhật SPEC mục 4, 7, 8 và ghi đủ 10 ý ở [Đã tự quyết](../../TASKS.md#đã-tự-quyết). Không đổi JSON, bộ máy vẽ, thư viện hay ba bài thử khóa.
- [Thành phố](ghep/03-thanh-pho.jpg) · [Danh sách](ghep/01-danh-sach.jpg) · [Một điểm](ghep/02-mot-diem.jpg). Mẫu ở bên trái. Màn thật bên phải dùng 29 điểm, giữ đủ lời dặn nên dài hơn mẫu. [Tìm có kết quả](man/04-tim.jpg) · [Không khớp](man/05-khong-khop.jpg) · Thẻ đang mở ở [360](man/02-mot-diem-360.jpg), [390](man/06-mo-the.jpg), [430](man/02-mot-diem-430.jpg).

## Tự quyết

- Thêm nút quay lại ở góc phải màn thành phố để về Cảnh khi app đã cài không có thanh công cụ. Trên danh sách, tách giờ rời trung tâm khỏi giờ đến. Màn một điểm giữ nguyên cả hai. Dòng giờ dài tự xuống hàng như ảnh mẫu.
- Dùng `?cong-thuc=` để giữ một thẻ đang mở. “Xem cách chụp” mở `/dang/<mã>?hinh=chup`, dùng lại đúng `IllustratedShoot` và `illustrate` trong màn một dáng. Không chép ảnh cảnh.
- Theo yêu cầu riêng của phiếu, nguồn mở tab mới với `rel="noopener"`. SPEC mục 11 cảnh báo iPhone có thể từ chối camera khi quay về từ tab mới. Giữ nguyên mục 11.

## Đã chạy

- `git fetch origin`, lấy thêm hai nhánh theo tên do máy chỉ tự lấy main. `git merge --no-edit origin/main` báo đã cập nhật. `npm ci` thành công.
- Viết 7 bài trước mã ở `317ef19`. Khi chưa có màn, bài đầu dừng ở liên kết còn thiếu. Sau khi nối, `npm run e2e -- e2e/places.spec.ts --workers=1 --timeout=30000` đạt 7/7, kể cả mở lại app sau khi máy chủ ngắt mạng, vào điểm chưa từng xem và chạy bài chụp.
- `npm run check` đạt kiểm kiểu, 1.164/1.164 bài trong 49 file và đóng gói. Kiểm tra `dist/sw.js` thấy cả ba màn, kiểu chữ và màu của mục, cùng `da-lat-CkKMRR-_.js` trong 89 file giữ sẵn.
- Dùng Playwright trên bản đóng gói, bấm mở cả 74 công thức tại 29 điểm ở từng bề rộng 360, 390, 430 px, chừa 59 px trên và 34 px dưới. Không thấy tràn ngang hay nút và liên kết thấp hơn 44 px. Dùng `identify` kiểm kích thước 12 ảnh chụp và 3 ảnh ghép.
- Đối chiếu tên bài với `playwright test --list` cho kết quả **417 bài Chromium đạt**, 1 bài chụp ảnh phiếu 3-2 chỉ bật bằng `CHUP_MAN=1` được bỏ qua. Lệnh đầu `npm run e2e -- --workers=2 --retries=1` bị ngắt sau 295 bài đạt. Dùng `npm run e2e -- --workers=1 --test-list <danh-sách-còn-lại> --trace off --retries=1` cho các bài chưa đạt. Thêm 30 bài trước khi máy chủ của phiên cũ ngừng trả lời, rồi 92 bài sau khi Playwright khởi động lại máy chủ. Không đổi mã, thời hạn hay bài thử giữa các lượt.
- Các bài cũ phải thử lại khi chạy hai luồng gồm Đường dẫn vào người và Soi bóng nước (sang bước 1 khi chờ bước 0), hai trường hợp hết chỗ lưu tim (câu báo đã tắt), mở lại bài thư viện (bước 5 thay vì 3) và mở ba ảnh ngoại tuyến (10.285 ms so với mốc 5.000 ms). Đều đạt khi chạy lại. Bảy bài mới đạt cả lần chạy riêng và lần chạy cùng bộ.

## Soát độc lập

Một agent mới đọc mã, đối chiếu kết quả và tự bấm theo mục H bằng kịch bản Playwright riêng. Sau khi trang Cảnh được giữ sẵn, agent tắt mạng, tải lại app, gõ từng chữ tìm điểm, mở dáng rồi quay lại, xem bài minh họa và bài chiều sâu. Đã thử cả đường dẫn mở sẵn, công thức trống dáng, điểm và thành phố không có. Cả 29 điểm ở 360, 390, 430 px đều mở được, không thấy chữ tràn ngang hay nút thấp hơn 44 px. Vòng 1 đạt, không có lỗi cần sửa.

## Chưa thử

Chưa thử WebKit hoặc iPhone thật. Anh cần mở từ màn hình chính, chờ giữ đủ dữ liệu, bật chế độ máy bay rồi đóng và mở lại app, vào một điểm mới, thử bài chụp và vuốt lùi. Khi có mạng, mở nguồn rồi quay lại Kiểm tra máy để thử camera. Chưa kiểm chứng tại chỗ giá, giờ và tình trạng dốc sau sửa.
