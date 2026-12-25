# Tiến độ phiếu 2-6

Cập nhật: 23 giờ 37 ngày 25/12/2026, giờ Việt Nam.

Nhánh `phieu/2-6`, tách từ nhánh chính sau khi 2-5 đã gộp.

## Đã xong

Việc 1: `src/data/revive.ts`, mọi hàm của `src/data/db.ts` đi qua `withRevive`, `App.tsx` gọi `watchStore`, hàng chờ ghi bù khi kho sống lại, AI đang xem thì không tải lại trang, ảnh trong bộ nhớ nhớ thêm byte (`fromBytes`, `toBytes`, `fresh` trong `src/data/images.ts`), hình nhỏ ở thư viện tự có lại. Bài thử: `tests/revive.test.ts`, `e2e/background.spec.ts`.

Việc 2: `src/data/keep.ts`, gọi sau khi tạo cảnh và lúc mở app khi đã có cảnh thật, dòng "Giữ dữ liệu lâu dài" ở Kiểm tra máy và trong báo cáo. WebKit của Playwright có API, trả lời "chưa".

Việc 3: `deleteScene` bỏ hẳn ảnh, chỗ đứng, gợi ý đang chờ, ảnh thu nhỏ, ảnh đã chụp của cảnh; `cleanDeleted` dọn lúc mở app, mỗi cảnh một lượt ghi, chỉ đụng cảnh có `deletedAt`. Câu hỏi trước khi xóa đổi theo phiếu. Xóa cảnh thì buông luôn thay đổi chưa vào máy của cảnh đó. Bài thử: `tests/data.test.ts` nhóm "xóa cảnh là trả chỗ trống", `tests/revive.test.ts`, `e2e/scene-mishaps.spec.ts`, `e2e/scene.spec.ts`.

Việc 4: `src/app/draft.ts` giữ ảnh, số người, ghi chú ngoài màn hình. Rời màn thì ảnh vẫn đọc tiếp, cảnh vẫn ghi tiếp. Đang soạn thì app không tự tải lại trang và trang Cảnh chưa mời "Tải bản mới". Tạo hỏng rồi đi xóa bớt, quay lại thì ảnh và câu báo còn đó. Bài thử: `e2e/new-scene.spec.ts`, `e2e/background.spec.ts`, `e2e/new-version.spec.ts`.

Việc 5: `offerHidden` trong `Scene`, `withPatch` mang theo và tự bỏ khi có gợi ý khác hoặc đã nhận. Dòng trên cùng "Đang gợi ý từ thư viện." với nút "Xem gợi ý AI". Hai nút nằm đúng một chỗ nên chạm đúp "Không" phải bỏ cú thứ hai. `src/ui/edit/second-tap.ts` có lỗi thật: máy đang bận thì trình duyệt giao cả hai lần đặt tay rồi mới tới hai click, cú thứ hai lọt qua. Đã sửa, kèm bài thử cho cả hai thứ tự. Bài thử: `tests/analyze-scene.test.ts`, `e2e/new-scene.spec.ts`.

Việc 6: `fillShots` ghi `tach_nen` cho dáng nửa người, cận mặt đứng tự do; `changePose` bỏ `tach_nen` khi dáng mới phải có ghế, tường, lan can. Đổi dáng mà cách cũ bị bỏ thì `SceneScreen.tsx` bỏ luôn dấu `depthOff`. Dáng "Xoay tay đưa lên" không ghi đồ dựa nào: `fillShots` không kèm chiều sâu (đúng chữ của phiếu), còn đổi sang nó thì giữ. Bài thử: `tests/pick.test.ts`, `tests/depth.test.ts`, `e2e/depth-screens.spec.ts`. Đã nhìn bằng mắt ở 390: thẻ 2, 3 nền mờ, bài có bước "Đưa người mẫu ra trước ba bước", "So hai cách" mở được.

