# Video góc chụp Đà Lạt, phần 1

Ngày 01/01/2027. Nhánh `phieu/video-dia-diem` từ `58fd39f`.

## Thử trước khi tạo nhánh

[Clip của @qingindalat](https://www.tiktok.com/@qingindalat/video/7723819403917200648) phát trong trình duyệt Firecrawl mới, chưa đăng nhập, bộ đếm tăng từ 3,87 lên 7,37 giây. Chromium trên máy cloud gặp ERR_TUNNEL_CONNECTION_FAILED. Khi TikTok hiện hộp đăng nhập, mở lại liên kết vẫn xem được mà không cần tài khoản.

Ở 0:12 thấy cây thông cao tách hai thân sau người đứng trên mũi cỏ, bên phải là nụ atisô xanh sọc ở quảng trường Lâm Viên bên kia hồ. Ở 0:07 thấy cả đường cong bờ cỏ và cành thông vươn ngang mặt nước. Đây là góc riêng của hồ Xuân Hương. Xem khung hình trong bộ nhớ, không lưu vào kho.

## Nhật ký

- Kho sạch, `git fetch origin` cập nhật main tới 58fd39f. Chưa có nhánh phiếu trên origin. Tạo nhánh, đẩy và chạy `npm ci` thành công.
- `npm test -- tests/video-mau.test.ts` đỏ vì chưa có video-mau/da-lat.json. Tiếp theo viết khuôn và chọn clip cho 26 công thức.
