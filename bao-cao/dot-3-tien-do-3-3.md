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
- Việc 2: `exportBackup(onProgress?, partLimit = PART_LIMIT)` trong `src/data/backup.ts`:
  - Bọc trong `withRevive`, lấy mã cảnh bằng `db.scenes.toCollection().primaryKeys()`, bỏ mã `isSample`, đọc từng cảnh một bằng `db.scenes.get(id)` (không `toArray` cả bảng).
  - Ảnh gốc lấy từ dạng `{ bytes, type }` trong kho, ghi vào zip ở `images/<mã cảnh>/<mã ảnh>.<đuôi>` (`image/jpeg` → `jpg`, `image/png` → `png`, `image/webp` → `webp`, còn lại → `bin`), thay `blob` trong `data.json` bằng `file` và `type` khớp `backupSchema`.
  - Ảnh lưu riêng (`images`): ảnh đã chụp mà cảnh dùng (`resultImageId`) và ảnh bìa dáng riêng (`coverImageId`), ghi ở `images/luu/<mã>.<đuôi>` và `images/luu/<mã>-nho.<đuôi>` (bỏ qua ảnh đã có `deletedAt`).
  - Đọc `customPoses` và `poseStates` cả bảng; không đọc `localStorage`, không đọc bảng `cards`.
  - Mọi mục trong zip (kể cả `data.json`) nén kiểu `STORE`; xuất bằng `generateAsync({ type: 'uint8array', compression: 'STORE' })` rồi `new File([new Uint8Array(bytes)], backupName(now), { type: 'application/zip' })`.
  - Thêm 5 bài thử `exportBackup` trong `tests/backup.test.ts` (viết trước, đỏ vì `exportBackup is not a function`, sau khi viết mã thì xanh).

## Đang dở

- Chưa có.

## Bước tiếp theo

- Việc 3 của phiếu 3-3 (chia nhiều phần theo `partLimit` và/hoặc nhập sao lưu).

## Kết quả lệnh gần nhất

Chạy trên máy Linux (bash), chưa chạy trên Windows PowerShell (`npx.cmd`/`npm.cmd`):

- `npm ci`: cài lại gói từ `package-lock.json` thành công (434 gói).
- `npx vitest run tests/backup.test.ts` (lần đầu, trước khi có `exportBackup`): đỏ đúng lý do `TypeError: exportBackup is not a function` (`5 failed | 13 passed`).
- `npx vitest run tests/backup.test.ts` (sau khi viết `exportBackup`): `1 passed (1)`, `18 passed (18)`.
- `npm run check` (`tsc --noEmit && vitest run && vite build`): xanh, `46 passed (46)`, `1064 passed (1064)`, `built in 507ms`.

## Ghi chú

- `pickNewer`: nếu `incoming.updatedAt` hỏng (`NaN`) thì trả `'keep'`. Trường hợp `local.updatedAt` hỏng (`NaN`) hiện so `next > NaN` ra `false` nên cũng trả `'keep'`.
- `groupBySize`: khi `first` lớn và món đầu cộng `first` vượt `limit`, nhóm đầu giữ mảng rỗng `[]` để dành chỗ cho phần đã chiếm sẵn (`customPoses`), món đầu sang nhóm hai.
- `sceneSchema.shots` dùng `z.array(z.unknown())` để kiểm là mảng và giữ nguyên mọi trường bên trong từng chỗ đứng.
- `exportBackup` việc 2 để `partLimit` trong chữ ký (`void partLimit`), chưa chia nhiều phần.
- `data.json` không gán kiểu `: BackupData` trực tiếp vì `z.looseObject` đòi chữ ký chỉ số `[x: string]: unknown` mà `CustomPose`/`PoseState` không có; định dạng vẫn được kiểm qua `backupSchema.safeParse` trong bài thử.
- `onProgress` gọi `(0, total)` trước vòng lặp rồi `(i + 1, total)` sau mỗi cảnh, nên luôn tăng dần và kết thúc ở `(total, total)` kể cả khi `total === 0`.
- Ảnh lưu riêng có `deletedAt` hiện bị bỏ qua khi xuất để khớp với `getImage` trong `src/data/db.ts`.