Việc 7: cảnh có AI mà `warning` khác rỗng thì màn Chọn chỗ có dải chữ trên cùng với nút "Đã hiểu", bấm thì ghi `warning` rỗng. Câu dài hết cỡ (160 chữ cái) thành năm dòng, ảnh lùi xuống theo, không tràn ngang ở 360, 390, 430. `summary` không hiện ở đâu. Bài thử: `e2e/new-scene.spec.ts`.

Việc 8: `addSpot` trong `src/app/analyze-scene.ts` (dáng kế tiếp chưa dùng, giữa tấm, `mine: true`, đứng sau các tấm số nhỏ hơn), thẻ "Thêm chỗ" trong `src/ui/ResultStrip.tsx` vẽ chính tấm đó. Chạm đúp chỉ thêm một. Thêm rồi mới bấm "Ghế", "Tường" thì `fromLibrary` phải bù đủ số chỗ đang có, nếu không chỗ của app biến mất: đã có bài thử. Chỗ thêm ở cảnh có AI: AI không nói gì về tấm đó nên dòng Sáng là câu thử bàn tay, không nói bừa "Sáng đều". Hàm giúp `cards` của bài thử nay không tính thẻ này, thẻ này là `adders`. Bài thử: `tests/analyze-scene.test.ts`, `e2e/new-scene.spec.ts` nhóm "tấm chưa có ai".

Việc 9: nút "Tôi chụp xong rồi" cuối bài Cách chụp ở màn một dáng (`PoseScreen.tsx`), ghi bằng `markPoseShot` trong `db.ts`. Lùi màn trước, ghi sau, như ở cảnh. Trạng thái dáng (`use-pose-states.ts`) nay chung cho mọi màn, nên ghi hỏng thì màn vừa lùi về báo được. Dấu tích ở Chọn nhanh theo đúng luật 24 giờ của `pickPoses` (`shotLately` trong `pick.ts`). Chạm đúp thì cú sau không rơi vào "Đổi 3 dáng khác". Bài thử: `e2e/library.spec.ts` nhóm "Tôi chụp xong rồi, dáng không thuộc cảnh nào", `e2e/background.spec.ts`, `tests/data.test.ts`, `tests/pick.test.ts`, `tests/revive.test.ts`.

Ba bài thử cho ba chỗ trước đó chưa bài nào canh: cú kéo hỏng của lần mở trước không ghi đè lên cảnh vừa mở lại; hình nhỏ hỏng chỉ vẽ lại một lần; ảnh nằm yên trên Cảnh mới tới lúc màn sau mở ra. Bỏ từng dòng mã tương ứng thì cả ba bài đỏ.

## Đang dở

Không có.

## Bước tiếp theo

Chạy lại lần cuối trên commit mới nhất: tự bấm thử và tắt thật kho trên bản đóng gói mới, trọn bộ Chrome, trọn bộ WebKit. Ghi số vào báo cáo, `TASKS.md`.

## Số đo để ghi vào báo cáo

Tắt thật tiến trình giữ kho của WebKit (bản Playwright, không phải iPhone) quanh từng việc. "Yên" là đứt rồi mới bấm, "giữa" là kho đứng hình, bấm, rồi mới tắt hẳn.

| Việc | Bản cũ | Bản mới |
| --- | --- | --- |
| Dời người, yên | giữ được | giữ được |
| Dời người, giữa | câu đỏ, mất chỗ vừa dời | giữ được |
| Đứt lúc ngón tay đang kéo | giữ được | giữ được |
| Tạo cảnh năm tấm, yên | "Không lưu được cảnh này", 0 cảnh | một cảnh, đủ 5 tấm, 3 chỗ |
| Tạo cảnh năm tấm, giữa | "Không lưu được cảnh này", 0 cảnh | một cảnh, đủ 5 tấm, 3 chỗ |
| Tôi chụp xong rồi, yên | giữ được | giữ được |
| Tôi chụp xong rồi, giữa | câu đỏ, mất dấu tích và dáng đã chụp | giữ được |
| Tim ở thư viện, yên | giữ được | giữ được |
| Tim ở thư viện, giữa | câu báo, mất tim | giữ được |
| Đứt hai lần liền | giữ được | giữ được |
| Đứt lúc AI giả đang xem | vào cảnh, hỏi 1 lượt | vào cảnh, hỏi 1 lượt |
| Đứt rồi chạm thẻ của tấm phải mở lại | "Không mở được tấm ảnh này" ở 2 thẻ | cả 5 thẻ thấy ảnh |
| Đứt rồi quay lại thư viện | chưa đo | 21 hình, hỏng 0 |

