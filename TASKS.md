# Bảng việc

## Ai làm gì

| Ai | Vai | Việc |
| --- | --- | --- |
| Claude trong khung chat | Đầu não | Nghe Long, viết SPEC và phiếu, lo bộ máy vẽ và phần gọi AI, đọc kết quả, viết việc cần sửa |
| Claude Code | Thợ code | Làm trọn từng phiếu trong `viec/`, trên laptop hoặc trên cloud |
| Antigravity | Người kiểm thử | Chạy, bấm thử, ghi lỗi. Không sửa mã. Chỉ có khi mở laptop |
| GitHub | Trạm kiểm và trang web | Tự chạy mọi bài thử trên Chrome và WebKit, tự đăng bản mới |
| Claude Duet | Người nhắc | Canh phiên Claude Code, báo Long khi xong hoặc khi cần trả lời. Không đụng vào mã |
| Long | Người quyết định | Giao việc, thử trên iPhone, duyệt |

## Làm bằng điện thoại

1. App Claude, thẻ Code, mở "Phiên chạy thử" (chạy trên cloud), gửi `Làm tiếp`.
2. Claude Code làm một phiếu, GitHub kiểm, xanh thì gộp, trang web lên bản mới.
3. Mở app trên iPhone, làm mục "Long thử" của phiếu đó. Có gì chưa ưng thì chụp màn hình gửi khung chat.
4. Phiếu xong thì gửi `/clear`, rồi gửi `Làm tiếp`. Dùng mãi một phiên, `/clear` cho phiếu sau bắt đầu với đầu óc trống.

Long không cần laptop cho đợt 2. Đừng bảo Long mở laptop: việc nào cần thử thì thử trên trang web bằng iPhone. Mức suy nghĩ để High là đủ cho các phiếu 2-0, 2-1, 2-3; phiếu 2-2, 2-4 thì xHigh. Ultracode tốn lượt nhất, để dành cho lúc ngồi laptop.

## Phiếu đang làm

| Phiếu | Việc | Trạng thái |
| --- | --- | --- |
| [2-0](viec/2-0.md) | Chạy thử đường cloud bằng hai lỗi nhỏ | xong |
| [2-1](viec/2-1.md) | App trên máy: cài lên iPhone, Cài đặt, Kiểm tra máy | xong |
| [2-2](viec/2-2.md) | Vào cảnh, chờ AI, đường dự phòng | xong |
| [2-3](viec/2-3.md) | Thư viện dáng, chín bố cục, chọn nhanh | xong |
| [2-5](viec/2-5.md) | Chiều sâu trên màn hình: thư viện, so hai cách, tắt được | xong |
| [2-7](viec/2-7.md) | Chạm vật ngay trong cảnh thật. Sau 2-4, khi Long đã duyệt hình | chưa |
| [2-8](viec/2-8.md) | Biết máy nghiêng bao nhiêu lúc chụp. Khung chat làm, song song với 2-4 | đang làm, khung chat |
| [2-4](viec/2-4.md) | Nối và soát, làm sau cùng | xong |
| [2-6](viec/2-6.md) | Không mất gì khi ra ngoài, không AI vẫn có chiều sâu. Làm trước 2-4 | xong |
| [3-1](viec/3-1.md) | So ảnh vừa chụp với mẫu | xong |
| [3-2](viec/3-2.md) | Gửi bài chụp cho người khác | đã gộp |
| [3-3](viec/3-3.md) | Sao lưu | chờ soát |
| [3-4](viec/3-4.md) | Lưu dáng của mình, nhập dáng bằng chữ | chưa |
| [3-5](viec/3-5.md) | Tự viết và sửa dáng | chưa |
| [Địa điểm](bao-cao/dia-diem-tien-do.md) | Dữ liệu Đà Lạt, 29 điểm và 74 công thức | chờ soát |
| [Địa điểm Đà Lạt](bao-cao/dia-diem/bao-cao.md) | Ba màn chọn thành phố, tìm điểm và xem công thức | chờ soát |
| [Lịch Đà Lạt 6–7/1](bao-cao/lich-da-lat/bao-cao.md) | Lịch chụp hai ngày: 6 chỗ, 43 góc, nối với điểm có sẵn | chờ soát |
| [Video mẫu lịch Đà Lạt](bao-cao/lich-da-lat/video-mau.md) | Video mẫu cho từng góc, gợi ý đồ cho từng chỗ | chờ soát |

## Một vòng cho mỗi đợt, khi ngồi laptop

1. **Claude Code.** Mở app Claude, vào Code, tạo phiên mới: Local, thư mục `so-dang`, model Opus 5.6, mức Max, chế độ Auto. Gõ:

   ```text
   ultracode: làm trọn viec/dot-1.md
   ```

2. **Antigravity.** Tắt `npm run dev`, mở thư mục `so-dang` trong Antigravity, rồi:

   ```text
   Kiểm thử viec/dot-1.md theo mục Kiểm thử trong AGENTS.md
   ```

3. **Khung chat.** Nhắn Claude: `Soát đợt 1`. Claude đọc thẳng thư mục này, xem ảnh chụp màn và báo cáo, rồi nói đạt hoặc viết `viec/dot-1-sua.md` để Long giao lại Claude Code.
4. Làm mục "Long thử" ở cuối phiếu. Đạt thì qua đợt sau, đổi số 1 thành 2, 3, 4.

Chế độ Auto để Claude Code khỏi dừng lại hỏi từng lệnh. Đụng vào phần hình đã duyệt thì nó vẫn hỏi. Đẩy lên GitHub cũng hỏi, trừ khi Long đã tự xóa hai dòng `git push *` trong `.claude/settings.json`; agent không tự xóa. Hết lượt giữa chừng thì cứ để app Claude mở: nó chờ rồi chạy tiếp nếu lượt có lại trong 24 giờ, tối đa hai lần chờ. Hết lượt nhanh quá thì hạ từ Max xuống mức ngay dưới.

## Nối laptop với GitHub (một lần, khi ngồi lại laptop)

Lịch sử trên GitHub đã viết lại để không còn email riêng, nên không đẩy từ laptop lên được. Mở Claude Code trên laptop, thư mục `so-dang`, gõ:

```text
Nối thư mục này với https://github.com/hohoanglong609/so-dang: chép cả thư mục ra ngoài để dự phòng, thêm remote origin, fetch, rồi đưa nhánh hiện tại về đúng origin/main. Hỏi tôi trước khi xóa bất cứ thứ gì.
```

## Các đợt

Trạng thái: `chưa`, `đang làm`, `chờ kiểm thử`, `chờ soát`, `cần sửa`, `chờ Long thử`, `xong`.

| Đợt | Việc | Long xem gì | Trạng thái |
| --- | --- | --- | --- |
| 0 | Khung dự án, bộ máy vẽ, chỉnh dáng và chỉnh cách chụp trên hình, câu lệnh AI, màn mẫu, test nền | Trang thử chỉnh và trang mẫu trên iPhone | chờ Long thử |
| [1](viec/dot-1.md) | Dữ liệu, AI và trang chấm, màn cảnh với ba hình | Cảnh mẫu trên iPhone, chấm 10 cảnh thật | chờ Long thử |
| [2](viec/dot-2.md) | Trọn quy trình, thư viện, cài lên iPhone | Ra ngoài chụp thử | chờ Long thử |
| [3](viec/dot-3.md) | So với mẫu, dáng của nhóm, sao lưu | Gửi bài cho bạn, nhập dáng mới | đang làm |
| [4](viec/dot-4.md) | Soát toàn bộ | Chụp thử 10 chỗ | chưa |

## Việc của Long

