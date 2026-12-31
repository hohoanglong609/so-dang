# Báo cáo đợt 3: so với mẫu, dáng của nhóm, sao lưu

Mỗi phiếu một mục. Ảnh màn ở `man/`, 390 × 844, chỉ dùng cảnh mẫu. Ảnh đặt cạnh mẫu ở `ghep/`.

## Phiếu 3-1: so ảnh vừa chụp với mẫu

Phiếu: `viec/3-1.md`. Làm ngày 27/12/2026, trên cloud.

### Đã làm

- **Vào màn.** "Tôi chụp xong rồi" mở màn "So với mẫu" (`/canh/:id/so?cho=3`), cùng cú chạm đó mở luôn bộ chọn ảnh. Không chọn gì thì đứng ở màn này với hình mẫu, "Chọn ảnh vừa chụp" và "Không so, đánh dấu đã chụp". Chỗ đã có ảnh cất thì mở thẳng ảnh đó, có "Chọn ảnh khác".
- **So.** Mẫu có lưới bên trái, ảnh vừa chụp bên phải, chồng khít. Kéo ở đâu trên hình cũng dời vạch, phím mũi tên dời 5%, máy đọc màn hình thấy một thanh trượt tên "Vạch giữa". Ảnh cầm khác chiều với mẫu thì thấy trọn ảnh kèm câu "Mẫu cầm máy dọc, ảnh này cầm ngang." hoặc ngược lại.
- **Lệch chỗ nào.** Tối đa ba liên kết lấy từ chính bài Cách chụp của chỗ đó. Chạm thì mở đúng bước, bài đứng yên. Lùi lại thì vẫn đang so đúng ảnh cũ.
- **Đạt rồi** cất ảnh, đánh dấu và xóa ảnh cũ trong một lượt ghi: máy đầy hay kho đứt giữa chừng thì ảnh cũ, dấu cũ còn nguyên. **Chụp lại** về bước đầu, không cất gì.
- **Riêng tư.** Ảnh được vẽ lại thành JPEG cạnh dài 1600, bỏ hết thông tin kèm theo (giờ, vị trí). Trước khi bấm "Đạt rồi" ảnh chỉ nằm trong bộ nhớ. Bài thử nghe mọi yêu cầu mạng của cả trình duyệt, có sẵn khóa AI giả trong máy: không yêu cầu nào ra ngoài app. Xóa cảnh thì ảnh cũng mất.
- **Máy đầy.** Báo "Chưa cất được ảnh. Máy có thể đã hết chỗ trống.", ảnh còn đó để bấm lại, và có nút "Không so, đánh dấu đã chụp".

Màn So nằm trong màn cảnh, không phải màn riêng: chỗ vừa chỉnh mà máy đầy chưa lưu được thì mẫu vẫn vẽ đúng bản đó, so xong bản chỉnh không mất.

### Lỗi tự tìm ra, đã sửa

- "Chụp lại" lùi về bài thì trình duyệt tự cuộn xuống cuối trang, không thấy hình ở bước đầu.
- Sửa một chỗ mà ghi hỏng, sau đó cất ảnh mới, tới lúc ghi bù thì chỗ đó trỏ lại ảnh cũ đã xóa.
- Mở ảnh ngay sau lúc cất có khi đọc trúng bản cũ: nay đọc trong một phiên, như cảnh.
- Hai câu báo đỏ hiện cùng lúc khi vừa chọn nhầm ảnh hỏng vừa gặp máy đầy: nay chỉ còn câu của việc vừa bấm.
- Đang đọc ảnh mới mà bấm "Đạt rồi" thì app nhận ảnh cũ: nay nút mờ đi tới khi ảnh mở xong.

### Dùng sai thử

Chạm đúp "Tôi chụp xong rồi" (40 và 200 mili giây), bấm hai lần trong cùng một nhịp, bấm "Đạt rồi" hai lần, bấm "Đạt rồi" rồi lùi ngay, kéo vạch ra ngoài hai mép, vuốt dọc trên hình, ảnh vuông, ảnh dài hẹp 400 × 2400, ảnh nhỏ xíu, file không phải ảnh, file HEIC hỏng, đang có ảnh mà chọn nhầm file hỏng, chọn ảnh xong trước khi mã của màn tải xong, app bị tắt lúc đang so, máy đầy, kho đứt trước và giữa lúc cất, cửa sổ thấp 390 × 664 và 390 × 500, chữ to 130%.

