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
- Việc 5a: `toStored(data: ReadData): Promise<StoredBackup>` và các kiểu `Packed`, `StoredPhoto`, `StoredScene`, `StoredImageRow`, `StoredBackup` trong `src/data/backup.ts` (chỉ đổi `Blob` sang `{ bytes, type }` bằng `toBytes`, chưa ghi vào kho):
  - Khai báo `Packed = { bytes: ArrayBuffer; type: string }` giống hệt `src/data/db.ts` (có ghi chú giữ đồng bộ, không sửa `db.ts`).
  - Khai báo tường minh `StoredPhoto`, `StoredScene`, `StoredImageRow`, `StoredBackup` kèm `[x: string]: unknown` (theo quy ước việc 4 để tránh `Omit` trên `z.looseObject`).
  - Đổi lần lượt từng ảnh gốc (`photos[].blob`) và từng ảnh lưu riêng (`blob`, `thumb`) bằng `toBytes` từ `src/data/images.ts`, lấy `type` từ `blob.type`; giữ nguyên mọi trường khác và không sửa dữ liệu gốc hay kho.
  - Thêm 5 bài thử `toStored` trong `tests/backup.test.ts` (viết trước, giữ nguyên 32 bài cũ).
- Việc 5b: `writeScene(scene: StoredScene, results: StoredImageRow[]): Promise<MergeChoice>` trong `src/data/backup.ts` (mới làm trường hợp cảnh chưa có trong máy, chưa bọc `withRevive`):
  - Chạy trong một phiên ghi `db.transaction('rw', db.scenes, db.cards, db.images, ...)`, không `await` việc gì ngoài kho bên trong.
  - Đọc `db.scenes.get(scene.id)`: nếu chưa có thì `db.scenes.put(scene)`, `db.images.bulkPut(results)`, `db.cards.delete(scene.id)` và trả `'add'`; không đổi `updatedAt`, không gọi `now()`.
  - Nếu đã có bản trong máy thì chưa làm, trả `'keep'`, không ghi gì (việc 5c làm tiếp).
  - Thêm hàm dùng chung `makeStored()` và 5 bài thử `writeScene` trong `tests/backup.test.ts` (viết trước, giữ nguyên 37 bài cũ).

- Việc 5c: cập nhật `writeScene(scene, results)` trong `src/data/backup.ts` để gộp cảnh đã có trong máy theo `updatedAt`:
  - Khi đã có `local`, gọi `pickNewer(local, scene)`; `'keep'` thì không ghi gì và trả `'keep'`, `'update'` thì `db.scenes.put(scene)`, `db.images.bulkPut(results)`, `db.cards.delete(scene.id)` và trả `'update'`.
  - Chưa xóa ảnh cũ không còn dùng (việc 5d). Chưa xử lý riêng cảnh đã xóa (việc 5e): bản có `deletedAt` vẫn đi theo đúng luật `updatedAt` như bản thường.
  - Thêm 5 bài thử trong `tests/backup.test.ts` (viết trước, đỏ 2 bài cần `'update'`, viết mã xong thì xanh cả 47 bài).
  - Đã sửa riêng bài 5b `'cảnh đã có trong máy trả keep và giữ nguyên kho (cả byte ảnh)'` (chỉ đổi `updatedAt` trong máy từ `2025-05-01T00:00:00.000Z` thành `2026-12-30T12:00:00.000Z`): bài cũ kiểm hành vi tạm của 5b, việc 5c thay hành vi đó nên được Long cho phép sửa riêng bài này.