- [ ] **Thử chỉnh ngay trên hình bằng iPhone** (5 phút). Mở app, vào Cài đặt, Kiểm tra máy, kéo xuống cuối, bấm "Thử chỉnh ngay trên hình". Kéo thử tay, gối, bàn chân, đầu, hông; xoay 3D; kéo khung ngắm; kéo người chụp. Chỗ nào giật, khó nắm trúng, hay ra dáng kỳ thì chụp màn hình báo Claude.
- [ ] **Khóa AI** (cần khi chấm ở đợt 1). Vào aistudio.google.com bằng tài khoản Google cá nhân, mở API Keys, bấm Create API key, chép khóa. Khóa giống mật khẩu: chỉ dán vào ô khóa trong app, không gửi cho agent, không để trong thư mục này. Lộ thì vào chỗ cũ xóa khóa, tạo khóa mới.
- [ ] **Chụp 10 cảnh** (cần khi chấm ở đợt 1). Mỗi cảnh 3 tấm tổng quát, để 1x, cầm máy thẳng ngang mắt, thấy mặt sàn, không có mặt người. Để ngoài thư mục này vì kho mã sẽ công khai. Muốn thử trước ở nhà thì dùng hai cảnh dựng sẵn trong `mau/anh-thu/`.
- [x] **Kho GitHub.** Khung chat dựng xong ngày 24/12: https://github.com/hohoanglong609/so-dang (công khai), trang web https://hohoanglong609.github.io/so-dang/. Thư mục `so-dang` trên laptop chưa nối với kho này: chỉ khi nào Long muốn viết mã trên laptop trở lại thì mới làm mục "Nối laptop với GitHub".
- [x] **Duyệt hình góc máy và chiều sâu.** Long duyệt 23/12, đã vào app.
- [ ] **Thử góc máy, nắng và chiều sâu trên iPhone.** Cũng ở cuối màn Kiểm tra máy, bấm dòng cùng tên, đi hết 7 chỗ. Rồi vào "Chấm thử AI" với ảnh thật, bấm "Mở cảnh này để chụp theo".
- [ ] **Duyệt hình màn "Chọn vật tạo chiều sâu".** Xem đoạn quay trong khung chat, hoặc thử trên iPhone: Cài đặt, Kiểm tra máy, cuối trang bấm "Thử chỉnh ngay trên hình", rồi "Chọn vật tạo chiều sâu". Có cả nút "Ảnh của tôi" để thử trên ảnh thật. Duyệt xong thì phiếu 2-7 mới nối vào cảnh thật.
- [ ] **Tên app.** "Sổ Dáng" là tên tạm.

## Long báo

Ghi lỗi hoặc điều chưa ưng vào đây, hoặc nhắn thẳng cho Claude trong khung chat: màn nào, bấm gì, thấy gì, muốn gì.

## Đã tự quyết

Agent ghi vào đây những chỗ SPEC chưa nói rõ mà mình đã chọn.

**Đợt 1, màn cảnh**

- "Tôi chụp xong rồi" chỉ đánh dấu đã chụp rồi quay về Chọn chỗ, vì So với mẫu thuộc đợt 3. "Lưu dáng này" cũng để đợt 3.
- Các chỗ cùng một tấm ảnh xếp cạnh nhau, tấm có chỗ tốt nhất đứng đầu. Dải thẻ tự cuộn cho thẻ đang chọn vào giữa.
- Câu "Dáng này cần ..." chỉ hiện khi dáng thật sự cần đồ dựa. Dáng ghi `khong` hoặc `loi_di` thì không nhắc.
- Câu an toàn chỉ hiện với dáng tựa lan can.
- Dấu "cỡ người có thể chưa đúng" mất khi người dùng kéo, chụm hoặc dùng phím mũi tên. Đổi dáng, lật người, chỉnh dáng, chỉnh cách chụp thì vẫn giữ, vì không đổi cỡ người.
- Đổi chỗ, đổi hình không thêm bước vào nút lùi. Mở màn chỉnh thì có.
- Máy bật Giảm chuyển động mà người dùng bấm Chạy tiếp thì các bước vẫn qua, mỗi bước hiện luôn hình cuối.
- Cảnh chỉ có một tấm thì ẩn chữ "Tấm 1". Bài đã có bước dọn thì ẩn dòng "Dọn" trong bảng.
- "Xóa cảnh" nằm cuối hình Chọn chỗ. Xóa cảnh mẫu rồi mở lại thì app dựng cảnh mẫu mới.
- Máy hẹp 360 thì dòng nhắc kéo người xuống hai hàng.
- Trang đầu giữ ba liên kết nhỏ tới các trang thử, đợt 2 sẽ thay cả trang này.
- Đang chỉnh mà ra khỏi app thì phần đang chỉnh được lưu tạm, vì iPhone có thể tự tải lại trang. Quay lại bấm "Hủy" thì vẫn về như lúc mới mở. Nếu iPhone đã tải lại trang thật thì "Hủy" không còn bản cũ để trả, dùng "Về gốc".
- Chạm vào người là chạm trúng thân, tay chân hoặc số trên đầu, nới thêm 12 điểm. Chỗ còn lại trong khung vàng thì mở Chỉnh cách chụp. Kéo thì vẫn rộng tay hơn: đặt ngón gần người cũng kéo được.
- Hai ngón đặt đâu trên hình Chọn chỗ cũng là chụm để đổi cỡ người đang chọn.
- Chạm đúp nút mở hoặc đóng màn chỉnh thì lần chạm thứ hai không tính (dưới 0,4 giây, cùng chỗ).
- Chỗ nào ghi vào máy bị hỏng thì app giữ lại, lần sau ghi được là ghi bù. Câu báo chỉ mất khi mọi chỗ đã nằm trong máy.
- Thêm ba câu SPEC chưa có: "Không mở được màn này. Kiểm tra mạng rồi tải lại." khi không tải được mã của màn; "Không lưu được cảnh mẫu. Máy có thể đã hết chỗ trống, xóa bớt rồi mở lại." khi máy đầy; "Không tải được cảnh mẫu. Kiểm tra mạng rồi mở lại." khi mất mạng.

**Đợt 1, dữ liệu và AI**

- Ảnh lưu trong máy dạng dãy byte, không phải Blob: WebKit từ chối ghi Blob.
- Dáng không ghi đồ dựa nào thì không được cộng 3 điểm khi người dùng chọn "Không có gì".
- Một lần hỏi AI gọi nhiều nhất 3 lần, chung hạn 90 giây. Máy chủ báo lỗi 5xx thì nói "đang bận", báo hết giờ thì nói "trả lời quá lâu".
- Người dùng tự dừng thì câu báo là "Đã dừng hỏi AI. Đang gợi ý từ thư viện." SPEC mục 9 chưa có câu này.
- Trang chấm: lần đầu gửi ảnh phải bấm "Đồng ý, hỏi AI". Câu lỗi thay nửa sau "Đang gợi ý từ thư viện" bằng việc làm tiếp, vì trang đó không có gợi ý từ thư viện.
- Trang chấm: thêm nút "Không chỗ nào đạt", để cảnh hỏng cũng được tính. Kết quả mẫu để riêng, không tính vào mốc.
- Trang chấm: hỏi lại cùng một bộ ảnh thì vẫn cộng vào điểm, nhưng mốc 10 cảnh đếm theo số bộ ảnh khác nhau.

**Đợt 2, phiếu 2-0**

- Tấm ảnh hỏng: câu báo nằm giữa khung ảnh ở Chọn chỗ và Cách chụp. Ở Tạo dáng khung trên cùng là người mẫu, không phải tấm ảnh, bài vẫn xem được, nên câu vẫn nằm dưới bài như cũ, phải cuộn mới thấy.
- Phiếu ghi `xong` ngay trong yêu cầu gộp của nó: gộp là bảng trên nhánh chính đổi theo, khỏi mở thêm một yêu cầu gộp chỉ để sửa bảng.

**Đợt 2, phiếu 2-1**

- Màn Cách cài app đứng thay trang Cảnh và có thêm nút "Dùng tạm trong Safari", vì cảnh và điểm chấm Long đang có nằm trong Safari. Bấm rồi thì thẻ đó thôi hiện, mở thẻ khác thì hiện lại. Đường dẫn mở thẳng một cảnh hay một trang thử thì không bị màn này chặn. Mở qua http trong nhà cũng không hiện: app cài từ đó hết chạy khi tắt laptop.
- Thẻ "Dáng" ở thanh dưới ẩn tới phiếu 2-3. Mục Sao lưu trong Cài đặt để đợt 3.
- Mở lại app thì bài đứng yên ở bước đang xem: để tự chạy thì vài giây đã sang bước khác. Lúc đóng đang mở màn chỉnh thì mở lại màn chỉnh.
- Màn bị hỏng, hoặc đường dẫn không còn trong bản mới, thì lần mở sau về trang Cảnh.
- Lỗi giống hệt nhau xảy ra liên tiếp thì gộp một dòng có đếm số lần, để 20 dòng không đầy vì một lỗi.
- Đo chỗ trống bằng cách ghi thử 200 MB rồi xóa ngay. Con số trình duyệt báo là mức trần, không phải chỗ còn trống.
- Hỏi thử khóa AI đợi mỗi model tối đa 15 giây, và tính vào số lần đã hỏi trong ngày.
- App đã cài không đọc được số iOS thật thì ghi "27 trở lên", dò bằng thứ chỉ Safari 27 mới có.
- Phiên bản app là 0.2.1 kèm mã của bản đóng gói, để biết đúng bản nào đang nằm trong máy.
- Trang chấm ẩn ô dán khóa khi Cài đặt đã có khóa, thay bằng lối "Đổi khóa" sang Cài đặt. Ba trang thử có thêm nút về trang Cảnh, vì app đã cài không có thanh công cụ của Safari.
- Bấm "Xóa khóa" thì xóa cả khóa đã dán riêng ở trang chấm.
- Ba màn có vài câu ngắn SPEC và phiếu chưa viết, như "Khóa chỉ nằm trong máy này, dán một lần là nhớ." và việc cần làm dưới mỗi dòng chưa được. Đủ chữ trong ảnh `bao-cao/dot-2/man/2-1-*.jpg`.

