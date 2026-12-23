# Đợt 2: trọn quy trình trên iPhone

**Cần trước:** đợt 1 xong, Long đã chấm AI. **Đọc:** SPEC mục 3, 4, 7, 9, 10, 11, 12.

**Mục tiêu:** Long cài app lên iPhone, ra ngoài chụp 3 đến 5 tấm và nhận gợi ý thật.

## Cách làm

1. Đọc mục "Long báo" trong `TASKS.md`, sửa trước.
2. Ba phần D, E, F chạy song song bằng workflow. Một agent nối. Các agent chưa viết phần đó soát chéo. Sửa tới khi đủ mục "Đạt khi".
3. Viết báo cáo và chụp màn theo AGENTS mục 18, đổi trạng thái thành `chờ kiểm thử`, commit, báo Long. Hỏi Long trước khi đẩy lên GitHub. Không làm sang đợt 3.

## Phần D: vào cảnh

**File:** `src/app/screens/HomeScreen.tsx`, `NewSceneScreen.tsx`, `WaitScreen.tsx`, `src/app/analyze-scene.ts`, `e2e/new-scene.spec.ts`, `tests/analyze-scene.test.ts`.

Khóa AI, model và lựa chọn riêng tư đọc qua `src/data/settings.ts`, khuôn `Settings` ở phần F. Gọi `analyzeScene` với `models: askOrder(settings.aiModel)`. `onSkip` báo lúc đổi model: chữ ở màn Chờ đổi thành "AI này đang bận, đang hỏi AI khác", không hiện tên model.

```ts
// src/app/analyze-scene.ts: nối ảnh, AI, phần bù và cơ sở dữ liệu
runAnalysis(sceneId: string, o: { onStep(text: string): void; signal: AbortSignal }): Promise<{ source: 'ai' | 'quy_tac'; reason?: FailReason }>
useRules(sceneId: string): Promise<void>
```

- [ ] Trang Cảnh theo mẫu `02`, kèm trạng thái chưa có cảnh.
- [ ] Cảnh mới theo mẫu `03`: mở bộ chọn ảnh của iPhone với `multiple`, tối đa 5 tấm, chạm một tấm để đổi hoặc xóa, giữ thứ tự chọn. Nhãn dưới ô: "Chính diện", "Chếch một bên", "Lùi ra xa", "Góc khác", "Góc khác". Nút chính tắt khi chưa có ảnh. Đang đọc ảnh thì ô hiện vòng quay.
- [ ] Hỏi riêng tư ở lần gửi đầu tiên. Không đồng ý thì dùng gợi ý không cần AI.
- [ ] Chờ AI theo mẫu `04`, đủ các nhánh ở SPEC mục 4. Rời màn thì việc vẫn chạy, quay lại thấy đúng trạng thái.
- [ ] `e2e/new-scene.spec.ts` chặn mạng và trả lời giả bằng `mau/ket-qua-ai-mau.json` với ba ảnh `public/canh-mau/pho-*.jpg`: đi từ trang Cảnh tới bài Cách chụp của cả 5 chỗ. Lặp lại với model đầu báo 503 rồi model sau trả lời, mọi model đều 429, khóa sai, mất mạng, sai khuôn, quá giờ, bấm "Không chờ" rồi AI về sau.

## Phần E: thư viện và chọn nhanh

**File:** `src/app/screens/LibraryScreen.tsx`, `PoseScreen.tsx`, `QuickPickScreen.tsx`, `src/core/filter.ts`, `tests/filter.test.ts`, `e2e/library.spec.ts`.

```ts
interface LibraryFilter { text?: string; people?: People; prop?: Prop; framing?: Framing; favorite?: boolean }
filterPoses(poses: readonly Pose[], states: PoseState[], f: LibraryFilter): Pose[]
```

