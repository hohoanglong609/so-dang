# Soát SPEC mục 5, phần "Chỉnh ngay trên hình", và các bản sửa C1 tới C15

Người soát: agent chưa viết dòng mã nào của phần này. Chỉ đọc và bấm thử, không sửa gì.
Mở hai màn chỉnh từ màn cảnh thật `#/canh/mau`, đủ 5 chỗ, màn 390 x 844, thêm 360 và 430.

Trạng thái: xong ngày 23/12/2026. Các lỗi đánh số đều đã gặp lại bằng trình duyệt. Chưa thử trên iPhone thật.

## Lỗi, nặng đứng trước

### 1. Nặng. Kéo khuỷu tay hoặc xoay bàn tay rồi bấm Xong thì mất sạch
- SPEC: "Lưu ngay bằng updateShot", "phần đã chỉnh vẫn được lưu", "Chỉ Hủy mới bỏ".
- Mã: `src/ve/index.ts:412` (`applyPoseEdit`) chỉ lưu khi `editor.changed`. `changed` lấy từ `coDoi` (`src/ve/may/chinh-dang.js:1497`), hàm này đặt ra để quyết có đổi câu chữ hay không, nên bỏ qua khuỷu, hướng bàn tay, và mọi lần xoay nhỏ (thân 7 độ, vai 6 độ, đầu 5 độ, mũi chân 8 độ).
- Gặp lại: chỗ 2, Chỉnh dáng, kéo chấm khuỷu tay phải sang trái 40 px, Xong. Hoặc chỗ 1, Chỉnh dáng, Tay, vuốt thước "Xoay bàn tay" một đoạn dài, Xong.
- Thấy: hình đổi rõ, Hoàn tác sáng, Hủy còn hỏi "Bỏ luôn?", nhưng nút Về gốc không hiện. Bấm Xong thì về dáng cũ, máy lưu `edit` rỗng. Vuốt lùi và lưu tạm lúc ra khỏi app cũng đi qua hàm này nên cũng mất.
- Đáng ra: đã chỉnh là lưu, và có Về gốc.
- Đã gặp lại bằng trình duyệt. Tính bằng bộ máy thì cả 5 chỗ đều mất phần xoay bàn tay.
- Có sẵn từ trước, không do các bản sửa C. Chỗ sửa được ngoài phần khóa là `src/ve/index.ts`.

### 2. Vừa. Chạm khung vàng không mở Chỉnh cách chụp ở chỗ 2, 3, 4
- Phiếu: mở được từ bốn nơi, trong đó có chạm khung vàng, thử đủ 5 chỗ.
- Mã: `src/ui/edit/SpotBoard.tsx:79` (`hit`) tính chạm người bằng hộp bao cả người, nới 34 px lên trên và 10 px ba bên. Cỡ khung cận mặt, nửa người thì hộp này phủ hết khung.
- Đo ở 360, 390, 430: chỗ 2 và 4 không còn điểm nào trong khung mở được. Chỗ 3 còn một dải rộng 13 tới 15 px. Chỗ 1 và 5 thoải mái.
- Gặp lại: chỗ 4, chạm cánh cửa cạnh đầu người, trong khung vàng. Mở ra Chỉnh dáng. Cả Chromium và WebKit.
- Có sẵn từ trước.

### 3. Vừa. Chụm hai ngón mà ngón đầu đặt ngoài người thì người bị kéo đi chỗ khác và lưu luôn
- SPEC dòng 74: "Chụm hai ngón để đổi cỡ". Liên quan C1 và C12.
- Mã: `SpotBoard.tsx` `down` dòng 92 tới 110. Ngón đầu ngoài người chỉ ghi `tap`, không vào `drag`. Ngón hai chạm người thì thành kéo một ngón.
- Gặp lại: chỗ 5 (người rộng 54 px trên màn), đặt ngón 1 cạnh người, ngón 2 trên người, xòe mỗi ngón 40 px. Người không to ra mà dời ngang 10 phần trăm bề rộng ảnh, đã lưu. Cả hai ngón cùng ở ngoài người thì không có gì xảy ra. Cả Chromium và WebKit.
- Người chỉ rộng 54 px nên tôi đoán hay gặp, chưa có số đo trên máy thật.

