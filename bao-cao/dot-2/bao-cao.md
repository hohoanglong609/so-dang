# Báo cáo đợt 2: trọn quy trình trên iPhone

Mỗi phiếu một mục. Ảnh màn ở `man/`, 390 × 844, chỉ dùng cảnh mẫu. Ảnh đặt cạnh mẫu ở `ghep/`.

## Cả đợt, đọc phần này trước

**Làm được gì.** Cài app lên iPhone, chụp 3 đến 5 tấm rộng của một chỗ, bấm một nút là có người mẫu đứng trong ảnh của mình, kèm bài tạo dáng và bài cách chụp chạy từng bước. Không có mạng, không có khóa, AI hết lượt thì app tự chọn dáng từ thư viện, có mạng lại thì tự hỏi AI một lần. Có thư viện 32 dáng, 9 bố cục, thẻ chiều sâu, góc máy và nắng, có Chọn nhanh ba câu hỏi. Ra app Camera chụp rồi quay lại thì vẫn đúng chỗ đang xem.

**Long thử gì trên iPhone.**

1. Trước khi đi: Cài đặt, Kiểm tra máy, bấm "Kiểm tra trước khi đi". Bấm luôn "Thử camera 5 giây".
2. Ra 3 chỗ khác nhau, mỗi chỗ chụp 3 tấm rộng rồi làm đúng theo app. Có tấm nào ưng không? Chỗ nào người đứng sai cỡ, sai chỗ, hoặc app khoanh nhầm vật tạo chiều sâu thì chụp màn hình.
3. Chỉnh thử dáng và khung tại chỗ, ra app Camera chụp vài tấm rồi quay lại: phải còn đúng chỗ đang xem và đúng bản đã chỉnh. Từ màn chỉnh vuốt lùi thì phải về lại cảnh đó.
4. Vào Kiểm tra máy, bấm "Chép báo cáo", dán cho Claude.

**Chưa thử được gì.** iPhone thật, khóa AI thật và câu trả lời thật của Google, ảnh chụp thật ngoài trời. Mọi thứ ở đây chạy trên Chrome và trên WebKit bản Linux, là bộ máy của Safari chứ chưa phải Safari trên iPhone. Từng phiếu ghi rõ ở mục "Chưa thử được" của nó.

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

### Lỗi có từ trước, ngoài phiếu

Đã sửa ở phiếu 2-4. Dưới đây là phần ghi lúc tìm ra.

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

## Phiếu 2-2: vào cảnh

Phiếu: `viec/2-2.md`. Làm ngày 24/12/2026, trên cloud.

### Đã làm

- Trang Cảnh, `#/`. Nút "Chụp cảnh mới", mười cảnh gần nhất với chấm tròn cho từng chỗ đã chụp. Chưa có cảnh thì có nút "Xem thử với cảnh mẫu". Danh sách chỉ đọc ảnh thu nhỏ, không đọc ảnh gốc.
- Cảnh mới, `#/canh/moi`. Chọn nhiều ảnh một lượt, tối đa 5 tấm, giữ thứ tự chọn, chạm một tấm để đổi hoặc xóa. Ảnh đọc từng tấm một để máy không hết bộ nhớ, ô đang đọc có vòng quay. Lần đầu gửi ảnh thì hỏi xin phép.
- Chờ AI, `#/canh/:id/dang-xem`. Viền chạy qua từng tấm, thanh dừng ở 90%. Rời màn thì AI vẫn xem, quay lại thấy đúng chỗ đang dở. "Không chờ" thì vào cảnh ngay.
- Cảnh không có AI. Dòng trên cùng nói lý do và có "Hỏi AI lại". Dưới dải thẻ là hàng "Ở đây có gì để dựa?", chọn món nào thì dáng đổi theo món đó, chỗ đã dời hoặc đã chỉnh thì giữ.
- Mất mạng lúc hỏi: có mạng lại, hoặc mở lại app trong 2 giờ, thì tự hỏi lại đúng một lần. AI trả lời muộn thì hỏi "Có gợi ý từ AI, xem không?". Chỗ đã chỉnh và đã chụp thì giữ, chỗ của AI thêm vào sau.
- Mục "Model" trong Cài đặt giờ có tác dụng với cảnh mới. Các trang thử dời xuống cuối màn Kiểm tra máy.
- Bài thử mới: `e2e/new-scene.spec.ts` 40 bài, bốn bài trên bản đóng gói trong `e2e/new-version.spec.ts`, `tests/analyze-scene.test.ts` 60 bài.

### Soát chéo

Một agent khác, không viết phần này, đọc mã và bấm thử bản ở lần ghi `d27b78e`, tìm ra 7 lỗi. Cả 7 đều có thật, đã sửa hết. Lỗi nào cũng viết bài thử trước, thấy đỏ đúng chỗ rồi mới sửa.

| Lỗi | Sửa ở đâu | Bài thử đỏ rồi xanh |
| --- | --- | --- |
| 1. Chọn món đồ rồi chạm sàn liền tay thì người nhảy về chỗ cũ, câu đỏ "Chưa lưu được" nằm mãi | `SceneScreen.tsx`, `save-queue.ts`, `withPatch` trong `db.ts`, `SpotBoard.tsx` | 7 bài trong `e2e/new-scene.spec.ts`, 3 bài trong `tests/save-queue.test.ts` |
| 2. Lần mở app đầu tiên mà mất mạng thì "Không mở được màn này" | `clientsClaim` trong `vite.config.ts` | 1 bài trong `e2e/new-version.spec.ts` |
| 3. Nút lùi trải hết bề ngang, chạm khoảng trống bên phải chữ "Dừng" cũng là dừng, mất một lượt AI | `.back` trong `app.css` | 1 bài trong `e2e/settings.spec.ts`, 1 bài trong `e2e/new-scene.spec.ts` |
| 4. Máy đầy lúc nâng từ bản cũ thì trang Cảnh không hiện danh sách | `addCard`, `addThumb` trong `db.ts` | 1 bài trong `tests/data.test.ts` |
| 5. Máy đầy lúc cất câu trả lời AI thì mất câu đó, "Làm lại" tốn thêm lượt | `analyze-scene.ts`, `NoAi.tsx`, `SceneScreen.tsx` | 4 bài trong `tests/analyze-scene.test.ts`, 2 bài trong `e2e/new-scene.spec.ts` |
| 6. Xóa khóa lúc AI đang xem mà app vẫn gửi ảnh kèm khóa đã xóa cho các model sau | `stopAll` trong `asking.ts`, `SettingsScreen.tsx`, `analyze-scene.ts` | 2 bài trong `tests/analyze-scene.test.ts`, 1 bài trong `e2e/new-scene.spec.ts` |
| 7. "Tải bản mới" ở trang Cảnh lúc AI đang xem làm mất lượt đang hỏi | `HomeScreen.tsx` | 1 bài trong `e2e/new-version.spec.ts` |

Báo cáo trước ghi lỗi 1 là "hiếm, không mất gì". Sai: người soát làm máy chậm 4 lần thì gặp 8 trên 8 lượt, và mất đúng chỗ vừa đặt. Giờ màn hình là bản đúng, máy ghi theo đúng thứ tự bấm. Câu đỏ chỉ còn khi có thứ thật sự chưa nằm trong máy, và mất ngay khi ghi được.

Lúc thử lại lỗi 1 bằng sự kiện chạm thật của Chrome thì thấy thêm hai chỗ cùng họ, cũng đã sửa kèm bài thử, trong `src/ui/edit/SpotBoard.tsx`:

- Máy đang bận dựng người thì trình duyệt giao cú chạm sàn trước cú bấm món đồ, dù tay bấm món đồ trước. Người cũ bị dời rồi được giữ lại vì đã dời, thành ra không đổi dáng. Giờ cú chạm sàn đợi đúng lượt của nó.
- Đang kéo mà người bị thay thì hình vẫn vẽ người cũ, còn trong máy là người mới ở chỗ khác. Giờ người mới đi tiếp theo tay.

### GitHub chạy lần đầu

Lần chạy đầu của yêu cầu gộp số 10 đỏ mỗi trình duyệt một bài, 171 bài kia xanh. Cả hai lộ ra cùng một thiếu sót: nét chữ 500 chỉ được tải khi có màn cần tới nó.

- WebKit: mở app lần đầu rồi mất mạng, vào Cảnh mới thì trang hỏi phông thẳng ra mạng dù app đã cất đủ file. App vẫn chạy, chữ đổi sang phông của máy. Giờ màn đầu hiện xong là app tải luôn đủ bốn nét chữ (`src/main.tsx`, `src/ui/late-fonts.ts`).
- Chrome: mở lại cảnh đang chọn "Không có gì" thì nút đó nằm ngoài màn. Có hai chuyện. Bài thử tải lại trang khi máy chưa ghi xong lựa chọn, giờ bài đợi ghi xong. Còn lỗi thật của app: phông tới sau lúc cuộn làm hàng nút dài thêm 12 điểm, nút cuối bị cắt một phần. Giờ phông tới thì cuộn lại (`NoAi.tsx`).

Cả hai bài đã đỏ ở máy cloud trước khi sửa. Vì sao WebKit không lấy phông từ phần đã cất thì chưa rõ, ở đây không có WebKit để xem.

Bấm tay lại trên bản đóng gói:

| Lỗi | Cách thử | Bản cũ | Bản mới |
| --- | --- | --- | --- |
| 1 | Sự kiện chạm của Chrome, ngay lúc cảnh vừa hiện, các cú chạm cách nhau 80 tới 350 mili giây, tốc độ thật | 48 lượt: 11 lượt có câu đỏ, 18 lượt sai chỗ hoặc sai dáng | 48 lượt, không lượt nào lỗi |
| 1 | Như trên, máy chậm 4 lần | 40 lượt: 10 lượt sai chỗ hoặc sai dáng | 48 lượt, không lượt nào lỗi |
| 1 | Như trên, máy chậm 6 lần | chưa đo | 48 lượt, không lượt nào lỗi |
| 2 | Lần mở đầu tiên, không nạp lại, tắt máy chủ rồi đi tới khi có ba người. Cắt mạng ở trang Cảnh, lúc chọn ảnh xong, lúc AI đang xem, tốc độ thật | 12 lượt, hỏng cả 12 | 24 lượt, được cả 24 |
| 2 | Như trên, máy chậm 4 lần | chưa đo | 24 lượt, được cả 24 |

Không lượt nào trang tự nạp lại.

Màn có nút lùi đã soát hết: Cảnh mới, màn Chờ, Cách cài app, Kiểm tra máy, Chấm thử AI. Vùng bấm giờ rộng 88 tới 107, cao 44. Chụp đầu màn trước và sau ở 360, 390, 430 rồi so từng điểm ảnh: không lệch điểm nào.

Bốn dòng mã đúng mà trước đó sửa hỏng cũng không bài nào đỏ, giờ có bài canh. Đã cố ý làm hỏng từng dòng và thấy bài đỏ: AI báo hết lượt xong thì không hỏi thêm vòng nào; chỗ bù không trùng dáng AI đã chọn; "Gợi ý cho tôi" tắt khi còn đọc ảnh; ảnh thu nhỏ được truyền để trang Cảnh khỏi đọc ảnh gốc.

### Đo "trong 5 giây"

Bản đóng gói, Chrome trên máy cloud, đã cắt mạng và tắt luôn máy chủ. Tính từ lúc chọn xong ba ảnh tới lúc có người trên cả ba tấm, có bấm "Gợi ý cho tôi" ở giữa. Mỗi ô đo ba lượt, tính bằng giây.

| Máy | Ảnh | Trước khi soát | Sau khi sửa 7 lỗi |
| --- | --- | --- | --- |
| Bình thường | ba ảnh mẫu | 1,72 / 1,47 / 1,74 | 1,15 / 1,14 / 1,10 |
| Bình thường | ba ảnh 12 triệu điểm ảnh, tự vẽ | 1,77 / 1,83 / 1,79 | 1,34 / 1,28 / 1,24 |
| Giả làm máy chậm 4 lần | ba ảnh mẫu | 4,94 / 5,49 / 5,88 | 3,94 / 4,16 / 3,89 |
| Giả làm máy chậm 4 lần | ba ảnh 12 triệu điểm ảnh | 6,33 / 5,67 / 6,35 | 4,33 / 4,64 / 4,87 |
| Giả làm máy chậm 6 lần | ba ảnh mẫu | 7,85 / 8,84 / 8,75 | 6,19 / 5,52 / 5,79 |

Lần đo sau nhanh hơn vì máy cloud lúc đó rảnh hơn, mã không nhanh lên: bản cũ đo lại cùng lúc cũng ra 1,19 giây ở dòng đầu và 6,36 giây ở dòng cuối. Máy bình thường thì đạt, chưa tới 2 giây. Máy chậm 4 lần thì lúc đạt lúc không, từ 3,9 tới 6,4 giây. Máy chậm 6 lần thì không đạt. Gần hết thời gian là dựng ba thân người, mỗi người khoảng 0,25 giây ở máy bình thường và khoảng 1 giây ở máy chậm 4 lần. Phần đó nằm trong `src/ve/may` đang khóa nên không sửa. iPhone của Long chưa đo, đây là việc đáng thử nhất.

### Lỗi tự tìm ra, đã sửa

Lỗi nào cũng có bài thử kèm theo, trừ dòng thứ ba là phần nhìn.

- Chạm đúp "Gợi ý cho tôi" thì AI bị hỏi hai lần.
- Máy hết chỗ đúng lúc ghi gợi ý của AI thì cảnh lại báo "Đang mất mạng".
- Câu báo máy hết chỗ ở Cảnh mới in đè lên ô ghi chú.
- Món đồ đã chọn nằm khuất bên phải khi mở lại cảnh.
- Đang cuộn xuống dưới mà AI trả lời thì câu hỏi nằm ngoài màn hình, không ai thấy. Giờ câu đó dính ở trên cùng, bấm "Xem" thì trang về đầu.

