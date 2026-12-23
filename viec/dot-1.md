# Đợt 1: dữ liệu, AI và màn cảnh

**Đọc:** SPEC mục 3, 5, 6, 7, 8, 9, 11, 12.

**Mục tiêu:** đi trọn cảnh mẫu trên máy tính với ba hình đẹp và đúng như trang đã duyệt, chỉnh được dáng và cách chụp ngay trên hình rồi mở lại vẫn còn; có trang chấm để Long biết AI đặt người đúng tới đâu.

**Đã có sẵn, dùng nguyên:** `src/ve/`, `src/ui/edit/` (kéo người chọn chỗ, chỉnh dáng, chỉnh cách chụp), `src/dev/TryScreen.tsx` là ví dụ cách nối chúng lại.

## Cách làm

1. Dựng máy: `npm ci`, `npx playwright install chromium webkit`, `git init` nếu chưa có kho, commit bản đầu, chạy `npm run check` và `npm run e2e` cho chắc nền đang xanh. Node dưới 22.12 thì dừng, nói Long cập nhật.
2. Ba phần A, B, C chạy song song bằng workflow, mỗi phần một nhóm agent và một danh sách file riêng.
3. Một agent nối ba phần. Các agent chưa viết phần đó soát chéo. Sửa tới khi đủ mục "Đạt khi".
4. Viết báo cáo và chụp màn theo AGENTS mục 18, đổi trạng thái đợt trong `TASKS.md` thành `chờ kiểm thử`, commit, báo Long. Không làm sang đợt 2.

## Phần A: dữ liệu

**File:** `src/data/*`, `src/core/*`, `tests/data.test.ts`, `tests/pick.test.ts`. Không đụng `src/data/types.ts`, `src/data/sample-scene.ts` trừ khi thiếu trường thật sự cần.

```ts
// src/data/images.ts
interface NewPhoto { blob: Blob; width: number; height: number; focal35: number; wide: boolean }   // wide: tiêu cự dưới 20
readPhoto(file: Blob): Promise<NewPhoto>                          // cạnh dài 2048, JPEG 0,85, đứng đúng chiều
shrink(blob: Blob, longSide: number, quality: number): Promise<{ blob: Blob; width: number; height: number }>
// src/data/db.ts
type NewScene = { title?: string; people: People; note?: string; photos: NewPhoto[] }
createScene(input: NewScene): Promise<Scene>
getScene(id: string): Promise<Scene | undefined>
recentScenes(limit?: number): Promise<Scene[]>                    // mặc định 10, mới nhất trước, bỏ cảnh đã xóa
setShots(sceneId: string, patch: Pick<Scene, 'source' | 'shots'> & Partial<Pick<Scene, 'title' | 'summary' | 'warning' | 'place'>> & { horizons?: number[] }): Promise<void>
updateShot(sceneId: string, shotId: string, patch: Partial<SceneShot>): Promise<void>
markDone(sceneId: string, shotId: string, resultImageId?: string): Promise<void>   // ghi doneAt và PoseState.shotAt
deleteScene(id: string): Promise<void>                            // xóa mềm
ensureSampleScene(): Promise<string>                              // trả 'mau', gọi nhiều lần vẫn một cảnh
setFavorite(poseId: string, on: boolean): Promise<void>
poseStates(): Promise<PoseState[]>
// src/data/overview.ts
openPhoto(scene: Scene, index: number): Promise<OverviewPhoto>    // giải mã, giữ tối đa 3 tấm gần nhất, đóng tấm cũ; number là null khi cảnh có 1 tấm
// src/core/pick.ts
interface PickQuery { people: People; place?: Place; prop?: Prop }
pickPoses(poses: readonly Pose[], q: PickQuery, states: PoseState[], now: number, skip?: string[]): Pose[]   // tối đa 3
fillShots(valid: { spot: Spot; photo: number; doubtful: boolean }[], picks: Pose[], photos: OverviewPhoto[], people: People): { spot: Spot; photo: number; doubtful: boolean }[]   // ít nhất 3
```

- [ ] `tests/pick.test.ts`, `now` là `2026-12-22T12:00:00Z`, chạy với 32 dáng gốc, thứ tự phải đúng:

| Nơi | Đồ dựa | Người | Ba dáng |
| --- | --- | --- | --- |
| cafe | ghe | 1 | `ngoi-ghe-bat-cheo`, `ngoi-ban-om-ly`, `chong-cam-ben-ban` |
| bien | lan_can | 1 | `vin-lan-can-nhin-xa`, `gac-tay-lan-can`, `gio-thoi-toc` |
| cafe | cua_so | 1 | `dung-canh-cua-so`, `tua-khung-cua-so`, `nghieng-mat-phia-sang` |
| duong_pho | cau_thang | 2 | `hai-nguoi-ngoi-lech`, `hai-nguoi-nghieng-dau`, `hai-nguoi-cham-dau` |
| thien_nhien | khong | 3 | `ba-nguoi-buoc-toi`, `ba-nguoi-vai-chong-vai`, `ba-nguoi-chum-dau` |

- [ ] Dáng đã chụp trong 24 giờ bị trừ điểm; `skip` không bao giờ trả lại; `fillShots([])` ra 3 chỗ trên tấm 1; `fillShots` với 1 chỗ ở tấm 1 của cảnh 3 tấm thì chỗ bù nằm ở tấm 2 và 3.
- [ ] Mã của cảnh, chỗ, ảnh tạo bằng `newId()` ở `src/core/id.ts`.
- [ ] `tests/data.test.ts` với `fake-indexeddb`: tạo cảnh, sửa chỗ, đánh dấu xong, xóa mềm, đọc lại sau khi đóng mở cơ sở dữ liệu; `ensureSampleScene` hai lần vẫn một cảnh, chỗ đã kéo không bị ghi đè; chỗ có `edit` và `shot` (tạo bằng `editPose`, `editShot`) đọc lại thì `poseLesson` và `shootLesson` ra y như trước khi lưu.

## Phần B: AI và trang chấm

**File:** `src/ai/gemini.ts`, `src/ai/analyze.ts`, `src/dev/AiLab.tsx`, `tests/analyze.test.ts`. `src/ai/prompt.ts` và `read-result.ts` đã có và có test; sửa được khi trang chấm cho thấy cần, giữ test xanh.

```ts
// src/ai/gemini.ts
interface AskInput { apiKey: string; model: string; system: string; prompt: string; schema: object; images: { base64: string }[]; signal: AbortSignal }
type Ask = (input: AskInput) => Promise<string>
askGemini: Ask
// src/ai/analyze.ts
type FailReason = 'no_key' | 'bad_key' | 'quota' | 'timeout' | 'network' | 'bad_result' | 'cancelled'
type Outcome = { ok: true; scene: AiScene; ms: number } | { ok: false; reason: FailReason; detail: string }
analyzeScene(input: { apiKey: string; model: string; photos: { base64: string }[]; people: People; note?: string; poses: readonly Pose[] }, o?: { ask?: Ask; timeoutMs?: number; signal?: AbortSignal }): Promise<Outcome>
failText(reason: FailReason): string   // câu ở bảng SPEC mục 9
```

- [ ] Test với `ask` giả: trả `xin chào` rồi trả kết quả mẫu thì `ok` và gọi đúng 2 lần; hai lần đều sai thì `bad_result`; lỗi có `status` 429, 500, 503 thành `quota`; 401, 403 và 400 có chữ `API key` thành `bad_key`; `TypeError` thành `network`; quá giờ thành `timeout`; bấm dừng thành `cancelled`; các lỗi này không gọi lại; khóa không bao giờ xuất hiện trong `detail`.
- [ ] Gemini báo 400 `INVALID_ARGUMENT` vì khuôn quá phức tạp thì gọi lại một lần với khuôn bỏ `minItems`, `maxItems` và danh sách `enum` của `pose_id`.
- [ ] Trang `#/thu/ai`: chọn 1 đến 5 ảnh, số người, ghi chú, model, ô khóa (chỉ giữ trong `sessionStorage`), nút "Hỏi AI", nút "Dùng kết quả mẫu" để thử không cần khóa. Có kết quả thì vẽ từng tấm với người đứng sẵn, kéo được, và hiện chữ AI viết, các chỗ bị bỏ kèm lý do, thời gian chờ.
- [ ] Bảng chấm trên trang: mỗi chỗ ba nút "Đúng chỗ", "Đúng cỡ", "Muốn chụp theo"; trang cộng dồn qua nhiều cảnh, giữ trong máy, xếp theo model; nút "Tải bảng chấm" xuất JSON không kèm ảnh và không kèm khóa.