### 4. Vừa. Khung ngắm thả tay không luôn nằm đúng vạch, câu vẫn nói như đúng
- SPEC: "thả tay thì luôn có một mốc trên người nằm đúng vạch, để nói được bằng lời".
- Mã khóa: `src/ve/may/chinh-chup.js:202` (`chot`) chỉ hít khi mốc ở gần vạch, xa hơn thì để nguyên. Sau đó nhích để khỏi cắt gối, cổ cũng làm lệch vạch.
- Gặp lại: chỗ 2, Chỉnh cách chụp, kéo hình lên 40 px, thả. Chân mày nằm trên vạch trên 9 phần trăm chiều cao khung, câu vẫn ghi "Đưa vạch trên ngang chân mày". Chỗ 5 kéo xuống 110 px: lệch 8 phần trăm.
- Thử bằng bộ máy, 25 mức kéo dọc mỗi chỗ, lệch trên 2 phần trăm khung: chỗ 1 có 1, chỗ 2 có 10, chỗ 3 có 5, chỗ 4 có 6, chỗ 5 có 4. `tests/chinh-chup.test.ts` chỉ xét câu chữ, không đo độ lệch, nên vẫn xanh.
- Phần khóa, chỉ ghi.

### 5. Vừa. Kéo khung lệch cột rồi đổi cỡ thì người nhảy về cột cũ
- SPEC: "Đổi cỡ khung thì giữ cột đã đặt".
- Mã khóa: `chinh-chup.js:240` (`datCo`): khung không nằm đúng cột nào thì dùng lại `S.ben` của lần bấm nút trước.
- Gặp lại: chỗ 1, Chỉnh cách chụp, bấm Phải, kéo hình sang trái 130 px. Người ở gần mép trái, câu ghi "Đặt người giữa mép trái và vạch dọc bên trái". Bấm Nửa người: người nhảy sang vạch dọc bên phải. Kéo 90, 130, 140 px đều vậy.
- Kéo trúng đúng một cột thì đổi cỡ vẫn giữ cột đó. Phần khóa, chỉ ghi.

### 6. Nhẹ. Chỉnh cách chụp: nút Về gốc sai lúc
- SPEC: "Về gốc trả lại đúng như app gợi ý, kể cả khi mở lại vào hôm khác".
- Mã: `src/ve/index.ts:450` (`changed`) so `side` với `spot.side` lúc mở màn, không so với gợi ý.
- Gặp lại a: chỗ 1, bấm Trái, Xong, tải lại, mở lại Chỉnh cách chụp. Nút Trái sáng mà không có Về gốc, không còn cách trả lại cột app gợi ý.
- Gặp lại b: đang có cột riêng, bấm Về gốc. Hình về đúng nhưng nút Về gốc vẫn nằm đó. Cả 5 chỗ, cả hai trình duyệt.

### 7. Nhẹ. Nhãn góc xoay và tên kiểu tay bị cũ khi ngón tay dừng mà chưa nhấc
- SPEC: có nấc 0, 45, 90; tay hít vào kiểu nào thì hiện tên kiểu đó.
- Mã: `src/ui/edit/stage-loop.ts:58`: chỉ báo vẽ lại nút khi đã quá 90 ms từ lần báo trước. Lần đổi cuối cùng rơi vào 90 ms đó thì không báo nữa cho tới khi nhấc tay.
- Gặp lại: chỗ 1, Chỉnh dáng, kéo nền 204 px rồi giữ yên 0,75 giây. Nhãn "Chéo 80 độ". Nhích thêm 1 px thì thành "Đứng nghiêng 90 độ". Chromium lệch 5 trên 5 lần, WebKit 1 trên 5, tùy lúc. Có sẵn từ trước.