### Dùng sai thử

Đã thử tay trên bản đóng gói, app không báo lỗi nào trong bảng điều khiển: bấm ba lần liền các nút "Xem", "Không", "Dừng", "Không chờ", "Hỏi AI lại"; bấm bảy món đồ liền nhau; bấm "Không chờ" rồi lùi rồi tới; tắt app hai lần ở màn chờ; rời Cảnh mới lúc đang đọc ảnh; xóa và đổi ô đang đọc; ghi chú 700 chữ cái có ký tự lạ; bốn đường dẫn lạ; có mạng lại lúc đang ở trang Cảnh; hai cảnh hỏi liền nhau; xóa cảnh lúc AI đang xem; máy hết chỗ ở ba lúc khác nhau. Sau khi sửa 7 lỗi đã chạy lại đủ các trò này.

### Chỗ tự quyết

Ghi đủ ở mục "Đợt 2, phiếu 2-2" trong `TASKS.md`. Ba chỗ Long nên biết:

- "Dừng" là thôi hỏi AI. "Không chờ" thì AI vẫn xem, về sau app hỏi có xem không.
- Chưa dán khóa thì ảnh không đi đâu, app vào thẳng cảnh với gợi ý từ thư viện.
- Cảnh bốn, năm tấm mà không có AI thì chỉ ba tấm đầu có người, vì SPEC mục 7 chỉ lấy ba dáng.

### So với mẫu

- `ghep/2-2-trang-canh.jpg`, mẫu `02`: giống. Còn thiếu dòng "Không có mạng? Chọn nhanh một dáng" và thẻ "Dáng", phiếu 2-3 thêm vì hai thứ đó dẫn tới màn của phiếu ấy.
- `ghep/2-2-canh-moi.jpg`, mẫu `03`, và `ghep/2-2-cho-ai.jpg`, mẫu `04`: giống.
- `ghep/2-2-chon-cho.jpg`, mẫu `05`, cảnh có AI: giống, trừ hai chỗ. Người ở chỗ 4 xoay hướng khác, vì câu trả lời mẫu của AI ghi người nhìn vào máy, còn mẫu dựng từ cảnh mẫu có lật người. Mở cảnh mẫu thì chỗ 4 giống hệt mẫu. Khung vàng rộng hơn chút, có từ trước phiếu này: phần vẽ không đổi trong phiếu, mở cảnh mẫu cũng thấy vậy.
- `ghep/2-2-khong-co-ai-het-luot.jpg`: cảnh không có AI chưa có mẫu riêng. Dải chữ nằm trên hình nên hình thấp hơn mẫu `05` 20 điểm.

Đã nhìn ở 360 × 780, 390 × 844, 430 × 932 và 390 × 664 (Safari chưa cài app), có chừa thanh trạng thái và vạch dưới. Không màn nào tràn ngang.

### Lệnh đã chạy

| Lệnh | Kết quả |
| --- | --- |
| `npm run check` | xanh, 623 test trong 27 file |
| `npm run e2e` trên máy cloud, Chrome | xanh, 172 trên 172, 6 phút. Chạy lại sau khi sửa hai bài GitHub báo đỏ |
| Trọn bộ trên Chrome giả làm iPhone 14 | xanh, 172 trên 172, 5,5 phút, trước lần sửa đó. Sau khi sửa chạy lại ba file liên quan: xanh, 69 trên 69 |
| GitHub, yêu cầu gộp số 10, lần đầu | Chrome 171 trên 172, WebKit 171 trên 172. Xem mục "GitHub chạy lần đầu" |
| Tìm khóa và email trong `dist/`, trong mã và trong lịch sử của nhánh | không có cái nào mới. Trong báo cáo đợt 1 có sẵn một khóa bịa, ghi rõ là khóa giả |

### Chưa thử được

- iPhone thật: thời gian chờ AI, bộ chọn ảnh của iPhone, ảnh HEIC thật, chế độ máy bay, iPhone tự tắt app lúc đang hỏi. Ở đây ảnh HEIC là file giả mà Chrome không mở được, nên mới thử được phần báo lỗi.
- Khóa AI thật và câu trả lời thật của Google. Mọi bài dùng câu trả lời giả, không có gì gửi ra ngoài.
- Bấm tay trên WebKit. Máy cloud chỉ có Chrome, WebKit chỉ chạy bài thử trên GitHub.
- Lỗi 1 bằng ngón tay trên iPhone. Thứ tự các cú chạm lúc máy bận là đo trên Chrome, Safari có thể khác. Nếu Safari không báo cú chạm sàn thì người dời chậm 0,3 giây, không mất.

### Lỗi đã biết, chưa sửa

- Đã sửa ở phiếu 2-4: lỗi "ảnh đã đóng".
- Mất mạng mà lượt đang hỏi không báo lỗi, cứ im: đợi hết 40 giây app mới nói. Gặp khi sóng chập chờn, máy vẫn tưởng là có mạng.
- Đã sửa ở phiếu 2-6: lùi khỏi Cảnh mới khi đã chọn ảnh mà chưa bấm gợi ý thì mất các ảnh đã chọn.
- Bấm "Xem" để nhận gợi ý của AI khi đang có chỗ tự chỉnh: số thứ tự các chỗ giữ lại có thể đổi, vì các chỗ xếp lại theo tấm ảnh.
- Đã sửa ở phiếu 2-6: bấm "Không" ở câu "Có gợi ý từ AI, xem không?" thì mất hẳn câu trả lời đó.
- Bản cũ còn mở ở một thẻ khác lúc bản mới chạy lần đầu: sửa hay xóa cảnh trong thẻ cũ thì danh sách ở bản mới không đổi theo, cảnh vừa xóa vẫn còn tên. Chỉ gặp khi mở app bằng nhiều thẻ Safari. Đã dựng lại được bằng bản đang chạy trên web.
- Xóa khóa ở một thẻ thì lượt đang hỏi ở thẻ khác chưa dừng, chạy nốt lượt đó mới thôi. Cũng chỉ gặp khi mở nhiều thẻ. Thấy khi đọc mã, chưa thử.
- Đã sửa ở phiếu 2-4: bấm "Không gửi" rồi lùi ngay, trang Cảnh chưa hiện cảnh đó, vào lại trang Cảnh thì có.
- Phiếu 2-4 đã rút xuống 0,2 giây, máy chậm 4 lần thì 0,95: cảnh vừa mở lại, bấm món đồ rồi tắt hẳn app ngay thì lựa chọn chưa kịp vào máy. Lúc ghi mục này: máy còn bận dựng dáng nên ghi xong sau chừng 0,3 giây, máy chậm 4 lần thì 2 đến 3 giây. Bấm lúc cảnh đã mở xong thì dưới 0,1 giây.
- Đã sửa ở phiếu 2-4: chọn một thẻ khác rồi bấm "Lật người" trong khoảng 0,2 giây, đúng lúc cảnh vừa mở và máy còn đang dựng người: người ở thẻ cũ bị lật. Gặp 1 trên 8 lượt, cách nhau 0,35 giây thì không gặp. Có từ phiếu 2-1.
- Bấm món đồ rồi kéo xong một người trước khi máy kịp xử lý cú bấm, cũng chỉ lúc cảnh vừa mở trên máy chậm: người đó giữ dáng cũ ở chỗ vừa kéo tới, như mọi chỗ đã tự dời. Không mất gì, muốn đổi thì bấm "Đổi dáng".

### Ghi cho phiếu 2-4

Đã sửa ở phiếu 2-6. iPhone có thể ngắt kho dữ liệu của app khi app nằm nền, báo "Connection to Indexed Database server lost" mà không kèm sự kiện đóng. Thư viện Dexie tự nối lại được hai kiểu ngắt khác, kiểu này thì chưa, nên các lần đọc, ghi sau đó có thể hỏng cho tới khi mở lại app. Người soát nêu ra, máy cloud chưa dựng lại được.

## Phiếu 2-3: thư viện và chọn nhanh

Phiếu: `viec/2-3.md`. Làm ngày 24 và 25/12/2026, trên cloud.

### Đã làm

- Thư viện, `#/dang`. Lưới hai cột 32 dáng, lọc theo số người, đồ dựa, yêu thích, tìm không cần dấu, không phân biệt hoa thường. Bộ lọc, chữ đang tìm và chỗ đang cuộn còn nguyên khi xem một dáng rồi lùi về.
- Hình nhỏ do app tự vẽ, ô đang nhìn thấy vẽ trước, vẽ xong thì cất trong máy. Trên bản đã đóng gói, mở lại là có đủ hình, không vẽ lại hình nào. App lên bản mới thì hình cũ tự bỏ và vẽ lại một lần.
- "9 bố cục": mỗi thẻ một cặp hình đừng làm và nên làm, chạm vào chạy bài Cách chụp của bố cục đó trên hai ảnh mẫu.
- Một dáng, `#/dang/:poseId`: Xem dáng (kéo ngang để xoay), Tạo dáng, Cách chụp, nút tim, nút "Đưa máy cho người chụp" ở cuối bài Tạo dáng.
- Bài Cách chụp khi không có ảnh chỗ thật, SPEC mục 7: dáng đứng tự do đứng ở chỗ của bố cục toàn thân; dáng cần đồ dựa thì mượn người và chỗ của bố cục cùng cỡ khung. Khoảng cách, zoom, câu nói vẫn là của dáng đang xem.
- Chọn nhanh, `#/chon-nhanh`: ba câu, mỗi câu một màn, có "Bỏ qua" và "Câu trước", ra 3 dáng, "Đổi 3 dáng khác" không lặp lại dáng vừa hiện cho tới khi hết dáng.

### Ghép với phiếu 2-2

Phiếu 2-2 gộp trước. Vướng ba file (`TASKS.md`, `App.tsx`, `SceneScreen.tsx`), giữ cả hai phần. Trang Cảnh thêm dòng "Không có mạng? Chọn nhanh một dáng" như mẫu `02`, đúng chỗ phiếu 2-2 dặn.

### GitHub chạy lần đầu

Bản trước khi ghép 2-2: xanh cả Chrome và WebKit. Bản sau khi ghép: Chrome đỏ một bài, "chạm đúp một thẻ". Lỗi ở bài thử: nó đợi app xử lý xong cú chạm đầu mới gửi cú sau, máy GitHub chậm nên hai cú luôn cách nhau 0,45 giây trở lên, không còn là chạm đúp. Ngón tay thật không đợi như vậy, và app tính theo giờ ngón tay chạm. Đã đổi cách gửi: giả làm máy chậm sáu lần thì hai cú cách nhau đúng 0,15 giây. Bỏ phần chặn trong app thì bài vẫn đỏ, tức là vẫn bắt được lỗi thật.

Cũng sửa một chỗ hai file bài thử đóng gói app cùng lúc thì chặn nhau.

### Vá ngay sau khi gộp

GitHub cho mỗi bài chạy lại tối đa hai lần, nên yêu cầu gộp số 11 báo xanh dù bài "một dáng: xem hình" đỏ hai lần đầu trên WebKit. Đọc nhật ký sau khi gộp mới thấy. Đây là lỗi thật của app: lần mở thư viện đầu tiên, đặt tay lên thẻ đúng lúc hình nhỏ vừa vẽ xong thì khung trống bị thay bằng tấm hình, trình duyệt bỏ cú chạm, phải chạm lại. Chrome cũng vậy khi bấm bằng chuột. Nay tấm hình không nhận cú chạm, cả thẻ nhận (`src/ui/Drawing.tsx`). Ba bài thử mới cho thư viện, chín bố cục và chọn nhanh, cả ba đỏ trên mã cũ.

Ghi cho phiếu 2-4: bài "camera trong app › chạy đủ 5 giây" của phiếu 2-1 cũng hay đỏ lượt đầu trên WebKit rồi mới xanh, thấy ở hai trong ba lượt WebKit của phiếu này. Chưa tìm nguyên nhân.

### Đo được

| Việc | Kết quả trên máy cloud, Chrome |
| --- | --- |
| Mất mạng, từ lúc mở app tới lúc thấy 3 dáng | 1,8 giây, tính cả ba lần bấm của bài thử. Phiếu đòi dưới 15 giây |
| Hình đầu tiên của thư viện | 1,1 giây. Giả làm máy chậm bốn lần: 3,1 giây |
| Vẽ đủ 32 dáng, chỉ lần đầu | 7,4 giây. Máy chậm bốn lần: 30 giây |
| Vẽ đủ 18 hình của 9 bố cục, chỉ lần đầu | 5,7 giây. Máy chậm bốn lần: 24,6 giây |
| Ba hình của Chọn nhanh, chỉ lần đầu | 1,3 giây. Máy chậm bốn lần: 3,8 giây |
| Chỗ trống dùng để cất hình | 9,9 MB cho 32 dáng và 18 hình bố cục |

### Soát chéo

Một agent chưa viết phần này đọc lại mã và bấm thử trên bản đóng gói, ở 390, 360 và 375. Không có lỗi nặng. Lỗi nào sửa cũng có bài thử đỏ trước rồi mới sửa.

