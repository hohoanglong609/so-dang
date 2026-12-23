# Soát SPEC mục 5, phần "Ba hình"

Người soát chưa viết dòng mã nào của phần này. Chỉ đọc và bấm thử, không sửa mã, test, SPEC, phiếu.
Trạng thái: XONG.

Đã bấm thử trên Chromium 390 x 844, thêm 360 và 430. Dùng WebKit cho việc đổi thẻ, số trên hình và cảnh báo đứng gần. Đi đủ ba hình của cả 5 chỗ, nhìn ảnh từng bước, đặt chỗ 3 cạnh mẫu 05, 06, 07, 08. Chưa thử trên iPhone thật. Lúc đo có một agent khác cũng chạy trình duyệt trên máy này, nên số mili giây chỉ để tham khảo.

## Lỗi

Không có lỗi nặng.

### 1. Vừa. Máy chậm thì mỗi bước của bài kéo dài hơn `holdMs`

- SPEC: "đủ `holdMs` thì qua bước sau", và "nhịp phải y như trang đó".
- Mã: `src/ui/use-lesson.ts:6` và `:51`. Mỗi khung hình chỉ cộng tối đa 120 ms, phần khựng lâu hơn bị bỏ. Trang mẫu tính bằng giờ thật (`mau/trang-mau/app.js:172`, `:187`).
- Gặp lại: mở chỗ 4, làm chậm CPU 4 lần, bấm Tạo dáng, đo giờ từng bước.
- Thấy: năm bước đầu 5274, 4233, 3683, 3977, 3797 ms. Đáng ra: 3429, 2179, 2286, 2357, 2607 ms. Chậm 2 lần thì bước 1 (Chỗ) là 2711 ms thay vì 2179.
- Phần dư khớp phần bị bỏ: chậm 2 lần, bước 1 bị bỏ 530 ms, 2179 + 530 = 2709. Trang mẫu cùng mức chậm không dồn thêm giờ kiểu này.
- CPU thường thì lệch dưới 0,1 giây. Bài Cách chụp chỉ lệch ở hai bước đầu. iPhone thật chưa đo.
- Đã gặp lại thật trên Chromium.

### 2. Vừa. Bấm "Đổi dáng" ở màn 430 x 932 thì không thấy gì hiện ra

- SPEC: "Đổi dáng" mở dải hình nhỏ các dáng cùng số người.
- Mã: `src/app/screens/SceneScreen.tsx:336`. Dải hình mở ở dưới nút, không cuộn tới.
- Gặp lại: màn 430 x 932, chỗ 1, cuộn vừa đủ thấy nút, bấm "Đổi dáng".
- Thấy: dải hình nằm từ 942 tới 1076, ngoài màn hình hoàn toàn. Ở 390 x 844 chỉ ló 70 px trên 134, ở 360 x 780 cũng ló 70 px.
- Đáng ra: bấm xong phải thấy dải hình.
- Đã gặp lại thật trên Chromium.

### 3. Nhẹ. Mở thẳng chỗ 2 hoặc chỗ 4 thì số trên đầu sai trong chốc lát

- SPEC: "Số thứ tự đếm chung cho cả cảnh".
- Mã: `src/ui/edit/SpotBoard.tsx:35-37`. Người ở chỗ đầu tấm chưa dựng xong thì bị bỏ khỏi danh sách, mà số vẫn đếm từ `firstNumber`.
- Gặp lại: tab mới, mở `/#/canh/mau?cho=2&hinh=canh`, hoặc `cho=4`.
- Thấy: người của chỗ 2 mang số "1", người của chỗ 4 mang số "3", khoảng 0,2 tới 0,4 giây rồi mới đúng.
- Đã gặp lại thật: Chromium 6 trên 6 lần, WebKit 1 trên 6 lần. Vào từ chỗ 1 rồi chạm thẻ thì số đúng ngay.

### 4. Nhẹ. Mở thẳng bài thì nút cuối bài hiện sớm ở giữa màn rồi nhảy xuống

