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
- Việc 4: thêm `src/ui/draw-sheet.ts` gồm kiểu `SheetInput` và hàm `buildSheet(input, signal?)`. Đợi `fontsSoon()`, đo bằng canvas nháp `1 × 1` rồi trả bộ nhớ ngay, gọi `planSheet`, tô nền `#fff8f5`, vẽ tấm tổng quát (nếu có `top`) qua `drawSpots` trên canvas nháp kèm dòng `topLine`, vẽ từng ô bước trên canvas nháp `488 × 570` (mỗi ô kiểm `signal?.aborted` và nhường `setTimeout(0)`), vòng số bán kính `26` (bước 0 tô `#ff3b30` dấu X trắng nét `4`, bước khác tô `#a63d60`), chữ `TITLE` `#2b2328` và `NOTE` `#6b5f66`, bảng cuối có kẻ mảnh `#e9cfd7`, xuất JPEG `0.85` rồi trả bộ nhớ canvas chính. Không dùng `ctx.filter`.
- Việc 5: thêm `src/ui/GuideSheet.tsx` (màn phủ kín `role="dialog"`, `aria-label="Tờ hướng dẫn"`, chừa `var(--top)` / `var(--bottom)`, gọi `buildSheet` trong `useEffect`, hủy bằng `AbortController` và `URL.revokeObjectURL` khi đóng, tạo sẵn `File` JPEG trong state, nút `Gửi` mờ tới khi vẽ xong, nút `Đóng`, báo lỗi khi không phải `AbortError`); thêm khối `.sheet-` ở cuối `src/ui/app.css`; nối nút phụ `"Gửi bài này cho người chụp"` và `<GuideSheet>` trong `LessonView` của `src/app/screens/SceneScreen.tsx` (thêm prop `cho`, đưa `sending` vào `covered`); thêm `e2e/guide-sheet.spec.ts` (có nhánh `CHUP_MAN=1` trên chromium); xuất và xem `bao-cao/dot-3/man/3-2-to-cho-thuong.jpg` và `bao-cao/dot-3/man/3-2-xem-truoc.jpg` (chữ không tràn ô, hình đủ ở mọi ô).
- Việc 6: cập nhật `src/ui/GuideSheet.tsx` tính `canSend` một lần khi vẽ xong (bọc trong `try`), gọi thẳng `navigator.share({ files: [result.file] })` ngay trong `onClick` (không có `await` trước), giữ cờ `sending` chặn bấm đôi khi lần trước chưa xong, bỏ qua `AbortError`, lỗi khác thì đổi sang nút `"Lưu ảnh"` kèm `<p className="warn" style={{ marginBottom: 8 }}>Không mở được bảng chia sẻ. Lưu ảnh rồi gửi từ thư viện ảnh.</p>`, không gửi được thì tạo thẻ `a` có `href` object URL và `download = fileName` (không có `target`), bấm rồi bỏ thẻ. Thêm 6 bài e2e vào `e2e/guide-sheet.spec.ts` (đã xem 5/6 đỏ trước khi sửa `GuideSheet.tsx`, riêng bài `AbortError` qua do nút chưa có `onClick`), sửa bài e2e đầu tiên nhận nút `Gửi` hoặc `Lưu ảnh` vì trình duyệt thử không có chia sẻ file.
- Việc 7: nối nút phụ `"Gửi bài này cho người chụp"` và `<GuideSheet input={{ lesson, facts, top: null }} fileName={\`so-dang-${pose.id}.jpg\`} onClose={() => setSending(false)} />` trong `src/app/screens/IllustratedShoot.tsx` (`useState(false)` đặt trước `return` sớm, tính chung `facts` cho `ShootDetails` và `GuideSheet`, truyền `covered={sending}` cho `LessonPlayer`). Thêm 3 bài e2e vào `e2e/guide-sheet.spec.ts` (tờ thư viện `ba-nguoi-ngoi-so-le` rộng `1080`, cao `2000..3100` và lưu `bao-cao/dot-3/man/3-2-to-ba-nguoi.jpg` khi `CHUP_MAN=1` trên chromium; giả `canShare` trả `false` tải xuống `so-dang-ba-nguoi-ngoi-so-le.jpg`; mở từ Chọn nhanh vào một dáng rồi sang Cách chụp mở được tờ). Đã xem `3-2-to-ba-nguoi.jpg`: không có tấm tổng quát, không có dòng `"Đứng lại chỗ đã chụp tấm"`, mỗi ô đủ ba người, chữ không tràn.
- Việc 8: thêm helper `openAndCheckSheet` và 5 bài e2e vào `e2e/guide-sheet.spec.ts` so `data-cells` với số nút trong `.steps`: cảnh có chiều sâu (`/#/canh/mau-sau?cho=1&hinh=chup`, lưu `bao-cao/dot-3/man/3-2-to-chieu-sau.jpg` khi `CHUP_MAN=1` trên chromium), chuyển sang `"Chụp thường"`, chỉnh cách chụp (đổi zoom sang `1x`), đổi Trái sang Phải ở hàng `"Đặt người ở"` (`/#/canh/mau?cho=1&hinh=chup`), và mở tờ ở hai chỗ liền nhau (`cho=1` rồi `cho=2`, đóng giữa hai lần). Không phải sửa mã ngoài bài thử (không đụng `GuideSheet.tsx`, `SceneScreen.tsx`). Trên `mau-sau?cho=1`, bài Có chiều sâu và Chụp thường / `1x` đều có 6 bước nên bài 2 và 3 kiểm tên bài (`heading`) và nội dung `.steps` đã đổi rồi mới so `data-cells` với số bước đang chạy. Đã xem `3-2-to-chieu-sau.jpg`: đủ tấm tổng quát kèm dòng `"Đứng lại chỗ đã chụp tấm 1"`, 6 ô rõ nét (bước 0 dấu X đỏ, bước 1–5), bảng Đứng/Sáng/Dọn thẳng hàng, không tràn chữ.