Bản cũ mất ở 6 trên 12 lần, bản mới 0 trên 13. Lỗi gốc: `UnknownError: An internal error was encountered in the Indexed Database server` ở kho, `NotFoundError` và `NotReadableError` ở ảnh, vì WebKit để nội dung `Blob` cùng tiến trình với kho.

Xóa cảnh trả chỗ, đo trên WebKit chạy bản đóng gói, bốn cảnh năm tấm rồi xóa ba:

| | Bản cũ | Bản mới |
| --- | --- | --- |
| File kho khi có bốn cảnh | 4,71 MB | 4,71 MB |
| Trống bên trong sau khi xóa ba cảnh | 0 MB | 3,47 MB |
| File kho sau khi tạo lại ba cảnh | 8,19 MB | 4,72 MB |

File kho không tự co lại sau khi xóa: chỗ trống nằm bên trong, cảnh sau dùng. Nên số "Dung lượng đã dùng" ở Kiểm tra máy không giảm ngay.

Nâng từ bản cũ lên bản mới ở cùng địa chỉ, kho có hai cảnh đã xóa và hai cảnh còn dùng: hai cảnh đã xóa còn 0 tấm, hai cảnh còn dùng giống từng byte, mở cảnh tạo bằng bản cũ có đủ 3 thẻ, không câu đỏ.

## Bài cũ phải đổi, kèm lý do

- `tests/data.test.ts` "cất ảnh thu nhỏ hỏng" và `e2e/new-scene.spec.ts` "máy hết chỗ lúc lưu" làm hỏng `add`. Tạo cảnh nay ghi bằng `put` theo phiếu, nên bài làm hỏng `put`.
- `tests/data.test.ts` "xóa mềm: không thấy nữa nhưng dữ liệu còn" thành "cảnh đã xóa thì không thấy, không sửa được nữa", và bỏ khúc xóa ở bài "sửa cảnh thì ghi lại nguyên byte cũ": phiếu bảo xóa hẳn ảnh. Hai bài so byte bằng `toEqual` nay so bằng `toStrictEqual`, vì `toEqual` coi hai `ArrayBuffer` khác nội dung là bằng nhau.
- `tests/analyze-scene.test.ts` "không xem thì bỏ" thành "không xem thì cất đi chứ không vứt", và `e2e/new-scene.spec.ts` "mất mạng giữa chừng rồi có lại" đổi khúc bấm "Không": phiếu bảo giữ câu trả lời của AI và đổi dòng chữ.
- `e2e/new-scene.spec.ts` "năm ảnh 12 triệu điểm ảnh…" đợi đúng 3 thẻ. Cảnh đó có bốn tấm, nên nay có thêm thẻ "Thêm chỗ" của tấm thứ tư. Các lượt trước bài vẫn xanh vì may: số thẻ đi qua 3 rồi mới tới 4. Nay bài đợi 4.
- `tests/analyze-scene.test.ts` "ghi xong rồi kho mới đứt, chưa kịp báo" làm hỏng phiên đầu tiên. Nay phiên đầu là phiên đọc, nên bài nhắm đúng phiên ghi đầu tiên.
- `e2e/library.spec.ts` "kho dữ liệu trong máy trả lời chậm mà đã chạm tim" (phiếu 2-3) và `e2e/new-scene.spec.ts` "cảnh đã vào máy mà màn sau chưa mở ra" giữ lại câu trả lời của kho 2 giây rồi mới đưa cho app. Từ khi app đọc trong một phiên thì cách giả đó làm phiên đóng trước khi có câu trả lời, Dexie báo `PrematureCommitError`. Trình duyệt thật không bao giờ làm vậy. Nay hai bài dùng chung `slowReads` trong `e2e/scene-page.ts`: phiên đọc còn mở suốt 2 giây. Cách giả mới xanh với cả cách đọc cũ lẫn mới, bỏ khúc đọc lại hay bỏ ảnh sớm thì đỏ.