### Làm hỏng thử

Làm hỏng 43 chỗ trong một bản chép riêng, mỗi lần một chỗ, rồi xem bài thử có đỏ không: 40 chỗ đỏ ngay. Hai chỗ chưa bài nào thấy thì đã thêm vào bài (ảnh vuông với mẫu cầm ngang, ghi bù trỏ lại ảnh cũ), lượt sau cả hai đều đỏ. Một chỗ là mã thừa, đã bỏ.

### Soát chéo

Một phiên khác soát bản `d029433`. Từng lỗi dưới đây có bài thử đỏ trước rồi mới sửa mã.

- **Nặng: mất dấu và ảnh khi máy lưu chậm.** Bấm "Đạt rồi", lùi ngay rồi chạm "Ghế" trước khi lưu xong thì chỗ vừa chụp bị thay, ảnh nằm lại trong máy không ai trỏ tới, xóa cảnh cũng không mất. Nay dấu hiện ngay lúc bấm nên chỗ đó được giữ. Ghi cả bộ chỗ thì dấu và mã ảnh lấy của kho. Ảnh nào không còn chỗ trỏ tới thì bị xóa trong cùng lượt ghi. Nhận gợi ý của AI lúc đang cất cũng mắc lỗi này, nay hết.
- **Vừa: "Đạt rồi" hỏng mãi.** Đổi món đồ lúc máy đầy, sau đó máy có chỗ lại mà bấm "Đạt rồi" vẫn báo hỏng. Nay app ghi bù bộ chỗ trước, cùng đường ghi cũ, rồi mới cất ảnh. Còn đầy thì báo như cũ, không cất lén về sau.
- **Nhẹ, đã sửa cả:** lượt cất trước xong thì bỏ luôn ảnh mới đang so; ảnh đã cất không mở lại được mà màn im lặng (nay ghi "Không mở được ảnh đã chụp."); chạm đúp "Chọn ảnh vừa chụp" gọi bộ chọn hai lần; chữ to 130% thì dấu phẩy rớt xuống đầu dòng; cất lâu hơn một giây chỉ thấy nút mờ (nay ghi "Đang cất ảnh"); so xong rồi vuốt đi tới thì nút lùi còn ghi "Về So với mẫu". Dấu phẩy và nút lùi phải sửa thêm lần nữa, xem bên dưới.
- **Tự tìm thêm lúc sửa:** cất hỏng khi đã lùi ra thì không thấy câu nào, nay câu "Chưa cất được ảnh…" hiện cả ở Cách chụp và Chọn chỗ. Hai lượt cất nối nhau mà lượt trước hỏng, lượt sau được thì câu đó nằm lại dù ảnh sau đã vào máy, nay hết.
- **20 chỗ làm hỏng mà không bài nào thấy:** đã thêm bài cho cả 20. Làm hỏng lại 50 chỗ trong bản chép riêng, gồm 20 chỗ đó và mọi đoạn mã vừa thêm: lượt cuối bài nào cũng đỏ. Hai đoạn làm hỏng mà bài vẫn xanh hóa ra là mã thừa, đã bỏ.

Chạy lại bốn script của người soát trên bản đóng gói mới, cả Chrome và WebKit: không còn mất dấu, không còn ảnh vô chủ. "Thêm chỗ" lúc máy bận trước đây hỏng 5 trên 5 lượt ở WebKit, nay 0 trên 5.

Người soát kiểm lại lần hai ở `1d23bee`: lỗi nặng và lỗi vừa đã hết, còn ba lỗi nhẹ. Ba lỗi đó nay cũng đã sửa, bài thử đỏ trước rồi mới sửa mã, và người soát đã xem lại:

- Chữ to 130% ở máy 360, liên kết phải xuống dòng thì dấu phẩy trôi ra sát lề phải. Nay dấu phẩy nằm trong cùng khối với liên kết.
- So xong, lùi hẳn ra trang Cảnh rồi vuốt đi tới thì nút lùi vẫn ghi "Về So với mẫu".
- Mở bộ chọn, rời cảnh rồi ảnh mới tới thì ảnh bị giữ trong bộ nhớ, kho đứt hẳn mà app không dám tự tải lại. Nay ảnh đó bị bỏ.

