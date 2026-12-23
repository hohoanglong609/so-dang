# Đợt 1: tiến độ và bàn giao

Cập nhật: 23/12/2026. Phiếu: `viec/dot-1.md`. File này là chỗ đọc đầu tiên khi làm tiếp. Đọc theo thứ tự: phiếu, file này, `git log`, `git status`, rồi làm từ mục "Bước tiếp theo". Không làm lại việc đã xong.

Quy tắc Long đặt: mỗi việc nhỏ chạy đúng thì cập nhật file này rồi commit ngay. Trước việc dài thì commit trước. Phần chưa chạy đúng vẫn commit, ghi "DỞ:" ở đầu và nói còn thiếu gì. Không push. Không commit khóa AI hay ảnh thật.

## Đã xong

- [x] Dựng máy, commit bản đầu (`ee02da0`).
- [x] Phần A, dữ liệu: `src/data/`, `src/core/pick.ts`.
- [x] Phần B, AI và trang chấm `#/thu/ai`: `src/ai/`, `src/dev/AiLab.tsx`, `src/dev/grades.ts`.
- [x] Phần C, màn cảnh ba hình: `src/ui/`, `src/app/screens/SceneScreen.tsx`, `src/core/{group-shots,lesson-player,scene-text}.ts`.
- [x] Nối đường dẫn trong `src/app/App.tsx`, trang `/` có hai nút.
- [x] Đo khựng với CPU chậm 4 lần và sửa phần nằm ngoài `src/ve/may` (xem dưới).
- [x] Chụp 57 ảnh màn vào `bao-cao/dot-1/man/`, 8 ảnh ghép vào `bao-cao/dot-1/ghep/`.

- [x] So tám cặp ảnh trong `ghep/`: thứ tự, chữ, cỡ, màu, khoảng cách khớp mẫu. Khác còn lại: `13` lệch góc xoay vài độ vì tay kéo khác nhau; `14` trong app đứng đúng vạch, mẫu lệch trái một chút. Viền răng cưa ở `12` tới `15` đã hết sau khi sửa D13.
- [x] Nhìn các màn ở bề rộng 360 và 430. Tìm ra một lỗi: ở 360 dòng nhắc "Kéo người để đổi chỗ..." bị cụt chữ. Đã sửa, có test.

## Đang dở

Mọi lỗi soát ra ở mục dưới đã sửa, trừ C16 (đo trên iPhone ở đợt 2). Các chỗ trong `src/ve/may` khung chat đã sửa, xem `dot-1/soat.md`. C5 không có test vì trình duyệt trên máy tính không có thanh công cụ co lại. D19 mới có test, chưa có agent khác xem.

- [x] E1, nhẹ, hiếm, chỉ trên WebKit. **Đã sửa 23/12, 22 giờ 45.** Phông chữ về trễ hơn 1,5 giây thì có lúc số trên hình giữ phông tạm cho tới lần vẽ sau. Bài `phông chữ tới trễ thì vẽ lại số trên hình` đỏ 1 lần lúc Antigravity chạy trọn bộ. Dấu vết của lần đó: đủ 12 file phông về, chữ trên trang đổi phông, số trên canvas thì không. Vậy là lỗi của app, không phải của bài thử.
  - Nguyên nhân: `src/ui/late-fonts.ts` nghe `document.fonts.ready`. Bảng kiểu chữ bị trình duyệt dựng lại lúc phông còn đang tải thì WebKit báo xong ngay, app vẽ lại bằng phông tạm rồi thôi chờ. Chromium không bị.
  - Cách sửa Long chốt: chỉ chờ bằng `document.fonts.load` của hai nét 600 và 700. Không dùng `ready`, không dùng `check`. Màn cảnh gọi chung hàm `loadFonts`, vẫn giữ mốc 1,5 giây.
  - Đừng đưa `check` trở lại. Đầu não thử trên WebKitGTK 2.52.6: `check` báo đã có lúc phông còn đang tải (WebKit bug 329279), hình không được vẽ lại, hỏng 10 trên 10. Chỉ dùng `load` thì đạt 13 trên 13. WebKit 27.2 của Playwright ở máy này không có lỗi đó, nên bài thử ở đây vẫn xanh nếu ai dùng lại `check`.
  - Bài thử mới trong `e2e/scene-mishaps.spec.ts`: giữ phông, chờ hình đứng yên, chèn một thẻ `<style>` lên đầu `<head>`, rồi mới thả phông. Mã cũ đỏ 10 trên 10 trên WebKit, mã mới xanh 10 trên 10.
  - Chưa chứng minh được: ở đúng lần đỏ của Antigravity việc gì làm trình duyệt dựng lại. Nghi do thiếu bộ nhớ, chạy trọn bộ thì máy chỉ còn trống 0,87 GB. Chưa thử trên iPhone thật.

