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

### Soát chéo

Một agent chưa viết phần này đọc lại mã và tự bấm thử trên bản đóng gói, ba cỡ máy, gồm 18 kiểu trả lời của AI, rời màn giữa chừng 30 lần, đóng mở lại app từ 10 màn. Không có lỗi nặng. Các lỗi tìm ra đều đã gặp lại bằng bài thử đỏ rồi mới sửa:

- Vừa: ba trang thử không có nút về trang Cảnh. App đã cài không có thanh công cụ của Safari, mà nay mở lại app lại về đúng trang đó. Đã thêm nút "Cảnh" ở trang chấm và nút lùi trên hình ở hai trang kia. Trang chấm có thêm lối "Đổi khóa" sang Cài đặt.
- Nhẹ: "Đã chép báo cáo." còn nằm đó khi kết quả đã đổi, và ở Safari chỉ hiện 62% dòng chữ. Nay kết quả đổi thì câu đó mất, bấm chép thì hiện trọn.
- Nhẹ: một màn tải hỏng một lần mà sổ lỗi ghi "2 lần". Sửa xong thì lộ ra chỗ nhớ trang Cảnh khi màn hỏng chỉ đúng nhờ lần ghi thừa, đã sửa luôn.
- Nhẹ: bấm "Xóa khóa" mà bản khóa dán ở trang chấm vẫn còn tới khi đóng thẻ. Nay xóa cả hai.
- Nhẹ: dán nhầm cả trang chữ (trên 3.100 ký tự) vào ô khóa thì nút "Chép báo cáo" im luôn. Nay báo khóa sai, sổ lỗi và báo cáo vẫn chạy.
- Nhẹ: màn thấp như Safari trên máy nhỏ thì Kiểm tra máy mở ra đã bị kéo xuống 71 điểm. Nay luôn đứng ở đầu trang.
- Một bài thử chỉ đúng câu báo lỗi của Chrome, chạy trên WebKit sẽ đỏ. Đã nhận cả câu của Safari.

Lúc soát, agent đó bấm thử trước khi chặn mạng nên bốn lần hỏi thử đi tới Google bằng khóa bịa. Ba lần Google trả mã 400, một lần không tới. Không có khóa thật hay dữ liệu riêng nào trong đó.

Tự soát thêm một chỗ: bài học trong thư viện của phiếu 2-3 sẽ không theo mục "Tự chạy bài" nếu nơi gọi quên truyền. Nay bài tự đọc cài đặt.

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

### Lệnh đã chạy

| Lệnh | Kết quả |
| --- | --- |
| `npm run check` | xanh, 546 test trong 25 file |
| `npm run e2e` trên máy cloud, Chrome | xanh, 127 trên 127, 4,5 phút |
| Trọn bộ trên Chrome giả làm iPhone 14, trước khi sửa theo soát chéo | xanh, 124 trên 124, 4,4 phút |
| Tìm khóa và email trong `dist/`, trong mã và trong lịch sử của nhánh | không có. Trong mã chỉ có khóa bịa của bài thử |
| Ghi 200 MB thật rồi xóa, trên Chrome | 0,9 giây, không sót file |

### Chưa thử được

- iPhone thật: cài từ Safari, mở từ màn hình chính, chế độ máy bay, camera trong app đã cài, dòng phiên bản iOS, đo chỗ trống.
- Mở lại app vào thẳng bài học rồi vuốt từ mép trái ngay, chưa chạm gì: đáng ra về trang Cảnh. WebKit có luật riêng cho trang tự thêm đường lùi nên phải thử trên máy thật. Nút lùi trên hình thì luôn có.
- Một lần hỏi thử khóa thật với Google. Bài thử dùng câu trả lời giả.
- Cài đặt "Model" mới được nhớ, chưa nơi nào dùng: phần hỏi AI cho cảnh mới làm ở phiếu 2-2.