Người soát làm hỏng thử 43 chỗ theo cách riêng: 42 chỗ đỏ. Chỗ còn lại (bấm "Đạt rồi" cho ảnh cũ lúc ảnh mới còn đang tới) nay có bài giữ.

Ảnh của ba trạng thái mới: `man/3-1-dang-cat-anh.jpg`, `man/3-1-anh-da-cat-khong-mo-duoc.jpg`, `man/3-1-may-day-ve-bai.jpg`.

### Bài thử cũ phải đổi

"Tôi chụp xong rồi" trong cảnh nay sang màn So chứ không đánh dấu ngay, nên 12 chỗ ở 7 file (`background`, `new-scene`, `new-version`, `scene`, `scene-mishaps`, `scene-review`, `whole-trip`) bấm thêm "Không so, đánh dấu đã chụp". Điều đòi hỏi giữ nguyên, không bỏ bài nào.

### Chỗ tự quyết

Ghi đủ ở mục "Đợt 3, phiếu 3-1" trong `TASKS.md`. Năm chỗ Long nên biết:

- Vừa chọn nhầm tấm lần đầu thì chưa có nút đổi ảnh ngay trên màn, phải lùi về bài rồi bấm lại "Tôi chụp xong rồi". Phiếu và mẫu chỉ cho "Chọn ảnh khác" ở chỗ đã cất ảnh. Đã ghi vào "Ý để sau".
- Tắt app lúc đang so thì mất ảnh đang so, mở lại vẫn về màn này để chọn lại.
- "Đạt rồi" xong mà vuốt lùi thì về Cách chụp, lùi thêm lần nữa mới ra trang Cảnh.
- Máy đầy thì ở lại màn So, không tự đánh dấu.
- Hai câu mới chưa có trong SPEC: "Không mở được ảnh đã chụp." và "Đang cất ảnh".

### So với mẫu

Đã mở ảnh ra nhìn ở 390 × 844, 360 × 780, 430 × 932, 390 × 664, có thanh trạng thái, cả Chrome và WebKit.

- `ghep/3-1-so-voi-mau.jpg` cạnh mẫu `10`: khớp thứ tự, màu, cỡ, khoảng cách. Khác hai chỗ: vạch mở ở 50% thay vì 52%, và câu "Lệch chỗ nào" dài ba dòng thay vì hai, vì phiếu lấy nguyên câu của bước ("đưa vạch trên ngang chân mày") còn mẫu viết tắt ("canh vạch trên").
- `ghep/3-1-mo-lai-anh-da-cat.jpg`: thêm "Chọn ảnh khác" cạnh tựa.
- `ghep/3-1-anh-cam-ngang.jpg`: thêm dòng nói chiều cầm máy.
- Ở 360 × 780 dòng liên kết thứ hai chạm mép trên hai nút, cuộn một chút là thấy đủ. Chữ to 130% thì cả câu nằm dưới hai nút, cuộn mới thấy, trang không tràn ngang.

Ba ảnh nên xem trước: `man/3-1-so-voi-mau.jpg`, `man/3-1-mo-buoc-lech.jpg`, `man/3-1-mau-cam-ngang.jpg`.

### Lệnh đã chạy

Con số dưới đây là của lượt chạy sau lần sửa cuối, sau soát chéo.