## Kết quả soát chéo

Làm xong dòng nào thì đánh dấu dòng đó.

**Phần A và B.** Không có lỗi nặng, không lộ khóa, không mất dữ liệu.

- [x] B1, vừa. Trang chấm: hỏi lại cùng một bộ ảnh bị tính là cảnh mới, nên 10 lần hỏi trên một bộ ảnh cũng ra "Đủ mốc". `AiLab.tsx` chỗ `newId()`, `grades.ts`. Cách sửa: hỏi lại vẫn cộng vào điểm, nhưng mốc 10 cảnh đếm theo số bộ ảnh khác nhau. Khung chat có thể đổi luật này.
- [x] B2, nhẹ. Chỗ AI đặt hỏng bị app bỏ thì không hiện trong bảng cộng dồn.
- [x] B3, nhẹ. Không tải được ảnh mẫu thì câu báo lại bảo "Chọn lại ảnh".
- [x] B4, nhẹ. Bấm Dừng lúc đang đặt người thì mất câu trả lời mà không báo gì. Chỉ đọc mã, chưa gặp lại.
- [x] B5, nhẹ. Ảnh `man/17-cham-ai-ket-qua-6.jpg` và `-7.jpg` trùng nhau.
- [x] T1. Test còn hở, phá mã mà test vẫn xanh: mốc 90 giây mặc định; điểm cộng của dáng thích và của đồ dựa; ngưỡng tiêu cự 0,5x; "có một chỗ muốn chụp theo" chỉ xét chỗ đầu; đếm cả cảnh chưa chấm.

**Bẫy iPhone và mã màn hình.** Gặp lại trên cả hai trình duyệt, trừ chỗ ghi khác.

