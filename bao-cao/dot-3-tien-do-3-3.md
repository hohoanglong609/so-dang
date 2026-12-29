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
- Việc 4: `readBackup(file: Blob)` và kiểu `ReadData` (`ReadPhoto`, `ReadScene`, `ReadImage`) trong `src/data/backup.ts` (chỉ đọc và kiểm, không ghi vào kho):
  - `JSZip.loadAsync(await file.arrayBuffer())`; lỗi zip, thiếu `data.json` (hoặc là thư mục), JSON hỏng, `backupSchema` không qua, `app !== APP` hoặc `version !== VERSION` đều trả `{ ok: false, reason: NOT_BACKUP }`.
  - Đổi ảnh cảnh (`photos[].blob`) và ảnh lưu riêng (`blob`, `thumb`) thành `Blob` đúng byte và `type`; mục ảnh thiếu trong zip trả `new Blob([], { type: 'image/jpeg' })`.
  - Trong `scene.shots`, chỗ có `edit` là object (khác `null`/`undefined`) mà `!isFigure(edit.figure, scene.people)` thì bỏ `edit`; `edit: null` giữ nguyên `null`. Dáng riêng có `figure` mà `!isFigure(figure)` thì bỏ `figure`.
  - Bỏ cảnh có `isSample(scene.id)`.
  - Thêm 8 bài thử `readBackup` trong `tests/backup.test.ts` (viết trước, giữ nguyên 24 bài cũ).

## Đang dở

- Chưa có.

## Bước tiếp theo

- Việc 5a của phiếu 3-3.

## Kết quả lệnh gần nhất

Chạy trên máy Linux (bash), chưa chạy trên Windows PowerShell (`npx.cmd`/`npm.cmd`):

- `npm ci`: cài lại gói từ `package-lock.json` thành công (434 gói).
- `npx vitest run tests/backup.test.ts` (lượt đỏ trước khi viết `readBackup`): `8 failed | 24 passed (32)` — cả 8 bài mới đỏ đúng lý do `TypeError: readBackup is not a function`.
- `npm run check` (lần đầu sau khi viết `readBackup`): lỗi kiểu TS2345 ở `tests/backup.test.ts(701,76)` do `Omit` trên `z.looseObject` làm mất kiểu của các trường tường minh; đã sửa bằng cách khai báo tường minh `ReadPhoto`, `ReadScene`, `ReadImage` kèm `[x: string]: unknown`.
- `npx vitest run tests/backup.test.ts` (sau khi sửa kiểu): `1 passed (1)`, `32 passed (32)`.
- `npm run check` (`tsc --noEmit && vitest run && vite build`): xanh, `46 passed (46)`, `1078 passed (1078)`, `built in 784ms`.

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
- `readBackup`: chưa lọc `edit.figure` bên trong `scene.offer.shots` (phiếu việc 4 chỉ yêu cầu `shots`); chưa bọc `try/catch` riêng quanh `entry.async('uint8array')` khi một mục ảnh có trong zip nhưng bị hỏng nội dung nén.
- `readBackup`: `ReadPhoto`, `ReadScene`, `ReadImage` khai báo tường minh từng trường kèm `[x: string]: unknown` thay vì dùng `Omit` trên `BackupData`, vì `Omit` trên kiểu có index signature của `z.looseObject` làm mọi trường bị mở rộng thành `unknown`.
- `readBackup`: `customPoses` kiểm `!isFigure(pose.figure)` không truyền `people` (theo yêu cầu việc 4) và bỏ cả `figure: null` nếu gặp.
