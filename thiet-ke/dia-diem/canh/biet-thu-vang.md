# Biệt thự vàng (Đà Lạt, ~15h30)

Cảnh biệt thự kiểu Pháp cũ gộp tinh thần Dinh Tỉnh trưởng và biệt thự đường Cô Giang thành một ngôi nhà mới, máy ngang hông đứng trên lối đất trước nhà. Không có người, không chữ, không biển hiệu, không logo, không mặt đồng hồ.

- File ảnh: `biet-thu-vang.jpg` (`1200 × 1600` px, JPEG, `332.7 KB` / `340,729` bytes)
- Công cụ tạo ảnh: `generate_image` (model `gemini-nano-banana-3`, gốc `864 × 1152`, phóng lên `1200 × 1600` và nâng nhẹ sáng bằng gamma `1.32` cùng độ bão hòa `1.06`)
- Độ sáng trung bình đo được: **`126.64`** theo thang xám `L` (và `122.46` theo trung bình `(R+G+B)/3`; ảnh mẫu `public/canh-mau/pho-1.jpg` là `L = 128.09` và `(R+G+B)/3 = 120.14`; ảnh gốc trước khi nâng sáng là `L = 106.42`)

## Ba chỗ đặt người (ước tính cho người cao ~1.65 m)

1. **Gần (~3.5 m, lối đất cạnh hàng rào trắng):** chân `(230, 1365)` px, cao ước chừng `450` px — Nền đất phẳng rõ và ngay cạnh hàng rào gỗ trắng đón nắng xiên, tách hẳn sang trái so với cầu thang và giữ được cả dáng người toàn thân.
2. **Vừa (~7 m, cầu thang ngoài, hai chân hai bậc):** chân trước `(665, 1072)` px trên bậc 3 (chân sau `(695, 1034)` px trên bậc 4), cao ước chừng `245` px — Hai bậc đá phẳng phủ rêu xanh rõ nét, nằm lệch phải so với chỗ 1 và tách khỏi tường bên phải, hợp đứng bước hờ trên cầu thang.
3. **Xa (~11–12 m, tựa tường vàng cạnh cửa sổ xanh):** chân `(842, 910)` px, cao ước chừng `155` px — Nền hiên đá phẳng ở chân tường vàng hiện rõ hoàn toàn ngay giữa cửa đi và cửa sổ chớp xanh trên mặt hông biệt thự, có nắng chiều đổ bóng xiên.

## Kiểm tra cỡ người theo vật biết trước

- **Chỗ 1 vs hàng rào trắng (~0.90–1.00 m):** tại `x = 230`, hàng rào phía sau chân người cao `205` px (`y = 1065 → 1270`). Tính theo người đứng sát hàng rào: `205 × (1.65 / 0.95) ≈ 356` px; phóng theo phối cảnh mặt đất từ `y = 1270` ra `y = 1365` (đường chân trời quanh `y ≈ 870–900`, hệ số `~1.25`) được `~445` px → chọn `450` px (lệch ~1%).
- **Chỗ 2 vs bậc thang đá (~0.17–0.18 m/bậc):** tại bậc 3 (`y = 1063 → 1102`), một bậc cao `~26` px (`y = 1076 → 1102`). Tính ra người `1.65` m cao `26 × (1.65 / 0.175) ≈ 245` px (trong khoảng `238–252` px với bậc `0.17–0.18` m) → chọn `245` px (lệch ~0–3%).
- **Chỗ 3 vs cửa đi và cửa sổ xanh:** cửa đi chớp xanh ngay bên trái (`x ≈ 800`) cao `215` px (`y = 700 → 915`, giả định ~`2.15–2.20` m) suy ra người `1.65` m cao `~161–165` px; mép trên cửa sổ xanh ngay bên phải (`x ≈ 865`) cách nền hiên `183` px (`y = 725 → 908`, giả định ~`2.05–2.10` m) suy ra người `1.65` m cao `~144–147` px → đứng giữa hai cửa ở `(842, 910)` chọn `155` px (lệch < 6% so với cả hai).

## Ghi chú chưa chắc

- Lần gọi tạo ảnh thứ hai để thử bản sáng tự nhiên hơn và tách ngang chỗ 3 xa hơn nữa đã bị hết lượt (`quota exceeded` trên `gemini-nano-banana-3`), nên dừng ngay không thử cách khác và dùng ảnh lần đầu đã tạo thành công.
- Chỗ 3 nằm trên mặt tường hông nhìn chéo ở đầu cầu thang: nền đá chân tường thấy rõ nhưng góc nhìn hơi xiên và khoảng cách ngang giữa chỗ 2 và chỗ 3 gần hơn so với khoảng giữa chỗ 1 và chỗ 2.