- [x] C1, **nặng**. `src/ui/edit/SpotBoard.tsx` `move`: chụm hai ngón rồi nhấc một ngón, ngón kia nhích 1 px thì người co về cỡ nhỏ nhất và bị lưu. Sửa: còn dưới hai ngón thì bỏ qua cho tới khi nhấc hết.
- [x] C2, **nặng**. `src/ui/edit/use-editing.ts`, `EditFrame.tsx`: chạm đúp "Chỉnh dáng" mở hai lần, "Xong" không đóng, phần chỉnh sau đó bị mất. Sửa: `open`, `close` xem địa chỉ thật, không xem `params` của lần vẽ trước.
- [x] C3, vừa. `EditFrame.tsx`: đang chỉnh mà iOS tải lại app thì mất phần đang chỉnh. Sửa: lưu cả khi màn bị ẩn; "Hủy" phải trả lại bản cũ.
- [x] C4, vừa. `SceneScreen.tsx` `save`: chỗ 1 lưu hỏng, chỗ 2 lưu được thì câu báo "Chưa lưu được" biến mất dù chỗ 1 vẫn chưa lưu.
- [x] C5, vừa. `app.css` `.stage` dùng `100dvh`: trong Safari thanh công cụ co lại thì hình đổi cỡ và vẽ lại. Sửa: `100svh`.
- [x] C6, vừa. `EditFrame.tsx`: chạm đúp "Hủy" thì lần thứ hai trúng nút lùi phía sau, văng ra khỏi cảnh.
- [x] C7, nhẹ. `App.tsx`: file mã của một màn không tải được thì trắng cả app.
- [x] C8, nhẹ. `SceneScreen.tsx`: xóa cảnh hỏng mà không báo.
- [x] C9, nhẹ. `SceneScreen.tsx`: máy hết chỗ lúc mở lần đầu mà lại bảo kiểm tra mạng.
- [x] C10, nhẹ. `AiLab.tsx`: hình lớn chưa chặn vuốt mép như màn cảnh.
- [x] C11, nhẹ. `SceneScreen.tsx`: bấm "Tôi chụp xong rồi" rồi bấm lùi ngay thì bị kéo lại vào cảnh.
- [x] C12, nhẹ. `SpotBoard.tsx`: chạm hai ngón không nhúc nhích thì mở Chỉnh dáng.
- [x] C13, nhẹ. `SceneScreen.tsx`: chữ tải quá 1,5 giây thì số trên hình giữ kiểu chữ dự phòng.
- [x] C14, nhẹ. `SceneScreen.tsx`: đổi hình thì bàn phím mất chỗ đang đứng.
- [x] C15, nhẹ. `app.css`: thanh tiến độ cao 28 px, SPEC mục 12 ghi nút cao ít nhất 44 px.
- [ ] C16. Ảnh 48 triệu điểm ảnh bị mở ra ở cỡ gốc trước khi thu nhỏ (`src/data/images.ts`), chừng 195 MB. SPEC mục 11 ghi "Thu nhỏ ảnh khi giải mã". Chỉ iPhone thật mới biết có hỏng không. **Quyết: để nguyên.** Đợt 1 chưa có màn nào chọn ảnh trên iPhone (trang chấm mở trên laptop). Đợt 2 làm màn Cảnh mới thì đo trên iPhone thật rồi mới đổi sang vẽ thẳng từ thẻ `<img>`.

**Soát SPEC mục 5.** Hai bản soát: `dot-1/soat-spec5-a.md` (51 dòng, 44 đúng), `dot-1/soat-spec5-b.md` (31 dòng, 24 đúng).

- [x] D1, **nặng**. `src/ve/index.ts`: kéo khuỷu, xoay bàn tay, xoay nhẹ đầu hay thân rồi bấm Xong thì mất, vì `changed` hỏi "câu chữ có đổi không" chứ không hỏi "hình có đổi không".
- [x] D2, vừa. `SpotBoard.tsx`: chỗ 2, 3, 4 chạm khung vàng không mở được Chỉnh cách chụp, vì vùng chạm người là cả hộp bao.
- [x] D3, vừa. `SpotBoard.tsx`: chụm hai ngón mà ngón đầu đặt ngoài người thì người bị kéo đi và lưu. Đặt yên hai ngón kiểu đó thì mở Chỉnh dáng.
- [x] D4, vừa. `use-lesson.ts`: máy chậm thì mỗi bước của bài dài hơn `holdMs`, vì khung hình nào cũng chỉ tính tối đa 120 ms.
- [x] D5, vừa. `SceneScreen.tsx`: bấm "Đổi dáng" thì dải hình mở ở dưới mép màn hình.
- [x] D6, nhẹ. `src/ve/index.ts`: Chỉnh cách chụp, nút "Về gốc" không hiện khi chỉ đổi cột từ hôm trước, và không tắt sau khi bấm.
- [x] D7, nhẹ. `SpotBoard.tsx`: mở thẳng chỗ 2 hoặc 4 thì số trên đầu sai trong 0,2 tới 0,4 giây.
- [x] D8, nhẹ. `SceneScreen.tsx`: mở thẳng một bài thì nút cuối bài hiện sớm ở giữa màn rồi nhảy xuống.
- [x] D9, nhẹ. `stage-loop.ts`: ngón tay dừng mà chưa nhấc thì tên kiểu tay và số độ còn là của 90 ms trước.
- [x] D10, nhẹ. `SceneScreen.tsx`: dấu đã chụp ghi hỏng thì không được ghi bù.
- [x] D11, nhẹ. `SceneScreen.tsx`: ảnh hỏng mà bấm Chỉnh dáng thì kẹt.
- [x] D12, nhẹ. Chữ và test: `TASKS.md` nói Hủy vẫn trả bản cũ cả khi iOS tải lại app, không đúng; `e2e/scene.spec.ts` ghi sai tên dáng chỗ 1.

