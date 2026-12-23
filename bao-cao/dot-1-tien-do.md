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

- [x] So tám cặp ảnh trong `ghep/`: thứ tự, chữ, cỡ, màu, khoảng cách khớp mẫu. Khác còn lại: `13` lệch góc xoay vài độ vì tay kéo khác nhau; `12` tới `15` viền người hơi răng cưa hơn mẫu, phần vẽ đó không bị sửa trong đợt này.
- [x] Nhìn các màn ở bề rộng 360 và 430. Tìm ra một lỗi: ở 360 dòng nhắc "Kéo người để đổi chỗ..." bị cụt chữ. Đã sửa, có test.

## Đang dở

Dừng ở đây ngày 23/12/2026 vì hết lượt.

- Đang sửa các lỗi C của góc iPhone. Test tái hiện đã viết đủ ở `e2e/scene-mishaps.spec.ts`: C1, C2, C12 đã sửa và xanh; **các test còn lại trong file đó đang đỏ vì chưa sửa mã**, nên `npm run e2e` lúc này đỏ là đúng.
- Góc soát SPEC mục 5 từng dòng **chưa có kết quả**: agent bị dừng giữa chừng khi hết lượt. Phải giao lại từ đầu.
- Không có file mã nào sửa dở mà chưa commit. Máy chủ xem thử đã tắt.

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
- [ ] C4, vừa. `SceneScreen.tsx` `save`: chỗ 1 lưu hỏng, chỗ 2 lưu được thì câu báo "Chưa lưu được" biến mất dù chỗ 1 vẫn chưa lưu.
- [ ] C5, vừa. `app.css` `.stage` dùng `100dvh`: trong Safari thanh công cụ co lại thì hình đổi cỡ và vẽ lại. Sửa: `100svh`.
- [ ] C6, vừa. `EditFrame.tsx`: chạm đúp "Hủy" thì lần thứ hai trúng nút lùi phía sau, văng ra khỏi cảnh.
- [ ] C7, nhẹ. `App.tsx`: file mã của một màn không tải được thì trắng cả app.
- [ ] C8, nhẹ. `SceneScreen.tsx`: xóa cảnh hỏng mà không báo.
- [ ] C9, nhẹ. `SceneScreen.tsx`: máy hết chỗ lúc mở lần đầu mà lại bảo kiểm tra mạng.
- [ ] C10, nhẹ. `AiLab.tsx`: hình lớn chưa chặn vuốt mép như màn cảnh.
- [ ] C11, nhẹ. `SceneScreen.tsx`: bấm "Tôi chụp xong rồi" rồi bấm lùi ngay thì bị kéo lại vào cảnh.
- [x] C12, nhẹ. `SpotBoard.tsx`: chạm hai ngón không nhúc nhích thì mở Chỉnh dáng.
- [ ] C13, nhẹ. `SceneScreen.tsx`: chữ tải quá 1,5 giây thì số trên hình giữ kiểu chữ dự phòng.
- [ ] C14, nhẹ. `SceneScreen.tsx`: đổi hình thì bàn phím mất chỗ đang đứng.
- [ ] C15, nhẹ. `app.css`: thanh tiến độ cao 28 px, SPEC mục 12 ghi nút cao ít nhất 44 px.
- [ ] C16. Ảnh 48 triệu điểm ảnh bị mở ra ở cỡ gốc trước khi thu nhỏ (`src/data/images.ts`), chừng 195 MB. SPEC mục 11 ghi "Thu nhỏ ảnh khi giải mã". Chỉ iPhone thật mới biết có hỏng không.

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
| `e2e/scene-mishaps` | mới nhất | C1, C2, C12 xanh trên cả hai trình duyệt. Còn lại đỏ, chưa sửa mã |
| `npm run check` và `npm run e2e` trọn bộ | chưa chạy | chưa biết |

Tắt `npm run dev` trước khi chạy `npm run e2e`: Vite 8 chỉ cho mỗi thư mục mở một máy chủ.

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

