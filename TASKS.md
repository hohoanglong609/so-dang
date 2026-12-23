# Bảng việc

## Ai làm gì

| Ai | Vai | Việc |
| --- | --- | --- |
| Claude trong khung chat | Đầu não | Nghe Long, viết SPEC và phiếu, đọc kết quả, viết việc cần sửa. Không viết mã của app |
| Claude Code | Thợ code | Làm trọn từng phiếu trong `viec/` |
| Antigravity | Người kiểm thử | Chạy, bấm thử, ghi lỗi. Không sửa mã |
| Long | Người quyết định | Giao việc, thử trên iPhone, duyệt |

## Một vòng cho mỗi đợt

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

Chế độ Auto để Claude Code khỏi dừng lại hỏi từng lệnh. Đẩy lên GitHub hoặc đụng vào phần hình đã duyệt thì nó vẫn hỏi. Hết lượt giữa chừng thì cứ để app Claude mở: nó chờ rồi chạy tiếp nếu lượt có lại trong 24 giờ, tối đa hai lần chờ. Hết lượt nhanh quá thì hạ từ Max xuống mức ngay dưới.

## Các đợt

Trạng thái: `chưa`, `đang làm`, `chờ kiểm thử`, `chờ soát`, `cần sửa`, `chờ Long thử`, `xong`.

| Đợt | Việc | Long xem gì | Trạng thái |
| --- | --- | --- | --- |
| 0 | Khung dự án, bộ máy vẽ, chỉnh dáng và chỉnh cách chụp trên hình, câu lệnh AI, màn mẫu, test nền | Trang thử chỉnh và trang mẫu trên iPhone | chờ Long thử |
| [1](viec/dot-1.md) | Dữ liệu, AI và trang chấm, màn cảnh với ba hình | Cảnh mẫu trên iPhone, chấm 10 cảnh thật | chờ Long thử |
| [2](viec/dot-2.md) | Trọn quy trình, thư viện, cài lên iPhone | Ra ngoài chụp thử | chưa |
| [3](viec/dot-3.md) | So với mẫu, dáng của nhóm, sao lưu | Gửi bài cho bạn, nhập dáng mới | chưa |
| [4](viec/dot-4.md) | Soát toàn bộ | Chụp thử 10 chỗ | chưa |

## Việc của Long

- [ ] **Thử chỉnh ngay trên hình bằng iPhone** (làm trước đợt 1, 5 phút). Trên laptop bấm đúp `XEM-TREN-IPHONE.cmd` (lần đầu máy tự cài thư viện, khoảng một phút), đợi mã QR, lấy iPhone cùng Wi-Fi quét mã, bấm "Thử chỉnh ngay trên hình". Kéo thử tay, gối, bàn chân, đầu, hông; xoay 3D; kéo khung ngắm; kéo người chụp. Chỗ nào giật, khó nắm trúng, hay ra dáng kỳ thì chụp màn hình báo Claude.
- [ ] **Khóa AI** (cần khi chấm ở đợt 1). Vào aistudio.google.com bằng tài khoản Google cá nhân, mở API Keys, bấm Create API key, chép khóa. Khóa giống mật khẩu: chỉ dán vào ô khóa trong app, không gửi cho agent, không để trong thư mục này. Lộ thì vào chỗ cũ xóa khóa, tạo khóa mới.
- [ ] **Chụp 10 cảnh** (cần khi chấm ở đợt 1). Mỗi cảnh 3 tấm tổng quát, để 1x, cầm máy thẳng ngang mắt, thấy mặt sàn, không có mặt người. Để ngoài thư mục này vì kho mã sẽ công khai. Muốn thử trước ở nhà thì dùng hai cảnh dựng sẵn trong `mau/anh-thu/`.
- [ ] **Kho GitHub** (cần ở đợt 2). Kho công khai, bật Pages với nguồn GitHub Actions.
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

## Ý để sau

