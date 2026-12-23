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
