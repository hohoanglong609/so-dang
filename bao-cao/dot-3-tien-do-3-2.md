# Tiến độ phiếu 3-2

Nhánh `phieu/3-2`, tách từ nhánh chính (`a5ae5b0`).

## Đã xong

- Việc 1: thêm `src/core/guide-sheet.ts` (không import React, không đụng `document` hay `canvas`) gồm các hằng `SHEET_WIDTH`, `PAD`, `GAP`, `COL`, `TEXT_PAD`, `TEXT_WIDTH`, `PICTURE`, `TITLE`, `NOTE`, `MAX_PIXELS`, kiểu `Measure` và hàm `wrapText`.
- Thêm `tests/guide-sheet.test.ts` (7 bài thử: chữ rỗng/toàn dấu cách, câu ngắn, bỏ dấu cách thừa, câu dài 200+ ký tự, chữ dài 60 ký tự cắt theo ký tự, không mất chữ tiếng Việt có dấu, cỡ chữ tối thiểu `TITLE.size >= 34` và `NOTE.size >= 28`). Đã xem đỏ trước khi viết mã rồi xanh sau khi viết mã.
- Việc 2: thêm `import type { LessonStep } from '../ve'`, `export interface SheetCell` và `export function layoutSheet` vào `src/core/guide-sheet.ts` (hai cột, `x` là `40` hoặc `552`, `y` tính từ `0` theo ô cao nhất hàng trước + `GAP`, chưa gồm đầu tờ và bảng cuối tờ).
- Thêm 6 bài thử `layoutSheet` vào `tests/guide-sheet.test.ts`: mảng rỗng, bài dài nhất trong 32 dáng (`ba-nguoi-buoc-toi`, 6 bước, `height = 2522`), chỗ có chiều sâu (`depthScene.shots[0]`, `dung-tay-dut-tui` / `nen_xa`, 6 bước, `height = 2484`), dáng 3 người (`ba-nguoi-ngoi-so-le`, 6 bước, `height = 2446`), cả 32 dáng không ô nào quá `TEXT_WIDTH`, thước giả rộng hơn 20% vẫn không mất chữ và không ô nào quá `TEXT_WIDTH`. Đã xem đỏ trước khi viết mã rồi xanh sau khi viết mã.

## Đang dở

- Không có phần dở trong việc 2.

## Bước tiếp theo

- Việc 3: vẽ đầu tờ và bảng cuối tờ (và dựng từng ô của tờ hướng dẫn) trên nền `layoutSheet`.

## Kết quả lệnh gần nhất

Chạy trên Linux bash (dùng `npx`/`npm` thay cho `npx.cmd`/`npm.cmd` trên PowerShell):

- `npx vitest run tests/guide-sheet.test.ts` (việc 2, lượt đỏ trước khi có mã): 6 bài mới lỗi đúng vì `layoutSheet is not a function`, 7 bài việc 1 xanh.
- `npx vitest run tests/guide-sheet.test.ts` (việc 2, lượt xanh): 1 file / 13 bài thử đạt.
- `npm run check` (`tsc --noEmit && vitest run && vite build`): xanh, 46 file / 1059 bài thử đạt, build xong trong 515ms.
- Chưa chạy `npm run e2e` (chưa làm giao diện).