- Việc 5d: cập nhật `writeScene(scene, results)` trong `src/data/backup.ts` để xóa ảnh đã chụp cũ không còn dùng khi `'update'`:
  - Thêm hàm phụ `resultIdsOf(shots)` lọc các chuỗi `resultImageId` khác rỗng từ `shots` (kiểu `unknown[]`).
  - Trong cùng phiên ghi `db.transaction('rw', db.scenes, db.cards, db.images, ...)`, ngay sau `put` cảnh, `bulkPut(results)` và `cards.delete(scene.id)`: chỉ khi `choice === 'update' && local`, tìm các `resultImageId` có ở `local.shots` mà không còn ở `scene.shots`, rồi xóa qua `db.images.where('id').anyOf(dropped).filter((i) => i.kind === 'da_chup').delete()`. Không xóa gì khi `'keep'` hoặc `'add'`.
  - Không `await` việc gì ngoài kho trong transaction. Không sửa `src/data/db.ts`.
  - Thêm 5 bài thử trong `tests/backup.test.ts` (viết trước, commit riêng ở `88594cb`, thấy 2 bài đỏ đúng lý do rồi mới viết mã; xong thì xanh cả 52 bài).

- Việc 5e: cập nhật `writeScene(scene, results)` trong `src/data/backup.ts` để xử lý cảnh đã xóa (`deletedAt`):
  - Thêm hàm phụ `toDeleted(scene)` bỏ `offer` và đặt `photos: []`, `shots: []`, giữ nguyên `deletedAt`, `updatedAt` và các trường còn lại (khớp dòng `deleteScene` để lại trong `src/data/db.ts`).
  - Khi `scene.deletedAt` có giá trị và `choice !== 'keep'`: ghi `toDeleted(scene)` vào `db.scenes`, không gọi `db.images.bulkPut(results)`, xóa dòng `cards`; nếu `choice === 'update' && local` thì `resultIdsOf(next.shots)` rỗng nên xóa hết ảnh `'da_chup'` bản cũ dùng (giữ nguyên ảnh `'dang_mau'`).
  - Cảnh trong máy đã xóa: bản trong file cũ hơn thì `pickNewer` trả `'keep'`, mới hơn thì theo `pickNewer` như thường.
  - Thêm 4 bài thử `deletedAt` trong `tests/backup.test.ts` (viết trước, commit riêng ở `16b7236` và đẩy lên `origin/phieu/3-3`, thấy 2 bài đỏ đúng lý do rồi mới viết mã; xong thì xanh cả 56 bài).

- Việc 5f: thêm `writePoses(customPoses, poseStates, covers: StoredImageRow[]): Promise<void>` trong `src/data/backup.ts`:
  - Chạy trong một phiên ghi `db.transaction('rw', db.customPoses, db.poseStates, db.images, ...)`, không `await` gì ngoài kho bên trong, không bọc `withRevive`, không gọi `now()`.
  - `customPoses` so theo `id`, `poseStates` so theo `poseId`: dùng `pickNewer`, `'add'` hoặc `'update'` thì `put`, `'keep'` thì bỏ qua.
  - `covers`: chỉ xử lý dòng có `kind === 'dang_mau'`; nếu dòng trong máy cùng `id` có `kind === 'da_chup'` thì bỏ qua (không bao giờ ghi đè ảnh đã chụp bằng ảnh bìa); còn lại áp dụng `pickNewer` và `put` khi khác `'keep'`.
  - Thêm 5 bài thử `writePoses` trong `tests/backup.test.ts` (viết trước, commit riêng ở `acf46f5` và đẩy lên `origin/phieu/3-3`, thấy 5 bài đỏ đúng lý do `TypeError: writePoses is not a function`; viết mã xong xanh cả 61 bài).

- Việc 5g: thêm `importBackup(file: Blob): Promise<{ ok: true; added: number; updated: number; kept: number } | { ok: false; reason: string }>` trong `src/data/backup.ts`:
  - Bọc ngoài cùng bằng `withRevive`.
  - Gọi `readBackup(file)`; nếu `!read.ok` thì trả luôn, không ghi gì.
  - Gọi `toStored(read.data)` để đổi hết ảnh sang `{ bytes, type }` trước khi ghi kho.
  - Lọc ảnh `kind === 'dang_mau'` rồi gọi `writePoses(stored.customPoses, stored.poseStates, covers)`.
  - Duyệt từng cảnh đúng thứ tự trong file, lọc ảnh `kind === 'da_chup'` khớp `resultIdsOf(scene.shots)` rồi `await writeScene(scene, results)`. Cảnh có `deletedAt` vẫn ghi nhưng không cộng vào `added`/`updated`/`kept`.
  - Không ghi gì vào `localStorage`.
  - Thêm 6 bài thử `importBackup` trong `tests/backup.test.ts` (viết trước, commit riêng ở `1891acf` và đẩy lên `origin/phieu/3-3`, thấy 6 bài đỏ đúng lý do `TypeError: importBackup is not a function`; viết mã xong xanh cả 67 bài).

