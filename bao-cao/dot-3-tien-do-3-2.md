# Tiến độ phiếu 3-2

Nhánh `phieu/3-2`, tách từ nhánh chính (`a5ae5b0`).

## Đã xong

- Việc 1: thêm `src/core/guide-sheet.ts` (không import React, không đụng `document` hay `canvas`) gồm các hằng `SHEET_WIDTH`, `PAD`, `GAP`, `COL`, `TEXT_PAD`, `TEXT_WIDTH`, `PICTURE`, `TITLE`, `NOTE`, `MAX_PIXELS`, kiểu `Measure` và hàm `wrapText`.
- Thêm `tests/guide-sheet.test.ts` (7 bài thử: chữ rỗng/toàn dấu cách, câu ngắn, bỏ dấu cách thừa, câu dài 200+ ký tự, chữ dài 60 ký tự cắt theo ký tự, không mất chữ tiếng Việt có dấu, cỡ chữ tối thiểu `TITLE.size >= 34` và `NOTE.size >= 28`). Đã xem đỏ trước khi viết mã rồi xanh sau khi viết mã.
- Việc 2: thêm `import type { LessonStep } from '../ve'`, `export interface SheetCell` và `export function layoutSheet` vào `src/core/guide-sheet.ts` (hai cột, `x` là `40` hoặc `552`, `y` tính từ `0` theo ô cao nhất hàng trước + `GAP`, chưa gồm đầu tờ và bảng cuối tờ).
- Thêm 6 bài thử `layoutSheet` vào `tests/guide-sheet.test.ts`: mảng rỗng, bài dài nhất trong 32 dáng (`ba-nguoi-buoc-toi`, 6 bước, `height = 2522`), chỗ có chiều sâu (`depthScene.shots[0]`, `dung-tay-dut-tui` / `nen_xa`, 6 bước, `height = 2484`), dáng 3 người (`ba-nguoi-ngoi-so-le`, 6 bước, `height = 2446`), cả 32 dáng không ô nào quá `TEXT_WIDTH`, thước giả rộng hơn 20% vẫn không mất chữ và không ô nào quá `TEXT_WIDTH`. Đã xem đỏ trước khi viết mã rồi xanh sau khi viết mã.
- Việc 3: thêm `export interface SheetPlan` và `export function planSheet` vào `src/core/guide-sheet.ts` (không sửa `layoutSheet`). Tính ô ảnh tổng quát trên cùng (rộng `1000`, cao tỉ lệ nhưng không quá `1333`), dòng `"Đứng lại chỗ đã chụp tấm N"`, dịch `y` các ô bước, xếp bảng `facts` cuối tờ và ném `Error('Tờ hướng dẫn quá dài')` khi `SHEET_WIDTH * height >= MAX_PIXELS`.
- Thêm 7 bài thử `planSheet` vào `tests/guide-sheet.test.ts`: `top` 1650×2200 và 2200×1650, không có `top`, 3 bài khó (dài nhất, chiều sâu, 3 người) không chồng ô / nằm đúng dưới `topLine` / `facts` dưới ô cuối / `height` lớn hơn đáy dòng `facts` cuối, cả 32 dáng có `top` + 3 dòng `facts` 120 ký tự đều dưới `MAX_PIXELS`, `facts` rỗng, chữ `topLine` với `number = 2`, và ném lỗi khi vượt `MAX_PIXELS`. Đã xem đỏ trước khi viết mã rồi xanh sau khi viết mã.
- Chiều cao bài dài nhất (`ba-nguoi-buoc-toi`) khi có `top` 1650×2200: `4035` (không `facts`), `4167` (với `shootFacts`), `4449` (với 3 dòng `facts` dài 120 ký tự, `4.804.920` điểm ảnh < `16.777.216`).

## Đang dở

- Không có phần dở trong việc 3.

## Bước tiếp theo

- Việc 4: vẽ tờ hướng dẫn thật lên canvas và giao diện xem trước / gửi (`GuideSheet.tsx`).

## Kết quả lệnh gần nhất

Chạy trên Linux bash (dùng `npx`/`npm` thay cho `npx.cmd`/`npm.cmd` trên PowerShell):

- `npx vitest run tests/guide-sheet.test.ts` (việc 3, lượt đỏ trước khi có mã): 7 bài mới lỗi đúng vì `planSheet is not a function`, 13 bài cũ xanh.
- `npx vitest run tests/guide-sheet.test.ts` (việc 3, lượt xanh): 1 file / 20 bài thử đạt.
- `npm run check` (`tsc --noEmit && vitest run && vite build`): xanh, 46 file / 1066 bài thử đạt, build xong trong 560ms.
- Chưa chạy `npm run e2e` (chưa làm giao diện).
