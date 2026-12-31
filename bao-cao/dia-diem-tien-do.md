# Địa điểm Đà Lạt · 31/12/2026

## Đã xong

- Đọc nguồn trên nhánh Duet `d3556e6`. So với `origin/main` ở `9cc610a`, nhánh này chỉ thêm `tai-lieu/cong-thuc-da-lat.md`. Ba mẫu trên nhánh thiết kế chỉ dùng để đọc.
- Chép 29 điểm, 74 công thức, nguồn và các ghi chú chưa xác minh. Hai bản ở `mau/dia-diem/` và `src/data/dia-diem/` khớp từng byte. Không thêm ảnh.
- Thêm khuôn Zod, `cities()` và `loadCity(id)`. Thành phố được nạp riêng khi cần. Thiếu file, sai dữ liệu hoặc lệch danh sách thì trả `null`. Câu báo cho màn sau là “Chưa mở được dữ liệu Đà Lạt”.
- Đối chiếu riêng DL-1.2, DL-17.2 và DL-24.2, khớp tên và từng dòng chỗ đứng, chỗ đặt máy, hướng nhìn, chuyển động, lỗi hay gặp. Bài thử so chữ cả 74 công thức.
- Một vòng soát độc lập, không phát hiện lỗi. Agent soát đã kiểm lại 29 điểm, 74 công thức và chạy 10 bài mới.

## Chỗ tự quyết

- Giữ số thứ tự 30 theo bảng gốc. Tên theo tiêu đề mục. Giờ nên tới theo bảng, thông tin chi tiết để ở vé và lưu ý. Ngày gom là 25/12/2026.
- DL-1.4 ghi “như trên”, theo cách một ở dòng Chỗ đặt máy nên dùng `3x`, `nen_xa`. DL-22.2 đặt sát mặt nước nên dùng `ngang_goi`. DL-20.1 và DL-24.2 để trống danh sách dáng theo phiếu.
- Hồ Tuyền Lâm có mùa sương tháng 12, 1, 2 theo phần Giờ. Hai bài ở Trường Đại học Đà Lạt chụp dưới thông nên chọn `rung` và `thien_nhien`.

## Kết quả lệnh

- `npm ci` thành công, không đổi thư viện hay file khóa.
- `npm test -- tests/places.test.ts` đỏ cả 10 bài khi chưa có mã và JSON (commit `7f413dc`), sau đó xanh cả 10.
- `npm run check` đạt kiểm kiểu, 1.164/1.164 bài trong 49 file và đóng gói. Lần đầu bài kéo người ở `tests/dat-cho.test.ts:151` quá 60 giây khi chạy cùng Chromium. Chia CPU cho hai lệnh rồi chạy lại nguyên bộ, giữ nguyên mã, bài thử và thời hạn.
- Đóng gói thử riêng `src/data/places.ts` bằng Vite trong bộ nhớ, xác nhận file Đà Lạt được tách riêng và nạp động.
- `npm run e2e -- --workers=2` trên Chromium của máy cloud đạt 407 bài lần đầu. Ba bài cũ cần chạy lại với `--workers=1` đều đạt, tổng cộng 410 bài. Một bài chụp màn phiếu 3-2 chỉ chạy khi bật `CHUP_MAN=1` nên được bỏ qua.
- Ba bài chạy lại là `library.spec.ts:242` (quay lại sau khi đã qua mốc đọc thông báo), `library.spec.ts:938` (thấy bước 4 thay vì 3) và `new-version.spec.ts:257` (6.352 ms so với mốc 5.000 ms). Vite còn giữ khóa của tiến trình đã kết thúc nên đã dọn khóa tạm rồi chạy đúng ba bài trên. Không sửa các màn hay bài thử cũ.

## Đang dở và bước tiếp

Không còn phần dữ liệu đang dở. Bước tiếp là nối màn Địa điểm với `cities()` và `loadCity(id)`, rồi thử trên iPhone thật. Chưa thử WebKit hoặc iPhone thật. Chưa gộp vào nhánh chính.

## Ba màn Địa điểm

