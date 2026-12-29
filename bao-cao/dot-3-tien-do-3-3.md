# Tiến độ phiếu 3-3

Nhánh `phieu/3-3`, tách từ `origin/main` (`a5ae5b0` "Phiếu 3-1: so ảnh vừa chụp với mẫu (#20)"), **chưa có phiếu 3-2**.

## Đã xong

- Việc 1: khung file sao lưu và các hàm thuần trong `src/data/backup.ts` (không import React, chưa đụng kho dữ liệu và chưa đụng zip):
  - Hằng số `APP`, `VERSION`, `PART_LIMIT`, `NOT_BACKUP`.
  - `FileRef`, `backupName(day, part?)`.
  - `backupSchema` (zod v4 `z.looseObject` để giữ trường lạ) và `BackupData`.
  - `groupBySize(items, limit, first = 0)`.
  - `MergeChoice` và `pickNewer(local, incoming)`.
- Bài thử `tests/backup.test.ts`: viết trước (đỏ vì thiếu module `../src/data/backup`), sau đó viết mã để xanh. Đủ 5 nhóm theo yêu cầu (13 bài thử).

## Đang dở

- Chưa có.

## Bước tiếp theo

- Việc 2 của phiếu 3-3 (việc tiếp theo Long giao: đọc/ghi kho và đóng/mở zip).

## Kết quả lệnh gần nhất

Chạy trên máy Linux (bash), chưa chạy trên Windows PowerShell (`npx.cmd`/`npm.cmd`):

- `npm ci`: cài lại gói từ `package-lock.json` thành công (434 gói).
- `npx vitest run tests/backup.test.ts` (lần đầu, trước khi có `backup.ts`): đỏ đúng lý do `Cannot find module '../src/data/backup'`.
- `npx vitest run tests/backup.test.ts` (sau khi viết `backup.ts`): `1 passed (1)`, `13 passed (13)`.
- `npm run check` (`tsc --noEmit && vitest run && vite build`): xanh, `46 passed (46)`, `1059 passed (1059)`, `built in 781ms`.

## Ghi chú

- `pickNewer`: nếu `incoming.updatedAt` hỏng (`NaN`) thì trả `'keep'`. Trường hợp `local.updatedAt` hỏng (`NaN`) hiện so `next > NaN` ra `false` nên cũng trả `'keep'`.
- `groupBySize`: khi `first` lớn và món đầu cộng `first` vượt `limit`, nhóm đầu giữ mảng rỗng `[]` để dành chỗ cho phần đã chiếm sẵn (`customPoses`), món đầu sang nhóm hai.
- `sceneSchema.shots` dùng `z.array(z.unknown())` để kiểm là mảng và giữ nguyên mọi trường bên trong từng chỗ đứng.
