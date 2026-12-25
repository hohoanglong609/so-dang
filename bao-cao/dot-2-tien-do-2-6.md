# Tiến độ phiếu 2-6

Cập nhật: 17 giờ 08 ngày 25/12/2026, giờ Việt Nam.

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

Trọn bộ trên WebKit, bài mới với `pw.cham-tay` và `pw.slow`, làm hỏng thử trong bản chép riêng, bấm thử ở 360, 390, 430 và 390 × 664, rồi viết báo cáo, ảnh, `TASKS.md`.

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

## Kết quả lệnh gần nhất

`npm run check` xanh, 851 test. Trọn bộ e2e trên Chrome: 279 trên 279, không bài nào phải chạy lại (9,3 phút), trước khi thêm ba bài sau cùng.