- `npm run check`: kiểu, 1046 bài thử trong 45 file, build, đều xanh.
- `npm run e2e -- --trace off --workers 3` trên Chrome: 389 bài xanh, không bài nào phải chạy lại, 12,0 phút.
- Trọn bộ trên WebKit của máy cloud, 3 luồng: 388 trên 389 bài xanh, 18,1 phút. Bài đỏ là bài "ảnh tới chậm" vừa viết thêm: nó bấm "Chọn ảnh khác" hai lần cách nhau chừng 0,3 giây, app coi là chạm đúp và bỏ qua cú sau, đúng như thiết kế. Sửa bài cho đợi đủ 0,4 giây rồi chạy lại: riêng bài đó 40 trên 40, cả file như dòng dưới. Mã của app không đổi sau lượt trọn bộ này.
- Lặp 3 lượt trên WebKit: `e2e/match.spec.ts` 132 trên 132. Trước lần sửa cuối đã lặp 6 lượt, 252 trên 252, và các bài kho đứt trong `background` 90 trên 90.
- Mỗi thao tác chậm thêm 1,1 giây trên Chrome, trọn `e2e/match.spec.ts`: 44 trên 44. Kiểu vẽ chữ của GitHub, trọn file đó: 44 trên 44.
- Năm bài từng đỏ, đều do bài thử chứ app không sai. Hai bài chạm đúp: WebKit của máy cloud vẽ bằng CPU nên giao cú chạm sau trễ quá 0,4 giây, không còn là chạm đúp. Nay dựng sẵn màn, vẽ thưa điểm rồi mới chạm, chạy 4 luồng cho nặng máy thì 8 trên 8. Bài "ảnh mở chậm" nhìn từ ngoài thì lỡ mốc 1 giây, nay ghi diễn biến ngay trong trang. Bài "ngón thứ hai" đọc số trước khi màn kịp vẽ lại, nay đợi hai khung hình. Bài kéo vạch quá dài so với hạn 90 giây lúc chậm tay, đã tách đôi.

### Chưa thử được

- iPhone thật: bộ chọn ảnh mở cùng lúc đổi màn, bảng chọn của iPhone hiện ở đâu, ảnh HEIC vừa chụp, kéo vạch bằng ngón tay sát mép màn hình, VoiceOver đọc thanh trượt.
- Ảnh chụp thật có người. Ảnh thử là ảnh cảnh mẫu và hình do bộ máy vẽ của app dựng.

### Lỗi đã biết, chưa sửa

- Cửa sổ thấp (390 × 664, Safari chưa cài lên màn hình chính) hoặc chữ to 130% thì câu "Lệch chỗ nào" nằm dưới hai nút, cuộn mới thấy. Muốn thấy ngay thì phải thu nhỏ hình so, khác mẫu, nên để Long quyết.
- So xong, vuốt đi tới gặp lại bài ở bước lệch rồi tải lại trang đúng ở đó thì nút lùi lại ghi "Về So với mẫu", bấm thì về Chọn chỗ. Không mất gì.
- Mở cùng một cảnh ở hai thẻ trình duyệt, thẻ này cất ảnh rồi thẻ kia đổi món đồ để dựa thì mất dấu và ảnh vừa cất. App cài trên iPhone chỉ có một thẻ nên không gặp.
- Bấm "Đạt rồi" rồi ra khỏi cảnh ngay, mà lần cất đó hỏng, thì chỉ có trong sổ lỗi, không có câu báo. Mở lại cảnh thì chỗ đó chưa có dấu.
- Cất hai ảnh nối nhau cho cùng một chỗ mà cả hai đều hỏng thì dấu còn trên màn tới khi mở lại cảnh. Câu báo hỏng vẫn hiện.
- Ảnh đã cất chỉ xem lại được bằng nút "Tôi chụp xong rồi" ở cuối bài Cách chụp của chỗ đó. SPEC chưa nói tới lối nào khác.
- Đang kéo vạch từ sát mép màn hình thì app chặn vuốt lùi của iPhone. Mới thử được là app có chặn, chưa thử trên máy thật.

### Long thử trên iPhone

1. Chụp một chỗ theo app, quay lại bấm "Tôi chụp xong rồi", chọn tấm vừa chụp.
2. Kéo vạch giữa. Thấy lệch ở đâu không? Bấm vào liên kết lệch có đúng bước cần xem lại không, lùi lại có còn đúng ảnh không?

## Phiếu 3-2: gửi bài chụp cho người khác

Trạng thái: đã gộp (`b58658c`).

Phiếu: `viec/3-2.md`. Làm theo 9 việc nhỏ trên nhánh `phieu/3-2` (Antigravity viết việc 1 và việc 9). Hoàn tất ngày 29/12/2026.

### Đã làm