## Phần C: màn cảnh

**File:** `src/ui/*` (trừ `src/ui/edit/`), `src/app/screens/SceneScreen.tsx`, `e2e/scene.spec.ts`. Trong lúc chờ phần A thì đọc thẳng `sample-scene.ts`.

- [ ] Mảnh dùng lại: `Icon`, `BackButton`, `Pick`, `TabBar`, `Stage` (canvas tự theo cỡ màn hình), `ResultStrip`, `PoseStrip`, `LessonPlayer`. Hình Chọn chỗ dùng `SpotBoard` có sẵn. Dùng lớp CSS sẵn có trong `src/ui/app.css`; thiếu thì thêm vào cuối file đó.
- [ ] `useLesson(lesson)`: đồng hồ và trạng thái của trình chạy, tách khỏi phần vẽ để test được. Test: tự qua bước theo `holdMs`, giữ tay thì đứng, tới cuối thì dừng, bấm lại thì về đầu, Giảm chuyển động thì không chạy.
- [ ] Làm đủ từng dòng ở SPEC mục 5.
- [ ] Cắm `EditPose`, `EditShot` bằng `useEditing` như ví dụ ở SPEC mục 5. Mở được từ bốn nơi: chạm người, chạm khung vàng, hai nút dưới dải thẻ, liên kết cạnh tên bài. Thẻ kết quả, hai bài, khung vàng vẽ lại theo bản đã chỉnh.
- [ ] `e2e/scene.spec.ts` trên cảnh mẫu, cả Chromium và WebKit: đủ 5 thẻ; kéo người sang chỗ khác thì chữ "Tiến", "Lùi" đổi theo; đổi dáng; lật; bài tạo dáng tự chạy tới bước cuối; chạm trái phải; giữ; xoay; đặt người sang Trái thì có bước "vạch dọc bên trái"; chỉnh dáng một tay thành Chống hông thì bước Tay nói "chống hông", chỉnh khung thành Cận mặt thì bài Cách chụp đổi theo, tải lại trang vẫn còn cả hai, "Về gốc" thì hết; phím mũi tên và phím cách; bề rộng 360, 390, 430 không tràn ngang; không lỗi trong bảng điều khiển.

## Nối và soát

- [ ] Thêm đường dẫn vào `src/app/App.tsx`. Trang `/` tạm có hai nút: "Xem thử với cảnh mẫu" và "Chấm thử AI".
- [ ] So màn: chụp ba hình của cảnh mẫu, chỗ 3, đúng bước như mẫu `05`, `06`, `07`, `08`, và hai màn chỉnh như mẫu `12` tới `15`, ghép cạnh ảnh mẫu, nhìn và sửa tới khi giống. Ảnh cuối cùng để ở `bao-cao/dot-1/`.
- [ ] Soát chéo theo ba góc: đúng SPEC mục 5 từng dòng; bẫy iPhone ở mục 11; tốc độ (CPU chậm 4 lần, kéo người, kéo tay chân và chạy bài không đứng hình quá 100 ms).

## Đạt khi

- `npm run check` và `npm run e2e` xanh.
- Mở `npm run dev`, bấm "Xem thử với cảnh mẫu", đi hết ba hình của cả 5 chỗ mà không gặp chỗ nào khác trang đã duyệt.

## Long thử

1. Bấm đúp `XEM-TREN-IPHONE.cmd`, quét mã bằng iPhone, xem cảnh mẫu, kéo người, xem hết hai bài, chỉnh một dáng và một khung rồi tắt mở lại. Chỗ nào giật hoặc khác trang mẫu thì nói.
2. Mở app trên laptop bằng `npm run dev`, vào `#/thu/ai`, dán khóa AI, chấm 10 cảnh thật, mỗi cảnh 3 tấm: quán cà phê, phố, bậc thềm, bờ nước, công viên.
3. **Qua đợt 2 khi** ít nhất 8 trong 10 chỗ vừa "Đúng chỗ" vừa "Đúng cỡ", và 8 trong 10 cảnh có một chỗ Long muốn chụp theo. Chưa đạt thì thử model khác, rồi giao Claude Code sửa câu lệnh theo bảng chấm. Vẫn chưa đạt thì người dùng tự kéo người là chính, AI chỉ chọn dáng.