| Lỗi | Mức | Đã sửa |
| --- | --- | --- |
| Mở ô tìm, rồi vào bài của "9 bố cục": bài nhảy tới bước 4 và đứng yên | vừa | Bài luôn chạy từ bước đầu |
| Chọn nhanh, chạm đúp một câu trả lời thì câu sau cũng bị trả lời | vừa | Bỏ cú thứ hai nếu cách dưới 0,4 giây, cùng một chỗ. Nút "Câu trước" cũng vậy |
| Chạm đúp một thẻ dáng: cú thứ hai trúng tim hoặc nút "Cách chụp" của màn vừa mở | vừa | Như trên, cho thẻ dáng, thẻ bố cục và ba dáng vừa ra |
| Bài Cách chụp của ba dáng nói sai: hai dáng đôi ngồi bị bảo "nâng máy ngang mắt", dáng bậc thang bị đưa vào cột giữa | vừa | Dáng bậc thang nay đứng đúng cột trái. Hai dáng đôi có câu riêng: "Dáng này ngồi thì giơ máy cao hơn đầu, chúc xuống một chút." Bài thử so từng bước của cả 14 dáng mượn hình |
| Mạng yếu, ảnh minh họa tải mãi không xong: mọi hình nhỏ đứng theo, bài học chỉ có khung tối | vừa | Hình khác vẽ trước. Sau 5 giây thì nói đang đợi gì, mở lại là tải lại |
| "9 bố cục" không tải được ảnh: 18 ô trống, không câu nào | nhẹ | Có câu nói lý do và phải làm gì |
| Máy đầy, chạm tim giữa danh sách: câu báo nằm ngoài màn | nhẹ | Câu báo dính ở mép trên |
| Bật rồi tắt "Yêu thích", hoặc "Hủy" tìm sau khi đã xem một dáng: bộ lọc không về như trước | nhẹ | Về đúng như trước |
| Gõ tay `/dang/constructor` thì báo "Kiểm tra mạng" | nhẹ | Báo không thấy dáng này |
| Bài thử "chỗ đang cuộn" vẫn xanh khi bỏ phần nhớ chỗ cuộn, vì Chrome tự cuộn hộ | nhẹ | Tắt phần tự cuộn của Chrome trong bài thử, đã thấy bài đỏ khi bỏ phần của app |

Lúc viết bài thử cho mấy lỗi trên thì lộ thêm một lỗi thật: gõ chữ xong chạm ngay sang màn khác mà máy mở màn đó chậm thì bị kéo ngược về danh sách. Đã sửa kèm bài thử.

Để lại cho đợt 4, mục chữ phóng to: phóng chữ 130% trên máy rộng 360 thì chữ "Cách chụp" chờm khỏi nút 2 điểm, 150% trên máy rộng 390 thì 8 điểm. Vẫn đọc được, trang không tràn ngang.

### Chỗ tự quyết

Ghi đủ ở mục "Đợt 2, phiếu 2-3" trong `TASKS.md`. Ba chỗ Long nên biết:

- Mẫu `11` có chữ "Thêm dáng" ở góc phải. Việc đó thuộc đợt 3, nên chỗ này đang là nút tìm.
- 14 dáng cần đồ dựa phải mượn người của dáng khác trong bài Cách chụp, nên dưới tên bài có dòng "Người trong hình làm dáng khác. Chỗ đứng, zoom, cách canh là của dáng này." Riêng hai dáng đôi ngồi thì hình là hai người đứng, câu dưới tên bài nói phải giơ máy cao hơn.
- Mọi bài chạy trên ảnh mẫu có nhãn nhỏ "Ảnh minh họa" ở góc hình, để khỏi tưởng là chỗ mình đang đứng.

### So với mẫu

`ghep/2-3-thu-vien.jpg` đặt cạnh mẫu `11`: tựa, hai nút 32 dáng và 9 bố cục, dải nút lọc, cỡ ô, tim, tên, cỡ khung, thanh dưới khớp. Khác ba chỗ: nút tìm thay "Thêm dáng"; nút lọc cao 44 thay vì 40 vì SPEC mục 12 đòi nút cao ít nhất 44, nên lưới thấp hơn mẫu 4 điểm; thứ tự dáng theo bộ gốc, còn mẫu chọn tay sáu dáng.

`ghep/2-3-mot-dang-tao-dang.jpg` và `ghep/2-3-mot-dang-cach-chup.jpg` đặt cạnh mẫu `06`, `07` với đúng dáng trong mẫu. Nhờ đặt cạnh mới thấy dòng "Bố cục: nửa người" dính sát câu trên, đã sửa. `ghep/2-3-trang-canh.jpg` đặt cạnh mẫu `02`: dòng Chọn nhanh và thanh dưới khớp. Chín bố cục và chọn nhanh chưa có mẫu, đặt cạnh mẫu gần nhất. Đã nhìn ở 360, 390, 430 và máy thấp 375 × 667, có chừa thanh trạng thái và vạch dưới.

### Bộ máy vẽ đang khóa, chỉ ghi lại

- `src/ve/may/chi-dan.js` dòng 757: nhãn "Cầm máy ngang" dính sát hình điện thoại vàng bên trái nó.
- `src/ve/may/bo-cuc.d.ts` thiếu khai báo `chonBoCuc`, nên `src/ve/index.ts` phải tự khai.

### Lệnh đã chạy

| Lệnh | Kết quả |
| --- | --- |
| `npm run check` | xanh: 694 test trong 32 file, build được |
| `npm run e2e` trên máy cloud, Chrome | xanh: 205 trên 205, 6,8 phút, sau khi ghép 2-2 |
| `e2e/library.spec.ts` trên Chrome cỡ iPhone 14 | xanh: 33 trên 33. Trọn bộ 160 bài cũng xanh ở cỡ này, trước khi ghép 2-2 |
| Tìm khóa và email trong mã và lịch sử của nhánh | không có khóa nào, chỉ có địa chỉ `noreply` |

### Chưa thử được

- iPhone thật: xoay hình bằng ngón tay, bàn phím hiện ngay khi bấm nút tìm, chế độ máy bay, tốc độ vẽ hình nhỏ.
- Mạng yếu thật và máy hết chỗ thật. Ở đây chỉ giả lập.
- WebKit chỉ chạy trên GitHub.

## Phiếu 2-5: chiều sâu trên màn hình

Phiếu: `viec/2-5.md`. Làm ngày 25/12/2026, trên cloud.

### Đã làm

- Màn Cách chụp, dưới tên bài, có hai nút "Có chiều sâu" và "Chụp thường". Chỉ chỗ nào có cách tạo chiều sâu mới có hai nút này. Bấm là bài đổi và lưu ngay, tải lại vẫn nhớ. Tắt chỉ là một dấu, cách và vật AI tìm ra còn nguyên, nên bật lại ra đúng bài cũ từng chữ.
- Đang chụp thường thì dải thẻ, khung vàng ở Chọn chỗ và màn Chỉnh cách chụp cũng theo cách thường, hình và lời không lệch nhau.
- "So hai cách" mở một tấm trượt từ dưới lên: trái là chụp thường, phải là có chiều sâu, dưới mỗi hình là số bước và số zoom, như "Cách 8 bước, bấm 3x". Chạm hình nào thì chụp theo cách đó. Nút lùi, "Đóng", chạm ra ngoài đều chỉ đóng tấm này, bài vẫn ở bước đang xem.
- Thư viện có bốn nút: 32 dáng, 9 bố cục, Chiều sâu, Góc máy. "Chiều sâu" có sáu thẻ. "Góc máy" có tám thẻ, và bốn thẻ nắng nằm dưới tựa "Nắng". Mỗi thẻ có hình đã duyệt, tên, một câu nói việc cần làm. Thẻ "Tách khỏi nền" là một cặp sai và đúng.
- Chạm một thẻ chiều sâu thì bài Cách chụp chạy trên cảnh Phố đèn lồng, đúng chỗ dạy cách đó. Đã cho chạy hết cả sáu bài, thêm bài "Góc máy thấp", bảng điều khiển không có lỗi.
- Chỗ đã chỉnh dáng, đổi zoom, đổi cỡ khung, đổi độ cao máy, kéo khung, đổi trái phải, lật người vẫn tắt, bật được. Bài thử đi qua đủ sáu cách, mỗi cách mười kiểu.

### Hai cách khác nhau tới đâu

Bảy chỗ của cảnh Phố đèn lồng, chỗ 6 dạy góc máy thấp nên không có hai cách.

| Chỗ | Chụp thường | Có chiều sâu |
| --- | --- | --- |
| 1 | Toàn thân cao hơn, cách 3 bước, 1x | Kéo nền lại gần, cách 8 bước, 3x |
| 2 | Bước đi, nhìn sang bên, cách 5 bước, 2x | Đường dẫn vào người, cách 4 bước, 1x |
| 3 | Cận mặt, cách 1 bước, 2x | Khung trong khung, cách 4 bước, 1x |
| 4 | Cận mặt, cách 1 bước, 2x | Tiền cảnh che góc, cách 3 bước, 3x |
| 5 | Nửa người, cách 3 bước, 2x | Tách khỏi nền, cách 3 bước, 2x |
| 7 | Cảnh rộng, người nhỏ, cách 5 bước, 1x | Soi bóng nước, cách 4 bước, 1x |

Chỗ 5 khác ít nhất: hai hình ghi cùng một dòng, chỉ khác nền mờ, vì cách này là đưa người ra trước ba bước rồi chuyển qua Chân dung.

### Đo được

| Việc | Kết quả trên máy cloud, Chrome |
| --- | --- |
| Bấm "So hai cách" tới lúc đủ hai hình | 0,2 tới 0,6 giây. Giả làm máy chậm bốn lần: 0,7 tới 2,5 giây |
| Bấm đổi cách tới lúc có bài mới | dưới 0,15 giây. Máy chậm bốn lần: dưới 0,7 giây |
| Phần app cất sẵn trong máy để chạy khi mất mạng | trước 62 file, 3,48 MB. Sau 80 file, 4,64 MB, vì thêm 18 ảnh |
| Ảnh nặng nhất trong 18 ảnh | 99 KB, phiếu cho tới 120 KB |

### Lỗi tự tìm ra, đã sửa

- Đang chụp thường mà màn Chọn chỗ vẫn hiện lý do của AI, viết cho cách có chiều sâu. Nay ẩn đi. Bài thử bắt được.
- Thẻ cặp sai và đúng: hình sai cũng mang dấu tích xanh. Nhìn ảnh chụp mới thấy. Nay có dấu X đỏ, có bài thử xem màu.
- Hàng hai nút dính sát tên bài khi tên xuống hai dòng, và chữ trong nút lệch sang phải ở máy rộng 360. Cũng nhờ nhìn ảnh. Đã chỉnh, có bài thử đo khoảng cách.
- Bài thử chạm đúp vào "So hai cách" vẫn xanh khi bỏ phần chặn trong app, vì hai cú gửi quá sát nhau, tấm so sánh chưa kịp mở. Nay hai cú cách nhau 0,2 giây, bỏ phần chặn thì bài đỏ.
- Một bài thử của phiếu này xanh ở cỡ thường mà đỏ ở cỡ iPhone 14. App không sai: khung vàng có đổi, nhưng bài thử lấy trung bình màu cả tấm hình rồi so với một mức quá sát. Nay đếm số ô đổi hẳn màu: 50 tới 70 ô ở mọi cỡ máy, cố tình làm hỏng app thì là 0.
- Một bài thử khác lúc xanh lúc đỏ, 2 trên 24 lượt: nó bấm phím mũi tên khi hình của Chọn chỗ chưa hiện ra. Nay đợi hình rồi mới bấm, 24 trên 24. Các bài của phiếu đã chạy lặp thêm 238 lượt lúc máy quá tải, không đỏ lượt nào.

### Dùng sai thử

Bấm qua lại hai nút chín lần liền lúc bài đang chạy. Mở "So hai cách" rồi đóng ngay khi hình chưa vẽ xong. Chạm đúp vào nút mở, vào nút Đóng, vào thẻ của thư viện. Tải lại trang lúc đang so, và đóng app rồi mở lại từ màn hình chính lúc đang so. Đang chụp thường mà kéo người ra khỏi lối đi, rồi kéo về. Đường dẫn trỏ tới thẻ không có, thẻ của tab khác, chỗ không có hai cách. Mất mạng ngay lần mở đầu tiên. Ảnh của thẻ tải hỏng. Bật Giảm chuyển động trên màn 360 × 664.

### Soát chéo

Một agent chưa viết phần này đọc lại mã và bấm thử trên bản đóng gói, năm cỡ màn, máy thường và máy ghì chậm 4 lần. Không có lỗi nặng, không có lỗi vừa. Đã so 390 lượt bật tắt trên các chỗ đã chỉnh dáng, khung, zoom, đã dời, đã lật: lượt nào bật lại cũng ra đúng bài cũ.

- Nhẹ: thẻ "Kéo nền lại gần" bảo người mẫu đứng lệch, mà trong hình đã duyệt người đứng chính giữa. Nay câu là "Người mẫu đứng yên, người chụp lùi xa rồi bấm 3x cho vật ở xa to lên."
- Nhẹ, để nguyên: hai hình của "So hai cách" ghi cùng một dòng ở nhiều chỗ hơn chỗ 5, ví dụ chỗ 1 khi đã chỉnh sang 2x. Phiếu dặn dòng này chỉ ghi số bước và số zoom. Đã ghi vào "Ý để sau".
- Agent đó cố tình làm hỏng app ở 29 chỗ, 10 chỗ không bài thử nào thấy. Đã thêm bài cho 8 chỗ và làm hỏng lại từng chỗ, chỗ nào cũng đỏ. Hai chỗ còn lại: màn Chỉnh dáng không dùng tới chiều sâu, và phần chặn lúc mở tấm so sánh thì bản để viết mã tự chạy hai lần nên che mất.
- Bài `e2e/library.spec.ts` có từ phiếu 2-3 đọc danh sách ngay sau cú bấm, 40 lượt thì đỏ 1. Nay đợi danh sách đổi rồi mới đọc.

GitHub đỏ một lần trước khi gộp, ở bài thử chạm đúp vào thẻ, ba lượt liền trên Chrome. App không sai. GitHub ghi lại màn hình trong lúc thử, nên cú chạm thứ hai phải đợi trang rảnh, tới nơi thì đã quá 0,4 giây, không còn là chạm đúp. Máy cloud không ghi nên không thấy. Nay bài thử gửi hai cú chạm thẳng tới Chrome.

