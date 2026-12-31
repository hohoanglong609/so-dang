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

## Lượt sửa trước khi gộp

### 1. Quay lại Cảnh trên PR #24

**Chưa thấy lỗi do nhánh Địa điểm.** Trên cả `origin/main` (`9cc610a`) và nhánh này (`6fe03e1`), có thể làm mất cú bấm tab Cảnh nếu màn Dáng thay màn cũ giữa lúc nhấn và nhả. Khi ấy app vẫn ở Dáng nên không có nút “Chụp cảnh mới”. Đây là một cách tái hiện cùng triệu chứng trên Chromium. Chưa xác nhận được có đúng nhịp đó trong lần WebKit hết 90 giây trên GitHub hay không.

- `HomeScreen` được nhập trực tiếp. Nút nằm trong phần đầu trang, hiện cả khi chưa đọc xong danh sách. Liên kết mới nằm sau danh sách và liên kết chọn nhanh, cùng đợi `scenes || late`. Các phần tử con không co lại. Không thay CSS của trang Cảnh, thanh tab hay cách mở Cảnh mới.
- Ba màn Địa điểm chỉ tải khi vào đúng đường dẫn. Không đổi `Suspense`, không yêu cầu tải trước khi hiện liên kết. Trong lượt thử Cảnh mới → Cảnh → Dáng → Cảnh trên Vite, không thấy yêu cầu tải các màn, CSS hay dữ liệu Địa điểm. Bản đóng gói có giữ file để dùng khi mất mạng, bài này chạy trên máy chủ phát triển.
- Dùng Playwright trên hai bản với ba cỡ 360 × 780, 390 × 844 và 430 × 932. Sau khi trở về, nút đều ở x = 30, y ≈ 344 px, cao 56 px, rộng lần lượt 300, 330 và 370 px. Liên kết mới bắt đầu ở y ≈ 546 px. Tâm nút nhận đúng cú bấm và mở Cảnh mới cả 6 lần.
- Ghi lại sự kiện cho thấy ở cả 6 lượt, lúc bấm tab Cảnh, đường dẫn đã là `#/dang` nhưng tiêu đề vẫn là Cảnh. Bài ở dòng 1308 tìm tab Cảnh có trên cả hai màn. Thử riêng ở 390 × 844, giữ phản hồi `LibraryScreen.tsx`, nhấn tab Cảnh, cho Dáng tải xong rồi mới nhả. Cả hai bản đều không phát sinh sự kiện bấm Cảnh và vẫn ở `#/dang`. Bấm lại sau khi Dáng đã hiện thì cả hai bản đều mở được Cảnh mới. Giữ nguyên mã ứng dụng, bài e2e và thời hạn.
- Sau `git fetch origin`, lấy riêng nhánh phiếu do máy chỉ theo dõi main, chuyển nhánh, `git pull --ff-only origin phieu/dia-diem` và `npm ci`. Chạy `npx playwright test e2e/new-scene.spec.ts:1293 --repeat-each=20 --workers=1` với Chromium của máy, đạt **20/20** trong 3,8 phút, không chạy lại. Máy thiếu WebKit. Cả `npx playwright install webkit` và tải ảnh Playwright v1.66.1-noble của GitHub CI đều bị chặn HTTP 403. Chưa thử trên iPhone.

### 2. Chữ Đà Lạt

- Đã so toàn bộ file với 32 mã trong thư viện. Thay hai mã trong chữ hiển thị bằng “Gió thổi tóc” ở đạo cụ Đồi chè Cầu Đất và “Nhìn qua vai” ở hướng nhìn DL-9.2. Giữ nguyên danh sách mã dùng để mở dáng. Bài đối chiếu với tài liệu gốc vẫn kiểm từng dòng, thay riêng mã trong ngoặc của tài liệu bằng tên trong thư viện khi so.
- Viết hoa chữ đầu 9 ô vé và 26 ô lưu ý. Hai ô vé mở đầu bằng số nhà “109 Yersin” và “3-5-7 Mai Anh Đào” được giữ nguyên. So từng giá trị với `6fe03e1` xác nhận chỉ thay đúng 37 ô mỗi bản. `cmp` xác nhận hai file giống từng byte.
- `npm test -- tests/places.test.ts` trước khi sửa dữ liệu có 10 bài đạt và cả hai bài mới đỏ, bắt đủ hai mã và 35 chữ thường. Sau khi sửa đạt 12/12. `npm run check` đạt kiểm kiểu, 1.166/1.166 bài trong 49 file và đóng gói.

### Soát cả bộ

- Chạy `npm run e2e -- --workers=2` trên Chromium với chế độ CI của kho. Bài Cảnh mới dòng 1293 và 7 bài Địa điểm đều qua lần đầu. Toàn bộ có 408 bài đạt ngay, 5 bài qua sau khi tự chạy lại, 4 bài còn đỏ và 1 bài chụp ảnh bỏ qua theo cấu hình.
- Bốn bài còn đỏ gồm `library.spec.ts:242` (không còn thấy câu báo khi quay lại), `:938` (đã sang bước 4 hoặc 5 khi chờ bước 3), `new-version.spec.ts:257` (8.111–10.890 ms so với mốc 5.000 ms) và `scene.spec.ts:419` (đã sang bước 3 hoặc 4 khi chờ bước 2). Năm bài tự chạy lại gồm hai trường hợp ở `depth-screens.spec.ts:56` (qua bước 0), `library.spec.ts:766` (ảnh chưa hiện), `scene-review.spec.ts:13` (3.610 ms so với mốc 3.536 ms) và `scene.spec.ts:544` (vẽ thêm khi sang bước).
- Tách cả 9 bài trên, kiểm danh sách bằng `--list` rồi chạy `npm run e2e -- --workers=1 --trace off --test-list <danh-sách-9-bài>`. **9/9 đạt** ngay, không sửa mã, bài e2e hay thời hạn. Đối chiếu tên từng bài trong hai nhật ký với `playwright test --list` có **417 bài khác nhau đạt**. Chỉ `guide-sheet.spec.ts:437` cần bật `CHUP_MAN=1` mới chạy. `git diff --check` sạch.