**Đợt 2, phiếu 2-2**

- Trang Cảnh chưa có dòng "Không có mạng? Chọn nhanh một dáng" và thẻ "Dáng" như mẫu `02`, vì hai thứ đó dẫn tới màn của phiếu 2-3. Chỗ đặt ghi ở `bao-cao/dot-2-tien-do-2-2.md`, phiếu 2-3 thêm lúc gộp.
- Các trang thử (cảnh mẫu, góc máy, chấm AI, thử chỉnh, xem từng dáng) dời xuống cuối màn Kiểm tra máy, mục "Trang thử".
- Màn chờ: "Dừng" là thôi hỏi AI, vào cảnh với gợi ý từ thư viện. "Không chờ" thì AI vẫn xem tiếp. Vuốt lùi về trang Cảnh cũng vậy.
- "Không gửi" thì không nhớ, lần sau app hỏi lại. "Đồng ý" thì nhớ.
- Chưa có khóa AI thì không hỏi chuyện gửi ảnh và không qua màn chờ. Dưới nút ghi "Chưa có khóa AI nên ảnh không gửi đi đâu." Khi đó "Hỏi AI lại" mở Cài đặt để dán khóa.
- Bấm "Hỏi AI lại" thì vẫn đứng ở cảnh đang xem. AI trả lời xong thì hỏi "Có gợi ý từ AI, xem không?", không tự đổi. Câu này chỉ hiện ở Chọn chỗ, dính trên cùng cả khi đang cuộn. Đang xem bài thì không chen vào.
- App bị che hoặc bị tắt lúc đang hỏi thì tính như mất mạng, vì iPhone cắt mạng của app đang bị che. Mở lại trong 2 giờ thì tự hỏi lại một lần. Bị tắt lần nữa thì dùng thư viện.
- Bấm "Xem": chỗ đã dời, đã đổi, đã chỉnh hoặc đã chụp đứng trước trong tấm của nó, chỗ của AI nối vào sau. App mở luôn chỗ đầu tiên của AI.
- Cảnh không có AI có một dải chữ nằm trên hình, nên hình thấp hơn mẫu `05` một chút. Cảnh có AI thì không có dải này.
- Ảnh không mở được thì báo ngay trong ô của nó. Các tấm khác vẫn gửi được. Tấm hỏng không có số, vì số trên ô phải trùng số tấm mà hai bài sẽ nói.
- Ghi chú dài tối đa 200 chữ cái.
- Thêm bảng `cards` trong máy, mỗi cảnh một dòng nhỏ có tên, số chỗ và ảnh thu nhỏ. Trình duyệt không đọc được nửa bản ghi, nên mở danh sách mười cảnh mà không có bảng này là kéo vài chục MB ảnh gốc lên. Bảng dựng lại được từ cảnh, không cần vào file sao lưu.
- Chọn món đồ rồi chạm sàn, lật, đổi dáng hay chỉnh liền tay: việc sau áp lên dáng mới. Màn hình là bản đúng, máy ghi theo đúng thứ tự bấm. Câu đỏ "Chưa lưu được" chỉ còn khi có thứ thật sự chưa nằm trong máy.
- AI trả lời mà máy đầy, chưa cất được: app giữ câu trả lời tới khi cất được hoặc tới khi đóng app. "Làm lại" và "Hỏi AI lại" chỉ cất lại, không hỏi AI thêm lượt nào. Vào cảnh trong lúc đó thì thấy câu đỏ.
- Xóa khóa trong Cài đặt, kể cả xóa trống ô khóa: mọi lượt đang hỏi dừng ngay, không tự hỏi lại.
- AI đang xem thì trang Cảnh chưa mời "Tải bản mới", vì tải là mất lượt đang hỏi. AI xem xong thì nút hiện.
- Các câu ngắn SPEC và phiếu chưa viết: "Tối đa 5 tấm, app lấy 5 tấm đầu."; "3 tấm, chưa có gợi ý"; "Không lưu được cảnh này. Máy có thể đã hết chỗ trống, xóa bớt rồi bấm lại."; "Không lưu được gợi ý. Máy có thể đã hết chỗ trống, xóa bớt rồi làm lại."; "Không mở được danh sách cảnh. Đóng app rồi mở lại."; và các nút "Đổi tấm 1", "Xóa tấm 1", "Không gửi", "Không", "Xem", "Làm lại".

**Đợt 2, phiếu 2-3**

- Góc phải màn Dáng là nút tìm. Mẫu `11` ghi "Thêm dáng", việc đó cùng với mục "Của tôi" thuộc đợt 3, lúc ấy phải xếp lại cho có cả hai.
- Nút "1 người" chọn sẵn như mẫu. Chạm lần nữa thì bỏ chọn, hiện cả 32 dáng và ba nút số người. Đồ dựa chọn một món mỗi lần.
- Mở ô tìm hoặc bấm "Yêu thích" thì bỏ nút "1 người" chọn sẵn, để dáng nhóm không bị giấu. Bấm "Hủy" ở ô tìm, hoặc tắt "Yêu thích", thì về số người đang lọc trước đó.
- Chạm đúp ở Chọn nhanh, thẻ dáng, thẻ bố cục thì chỉ tính một lần, như luật của màn chỉnh.
- Tìm được theo tên dáng, theo đồ mà dáng bắt buộc phải có, và theo số người ("hai người", "3 người").
- Đang ở trong thư viện mà bấm nút Dáng ở thanh dưới thì về như lúc mới mở.
- 9 bố cục xếp một cột, mỗi thẻ hai hình cạnh nhau. Xếp hai cột như 32 dáng thì mỗi hình chỉ còn nửa ngón tay, không thấy khác nhau chỗ nào.
- Màn một dáng có ba nút Xem dáng, Tạo dáng, Cách chụp. Dáng tựa lan can thì cả ba đều có câu an toàn.
- Dáng cần đồ dựa thì trong bài Cách chụp, 14 dáng phải mượn người của dáng khác theo SPEC mục 7. Dưới tên bài có dòng nói rõ. Số bước, zoom, cột, câu nói lúc bấm vẫn là của dáng đang xem. Hai dáng đôi ngồi phải mượn hai người đứng nên bài nói "ngang mắt", câu dưới tên bài sửa lại chỗ đó.
- Bài chạy trên ảnh minh họa có nhãn "Ảnh minh họa", không có dòng "Đứng" và câu "Ảnh cảnh chưa đủ rộng", vì đó không phải ảnh của người dùng. Đổi Trái, Giữa, Phải ở đây chỉ để xem thử, không lưu.
- Chọn nhanh: bỏ qua câu "Mấy người?" thì tính 1 người. Nút "Câu trước" lùi từng câu. Xem một dáng rồi lùi về thì vẫn đúng ba dáng vừa ra.
- Trang Cảnh của phiếu 2-2 nay đủ như mẫu `02`: có dòng "Không có mạng? Chọn nhanh một dáng" và thẻ "Dáng".
- Hình nhỏ đã vẽ được cất theo bản app: mỗi lần app lên bản mới thì vẽ lại một lần, đổi lại không bao giờ gặp hình cũ.
- Chín câu SPEC và mẫu chưa có: "Không có dáng nào khớp."; "Chưa có dáng yêu thích nào. Chạm vào tim trên hình để giữ lại."; "Chưa lưu được dáng yêu thích. Máy có thể đã hết chỗ trống, xóa bớt rồi làm lại."; "Không mở được ảnh minh họa. Kiểm tra mạng rồi mở lại."; "Ảnh minh họa chưa tải xong. Đợi thêm một chút, hoặc kiểm tra mạng rồi mở lại."; "Người trong hình làm dáng khác. Chỗ đứng, zoom, cách canh là của dáng này."; "Người trong hình đang đứng. Dáng này ngồi thì giơ máy cao hơn đầu, chúc xuống một chút."; "Không thấy dáng này trong máy."; "Thử 3 dáng này".

**Đợt 2, phiếu 2-5**