Lượt sau đó GitHub xanh, nhưng trên WebKit có một bài phải chạy lại: "khóa sai…" trong `e2e/settings.spec.ts`, có từ phiếu 2-1. App không sai. Màn Kiểm tra máy còn một dòng đang đo, đo xong thì app bỏ câu "Đã chép báo cáo." vì bản vừa chép đã cũ. Bài thử bấm chép sớm quá nên máy chậm một nhịp là không kịp thấy câu đó. Cho mỗi thao tác chậm thêm 1,1 giây thì lỗi lặp lại đúng y. Nay bài này và hai bài cùng kiểu đợi đo xong rồi mới chép, chạy ở bốn nhịp đều xanh.

Lượt kế tiếp lại có một bài phải chạy lại trên WebKit: "camera trong app › chạy đủ 5 giây", bài mà phiếu 2-4 dặn phải tìm nguyên nhân. Máy cloud nay chạy được đúng bản WebKit của GitHub nên dựng lại được ngay: 12 lượt đỏ 2, lúc đỏ app nói "Hình chạy 0,3 giây rồi đứng yên". App nói đúng. WebKit bản Linux có lúc chỉ hiện khung hình đầu của camera giả rồi đứng, trong khi camera giả vẫn vẽ đều. Trang trống không có app cũng bị: 864 lượt thì 46, đổi bảy cách dựng camera giả vẫn còn. Nguyên nhân là ra lệnh chạy video ngay lúc vừa gắn luồng hình: đợi 0,3 giây rồi mới chạy thì 300 lượt không gặp lần nào. Không đổi app theo cách này vì chưa biết iPhone có bị không. Nay bài thử tự đếm khung hình riêng: video đứng thật thì app phải nói là đứng, rồi bấm thử lại; video chạy đều thì app phải nói đủ 5 giây. Thêm một điều bài cũ không thấy: app chỉ thử nửa giây rồi nói đủ 5 giây thì nay bài đỏ. WebKit chạy 24 lượt liền xanh. iPhone thật dùng bộ chiếu video khác nên không suy ra được, vẫn phải bấm "Thử camera 5 giây" trên máy. Nếu máy thật cũng báo đứng yên thì thử cách đợi 0,3 giây.

### Lỗi đã biết, chưa sửa

- Đã sửa ở phiếu 2-4: chỗ 1 của Phố đèn lồng, màn Chỉnh cách chụp, chọn 1x, bài vừa dặn "Đừng đứng gần rồi để 1x" vừa bảo "Để 1x". Câu nằm trong bộ máy vẽ đang khóa, để khung chat sửa. Có từ trước phiếu này.
- Đã sửa ở phiếu 2-4: đóng app lúc đang so hai cách rồi mở lại, vuốt lùi thì về trang Cảnh, không về bài. Nút "Đóng" trên tấm vẫn đúng. Màn chỉnh cũng vậy từ trước.

### Chỗ tự quyết

Ghi đủ ở mục "Đợt 2, phiếu 2-5" trong `TASKS.md`. Ba chỗ Long nên biết:

- Chỗ nào đang chụp thường thì tính là chỗ Long đã chọn: hỏi AI lại cũng không bị thay.
- Kéo người ra khỏi lối đi hay đổi sang dáng không hợp thì app tự về bài thường và hai nút ẩn đi. Kéo về thì có lại. Nếu lúc đó đang tắt sẵn thì dưới hai nút có câu nói trước là bật lên cũng chưa có chiều sâu.
- Tab "Góc máy" chỉ có thẻ "Máy ngang gối" là có bài mẫu, vì cảnh mẫu chỉ có chỗ đó dạy góc máy. Các thẻ còn lại chỉ để xem.

### So với mẫu

Phần này chưa có mẫu màn, nên đặt cạnh mẫu gần nhất và hình đã duyệt trong `mau/goc-may/`.

- `ghep/2-5-cach-chup.jpg` cạnh mẫu `07`: mọi thứ phía trên giữ nguyên chỗ, thêm đúng một hàng hai nút dưới tên bài, cùng kiểu nút với ba nút Chọn chỗ, Tạo dáng, Cách chụp. Các bước của bài vì vậy nằm thấp hơn một hàng.
- `ghep/2-5-so-hai-cach.jpg` cạnh cặp hình 1x và 3x đã duyệt: tháp to hẳn lên, người giữ nguyên cỡ, đúng ý hình duyệt.
- `ghep/2-5-thu-vien-bon-nut.jpg` cạnh mẫu `11`: hai nút thành bốn, phần dưới không đổi.
- `ghep/2-5-chieu-sau.jpg` và `ghep/2-5-goc-may.jpg`: ảnh trong app là bản chép y nguyên từ `mau/goc-may/`.

Đã nhìn ở 360, 390, 430 và màn thấp 390 × 664: bốn nút vừa một hàng, không cắt chữ, nút cao 44, trang không tràn ngang.

### Lệnh đã chạy

| Lệnh | Kết quả |
| --- | --- |
| `npm run check`, sau khi soát | xanh: 791 test trong 34 file, build được |
| `npm run e2e` trên máy cloud, Chrome, sau khi soát | xanh: 237 trên 237, 6,8 phút |
| Trọn bộ trên Chrome giả làm iPhone 14, trước khi soát | xanh: 236 trên 236, 7,2 phút. Hai lượt trước đó đỏ mỗi lượt một bài thử của phiếu này, nguyên nhân ghi ở trên |
| Bỏ thử từng phần của app xem bài thử có bắt được không | bắt được cả bảy chỗ: dấu tắt, dải thẻ, khung vàng, hai hình so sánh, giữ cách của AI khi lưu, chặn chạm đúp, khoảng cách hai nút |

### Chưa thử được

- iPhone thật: đi hết 7 chỗ có giật không, "So hai cách" hiện nhanh tới đâu, hình có khác nhau rõ dưới nắng không.
- Một cảnh thật do AI gắn chiều sâu. Ở đây chỉ thử bằng câu trả lời giả.
- WebKit chỉ chạy trên GitHub, và ở đó xanh, gồm cả bài mất mạng ngay lần mở đầu tiên mà 18 ảnh vẫn hiện.

## Phiếu 2-6: không mất gì khi ra ngoài, không AI vẫn có chiều sâu

Phiếu: `viec/2-6.md`. Làm ngày 25/12/2026, trên cloud. Đã lấy nhánh chính mới nhất về nhánh này (SPEC bản 8, bộ máy vẽ mới), không vướng chỗ nào.

### Đã làm

- App nằm nền mà Safari cắt kết nối kho dữ liệu thì app tự mở lại, rồi làm nốt việc đang dở: kéo người, tạo cảnh, "Tôi chụp xong rồi", thả tim. Không có câu đỏ, không ra hai bản. Mở lại không được thì tải lại trang, nhiều nhất một lần trong 2 phút, về đúng chỗ đang xem. Còn lượt ghi chưa xong thì đợi.
- App xin iPhone giữ dữ liệu sau khi tạo cảnh, và lúc mở app nếu đã có cảnh. Kiểm tra máy có dòng "Giữ dữ liệu lâu dài", có cả trong "Chép báo cáo".
- Xóa cảnh là bỏ hẳn ảnh, chỗ đứng, gợi ý đang chờ, ảnh thu nhỏ của cảnh đó. Các cảnh xóa từ trước được dọn lúc mở app. Câu hỏi lại đổi theo phiếu.
- Rời Cảnh mới rồi quay lại thì ảnh, số người, ghi chú còn nguyên, tới khi tạo xong cảnh hoặc tắt app.
- Bấm "Không" chỉ cất gợi ý AI đi. Dòng trên cùng là "Đang gợi ý từ thư viện." với nút "Xem gợi ý AI". Bấm thì có ngay, không hỏi AI thêm lượt nào.
- Cảnh không có AI: thẻ nửa người và cận mặt có nền mờ, bài có bước "Đưa người mẫu ra trước ba bước", có "Có chiều sâu", "Chụp thường", "So hai cách". Toàn thân giữ như cũ. Đổi sang dáng phải có ghế, tường thì app bỏ cách này.
- Câu AI nhắc về ảnh nằm trên cùng màn Chọn chỗ, có nút "Đã hiểu". Bấm rồi thì mở lại cũng không hiện nữa.
- Cuối dải thẻ, mỗi tấm chưa có ai có một thẻ "Thêm chỗ" là chính tấm đó với dấu cộng. Chạm thì có người đứng giữa tấm và mở luôn chỗ mới. Cảnh có AI cũng có.
- Cuối bài Cách chụp của một dáng có nút "Tôi chụp xong rồi". Ở Chọn nhanh, dáng chụp trong 24 giờ qua có dấu tích, lần sau app gợi ý dáng khác trước.

### Đo được

Tắt thật tiến trình giữ kho của WebKit quanh từng việc, chạy bản đóng gói, soi cả kho lẫn màn hình, rồi tải lại và soi lần nữa. Đây là WebKit của Playwright trên Linux, không phải iPhone. "Yên" là đứt rồi mới bấm. "Giữa" là kho đứng hình, bấm, rồi mới tắt hẳn.

| Việc | Bản cũ | Bản mới |
| --- | --- | --- |
| Dời người, yên | giữ được | giữ được |
| Dời người, giữa | câu đỏ, mất chỗ vừa dời | giữ được |
| Đứt lúc ngón tay đang kéo | giữ được | giữ được |
| Tạo cảnh năm tấm, yên | "Không lưu được cảnh này", không có cảnh nào | một cảnh, đủ 5 tấm, 3 chỗ |
| Tạo cảnh năm tấm, giữa | "Không lưu được cảnh này", không có cảnh nào | một cảnh, đủ 5 tấm, 3 chỗ |
| "Tôi chụp xong rồi" trong cảnh, yên | giữ được | giữ được |
| "Tôi chụp xong rồi" trong cảnh, giữa | câu đỏ, mất dấu tích và dáng đã chụp | giữ được |
| Thả tim ở thư viện, yên | giữ được | giữ được |
| Thả tim ở thư viện, giữa | câu báo, mất tim | giữ được |
| Đứt hai lần liền | giữ được | giữ được |
| Đứt lúc AI giả đang xem | giữ được, hỏi 1 lượt | giữ được, hỏi 1 lượt |
| Đứt rồi chạm thẻ của tấm phải mở lại | "Không mở được tấm ảnh này" ở 2 thẻ | cả 5 thẻ thấy ảnh |

Bản cũ hỏng 6 trên 12 ca. Bản mới đúng cả 12, và đúng thêm 11 ca chỉ thử trên bản mới: đi đúng từng bước của mục "Đạt khi", "Thêm chỗ" (2), xóa cảnh (2), "Tôi chụp xong rồi" ở một dáng (2), đang soạn cảnh ở màn khác, hình nhỏ của thư viện, kéo người rồi rời cảnh và mở lại liền (2).

Lúc đứt, kho báo `UnknownError: An internal error was encountered in the Indexed Database server`. Ảnh đang mở cũng hỏng theo, báo `NotFoundError` hoặc `NotReadableError`, vì WebKit để nội dung ảnh cùng tiến trình với kho. Phiếu chưa nói tới điều này. Chỉ mở lại kho mà không lo phần ảnh thì cảnh còn đó nhưng thẻ của tấm khác báo "Không mở được tấm ảnh này".

Xóa cảnh, đo trên WebKit, bốn cảnh năm tấm rồi xóa ba:

| | Bản cũ | Bản mới |
| --- | --- | --- |
| File kho khi có bốn cảnh | 4,71 MB | 4,71 MB |
| Trống bên trong sau khi xóa ba cảnh | 0 MB | 3,47 MB |
| File kho sau khi tạo lại ba cảnh | 8,19 MB | 4,72 MB |

File kho không tự nhỏ lại: chỗ trống nằm bên trong, cảnh sau dùng. Nên số "Dung lượng đã dùng" ở Kiểm tra máy không giảm ngay sau khi xóa.

Nâng từ bản trước lên bản này ở cùng địa chỉ, kho có hai cảnh đã xóa và hai cảnh còn dùng: hai cảnh đã xóa còn 0 tấm, hai cảnh còn dùng giống từng byte, mở ra đủ chỗ, không câu đỏ.

### Lỗi tự tìm ra, đã sửa