### 8. Nhẹ. C4 chưa kín: dấu "đã chụp" ghi hỏng thì câu báo mất sớm
- Mã: `SceneScreen.tsx:244` `markDone` không đi qua `saveQueue`, chỉ gọi `setUnsaved(true)`. Lần lưu sau của việc khác thành công thì `tell(false)` xóa câu báo.
- Gặp lại: cho máy ghi hỏng một lần đúng lúc bấm "Tôi chụp xong rồi". Hiện "Chưa lưu được thay đổi vừa rồi". Bấm mũi tên dời người một lần. Câu báo mất, dấu đã chụp vẫn chưa có trong máy và không được ghi bù.

### 9. Nhẹ. C12 chưa kín: hai ngón, ngón đầu ngoài người, vẫn mở Chỉnh dáng
- Mã: `SpotBoard.tsx` `down`, `up` (cùng gốc với lỗi 3).
- Gặp lại: chỗ 1, ngón 1 chạm nền trong khung vàng, ngón 2 chạm người, không nhúc nhích, nhấc cả hai. Mở Chỉnh dáng.

### 10. Nhẹ. C3: iOS tải lại app thật rồi thì Hủy không trả về bản cũ
- `TASKS.md` dòng 72 ghi "Quay lại bấm Hủy thì vẫn về như lúc mới mở". Chỉ đúng khi trang chưa bị tải lại.
- Mã: `EditFrame.tsx` giữ bản cũ trong bộ nhớ (`kept`, `onRestore`), tải lại là hết. Test `e2e/scene-mishaps.spec.ts:135` còn xác nhận đúng kiểu này.
- Gặp lại: Chỉnh dáng, Vẫy tay, ẩn trang, tải lại, bấm Hủy một lần. Màn đóng ngay, tay vẫn vẫy, tên ghi "đã chỉnh". Còn Về gốc để gỡ, nên chỉ nhẹ.

### 11. Nhẹ. Ảnh hỏng mà bấm Chỉnh dáng thì kẹt
- Mã: `SceneScreen.tsx:255` đòi có ảnh mới dựng màn chỉnh, nhưng `open` vẫn thêm `chinh=dang` vào đường dẫn, và `covered` (dòng 221) tính theo đường dẫn.
- Gặp lại: làm hỏng ảnh tấm 2, chọn chỗ 3, bấm Chỉnh dáng. Không có gì mở, không báo gì. Sang Tạo dáng thì bài đứng mãi ở bước đầu. Chọn sang chỗ 5 có ảnh lành thì màn Chỉnh dáng tự bật lên dù không ai bấm.

### 12. Nhẹ. Dáng hai người đứng xa hẳn mà câu vẫn nói "Vai gần chạm nhau"
- SPEC: "Dòng chữ dưới hình là câu app sẽ nói với người mẫu. Chỉ câu của phần đã chỉnh mới đổi."
- Mã khóa: `chinh-dang.js` `loiMoi` không xét khoảng cách giữa hai người, dù `coDoi` có xét.
- Gặp lại: đổi chỗ 1 trong máy thành dáng `hai-nguoi-di-canh-nhau`, Thân, bấm "Đứng xa hơn" 8 lần. Hai người đứng tách hẳn nhau, câu dưới hình và bài Tạo dáng vẫn y cũ. Cảnh mẫu chỉ có dáng một người nên đợt 1 chưa gặp.

## Đọc lại các bản sửa C1 tới C15

- `second-tap.ts`: không thấy đường nào nuốt nhầm một lần chạm thật. `eat` được tính lại ở mỗi `pointerdown`, giờ lấy từ `timeStamp` nên máy chậm cũng không lệch, click của bàn phím có `detail` bằng 0 nên không bị chặn. Chỉ nuốt khi chạm lại trong 0,4 giây và trong 40 px, đúng ý đã định. Thứ tự sự kiện trên iPhone thật thì chỉ suy ra từ mã, chưa đo.
- `use-editing.ts`: cờ `moving` được trả lại sau mỗi lần đổi địa chỉ, không kẹt trong mọi cách mở đóng đã thử.
- `EditFrame.tsx`: lưu tạm và Hủy trả bản cũ chạy đúng khi trang không bị tải lại. Bị tải lại thì xem lỗi 10.
- `save-queue.ts`: bản cũ không đè bản mới, ghi bù không lặp mãi. Chỗ hở là việc ghi không đi qua nó, xem lỗi 8.
- `LoadGuard.tsx`, `late-fonts.ts`, `keepFocus`, C5, C15: đọc mã không thấy lỗi mới.
- `SpotBoard.tsx`: C1 đúng. C12 còn hở, xem lỗi 9.