- Chỗ nào đang chụp thường thì tính là chỗ người dùng đã chọn, gợi ý mới của AI không thay. Bật chiều sâu lại mà chưa dời, chưa đổi gì khác thì lại là chỗ của app.
- Đang chụp thường thì ẩn dòng "Đứng" trong bảng và câu lý do ở Chọn chỗ. AI viết hai câu đó cho cách có chiều sâu, ví dụ "Đứng ngay sau khóm lá".
- Đổi cách thì bài chạy lại từ đầu. Bấm lại nút đang chọn thì bài vẫn ở bước đang xem.
- Đang chụp thường mà kéo người, đổi dáng, đổi khung tới mức cách kia không dùng được nữa: dưới hai nút có câu nói trước, và "So hai cách" ẩn đi vì hai hình sẽ giống nhau. Bật lên thì hai nút ẩn, đúng điều kiện phiếu ghi. Kéo người về thì cách có chiều sâu tự trở lại.
- "So hai cách" là một tấm trượt từ dưới lên, nút lùi thì đóng tấm đó trước. Dòng dưới mỗi hình rút còn "Cách 8 bước, bấm 3x" cho vừa một hàng ở máy rộng 360.
- Thẻ "Kéo nền lại gần" cũng là một cặp như thẻ "Tách khỏi nền": cùng người, cùng cỡ, bên 1x, bên 3x. Xem riêng tấm 3x thì không thấy vì sao phải lùi xa.
- Câu của thẻ đó không nhắc "đứng lệch" như bảng ở SPEC mục 15, vì trong hình đã duyệt người đứng chính giữa. Bài mẫu mở từ thẻ vẫn dạy canh tòa tháp vào khoảng trống.
- Tab "Góc máy" gồm bốn độ cao máy, bốn mức zoom, và bốn kiểu nắng dưới tựa "Nắng". Chỉ thẻ "Máy ngang gối" có bài mẫu vì cảnh mẫu chỉ có chỗ đó dạy góc máy. Thẻ nào có bài thì ghi "Xem cách chụp".
- Bài mẫu mở từ thẻ không có hai nút "Có chiều sâu" và "Chụp thường": chạm thẻ là để xem đúng cách đó. Bảng dưới bài nói về chỗ trong hình.
- Thư viện mỗi lúc chỉ giữ một trong bốn ảnh Phố đèn lồng, mở ảnh khác thì bỏ ảnh trước, để iPhone khỏi thiếu bộ nhớ.
- Ảnh của thẻ tải hỏng thì app tự lấy lại một lần. Vẫn hỏng thì ô ảnh trống, tên và câu vẫn đọc được.
- Các câu SPEC và phiếu chưa có: "Chạm hình nào thì chụp theo cách đó."; "Đã đổi dáng, đổi khung hoặc dời người, nên bật lên cũng chưa có chiều sâu."; "Xem cách chụp"; "Về Chiều sâu"; "Về Góc máy"; và 18 câu trên thẻ, rút từ SPEC mục 15 (`src/core/depth-cards.ts`).

**Đợt 2, phiếu 2-6**

- Kho đứt thì mọi việc đang dở chạy lại theo đúng thứ tự đã bấm, việc bấm sau đứng đợi. Nhiều việc cùng hỏng thì chỉ mở lại kho một lần.
- App không tự tải lại trang khi còn thứ chỉ nằm trong bộ nhớ: thay đổi chưa vào máy, AI đang xem, ảnh đang soạn. Lúc đó cứ 2 giây thử lại kho một lần. Máy không nhớ được là vừa tải lại thì cũng không tải, để khỏi lặp mãi.
- Hạn 2 giây chỉ đếm lúc trang đang chạy, iPhone dừng app giữa chừng thì không tính. Mở lại kho mà treo quá 5 giây thì bỏ lượt đó, lần sau thử lại.
- Ảnh đang mở được giữ thêm một bản trong bộ nhớ, vì kho đứt thì Safari làm hỏng luôn ảnh lấy ra từ kho.
- Mở lại một cảnh thì lấy đúng bản trong máy. Thay đổi của lần mở trước mà app đã báo chưa lưu được, tới lúc đó vẫn chưa ghi bù xong, thì bỏ.
- Xin iPhone giữ dữ liệu sau mỗi lần tạo cảnh, không riêng cảnh đầu, vì lần trước máy có thể chưa cho. Chỉ có cảnh mẫu thì chưa xin.
- Xóa cảnh giữ lại phần chữ: tên, ghi chú, ngày tạo. Cảnh mẫu đã xóa cũng được dọn, mở lại thì dựng mới như cũ.
- Rời Cảnh mới thì ảnh vẫn đọc tiếp, cảnh đang lưu vẫn lưu tiếp. Đã có ảnh hoặc ghi chú thì trang Cảnh chưa mời "Tải bản mới", vì bản mới tải lại trang là mất ảnh đang chọn. Chỉ đổi số người thì vẫn mời.
- Bấm "Không" rồi thì dòng trên cùng là câu của phiếu, không nhắc lý do cũ như "Mất mạng". AI trả lời thêm lần nữa thì lại mời.
- Dáng "Xoay tay đưa lên" không ghi cần đồ dựa gì nên lúc app tự chọn thì không kèm chiều sâu, đúng chữ của phiếu. Người dùng tự đổi sang dáng đó thì giữ cách đang có.
- Cảnh có AI mà app phải bù thêm chỗ thì chỗ bù cũng có chiều sâu. Cảnh tạo từ trước chỉ có khi chọn lại món để dựa.
- Lời AI nhắc về ảnh chỉ hiện ở cảnh đang dùng gợi ý của AI.
- "Thêm chỗ": hết dáng chưa dùng thì lấy lại một dáng, vì 3 người chỉ có 5 dáng. Chỗ mới đứng sau các tấm số nhỏ hơn, chỗ AI đưa lên đầu vẫn ở đầu.
- Chỗ thêm ở cảnh có AI thì dòng Sáng là câu thử bằng bàn tay, vì AI chưa nói gì về tấm đó. Cảnh AI cũ không ghi nắng ở đâu cũng vậy.
- "Tôi chụp xong rồi" ở màn một dáng lùi về ngay rồi mới ghi, như ở cảnh. Ghi hỏng thì màn vừa lùi về báo và không để lại dấu tích. Mở thẳng bằng đường dẫn thì nút này đưa về thư viện. Bấm nhầm thì chưa gỡ được, 24 giờ sau dấu tự hết.
- Dấu tích ở Chọn nhanh tính cả dáng chụp trong cảnh. Thư viện không có dấu này vì phiếu chỉ nói Chọn nhanh.
- Nút mới nào mà bấm xong có thứ khác nằm đúng chỗ ngón tay thì chạm đúp chỉ tính cú đầu.

**Đợt 2, phiếu 2-4**

- Kéo người: tính theo phần ảnh đang thấy trên hình, không theo cả tấm ảnh. Chân ai cũng nằm trong hình, thân khuất tối đa một nửa. Người đang ở ngoài mép vì cảnh cũ thì chạm kéo là vào lại. Nhóm rộng hơn cả ảnh thì vẫn kéo qua lại được, lúc đó có người khuất quá nửa.
- Hết đường kéo gần thì bài ghi "Đứng yên" hoặc "Lùi 1 bước" tùy dáng, không còn dặn lùi ba bốn bước, vì chân không ra khỏi hình được nữa.
- Câu nhắc "Chạm vào sàn…" lên đầu hình khi chân người ở quá ba phần tư chiều cao ảnh, nằm cạnh nút lùi.
- Chọn nhanh, "Không có gì": ba dáng "Ngồi xổm, chống cằm", "Đứng xoay người, một tay đưa lên", "Đứng ngửa mặt giữa cảnh rộng" không ra, vì bộ dáng không ghi gì ở `props`. Khung chat xem có nên ghi `khong` không.
- Chỉ có đúng ba dáng thì không có nút đổi. Gặp khi chọn 3 người và "Không có gì".
- Cảnh không có AI thì dáng đứng tự do ra trước, hết mới tới dáng cần đồ.
- Cách lấy khóa trong Cài đặt: "Vào aistudio.google.com bằng tài khoản Google, mở API Keys, bấm Create API key, chép khóa rồi dán vào ô dưới đây." Cài đặt trước nay chưa có nên lấy ở mục "Khóa AI" của file này. Dán khóa xong quay lại cảnh thì câu đổi thành "Đang gợi ý từ thư viện."
- Thư viện, lọc theo món: dáng `mustHave` nằm dưới "Cần lan can", dáng dùng được ở đó nằm dưới "Cũng hợp".
- "21 trong 32 dáng" nằm ở tựa. Nút "32 dáng" giữ như mẫu.
- Cảnh chưa có tên thì trong máy vẫn ghi "Cảnh mới", lúc hiện mới đổi thành ngày giờ, nên cảnh cũ cũng có tên.
- Ô ghi chú đầy 200 chữ thì gõ thêm không vào. Enter là xong. Dán nhiều dòng thì nối thành một dòng.
- Hai tấm thì dưới nút vẫn là "Thêm góc khác thì gợi ý sẽ đa dạng hơn" như SPEC mục 3, một tấm mới đổi câu.
- Ô chọn model: mỗi lựa chọn là một câu nói thường, tên model là dòng nhỏ bên dưới. Ô chọn của iPhone không cho hai dòng trong một lựa chọn.
- Tự chọn 1x ở chỗ "Kéo nền lại gần" thì coi như chụp thường, hai nút "Có chiều sâu" và "Chụp thường" ẩn. Chọn lại 2x hoặc 3x thì cách cũ trở lại.
- Chữ trên ba thẻ Góc máy đổi cho khỏi trùng nhau: ngang gối, ngang hông, ngược sáng (`src/core/depth-cards.ts`).
- Lưu cảnh mới mà máy báo hỏng thì bấm lại là ghi đè đúng cảnh đó. Rời màn Cảnh mới rồi làm lại thì là cảnh khác.
- Chạm đúp ở nút sang màn khác thì cú thứ hai bỏ qua: trong 0,4 giây, cách chỗ chạm đầu dưới 40 điểm. Trước đây chỉ vài nút có luật này.
- Màn "Không mở được màn này" có thêm nút "Về trang Cảnh". SPEC chưa có nút này, thêm vì app cài ở màn hình chính không có thanh địa chỉ. Chính trang Cảnh hỏng thì nút đó là "Mở Cài đặt".
- Đổi dáng, lật người, chụm, chỉnh tay chân, chọn món để dựa và chỗ app tự đặt đều theo luật mép của lúc kéo. Người đang nằm gọn thì không nhích, mở cảnh cũ ra xem thì người đứng yên.
- Chụm to thì dừng khi hết chỗ trong hình. Người vốn ở ngoài mép thì vào dần theo hai ngón tay.
- Lời AI cho một chỗ bỏ đi khi người cách chỗ AI đặt quá 0,7 m, dù đi bằng mấy lần kéo. Chụm to nhỏ không tính là đi. Cảnh lưu từ trước thì lấy chỗ đang đứng làm gốc.
- Dáng dùng được nhiều món thì câu "Dáng này cần" nói món vừa chọn, ở cảnh không có AI, Chọn nhanh, Thư viện và màn một dáng. Chọn lan can thì câu dặn an toàn cũng hiện.
- Ở chỗ có chiều sâu, bấm 1x mà app vốn đã để 1x thì coi như không đổi gì. Kéo khung ở "Kéo nền lại gần" thì giữ zoom đang dùng.
- Ghi chú: dán một từ dài quá chỗ còn lại thì không nhận từ đó, không cắt ngang.
- Khóa AI sai thì cạnh "Hỏi AI lại" có thêm "Mở Cài đặt". Ảnh quá một giây chưa mở xong thì khung ảnh ghi "Đang mở ảnh". SPEC chưa có hai chữ này.
- Nút "Không có mạng? Chọn nhanh một dáng" ở trang Cảnh đợi danh sách cảnh ra rồi mới hiện, để khỏi trượt đi dưới ngón tay. Quá một giây thì hiện luôn.