## Lỗi tự tìm ra lúc soát

Trọn bộ trên WebKit lượt đầu: 278 xanh, 4 đỏ, cả bốn là bài có từ trước phiếu này. Đã tìm ra nguyên nhân thật của từng bài:

- "rời màn chờ thì AI vẫn xem…": app trả đường dẫn tạm của ảnh đúng lúc WebKit còn đang mở dở, bảng điều khiển báo "Failed to load resource". Có từ trước: mã trước phiếu đỏ 12 trên 48. Sửa ở app (`src/ui/use-blob-url.ts`, trả sau 10 giây), nay 48 trên 48, kèm bài thử mới cho việc trả bộ nhớ.
- "có bản mới thì màn đầu mời tải…": bài thử nạp lại trang đúng lúc trình duyệt còn đang hỏi bản mới, WebKit để bản mới kẹt ở khúc cài. Đo riêng: như cũ hỏng 3 trên 20, cố ý 8 trên 20, đợi hỏi xong rồi mới nạp lại thì 0 trên 20. Bài thử nay đợi.
- "chạm người, chạm khung vàng…": Playwright coi nút nằm sau màn chỉnh là thấy, nên bài thử chạm khi màn chỉnh chưa đóng. Cho màn chỉnh đóng chậm 0,4 giây thì bài cũ đỏ 4 trên 4, bài mới xanh 4 trên 4.
- "máy đầy: câu đỏ hiện…": chọn thẻ của tấm khác rồi chạm ngay lúc khung ảnh đang được thay. Cho ảnh mở chậm 0,3 giây thì bài cũ đỏ 4 trên 4, bài mới xanh 4 trên 4.

Làm hỏng thử 104 chỗ trong bản chép riêng: lượt đầu 96 chỗ đỏ, 8 chỗ không bài nào thấy. Đã thêm bài hoặc sửa bài cho cả tám, làm hỏng lại thì đỏ hết. Bỏ lần lượt 15 chỗ bọc `withRevive` trong `src/data/db.ts`: chỗ nào cũng có bài đỏ. Tám chỗ đó: còn lượt ghi mà vẫn tải lại trang; lượt đã bỏ về sau vẫn được tính; việc mới không đợi lượt mở lại; ảnh gửi AI đọc từ Blob cũ; rời Cảnh mới thì thôi đọc ảnh; chỉ có ghi chú vẫn mời tải bản mới; chỉ đổi số người thì không mời; thẻ của tấm ngang vẽ khung dọc.

Tắt thật kho của WebKit trên bản cuối, 21 ca: dữ liệu không mất ca nào, nhưng màn hình nói sai ở hai chỗ. Đã sửa cả hai, có bài thử, tắt thật lại ba lượt đều đúng:

- Kho đứt rồi bấm "Tôi chụp xong rồi" ở một dáng mở từ Chọn nhanh: dấu tích vào máy mà màn Chọn nhanh không hiện, tải lại mới thấy. Dexie mở phiên đọc sớm hơn phiên ghi một nhịp, nên lần đọc ngay sau lần ghi lấy phải bản cũ. Đọc cảnh cũng vậy: đọc phải bản cũ thì lần kéo sau ghi đè chỗ cũ lên chỗ mới. Nay đọc cảnh và đọc dáng đã chụp cũng mở phiên như lúc ghi.
- Kho đứt đúng lúc trình duyệt đang mở một tấm ảnh: màn báo "Không mở được tấm ảnh này" dù ảnh còn nguyên. Nay app dựng lại tấm đó rồi mở thêm một lần.
- Cùng kẽ hở đó ở trang Cảnh: kho đang mở lại mà về trang Cảnh thì danh sách có thể thiếu cảnh vừa tạo, lần mở sau mới thấy. Đã sửa, có bài thử.