## Nghi, chưa chắc

- Nhấn giữ nút hơn 0,4 giây rồi nhấc, chạm tiếp ngay chỗ đó: lần hai không bị bỏ qua, vì giờ tính từ lúc đặt tay. Chỉ đọc mã.
- Bộ máy đôi khi vẫn để mép dưới cắt ngang cổ hay gối sau khi đã báo nhích: kéo và chụm ngẫu nhiên 400 lần mỗi chỗ, chỗ 1 có 16, chỗ 5 có 3, ba chỗ kia không có. Phần lớn là chụm rất mạnh. Thử theo trên trình duyệt thì không gặp.
- Câu chỗ đứng có lúc ghi "Đứng yên" rồi ngay sau đó "Lùi tới khi người cao nửa khung" (chỗ 1, Toàn thân, bấm "Lùi 1 bước"). Có thể là ý định, phần khóa.
- Dáng hai người, "Đứng sát hơn": tay hai người chồng lên nhau ở cổ tay. SPEC chỉ nói tay không xuyên người, không rõ có tính người bên cạnh.

## Bảng từng dòng SPEC

| # | Dòng | Kết quả |
| --- | --- | --- |
| 1 | `onSave` trả chỗ mới, lưu ngay | sai, lỗi 1 |
| 2 | Vuốt lùi chỉ đóng, vẫn lưu | đúng, trừ phần nói ở lỗi 1 |
| 3 | Hủy mới bỏ, đã chỉnh thì hai lần chạm, 3 giây thì thôi hỏi | đúng, trừ sau khi bị tải lại (lỗi 10) |
| 4 | Về gốc đúng như gợi ý, kể cả hôm khác | sai với cột Trái, Giữa, Phải (lỗi 6), còn lại đúng |
| 5 | Đổi dáng bỏ `edit` và `shot` | đúng |
| 6 | Dời xa hơn 0,7 m bỏ ba câu, dời gần thì giữ | đúng |
| 7 | Lật người lật cả phần đã chỉnh, lật hai lần về y cũ | đúng |
| 8 | 11 chấm, chạm chấm hoặc phần thân rồi kéo | đúng |
| 9 | Kéo nền, kéo vòng, nấc 0, 45, 90, 135, 180 | đúng, nhãn có lúc cũ (lỗi 7) |
| 10 | Chụm để nhìn gần | đúng |
| 11 | Xoay 3D ngang dọc, vẫn kéo chấm, Giữ hướng này | đúng |
| 12 | Tay hít vào túi, hông, cằm, má, tóc, ngực, vai kia và hiện tên | hít đúng đủ kiểu, tên sai lúc (lỗi 7) |
| 13 | Không xuyên người, không co giãn, không lún sàn | đúng theo ảnh đã nhìn và test có sẵn, không đo riêng |
| 14 | Bước rộng thì hông đi theo | đúng |
| 15 | Bốn phần, dải kiểu, thước, bấm lại đổi bên | đúng |
| 16 | Dòng chữ, chỉ câu phần đã chỉnh mới đổi | đúng ở 5 chỗ, sai với khoảng cách trong dáng nhóm (lỗi 12) |
| 17 | Dáng nhóm: chạm ai chỉnh người đó, sát hơn, xa hơn | đúng, thử bằng cách đổi dáng trong máy |
| 18 | Khó đứng vững thì câu đỏ, vẫn dùng | đúng |
| 19 | Khung ngắm: kéo dời, chụm gần xa | đúng |
| 20 | Hít vạch, thả tay luôn có mốc đúng vạch | sai, lỗi 4 |
| 21 | Mép dưới vào cổ, gối, cổ chân thì nhích và báo | đúng khi bấm thử, còn một điểm nghi |
| 22 | Chỗ đứng: kéo người chụp, điện thoại, nền | đúng |
| 23 | Đủ nút | đúng |
| 24 | Đổi cỡ giữ cột đã đặt | sai khi khung kéo lệch cột (lỗi 5), bấm nút cột thì đúng |
| 25 | Dòng chữ nói đứng đâu, mấy x, vạch nào | đúng, không cụt ở 360, 390, 430 |
| 26 | Ba câu đỏ | đúng cả ba |
| 27 | Đổi độ cao máy, nền vẫn là tấm ảnh | đúng |
| 28 | Phiếu: mở từ bốn nơi, 5 chỗ | sai ở khung vàng chỗ 2, 3, 4 (lỗi 2), ba nơi kia đúng |
| 29 | Phiếu: thẻ, hai bài, khung vàng theo bản chỉnh | đúng |
| 30 | Phiếu: tải lại vẫn còn | đúng |
| 31 | Phiếu: Về gốc thì hết | đúng |