- Kho đứt thì ảnh đang giữ trong bộ nhớ cũng hỏng, xem ở trên. Nay app nhớ thêm một bản của từng tấm để dựng lại. Hình nhỏ của dáng ở thư viện cũng tự có lại. Đứt đúng lúc trình duyệt đang mở dở một tấm thì app dựng lại tấm đó rồi mở thêm một lần.
- Kho vừa mở lại, app ghi rồi đọc liền thì đọc ra bản cũ. Dấu tích ở Chọn nhanh vì vậy không hiện, tải lại mới thấy, và danh sách cảnh có thể thiếu cảnh vừa tạo. Nay lần đọc đứng đúng sau lần ghi.
- Rời Thư viện đúng lúc một hình nhỏ tới lượt vẽ mà máy đang bận: từ đó Thư viện và Chọn nhanh không vẽ thêm hình nào, tới khi tải lại trang. Có từ phiếu 2-3, thấy nhờ một dòng lỗi lúc tự bấm thử. Mã cũ đỏ 3 trên 3 ở cả Chrome và WebKit.
- Chạm đúp lúc máy đang bận: trình duyệt giao cả hai lần đặt tay rồi mới tới hai cú bấm, nên cú thứ hai lọt qua phần chặn có từ đợt 1 (`src/ui/edit/second-tap.ts`). Chạm đúp "Không" vì vậy bấm luôn "Xem gợi ý AI". Đã sửa, có bài thử cho cả hai thứ tự.
- Thêm chỗ ở tấm 4 rồi chọn "Ghế" hoặc "Tường" thì chỗ của app ở tấm khác biến mất, vì phần chọn dáng chỉ bù cho đủ ba. Nay bù đủ số chỗ đang có.
- Đang "Chụp thường" mà đổi sang dáng tựa tường thì dấu tắt chiều sâu còn nằm lại trong máy, dù chỗ đó không còn cách nào để tắt.
- Câu báo máy đầy ở Chọn nhanh nằm đầu trang, đang cuộn xuống thì không thấy. Nay câu nổi trên cùng màn như ở thư viện.
- Kho im hẳn thì app giữ một nhịp đếm 0,1 giây chạy mãi, tốn pin. Nay hết hạn là dừng.
- Rời màn thì app trả ngay bộ nhớ của ảnh, đúng lúc Safari có khi còn đang mở dở tấm đó, bảng điều khiển báo không tải được. Có từ trước phiếu này: mã cũ đỏ 12 trên 48 lượt. Nay trả sau 10 giây, 48 trên 48 lượt xanh.
- Ba bài thử có từ trước lúc xanh lúc đỏ trên WebKit vì không đợi đủ. Hai bài chạm khi màn chỉnh chưa đóng, khi khung ảnh đang thay: cho app chậm lại 0,3 tới 0,4 giây thì bài cũ đỏ 4 trên 4, bài mới xanh 4 trên 4. Bài "Tải bản mới" nạp lại trang đúng lúc trình duyệt đang hỏi bản mới: hỏng 3 trên 20, đợi hỏi xong thì 0 trên 20. Chỗ này là tật của WebKit, xem mục "Lỗi đã biết".
- Một bài thử của phiếu này cũng vậy: đọc danh sách dáng sớm quá, 6 lượt WebKit thì đỏ 2. Nay đợi danh sách đổi xong rồi mới đọc, 24 trên 24.
- Khung chat tìm ra lúc làm phiếu 2-8 trên mã của phiếu này: máy vừa ghi được trở lại mà bấm hai cái liền vào cùng một chỗ thì bản cũ có thể ghi sau bản mới. Trên màn vẫn đúng, tải lại mới thấy sai. Đã sửa trong `src/core/save-queue.ts`, có bài thử. Bấm loạn 60.000 lượt trên máy tính: mã cũ sai 1.061 lượt, mã mới 0.
- Bài thử chạm đúp ở màn chỉnh có lần đỏ trên WebKit của GitHub: Playwright chụp lại trang trước mỗi cú chạm, máy yếu thì hai cú chạm cách nhau hơn 1 giây nên không còn là chạm đúp. Nay tắt phần chụp đó cho WebKit. Ép còn một lõi yếu: trước 1,1 tới 1,6 giây giữa hai cú, nay 0,3 tới 0,5 giây, sáu bài chạm đúp xanh cả.
- Bài thử "máy đầy lúc thêm" cũng có lần đỏ trên GitHub vì lý do ngược lại: trên màn thấp, nút "Lật người" cuộn tới sát chỗ vừa chạm, hai cú cách nhau dưới 0,4 giây nên app coi là chạm đúp và bỏ cú sau, đúng như đã định. Nay bài thử đợi đủ 0,4 giây rồi mới chạm: trước đỏ 4 trên 6, nay xanh 30 trên 30.
- Khoanh quanh một vật lúc máy đang bận thì app mất gần hết nét khoanh, chỉ còn hai tới năm điểm, nên coi đó là một cái chạm và có lúc gọi khung cửa là "Bức tường". Có từ lúc có màn chọn vật (trang thử), lộ ra nhờ một bài thử đỏ 1 trên 296 trên WebKit. Nay màn này nhận đủ mọi chỗ ngón tay đi qua, kể cả các chỗ trình duyệt gom lại báo một lần. Bỏ nửa nào của phần sửa thì bài thử mới cũng đỏ, đủ cả hai thì 80 trên 80 lượt WebKit xanh. Hai màn chỉnh dáng, chỉnh khung chạy như cũ.

### Soát chéo

Một agent khác, không viết phần này, đọc lại mã và tự bấm thử trên Chrome và WebKit, có tắt thật kho dữ liệu. Không có lỗi nặng. Ba lỗi dưới đây đều có bài thử đỏ trước rồi mới sửa.

| Lỗi | Mức | Đã sửa |
| --- | --- | --- |
| Máy đầy, bấm "Xem" gợi ý AI hoặc chọn món đồ, rồi bấm "Thêm chỗ". Máy hết đầy thì câu đỏ tắt, nhưng tên cảnh, câu AI nhắc hoặc món vừa chọn không vào máy, tải lại là mất | Vừa | "Thêm chỗ" mang theo cả phần còn đang đợi ghi. Hai bài thử |
| Máy ghi chậm, bấm "Xem", "Đã hiểu" rồi "Thêm chỗ" liền nhau thì mở lại cảnh, câu AI nhắc hiện lại | Nhẹ | Lúc ghi mới đọc câu nhắc, lấy đúng thứ đang thấy trên màn. Một bài thử |
| Thả tim lúc máy đầy thì câu đỏ theo sang mọi màn Dáng, còn mãi dù máy đã hết đầy | Nhẹ | Câu đó hiện đủ hai giây rồi thì màn mở sau không nhắc lại. Bài thử có sẵn được nối thêm |

Các phần khác đều đúng: kho bị cắt tám kiểu quanh lúc kéo người, 80 vòng bấm dày với kho tắt ở lúc bất kỳ, đi ngẫu nhiên màn Chọn chỗ bốn lượt 35 bước, 312 vòng bấm nhiều nút lúc máy đầy, đứt, chậm. Dọn cảnh cũ lúc nâng bản: 8 trên 8 lượt cảnh còn dùng y nguyên, cảnh đã xóa còn 0 byte ảnh. Vào ra Cảnh mới 40 lần với năm tấm 12 triệu điểm ảnh thì bộ nhớ trở về mức cũ. Hai chỗ sửa cuối (nét khoanh, câu đỏ của tim) cũng được soát riêng: 400.000 chuỗi chạm ngẫu nhiên, màn Chỉnh dáng và Chỉnh cách chụp nhận y hệt như trước.

### Dùng sai thử

Bấm "Gợi ý cho tôi" bốn cái liền lúc mất mạng: ra đúng một cảnh. Bấm "Thêm chỗ" năm cái liền: thêm đúng một chỗ. Chạm đúp "Không", "Đã hiểu", "Tôi chụp xong rồi": chỉ tính cú đầu. Chọn ba file mà một file không phải ảnh, ghi chú dài hơn 200 chữ, đi qua ba màn rồi lùi về. Kéo người quá mép ảnh. Xóa cảnh rồi lùi về đúng cảnh đó. Cảnh 2 người, 3 người có năm tấm, thêm chỗ ở cả hai tấm trống rồi mở đủ năm bài. Máy đầy lúc tạo cảnh và lúc ghi dấu đã chụp. Bấm từng dòng của phiếu trên bản đóng gói: 137 điều mỗi cỡ, ở 360 × 780, 390 × 844, 430 × 932, 390 × 664 và lúc giảm chuyển động, đúng hết.

### Làm hỏng thử

Trong một bản chép riêng của kho, làm hỏng app ở 111 chỗ, mỗi lần một chỗ. Lượt đầu có 104 chỗ, 8 chỗ không bài nào thấy: đã thêm bài hoặc sửa bài cho cả tám. Lượt cuối 111 trên 111 đỏ. Người soát làm hỏng thêm và tìm ra bảy chỗ nữa không bài nào thấy mà người dùng sẽ thấy: nét khoanh (2), câu đỏ theo sang màn trước, hỏi AI xong hoặc xóa cảnh rồi mà app vẫn không dám tải lại trang (2), đồng hồ máy bị vặn lùi, rời Cảnh mới rồi vẫn bị kéo vào cảnh. Đã thêm bài, làm hỏng lại thì cả bảy đỏ. Thêm một lượt bỏ lần lượt 15 chỗ bọc `withRevive` trong `src/data/db.ts`: chỗ nào cũng có bài đỏ.

| Việc | Số chỗ | Ví dụ |
| --- | --- | --- |
| 1. Kho đứt | 43 | không mở lại kho, chạy lại ngược thứ tự, tạo cảnh bằng `add`, tải lại không giới hạn 2 phút, đang chờ AI vẫn tải lại, đọc chen lên trước lần ghi, mở ảnh bằng bản đã hỏng |
| 2. Giữ dữ liệu | 6 | không xin sau khi tạo cảnh, máy không có API thì ném lỗi, Kiểm tra máy luôn nói "Có" |
| 3. Xóa cảnh | 11 | giữ lại ảnh gốc, xóa luôn ảnh mẫu của dáng, dọn cả cảnh còn dùng, mở app không dọn |
| 4. Cảnh mới | 10 | rời màn là bỏ hết, bấm lần nữa thêm một cảnh, đang soạn vẫn mời tải bản mới |
| 5. "Không" | 7 | vứt gợi ý, "Xem gợi ý AI" đi hỏi lại, chạm đúp rơi vào nút mới |
| 6. Chiều sâu | 5 | toàn thân cũng tách khỏi nền, đổi sang dáng tựa tường vẫn giữ, dấu cũ còn nằm trong máy |
| 7. AI nhắc | 4 | "Đã hiểu" không vào máy, hiện cả câu tả cảnh |
| 8. "Thêm chỗ" | 13 | chạm đúp thêm hai chỗ, lặp lại dáng đã dùng, thẻ vẽ tấm khác, không cuộn về thẻ mới |
| 9. Dáng đã chụp | 9 | không ghi giờ chụp, dấu tích không hết sau 24 giờ, máy đầy mà không báo |
| Ảnh và hình nhỏ | 3 | trả bộ nhớ ngay lúc rời màn, không bao giờ trả, ô đã gỡ khỏi trang vẫn xếp hàng vẽ |

Tám chỗ lúc đầu không bài nào thấy: còn lượt ghi mà vẫn tải lại trang; lượt đã bỏ về sau vẫn được tính; việc mới không đợi lượt mở lại; ảnh gửi AI đọc từ bản đã hỏng; rời Cảnh mới thì thôi đọc ảnh; chỉ có ghi chú vẫn mời tải bản mới; chỉ đổi số người thì không mời; thẻ của tấm ngang vẽ khung dọc.

### Bài thử cũ phải đổi

- Hai bài làm hỏng lệnh `add` lúc tạo cảnh nay làm hỏng `put`, vì phiếu bảo ghi bằng `put`.
- Bài "xóa mềm" nói dữ liệu còn sau khi xóa: phiếu bảo xóa hẳn, nên nay bài nói cảnh đã xóa thì không thấy, không sửa được. Hai bài so byte ảnh trước đây coi hai tấm khác nhau là giống, nay so thật từng byte.
- Bài "không xem thì bỏ" gợi ý AI nay là cất đi chứ không vứt.
- Bài đếm thẻ của dải không tính thẻ "Thêm chỗ". Riêng bài "năm ảnh 12 triệu điểm ảnh" đợi bốn thẻ thay vì ba, vì tấm thứ tư có thẻ "Thêm chỗ".
- Bài "kho trả lời chậm mà đã chạm tim" (phiếu 2-3) giữ lại câu trả lời của kho 2 giây rồi mới đưa cho app. Nay app đọc trong một phiên, nên cách giả đó thành ra phiên đóng trước khi có câu trả lời, điều trình duyệt thật không bao giờ làm. Nay bài thử giữ phiên mở cho tới khi đọc xong. Cách giả mới xanh với cả cách đọc cũ lẫn mới, bỏ khúc "vừa chạm thì đọc lại" thì đỏ.
- Bài "ghi xong rồi kho mới đứt" làm hỏng phiên đầu tiên. Nay phiên đầu là phiên đọc, nên bài nhắm đúng phiên ghi đầu tiên.

### Chỗ tự quyết

Ghi đủ ở mục "Đợt 2, phiếu 2-6" trong `TASKS.md`. Bốn chỗ Long nên biết:

- Còn thứ chưa vào máy, hoặc AI đang xem, hoặc đang soạn cảnh, thì app không tự tải lại trang dù kho hỏng. Nó cứ 2 giây thử lại một lần.
- Chỗ thêm bằng thẻ "Thêm chỗ" chưa bỏ đi riêng được, muốn bỏ thì phải xóa cả cảnh. Đã ghi vào "Ý để sau".
- Bấm nhầm "Tôi chụp xong rồi" ở một dáng thì chưa gỡ được, 24 giờ sau dấu tích tự hết.
- Đang có ảnh trong Cảnh mới thì trang Cảnh chưa mời "Tải bản mới", vì tải bản mới là mất ảnh đang chọn.

### So với mẫu

Các phần này chưa có mẫu riêng, nên đặt cạnh mẫu gần nhất.

- `ghep/2-6-ai-nhac.jpg`, `ghep/2-6-xem-goi-y-ai.jpg` cạnh mẫu `05`: thêm một dải chữ trên cùng, cùng kiểu với cảnh không AI, ảnh thấp xuống 52 điểm. Phần dưới giữ thứ tự, cỡ, màu.
- `ghep/2-6-them-cho.jpg` cạnh mẫu `05`: thẻ "Thêm chỗ" cao bằng, bo góc bằng, chữ bằng thẻ có người, khác ở dấu cộng và không có số. Tấm ngang thì thẻ ngang.
- `ghep/2-6-khong-ai-chieu-sau.jpg` cạnh mẫu `07`: giống bài có chiều sâu của phiếu 2-5, thêm hàng hai nút dưới tên bài.
- `ghep/2-6-mot-dang-chup-xong.jpg` cạnh mẫu `07`: nút cuối bài cùng cỡ, cùng màu với nút trong cảnh.
- `ghep/2-6-giu-du-lieu-chua.jpg`: Kiểm tra máy không có mẫu, đặt cạnh mẫu `03` để so lề, chữ, nút. Dòng mới cùng kiểu các dòng khác.
- `ghep/2-6-chon-nhanh-dau-tich.jpg` cạnh mẫu `11`: dấu tích cùng kiểu với thẻ đã chụp trong cảnh.