1. **Mốc 100 ms khi kéo tay chân chưa đạt** với CPU chậm 4 lần. Muốn đạt phải sửa trong `src/ve/may` theo bảng trên. Xoay sân 3D nặng nhất. iPhone thật chưa đo.
2. **Chỗ 3, bấm "Đặt người ở: Trái" thì bài lại nói "Đưa người vào chính giữa"**, trong khi nút Trái vẫn sáng. Do `cotThat` trong `src/ve/may/bo-cuc.js`: người ở chỗ này không nằm được đúng vạch trái nên bộ máy đổi câu. Bốn chỗ kia ra đúng "vạch dọc bên trái". Bên Phải thì cả năm chỗ đều đúng.
3. **Kéo dáng cần ghế, bậc hay tường đi xa hơn 0,7 m**: hình mờ của món đồ giờ hiện lúc nhả tay, trước đây hiện giữa lúc kéo. Đổi lấy việc không khựng.
4. **"Tôi chụp xong rồi"** ở đợt 1 chỉ đánh dấu và quay về Chọn chỗ, vì So với mẫu thuộc đợt 3. "Lưu dáng này" cũng để đợt 3.
5. **Ảnh lưu dạng dãy byte**, không lưu Blob: WebKit của Playwright từ chối ghi Blob vào máy. Phần ngoài vẫn nhận Blob như phiếu ghi.
6. **`recentScenes` trả về cả cảnh mẫu** và đọc hết ảnh của các cảnh. Đợt 2 dùng thì nên quyết có ẩn cảnh mẫu không và có cần bản đọc nhẹ không.
7. **Tên và email của git đang là chữ mẫu** (`email-cua-anh@gmail.com`). Long nên đặt lại trước khi đưa kho ra công khai.

## Bước tiếp theo

1. Sửa C3 tới C15, mỗi lỗi một commit. Chạy `npx playwright test e2e/scene-mishaps.spec.ts`, test nào xanh thì đánh dấu dòng đó. Hướng đã chọn:
   - C3: `EditFrame` lưu thêm khi `visibilitychange` sang ẩn, nhớ là đã lưu. "Hủy" sau đó gọi `onSave({ ...from, edit: from.edit, shot: from.shot })`: phải ghi rõ hai phần này, vì `save` ở `SceneScreen` ghép vào bản đang có, thiếu thì bản chỉnh cũ còn nguyên. Màn đóng mà không còn gì để hoàn tác nhưng đã lưu lúc ẩn thì cũng phải lưu lại.
   - C4: tách một hàm nhỏ không dính React, giữ bản mới nhất của từng chỗ ghi hỏng, chỗ nào ghi được thì ghi bù các chỗ kia. Có test riêng.
   - C5: đổi `100dvh` thành `100svh` ở luật `.stage` cuối `app.css`. Chưa có test.
   - C6: ghi lại lần chạm cuối. Màn chỉnh vừa mở hoặc vừa đóng thì bỏ qua lần chạm kế tiếp nếu cách dưới 0,4 giây và dưới 40 px. Đừng chặn mọi lần chạm, vì người dùng bấm nhanh chỗ khác vẫn phải ăn.
   - C7: khung bắt lỗi quanh `Suspense` trong `App.tsx`, có nút "Tải lại".
   - C8, C9: câu chữ nằm sẵn trong test. C9 phân biệt bằng lỗi "Chưa tải được cảnh mẫu" mà `ensureSampleScene` ném ra.
   - C10: `AiLab.tsx` dùng `Stage` thay cho `div.stage`. Chưa có test.
   - C11: gọi `goTo` trước rồi mới chờ `markDone`.
   - C13: `document.fonts.status` còn `loading` thì chờ `document.fonts.ready` rồi vẽ lại, trong `SpotBoard` và `StageCanvas`.
   - C14: nhóm nút ba hình gắn lại thì trả con trỏ về nút đang chọn, chỉ khi trước đó con trỏ nằm trong trang.
   - C15: nới vùng bấm bằng `::after`, lên 4 px, xuống 12 px. Hình không đổi.
   - C16: chưa quyết. Có thể vẽ thẳng từ thẻ `<img>` vào canvas nhỏ trong `shrink`. Phải thử trên iPhone thật.
   Rồi giao lại một agent chưa viết mã soát SPEC mục 5 từng dòng và bấm thử đủ 5 chỗ. Chỉ đọc, không sửa. Agent dùng chung máy chủ `npm run dev` bằng `cong-cu/pw.shared.config.ts`: chép ra thư mục gốc, xong thì xóa.
2. `npm run check`, rồi `npm run e2e` trọn bộ hai trình duyệt.
3. Viết `bao-cao/dot-1/bao-cao.md` theo AGENTS mục 18, đánh dấu ô trong `viec/dot-1.md`, cập nhật `TASKS.md`: trạng thái `chờ kiểm thử`, "Đã tự quyết", "Ý để sau", một dòng nhật ký. Commit.
4. Báo Long: làm được gì, mở thế nào, phần nào phải thử trên iPhone thật và với khóa AI thật.