Tổng: 31 dòng, 24 đúng, 7 sai (có dòng chỉ sai một phần). Không dòng nào bỏ thử, nhưng chưa dòng nào thử trên iPhone thật.

Cách thử: Chromium 390 x 844 cho mọi dòng. WebKit chạy lại: bốn nơi mở, chỉnh và Về gốc ở 5 chỗ, lỗi 1 (phần bàn tay), 2, 3, 6 tới 11, dáng hai người.

## Soát lại bản sửa D

Mã soát: `git diff 02b9c5b..f93d14e`. Chỉ đọc và bấm thử, không sửa gì. Mỗi phép thử chạy trên Chromium và WebKit, trừ chỗ ghi khác.

### Lỗi cũ

| Bản sửa | Lỗi | Kết quả |
| --- | --- | --- |
| D1 | b1, Về gốc của Chỉnh dáng | Hết. Khuỷu (chỗ 2, 4), bàn tay (chỗ 1), xoay nhẹ (chỗ 5). Lưu, vuốt lùi, tải lại, mở lại vẫn có Về gốc, bấm xong thì hình và dữ liệu y như cũ |
| D2 | b2, chạm khung vàng | Hết. Còn một góc nhỏ, xem lỗi 14 |
| D3 | b3, b9, chụm ngón đầu ngoài người | Hết |
| D4 | a1, nhịp bài khi máy chậm | Hết (chỉ đo được trên Chromium). Chậm 4 lần, chỗ 4, Tạo dáng: 3963, 2192, 2611, 2748, 3099 mili giây, đáng ra 3429, 2179, 2286, 2357, 2607. Cách chụp lệch dưới 0,1 giây |
| D5 | a2, dải Đổi dáng | Hết ở 360, 390, 430, cả khung thấp 664 |
| D6 | b6, Về gốc của Chỉnh cách chụp | Hết ở cả 5 chỗ |
| D7 | a3, số trên đầu | Hết ở cả 5 chỗ |
| D8 | a4, nút cuối bài | Hết |
| D9 | b7, nhãn cũ | Hết, thử 5 quãng kéo |
| D10 | b8, dấu đã chụp | Hết, thử ghi hỏng 1 lần và 2 lần liền |
| D11 | b11, ảnh hỏng | Hết. Màn chỉnh không tự bật, mở thẳng bằng đường dẫn cũng không |
| D12 | b10, câu trong TASKS.md | Khớp với app |

### Lỗi mới thấy

Cả ba đều có từ trước, không do các bản sửa D gây ra.

