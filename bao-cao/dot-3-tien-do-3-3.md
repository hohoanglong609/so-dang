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
- Việc 3: chia nhiều file zip theo nhóm cảnh trọn vẹn trong `exportBackup` (`src/data/backup.ts`):
  - Lượt một: tính `poseBytes` (JSON UTF-8 của `customPoses` và `poseStates` khi không rỗng, cộng ảnh gốc và ảnh nhỏ của ảnh bìa `coverImageId`), rồi đọc từng cảnh một tính tổng byte ảnh gốc + ảnh đã chụp (`resultImageId`) + ảnh nhỏ, chỉ giữ `{ id, bytes }` và bỏ ảnh khỏi bộ nhớ ngay.
  - Gọi `groupBySize(sceneSizes, partLimit, poseBytes)`.
  - Lượt hai: dựng xong zip từng nhóm rồi mới sang nhóm sau; dáng riêng, trạng thái dáng và ảnh bìa dáng chỉ ghi vào zip đầu (`customPoses`/`poseStates` ở file 2 trở đi là `[]`). Ảnh đã chụp nằm cùng file với cảnh dùng nó.
  - 1 nhóm thì đặt tên `backupName(now)` (không có `-1`), nhiều nhóm thì đặt `backupName(now, số thứ tự từ 1)`; `part`/`parts` trong `data.json` khớp thứ tự và tổng số file.
  - `onProgress` vẫn gọi theo số cảnh đã ghi vào zip, tổng là số cảnh.
  - Thêm 6 bài thử chia phần trong `tests/backup.test.ts` (viết trước, giữ nguyên 18 bài cũ).

## Đang dở

- Chưa có.

## Bước tiếp theo

- Việc 4 của phiếu 3-3.

## Kết quả lệnh gần nhất

Chạy trên máy Linux (bash), chưa chạy trên Windows PowerShell (`npx.cmd`/`npm.cmd`):

- `npm ci`: cài lại gói từ `package-lock.json` thành công (434 gói).
- `npx vitest run tests/backup.test.ts` (lượt đỏ trước khi sửa `exportBackup`): `5 failed | 19 passed (24)` — 4 bài chia nhiều phần đỏ đúng lý do `expected 1 to be greater than or equal to 2`; bài thứ 5 đỏ do regex cũ `/-\d+\.zip$/` khớp ngày `-29.zip` (đã sửa sang `/^so-dang-\d{4}-\d{2}-\d{2}\.zip$/`).
- `npx vitest run tests/backup.test.ts` (sau khi sửa `exportBackup`): `1 passed (1)`, `24 passed (24)`.
- `npm run check` (`tsc --noEmit && vitest run && vite build`): xanh, `46 passed (46)`, `1070 passed (1070)`, `built in 750ms`.

## Ghi chú

- `pickNewer`: nếu `incoming.updatedAt` hỏng (`NaN`) thì trả `'keep'`. Trường hợp `local.updatedAt` hỏng (`NaN`) hiện so `next > NaN` ra `false` nên cũng trả `'keep'`.
- `groupBySize`: khi `first` lớn và món đầu cộng `first` vượt `limit`, nhóm đầu giữ mảng rỗng `[]` để dành chỗ cho phần đã chiếm sẵn (`customPoses`), món đầu sang nhóm hai.
- `sceneSchema.shots` dùng `z.array(z.unknown())` để kiểm là mảng và giữ nguyên mọi trường bên trong từng chỗ đứng.
- `poseBytes`: chỉ cộng độ dài JSON khi `customPoses.length > 0` hoặc `poseStates.length > 0` (tránh `"[]"` tạo 4 byte khiến kho chỉ có 1 cảnh quá cỡ và không có dáng riêng bị tách thành `[[], [cảnh]]`).
- Chưa rõ: nếu kho có `customPoses`/`poseStates` (nên `poseBytes > 0`) và chỉ 1 cảnh lớn hơn `partLimit`, `groupBySize` sẽ tách thành 2 file (file 1 chỉ có phần dáng, file 2 có cảnh) theo đúng hợp đồng hiện có của `groupBySize`.
- Ảnh đã chụp (`resultImageId`) được gom theo `Set` trong từng cảnh ở lượt một và từng zip ở lượt hai để không trùng mục trong cùng một file; nếu hai cảnh ở hai file khác nhau dùng chung một `resultImageId` thì mỗi file đều có bản ảnh của nó để nhập file nào trước cũng được.
- `data.json` không gán kiểu `: BackupData` trực tiếp vì `z.looseObject` đòi chữ ký chỉ số `[x: string]: unknown` mà `CustomPose`/`PoseState` không có; định dạng vẫn được kiểm qua `backupSchema.safeParse` trong bài thử.
- `onProgress` gọi `(0, total)` trước vòng lặp rồi `(done, total)` sau mỗi cảnh ghi ở lượt hai, nên luôn tăng dần và kết thúc ở `(total, total)` kể cả khi `total === 0`.
- Ảnh lưu riêng có `deletedAt` hiện bị bỏ qua khi xuất để khớp với `getImage` trong `src/data/db.ts`.