- SPEC: "Cuối bài Tạo dáng có nút...", và nút "Tôi chụp xong rồi" nằm dưới danh sách bước.
- Mã: `src/app/screens/SceneScreen.tsx:389-396`. Chưa soạn xong bài mà đã vẽ nút.
- Gặp lại: tab mới, mở `/#/canh/mau?cho=3&hinh=chup` hoặc `hinh=dang`.
- Thấy: khoảng 0,7 giây đầu nút nằm ngay dưới ba nút hình, ở 532 px. Rồi nhảy xuống 1260 px (Cách chụp) hoặc 1013 px (Tạo dáng). Chạm nhầm lúc đó là đánh dấu đã chụp.
- Đáng ra: nút chỉ hiện cùng bài.
- Đã gặp lại thật trên Chromium. Phần chạm nhầm chỉ suy từ mã, chưa bấm.

### 5. Nhẹ. Dáng "Nghiêng mặt về phía sáng" có câu nhắc mà không có đồ vẽ mờ

- SPEC: món đồ được vẽ mờ trong ảnh, kèm câu "Dáng này cần...".
- Mã: câu nhắc lấy từ `props` (`src/core/scene-text.ts`, `neededProp`). Hình lấy từ bộ máy, dáng này ghi `do: 'khong'`. Gốc nằm ở `src/ve/may`, phần khóa.
- Gặp lại: chỗ 1, "Đổi dáng", chọn dáng `nghieng-mat-phia-sang`.
- Thấy: có câu "Dáng này cần cửa sổ. Kéo người tới đúng chỗ có cửa sổ." nhưng ảnh không có cửa sổ mờ. 11 dáng cần đồ còn lại đều có đủ hình và câu.
- Đã gặp lại thật trên Chromium.

## Nghi, chưa chắc, cần người quyết

- Chỗ 5, Cách chụp: bước 1 nói "Tiến 2 bước", bảng Đứng ngay dưới lại nói "Lùi ra hết sân, quay thẳng vào nhà". App hiện đúng dữ liệu, hai câu trái nhau nằm ở `camera` trong `src/data/sample-scene.ts:44`.
- Trang mẫu có lời nhắc "Kéo ngang để xoay" ở Tạo dáng (`mau/trang-mau/app.js:122`). App không có. Màn mẫu 06 và SPEC cũng không nhắc tới.
- Chỗ có `doubtful`: chỉnh xong ở Chỉnh dáng hoặc Chỉnh cách chụp thì câu "Cỡ người chỗ này có thể chưa đúng" vẫn còn. SPEC viết "Người dùng đã chỉnh thì bỏ dấu này". `TASKS.md:65` chỉ nói kéo, chụm, phím mũi tên thì bỏ, chưa nói hai màn này.

## Bảng từng dòng SPEC

"Mã" nghĩa là chỉ đọc mã, chưa đo bằng trình duyệt.