**13. Vừa. Màn chỉnh vẽ lại mãi dù không ai chạm.** `src/ui/edit/EditFrame.tsx:80` và `src/ui/edit/stage-loop.ts:68`, `:75`. Gặp lại thật.
Các bước: chỗ 1, bấm Chỉnh dáng hoặc Chỉnh cách chụp, để yên.
Thấy: vẽ kỹ xong thì báo màn viết lại, màn viết lại thì gọi vẽ lại, thành vòng không dừng. Trong 1,5 giây đứng yên Chromium vẽ 18 lần (Chỉnh dáng), 32 lần (Chỉnh cách chụp). Bản nháp và bản kỹ thay nhau khoảng 4 lần mỗi giây, nên viền người ở Chỉnh dáng lúc răng cưa lúc mịn. Máy nào vẽ một khung hình lâu hơn 90 mili giây thì gần như không ra bản kỹ, và vẽ cả lúc giữ yên ngón tay. Một lần chạy WebKit, bài thử chờ hơn một phút mà không bắt được bản kỹ.
Đáng ra: tay dừng thì vẽ kỹ một lần rồi nghỉ. Trên iPhone thì tốn pin và nóng máy (suy ra, chưa đo).
Bản 02b9c5b đo cùng cách cũng ra 18 và 31 lần. D9 không làm nặng thêm.

**14. Nhẹ. Chạm người chưa chọn đứng sát người đang chọn thì mở Chỉnh cách chụp.** `src/ui/edit/SpotBoard.tsx`, hàm `hit`: hộp của người đang chọn được xét trước. Gặp lại thật.
Các bước: chọn chỗ 1, chạm vào thân người 2 ở phía sát người 1 (Chromium 390: điểm 77,200; WebKit: 113,173).
Thấy: mở Chỉnh cách chụp của chỗ 1. Đáng ra: chọn chỗ 2 (SPEC dòng 75). Khoảng 6 tới 9 phần trăm thân người 2 bị vậy. Trước D2 chỗ này mở Chỉnh dáng của chỗ 1 (đọc mã), cũng sai.

**15. Nhẹ. Đang ở chỗ có ảnh hỏng thì mọi thẻ kết quả đều trống.** `src/app/screens/SceneScreen.tsx:133`. Gặp lại thật.
Các bước: làm hỏng tấm 2, mở thẳng chỗ 3, chờ 6 giây, rồi bấm sang chỗ 1.
Thấy: cả 5 thẻ trống, kể cả thẻ của tấm lành, sang chỗ 1 vẫn trống cho tới khi mở lại cảnh. Đáng ra: chỉ thẻ của tấm hỏng trống. Lý do: muốn mở tấm khác thì mở lại tấm đang xem trước, tấm đó hỏng nên hỏng theo.

### Đã thử thêm, không thấy lỗi

- Chạm người: so với điểm có người thật trên hình ở 360, 390, 430 (Chromium), mọi điểm trên thân người đang chọn của cả 5 chỗ đều ra Chỉnh dáng. Chạm thật vào tóc, hai rìa tay, bàn chân, giữa thân, giữa hai chân: đều ra Chỉnh dáng.
- Chỗ trống trong khung vàng ra Chỉnh cách chụp: chỗ 1 80, chỗ 2 25 tới 33, chỗ 3 57 tới 63, chỗ 4 49 tới 55, chỗ 5 91 phần trăm. Phần còn lại nằm trong 12 điểm nới quanh người.
- Người chưa chọn rồi đặt ngón hai, ngón thứ ba, nhấc rồi đặt lại, bị hủy giữa chừng, đang kéo thì đặt thêm ngón, chuột nhả ngoài hình: đúng, không kẹt.
- Bài đứng khi giữ tay, bị màn chỉnh phủ, cuộn khuất (mỗi thứ 4 giây), ẩn app, tạm dừng: tiếp đúng chỗ đã dừng. Máy khựng 5 giây thì qua đúng một bước.
- Về gốc khi chưa chỉnh gì: không hiện ở cả 5 chỗ, thẳng và lật, cả hai màn. Chạy bộ máy với 32 dáng, thẳng và lật: mới mở, chỉ chạm, chọn phần, đổi cách nhìn đều không hiện, chỗ đã lưu rồi lật thì hiện và trả đúng. Hoàn tác hết thì Về gốc tắt.
- Mở Chỉnh dáng không chậm thêm: 1 tới 2 mili giây.

### Nghi ngờ, không tính là lỗi

