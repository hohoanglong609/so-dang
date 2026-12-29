# Tiến độ phiếu 3-2

Nhánh `phieu/3-2`, tách từ nhánh chính (`a5ae5b0`).

## Đã xong

- Việc 1: thêm `src/core/guide-sheet.ts` (không import React, không đụng `document` hay `canvas`) gồm các hằng `SHEET_WIDTH`, `PAD`, `GAP`, `COL`, `TEXT_PAD`, `TEXT_WIDTH`, `PICTURE`, `TITLE`, `NOTE`, `MAX_PIXELS`, kiểu `Measure` và hàm `wrapText`.
- Thêm `tests/guide-sheet.test.ts` (7 bài thử: chữ rỗng/toàn dấu cách, câu ngắn, bỏ dấu cách thừa, câu dài 200+ ký tự, chữ dài 60 ký tự cắt theo ký tự, không mất chữ tiếng Việt có dấu, cỡ chữ tối thiểu `TITLE.size >= 34` và `NOTE.size >= 28`). Đã xem đỏ trước khi viết mã rồi xanh sau khi viết mã.

## Đang dở

- Không có phần dở trong việc 1. Còn 8 việc nhỏ tiếp theo của phiếu 3-2.

## Bước tiếp theo

- Việc 2: viết tiếp phần tính bố cục tờ (`layoutSheet`, `SheetCell`) trong `src/core/guide-sheet.ts` và bài thử tương ứng trong `tests/guide-sheet.test.ts` (bài dài nhất trong 32 dáng, chỗ có chiều sâu, dáng 3 người, không ô nào cắt chữ, tổng điểm ảnh dưới `MAX_PIXELS`).

## Kết quả lệnh gần nhất

Chạy trên Linux bash (dùng `npx`/`npm` thay cho `npx.cmd`/`npm.cmd` trên PowerShell):

- `npx vitest run tests/guide-sheet.test.ts` (lượt đỏ trước khi có mã): lỗi đúng vì thiếu `../src/core/guide-sheet`.
- `npx vitest run tests/guide-sheet.test.ts`: xanh, 1 file / 7 bài thử đạt.
- `npm run check` (`tsc --noEmit && vitest run && vite build`): xanh, 46 file / 1053 bài thử đạt, build xong trong 449ms.
- Chưa chạy `npm run e2e` (chưa làm giao diện).