Agent soát thứ hai đã thử lại: D1 tới D12 đạt trên cả hai trình duyệt. Tìm thêm ba lỗi có từ trước và hai bài test chạy đua với giờ:

- [x] D13, vừa. `stage-loop.ts`, `EditFrame.tsx`: màn chỉnh vẽ lại mãi dù không ai chạm, 18 tới 32 lần trong 1,5 giây, viền người lúc răng cưa lúc mịn.
- [x] D14, nhẹ. `SpotBoard.tsx`: chạm thân người chưa chọn ở phía sát người đang chọn thì không chọn sang người đó.
- [x] D15, nhẹ. `SceneScreen.tsx`: một tấm ảnh hỏng làm trống mọi thẻ kết quả, kể cả thẻ của tấm lành.
- [x] D16, nhẹ. `EditFrame.tsx`: bấm Escape ngay lúc màn chỉnh vừa mở thì phím rơi vào màn phía sau.
- [x] D17. Test `scene-mishaps.spec.ts` "lưu hỏng thì báo" gõ mũi tên trước khi app kịp đổi sang chỗ 2.
- [x] D18. Test `scene.spec.ts` "chụp xong thì về Chọn chỗ" đỏ 1 lần trên WebKit khi chạy trọn bộ. Nguyên nhân: dấu tích hiện sau 10 ms, ghi xong sau 80 ms, test tải lại trang đúng khe đó. Tay người không nhanh vậy nên app giữ nguyên, test chờ ghi xong rồi mới tải lại.

Agent soát thứ ba xem bốn bản sửa D13 tới D16: đạt cả, không gây lỗi mới. Thấy thêm một lỗi có từ trước:

- [x] D19, vừa. `SpotBoard.tsx`: đang chọn dáng nhóm, chạm vòng tròn có số trên sàn thì không chọn sang chỗ đó. Giờ xét đúng vòng tròn nhìn thấy (`touchesRing` trong `src/ve/index.ts`).

Nằm trong phần khóa, chỉ ghi: xem "Chờ khung chat quyết định".

Chỉ iPhone thật trả lời được: vuốt mép có bị chặn thật không; quay lại từ Camera thì hình có bị trắng không; tải bảng chấm trong app đã cài có bị kẹt không; bộ nhớ với ảnh 24 và 48 triệu điểm ảnh.

## Test