- Xoay thước 5 độ rồi xoay lại 5 độ: Về gốc vẫn hiện và chỗ đó vẫn ghi "đã chỉnh". Bàn tay thì cả 32 dáng, chân 26, thân 18, đầu không bị. Bấm Hoàn tác hoặc Về gốc thì sạch.

### Chưa thử

- iPhone thật: chụm tay, độ nóng máy, pin.
- WebKit với CPU chậm, và ngón tay thật trên WebKit (chỉ bắn sự kiện ngón tay).

### Bài thử có sẵn

- `npx vitest run`: 304 bài đạt, và `may-ve.test.ts` chạy riêng: 66 bài đạt.
- `scene-review`, `scene-mishaps`, `edit`, `scene` (Chromium và WebKit): đạt hết, trừ hai bài lúc đỏ lúc xanh dưới đây. `ai-lab`, `engine-lab` chưa chạy.
- **Bài đỏ 1.** `e2e/scene-mishaps.spec.ts:167` trên Chromium: đỏ 13 trên 20 lần. Bài bấm thẻ 2 rồi gõ mũi tên liền. Từ lúc bấm thẻ tới lúc chỗ 2 thành chỗ đang chọn mất 4 tới 30 mili giây, phím gõ trong lúc đó dời chỗ 1. Tay người không bấm kịp như vậy. Sửa ở bài thử: chờ canvas ghi "Chỗ 2" rồi mới gõ.
- **Bài đỏ 2.** `e2e/edit.spec.ts:137` trên WebKit: đỏ 1 lần khi chạy cả bộ, chạy lặp thì đỏ 4 trên 5 lần chạy xong. Bài gõ Escape ngay khi màn chỉnh vừa hiện, lúc bàn phím còn ở canvas phía sau, nên Escape không tới. Chờ 50 mili giây thì 4 trên 4 lần đều đóng. iPhone không có phím này. Sửa ở `EditFrame.tsx` (đưa bàn phím vào màn chỉnh trước khi vẽ) hoặc ở bài thử.
- Hai bài và `EditFrame.tsx` không đổi trong các bản sửa D. Chưa chạy hai bài trên bản 02b9c5b nên không biết trước đó có đỏ không.

## Soát bốn bản sửa cuối (D13 tới D16)

Người soát: agent chưa viết bốn bản này. Chỉ đọc và bấm thử trên bản `8e103bd`, Chromium 390 x 844 và WebKit cỡ iPhone 14, bằng bài thử tạm đã xóa. Chưa thử trên iPhone thật.

Kết quả: D13, D15, D16 đạt. D14 đạt với cảnh một người, còn hở với cảnh nhóm ba người (lỗi 16, có từ trước). Không thấy lỗi mới do bốn bản này gây ra.

### Lỗi còn lại

**16. Vừa. Cảnh ba người: chạm vòng tròn có số của chỗ chưa chọn thì không chọn sang chỗ đó.** `src/ui/edit/SpotBoard.tsx:97` và `:100`. Gặp lại thật trên cả hai trình duyệt.
Các bước: cảnh có `people` bằng 3, ba chỗ do `defaultSpots(3, ...)` tự đặt trên cùng một tấm. Chọn chỗ 1, chạm vòng tròn số 2 hoặc số 3 trên sàn (Chromium: điểm 86,365 và 304,365).
Thấy: mở Chỉnh cách chụp của chỗ 1. Đang ở chỗ 2 chạm số 3, hay ở chỗ 3 chạm số 2, thì nhảy sang chỗ 1. Chỉ chạm số 1 là đúng: 2 trên 6 cặp.
Đáng ra: chạm số nào chọn chỗ đó (SPEC, "Chạm người chưa chọn thì chọn").
Lý do: nhóm chưa chọn không có thân để chạm nên vẫn xét bằng hộp, hộp của chỗ đang chọn xét trước và rộng trùm lên vòng tròn. Phần xét hộp này D14 giữ nguyên, nên lỗi có từ trước (đọc mã, chưa chạy lại bản cũ). Hướng sửa: xét vòng tròn trên sàn trước khi xét hộp.
Vẫn chọn được bằng dải thẻ. Cảnh hai người với `defaultSpots(2, ...)`: đúng cả 6 cặp.

