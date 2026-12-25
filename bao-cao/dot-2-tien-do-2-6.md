# Tiến độ phiếu 2-6

Cập nhật: 15 giờ 10 ngày 25/12/2026, giờ Việt Nam.

Nhánh `phieu/2-6`, tách từ nhánh chính sau khi 2-5 đã gộp.

## Đã xong

Việc 1, phần chính: `src/data/revive.ts`, mọi hàm của `src/data/db.ts` đi qua `withRevive`, `App.tsx` gọi `watchStore`, hàng chờ ghi bù khi kho sống lại, `tests/revive.test.ts`, `e2e/background.spec.ts`.

## Đang dở

DỞ: việc 1 còn thiếu:

- giữ trang lại khi AI đang xem hoặc câu trả lời của AI chưa vào được máy;
- bài thử: cắt giữa lúc bấm, cắt hai lần liền, app nằm nền 10 phút;
- tắt tiến trình giữ kho của WebKit với bản mới, ghi số liệu vào báo cáo.

## Bước tiếp theo

Làm nốt ba gạch ở trên, rồi việc 2 của `viec/2-6.md`.

## Số đo để ghi vào báo cáo

Bản cũ, tắt tiến trình giữ kho của WebKit (bản Playwright, không phải iPhone):

- Đứt lúc đang yên, rồi dời người: không có câu đỏ, chỗ mới vào máy. Dexie tự mở lại được vì lỗi là `InvalidStateError`.
- Đứt giữa lúc ghi: câu đỏ hiện, kho giữ chỗ cũ, tải lại trang thì mất chỗ vừa dời. Sổ lỗi: `UnknownError: An internal error was encountered in the Indexed Database server`.

## Bài cũ phải đổi, kèm lý do

- `tests/data.test.ts` "cất ảnh thu nhỏ hỏng" và `e2e/new-scene.spec.ts` "máy hết chỗ lúc lưu" làm hỏng `add`. Tạo cảnh nay ghi bằng `put` theo phiếu, nên bài làm hỏng `put`.

## Kết quả lệnh gần nhất

`npm run check` xanh, 824 test. Chrome: `background` 10 trên 10, năm file `library`, `new-scene`, `scene`, `scene-mishaps`, `scene-review` 130 trên 130. WebKit của máy này: `background` 10 trên 10.