**Đợt 3, phiếu 3-1**

- Bấm "Tôi chụp xong rồi" ở chỗ đã có ảnh cất thì mở thẳng ảnh đó, bộ chọn không bật lên. Muốn thay thì bấm "Chọn ảnh khác". Nút này chỉ có ở chỗ đã cất ảnh, như phiếu và mẫu.
- Đang so một ảnh chưa cất, lùi về bài rồi bấm "Tôi chụp xong rồi" lần nữa thì bộ chọn vẫn bật. Bấm Hủy thì ảnh đang so còn nguyên.
- Mở một bước từ "Lệch chỗ nào" thì nút lùi trên hình đưa về màn So, không về trang Cảnh.
- Sang chỗ khác hoặc ra khỏi cảnh thì ảnh đang so dở bị bỏ. Tắt app cũng vậy: ảnh có mặt người nên chỉ vào máy khi bấm "Đạt rồi".
- Máy đầy lúc cất thì đứng lại ở màn So, ảnh còn đó để bấm lại, và hiện thêm nút "Không so, đánh dấu đã chụp".
- Bấm "Đạt rồi" thì dấu đã chụp hiện ngay, cất hỏng thì trả lại như trước. Lùi ra rồi mới hỏng thì câu "Chưa cất được ảnh. Máy có thể đã hết chỗ trống." hiện ở Cách chụp và Chọn chỗ của cảnh đó.
- Ghi cả bộ chỗ thì dấu và mã ảnh lấy của kho, không lấy của màn. Ảnh không còn chỗ nào trỏ tới bị xóa ngay trong lượt ghi đó.
- Hai câu mới, SPEC chưa có: "Không mở được ảnh đã chụp." khi ảnh đã cất đọc hỏng, "Đang cất ảnh" khi cất lâu hơn một giây.
- Xem lại ảnh đã cất rồi bấm "Đạt rồi" thì chỉ về Chọn chỗ, không ghi thêm gì.
- Vạch giữa mở ở chính giữa, mẫu vẽ ở 52%. Liên kết trong câu "Lệch chỗ nào" cao đúng một dòng chữ như mẫu, thấp hơn mức 44 điểm của nút.
- Ảnh vuông thì phủ kín khung, không coi là cầm khác chiều.
- Bấm "Chụp lại" hoặc lùi thì bài Cách chụp hiện ra từ đầu trang, không về chỗ đang cuộn.
- Đang so ảnh mà iPhone ngắt kho dữ liệu, mở lại không được thì app không tự tải lại trang như ở màn khác, vì tải lại là mất ảnh.
- Từ đây "Tôi chụp xong rồi" trong một cảnh không đánh dấu ngay nữa. Ở Dáng và Chọn nhanh, nơi không có cảnh, nút này vẫn như cũ.

**Đợt 3, phiếu 3-2**

- `layoutSheet` chỉ xếp ô, có thêm `planSheet` cho cả tờ.
- Phần vẽ ở `src/ui/draw-sheet.ts`.
- Nút ở thư viện đặt trong `IllustratedShoot.tsx` nên chín bố cục cũng gửi được.
- Cảnh một tấm ghi "tấm 1".
- Tên file `so-dang-cho-N.jpg` và `so-dang-<mã dáng>.jpg`.
- Lỗi chia sẻ khác `AbortError` thì chuyển "Lưu ảnh" kèm câu "Không mở được bảng chia sẻ. Lưu ảnh rồi gửi từ thư viện ảnh."
- Số trên ô theo danh sách bước, bước 0 không thêm vòng vì hình của bài đã có dấu X đỏ.
- Cỡ cố định 488 × 570, chữ 34 và 28.

**Đợt 3, phiếu 3-3**

1. Không sửa db.ts. backup.ts tự đổi ảnh sang dạng byte của kho bằng toBytes, fromBytes. Claude Code xem lại lúc gộp.
2. Phần thuần để chung trong backup.ts.
3. exportBackup có thêm tham số partLimit không bắt buộc.
4. Cách đặt tên ảnh trong zip là `images/<mã cảnh>/<mã ảnh>`, `images/luu/<mã>`, `images/luu/<mã>-nho`.
5. Cảnh đã xóa vẫn xuất. Cảnh mẫu không xuất, không nhập.
6. Dáng riêng nằm ở file đầu. Ảnh đã chụp nằm cùng file với cảnh.
7. version lớn hơn 1 báo cùng câu "File này không phải bản sao lưu của app."
8. Khi hết chỗ báo "Máy hết chỗ. Đã nhập N cảnh, phần còn lại chưa nhập."
9. Câu nhập xong và câu tiến độ do Duet đặt.
10. Mục Sao lưu đặt sau "Tự chạy bài".
11. "Để sau" ghi vào khóa riêng so-dang.nhac-sao-luu.
12. Chưa sao lưu lần nào thì đếm từ ngày tạo cảnh cũ nhất.
13. App chưa nạp dáng riêng lúc mở nên nhập xong không nạp lại dáng.
14. Bảng cards không xuất. Nhập cảnh nào xóa dòng cards của cảnh đó.
15. Cảnh đã xóa trong file vẫn ghi nhưng không đếm vào số thêm, cập nhật, giữ nguyên.
16. Lỗi lạ khi nhập báo "Không nhập được file này."

**Địa điểm, dữ liệu Đà Lạt**

- `when` lấy cột giờ nên tới. Giữ số thứ tự 30 của vườn cẩm tú cầu và mã DL-30 dù bảng đã bỏ hàng 29.
- DL-1.4 ghi "như trên" ở chiều sâu. Lấy cách một trong dòng Chỗ đặt máy, bấm 3x để Kéo nền lại gần. DL-22.2 ghi "sát mặt nước, thấp hơn gối", dùng ngang gối.
- Hồ Tuyền Lâm có tháng 12, 1, 2 theo đoạn tả sương lúc bình minh. Trường Đại học Đà Lạt xếp vào rừng theo bảng cảnh và hai bài dưới thông.

**Địa điểm Đà Lạt, ba màn**