### D13, màn chỉnh thôi vẽ khi không ai chạm: đạt

- Đúng nguyên nhân: màn viết lại chữ rồi gọi vẽ lại, nay kiểu vẽ lại đó không báo ngược nữa. Mỗi thao tác chỉ còn một bản kỹ, không vẽ thêm trong 0,8 giây sau đó.
- Chữ không đứng lại ở giá trị cũ. Làm ngẫu nhiên: bấm nút, kéo, kéo rồi giữ tay 0,7 giây, chụm, thước xoay, hoàn tác, làm lại, Về gốc, bị hủy giữa chừng, đổi cách nhìn, kéo xoay lúc đang chuyển sang 3D, đổi cỡ sân. Sau mỗi lần so chữ và nút với lúc ép màn viết lại: Chromium 220 lần, WebKit 120 lần, Chromium chậm 6 lần 50 lần, không lần nào lệch. Phép so có đối chứng: đổi sân mà không báo màn thì bắt được.
- Hình luôn về `fine`, lâu nhất 1,0 giây trên Chromium, 1,3 giây trên WebKit, 3,7 giây khi máy chậm 6 lần. WebKit có một lần bản kỹ khác bản vẽ lại 3 điểm ảnh, mỗi điểm lệch 1 trên 255, mắt không thấy.
- Đổi cỡ thử bằng cách đổi chiều cao sân, không phải xoay máy thật.

### D14, chạm trúng thân ai thì là người đó: đạt với cảnh một người

- Dời người 2 tới gần trùng người 1. Kéo từ chỗ hai thân chồng nhau, 3 điểm, chọn 1 rồi chọn 2: luôn dời người đang chọn. Kéo từ phần thân riêng của người kia: chỉ chuyển chọn, không dời ai.
- Chạm số trên đầu: Chromium đúng cả hai người. WebKit, hai số gần đè lên nhau (tính ra cách chừng 13 điểm) thì người đang chọn được ưu tiên.
- `hit` chỉ gọi một lần lúc đặt tay, không gọi lúc di. Đặt tay mất 0,5 tới 1,3 mili giây, lâu nhất 2,1. Mỗi lần di lâu nhất 0,5 trên Chromium, 1 trên WebKit.

### D15, một tấm hỏng: đạt

- Hỏng tấm 1, 2, 3, mở thẳng vào chỗ của tấm hỏng hoặc chỗ lành: mọi thẻ của tấm lành có hình, chỉ thẻ của tấm hỏng trống. Bấm 12 thẻ liên tục rồi dừng ở chỗ lành: sân có người, lời báo mất, nút chỉnh sáng lại.

### D16, nhận phím trước khi vẽ: đạt

- Đóng mở lung tung 80 vòng, 320 lượt (nút, chạm đúp, Escape, Xong, Hủy, lùi, tới; lượt nào rơi vào lúc nút không bấm được thì bỏ qua), mỗi trình duyệt: đường dẫn, màn chỉnh, khóa màn sau, khóa cuộn luôn khớp nhau, không lần nào kẹt.
- Chỉnh rồi lùi, bấm mở lại sau 0, 5, 30 mili giây và ngay lúc màn vừa mất: phần đã chỉnh còn nguyên.
- Chạm đúp nút mở và nút Xong: đúng một bước. Đóng xong phím về lại nút vừa bấm (WebKit về trang, vì Safari không đưa phím vào nút khi chạm).
- Escape bấm trước khi màn kịp hiện (13 mili giây Chromium, 30 WebKit sau Enter) vẫn bị bỏ qua. Tay người không kịp như vậy, không tính là lỗi.

### Chưa thử

- iPhone thật: chụm bằng hai ngón thật, vuốt lùi từ mép, xoay máy, pin và nóng máy.
- Cảnh nhóm do AI trả về thật, chỉ thử chỗ tự đặt.
- Không chạy lại cả bộ `npm run check` và `npm run e2e`.