Chạy lại 23 ca trên bản đã sửa, soi cả màn hình: 22 ca đúng cả kho lẫn màn. Một ca script tự kẹt: lúc kho đang bị đóng băng thì WebKit có khi tự đứng đợi (1 trên 8 lượt đo riêng, không phải lời gọi nào của app), tắt kho thì chạy tiếp và không mất gì.

- Rời Thư viện đúng lúc một hình nhỏ vừa tới lượt vẽ, lúc máy đang bận: vòng vẽ hỏng giữa chừng, từ đó Thư viện, Chọn nhanh không vẽ thêm hình nào tới khi tải lại trang. Có từ phiếu 2-3, thấy nhờ một dòng lỗi trang lúc tự bấm thử (`src/ui/Drawing.tsx`). Đã sửa, có bài thử, mã cũ đỏ 3 trên 3 ở cả hai trình duyệt.

Bản cuối, tắt thật kho đủ 23 ca, soi cả kho lẫn màn hình: 23 trên 23 đúng. Tự bấm thử lại: 137 điều mỗi cỡ, năm cỡ, đúng hết. Ảnh màn đã chụp vào `man/`, `ghep/` và đã nhìn.

## Kết quả lệnh gần nhất

Đã lấy nhánh chính về nhánh này (`1c4f2af`, SPEC bản 8, bộ máy vẽ mới), không vướng chỗ nào. Sau đó: `npm run check` xanh 967 test. Trọn bộ e2e trên Chrome 290 trên 291, bài đỏ đã rõ nguyên nhân và đã sửa, xem mục "Bài cũ phải đổi". Bài mới chạy lặp 6 lượt: Chrome 354 trên 354, WebKit 352 trên 354, hai lượt đỏ cùng một bài đọc danh sách sớm quá, đã sửa rồi chạy lại 24 trên 24. Chrome chạy mã chậm (`pw.slow`): 59 trên 59.

Bài mới và bài vừa đổi với tay chậm (`pw.cham-tay`): 1,1 giây 59 trên 59. 0,25 giây 58 trên 59: bài "từ Chọn nhanh" chạm "Tạo dáng" gần đúng chỗ vừa chạm thẻ, chưa tới 0,4 giây, app coi là chạm đúp nên bỏ qua. Đã thêm dòng đợi vào bài thử, rồi dò cả nhóm bài mới bằng cách kéo hạn 0,4 giây lên 3 giây trong bản chép: không còn bài nào như vậy. 1,8 giây 58 trên 59: bài cũ "ô đang nhìn thấy vẽ trước" đo các ô chưa thấy còn đang đợi, chậm tới vậy thì đã vẽ xong cả, đỏ là tự nhiên. Tự bấm thử trên bản đóng gói ở 360, 390, 430, 390 × 664 và lúc giảm chuyển động: 137 điều mỗi cỡ, đúng hết.

Trọn bộ trên mã đã chốt (`2159b44`): Chrome 291 trên 293, WebKit 291 trên 293, cùng hai bài đỏ vì cách giả kho chậm ghi ở mục "Bài cũ phải đổi". Đã sửa bài thử, app không đổi. Hai bài đó chạy lặp 6 lượt: 12 trên 12 ở mỗi trình duyệt. Ba bài thêm sau cùng: lặp 6 lượt 18 trên 18 ở mỗi trình duyệt, tay chậm 3 trên 3. `npm run check` xanh 971 test.