Ảnh từng màn ở 360, 390, 430 nằm trong `man/2-6-*.jpg`. Đã mở từng ảnh ra nhìn: không cắt chữ, trang không tràn ngang, không nút nào thấp dưới 44.

### Lệnh đã chạy

| Lệnh | Kết quả |
| --- | --- |
| `npm run check` | xanh: 973 test trong 40 file, build được |
| `npm run e2e` trên máy cloud, Chrome, trước khi sửa nút "Tải bản mới" | xanh: 297 trên 297, không bài nào phải chạy lại |
| Trọn bộ trên WebKit của máy cloud, đúng bản GitHub dùng, trước khi sửa nút "Tải bản mới" | xanh: 297 trên 297, không bài nào phải chạy lại |
| `e2e/new-version.spec.ts` sau khi sửa nút "Tải bản mới" | xanh: Chrome 13 trên 13, WebKit chạy ba lần 39 trên 39 |
| Ba bài thêm hoặc siết sau hai lượt đó, trên WebKit | bài khoanh 10 lượt, hai bài kia 8 lượt, xanh hết |
| Bài mới và bài vừa đổi, mỗi bài 6 lượt | Chrome 384 trên 384. WebKit 382 trên 384: hai lượt đỏ cùng một bài thử đọc danh sách sớm quá, sửa rồi chạy lại 24 trên 24 |
| Bài mới và bài vừa đổi, mỗi thao tác chậm thêm 1,1 giây | 64 trên 64 |
| Bài mới và bài vừa đổi, mã trong trang chạy chậm | 59 trên 59 |
| Tắt thật tiến trình giữ kho của WebKit, bản đóng gói | 23 trên 23 ca đúng cả kho lẫn màn hình |
| Làm hỏng thử | 111 trên 111 đỏ |

Các lượt trọn bộ đỏ trước đó, để ai soát biết: WebKit 295 trên 296, bài khoanh vật, là lỗi thật của app, đã sửa. WebKit 278 trên 282, bốn bài có từ trước phiếu này, nguyên nhân ghi ở mục "Lỗi tự tìm ra". Chrome 290 trên 291, bài đợi ba thẻ. Rồi mỗi trình duyệt 291 trên 293, hai bài giả kho chậm sai cách. Lượt GitHub đầu tiên: Chrome 299 trên 299, WebKit 298 xanh ngay, một bài phải chạy lại mới xanh. Đó là bài "lỗi không ai bắt vào sổ" có từ phiếu 2-1: bài thử sang màn khác khi lỗi thứ hai chưa kịp nổ, app ghi đúng là hai chỗ khác nhau. Lúc máy bận bài cũ đỏ 23 trên 100, sửa cho đợi lỗi nổ xong thì xanh 100 trên 100. Lượt GitHub thứ hai: Chrome 299 trên 299, WebKit 298 xanh ngay, một bài khác phải chạy lại, là lỗi thật của app: xem "Nút Tải bản mới" ngay dưới. Không bài nào được sửa bằng cách tăng số lần chạy lại.

Nút "Tải bản mới" không hiện (có từ trước đợt 2): bản mới đã nằm sẵn trong máy, nhưng WebKit có lúc quên báo cho trang vừa mở, mà app thì chỉ ngồi đợi lời báo đó. Ra ngoài rồi quay lại cũng không thấy, phải mở lại app. Chạy 1.000 lượt lúc máy bận thì gặp 44. Nay app hỏi xong thì tự nhìn trong máy (`src/app/new-version.ts`): chạy lại 1.000 lượt còn 1, lượt đó WebKit giữ cho thẻ thứ hai thông tin cũ nên app không có cách nào biết, mở lại là hết. Bài thử mới giả đúng cảnh quên báo, đỏ với mã cũ trên cả hai trình duyệt.

Bài "vẫn mở được app và xem được bài của cảnh mẫu" lúc mất mạng đỏ 1 trên 598 lượt trên máy cloud. App không thiếu gì: trình duyệt đang hỏi "có bản mới chưa" bằng hai câu liền nhau, mạng đứt giữa hai câu. Cố ý cắt đúng chỗ đó 12 lượt thì cả 12 lượt app vẫn mở và chạy đủ. Bài thử nay bỏ qua cả hai câu hỏi, không riêng câu đầu.

### Chưa thử được

- iPhone thật. Safari cắt kho lúc nào, sau bao lâu, là điều chỉ máy thật mới có. Ở đây dựng lại bằng cách tắt tiến trình giữ kho, câu lỗi khác câu trên iPhone vài chữ nhưng cùng khớp mẫu phiếu ghi.
- iPhone có trả lời "Có" ở dòng "Giữ dữ liệu lâu dài" không. WebKit ở đây luôn trả lời "chưa".
- Khóa AI thật. Mọi lần hỏi AI ở đây đều là câu trả lời giả.

### Lỗi đã biết

Phiếu 2-4 đã sửa điều thứ hai, thứ ba, thứ tư và điều cuối. Ba điều đầu chỉ gặp khi kho dữ liệu chết và mở lại cũng hỏng. Hơn 100 lần tắt thật kho của WebKit chưa lần nào ra tình huống đó, phải dựng giả mới thấy.

- Thả tim hoặc bấm "Tôi chụp xong rồi" ở một dáng: câu đỏ hiện chừng 2 giây rồi trang tự tải lại, tim hoặc dấu tích đó mất, chạm lại thì được. Bản cũ thì tim vẫn sáng dù chưa lưu và chạm lại mãi cũng hỏng.
- Đang có ảnh ở Cảnh mới mà đứng ở trang Cảnh: câu "Không mở được danh sách cảnh. Đóng app rồi mở lại." còn đó dù kho đã sống lại. Sang màn Dáng rồi về là hết. Đừng đóng app lúc này, vì đóng là mất ảnh đang chọn.
- Cảnh ghi xong thật mà máy không kịp báo: app nói "Không lưu được cảnh này", bấm lại thì ra hai cảnh, một cảnh không có chỗ đứng. Bản cũ cũng để lại cảnh trống đó.
- Máy đầy, thả tim rồi về trang Cảnh ngay, hơn 2 giây sau mới mở lại Dáng: tim đã tắt mà không có câu báo. Bản cũ cũng vậy.
- WebKit: tải lại trang đúng lúc trình duyệt đang hỏi bản mới thì có lúc bản mới kẹt ở khúc cài, nút "Tải bản mới" không hiện. Lúc máy bận gặp 50 trên 300 lượt, tải lại trang lần nữa cũng chưa hết, sửa ở app không đổi được. App cài ở màn hình chính không có nút tải lại trang nên khó gặp. Chưa thử tắt hẳn app rồi mở lại có hết không.
- Chuyển trang lúc app vừa mở, đang tải nốt phần hỏi AI, thì "20 lỗi gần nhất" có khi thêm dòng "Tải phần hỏi AI". Vô hại, có từ phiếu 2-2.

### Ghi cho phiếu sau

- Phiếu 2-4: lỗi trong `kiem-thu-duet.md` và `kiem-thu-duet-2-5.md` chưa đụng tới ở đây, kể cả các câu chữ đã quyết sẵn ở mục 15, 16, 19. Lỗi bản mới kẹt ở trên cũng nên xem lại ở phiếu đó.
- Phiếu 2-4: bốn chỗ làm hỏng mà chưa bài nào đỏ, nên thêm bài: `owed` trong `SceneScreen.tsx` xóa quá sớm hoặc không bao giờ xóa; đọc năm ảnh cùng lúc thay vì từng tấm (`NewSceneScreen.tsx`); kho đóng mà bị cấm tự mở lại (`revive.ts`); dọn cảnh cũ làm đổi ngày sửa (`db.ts`).
- Phiếu 2-7: `save` trong `SceneScreen.tsx` luôn ghi chiều sâu đang có của chỗ đó. Màn chọn vật trả về chiều sâu mới thì phải đưa qua tham số thứ hai `more`, nếu không bản cũ đè lên.
- Phiếu 3-3: bản sao lưu cũ không làm cảnh đã xóa sống lại, vì dòng của cảnh vẫn còn với `deletedAt`. Nhưng ảnh `da_chup` của cảnh đó mà nằm trong bản sao lưu thì nhập vào sẽ thành ảnh không của cảnh nào. Lúc nhập nên bỏ qua.

### Long thử trên iPhone

1. Mở một cảnh, sang app Camera vài phút, khóa màn hình một lúc, quay lại. Cảnh còn đúng chỗ, kéo người vẫn giữ?
2. Tắt mạng, tạo cảnh từ ba tấm, mở thẻ 2, vào Cách chụp, bấm "So hai cách".

## Phiếu 2-4: nối và soát

Phiếu: `viec/2-4.md`. Làm ngày 26/12/2026, trên cloud.

### Đã làm

- Đi hết mọi màn ở bảng SPEC mục 4 trên bản đóng gói, cả Chrome lẫn WebKit: màn nào cũng có lối vào, nút lùi trên màn và nút lùi của máy đều về đúng nơi, tắt app rồi mở lại thì đúng chỗ. Đường dẫn hỏng, cảnh đã xóa, dáng không có thì có câu nói rõ và nút về.
- Sửa lỗi "The image source is detached": mở tấm hỏng thì app bỏ luôn tấm đang nhớ. Bài thử làm đúng như phiếu, lặp mười lần.
- 20 lỗi Duet tìm ra và 11 lỗi của phiếu 2-5: xem hai bảng dưới. Mục "Long báo" trong `TASKS.md` lúc này đang trống.
- Tắt mạng ở từng bước: trước khi mở app, trước khi bấm "Gợi ý cho tôi", lúc câu xin phép đang hiện, giữa lúc đợi AI, lúc đang xem bài. Bước nào cũng đi tiếp được, có mạng lại thì app tự hỏi AI đúng một lần.
- Một bài thử mới đi trọn một buổi (`e2e/whole-trip.spec.ts`): mở app, dán khóa, chụp ba tấm, AI trả lời, xem hai bài, chỉnh dáng, đánh dấu đã chụp, làm ngay cảnh thứ hai lúc AI hết lượt, tắt app rồi mở lại.
- Tìm trong mã và trong `dist`: không có `ctx.filter`, `target="_blank"`, `grabFrame`, chuỗi giống khóa, email.

### 20 lỗi Duet thử trên bản web

| Mục | Kết quả |
| --- | --- |
| 1 | Đã sửa. Kéo người quá mép thì người dừng lại, chân luôn trong ảnh, thân còn thấy ít nhất một nửa. Nhóm tính theo người ngoài cùng. Đổi dáng, lật người, chụm to, chỉnh tay chân cũng theo luật này |
| 2, 3, 4, 5, 13, 18, hai câu đầu mục 20 | Khung chat đã sửa trong bộ máy vẽ. Mở xem lại từng mục, đúng cả |
| 6 | Đã sửa. Chân người ở phần dưới hình thì câu nhắc lên đầu hình |
| 7 | Đã sửa. "Không có gì" chỉ ra dáng đứng tự do. Hết dáng mới thì nút thành "Xem lại từ đầu" |
| 8 | Đã sửa. Chưa có khóa thì nút ghi "Hỏi AI", bấm vào là tới chỗ dán khóa kèm cách lấy khóa |
| 9 | Đã sửa. Lọc theo lan can thì có hai nhóm "Cần lan can" và "Cũng hợp" |
| 10 | Đã sửa. Tìm "dựa" hay "tựa" ra như nhau |
| 11 | Đã sửa. Tựa ghi "21 trong 32 dáng" |
| 12 | Đã sửa. Cảnh chưa có tên thì hiện "Cảnh 25/12, 10:30", cảnh cũ cũng vậy |
| 14 | Đã sửa. Ô ghi chú cao theo chữ tới ba dòng, có số đếm, dán dài thì cắt ở hết từ, chỉ cắt phần vừa dán |
| 15, 16, 17, 19 | Đã đổi câu chữ đúng như bảng trong phiếu |
| 20, phần còn lại | Đã sửa. Ô chọn model là câu nói thường, tên model nhỏ ở dưới |

### 11 lỗi Duet thử phiếu 2-5

| Lỗi | Kết quả |
| --- | --- |
| 1. Chọn 1x mà bài vẫn dạy chiều sâu | Đã sửa. Tự chọn 1x ở chỗ "Kéo nền lại gần" thì ra bài thường, chọn lại 2x hoặc 3x thì bài cũ trở lại. Chỗ vật cao mà app vốn để 1x thì bấm 1x là không đổi gì |
| 5. Hai thẻ gối và hông dặn trùng nhau | Đã sửa câu trên hai thẻ. Tên bài "Góc máy thấp" do bộ máy đặt, để khung chat xem |
| 8. Chữ khó hiểu | Đã sửa câu thẻ "Ngược sáng". Câu "Giữa phố, quay về tòa tháp" nằm trong dữ liệu cảnh mẫu, để khung chat xem |
| 9. Bài vẫn chạy sau hộp So hai cách | Không dựng lại được. Người soát thử thêm 7 cách trên cả Chrome và WebKit, bài đứng yên cả |
| 11. Mở `#/canh/mau-sau` không kèm `?cho=1` thì ra trang trắng | Đã sửa. Lượt đầu ghi là không dựng lại được, người soát dựng lại được: lần đầu mở, ảnh tải lâu thì khung trống, không chữ nào. Nay quá một giây thì hiện "Đang mở ảnh", ảnh về thì mất |
| 7. Chụp thường làm mất dòng "Đứng" | Cố ý để vậy: AI viết dòng đó cho cách có chiều sâu |
| 2, 3, 4, 6, 10 | Nằm trong bộ máy vẽ hoặc ảnh đã khóa, để khung chat xem |