## Đang dở

- Không còn phần dở. Đã hoàn tất cả 9 việc nhỏ của phiếu 3-2.

## Bước tiếp theo

- Chờ soát phiếu 3-2 (báo cáo ở `bao-cao/dot-3/bao-cao.md`, mục "Phiếu 3-2").

## Kết quả lệnh gần nhất

Chạy trên Linux bash (dùng `npm` / `npx` thay cho `npm.cmd` / `npx.cmd` trên PowerShell):

- `npm ci && npm run check` (việc 5): xanh, 46 file / 1066 bài thử đạt (48.44s), build xong trong 486ms.
- `npx playwright install chromium webkit`: đã tải Chromium v1260 và WebKit 27.2 v2413.
- `npx playwright test e2e/guide-sheet.spec.ts`: xanh, 4/4 bài đạt (10.2s); kích thước `1080×4107` px, vẽ mất `2119 ms` trên Chromium và `1680 ms` trên WebKit.
- `CHUP_MAN=1 npx playwright test e2e/guide-sheet.spec.ts --project=chromium`: xanh, 2/2 bài đạt (6.7s); `1080×4107` px, `1745 ms`; đã lưu `bao-cao/dot-3/man/3-2-to-cho-thuong.jpg` và `bao-cao/dot-3/man/3-2-xem-truoc.jpg`.
- `npx playwright test e2e/scene.spec.ts e2e/match.spec.ts`: xanh, 134/134 bài đạt trên cả Chromium và WebKit (7.3m).
- `npm run check` (việc 6): xanh, `tsc --noEmit` sạch, 46 file / 1066 bài thử đạt (49.82s), build xong trong 484ms.
- `npx playwright test e2e/guide-sheet.spec.ts` (việc 6): xanh, 16/16 bài đạt trên cả Chromium và WebKit (28.7s); kích thước `1080×4107` px, vẽ mất `1950 ms` trên Chromium và `926 ms` trên WebKit.
- `npm run check` (việc 7): xanh, `tsc --noEmit` sạch, 46 file / 1066 bài thử đạt (59.70s), build xong trong 685ms.
- `npx playwright test e2e/guide-sheet.spec.ts e2e/library.spec.ts` (việc 7): xanh, 118/118 bài đạt trên cả Chromium và WebKit (4.8m); `ba-nguoi-ngoi-so-le` kích thước `1080×2582` px (`1726 ms` trên Chromium, `1271 ms` trên WebKit).
- `CHUP_MAN=1 npx playwright test e2e/guide-sheet.spec.ts --project=chromium` (việc 7): xanh, 11/11 bài đạt (38.3s); `ba-nguoi-ngoi-so-le` `1080×2582` px (`1745 ms`), đã lưu `bao-cao/dot-3/man/3-2-to-ba-nguoi.jpg` (đã khôi phục `3-2-xem-truoc.jpg` để không sửa ngoài phạm vi).
- `npm run check` (việc 8): xanh, `tsc --noEmit` sạch, 46 file / 1066 bài thử đạt (98.01s), build xong trong 532ms.
- `npx playwright test e2e/guide-sheet.spec.ts e2e/depth-screens.spec.ts e2e/edit.spec.ts` (lượt đầu việc 8): 103 bài đã chạy xanh (`depth-screens.spec.ts` 66/66, `edit.spec.ts` 10/10 trên cả Chromium và WebKit); riêng bài 2 và 3 mới đỏ do giả định sai rằng số nút `.steps` đổi (cả hai đều 6 bước) và lệnh bị dừng ở mốc 10 phút trước bài cuối trên WebKit.
- `npx playwright test e2e/guide-sheet.spec.ts` (việc 8, sau khi sửa bài 2 và 3): xanh, 32/32 bài đạt trên cả Chromium và WebKit (1.5m); `mau-sau cho=1` kích thước `1080×4183` px, 6 ô (`3055 ms` trên Chromium, `2417 ms` trên WebKit).
- `CHUP_MAN=1 npx playwright test e2e/guide-sheet.spec.ts --project=chromium` (việc 8): xanh, 16/16 bài đạt (1.4m); `mau-sau cho=1` `1080×4183` px, 6 ô (`2874 ms`), đã lưu `bao-cao/dot-3/man/3-2-to-chieu-sau.jpg` (đã khôi phục `3-2-xem-truoc.jpg` để không sửa ngoài phạm vi).
- Việc 9 (đã xong): bỏ vòng dấu X đỏ của tờ ở bước 0 trong `src/ui/draw-sheet.ts` (xóa luôn `DONT_RED`, `CROSS_ARM` không còn dùng); thêm bài chụp màn `CHUP_MAN=1` ở 390, 360, 430 trong `e2e/guide-sheet.spec.ts`; cập nhật `bao-cao/dot-3/bao-cao.md`, `TASKS.md`, `viec/3-2.md`.
  - `npm run check`: xanh, `tsc --noEmit` sạch, 46 file / 1066 bài thử đạt (102.45s), build xong trong 814ms.
  - `CHUP_MAN=1 npx playwright test e2e/guide-sheet.spec.ts --project=chromium`: xanh, 17/17 bài đạt (1.6m). Đã xem lại 3 tờ (`3-2-to-cho-thuong.jpg`, `3-2-to-chieu-sau.jpg`, `3-2-to-ba-nguoi.jpg`) và ảnh trạng thái (`3-2-nut-gui*`, `3-2-dang-ve*`, `3-2-gui*`, `3-2-luu-anh*`, `3-2-loi-chia-se*`, `3-2-xem-truoc.jpg`): bước 0 chỉ còn 1 dấu X đỏ ở góc phải.
  - Nhóm 1 (`guide-sheet`, `ai-lab`, `depth`, 3 luồng): xanh, 86 đạt, 2 bỏ qua (`CHUP_MAN=1`, 4.7m).
  - Nhóm 2 (`edit-depth`, `edit`, `engine-lab`, `no-ai`, `whole-trip`, 3 luồng): xanh, 46 đạt (4.0m).
  - Nhóm 3 (`depth-screens`, `new-version`, 3 luồng): 91/92 đạt (7.2m); bài tốc độ `new-version.spec.ts:257` trên Chromium là `5107 ms` (> `5000 ms`) do tải CPU, chạy lại 1 luồng xanh (17.5s).
  - Nhóm 4 (`library`, 3 luồng): 94/96 đạt (5.4m); 2 bài WebKit `library.spec.ts:242` ("máy hết chỗ, thả tim") quá hạn do tải CPU, chạy lại 1 luồng xanh 3/3 (16.9s).
  - `e2e/background.spec.ts` (3 luồng): xanh, 52 đạt (3.6m).
  - `e2e/match.spec.ts` (3 luồng): Chromium xanh 44/44 (5.4m), WebKit xanh 44/44 (6.7m).
  - `e2e/new-scene.spec.ts` (3 luồng): Chromium xanh 67/67 (7.7m); WebKit 66 bài đầu xanh (dừng ở trần 10 phút) + bài 67 `"bề rộng 430"` chạy riêng 1 luồng xanh (12.3s) = 67/67.
  - `e2e/scene-mishaps.spec.ts`, `e2e/scene-review.spec.ts` (3 luồng): xanh, 96 đạt (6.8m).
  - `e2e/scene.spec.ts`, `e2e/settings.spec.ts` (3 luồng): xanh, 120 đạt (5.9m).
  - Tổng: Chromium 405/405 đạt (1 bỏ qua `CHUP_MAN=1`), WebKit 405/405 đạt (1 bỏ qua `CHUP_MAN=1`).


