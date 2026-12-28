# Cầu bộ hành bên hông chợ Đà Lạt — buổi tối (cau-cho-dem.jpg)

- Kích thước: `1200 x 1600` px (JPEG dọc), dung lượng `345,1 KB` (`345.123` byte).
- Công cụ tạo ảnh: `generate_image` (tạo ảnh mới từ mô tả, rồi chỉnh lại bằng `generate_image` dùng ảnh gốc làm tham chiếu để bổ sung đủ hàng đèn cầu tròn hai bên và làm tối bầu trời về khoảng 19h30).
- Độ sáng trung bình đo được: **`84,7 / 255`** (đo trên file JPEG cuối bằng Pillow theo công thức độ sáng xám `0.299R + 0.587G + 0.114B`, nằm trong khoảng 60–100; tham khảo `public/canh-mau/pho-1.jpg` là `128,1 / 255`).

## 3 chỗ đặt người

- Gần (~3 m): chân `(900, 1420)`, cao khoảng `420 px` — Mặt cầu bê tông phẳng lệch phải phía lan can phải và gần cột đèn tròn đầu tiên, đủ sáng và tạo điểm tựa rõ ở tiền cảnh.
- Vừa (~7 m): chân `(520, 1060)`, cao khoảng `240 px` — Khoảng giữa mặt cầu xám rộng thoáng (lệch nhẹ sang trái để tách rõ khỏi chỗ gần bên phải và chỗ xa), đủ chỗ cho ba người đi hàng ngang và được chiếu sáng đều bởi cả hai hàng đèn cầu.
- Xa (cuối cầu): chân `(605, 768)`, cao khoảng `55 px` — Nền bê tông phẳng ngay trước dãy sạp thấp sáng đèn vàng ở cuối cầu, ánh sáng ấm rất rõ giúp tách chủ thể khỏi mái chợ và dãy nhà phía sau.

Kiểm tra theo bề rộng mặt cầu (từ mép trong chân lan can trái đến phải; mục tiêu ≈ `0,35 × bề rộng`):
- Hàng `y = 1420`: bề rộng kéo dài theo phối cảnh ≈ `1239 px` (`x ≈ -15` đến `1225`), `0,35 × 1239 ≈ 434 px` → `420 px` lệch `-3,2%` (đạt).
- Hàng `y = 1060`: bề rộng đo được ≈ `629 px` (`x ≈ 288` đến `917`), `0,35 × 629 ≈ 220 px` → `240 px` lệch `+9,0%` (đạt).
- Hàng `y = 768`: bề rộng đo được ≈ `134 px` (`x ≈ 533` đến `667`), `0,35 × 134 ≈ 47 px` → `55 px` lệch `+17,3%` (đạt, trong ngưỡng 20%).

## Ghi chú kiểm tra

- Đã rà kỹ toàn cảnh và vùng phóng to: không thấy người (kể cả đám đông xa, trong sạp hay trên đường xe máy bên dưới), không thấy chữ, biển hiệu, logo hay mặt đồng hồ.
- Chi tiết tự thêm đã có trong ảnh: dãy sạp thấp sáng đèn vàng ở cuối cầu và cầu thang nhỏ có treo đèn lồng đỏ ở bên phải cầu.
- Hai bên cầu đều có lan can và hàng cột đèn tròn trắng xếp đều, phía bên trái nhìn xuống đường có xe máy đậu và sạp thấp.
- Ghi chú nhỏ: ở rất xa sát mép dưới mái chợ bên phải có một trụ tối nhỏ không thấy quả cầu đèn (lẫn vào phần hiên tối của chợ), và phần bầu trời lúc ~19h30 có sắc xanh chạng vạng nhẹ (`luma ≈ 117`) chứ chưa tối đen hoàn toàn.