1. Bỏ Cối Xay Gió, còn 29 điểm.
2. Sửa “Nguyệt Anh” thành “Nguyệt Ánh”.
3. DL-8.1 đến DL-8.3 viết theo dốc cũ, kèm câu chưa xác minh.
4. Thêm độ cao Ngang ngực, không có thẻ thư viện.
5. “Lấy trọn phía sau” không bấm được. “Không cần” không có chip.
6. Ô có hai lựa chọn lấy cái đầu cho chip.
7. Không ghi zoom thì lấy 1x.
8. DL-20.1 và DL-24.2 không có dáng.
9. Xem cách chụp dùng ảnh minh họa. Trường `scene` để dành cho cảnh AI Đà Lạt.
10. Long cho riêng phiếu này tạo `mau/dia-diem/` và sửa SPEC mục 4, 7, 8.

**Lịch chụp Đà Lạt 6–7/1**

1. Long bảo đưa 6 chỗ trong Doc "Đà Lạt 6–7/1: 6 chỗ chụp" vào app. SPEC chưa có mục này, khung chat nên thêm một mục cho lịch chụp.
2. Dữ liệu chỉ nằm ở `src/data/trips/`, không có bản ở `mau/` vì `mau/` khóa.
3. Bỏ hết đường dẫn và tên tài khoản trong Doc. Câu xưng "em", gọi "Anh" viết lại thành câu trung tính. "0.5x" viết "0,5x" như phần còn lại của app.
4. Không thêm điểm mới. Túi Mơ To (Chỗ 3) và Hoàng Hôn Chiều (Chỗ 5) cùng nối vào "Quán cà phê nhìn ra đồi, săn mây".
5. Góc chụp mở từng cái một, ghi vào `?goc=N` như công thức ở màn điểm.
6. Long giao thêm "Video mẫu" và "Gợi ý đồ" cho lịch này. SPEC chưa có, khung chat nên thêm vào mục lịch chụp.
7. Video đúng chỗ, đúng vật mốc nhưng khác dáng vẫn lấy, và ghi rõ chỗ khác trong lời mô tả. Góc nào không có video đúng chỗ thì để trống.
8. TikTok không phát được trong khung thì hiện: TikTok chưa phát được ở đây. Bấm "Mở trên TikTok" bên dưới.

## Ý để sau

- Máy cloud thiếu `LANG=C.UTF-8` nên bài thử sao lưu đỏ oan ở đó. Đặt sẵn biến này trong môi trường cloud thì hết.
- Màn So với mẫu: cho "Chọn ảnh khác" hiện cả khi vừa chọn xong lần đầu. Hiện chọn nhầm tấm thì phải lùi về bài rồi bấm lại "Tôi chụp xong rồi".
- Chạm vật thì cắt theo đúng đường viền của nó, bằng một model nhỏ chạy ngay trên máy (MediaPipe). Thêm một thư viện và một file chừng 15 MB, nên cần Long đồng ý và phải đo trên iPhone. Hiện app khoanh theo hình chữ nhật.
- Thư viện, tab Góc máy: thêm thẻ "Lấy trọn phía sau" cho nhà thờ, tòa tháp đứng gần. Khung chat đã dựng sẵn tấm ảnh mẫu thứ năm của Phố đèn lồng, chụp gần tòa tháp.
- Máy cloud chạy được WebKit đúng bản GitHub dùng: lấy phần `ms-playwright/webkit-*` và thư viện hệ thống từ ảnh máy của Playwright ở `mcr.microsoft.com`, không cài gì vào kho. Bắt được lỗi WebKit trước khi đẩy, đỡ mỗi lượt đợi GitHub 16 phút. Muốn dùng lâu dài thì cần một script trong kho.
- "So hai cách" ở chỗ dạy "Tách khỏi nền": hai hình cùng ghi "Cách 3 bước, bấm 2x", vì khác nhau ở chỗ đưa người ra trước ba bước và chuyển qua Chân dung. Chỗ đã tự chỉnh zoom hay kéo khung cũng có lúc như vậy. Có thể ghi thêm chỗ khác đó dưới hình.
- Chỗ thêm bằng thẻ "Thêm chỗ" chưa bỏ đi riêng được, muốn bỏ thì phải xóa cả cảnh. Nên có nút bỏ một chỗ do chính tay mình thêm.

## Nhật ký

- 02/01/2027, Claude Code thêm video mẫu và gợi ý đồ cho lịch Đà Lạt 6–7/1 trên `claude/gracious-ptolemy-9ab7kl`: 28 trên 43 góc có video, 15 góc thiếu. Chưa thử được khung TikTok thật. [Báo cáo](bao-cao/lich-da-lat/video-mau.md) chờ soát.
- 02/01/2027, Claude Code đưa lịch chụp Đà Lạt 6–7/1 vào app trên `phieu/lich-da-lat-6-7-1`: 6 chỗ, 43 góc, nối 8 điểm có sẵn. `npm run check` xanh, e2e chạy trên GitHub vì máy cloud không có trình duyệt. [Báo cáo](bao-cao/lich-da-lat/bao-cao.md) chờ soát.

- 31/12/2026, Codex soát PR #24, tái hiện cú bấm bị mất khi đổi màn trên cả main và nhánh phiếu, sửa 37 ô chữ Đà Lạt. [Lượt sửa trước khi gộp](bao-cao/dia-diem/bao-cao.md#lượt-sửa-trước-khi-gộp) chờ soát.

- 31/12/2026, Codex nối ba màn Địa điểm Đà Lạt trên `phieu/dia-diem`, thử 29 điểm và mở khi mất mạng. [Báo cáo và ảnh](bao-cao/dia-diem/bao-cao.md) chờ soát.

- 31/12/2026, Codex làm dữ liệu Địa điểm Đà Lạt trên `phieu/dia-diem`. Hai bản JSON khớp từng byte, 10 bài mới và cả bộ 1.164 bài đạt. Một agent khác đã soát. Chưa nối màn hình.

- 30/12/2026, Codex hoàn thành phiếu 3-3 trên Cloud, đã thử xuất, nhập và nhắc sao lưu. Chờ soát, gộp sau 3-2.