| Bộ | Lần chạy gần nhất | Kết quả |
| --- | --- | --- |
| `npx tsc --noEmit` | sau lần sửa mã cuối | xanh |
| `npx vite build` | sau lần sửa mã cuối | xanh |
| `npx vitest run` cả bộ | sau lần sửa mã cuối | 336 test xanh |
| `e2e/edit`, `e2e/ai-lab`, `e2e/engine-lab`, hai trình duyệt | trước khi thêm `src/ve/warm.ts` | 30 trên 30 xanh |
| `e2e/scene` Chromium | trước khi thêm `src/ve/warm.ts` | 15 trên 15 xanh |
| `e2e/scene` WebKit | trước khi thêm `src/ve/warm.ts` | 14 trên 15. Đỏ: "mở hai màn chỉnh từ đủ bốn nơi", do test bấm Esc trước khi màn chỉnh nhận phím. Đã sửa test, **đã chạy lại 3 lần mỗi trình duyệt, xanh** |
| Hai test mới về khựng trong `e2e/scene` | mới nhất | xanh trên cả hai trình duyệt |
| `e2e/ai-lab`, hai trình duyệt | sau khi sửa B1 tới B4 | 26 trên 26 xanh |
| `e2e/scene-mishaps`, hai trình duyệt | sau khi sửa C1 tới C15 | xanh |
| `npm run check` | sau khi sửa C1 tới C15 | xanh |
| `npm run e2e` trọn bộ, hai trình duyệt | sau khi sửa C1 tới C15 | 105 xanh, 3 đỏ vì máy bận lúc chạy chung với agent soát: chờ hình quá 5 giây (2), cú chạm giả tới muộn (1). Đã sửa test cho khỏi phụ thuộc tốc độ máy, ba test đó chạy lại xanh. Phải chạy lại trọn bộ sau khi sửa kết quả soát |
| `npm run check` | sau khi sửa D1 tới D19, mã cuối | xanh, 370 test |
| `npm run e2e` trọn bộ, hai trình duyệt | sau khi sửa D1 tới D19, mã cuối | xanh, 144 trên 144 |
| `npm run check` | sau khi khung chat sửa phần vẽ và phần hỏi AI | xanh, 397 test |
| `npm run e2e` trọn bộ, hai trình duyệt | như trên, thêm dòng sửa bài bàn phím | xanh, 148 trên 148. Chạy trong bản chép tạm giống hệt từng file, vì `XEM-TREN-IPHONE.cmd` đang mở |
| Bài "phông chữ tới trễ" và bài "đổi hình bằng bàn phím", mỗi bài 10 lần mỗi trình duyệt | như trên | xanh, 40 trên 40 |
| Hai bài về phông, mỗi bài 10 lần mỗi trình duyệt | sau khi sửa E1 | xanh, 40 trên 40 |
| `npm run check` | sau khi sửa E1, mã cuối | xanh, 397 test |
| `npm run e2e` trọn bộ, hai trình duyệt | sau khi sửa E1, mã cuối | xanh, 150 trên 150. Cũng chạy trong bản chép tạm giống hệt từng file |

Bài bàn phím từng đỏ vì sang nút kế trước khi hình đổi xong. Ép đúng khe đó thì bài cũ đỏ 6 trên 6 ở cả hai trình duyệt, bài mới xanh 6 trên 6. Bỏ phần giữ bàn phím của app thì bài mới vẫn đỏ, tức là vẫn bắt được lỗi thật.

Tắt `npm run dev` trước khi chạy `npm run e2e`: Vite 8 chỉ cho mỗi thư mục mở một máy chủ.

Khung trình duyệt của Claude Code, địa chỉ `localhost:5173`, còn giữ cảnh mẫu lưu lúc 12 giờ 37 ngày 23/12, trước khi đổi cách cất ảnh. Mở ra thấy vùng ảnh trống, không phải lỗi của mã hiện tại. Xem bằng `127.0.0.1:5173` thì có dữ liệu mới, bốn màn vẽ đủ.

## Đo khựng

Cách đo: bản đã đóng gói, Chromium 390 × 844 không có card đồ họa, CPU ghìm chậm 4 lần. Số là khoảng hở giữa hai khung hình. Số thô: `bao-cao/dot-1/do-khung.txt`. Đo lại: chép `bao-cao/dot-1/cong-cu/speed.spec.ts` vào `e2e/`, chép `pw.preview.config.ts` ra thư mục gốc, chạy `npx vite build` rồi `npx playwright test -c pw.preview.config.ts e2e/speed.spec.ts --project=chromium`. Xong thì xóa hai bản chép.

**Đã sửa, ngoài `src/ve/may`**

