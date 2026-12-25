# Tiến độ phiếu 2-6

Cập nhật: 15 giờ 29 ngày 25/12/2026, giờ Việt Nam.

Nhánh `phieu/2-6`, tách từ nhánh chính sau khi 2-5 đã gộp.

## Đã xong

Việc 1: `src/data/revive.ts`, mọi hàm của `src/data/db.ts` đi qua `withRevive`, `App.tsx` gọi `watchStore`, hàng chờ ghi bù khi kho sống lại, AI đang xem thì không tải lại trang, ảnh trong bộ nhớ nhớ thêm byte (`fromBytes`, `toBytes`, `fresh` trong `src/data/images.ts`), hình nhỏ ở thư viện tự có lại. Bài thử: `tests/revive.test.ts`, `e2e/background.spec.ts`.

Việc 2: `src/data/keep.ts`, gọi sau khi tạo cảnh và lúc mở app khi đã có cảnh thật, dòng "Giữ dữ liệu lâu dài" ở Kiểm tra máy và trong báo cáo. WebKit của Playwright có API, trả lời "chưa".

## Đang dở

Không có.

## Bước tiếp theo

Việc 3 của `viec/2-6.md`: xóa cảnh là trả chỗ trống. Viết bài "cảnh còn dùng giống từng byte" trước hàm dọn.

Việc 4 nhớ gọi `hold` của `revive.ts` khi đang có ảnh đã chọn: tải lại trang là mất ảnh.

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

## Bài cũ phải đổi, kèm lý do

- `tests/data.test.ts` "cất ảnh thu nhỏ hỏng" và `e2e/new-scene.spec.ts` "máy hết chỗ lúc lưu" làm hỏng `add`. Tạo cảnh nay ghi bằng `put` theo phiếu, nên bài làm hỏng `put`.

## Kết quả lệnh gần nhất

`npm run check` xanh, 830 test. `e2e/background.spec.ts` lặp 6 lượt: Chrome 90 trên 90, WebKit của máy này 90 trên 90.
