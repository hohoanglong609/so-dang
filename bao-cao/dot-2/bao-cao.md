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

## Phiếu 2-1: app trên máy

Phiếu: `viec/2-1.md`. Làm ngày 24/12/2026, trên cloud.

### Đã làm

- Cài đặt, `#/cai-dat`. Ô khóa AI che chữ, dán xong là lưu, có nút "Xóa khóa" hỏi lại. Dưới ô là số lần đã hỏi AI trong ngày và giờ Google đếm lại, tính theo giờ của máy. Có chọn model, tự chạy bài hay không, phiên bản app, lối vào Kiểm tra máy.
- Kiểm tra máy, `#/cai-dat/may`. Nút "Kiểm tra trước khi đi" chạy ba việc cùng lúc, dòng nào chưa được thì nói làm gì. Bên dưới là phiên bản iOS, đang mở từ đâu, mở được khi mất mạng chưa, dung lượng đã dùng, thời gian dựng một dáng, thử camera 5 giây, 20 lỗi gần nhất, nút "Chép báo cáo".
- Cách cài app. Mở bằng Safari trên iPhone mà chưa cài thì màn này đứng thay trang Cảnh. Ba bước và dòng nhỏ đúng nguyên văn phiếu, đã đối chiếu với [hướng dẫn iPhone của Apple, iOS 27](https://support.apple.com/vi-vn/guide/iphone/iphea86e5236/ios). Bước 1 có hình thanh địa chỉ với nút ba vạch.
- Mở lại app trong 2 giờ thì về đúng cảnh, chỗ, hình, bước. Đã so từng điểm ảnh ở một bước của Tạo dáng và một bước của Cách chụp: hình trước khi đóng và sau khi mở lại giống hệt nhau. Vuốt lùi là về trang Cảnh.
- Trang chấm `#/thu/ai` dùng khóa trong Cài đặt nếu đã có.
- Lỗi trong app vào một sổ 20 dòng, khóa AI đổi thành `***` trước khi ghi. Màn cảnh không mở được, không lưu được thì lý do cũng vào sổ.
- Hai bài thử mới trên bản đóng gói, lúc mất mạng: đủ hình 32 dáng, và Kiểm tra máy nói đúng là mở được.

### Hai chỗ phải đo khác cách thường

Chỗ trống: con số trình duyệt báo là mức trần tính theo cả ổ đĩa, máy gần đầy nó vẫn nói còn cả chục GB ([WebKit](https://webkit.org/blog/14403/updates-to-storage-policy/)). App ghi thử thật 200 MB vào ngăn riêng của mình rồi xóa ngay. Trên Chrome ở máy cloud mất 0,9 giây và không sót file nào.

Phiên bản iOS: từ iOS 26, Safari để con số iPhone OS đứng yên ở 18, số thật nằm ở chỗ khác ([WebKit 298473](https://bugs.webkit.org/show_bug.cgi?id=298473)). App đã cài có thể không có con số thật đó, khi ấy app dò xem máy có thứ chỉ Safari 27 mới có và ghi "27 trở lên".

### Chỗ tự quyết

Ghi đủ ở mục "Đợt 2, phiếu 2-1" trong `TASKS.md`. Ba chỗ Long nên biết:

- Màn Cách cài app có thêm nút "Dùng tạm trong Safari", vì cảnh và điểm chấm Long đang có đều nằm trong Safari. Bấm một lần thì thẻ đó thôi hiện.
- Thẻ "Dáng" ở thanh dưới chưa hiện, phiếu 2-3 làm màn đó xong thì thêm vào.
- Mục Sao lưu trong Cài đặt để đợt 3, cùng lúc với phần xuất file.

### So với mẫu

Ba màn này chưa có mẫu. `ghep/2-1-*.jpg` đặt cạnh mẫu gần nhất: tựa, ô nhập, nhóm nút chọn, nút, số tròn, dấu được và chưa được, thanh dưới dùng đúng kiểu của mẫu. Đã nhìn ở 360, 390, 430, có chừa thanh trạng thái và vạch dưới, không màn nào tràn ngang.

### Chưa thử được

- iPhone thật: cài từ Safari, mở từ màn hình chính, chế độ máy bay, camera trong app đã cài, dòng phiên bản iOS.
- Một lần hỏi thử khóa thật với Google. Bài thử dùng câu trả lời giả.
- Cài đặt "Model" mới được nhớ, chưa nơi nào dùng: phần hỏi AI cho cảnh mới làm ở phiếu 2-2.
