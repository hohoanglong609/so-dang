# Đợt 3: so ảnh, dáng của nhóm, sao lưu

**Cần trước:** đợt 2 xong và Long đã thử trên iPhone. Lỗi Long báo sửa trước. **Đọc:** SPEC mục 3 (bước 7), 8, 10, 12.

## Cách làm

Như đợt 2: sửa mục "Long báo" trước, ba phần G, H, I chạy song song bằng workflow, nối, soát chéo, báo cáo ở `bao-cao/dot-3/`. Không làm sang đợt 4.

## Phần G: so với mẫu và tờ hướng dẫn

**File:** `src/app/screens/CompareScreen.tsx`, `src/core/guide-sheet.ts`, `e2e/compare.spec.ts`.

- [ ] So với mẫu theo mẫu `10`: chọn ảnh vừa chụp, hai hình chồng khít bề ngang, kéo vạch giữa bằng tay hoặc phím mũi tên. Mẫu vẽ bằng `drawResult` có lưới. Hai liên kết "Lệch chỗ nào" lấy từ các bước canh của chính bài đó, chạm vào mở đúng bước. "Đạt rồi" gọi `markDone` và về màn Chọn chỗ, thẻ có dấu tích.
- [ ] Tờ hướng dẫn: JPEG rộng 1080, hai cột, mỗi ô một bước của bài Cách chụp ở lúc cuối, câu chữ bên dưới, dòng đầu là "Đứng lại chỗ đã chụp tấm mấy" kèm chính tấm đó thu nhỏ. Gửi qua bảng chia sẻ, máy không hỗ trợ thì tải xuống. Nút đặt ở cuối bài Cách chụp: "Gửi bài này cho người chụp".

## Phần H: dáng của nhóm

**File:** `src/app/screens/PoseEditScreen.tsx`, `ImportPosesScreen.tsx`, `src/core/pose-input.ts`, `src/data/custom-poses.ts`, `tests/pose-input.test.ts`, `e2e/pose-edit.spec.ts`.

```ts
parsePoses(text: string): { poses: CustomPose[]; errors: { title: string; reason: string }[] }   // nhận mảng, { poses: [...] }, một dáng, hoặc chữ bọc trong khối mã
suggestBase(pose: Pick<Pose, 'people' | 'posture' | 'props' | 'photo'>): string                 // dáng gốc cho mượn hình: cùng số người, rồi cùng tư thế, đồ dựa, cỡ khung
```

- [ ] Test: ví dụ trong `mau/cau-lenh-dien-dang.md` đọc được; thiếu câu, câu dài quá 60 ký tự, có "trái" hoặc "phải" ở phần người mẫu, `id` trùng dáng gốc: mỗi trường hợp báo đúng dáng, đúng lý do, các dáng khác vẫn nhận.
- [ ] "Lưu dáng này" ở màn cảnh và nút "Chỉnh hình" ở màn thêm, sửa dáng theo SPEC mục 10. Test: chỉnh một dáng, lưu, mở cảnh khác, đổi sang dáng đó thì cả hai bài đúng như lúc chỉnh; xóa dáng đó khỏi thư viện thì cảnh cũ đang dùng nó vẫn vẽ được.
- [ ] Màn thêm, sửa theo SPEC mục 10. Bàn phím mở không che ô đang gõ và nút Lưu. Rời màn khi chưa lưu thì hỏi.
- [ ] Dáng mới xuất hiện trong thư viện, trong "Đổi dáng", trong danh sách gửi AI, và chạy được cả hai bài. Mở lại app thì `registerPose` (kèm `figure` nếu có) trước khi vẽ cảnh có dùng dáng đó. Sửa hình của một dáng đã vẽ thì cấp `id` mới.

## Phần I: sao lưu

**File:** `src/data/backup.ts`, `tests/backup.test.ts`, mục Sao lưu trong `SettingsScreen.tsx`.

- [ ] Test: xuất, xóa sạch, nhập lại thì đủ cảnh, dáng, ảnh, yêu thích, phần đã chỉnh trên từng chỗ; `figure` hỏng trong file nhập thì bỏ phần chỉnh, giữ dáng gốc; `data.json` không chứa khóa AI; nhập bản cũ hơn thì giữ bản trong máy; file lạ thì báo "File này không phải bản sao lưu của app" và không đổi dữ liệu.
- [ ] Quá 30 ngày chưa xuất thì nhắc ở trang Cảnh, tắt được.

## Đạt khi

- `npm run check` và `npm run e2e` xanh. Màn so ảnh giống mẫu `10`.

## Long thử trên iPhone

1. Chụp một chỗ rồi so với mẫu.
2. Gửi tờ hướng dẫn qua Zalo cho một người bạn.
3. Chỉnh một dáng theo ý mình, bấm "Lưu dáng này", dùng nó ở cảnh khác. Nhờ ChatGPT viết 3 dáng theo `mau/cau-lenh-dien-dang.md`, nhập vào app.
4. Xuất sao lưu, xóa app, cài lại, nhập. Dữ liệu phải đủ.