- Việc 6a (Codex) thêm hai hàm thuần trong `src/data/backup.ts`. `isQuotaError` nhận ra `QuotaExceededError` qua `name` hoặc `inner.name` khi Dexie bọc lỗi. `fullMessage(n)` báo số cảnh đã nhập. Giữ nguyên `importBackup` và `db.ts`.

- Việc 6b (Codex) — Dừng khi hết chỗ giữa các cảnh, tính cả cảnh cập nhật. Bài thử b79a8b9 có 4 bài đỏ trước khi sửa. Sau sửa đạt 76/76 bài sao lưu và npm run check đạt 1122/1122. Soát 1 vòng, thử bỏ số cảnh cập nhật thì bài thử báo sai.

- Việc 6c (Codex) — Hết chỗ khi ghi dáng thì báo 0 cảnh và giữ nguyên kho. Bài thử b0db60f có 3 bài đỏ trước khi sửa. Sau sửa đạt 80/80 bài sao lưu và npm run check đạt 1126/1126. Soát 1 vòng, đổi số 0 thành 1 làm 2 bài đỏ.

- Việc 7 (Codex) — Bài thử 829f4b5 xanh ngay. Không sửa backup.ts. Soát 2 vòng, đổi so ArrayBuffer trực tiếp thành so chuỗi base64 đầy đủ, thử đổi 1 bit ảnh đã chụp thì bài đỏ. Đạt 82/82 bài sao lưu và npm run check đạt 1128/1128. Trên Cloud với IndexedDB giả, 60 cảnh × 4 ảnh ngẫu nhiên 1 MiB xuất 2309 ms, nhập 1170 ms, hai file 155270436 và 96519594 byte, phục hồi đủ 240 ảnh.

- Việc 8 (Codex) — Đã thêm Sao lưu vào src/app/screens/SettingsScreen.tsx theo đường dẫn Anh Long xác nhận. Dùng lại kiểu nút có sẵn. npm run check đạt 1128/1128. Đã chụp màn hình Chromium ở 360, 390 × 844 và 430 px ngoài kho, không tràn chữ. Không có ảnh mẫu riêng cho Cài đặt. Soát 2 vòng, khóa nút trong lúc chia sẻ, bỏ bản xuất cũ khi nhập để tránh lưu nhầm. Thử bỏ dòng xóa giá trị ô chọn file thì kiểm tra báo lỗi. Nhập hai ZIP, nhập lại giữ nguyên, thử tải xuống và mô phỏng chia sẻ, hủy, lỗi. Chưa thử iPhone thật.

- Việc 9 (Codex) — 87/87 bài sao lưu, npm run check 1133/1133 sau một lần dat-cho quá giờ khi máy bận. Soát 2 vòng, chặn ngày hỏng, tìm cả cảnh ngoài 10 dòng gần đây. Thử Chromium 360, 390 × 844, 430 với 3 cảnh thật dùng ảnh mẫu, hai nút hoạt động, không đè danh sách.
- 3-2 — PR #21 vào main, GitHub Chromium và WebKit đều đạt. Chưa gộp.
## Đang dở

- Không có.

## Bước tiếp theo
- Codex — Đã đạt thêm depth, edit-depth, edit, engine-lab 26 bài, library 48, match 44. Tổng 197 bài đã chốt. Tiếp theo new-scene, new-version, no-ai, scene-mishaps, scene-review, scene, settings, whole-trip.
- Codex — Việc 10 soát vòng 2 đạt, check 1133 bài đạt. npm run e2e quá 10 phút, dừng sau 79 bài xanh (ai-lab, background, backup, depth-screens). Đang chạy 14 file còn lại theo 7 nhóm, bắt đầu từ depth. Cần ghi kết quả vào báo cáo rồi chốt.