- **Xếp chữ và bố cục tờ (`src/core/guide-sheet.ts`, `tests/guide-sheet.test.ts`).** Không import React, không đụng `document` hay `canvas`. Hằng cỡ cố định: tờ rộng `1080`, ảnh mỗi bước `488 × 570`, câu chính `34` px, câu phụ `28` px, trần `16.777.216` điểm ảnh. Có `wrapText`, `layoutSheet` (chỉ xếp hai cột các ô bước) và `planSheet` (gồm tấm tổng quát trên cùng kèm dòng "Đứng lại chỗ đã chụp tấm N", các ô bước, bảng Đứng/Sáng/Dọn cuối tờ).
- **Vẽ tờ (`src/ui/draw-sheet.ts`).** Hàm `buildSheet(input, signal?)` đợi `fontsSoon()`, đo chữ bằng canvas nháp `1 × 1` rồi trả bộ nhớ ngay, vẽ tấm tổng quát bằng `drawSpots` (khi có `top`), vẽ lần lượt từng ô bước trên canvas nháp `488 × 570` (mỗi ô kiểm `signal?.aborted` và nhường màn bằng `setTimeout(0)`), không dùng `ctx.filter`, xuất JPEG chất lượng `0,85` rồi trả bộ nhớ mọi canvas. Ở việc 9 đã bỏ vòng tròn dấu X đỏ của tờ ở bước 0 (và xóa `DONT_RED`, `CROSS_ARM` không còn dùng) vì hình của bài đã tự vẽ sẵn một dấu X đỏ ở góc phải; bước 1 trở đi giữ nguyên vòng số màu `#a63d60`.
- **Xem trước và gửi (`src/ui/GuideSheet.tsx`, `src/ui/app.css`).** Màn phủ kín có `role="dialog"`, chừa vùng an toàn trên/dưới, giữ dòng "Đang vẽ tờ hướng dẫn" khi chưa xong, hủy bằng `AbortController` và thu hồi `URL.revokeObjectURL` khi đóng. Nút "Gửi" gọi thẳng `navigator.share({ files })` trong cú chạm (không `await` trước), bỏ qua `AbortError`; lỗi khác chuyển sang "Lưu ảnh" kèm câu "Không mở được bảng chia sẻ. Lưu ảnh rồi gửi từ thư viện ảnh.". Máy không hỗ trợ chia sẻ file thì nút là "Lưu ảnh", tải xuống đúng tên file.
- **Nối nút gửi (`src/app/screens/SceneScreen.tsx`, `src/app/screens/IllustratedShoot.tsx`).** Thêm nút phụ "Gửi bài này cho người chụp" cuối bài Cách chụp trong cảnh (`so-dang-cho-N.jpg`) và trong bài minh họa của thư viện / Chọn nhanh / chín bố cục (`so-dang-<mã dáng>.jpg`, bỏ phần tấm tổng quát). Tờ luôn dùng đúng bài đang chạy trên màn (đã chỉnh cách chụp, đổi sang "Chụp thường" hoặc đổi Trái/Giữa/Phải).
- **Bài thử (`tests/guide-sheet.test.ts`, `e2e/guide-sheet.spec.ts`).** 20 bài unit test cho `wrapText`, `layoutSheet`, `planSheet`. 17 bài e2e (16 bài chạy thường trên cả Chromium và WebKit, 1 bài chỉ chạy khi `CHUP_MAN=1` trên Chromium để chụp màn hình các trạng thái ở 390 × 844, 360 × 780, 430 × 932).

### Ảnh đã xuất và kiểm tra

- Ba tờ thật trong `bao-cao/dot-3/man/`:
  - `3-2-to-cho-thuong.jpg` (`1080 × 4107` px, 6 ô, có tấm tổng quát kèm "Đứng lại chỗ đã chụp tấm 2").
  - `3-2-to-chieu-sau.jpg` (`1080 × 4183` px, 6 ô, có tấm tổng quát kèm "Đứng lại chỗ đã chụp tấm 1").
  - `3-2-to-ba-nguoi.jpg` (`1080 × 2582` px, 6 ô, bỏ tấm tổng quát vì là bài thư viện `ba-nguoi-ngoi-so-le`).
  - Đã mở lại cả ba tờ sau khi sửa `src/ui/draw-sheet.ts`: ô bước 0 chỉ còn đúng một dấu X đỏ ở góc phải; bước 1–5 có vòng số ở góc trái; chữ rõ ràng, không tràn ô, bảng Đứng/Sáng/Dọn thẳng hàng.