- 29/12/2026: phiếu 3-2 do Antigravity viết theo 9 việc nhỏ (tờ hướng dẫn JPEG 1080 px, nút "Gửi bài này cho người chụp" ở cảnh và thư viện/Chọn nhanh/chín bố cục, chia sẻ bằng `navigator.share` hoặc chuyển sang "Lưu ảnh"). Ở việc 9 bỏ vòng dấu X đỏ trùng ở bước 0 (`src/ui/draw-sheet.ts`), thêm ảnh chụp màn 390/360/430 (`e2e/guide-sheet.spec.ts`), xuất lại ba tờ thật. `npm run check` xanh (46 file, 1066 bài), e2e sau khi chạy lại 3 bài quá hạn do tải CPU 3 luồng xanh 405/405 trên Chromium và 405/405 trên WebKit (1 bài `CHUP_MAN=1` chạy riêng xanh 17/17). Chưa thử: iPhone thật, Zalo nén ảnh, Lưu ảnh trong app đã cài, mở qua http. Báo cáo ở `bao-cao/dot-3/bao-cao.md`, mục "Phiếu 3-2".
- 27/12/2026, 08:09: Claude Code làm phiếu 3-1 trên cloud. "Tôi chụp xong rồi" mở màn So với mẫu và bộ chọn ảnh trong cùng một cú chạm (`src/app/screens/MatchScreen.tsx`, `src/app/taken-photo.ts`), kéo vạch để so, chạm chỗ lệch là mở đúng bước (`src/core/off-steps.ts`), "Đạt rồi" cất ảnh và đánh dấu trong một lượt ghi (`saveResult` trong `src/data/db.ts`). Ảnh không rời máy. Đã soát chéo và sửa: máy lưu chậm không còn làm mất dấu và ảnh vừa cất, máy có chỗ lại thì "Đạt rồi" cất được ngay. `npm run check` xanh (1046 bài), trọn bộ trên trình duyệt 389 bài: Chrome xanh hết, WebKit đỏ một bài thử bấm nhanh quá, sửa bài rồi chạy lại xanh. Chưa thử trên iPhone thật. Báo cáo ở `bao-cao/dot-3/bao-cao.md`.
- 26/12/2026, 23:57: Claude Code sửa các chỗ một agent khác soát ra ở phiếu 2-4: không có lỗi nặng, sửa 5 lỗi vừa, 5 lỗi nhẹ, thêm 5 bài thử, để lại 3 lỗi nhẹ. Người ở mép hình mà đổi dáng, lật, chụm thì chân vẫn trong hình (`src/ve/index.ts`, `src/ve/footing.ts`), bấm 1x ở bài "Lấy trọn phía sau" không mất bài (`src/core/depth-off.ts`), câu nói đúng món vừa chọn, chạm đúp nút lùi chỉ lùi một màn (`src/ui/use-leave.ts`). `npm run check` xanh (1029 bài), trọn bộ trên trình duyệt xanh 341 bài trên Chrome và trên WebKit của máy cloud. Chưa thử: iPhone thật, khóa AI thật.
- 26/12/2026, 18:59: Claude Code làm phiếu 2-4 trên cloud, phiếu cuối của đợt 2. Sửa lỗi "ảnh đã đóng", các lỗi Duet thử trên bản web và ở phiếu 2-5 thuộc phần app, và lỗi nhỏ còn lại từ 2-1, 2-2, 2-6. Kéo người thì chân luôn nằm trong hình (`src/ve/index.ts`, `src/ui/edit/SpotBoard.tsx`), nút nào cũng áp lên thẻ đang chọn lúc bấm (`src/app/screens/SceneScreen.tsx`), màn hỏng có lối về trang Cảnh (`src/app/LoadGuard.tsx`). Đi hết mọi màn, tắt mạng ở từng bước, có một bài thử đi trọn một buổi chụp (`e2e/whole-trip.spec.ts`). `npm run check` xanh (1002 bài), `npm run e2e` 324 bài xanh trên Chrome và 324 bài xanh trên WebKit của máy cloud. Chưa thử: iPhone thật, khóa AI thật. Báo cáo ở `bao-cao/dot-2/bao-cao.md`, đầu file nói cho cả đợt, cuối file là phiếu 2-4.
- 26/12/2026, 0 giờ 14: Claude Code làm phiếu 2-6 trên cloud. App nằm nền mà Safari cắt kho dữ liệu thì tự mở lại rồi làm nốt việc dở (`src/data/revive.ts`), không mất cú kéo, cảnh đang tạo, dấu đã chụp, tim. Xin iPhone giữ dữ liệu (`src/data/keep.ts`). Xóa cảnh trả lại chỗ trống, kể cả cảnh xóa từ trước. Rời Cảnh mới thì ảnh đã chọn còn nguyên (`src/app/draft.ts`). "Không" chỉ cất gợi ý AI đi, xem lại được. Cảnh không AI có chiều sâu, tấm trống có thẻ "Thêm chỗ", lời AI nhắc về ảnh hiện ở Chọn chỗ, chụp theo một dáng cũng có nút "Tôi chụp xong rồi". Tắt thật tiến trình giữ kho của WebKit: bản cũ hỏng 6 trên 12 ca, bản mới đúng cả 23 ca. Agent khác soát chéo tìm ra ba lỗi, đã sửa. Khoanh vật lúc máy đang bận hay bị mất nét, đã sửa. `npm run check` xanh 973 test, trọn bộ trên trình duyệt xanh 297 trên 297 trên Chrome và trên WebKit của máy cloud. Chưa thử: iPhone thật, khóa AI thật. Báo cáo ở `bao-cao/dot-2/bao-cao.md`, mục "Phiếu 2-6".
- 25/12/2026, 19 giờ: khung chat tìm ra vì sao chụp ngửa máy thì người mẫu thành khổng lồ, đứng lơ lửng: app luôn coi như máy cầm thẳng. iPhone ghi sẵn độ nghiêng trong ảnh, `src/core/tilt.ts` đọc được, đang chạy ở trang thử. Phiếu 2-8 nối vào cảnh thật. Màn chọn vật: nhãn tên nằm hẳn trên nóc tháp, mặt tiền nhà thờ không còn bị gọi là cửa. Đã soát 16 cặp hình đợt 2 đặt cạnh mẫu: đúng thứ tự, chữ, màu, khoảng cách.
- 25/12/2026, 18 giờ 30: khung chat làm việc 4 Duet chuyển sang, gộp ở #14: `npm run check` 889 bài, bấm thử 245 trên 245 ở Chrome và ở WebKit. Màn "Chọn vật tạo chiều sâu" (`src/ui/edit/EditDepth.tsx`): chạm một cái hoặc khoanh quanh vật, app đoán đó là gì ngay trên máy, dời người, soạn lại bài. 40 lần chạm trên 17 tấm thì 33 lần ra đúng vật hoặc đúng loại (ảnh dựng 21 trên 22, ảnh chụp thật 12 trên 18), Chrome và WebKit ra như nhau. WebKit trên GitHub bắt được một lỗi thật: Safari thu nhỏ ảnh khác Chrome nên nhận nhầm cửa thành cổng, đã sửa bằng cách app tự thu nhỏ. Bộ máy vẽ có thêm bài "Lấy trọn phía sau" cho vật cao, trước đây zoom vào là mất đỉnh. Trang thử có thêm cảnh Phố đèn lồng và nút "Ảnh của tôi". Viết phiếu 2-7 để nối vào cảnh thật. Chưa thử trên iPhone.
- 25/12/2026, 12 giờ 45: Claude Code sửa các chỗ một agent khác soát ra ở phiếu 2-5, không có lỗi nặng hay vừa. Câu trên thẻ "Kéo nền lại gần" nay khớp với hình. Thêm bài thử cho 8 chỗ trước đây làm hỏng app mà không bài nào thấy. Bài thử chạm đúp đỏ trên GitHub là do cách bài thử gửi hai cú chạm, app không sai. `npm run check` xanh 791 test, `npm run e2e` xanh 237 trên 237 trên Chrome. 20 lỗi Duet gặp trên app đang chạy nằm ở `bao-cao/dot-2/kiem-thu-duet.md`, để phiếu 2-4 sửa.
- 25/12/2026, 11 giờ 04: Claude Code làm phiếu 2-5 trên cloud. Màn Cách chụp có hai nút "Có chiều sâu" và "Chụp thường", tắt rồi bật lại ra đúng bài cũ (`src/core/depth-off.ts`), và "So hai cách" đặt hai hình cạnh nhau (`src/ui/Compare.tsx`). Thư viện thêm hai tab "Chiều sâu" và "Góc máy", 18 thẻ, thẻ chiều sâu nào cũng chạy được bài mẫu (`src/core/depth-cards.ts`). Phần app cất sẵn trong máy tăng 1,16 MB vì thêm 18 ảnh. `npm run check` xanh 790 test, `npm run e2e` xanh 236 trên 236 trên Chrome, cả cỡ thường lẫn cỡ iPhone 14. Chưa thử: iPhone thật, một cảnh thật do AI gắn chiều sâu, WebKit. Báo cáo ở `bao-cao/dot-2/bao-cao.md`, mục "Phiếu 2-5".
- 25/12/2026, 7 giờ: Claude Code làm phiếu 2-3 trên cloud. Ba màn mới: Thư viện dáng (`src/app/screens/LibraryScreen.tsx`), một dáng (`PoseScreen.tsx`), Chọn nhanh (`QuickPickScreen.tsx`). Trang Cảnh có dòng "Không có mạng? Chọn nhanh một dáng". Mất mạng, từ lúc mở app tới lúc thấy 3 dáng: 1,8 giây trên máy cloud. Agent khác soát ra năm lỗi vừa, năm lỗi nhẹ, đã sửa hết, có bài thử. `npm run check` xanh 694 test, `npm run e2e` xanh 205 trên Chrome. Chưa thử: iPhone thật. Báo cáo ở `bao-cao/dot-2/bao-cao.md`, mục "Phiếu 2-3".
- 25/12/2026, 0 giờ 18: Claude Code đọc lại toàn bộ thay đổi của phiếu 2-2 sau khi sửa 7 lỗi, chạy lại `npm run check` xanh, rồi mở yêu cầu gộp. Các chỗ biết mà chưa sửa nằm ở cuối phần 2-2 trong `bao-cao/dot-2/bao-cao.md`, chuyển sang phiếu 2-4 khi soát lần cuối.
- 25/12/2026, 0 giờ 15: Claude Code sửa 7 lỗi mà một agent khác soát ra ở phiếu 2-2. Đáng kể nhất: chọn món đồ rồi chạm sàn liền tay thì người không còn nhảy về chỗ cũ (`src/app/screens/SceneScreen.tsx`, `src/ui/edit/SpotBoard.tsx`); mở app lần đầu rồi mất mạng vẫn dùng được; máy đầy thì không mất câu trả lời của AI, không tốn thêm lượt; xóa khóa là dừng hẳn mọi lượt đang hỏi. Lỗi nào cũng có bài thử đỏ trước rồi mới sửa. `npm run check` xanh 623 test, `npm run e2e` xanh 172 trên 172 trên Chrome. Chưa thử: iPhone thật, khóa AI thật, WebKit. Bảng lỗi và các chỗ biết mà chưa sửa ở `bao-cao/dot-2/bao-cao.md`.
- 24/12/2026, 18 giờ 16: Claude Code làm phiếu 2-2 trên cloud. Bốn phần mới: trang Cảnh, Cảnh mới, Chờ AI, cảnh không có AI (`src/app/screens/`, `src/app/analyze-scene.ts`). Chọn ảnh, bấm một nút, AI im thì vẫn có người đứng trên ba tấm. Mất mạng thì tự hỏi lại một lần, AI về muộn thì hỏi có xem không. `npm run check` xanh 608 test, `npm run e2e` xanh 154 trên 154 trên Chrome. Tắt mạng từ đầu thì chưa tới 2 giây có đủ ba người, giả làm máy chậm 4 lần thì 4,9 tới 6,4 giây. Chưa thử: iPhone thật, khóa AI thật, ảnh HEIC thật, WebKit. Báo cáo ở `bao-cao/dot-2/bao-cao.md`.
- 24/12/2026, 16 giờ 30: Claude Code làm phiếu 2-1 trên cloud. Ba màn mới: Cài đặt, Kiểm tra máy, Cách cài app (`src/app/screens/`). Khóa AI dán một lần là nhớ (`src/data/settings.ts`), sổ 20 lỗi có che khóa (`src/app/errors.ts`), mở lại app trong 2 giờ thì về đúng cảnh, chỗ, hình, bước (`src/app/resume.ts`). Agent khác soát ra một lỗi vừa, năm lỗi nhẹ và một bài thử sẽ đỏ trên WebKit, đã sửa hết, có bài thử kèm theo. Chưa thử trên iPhone thật và chưa hỏi thử bằng khóa thật.
- 24/12/2026, 11 giờ: khung chat viết lại lịch sử kho để gỡ email thật của Long khỏi chín lần gộp, nội dung mọi lần ghi giữ nguyên. Soát phiếu 2-0: đạt. Lỗi ảnh đã đóng đưa vào phiếu 2-4. Thêm câu "Làm liền" cho hôm Long đi vắng.
- 24/12/2026, 10 giờ 03: Claude Code làm phiếu 2-0 trên cloud. Tấm ảnh của cảnh không mở được thì câu báo hiện ngay giữa khung ảnh, vừa mở là thấy (`src/app/screens/SceneScreen.tsx`, `src/ui/app.css`), kèm một bài thử đỏ trên mã cũ. Sửa câu ghi chú sai trong `src/ui/late-fonts.ts`, không đổi mã. `npm run check` xanh 456 test, `npm run e2e` xanh 96 trên 96 trên Chrome và WebKit. Chưa thử: iPhone thật. Báo cáo ở `bao-cao/dot-2/bao-cao.md`.
- 24/12/2026, 2 giờ 45: khung chat thử trang web sau khi đăng bản mới thì app đã mở một lần cứ giữ bản cũ, tắt hẳn mới đổi. Thêm nút "Tải bản mới" ở màn đầu (`src/app/new-version.ts`), bốn bài thử trên bản build và một bài mất mạng (`e2e/new-version.spec.ts`). GitHub bấm thử trong máy có sẵn trình duyệt, một lượt kiểm còn chừng 8 phút, trước có lượt 31 phút.
- 24/12/2026, 1 giờ: Long duyệt hình góc máy và chiều sâu, khung chat đưa vào app. Bộ máy vẽ: sáu cách tạo chiều sâu, góc máy thấp, nắng gắt có bóng đổ, nền tính lại theo chỗ đặt máy, màn "Chỉnh cách chụp" dùng cùng hình (`src/ve/may/chieu-sau.js`). AI trả thêm `sun`, `depth`, `low` (`src/ai/prompt.ts`, `read-result.ts`). Thêm cảnh mẫu "Phố đèn lồng" bốn tấm, dựng bằng Blender. Trang chấm có nút "Mở cảnh này để chụp theo", trang đầu có mục "Cảnh đã mở". Tiêu cự sửa theo iPhone 14 Pro Max nên khoảng cách trong mọi bài ngắn lại 8%, `mau/bang-bai.json` viết lại theo. SPEC bản 6, phiếu 2-5. Chưa thử: câu hỏi mới với Gemini thật, tốc độ trên iPhone.
- 24/12/2026, 0 giờ 15: khung chat dựng kho GitHub, bật trang web, thử một phiên cloud. Hai bài thử phông chữ đỏ trên WebKit của Linux vì bài chờ sai cách, đã sửa (yêu cầu gộp số 1), mã app không đổi.
- 23/12/2026, 23 giờ 50: khung chat chuẩn bị cho Long làm bằng điện thoại. Chia đợt 2 thành năm phiếu nhỏ, viết luật "Làm trên cloud", trạm kiểm và đăng trên GitHub (`.github/workflows/kiem-tra-va-dang.yml`), lệnh tự cài thư viện khi mở phiên cloud (`scripts/cai-tren-cloud.mjs`). Hỏi AI: thêm bốn model dự phòng cùng một khóa, nhớ model nào đã hết lượt trong ngày, model trả lời hỏng thì hỏi model sau (`src/ai/quota.ts`, `models.ts`, `analyze.ts`). Không có AI: chạm sàn để đặt người, mỗi tấm một dáng, chỉ cách thử sáng bằng bàn tay. SPEC bản 5, thêm mục 15 chiều sâu và góc máy, chờ Long duyệt hình. Hình minh họa ở `mau/goc-may/`. Khung chat đã chạy trên một bản chép mới tinh, máy Linux giống máy cloud: `npm run check` xanh 408 test, `npm run e2e` xanh 79 bài trên Chrome, bản build mở được dưới đường dẫn con và khi mất mạng. Trên WebKitGTK mới thử tay phần chạm sàn, chạy đúng. Chưa thử: trọn bộ `npm run e2e` trên WebKit với phần mới, bốn model mới trên ảnh thật, GitHub, phiên cloud thật.
- 23/12/2026, 22 giờ 45: Claude Code sửa xong lỗi E1, phông chữ về trễ thì số trên hình giữ phông tạm (`src/ui/late-fonts.ts`, `src/app/screens/SceneScreen.tsx`). Theo cách Long chốt: chỉ chờ bằng `document.fonts.load`. Thêm một bài thử, mã cũ đỏ 10 trên 10 trên WebKit, mã mới xanh 10 trên 10. `npm run check` xanh 397 test, `npm run e2e` xanh 150 bài trên Chromium và WebKit. Chưa thử trên iPhone thật.
- 23/12/2026, 21 giờ 50: Claude Code chạy lại trên mã khung chat đã sửa, gồm cả phần hỏi AI. `npm run check` xanh 397 test, `npm run e2e` xanh 148 bài trên Chromium và WebKit. Sửa một dòng trong bài thử bàn phím cho khỏi sang nút kế trước khi hình đổi xong, mã app giữ nguyên. Bài "phông chữ tới trễ" từng đỏ là do app có lỗi thật, nhẹ và hiếm, chưa sửa: mục E1 trong `bao-cao/dot-1-tien-do.md`.
- 23/12/2026, 21 giờ 30: Long hỏi AI thật trên iPhone, `gemini-4-hydrogen` báo 503 cả 4 lần. Diễn đàn Google ngày 22/12 khuyên gói miễn phí chuyển sang `gemini-helium`. Khung chat thêm model đó làm mặc định, app tự hỏi model khác khi một model bận (`src/ai/models.ts`, `src/ai/analyze.ts`), bảng chấm có thêm dòng cộng các model. Chưa thử: một lần trả lời thật của AI.
- 23/12/2026, 21 giờ: khung chat soát đợt 1. Đạt phần mã. Sửa trong phần vẽ: Đặt người ở Trái, Phải luôn về đúng phía và câu nói đúng phía; thả khung thì luôn có mốc nằm đúng vạch; đổi cỡ khung không nhảy về cột cũ; nhóm đứng xa thì thôi nói chạm vai; câu "Để người cao một phần ba khung"; nút hai màn chỉnh cao 44; kéo tay chân và xoay 3D nhẹ hơn. AI không được nói lùi, tiến trong `camera`. Báo cáo ở `bao-cao/dot-1/soat.md`.
- 23/12/2026: đợt 1. Có dữ liệu trong máy, phần hỏi AI, trang chấm `#/thu/ai`, màn cảnh ba hình trên cảnh mẫu 5 chỗ. `npm run check` xanh 370 test, `npm run e2e` xanh 144 bài trên Chromium và WebKit. Chưa đạt: kéo tay chân và xoay sân 3D còn khựng quá 100 ms khi giả lập máy chậm, nằm trong `src/ve/may`. Chưa thử: iPhone thật, một lần hỏi AI thật, ảnh HEIC. Báo cáo ở `bao-cao/dot-1/bao-cao.md`.
- 23/12/2026: thêm vào đợt 0 phần chỉnh dáng và chỉnh cách chụp ngay trên hình (`src/ui/edit/`, thử ở `#/thu/chinh`), SPEC bản 4, bốn màn mẫu `12` tới `15`. Đã chạy: test tính toán, test trình duyệt trên Chromium ở ba bề rộng. Chưa thử: iPhone thật.
- 23/12/2026: đợt 0. Có bộ máy vẽ 32 dáng, chín bố cục, đặt người theo khung của AI, câu lệnh và phần đọc trả lời AI, 11 màn mẫu, cảnh mẫu 3 tấm. Test chạy trên Chromium và WebKitGTK 2.52. Chưa thử: iPhone thật, một lần gọi AI thật.