- [ ] Test: `lan can` và `LAN CAN` ra cùng kết quả; "tua" tìm thấy "Tựa tường"; lọc 3 người ra đúng số dáng 3 người trong bộ gốc.
- [ ] Thư viện theo mẫu `11`. Hình nhỏ vẽ dần, ô đang nhìn thấy vẽ trước, giữ lại ảnh đã vẽ để lần sau mở ngay.
- [ ] "9 bố cục": thẻ cặp sai và đúng, chạm vào chạy bài Cách chụp với ảnh `number: 0`. Hai ảnh mẫu là `public/canh-mau/pho-1.jpg` và `quan-1.jpg`, vị trí lấy từ `compositions[].sample`.
- [ ] Một dáng: hình xoay được, bài tạo dáng, bài cách chụp theo SPEC mục 7, nút tim.
- [ ] Chọn nhanh theo SPEC mục 7. Từ lúc mở app tới lúc thấy 3 dáng dưới 15 giây khi mất mạng.

## Phần F: app trên máy

**File:** `src/app/screens/SettingsScreen.tsx`, `DiagnosticsScreen.tsx`, `InstallScreen.tsx`, `src/app/resume.ts`, `src/app/errors.ts`, `src/data/settings.ts`, `vite.config.ts`, `.github/workflows/pages.yml`, `tests/resume.test.ts`, `tests/errors.test.ts`.

```ts
rememberPlace(url: string, now?: number): void
placeToRestore(now?: number): string | null          // trong 2 giờ và không phải trang Cảnh
recordError(message: string, where: string): void     // giữ 20 lỗi mới nhất, che khóa AI bằng ***
interface Settings { aiKey: string; aiModel: string /* mặc định AUTO trong src/ai/models.ts */; aiConsentAt?: string; autoPlay: boolean; lastExportAt?: string }
```

- [ ] Cài đặt, Kiểm tra máy, Cách cài app theo SPEC mục 10 và 11. Màn cách cài app chỉ hiện khi mở bằng Safari trên iPhone mà chưa cài: "Bấm nút Chia sẻ, chọn Thêm vào Màn hình chính, rồi mở app từ màn hình chính. Dữ liệu trong Safari không chuyển sang app."
- [ ] PWA: tắt mạng vẫn mở được và đủ hình. Có bản mới thì hiện nút "Tải bản mới", không tự nạp lại giữa chừng.
- [ ] Mở lại app thì về đúng cảnh, chỗ, hình, bước đang xem.
- [ ] `pages.yml` build và đăng `dist`. Chỉ tạo file. Long đồng ý mới đẩy.

## Nối và soát

- [ ] Nối đường dẫn, thanh dưới, nút quay lại. Đi đủ mọi màn ở bảng SPEC mục 4.
- [ ] So từng màn với mẫu `02`, `03`, `04`, `11` như đợt 1.
- [ ] Soát chéo: mọi câu báo lỗi có lối đi tiếp; tắt mạng giữa chừng; 5 ảnh 12 MP không làm trang sập; mở app từ màn hình chính thì hai màn chỉnh không bị thanh trạng thái hay vạch dưới che nút; không còn `ctx.filter`, `target="_blank"`, `grabFrame`, chuỗi giống khóa trong mã và trong `dist`.

## Đạt khi

- `npm run check`, `npm run e2e` xanh; `npm run build` rồi `npm run preview` đi trọn quy trình với AI giả.

## Long thử trên iPhone

1. Cho phép Claude Code đẩy lên GitHub, mở đường dẫn, cài lên màn hình chính.
2. Bật chế độ máy bay, tắt hẳn app rồi mở lại, xem cảnh mẫu.
3. Dán khóa AI trong Cài đặt. Ra một chỗ thật, chụp 3 tấm, bấm "Gợi ý cho tôi", đếm thời gian chờ.
4. Đứng lại chỗ đã chụp tấm đó, đi đúng số bước app nói, mở Camera. Khung trong máy có giống khung mẫu không?
5. Chỉnh thử dáng và khung ngay tại chỗ theo ý mình, chụp vài tấm rồi quay lại app: phải còn đúng chỗ đang xem và đúng bản đã chỉnh.
6. Vào Kiểm tra máy, bấm "Chép báo cáo", dán cho Claude Code.