### Lỗi nhỏ đã biết từ các phiếu trước

- Chọn thẻ khác rồi bấm nút ngay lúc máy bận: nút nay áp lên thẻ đang chọn đúng lúc bấm. Gồm "Lật người", đổi dáng, mở hai màn chỉnh, đổi hình.
- Bấm "Không gửi" rồi lùi ngay: trang Cảnh tự đọc lại khi cảnh đó ghi xong, có đủ số chỗ.
- Cảnh vừa mở, chọn món đồ rồi tắt hẳn app: trước mất 0,55 giây mới vào máy, nay 0,2 giây. Máy chậm bốn lần thì 2,4 giây còn 0,95. Không về 0 được vì kho cần vài nhịp để ghi.
- Tắt app lúc đang chỉnh dáng, chỉnh cách chụp hay so hai cách: mở lại rồi vuốt lùi thì đóng tấm đó, ở lại cảnh.
- Trang Cảnh không đọc được danh sách: app tự thử lại mỗi 3 giây, kho sống lại là có, khỏi đóng app.
- Cảnh đã vào máy mà máy báo hỏng: bấm lại thì ghi đè đúng cảnh đó, không thành hai cảnh.
- Máy đầy, thả tim rồi rời màn ngay: câu báo để dành cho màn mở sau.
- "Tải phần hỏi AI" thôi ghi vào 20 lỗi gần nhất.
- "Camera trong app, chạy đủ 5 giây": nguyên nhân đã tìm ra và sửa bài thử ở phiếu 2-5, không làm lại.

### Lỗi tự tìm ra, đã sửa

- Chạm đúp nút sang màn khác thì cú thứ hai trúng nút của màn mới. Chạm đúp "Không có mạng? Chọn nhanh một dáng" là app tự trả lời luôn câu "Đang ở đâu?", chạm đúp "Xem thử với cảnh mẫu" là nhảy thẳng vào Tạo dáng. Máy chậm thì thành hai bước lùi. Nay cú thứ hai bỏ qua ở mọi nút sang màn khác (`src/ui/edit/second-tap.ts`).
- Màn "Không mở được màn này" chỉ có nút "Tải lại". Màn hỏng vì chuyện khác mạng thì tải lại vẫn hỏng, mà app cài ở màn hình chính không có thanh địa chỉ để tự đi ra. Nay có thêm nút "Về trang Cảnh".
- Nhãn trên thẻ kết quả lúc vừa mở hiện một cỡ rồi đổi sang cỡ khác. Nay để trống tới khi biết chắc.
- Máy rộng 360: câu "Đã chụp 1 trong 5 chỗ" và "Không có mạng? Chọn nhanh một dáng" rớt xuống dòng một chữ. Nay vừa một dòng.

### Soát chéo

Một agent khác, không viết phần này, đọc lại mã và tự bấm thử trên Chrome và WebKit. Không có lỗi nặng. Tìm ra 5 lỗi vừa, 8 lỗi nhẹ, 5 bài thử yếu. Phần lớn có từ trước phiếu này. Đã sửa cả 5 lỗi vừa và 5 lỗi nhẹ, lỗi nào cũng gặp lại trước rồi mới sửa và có bài thử.

| Lỗi | Mức | Đã sửa |
| --- | --- | --- |
| 1. Người ở mép hình, đổi dáng, lật người hoặc chụm to thì chân lại ra ngoài | Vừa | Cả ba theo cùng luật mép như lúc kéo, thêm lúc chỉnh tay chân, lúc chọn món để dựa và chỗ app tự đặt. Người đang nằm gọn thì không nhích. Mở cảnh cũ ra xem thì người đứng yên. Chụm to thì dừng khi hết chỗ, không giật |
| 2. Chỗ có vật cao, bài "Lấy trọn phía sau" vốn để 1x. Bấm 1x thì mất luôn bài và các nút chiều sâu | Vừa | Bấm đúng số app đã chọn thì coi như không đổi. Cảnh đã lưu 1x từ bản cũ mở ra cũng có lại bài |
| 3. Bấm "Bậc thềm" mà dưới tên dáng lại ghi "Dáng này cần ghế" | Vừa | Dáng dùng được món vừa bấm thì câu nói đúng món đó. Ở Chọn nhanh, Thư viện, màn một dáng và bài chụp cũng vậy |
| 4. Dời người đi xa bằng nhiều lần kéo ngắn thì lời AI viết cho chỗ cũ vẫn còn | Vừa | So với chỗ AI đặt người, không so với lần kéo ngay trước |
| 5. Chạm đúp nút lùi "Về 3 dáng vừa ra" là lùi hai màn, mất ba dáng | Vừa | Mọi nút lùi trên màn báo đã đổi màn ngay lúc bấm |
| 6. Dán dài vào giữa ghi chú thì mất phần đã viết ở cuối, con trỏ nhảy xuống cuối | Nhẹ | Chỉ cắt phần vừa dán. Con trỏ ở lại đúng chỗ. Đang ghép dấu thì không sửa ô |
| 7. Khóa AI sai mà không có lối sang chỗ dán khóa | Nhẹ | Thêm nút "Mở Cài đặt" cạnh "Hỏi AI lại" |
| 8. Trang Cảnh tự hỏng thì chỉ có "Tải lại" | Nhẹ | Thêm nút "Mở Cài đặt", từ đó tới được "Chép báo cáo" |
| 10. Màn Chỉnh cách chụp đang để 1x thì câu dưới hình khác câu của bài | Nhẹ | Câu lấy từ đúng bài sắp ra. Chọn lại 3x thì khung vẫn chừa chỗ cho vật ở xa |
| 11. Lần đầu mở cảnh mẫu, ảnh tải lâu thì khung trống không chữ | Nhẹ | Quá một giây thì hiện "Đang mở ảnh" |

Sửa lỗi 2 thì lộ ra thêm một chỗ: kéo khung ở "Kéo nền lại gần" làm zoom rơi từ 3x về 1x, bài thành vừa dặn lùi xa vừa dặn bấm 1x. Nay kéo khung thì giữ nguyên zoom đang dùng.

Chạy lặp bài thử thì lộ ra một lỗi nữa, có từ phiếu 2-3: vừa mở app đã bấm "Chọn nhanh một dáng" thì danh sách cảnh hiện ra đẩy nút xuống dưới, ngón tay bấm trượt vào chỗ khác. Bài thử gặp 2 trong 60 lần. Nay nút đợi danh sách ra rồi mới hiện, quá một giây mà kho chưa trả lời thì vẫn hiện.

Năm bài thử yếu đã thêm đủ: đổi dáng ngay sau khi chạm thẻ khác, rời trang Cảnh thì thôi thử lại, 0,5x, Chọn nhanh mượn dáng đang hiện sau cùng, mở lại app không chui vào màn vừa hỏng.

Agent đó đọc và bấm thử lại toàn bộ phần sửa: mười lỗi trên đã hết. Tìm thêm một lỗi nhẹ do chính phần sửa gây ra: người đã to sẵn tới mức không chỗ nào trong hình chứa hết (chỉ có ở cảnh từng chụm rất to ở bản cũ), chụm to thêm thì nhảy lên tận chân trời. Nay chụm to thì người đứng yên, chụm nhỏ tới lúc lọt thì mới vào hình. Có bài thử, bỏ phần sửa ra thì bài đỏ.

Để lại ba lỗi nhẹ: nhãn "Cầm máy ngang" (ở mục "Khung chat cần xem"), hai cảnh cùng một phút trùng tên và ô khóa nhảy lên sau khi dán (ở mục "Lỗi đã biết, chưa sửa").

Các phần khác đều đúng: đi trọn buổi ba cảnh, mở lại app 6 lần; 17 màn ở 5 cỡ máy trên hai trình duyệt không tràn, không nút nào nhỏ hoặc bị che; 147 tổ hợp Chọn nhanh; kho hỏng 45 giây rồi sống lại; kéo người ở máy chậm vẫn đều tay như trước.

### Dùng sai thử

Trên bản đóng gói, cả Chrome và WebKit: ghi chú 5.000 chữ dính liền, toàn emoji, dán nhiều dòng; ảnh là file chữ, file rỗng, lẫn với ảnh lành, chọn 12 tấm một lượt; bấm "Gợi ý cho tôi", "Hỏi AI lại", "Đổi 3 dáng khác" liên tục; khóa 5.000 chữ, xóa trống; tìm dáng bằng ký tự lạ; kéo người ra ngoài màn hình rồi thả; xoay ngang rồi dọc ở 11 màn; lùi rồi tới 20 lần trong 0,3 giây; hai cảnh liền nhau lúc AI hết lượt. Không lần nào app kẹt, tràn ngang hay báo lỗi trang. Tám cú bấm "Hỏi AI lại" thì chỉ hỏi một lượt.

Hai màn chỉnh khi mở từ màn hình chính: 5 cỡ máy, 3 kiểu thanh trạng thái, vạch dưới có hoặc không, bốn khung chỉnh, hai trình duyệt. Không nút nào bị che.

**Một việc làm sai cần ghi lại.** Script bấm thử trên WebKit đã lỡ gửi ba câu hỏi ra Google thật. Trang đã cài phần chạy không mạng thì WebKit gửi thẳng ra ngoài, không qua chỗ chặn của script. Nội dung gửi là khóa bịa `khoa-gia-de-xem`, câu lệnh của app và ba tấm ảnh cảnh mẫu có sẵn trong kho. Google từ chối vì khóa sai. Không có khóa, ảnh hay thông tin nào của Long, không tốn tiền. Nay script chặn ở tầng dưới cùng của trình duyệt, đã thử lại là không gì ra được. Bài thử trong kho không bị chuyện này vì chạy trên bản chưa đóng gói.

### Làm hỏng thử

Cố ý làm hỏng từng chỗ vừa sửa rồi xem có bài nào đỏ không, làm trong một bản chép riêng.

- Phần tính toán, 27 chỗ: 20 chỗ đỏ ngay. Năm chỗ chưa bài nào thấy thì đã thêm bài: nhóm rộng bị kẹt ở mép, người ra quá nửa thân, chữ "tựa" gõ kiểu tách dấu, giờ trên tên cảnh theo múi giờ của máy, ghi chú cắt giữa từ. Một chỗ do bài trên trình duyệt canh. Một chỗ chỉ là đổi câu chữ, không tính.
- Phần trên trình duyệt, 31 chỗ: 24 chỗ đỏ ngay. Một chỗ là chọn nhầm bài để chạy, chạy đúng bài thì đỏ. Sáu chỗ phải thêm vào bài thử: sổ lỗi đếm mỗi lần thử lại, Enter lúc đang bỏ dấu, chiều sâu của thẻ cũ dính sang thẻ mới, kéo và chạm sàn ra ngoài phần ảnh đang thấy khi hình bị cắt mép dưới, câu báo thả tim hỏng khi máy báo trễ.
- Bốn chỗ phiếu 2-6 ghi lại: `owed` xóa quá sớm và đọc năm ảnh cùng lúc nay có bài. Dọn cảnh cũ làm đổi ngày sửa: bỏ nhánh thừa. Kho đóng mà bị cấm tự mở lại: không tìm được cách nào thấy khác nhau, để nguyên.
- Các chỗ sửa sau khi soát chéo: 30 chỗ ở phần tính toán, 29 chỗ trên trình duyệt. 57 chỗ đỏ ngay. Hai chỗ chưa bài nào thấy thì đã thêm vào bài: con trỏ sau khi dán có xuống dòng, và Chọn nhanh mượn dáng nào trước khi dáng đang hiện cao điểm hơn. Lượt sau cả hai cùng đỏ.

### Bài thử cũ phải đổi