| Thao tác | Trước | Sau | Cách sửa |
| --- | --- | --- | --- |
| Kéo người đi xa trên ảnh | một nhịp 183 ms giữa lúc kéo | trong lúc kéo không nhịp nào quá 100 ms | `SpotBoard.tsx`: đi quá 0,7 m thì lời chỉ bị bỏ, bộ máy tưởng là hình khác và dựng lại. Giờ để tới lúc nhả tay |
| Qua bước trong bài tạo dáng | 177 tới 197 ms ở đầu mỗi bước | 0, lúc hình đang chạy | `src/ve/warm.ts`: vẽ thử hình đầu của bước sau lúc hình đứng yên |
| Qua bước trong bài cách chụp | 650, 274, 515 ms | 0, lúc hình đang chạy | như trên |

**Còn lại, đều nằm trong `src/ve/may`, không sửa**

| Thao tác | Số đo | Hàm nặng nhất | Đã thử |
| --- | --- | --- | --- |
| Kéo tay | giữa 16 ms, có nhịp 106 tới 136 ms | `dungNguoi` (47 tới 66 ms), `tem` (22 tới 42 ms), gọi từ `ve` ở `ve-chinh.js` | chưa thử gì |
| Kéo chân | giữa 17 ms, một nhịp 203 ms lúc mới kéo | `dungNguoi` 143 ms, trong đó `bocNho` 118 ms | chưa thử gì |
| Kéo nền xoay người | giữa 17 ms, có nhịp 107 tới 175 ms | `dungNguoi` 116 ms, `bocNho` 94 ms | chưa thử gì |
| Xoay sân 3D | **giữa 108 ms**, dài nhất 159 ms, tức là lúc nào cũng khựng | `veLuoi` 60 tới 75 ms, `bongChan` rồi `bongDat` 35 tới 51 ms mỗi khung hình | chưa thử gì |
| Kéo người chụp trong sa bàn | giữa 48 ms, dài nhất 106 ms | chưa tách hàm | chưa thử gì |
| Nhả tay ở màn chỉnh dáng, vẽ kỹ | 546 tới 748 ms một nhịp. Kéo tiếp ngay thì phải chờ nhịp này | `drawImage` 300 ms, `tachNet` 170 ms, `veLuoi` 60 ms | chưa thử gì |
| Bài tạo dáng, lúc hình đứng yên | 107 tới 389 ms mỗi việc. Hình không giật, chỉ vạch tiến độ nhảy | `layGiua` và `dungNguoi` trong `chuan` ở `chi-dang.js` | mỗi khung hình đã chỉ làm một việc, việc nhỏ nhất vẫn chừng đó |
| Mở bài tạo dáng, mở bài cách chụp | 663 ms, 568 ms | lần vẽ đầu tiên | chưa thử gì |
| Mở chỉnh dáng, mở chỉnh cách chụp | 773 ms, 909 ms | `ve`: `drawImage`, `tachNet` | chưa thử gì |
| Vẽ dải đổi dáng | 180 tới 330 ms mỗi hình nhỏ, 21 hình | `dungNguoi` | đã vẽ từng hình một, và chờ khi tay rời màn hình |

`dungNguoi`, `bocNho`, `bocLuoi`, `veLuoi`, `tachNet` ở `nguoi-mau.js`; `tem`, `bongDat`, `bongChan` ở `hinh.js`.

## Chờ khung chat quyết định

Khung chat đã xử lý điểm 2 và năm gạch đầu dòng đầu ở cuối mục này, xem `dot-1/soat.md`. Điểm 1 đã nhẹ hơn, chờ số đo trên iPhone. Số trong bảng trên là của bản cũ.