- Ảnh trạng thái (JPEG ở 390 × 844, 360 × 780, 430 × 932): `3-2-nut-gui*.jpg`, `3-2-dang-ve*.jpg`, `3-2-gui*.jpg`, `3-2-luu-anh*.jpg`, `3-2-loi-chia-se*.jpg`, cùng `3-2-xem-truoc.jpg`. Đã xem kiểm: gọn gàng, không tràn ngang, nút đủ cao.

### Lệnh đã chạy

Chạy trên Linux bash (dùng `npm` / `npx` thay cho `npm.cmd` / `npx.cmd` trên PowerShell):

- `npm run check`: xanh — `tsc --noEmit` sạch, 46 file / 1066 bài thử đạt (102.45s), `vite build` xong trong 814ms.
- `CHUP_MAN=1 npx playwright test e2e/guide-sheet.spec.ts --project=chromium`: xanh, 17/17 bài đạt (1.6m).
- Toàn bộ e2e (406 bài / trình duyệt trong 18 file = 405 bài thường + 1 bài `CHUP_MAN=1` bỏ qua khi chạy thường), chạy theo nhóm do trần 10 phút mỗi lệnh:
  - `guide-sheet`, `ai-lab`, `depth` (3 luồng): 86 đạt, 2 bỏ qua (`CHUP_MAN=1`), 4.7m — Chromium 43 đạt / 1 bỏ qua, WebKit 43 đạt / 1 bỏ qua.
  - `edit-depth`, `edit`, `engine-lab`, `no-ai`, `whole-trip` (3 luồng): 46 đạt, 4.0m — Chromium 23, WebKit 23.
  - `depth-screens`, `new-version` (3 luồng): 91/92 đạt, 7.2m — Chromium 45/46, WebKit 46/46. Bài đỏ là kiểm tra tốc độ `new-version.spec.ts:257` trên Chromium (`5107 ms` so với trần `5000 ms` do tải CPU 3 luồng); chạy lại riêng 1 luồng xanh (17.5s).
  - `library` (3 luồng): 94/96 đạt, 5.4m — Chromium 48/48, WebKit 46/48. Hai bài đỏ là `library.spec.ts:242` ("máy hết chỗ, thả tim") trên WebKit quá hạn do tải CPU 3 luồng; chạy lại riêng 1 luồng xanh 3/3 (16.9s).
  - `background` (3 luồng): 52 đạt, 3.6m — Chromium 26, WebKit 26.
  - `match` (3 luồng): Chromium 44/44 (5.4m), WebKit 44/44 (6.7m).
  - `new-scene` (3 luồng): Chromium 67/67 (7.7m); WebKit 66/67 xanh (chạm trần 10 phút trước bài cuối) + bài cuối `"bề rộng 430"` chạy riêng 1 luồng xanh (12.3s) = 67/67.
  - `scene-mishaps`, `scene-review` (3 luồng): 96 đạt, 6.8m — Chromium 48, WebKit 48.
  - `scene`, `settings` (3 luồng): 120 đạt, 5.9m — Chromium 60, WebKit 60.
- Tổng sau khi chạy lại các bài bị quá hạn do tải CPU / trần lệnh: **Chromium 405/405 xanh (1 bỏ qua `CHUP_MAN=1`), WebKit 405/405 xanh (1 bỏ qua `CHUP_MAN=1`)**.

### Chỗ tự quyết

Ghi đủ ở mục "Đợt 3, phiếu 3-2" trong `TASKS.md`:

1. `layoutSheet` chỉ xếp ô, có thêm `planSheet` cho cả tờ.
2. Phần vẽ ở `src/ui/draw-sheet.ts`.
3. Nút ở thư viện đặt trong `IllustratedShoot.tsx` nên chín bố cục cũng gửi được.
4. Cảnh một tấm ghi "tấm 1".
5. Tên file `so-dang-cho-N.jpg` và `so-dang-<mã dáng>.jpg`.
6. Lỗi chia sẻ khác `AbortError` thì chuyển "Lưu ảnh" kèm câu "Không mở được bảng chia sẻ. Lưu ảnh rồi gửi từ thư viện ảnh."
7. Số trên ô theo danh sách bước, bước 0 không thêm vòng vì hình của bài đã có dấu X đỏ.
8. Cỡ cố định `488 × 570`, chữ `34` và `28`.

### Chưa thử được

