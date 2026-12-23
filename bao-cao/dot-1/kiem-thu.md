# Kiểm thử đợt 1

Phiếu: `viec/dot-1.md`. Ngày kiểm thử: 23/12/2026.

Chỉ chạy kiểm tra, bấm thử trên trình duyệt và ghi lại kết quả. Không sửa mã, không sửa test, không commit, không push.

## Kết quả chạy lệnh

| Lệnh | Kết quả |
| --- | --- |
| `npm.cmd run check` (`tsc --noEmit && vitest run && vite build`) | Xanh: 16/16 file test, 370/370 test qua, build xong trong 328 ms (PWA 37 mục). Lưu ý PowerShell chặn `npm.ps1`, chạy bằng `npm.cmd`. |
| `npm.cmd run e2e` (`playwright test`) | Đỏ 1/144 (5 phút 48 giây): **143 qua, 1 hỏng** trên WebKit (`e2e\scene-mishaps.spec.ts:278 › phông chữ tới trễ thì vẽ lại số trên hình`). Chromium qua toàn bộ. Đã cài trình duyệt bằng `npx.cmd playwright install chromium webkit` theo đồng ý của Long và tắt tiến trình Vite cũ (PID `41704`) trước khi chạy. |

Để vẫn kiểm thử trực tiếp được màn hình thật, đã dùng Chrome có sẵn trên máy (`channel: 'chrome'`) mở bản build `dist/` qua `vite preview` ở hai cỡ **390 × 844** và **360 × 780**.

## Lỗi tìm thấy

Không có lỗi mức **nặng** (mất dữ liệu, sập trang, lộ khóa AI). Lỗi console và lỗi trang khi bấm thử: **0**.

### Mức vừa

1. **WebKit — phông chữ tới trễ thì số trên hình không vẽ lại**
   - Test hỏng: `[webkit] › e2e\scene-mishaps.spec.ts:278:1 › phông chữ tới trễ thì vẽ lại số trên hình`
   - Các bước: Chặn tải file `be-vietnam-pro*.woff2` cho tới khi màn Chọn chỗ vẽ xong và đứng yên (`before`), sau đó mới thả cho phông chữ tải về rồi chờ canvas vẽ lại khác `before`.
   - Thấy gì: Hết thời gian chờ 15 giây mà ảnh canvas vẫn giống hệt `before` (`Expected: true`, `Received: false` tại dòng 287). Bài này qua trên Chromium.
   - Đáng ra: Khi phông chữ tải xong muộn, canvas phải vẽ lại để hiển thị số đúng phông Be Vietnam Pro.
   - Dữ liệu lỗi: `test-results\scene-mishaps-phông-chữ-tới-trễ-thì-vẽ-lại-số-trên-hình-webkit\trace.zip`.

2. **Cách chụp, chỗ 3 — chọn "Đặt người ở: Trái" nhưng bài vẫn nói chính giữa**
   - Màn: `#/canh/mau?cho=3&hinh=chup`
   - Các bước: Mở cảnh mẫu chỗ 3 → sang tab "Cách chụp" → bấm nút **Trái** ở mục "Đặt người ở".
   - Thấy gì: Nút **Trái** sáng màu đỏ đô, nhưng bước 4 trong bài hướng dẫn lại ghi *"Đưa người vào chính giữa"*. (Chỗ 1 bấm "Trái" ra đúng *"vạch dọc bên trái"*.)
   - Đáng ra: Bài phải soạn lại và hiện bước canh *"vạch dọc bên trái"* theo SPEC mục 5.
   - Ghi chú: Trùng với lỗi trong phần khóa `src/ve/may/bo-cuc.js` (`cotThat`) đã nêu ở `bao-cao/dot-1/bao-cao.md`.
   - Ảnh: `kiem-thu-loi-cho-3-trai.jpg`.

### Mức nhẹ

3. **Cách chụp, chỗ 5 — câu bước và bảng Đứng mâu thuẫn nhau**
   - Màn: `#/canh/mau?cho=5&hinh=chup`
   - Các bước: Mở cảnh mẫu chỗ 5 → sang tab "Cách chụp".
   - Thấy gì: Bước 1 nói *"Tiến 2 bước, cầm máy ngang ngực"*, bước 3 nói *"Lùi tới khi người cao một phần ba khung"*, còn dòng **Đứng** ngay dưới bảng ghi *"Lùi ra hết sân, quay thẳng vào nhà"*.
   - Đáng ra: Hai câu chỉ dẫn cho người chụp thống nhất nhau.
   - Ghi chú: Đã được ghi ở mục "Chỗ tự quyết" (`src/data/sample-scene.ts:44`).
   - Ảnh: `kiem-thu-loi-cho-5-mau-thuan.jpg`.