- `e2e/scene.spec.ts` "sát máy" và `tests/depth.test.ts` "vũng nước": hai bài dựng cảnh bằng cách kéo chân người ra khỏi ảnh. Nay kéo vậy không được nữa nên đổi cách dựng, điều đòi hỏi giữ nguyên.
- `e2e/edit.spec.ts` "chạm người, chạm khung vàng": bài từng đỏ một lần trên WebKit. Bài thử bấm Escape rồi Enter ngay, lúc màn chỉnh chưa kịp đóng. Làm chậm bước lùi 15 tới 80 mili giây thì bài cũ đỏ 5 trên 36 lượt, đúng dòng đó. Nay đợi màn chỉnh đóng rồi mới bấm. App không sai.
- `e2e/new-version.spec.ts` "vẫn mở được app và xem được bài của cảnh mẫu": đỏ ở lượt chạy trọn bộ đầu tiên sau khi sửa chuyện chạm đúp. Bài thử bấm "Kiểm tra máy" rồi 0,07 giây sau bấm một dòng nằm đúng chỗ đó, nên app coi là chạm đúp và bỏ qua. Người thật không bấm nhanh vậy. Nay bài đợi màn hiện ra rồi đợi thêm 0,4 giây. Đã ghi lại mọi cặp chạm gần nhau trong trọn bộ bài thử trên cả hai trình duyệt: chỉ có bài này chạm nhầm kiểu đó, các cặp khác là bài cố ý thử chạm đúp hoặc đã đợi sẵn.
- `e2e/depth-screens.spec.ts` "dải thẻ không ghi cỡ hình đoán rồi mới sửa", bài mới của phiếu này: đỏ một lần trên WebKit. Hình của thẻ xong trước, chữ hiện ở nhịp vẽ kế tiếp, bài đọc chữ đúng khúc giữa. Làm chữ chậm thêm 60 mili giây thì bài cũ đỏ 9 trên 10, bài mới xanh 10 trên 10. App đoán sai chữ thì bài mới vẫn đỏ.
- `e2e/depth-screens.spec.ts` "mất mạng ngay trong lần mở đầu tiên": đỏ một lần trên WebKit. Cất đủ file xong thì chừng vài mili giây sau phần giữ file mới nắm trang, bài thử tắt mạng trúng khúc đó nên màn chưa mở phải hỏi ra mạng. Làm chậm khúc đó 0,7 giây thì đỏ 20 trên 20, đợi nắm trang rồi mới tắt mạng thì xanh 20 trên 20 (`e2e/built-app.ts`). Người dùng gặp đúng khúc đó thì thấy màn "Không mở được màn này", bấm "Tải lại" là mở được.
- `e2e/library.spec.ts` "chọn nhanh: ba câu, lùi từng câu": bài bấm nút lùi hai lần liền tay, mà nay đó là chạm đúp. Thêm 0,45 giây giữa hai lần bấm. Bài này còn đỏ một lần trong lượt trọn bộ WebKit thứ hai: bấm "Về 3 dáng vừa ra" xong là đọc ngay, lúc trình duyệt chưa lùi tới nơi. Làm bước lùi chậm 0,12 giây thì bài cũ đỏ 4 trên 4, nay đợi ba dáng hiện ra thì xanh 4 trên 4, chạy thường xanh 40 trên 40. App không sai.
- `e2e/library.spec.ts` "máy hết chỗ, thả tim rồi về trang Cảnh ngay": đỏ một lần trong lượt trọn bộ WebKit đầu tiên sau khi soát chéo. Bài vặn đồng hồ của trang đi một phút trong lúc màn cũ còn chưa dọn xong, nên app tưởng câu báo đã hiện đủ lâu. Làm chậm khúc dọn 0,12 giây thì bài cũ đỏ 12 trên 12: 2 lần đúng dòng đó, 10 lần ở một khúc y vậy cuối bài. Nay về Cảnh thì đợi có danh sách, vào Dáng thì đợi app bắt đầu đọc tim: chậm như vậy vẫn xanh 12 trên 12, chạy thường xanh 120 trên 120. Người thật không gặp, app không sai. Bỏ phần để dành câu báo trong app thì bài mới vẫn đỏ.
- `tests/depth-off.test.ts`, `tests/note.test.ts`, `tests/analyze-scene.test.ts`: đổi cách gọi hàm theo tham số mới, điều đòi hỏi giữ nguyên hoặc chặt hơn.
- Các bài tìm câu chữ cũ đổi theo chữ mới của phiếu.

### Chỗ tự quyết

Ghi đủ ở mục "Đợt 2, phiếu 2-4" trong `TASKS.md`. Bảy chỗ Long nên biết:

- Ba dáng "Ngồi xổm, chống cằm", "Đứng xoay người, một tay đưa lên", "Đứng ngửa mặt giữa cảnh rộng" không ra khi chọn "Không có gì" ở Chọn nhanh, vì trong bộ dáng chưa ghi là đứng tự do được.
- Chọn "Không có gì" với 3 người thì chỉ có đúng ba dáng, nên không có nút đổi.
- Ô ghi chú đầy 200 chữ thì gõ thêm không vào, bấm Enter là xong chứ không xuống dòng.
- Tự chọn 1x ở chỗ "Kéo nền lại gần" thì hai nút "Có chiều sâu" và "Chụp thường" ẩn đi, vì ở 1x không còn cách đó.
- Chụm to tới khi chân hoặc đầu chạm mép hình thì thôi to. Người vốn đang ở ngoài mép từ cảnh cũ thì vào dần theo hai ngón tay.
- Chụm to nhỏ tại chỗ thì lời AI vẫn giữ. Chỉ khi người đi xa quá 0,7 m so với chỗ AI đặt thì mới bỏ.
- Chữ mới chưa có trong SPEC: "Đang mở ảnh" và nút "Mở Cài đặt" ở hai chỗ.

### So với mẫu

Đã mở ảnh ra nhìn ở 390 × 844, 360 × 780, 430 × 932, 390 × 664, và 390, 360 khi có thanh trạng thái. Thứ tự, chữ, màu, cỡ, khoảng cách khớp mẫu, trừ mấy chỗ dưới đây.

- `ghep/2-2-trang-canh.jpg` cạnh mẫu `02`: khớp.
- `ghep/2-2-canh-moi.jpg` cạnh mẫu `03`: tựa mới dài hai dòng nên mọi thứ thấp hơn một dòng. Ở 390 × 844 có thanh trạng thái thì ô ghi chú khuất một phần sau nút "Gợi ý cho tôi", ở 360 × 780 thì khuất hẳn, cuộn xuống là thấy. Mẫu cũ thì vừa đủ. Đây là hệ quả của câu tựa khung chat đã chọn.
- `ghep/2-2-cho-ai.jpg` cạnh mẫu `04`: khớp.
- `ghep/2-3-thu-vien.jpg` cạnh mẫu `11`: tựa ghi số dáng, bốn nút thay hai, nút tìm thay "Thêm dáng" của đợt 3.
- `ghep/2-4-chinh-dang-app-da-cai.jpg`, `ghep/2-4-chinh-cach-chup-app-da-cai.jpg` cạnh mẫu `12`, `14`: nút trên cùng nằm dưới thanh trạng thái, nút dưới cùng nằm trên vạch dưới.

Ảnh ở 360 và 430: `man/2-4-trang-canh-*.jpg`, `2-4-canh-moi-*.jpg`, `2-4-cho-ai-*.jpg`, `2-4-thu-vien-*.jpg`. Đã chụp lại mọi ảnh cũ còn chữ cũ của phiếu 2-1, 2-2, 2-3, 2-5, 2-6. Ảnh thêm sau khi soát chéo (dải khóa sai xem ở cả 390, 360, 430):

- `ghep/2-4-doi-dang-o-mep.jpg` cạnh mẫu `05`: khớp, người đổi sang dáng ngồi duỗi chân ở góc hình mà chân vẫn còn đủ.
- `ghep/2-4-khoa-ai-sai.jpg` cạnh mẫu `05`: thêm dải nhắc hai nút ở trên cùng. Hình nằm thấp hơn mẫu 94 điểm, ở 390 × 844 hai nút chỉnh phải cuộn mới thấy.
- `ghep/2-4-chinh-cach-chup-1x.jpg` cạnh mẫu `14`: khớp.
- `man/2-4-trang-canh-hong.jpg`, `man/2-4-dang-mo-anh.jpg`: chưa có mẫu.

Ba ảnh nên xem trước: `man/2-4-keo-toi-mep.jpg`, `man/2-4-chua-co-khoa-hoi-ai.jpg`, `man/2-4-loc-theo-lan-can.jpg`.

### Lệnh đã chạy

Con số dưới đây là của lượt chạy sau lần sửa cuối.

- `npm run check`: kiểu, 1030 bài thử trong 44 file, build, đều xanh.
- `npm run e2e -- --trace off --workers 3` trên Chrome: 341 bài xanh, không bài nào phải chạy lại, 9,5 phút.
- Trọn bộ trên WebKit của máy cloud, 3 luồng: 341 bài xanh, không bài nào phải chạy lại, 12,5 phút. Hai lượt trước đó mỗi lượt đỏ một bài, đều do bài thử đọc sớm hơn trình duyệt. Nguyên nhân và cách sửa ở mục "Bài thử cũ phải đổi".
- 24 bài mới hoặc vừa đổi sau khi soát chéo, lặp 6 lượt trên WebKit: 144 trên 144 xanh. Lượt lặp trước đó đỏ 2 trên 138: một là lỗi nút "Chọn nhanh" ở mục "Soát chéo", một là bài "rời trang Cảnh là thôi thử lại" đọc sớm hơn lúc màn cũ dọn xong, đã sửa bài.
- Các bài đó với mỗi thao tác chậm thêm 1,1 giây trên Chrome: 24 bài xanh. Bài "dời người bằng nhiều lần kéo ngắn" cần 1,7 phút ở mức này nên phải nới giờ, chạy thường thì 7 giây.
- Lượt đầu của phiếu, trước khi soát chéo: mỗi thao tác chậm thêm 1,1 giây trên WebKit thì `new-scene`, `whole-trip`, `settings` 101 bài xanh, 48 bài mới lúc đó xanh. Máy chậm trên Chrome: 47 trong 48 bài xanh, bài "dải thẻ không ghi cỡ hình" đỏ vì 15 giây chưa đủ vẽ bảy thẻ, nay cho đợi tới 60 giây.
- GitHub lượt đầu: WebKit 341 trên 341, Chrome 340 trên 341, đỏ cả ba lần ở bài "bề rộng 360". Chrome của GitHub vẽ chữ tròn điểm ảnh nên câu "Đã chụp 0 trong 5 chỗ" dài 162 điểm, chỗ trống chỉ có 160, hàng cảnh thành ba dòng. Mở Chrome trên máy cloud với `--font-render-hinting=full` thì ra đúng con số đó (hàng cao 89,94). Đã thu khe giữa các chấm ở máy 360 để dư 6 điểm, bài thử giữ nguyên và xanh ở cả hai kiểu vẽ chữ.
- Chưa chạy: trọn bộ ở mức chậm tay.

### Chưa thử được

- iPhone thật: vuốt lùi từ mép trái ngay sau khi mở lại app ở màn chỉnh, kéo người tới mép bằng ngón tay, bàn phím che ô ghi chú khi ô cao ba dòng, bộ chọn model của iPhone.
- Khóa AI thật, ảnh chụp thật. Mọi câu trả lời của AI ở đây là giả.
- Cỡ chữ to 130% ở máy rộng 360 còn tràn, để đợt 4.

### Lỗi đã biết, chưa sửa

- Mở lại app ở một dáng, một bài trong thư viện hoặc Kiểm tra máy rồi lùi bằng nút của máy thì về thẳng trang Cảnh, không qua danh sách. Nút lùi trên màn thì về đúng danh sách.
- WebKit có lúc giữ bản mới kẹt ở khúc cài nếu trang tải lại đúng lúc đang hỏi bản mới, đã đo ở phiếu 2-6, phía app không sửa được.
- Bài thử "chạm đúp vào thẻ" trong `e2e/depth-screens.spec.ts` bắt lỗi yếu trên WebKit: bỏ phần chặn trong app thì Chrome đỏ 3 trên 3 còn WebKit vẫn xanh. Kéo hai cú xa nhau hơn thì bài lại chập chờn, nên để nguyên. Chrome canh phần này.
- Mất mạng mà lượt hỏi AI cứ im: đợi hết 40 giây app mới nói. Có từ phiếu 2-2.
- Hai cảnh tạo cùng một phút thì trùng tên, như "Cảnh 26/12, 19:06" hai lần. Đúng theo cách đặt tên trong phiếu.
- Dán khóa xong thì đoạn chỉ cách lấy khóa biến mất nên ô khóa nhảy lên 122 điểm.
- Dùng app ở nhiều thẻ Safari cùng lúc thì danh sách cảnh và việc xóa khóa không đồng bộ giữa các thẻ. Có từ phiếu 2-2.
- Dán ghi chú dài quá 200 chữ, hoặc có xuống dòng, rồi bấm Hoàn tác của bàn phím thì chữ cũ không trở lại, vì app vừa sửa ô.
- Máy đọc danh sách cảnh lâu hơn một giây thì nút "Chọn nhanh một dáng" hiện ra trước rồi tụt xuống 76 điểm khi danh sách tới. Dưới một giây thì không.
- Ở chỗ "Kéo nền lại gần", bấm "Ngang" trong Chỉnh cách chụp là mất bài đó và các nút chiều sâu, không câu nào nói vì sao. Có từ phiếu 2-5.

### Khung chat cần xem

- Lỗi 2, 3, 4, 6, 10 của `kiem-thu-duet-2-5.md`: cách đếm bước, bước "Đừng" trên nền trống, thẻ Tiền cảnh, ảnh thẻ không khớp chữ. Nằm trong bộ máy vẽ và ảnh khóa.
- Lỗi 9 của người soát: bài hai người, máy cầm ngang, ở cửa sổ thấp (390 × 664, 375 × 667) thì nút tạm dừng che chữ "ngang" của nhãn "Cầm máy ngang". Nhãn do bộ máy vẽ, `src/ve/may/chi-dan.js` dòng 761.
- Chọn "Lan can" hay "Bậc thềm" thì câu đã nói đúng món, còn hình mờ của món đồ vẫn vẽ ghế, vẽ tường theo dáng, và tên dáng như "Ngồi một đầu ghế" vẫn vậy.
- Bài "Lấy trọn phía sau" chọn máy cao ngang hông thì bài vẫn dặn "ngồi xuống, để máy ngang gối". Bài "Nửa người" ở chỗ có vật cao cũng bị bộ máy đổi về "Lấy trọn phía sau".
- Kéo, chụm khung trong `src/ve/may/chinh-chup.js` (`toi`, `chum`) không ghi zoom, nên app phải tự giữ ở `src/ve/index.ts`.
- Số đo chân của 32 dáng nằm sẵn trong `src/ve/footings.json`. Khung chat đổi khung xương thì `tests/footing.test.ts` đỏ, chạy `npx vitest run tests/footing.test.ts -u` để đo lại.
- Ba dáng nói ở mục "Chỗ tự quyết" có nên ghi `khong` ở `props` không.
- `src/ve/may/chi-dan.js` dòng 757 và `src/ve/may/bo-cuc.d.ts` thiếu `chonBoCuc`, đã ghi từ phiếu 2-3.
- Phiếu 2-7: `save` trong `SceneScreen.tsx` giữ cách tạo chiều sâu đang có, muốn đổi thì đưa qua tham số `more`.
- Phiếu 2-8 chưa vào nhánh chính lúc làm xong phiếu này. Khi gộp nhớ xem `moveSpot` với ảnh ngửa máy (đã có bài thử chân trời ở 0,85) và màn Cảnh mới ở 360, nơi hai bên cùng thêm câu nhắc.