- Kho sạch. Đã lấy hai nhánh phiếu và thiết kế theo tên vì origin chỉ tự lấy main. `git merge --no-edit origin/main` báo đã cập nhật, `npm ci` thành công.
- Đã viết 7 bài trong `e2e/places.spec.ts`. Chạy dừng ở lỗi đầu, chưa có liên kết từ Cảnh như dự kiến. Bước tiếp là thêm màn thành phố, danh sách và chi tiết.

- Đã nối từ Cảnh tới thành phố và 29 điểm, dùng lại hàm tách chữ không dấu và 10 SVG của nhánh thiết kế. Kiểm kiểu và 10 bài dữ liệu đạt. Bấm trên Chromium 390 × 844 thấy 29 dòng, tìm “nguyet anh” ra đúng một điểm, tìm không có thì hiện câu báo. Thêm nút về Cảnh để thoát được trong app đã cài. Bước tiếp là màn chi tiết.

- Đã nối màn một điểm, mở thẻ theo đường dẫn, xem dáng, cách chụp và chiều sâu qua các màn thư viện có sẵn. Kiểm kiểu và cả 7 bài Chromium của Địa điểm đạt, kể cả 29 điểm và mở ngoại tuyến từ bản đóng gói. Tiếp theo là ghi SPEC, kiểm toàn bộ và so ảnh.

- SPEC chỉ thay đổi mục 4, 7, 8 theo phiếu. Đã đối chiếu ba đường dẫn và ghi rõ trường `scene` dành cho sau này. `git diff --check` đạt. Đang kiểm toàn bộ.

- `npm run check` đạt 1.164/1.164 bài trong 49 file, kiểm kiểu và đóng gói thành công. Đã thấy ba màn, CSS và file Đà Lạt trong 89 mục giữ sẵn của `dist/sw.js`. Đã nhìn ba ảnh ghép, ô tìm và thẻ ở ba cỡ. Nội dung bản thật dài hơn mẫu. Chụp 12 JPEG và ghép 3 cặp. Đang chạy cả bộ e2e và đo tràn chữ. Tiếp theo là soát độc lập.

- Đã kiểm 74 thẻ × 3 cỡ, không thấy tràn ngang hay vùng bấm thấp hơn 44 px. Ghi TASKS và báo cáo. Cả bộ Chromium đang chạy với 2 luồng. Bài cũ “Soi bóng nước” qua bước 1 trước khi đo bước 0, cần chạy riêng với 1 luồng sau khi cả bộ kết thúc, rồi mới giao soát.

## Hoàn thành ba màn

- Đã đối chiếu tên từng bài với danh sách 418 bài Chromium. Phiên bị ngắt, chạy tiếp các bài còn lại bằng một luồng. Tổng 295 + 30 + 92 = 417 bài khác nhau đạt, một bài chụp ảnh của 3-2 bỏ qua theo cấu hình. Không còn bài đỏ. Chi tiết các lần chạy lại trong [báo cáo](dia-diem/bao-cao.md).
- Agent mới tự bấm đủ H trên bản đóng gói khi ngắt mạng, kiểm lại 29 điểm ở ba cỡ. Đạt vòng 1. Đã ghi TASKS, trạng thái chờ soát. Chưa thử WebKit và iPhone thật. Chưa mở yêu cầu gộp, chưa gộp. Bước tiếp là Anh thử trên máy thật theo báo cáo.

## Lượt sửa trước khi gộp

- PR #24, quay lại Cảnh đạt 20/20 trên Chromium. Thử riêng làm mất cú bấm khi đổi màn trên cả main và nhánh phiếu. Chưa có bằng chứng do Địa điểm. WebKit bị chặn tải. Bước tiếp là kiểm chữ Đà Lạt và chạy cả bộ.
- Đã sửa 37 ô ở cả hai bản, hai bài mới đỏ rồi xanh. `npm run check` đạt 1.166 bài và đóng gói. Đang chạy toàn bộ e2e Chromium. Tiếp theo là soát kết quả và ghi báo cáo.
- Đối chiếu 417 bài Chromium đạt sau khi chạy riêng 9 bài, một bài chụp ảnh bỏ qua theo cấu hình. Đã tự soát và ghi [báo cáo](dia-diem/bao-cao.md#lượt-sửa-trước-khi-gộp). PR #24 chờ soát, chưa gộp.