- iPhone thật (bảng chia sẻ hệ thống từ cú chạm nút "Gửi", độ nét, tốc độ vẽ và bộ nhớ canvas).
- Gửi tờ qua Zalo để kiểm tra chất lượng sau khi Zalo nén ảnh.
- Nút "Lưu ảnh" trong app đã cài lên màn hình chính iPhone (thẻ `<a download>`).
- Mở qua `http` (không có `navigator.share` / bối cảnh bảo mật trên điện thoại).
- Ba bài e2e không thuộc phiếu 3-2 (`new-version.spec.ts:257`, 2 bài `library.spec.ts:242`) bị quá hạn khi chạy 3 luồng chung trên máy Linux 4 CPU nhưng xanh ngay khi chạy 1 luồng; cần xem lại trên CI GitHub.

### Long thử trên iPhone

1. Mở một chỗ, gửi bài qua Zalo cho một người bạn. Bạn đọc được hết chữ không?

## Phiếu 3-3 — Sao lưu

Trạng thái: chờ soát.

### Đã làm

Codex thêm mục Sao lưu trong Cài đặt. Có thể xuất ZIP, chia kho lớn thành nhiều phần, tải file hoặc gửi qua bảng chia sẻ. Khi nhập, app giữ bản mới hơn, kể cả bản đã xóa. Trang Cảnh nhắc sau hơn 30 ngày nếu có ít nhất ba cảnh thật. Có thể hoãn 30 ngày.

### Đã thử trên Cloud

- `npx vitest run tests/backup.test.ts` đạt 87/87. Việc 9 chạy `npm run check` đạt 1.133/1.133 sau một lượt quá giờ ở bài đổi dáng sát mép (tests/dat-cho.test.ts). Chạy riêng bài này một lần cũng quá 60 giây. Không tăng giới hạn.
- Kho giả ở việc 7 dùng IndexedDB giả với 60 cảnh × 4 ảnh ngẫu nhiên 1 MiB. Xuất 2.309 ms, nhập 1.170 ms, hai file 155.270.436 và 96.519.594 byte. Phục hồi đủ 240 ảnh.
- `npx playwright test e2e/backup.spec.ts --project=chromium` đạt 3/3 ngay lần đầu. Tải file, xóa kho thử, nhập lại, mở đủ ba ảnh, nhập trùng, giữ cảnh đã xóa, từ chối file giả và thử hai nút nhắc.
- `CHUP_MAN=1 npx playwright test e2e/backup.spec.ts --project=chromium` đạt 4/4 sau khi khởi động lại Vite do khóa cũ. Giữ lần đọc kho đầu tiên để kịp chụp lúc chuẩn bị. Có 18 JPEG trong `man/3-3-*.jpg`, sáu trạng thái ở 390 × 844, 360 × 844 và 430 × 844. Chỉ dùng ảnh cảnh mẫu. Không có mẫu tương ứng để ghép.

- Việc 10 chạy `npm run check` đạt 1.133/1.133, kiểm kiểu và dựng ứng dụng thành công.
- `npm run e2e` dùng Chromium hệ thống (`CLAUDE_CODE_REMOTE=true`, `CHROME_PATH=/usr/bin/chromium`). Lệnh vượt 10 phút nên dừng sau bốn file đầu. Bài đầu của depth vừa bắt đầu khi dừng, đã chạy lại cả file trong nhóm 2. Các nhóm còn lại chạy bằng `npm run e2e --` kèm đường dẫn file. Đạt đủ 392/392 bài, không bài trình duyệt nào quá giờ.

| Nhóm file trong e2e (đuôi .spec.ts) | Đạt |
| --- | ---: |
| ai-lab, background, backup, depth-screens | 79/79 |
| depth, edit-depth, edit, engine-lab | 26/26 |
| library | 48/48 |
| match | 44/44 |
| new-scene | 67/67 |
| new-version, no-ai, scene-mishaps | 46/46 |
| scene-review, scene | 44/44 |
| settings, whole-trip | 38/38 |

### Chưa thử được

WebKit bị chặn tải (HTTP 403), chờ GitHub chạy khi mở yêu cầu gộp. Cần thử trên iPhone thật bảng chia sẻ, bộ nhớ khi xuất kho lớn và xóa app, cài lại rồi nhập. Xóa kho trong trình duyệt chỉ mô phỏng phần mất dữ liệu.

### Đã tự quyết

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
