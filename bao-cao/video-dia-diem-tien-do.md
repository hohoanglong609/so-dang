# Video góc chụp Đà Lạt, phần 1

Ngày 01/01/2027. Nhánh `phieu/video-dia-diem` từ `58fd39f`.

## Thử trước khi tạo nhánh

[Clip của @qingindalat](https://www.tiktok.com/@qingindalat/video/7723819403917200648) phát trong trình duyệt Firecrawl mới, chưa đăng nhập, bộ đếm tăng từ 3,87 lên 7,37 giây. Chromium trên máy cloud gặp ERR_TUNNEL_CONNECTION_FAILED. Khi TikTok hiện hộp đăng nhập, mở lại liên kết vẫn xem được mà không cần tài khoản.

Ở 0:12 thấy cây thông cao tách hai thân sau người đứng trên mũi cỏ, bên phải là nụ atisô xanh sọc ở quảng trường Lâm Viên bên kia hồ. Ở 0:07 thấy cả đường cong bờ cỏ và cành thông vươn ngang mặt nước. Đây là góc riêng của hồ Xuân Hương. Xem khung hình trong bộ nhớ, không lưu vào kho.

## Nhật ký

- Kho sạch, `git fetch origin` cập nhật main tới 58fd39f. Chưa có nhánh phiếu trên origin. Tạo nhánh, đẩy và chạy `npm ci` thành công.
- `npm test -- tests/video-mau.test.ts` đỏ vì chưa có video-mau/da-lat.json. Tiếp theo viết khuôn và chọn clip cho 26 công thức.
- Đã viết ba khuôn Zod và các hàm đọc tệp theo thành phố, công thức, góc riêng. Chưa có tệp dữ liệu nên bài thử độ phủ còn đỏ.
- Đã xem cả 9 TikTok Anh gửi. Clip của @qingindalat qua phép thử ban đầu. Khi tuyển theo mục D, oEmbed trả đúng mã và iframe nhưng thiếu tiêu đề và tài khoản, trình phát nhúng trả 42901. Để ngoài dữ liệu nếu chưa đối chiếu được. Hai clip dốc cũ thiếu bậc mới. [Ảnh Thanh Niên sau sửa](https://thanhnien.vn/con-doc-view-trieu-do-noi-tieng-da-lat-thay-doi-the-nao-sau-6-thang-185261205171718844.htm) cho thấy các bậc đỏ vòng cung có dải cây thấp và cầu thang gỗ sẫm cạnh lối dốc.
- DỞ: đang xem thêm YouTube và tìm trên Facebook. Đã thấy cảnh tựa cửa toa gỗ ở ga. Tiếp theo ghi video đã xác minh và lý do còn thiếu cho từng công thức, chạy kiểm tra và nhờ soát độc lập.