- AI có trả về lời nhắc và câu tóm tắt cho cả cảnh. SPEC chưa nói hiện ở đâu nên app chưa hiện.
- `recentScenes` đang đọc hết ảnh của các cảnh và trả về cả cảnh mẫu. Đợt 2 làm trang đầu thì nên quyết có ẩn cảnh mẫu không, và có cần bản đọc nhẹ không.

## Nhật ký

- 23/12/2026, 22 giờ 45: Claude Code sửa xong lỗi E1, phông chữ về trễ thì số trên hình giữ phông tạm (`src/ui/late-fonts.ts`, `src/app/screens/SceneScreen.tsx`). Theo cách Long chốt: chỉ chờ bằng `document.fonts.load`. Thêm một bài thử, mã cũ đỏ 10 trên 10 trên WebKit, mã mới xanh 10 trên 10. `npm run check` xanh 397 test, `npm run e2e` xanh 150 bài trên Chromium và WebKit. Chưa thử trên iPhone thật.
- 23/12/2026, 21 giờ 50: Claude Code chạy lại trên mã khung chat đã sửa, gồm cả phần hỏi AI. `npm run check` xanh 397 test, `npm run e2e` xanh 148 bài trên Chromium và WebKit. Sửa một dòng trong bài thử bàn phím cho khỏi sang nút kế trước khi hình đổi xong, mã app giữ nguyên. Bài "phông chữ tới trễ" từng đỏ là do app có lỗi thật, nhẹ và hiếm, chưa sửa: mục E1 trong `bao-cao/dot-1-tien-do.md`.
- 23/12/2026, 21 giờ 30: Long hỏi AI thật trên iPhone, `gemini-4-hydrogen` báo 503 cả 4 lần. Diễn đàn Google ngày 22/12 khuyên gói miễn phí chuyển sang `gemini-helium`. Khung chat thêm model đó làm mặc định, app tự hỏi model khác khi một model bận (`src/ai/models.ts`, `src/ai/analyze.ts`), bảng chấm có thêm dòng cộng các model. Chưa thử: một lần trả lời thật của AI.
- 23/12/2026, 21 giờ: khung chat soát đợt 1. Đạt phần mã. Sửa trong phần vẽ: Đặt người ở Trái, Phải luôn về đúng phía và câu nói đúng phía; thả khung thì luôn có mốc nằm đúng vạch; đổi cỡ khung không nhảy về cột cũ; nhóm đứng xa thì thôi nói chạm vai; câu "Để người cao một phần ba khung"; nút hai màn chỉnh cao 44; kéo tay chân và xoay 3D nhẹ hơn. AI không được nói lùi, tiến trong `camera`. Báo cáo ở `bao-cao/dot-1/soat.md`.
- 23/12/2026: đợt 1. Có dữ liệu trong máy, phần hỏi AI, trang chấm `#/thu/ai`, màn cảnh ba hình trên cảnh mẫu 5 chỗ. `npm run check` xanh 370 test, `npm run e2e` xanh 144 bài trên Chromium và WebKit. Chưa đạt: kéo tay chân và xoay sân 3D còn khựng quá 100 ms khi giả lập máy chậm, nằm trong `src/ve/may`. Chưa thử: iPhone thật, một lần hỏi AI thật, ảnh HEIC. Báo cáo ở `bao-cao/dot-1/bao-cao.md`.
- 23/12/2026: thêm vào đợt 0 phần chỉnh dáng và chỉnh cách chụp ngay trên hình (`src/ui/edit/`, thử ở `#/thu/chinh`), SPEC bản 4, bốn màn mẫu `12` tới `15`. Đã chạy: test tính toán, test trình duyệt trên Chromium ở ba bề rộng. Chưa thử: iPhone thật.
- 23/12/2026: đợt 0. Có bộ máy vẽ 32 dáng, chín bố cục, đặt người theo khung của AI, câu lệnh và phần đọc trả lời AI, 11 màn mẫu, cảnh mẫu 3 tấm. Test chạy trên Chromium và WebKitGTK 2.52. Chưa thử: iPhone thật, một lần gọi AI thật.