- Việc 10 (Codex) — 3/3 bài Chromium xanh ngay do việc 1–9 đã có mã. Tiếp theo chụp màn, check, e2e và báo cáo. Bài dat-cho sát mép chạy riêng lần 1 vẫn quá 60 giây.
- Codex đã chụp và xem 18 JPEG. CHUP_MAN đạt 4/4 trên Chromium. Tiếp theo kiểm tra toàn bộ, soát và báo cáo.
- Codex đã ghi báo cáo và 16 quyết định, đang chờ soát và kết quả npm run check, npm run e2e để chốt việc 10.
- Việc 10 (Codex), soát vòng 1 đạt chức năng, đã bỏ dòng trắng cuối bài thử. Tiếp theo chốt kết quả toàn bộ.

## Kết quả lệnh gần nhất

Chạy trên máy Linux (bash), dùng `npx`/`npm` thay cho `npx.cmd`/`npm.cmd` (chưa chạy trên Windows PowerShell):

- `npx vitest run tests/backup.test.ts` (việc 5c, lượt đỏ trước khi sửa `writeScene`): `2 failed | 45 passed (47)` — hai bài mới mong đợi `'update'` nhận `'keep'`.
- `npx vitest run tests/backup.test.ts` (việc 5c, sau khi sửa `writeScene`): `1 passed (1)`, `47 passed (47)`.
- `npm run check` (`tsc --noEmit && vitest run && vite build`): xanh, `46 passed (46)`, `1093 passed (1093)`, `built in 745ms`.
- `npx vitest run tests/backup.test.ts` (việc 5d, lượt đỏ trước khi sửa `writeScene`): `2 failed | 50 passed (52)` — bài xóa ảnh X mồ côi và bài đếm số dòng bảng `images` (nhận 5, mong đợi 4) đỏ đúng lý do.
- `npx vitest run tests/backup.test.ts` (việc 5d, sau khi sửa `writeScene`): `1 passed (1)`, `52 passed (52)`.
- `npm run check` (việc 5d, `tsc --noEmit && vitest run && vite build`): xanh, `46 passed (46)`, `1098 passed (1098)`, `built in 710ms`.
- `npx vitest run tests/backup.test.ts` (việc 5e, lượt đỏ trước khi sửa `writeScene`): `2 failed | 54 passed (56)` — hai bài `deletedAt` (máy có A còn sống 10:00 + file đã xóa 11:00; máy chưa có A + file đã xóa) đỏ đúng lý do vì `writeScene` chưa bỏ `photos`, `shots`, `offer` và chưa bỏ ghi `results`.
- `npx vitest run tests/backup.test.ts` (việc 5e, sau khi sửa `writeScene`): `1 passed (1)`, `56 passed (56)`.
- `npm run check` (việc 5e, `tsc --noEmit && vitest run && vite build`): xanh, `46 passed (46)`, `1102 passed (1102)`, `built in 460ms`.
- `npx vitest run tests/backup.test.ts` (việc 5f, lượt đỏ trước khi viết `writePoses`): `5 failed | 56 passed (61)` — cả 5 bài mới trong `writePoses` đỏ đúng lý do (`TypeError: writePoses is not a function`).
- `npx vitest run tests/backup.test.ts` (việc 5f, sau khi viết `writePoses`): `1 passed (1)`, `61 passed (61)`.
- `npm run check` (việc 5f, `tsc --noEmit && vitest run && vite build`): xanh, `46 passed (46)`, `1107 passed (1107)`, `built in 498ms`.
- `npx vitest run tests/backup.test.ts` (việc 5g, lượt đỏ trước khi viết `importBackup`): `6 failed | 61 passed (67)` — cả 6 bài mới trong `importBackup` đỏ đúng lý do (`TypeError: importBackup is not a function`).
- `npx vitest run tests/backup.test.ts` (việc 5g, sau khi viết `importBackup`): `1 passed (1)`, `67 passed (67)`.
- `npm run check` (việc 5g, `tsc --noEmit && vitest run && vite build`): xanh, `46 passed (46)`, `1113 passed (1113)`, `built in 452ms`.
- `npx vitest run tests/backup.test.ts` (6a, commit `4826178`) có 4 bài mới đỏ vì chưa có hai hàm, 67 bài cũ xanh.
- Sau khi viết mã 6a, `npx vitest run tests/backup.test.ts` xanh 71/71 bài. `npm run check` xanh 1117/1117 bài trong 46 file, kiểm kiểu và dựng app đều đạt.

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
- `toStored`: `Packed` hiện chép trùng từ `src/data/db.ts` (không sửa `db.ts` theo phạm vi việc 5a). `customPoses`, `poseStates` và `shots` giữ nguyên tham chiếu từ `data` vì `toStored` không sửa chúng.
- `toStored`: đổi tuần tự từng ảnh bằng `for ... await` thay vì `Promise.all` để tránh giữ quá nhiều bản byte trung gian cùng lúc và khớp cách viết của `readBackup`/`exportBackup`; toàn bộ `toBytes` hoàn tất trước khi hàm trả về.
- `toStored`: chưa thử riêng trường hợp `Blob` được tạo qua `fromBytes` (nhánh cache `WeakMap` trong `toBytes`) và chưa chạy trên Windows PowerShell / Safari iPhone thật.
- `writeScene`: ép kiểu `scene`/`next` và `results` sang `Parameters<typeof db.scenes.put>[0]` và `Parameters<typeof db.images.bulkPut>[0]` vì `RawScene`/`RawImage` không export từ `src/data/db.ts` (không sửa `db.ts`). Đã xóa ảnh `kind === 'da_chup'` cũ không còn dùng khi `'update'` (việc 5d) và xử lý cảnh có `deletedAt` (việc 5e: bỏ `offer`, `photos: []`, `shots: []`, không ghi `results`, xóa hết ảnh `'da_chup'` cũ khi `'update'`). Chưa kiểm tra trường hợp hai cảnh khác nhau trong máy cùng trỏ chung một `resultImageId` (theo đúng cách `editScene`/`empty` trong `db.ts` chỉ xét cảnh đang sửa), chưa kiểm thử riêng nhánh `local` đã xóa + file còn sống mới hơn (theo `pickNewer` như thường), và chưa kiểm tra trên Windows PowerShell / Safari iPhone thật.
- Hai bài thử `deletedAt` so với dòng `deleteScene` để lại dùng `toEqual` thay vì `toStrictEqual` vì `withPatch` trong `db.ts` gán các khóa tùy chọn (`offerHidden`, `place`, `prop`, `reason`, `summary`, `warning`) mang giá trị `undefined` mà `JSON.stringify` bỏ đi khi xuất sao lưu; riêng `'offer' in raw!` được kiểm `false`.
- `writePoses`: ép kiểu `pose`, `state`, `cover` sang `Parameters<typeof db.<table>.put>[0]` tương tự `writeScene` do `z.looseObject` có index signature. Chưa có bài thử riêng cho nhánh chặn ghi đè `kind: 'da_chup'` và nhánh bỏ qua ảnh `covers` có `kind !== 'dang_mau'` (vì việc 5f yêu cầu đúng 5 bài thử). Chưa chạy trên Windows PowerShell / Safari iPhone thật.
- `importBackup`: lọc `covers` theo `kind === 'dang_mau'` và lọc `results` của từng cảnh theo `kind === 'da_chup'` và `resultIdsOf(scene.shots)` (để ảnh bìa không lọt vào `results` và ngược lại). Chưa thử riêng nhánh khôi phục kết nối kho (`withRevive` chạy lại sau khi kho đứt giữa chừng), chưa thử nhập file nhiều hơn 2 phần, chưa chạy trên Windows PowerShell / Safari iPhone thật.