1. **Mốc 100 ms khi kéo tay chân chưa đạt** với CPU chậm 4 lần. Muốn đạt phải sửa trong `src/ve/may` theo bảng trên. Xoay sân 3D nặng nhất. iPhone thật chưa đo.
2. **Chỗ 3, bấm "Đặt người ở: Trái" thì bài lại nói "Đưa người vào chính giữa"**, trong khi nút Trái vẫn sáng. Do `cotThat` trong `src/ve/may/bo-cuc.js`: người ở chỗ này không nằm được đúng vạch trái nên bộ máy đổi câu. Bốn chỗ kia ra đúng "vạch dọc bên trái". Bên Phải thì cả năm chỗ đều đúng.
3. **Kéo dáng cần ghế, bậc hay tường đi xa hơn 0,7 m**: hình mờ của món đồ giờ hiện lúc nhả tay, trước đây hiện giữa lúc kéo. Đổi lấy việc không khựng.
4. **"Tôi chụp xong rồi"** ở đợt 1 chỉ đánh dấu và quay về Chọn chỗ, vì So với mẫu thuộc đợt 3. "Lưu dáng này" cũng để đợt 3.
5. **Ảnh lưu dạng dãy byte**, không lưu Blob: WebKit của Playwright từ chối ghi Blob vào máy. Phần ngoài vẫn nhận Blob như phiếu ghi.
6. **`recentScenes` trả về cả cảnh mẫu** và đọc hết ảnh của các cảnh. Đợt 2 dùng thì nên quyết có ẩn cảnh mẫu không và có cần bản đọc nhẹ không.
7. **Tên và email của git đang là chữ mẫu** (`email-cua-anh@gmail.com`). Long nên đặt lại trước khi đưa kho ra công khai.

**Từ hai bản soát SPEC mục 5, đều nằm trong `src/ve/may` hoặc cảnh mẫu:**

- Chỉnh cách chụp: thả tay thì không phải lúc nào cũng có mốc nằm đúng vạch, câu vẫn nói như đúng. Lệch tới 9 phần trăm khung ở chỗ 2 (`chot` trong `chinh-chup.js:202`). Test khóa chỉ xét câu chữ nên vẫn xanh.
- Kéo khung lệch cột rồi đổi cỡ thì người nhảy về cột của lần bấm trước (`datCo`, `chinh-chup.js:240`).
- Dáng hai người đứng xa hẳn mà câu vẫn nói "Vai gần chạm nhau" (`loiMoi` trong `chinh-dang.js`).
- Dáng "Nghiêng mặt về phía sáng" có câu "Dáng này cần cửa sổ" mà không có cửa sổ vẽ mờ (`dang.js:210` ghi `do: 'khong'`). App giữ câu nhắc.
- Chỗ 5 của cảnh mẫu: bài nói "Tiến 2 bước", bảng bên dưới nói "Lùi ra hết sân, quay thẳng vào nhà". Hai câu lấy từ hai nguồn, chữ ở `src/data/sample-scene.ts:44`.
- Trang mẫu có lời nhắc "Kéo ngang để xoay" ở Tạo dáng. SPEC và màn mẫu 06 không có nên app không hiện.

**Thấy thêm lúc sửa E1, đều nhỏ, chưa sửa:**

- Ghi chú trong `src/ui/late-fonts.ts` viết "Không tải được thì báo lỗi, lần gọi sau thử lại". Thử trên Chromium 161 và WebKit 27.2: phông đã tải hỏng một lần thì gọi `load` lần nữa vẫn báo lỗi cũ, không hỏi lại mạng. App không hỏng, chỉ dùng phông của máy cho tới khi mở lại. Mã giữ nguyên chữ Long gửi, nên sửa câu ghi chú.
- Màn cảnh ở 390 × 844: ảnh của cảnh không mở được thì câu "Không mở được tấm ảnh này. Chọn chỗ ở tấm khác." nằm ngay dưới mép màn hình, phải cuộn mới thấy.

## Bước tiếp theo

Phần code của đợt 1 đã xong, đã kiểm thử và soát, trạng thái `chờ Long thử`.

1. Long thử trên iPhone và chấm 10 cảnh thật.
2. Chưa làm sang đợt 2 khi Long chưa bảo.