4. **Một số nút trên hai màn chỉnh và thanh bước cao dưới 44 px**
   - Màn:
     - Chỉnh dáng (`#/canh/mau?cho=3&chinh=dang`): `Trong ảnh` (42 px), `Xoay 3D` (42 px), `Lật qua gương` (40 px) ở cả 390 × 844 và 360 × 780.
     - Chỉnh cách chụp (`#/canh/mau?cho=3&chinh=chup`): `1x`, `2x`, `3x` (42 × 42 px ở 390; 40 × 42 px ở 360), `Khung ngắm` (42 px), `Chỗ đứng` (42 px).
     - Thanh tiến độ 6 bước ở Tạo dáng / Cách chụp (360 × 780): nút mỗi đoạn cao 28 px.
   - Đáng ra: Theo SPEC mục 12, nút cao ít nhất 44 px để dễ bấm một tay ngoài nắng.
   - Ảnh: `kiem-thu-360-cho-3-chinh-dang.jpg`, `kiem-thu-360-cho-3-chinh-chup.jpg`.

## Những gì đã thử

### Bấm thử trên Chrome (390 × 844)
- Trang đầu `/`: mở nhanh, không tràn ngang, nút đủ cao >= 44 px.
- Cảnh mẫu (`#/canh/mau`): đi qua cả 5 chỗ (`cho=1` đến `cho=5`) ở Chọn chỗ — không tràn ngang, nút >= 44 px, không lỗi console.
- So ảnh ghép có sẵn trong `bao-cao/dot-1/ghep/` (`05`–`08` và `12`–`15`): bố cục, chữ, cỡ, màu, khoảng cách khớp mẫu; khác biệt nhỏ duy nhất là `14` đặt người đúng vạch dọc bên trái hơn mẫu.
- Cách chụp chỗ 1 & 3: bấm "Đặt người ở: Trái" (chỗ 1 đúng, chỗ 3 lỗi mục 1).
- Cách chụp chỗ 5: phát hiện mâu thuẫn bước 1 vs bảng Đứng (mục 2).
- Kéo người ra ngoài mép màn hình (cả âm `(-100, -100)` và quá mép phải dưới): không sập, canvas còn sống.
- Bấm liên tục chuyển giữa `Chọn chỗ`, `Tạo dáng`, `Cách chụp` (6 lần liên tiếp): ổn định.
- Quay lại rồi đi tới (`goBack` / `goForward`): màn cảnh giữ nguyên trạng thái, không lỗi.
- Mở hai cảnh liền nhau (`#/canh/khong-ton-tai` → hiện *"Không thấy cảnh này trong máy"* → chuyển sang `#/canh/mau?cho=2&hinh=canh`): chạy bình thường.
- Mở và bấm Hủy trên cả `Chỉnh dáng` và `Chỉnh cách chụp`: không tràn ngang.
- Trang chấm AI (`#/thu/ai`):
  - Không tràn ngang, nút đủ cao >= 44 px.
  - Bỏ trống rồi kiểm tra nút `Hỏi AI`: nút vẫn bật để bấm được (sẽ báo thiếu ảnh/khóa).
  - Nhập ghi chú rất dài (hơn 800 ký tự): không tràn ngang.
  - Bấm "Dùng kết quả mẫu" hai lần liên tiếp: hiển thị đủ kết quả, không lỗi, không tràn ngang.
  - Nhập khóa giả `AIzaTEST_SECRET_KEY_123456`, chấm 1 chỗ, bấm "Tải bảng chấm": file JSON tải về **không chứa khóa** và **không chứa ảnh** (`data:image`).

### Bấm thử trên Chrome (360 × 780)
- Đã kiểm tra và chụp ảnh tại: `/`, `cho-3-canh`, `cho-3-dang`, `cho-3-chup`, `cho-3-chinh-dang`, `cho-3-chinh-chup`, `#/thu/ai`.
- **Tất cả 7 màn đều không tràn ngang (`overflow = 0`).**
- Lưu ý nhỏ quan sát trên ảnh `kiem-thu-360-cho-3-canh.jpg`: lúc mới mở chỗ 3 được ~1,3 giây, thẻ số 2 (thuộc tấm 1) còn ô hồng trống do app ưu tiên dựng dáng của tấm đang xem trước (đúng thiết kế SPEC mục 6).

## Chưa thử được

- Ảnh HEIC và ảnh 24–48 MP từ iPhone thật, tốc độ kéo tay/chân và xoay 3D trên iPhone thật.
- Gọi API Gemini thật bằng khóa thật trên `#/thu/ai` (không dùng khóa API trong kiểm thử).
- Chưa đổi trạng thái `TASKS.md` do yêu cầu chỉ ghi vào `bao-cao/dot-1/kiem-thu.md`.