| # | Dòng SPEC | Kết quả | Ghi chú |
|---|---|---|---|
| 1 | Một canvas trên cùng, dưới là nút chuyển ba hình | đúng | |
| 2 | Cỡ canvas theo độ nét, tối đa 3 lần và 1300 | đúng | đo 720, 780, 860 ở độ nét 2; mức trần: mã |
| 3 | Chọn chỗ dùng `SpotBoard` | đúng | |
| 4 | Vẽ tấm có chỗ đang chọn và các chỗ khác trên tấm | đúng | đủ 5 chỗ |
| 5 | Số thứ tự đếm chung | **sai** | lỗi 3, chỉ lúc mở thẳng |
| 6 | Chọn thẻ thuộc tấm khác thì đổi ảnh | đúng | Chromium và WebKit |
| 7 | Kéo quá 6 px mới tính là kéo | đúng | 4 px không dời, 8 px dời, đủ 5 chỗ |
| 8 | Người to nhỏ theo xa gần | đúng | |
| 9 | Chụm hai ngón đổi cỡ | đúng | chụm 1,4 lần ra 1,4 lần |
| 10 | Đang kéo vẽ nháp, thả tay vẽ kỹ rồi lưu | đúng | phần lưu đã thử; nháp và kỹ: mã |
| 11 | Chạm người chưa chọn thì chọn | đúng | chỗ 1 tới 4 |
| 12 | Chạm người đang chọn mở Chỉnh dáng | đúng | |
| 13 | Chạm khung vàng chỗ không có người mở Chỉnh cách chụp | đúng | chỗ 1, 3, 5; chỗ 2 và 4 điểm thử rơi trúng người nên mở Chỉnh dáng |
| 14 | Mũi tên 0,02 và 0,012, Enter mở Chỉnh dáng | đúng | |
| 15 | Dòng nhắc tự ẩn và không hiện lại | đúng | kéo, phím, chụm, chỉnh, tải lại |
| 16 | Thứ tự dưới dải thẻ | đúng | đủ 5 chỗ |
| 17 | Câu `why` | đúng | đủ 5 chỗ |
| 18 | "Đổi dáng" mở dải dáng cùng số người | **sai** | lỗi 2; số dáng đúng: 21, 6, 5 |
| 19 | "Lật người" | đúng | |
| 20 | Chữ ", đã chỉnh" sau tên dáng | đúng | "Lưu dáng này" thuộc đợt 3 |
| 21 | Dáng cần đồ: vẽ mờ kèm câu | **sai** | lỗi 5, một dáng trên 12 |
| 22 | Tên đồ: ghế, bức tường, bậc thềm, cửa sổ, lan can | đúng | |
| 23 | Câu `doubtful`, chỉnh rồi thì bỏ | đúng | kéo thì bỏ; xem mục nghi |
| 24 | Mở bài tự chạy từ bước 0, hết bài thì dừng | đúng | đủ 5 chỗ, hai bài |
| 25 | Chạy `seconds`, đứng yên, đủ `holdMs` qua bước | **sai** | lỗi 1, chỉ khi máy chậm |
| 26 | Nút tròn ba trạng thái | đúng | |
| 27 | Chạm một phần ba trái lùi, còn lại tới | đúng | 0,32 lùi, 0,35 tới |
| 28 | Giữ tay đứng, nhả chạy tiếp | đúng | giữ 4 giây |
| 29 | Vuốt quá 40 px đổi bước | đúng | 39 không, 41 có |
| 30 | Xoay 0,6 và 0,35 độ mỗi px, xoay thì dừng | đúng | 100 px ra 35 độ, 50 px ra 30 độ |
| 31 | Chạm vạch hoặc dòng thì nhảy tới bước | đúng | |
| 32 | Hình đứng yên thì gọi `prepare` | đúng | mã |
| 33 | Bị che, tab ẩn, cuộn khuất thì đồng hồ đứng | đúng | |
| 34 | Giảm chuyển động | đúng | không tự chạy; hiện hình cuối: mã |
| 35 | Nhiều người: mỗi người một câu, chấm đúng ba màu | đúng | thử cảnh 2 và 3 người |
| 36 | Liên kết cạnh tên bài | đúng | |
| 37 | Chỉnh xong thì bài chạy lại từ đầu theo bản mới | đúng | |
| 38 | "Đưa máy cho người chụp" mở Cách chụp | **sai** | mở đúng; lỗi 4 về chỗ hiện nút |
| 39 | Bảng Đứng, Sáng, Dọn | đúng | đủ 5 chỗ; xem mục nghi về chỗ 5 |
| 40 | "Đặt người ở", soạn lại, nhảy tới bước canh cột | đúng | đủ 5 chỗ, ba vị trí; chỗ 3 Trái đã biết |
| 41 | Dòng nhỏ về lưới | đúng | |
| 42 | Nút "Tôi chụp xong rồi" | **sai** | có đủ; lỗi 4 về chỗ hiện nút |
| 43 | Cảnh báo `tooClose` màu đỏ | đúng | Chromium và WebKit |
| 44 | Cảnh báo `outside` màu đỏ | đúng | chỗ 1, bên Phải |
| 45 | `safety` của dáng tựa lan can | đúng | cả hai dáng |
| 46 | Năm câu hướng sáng | đúng | nguyên văn |
| 47 | Nút cao ít nhất 44 px, rộng 360 tới 430 không tràn | đúng | vạch tiến độ cao 28, vùng chạm nới rộng: mã và test có sẵn |
| 48 | Chữ ngắn, không dấu chấm than | đúng | |
| 49 | Phần người mẫu không có "trái", "phải" | đúng | 32 dáng |
| 50 | "Xem thử với cảnh mẫu" mở cảnh, đi được trọn | đúng | |
| 51 | Chạy trên iPhone thật | chưa thử được | cần máy của Long |

Ngoài SPEC: `e2e/scene.spec.ts:13` ghi tên dáng chỗ 1 là "Đứng đút tay túi quần", app hiện "Đứng thả lỏng, tay đút túi". Bài thử chỉ so tên ở chỗ 3 nên không đỏ.
