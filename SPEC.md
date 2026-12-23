# SPEC: Sổ Dáng (tên tạm)

Bản 4, ngày 23/12/2026, thay bản 3: thêm chỉnh dáng và chỉnh cách chụp ngay trên hình. Người quyết định: Long.

**[L]** Long đã chốt. **[C]** Claude chọn giúp, Long đổi được.

## 1. App để làm gì

Hai người đi chơi, tới chỗ đẹp mà người mẫu không biết tạo dáng, còn người chụp không biết đứng đâu và canh khung thế nào. App trả lời cả hai câu đó ngay tại chỗ, bằng hình chuyển động từng bước. **[L]**

Khi phải chọn, ưu tiên theo thứ tự: gợi ý dáng cho người mẫu, gợi ý cách chụp cho người chụp, rồi mới tới phần còn lại. **[L]**

App đạt khi hai người không chuyên làm theo ở 10 chỗ khác nhau và ít nhất 8 tấm ra đúng dáng, đúng khung mà không phải hỏi thêm ai.

## 2. Người dùng và máy

- Long và nhóm bạn tối đa 10 người. Mỗi máy chạy riêng, chưa có tài khoản.
- Máy thử chính là iPhone 14 Pro Max chạy iOS 27.3.1 **[L]** (cập nhật 23/12/2026, trước đó 18.5), app cài lên màn hình chính. Hỗ trợ từ iOS 18.4 và Chrome Android hiện hành.
- Hai người dùng chung một máy: người mẫu xem bài của mình, rồi đưa máy cho người chụp. **[C]**
- Chi phí 0 đồng trong giai đoạn thử.

## 3. Quy trình [L]

Hình: `mau/man-hinh/quy-trinh-1.jpg` và `quy-trinh-2.jpg`.

1. **Chụp tổng quát.** Thấy chỗ đẹp, mở app Camera của iPhone chụp 3 đến 5 tấm của cùng chỗ đó: chính diện, chếch một bên, lùi ra xa. Để 1x, cầm máy thẳng ngang mắt, thấy cả mặt sàn, không có mặt người.
2. **Đưa ảnh vào app.** Bấm "Chụp cảnh mới", chọn các tấm vừa chụp, chọn 1, 2 hoặc 3 người mẫu, ghi chú nếu muốn, bấm "Gợi ý cho tôi". Nhận từ 1 tới 5 tấm; dưới 3 tấm vẫn chạy, kèm câu "Thêm góc khác thì gợi ý sẽ đa dạng hơn".
3. **Chọn chỗ.** AI trả về 3 đến 6 chỗ, mỗi tấm tối đa 2 chỗ. Người mẫu 3D đứng sẵn trong ảnh. Bên dưới là dải thẻ, mỗi thẻ là tấm ảnh sẽ ra nếu chụp đúng. Người dùng kéo người sang chỗ khác, đổi dáng, lật người thì mọi thứ tính lại ngay. Chưa ưng dáng thì chạm vào người mẫu để chỉnh từng tay, chân, vai, đầu và xoay 3D. Chưa ưng khung thì chạm vào khung vàng để tự canh. Hai bài ở bước 4 và 5 soạn lại theo đúng bản đã chỉnh. **[L]**
4. **Tạo dáng.** Người mẫu xem bài 6 bước: đừng làm gì, rồi chỗ, chân, người, tay, mặt.
5. **Cách chụp.** Người chụp xem bài: đừng làm gì, đứng đâu, zoom mấy, canh vạch nào, nói gì rồi bấm. Số bước tiến lùi tính từ chỗ đã chụp tấm tổng quát, nên bài luôn nói rõ "Đứng lại chỗ đã chụp tấm 2".
6. **Bấm máy.** Người chụp mở app Camera của iPhone, bật lưới, canh giống khung mẫu, bấm liền 5 tấm. App không có khung ngắm riêng (lý do ở mục 11).
7. **So với mẫu.** Quay lại app, vẫn đúng màn đang xem. Bấm "Tôi chụp xong rồi", chọn ảnh vừa chụp để xem chồng lên mẫu, rồi "Đạt rồi" hoặc "Chụp lại".

Không có mạng, chưa có khóa AI, AI lỗi hoặc hết lượt thì bước 3 dùng gợi ý không cần AI (mục 7), nói rõ lý do bằng một câu. Luồng không bao giờ cụt.

## 4. Các màn

Mẫu ở `mau/man-hinh/`, chụp ở 390 × 844. Mã của mẫu là `man-hinh.ts` và `index.html` cùng chỗ, dùng đúng `src/ui/app.css` của app; bốn ảnh `12` tới `15` chụp từ hai màn chỉnh thật ở `#/thu/chinh`. Màn thật phải giống mẫu về thứ tự, chữ, cỡ, màu, khoảng cách.

| Đường dẫn | Màn | Mẫu |
| --- | --- | --- |
| `/` | Trang Cảnh | `02-canh.jpg` |
| `/canh/moi` | Cảnh mới | `03-canh-moi.jpg` |
| `/canh/:id/dang-xem` | Trong lúc chờ AI | `04-dang-xem.jpg` |
| `/canh/:id?cho=3&hinh=canh` | Chọn chỗ | `05-chon-cho.jpg` |
| `/canh/:id?cho=3&hinh=dang` | Tạo dáng | `06-tao-dang.jpg` |
| `/canh/:id?cho=3&hinh=chup` | Cách chụp | `07-cach-chup.jpg`, `08-canh-khung.jpg` |
| `/canh/:id?cho=3&chinh=dang` | Chỉnh dáng, phủ kín màn cảnh | `12-chinh-dang.jpg`, `13-chinh-dang-3d.jpg` |
| `/canh/:id?cho=3&chinh=chup` | Chỉnh cách chụp, phủ kín màn cảnh | `14-chinh-khung.jpg`, `15-chinh-cho-dung.jpg` |
| `/canh/:id/so?cho=3` | So với mẫu | `10-so-anh.jpg` |
| `/dang`, `/dang?xem=bo-cuc` | Thư viện dáng, chín bố cục | `11-dang.jpg` |
| `/dang/:poseId` | Một dáng: hình xoay được, bài tạo dáng, bài cách chụp | theo `06` |
| `/dang/moi`, `/dang/:poseId/sua` | Thêm, sửa dáng | |
| `/chon-nhanh` | Ba câu hỏi, không cần mạng | |
| `/cai-dat`, `/cai-dat/may`, `/cai-app` | Cài đặt, Kiểm tra máy, Cách cài app | |
| `/thu/chinh`, `/thu/ve`, `/thu/ai` | Trang thử cho người làm | |

**Trang Cảnh** khi chưa có cảnh nào: thay mục "Cảnh gần đây" bằng nút "Xem thử với cảnh mẫu". Cảnh mẫu lấy từ `src/data/sample-scene.ts`, đi được trọn quy trình khi chưa có khóa AI. Mục "Cảnh gần đây" hiện 10 cảnh mới nhất, chấm tròn đầy là chỗ đã chụp. Nút Xóa cảnh nằm ở cuối màn Chọn chỗ, có hỏi lại.

**Trong lúc chờ AI:** viền chạy lần lượt qua từng tấm. Thanh tiến độ chạy theo thời gian ước lượng 30 giây, dừng ở 90%. Nút "Không chờ, gợi ý không cần AI" có từ đầu. Bấm nút đó thì vào cảnh ngay với gợi ý không cần AI; kết quả AI về sau thì hỏi "Có gợi ý từ AI, xem không?".

## 5. Màn cảnh

### Ba hình

Phần này Long đã duyệt trên trang mẫu `mau/trang-mau/` (mở bằng `npm run dev`, vào `/mau/trang-mau/`). Cách chạy, nhịp, thao tác tay phải y như trang đó; `mau/trang-mau/app.js` là bản để đối chiếu.

**Chung:** một canvas trên cùng, dưới là nút chuyển ba hình. Canvas rộng bằng bề ngang màn hình nhân độ nét của máy, tối đa 3 lần và 1300 điểm ảnh.

**Chọn chỗ**

- Hình và thao tác tay đã có sẵn trong `src/ui/edit/SpotBoard.tsx`, dùng nguyên. Các dòng dưới đây là điều nó đang làm.
- Vẽ tấm ảnh có chỗ đang chọn, cùng các chỗ khác trên tấm đó. Số thứ tự đếm chung cho cả cảnh. Chọn thẻ thuộc tấm khác thì đổi ảnh.
- Kéo một ngón trên người để dời: đi quá 6 px mới tính là kéo, người to nhỏ theo xa gần (`moveSpot`). Chụm hai ngón để đổi cỡ (`scaleSpot`). Đang kéo thì vẽ nháp, thả tay thì vẽ kỹ rồi lưu.
- Chạm người chưa chọn thì chọn. Chạm người đang chọn thì mở Chỉnh dáng. Chạm vào khung vàng ở chỗ không có người thì mở Chỉnh cách chụp.
- Bàn phím: mũi tên dời 0,02 theo ngang, 0,012 theo dọc; Enter mở Chỉnh dáng.
- Dòng nhắc "Kéo người để đổi chỗ, chạm người để chỉnh dáng" tự ẩn sau lần kéo hoặc lần chỉnh đầu tiên, và không hiện lại.
- Dưới dải thẻ: hai nút chính "Chỉnh dáng", "Chỉnh cách chụp"; rồi tên dáng, câu `why`; rồi "Đổi dáng", "Lật người". "Đổi dáng" mở dải hình nhỏ các dáng cùng số người. Chỗ đã chỉnh dáng thì sau tên dáng có chữ ", đã chỉnh", và có thêm nút "Lưu dáng này" (mục 10).
- Người dùng tự đặt một dáng cần đồ để dựa (`stand` là `null` và `props` có đồ) thì món đồ được vẽ mờ trong ảnh, kèm câu "Dáng này cần ghế. Kéo người tới đúng chỗ có ghế." Tên đồ: ghế, bức tường, bậc thềm, cửa sổ, lan can.
- Chỗ có `doubtful` thì hiện "Cỡ người chỗ này có thể chưa đúng, chụm hai ngón để chỉnh". Người dùng đã chỉnh thì bỏ dấu này.

**Tạo dáng và Cách chụp** dùng chung một trình chạy từng bước:

- Mở bài thì tự chạy từ bước 0. Mỗi bước chạy hình trong `seconds` giây rồi đứng yên, đủ `holdMs` thì qua bước sau. Hết bài thì dừng.
- Nút tròn góc phải: đang chạy là Tạm dừng, đang dừng là Chạy tiếp, ở cuối bài là Xem lại từ đầu.
- Chạm một phần ba bên trái hình thì lùi một bước, chạm chỗ còn lại thì tới bước sau. Giữ tay thì đứng lại, nhả ra thì chạy tiếp. Vuốt ngang quá 40 px cũng đổi bước.
- Bước nào `canRotate` thì kéo ngang để xoay: Tạo dáng 0,6 độ mỗi px, Cách chụp 0,35 độ mỗi px. Xoay thì bài dừng lại.
- Chạm thanh tiến độ hoặc một dòng trong danh sách thì nhảy tới bước đó.
- Hình đứng yên thì gọi `prepare` để làm sẵn bước sau. Màn bị che, tab ẩn hoặc hình cuộn khuất thì đồng hồ đứng lại.
- Máy bật Giảm chuyển động thì không tự chạy, mỗi bước hiện luôn hình cuối.
- Nhiều người mẫu: mỗi người một câu, chấm màu trước câu là màu áo: hồng `#E27A9C`, xanh `#4FA3B8`, vàng `#F0B740`.

**Cạnh tên bài** có liên kết "Chỉnh dáng" ở Tạo dáng, "Chỉnh cách chụp" ở Cách chụp. Chỉnh xong quay lại thì bài chạy lại từ đầu theo bản mới.

**Cuối bài Tạo dáng** có nút "Đưa máy cho người chụp", mở Cách chụp.

**Dưới danh sách bước của Cách chụp:** bảng Đứng (`camera`), Sáng, Dọn; với 1 người thêm "Đặt người ở" Trái, Giữa, Phải (`setSide`), đổi thì bài soạn lại và nhảy tới bước canh cột; dòng nhỏ "Máy chưa hiện lưới? Vào Cài đặt, mục Camera, bật Lưới và thước cân bằng."; nút chính "Tôi chụp xong rồi". Cảnh báo màu đỏ khi cần: `tooClose` "Đứng quá gần, mặt dễ méo, tăng zoom lên."; `outside` "Ảnh cảnh chưa đủ rộng, lùi lại chụp thêm một tấm sẽ canh chuẩn hơn."; dáng tựa lan can hiện `safety`. Chọn Trái, Phải mà tay hay chân thò ra ngoài khung thì khung tự lùi thêm cho đủ, người vẫn nằm đúng cột. `camera` chỉ nói chỗ đứng theo đồ vật, không nói lùi, tiến, số bước.

Chữ hướng sáng: `trai` "Nguồn sáng bên trái màn hình"; `phai` "Nguồn sáng bên phải màn hình"; `truoc` "Nguồn sáng sau lưng người chụp"; `sau` "Nguồn sáng sau lưng người mẫu, chạm vào mặt trên màn hình để lấy sáng"; `deu` "Sáng đều, đứng hướng nào cũng được".

### Chỉnh ngay trên hình [L]

Hai màn này đã làm xong trong `src/ui/edit/`, dùng nguyên, không viết lại. Bản chạy thử để đối chiếu là `#/thu/chinh` (`src/dev/TryScreen.tsx`).

```tsx
const { editing, open, close } = useEditing()   // đọc ?chinh= trên đường dẫn
{editing === 'dang' && <EditPose key={shot.id} photo={photo} spot={shot} onSave={save} onClose={close} />}
{editing === 'chup' && <EditShot key={shot.id} photo={photo} spot={shot} onSave={save} onClose={close} />}
```

- `onSave` trả về chỗ đứng mới, trong đó có `edit` hoặc `shot`. Lưu ngay bằng `updateShot`.
- Vuốt lùi hoặc nút lùi chỉ đóng màn chỉnh, và phần đã chỉnh vẫn được lưu. Chỉ "Hủy" mới bỏ; đã chỉnh rồi thì phải chạm Hủy hai lần.
- "Về gốc" trả lại đúng như app gợi ý, kể cả khi mở lại vào hôm khác.
- Đổi dáng thì bỏ cả `edit` lẫn `shot` (`changePose`). Dời người xa hơn 0,7 m thì bỏ ba câu AI viết cho chỗ cũ (`moveSpot`). Lật người thì lật cả phần đã chỉnh (`mirrorSpot`).

**Chỉnh dáng**

- Chấm tròn ở đầu, vai, hông, hai khuỷu, hai bàn tay, hai gối, hai bàn chân. Chạm chấm hoặc chạm đúng phần thân đó rồi kéo. Kéo nền hoặc kéo nút trên vòng dưới chân để xoay cả người, có nấc ở 0, 45, 90, 135, 180 độ. Chụm hai ngón để nhìn gần.
- "Xoay 3D": kéo nền để xoay ngang, xoay dọc, vẫn kéo được từng chấm. "Giữ hướng này" cho người mẫu đứng đúng hướng đang nhìn.
- Tay tới gần túi, hông, cằm, má, tóc, ngực, vai bên kia thì hít vào đúng kiểu đó và hiện tên. Tay không xuyên người, xương không co giãn, chân không lún sàn. Bước rộng thì hông đi theo tới giữa hai chân.
- Bốn phần Đầu, Thân, Tay, Chân, mỗi phần có dải kiểu có sẵn và một thước xoay. Bấm lại Tay hoặc Chân thì đổi sang bên kia.
- Dòng chữ dưới hình là câu app sẽ nói với người mẫu. Chỉ câu của phần đã chỉnh mới đổi.
- Dáng nhóm: chạm ai thì chỉnh người đó; phần Thân có thêm "Đứng sát hơn", "Đứng xa hơn".
- Dáng khó đứng vững thì nhắc bằng câu đỏ, vẫn cho dùng.

**Chỉnh cách chụp**

- "Khung ngắm": kéo hình để dời khung, chụm để vào gần, ra xa. Khung hít vào vạch lưới; thả tay thì luôn có một mốc trên người nằm đúng vạch, để nói được bằng lời. Mép dưới rơi vào cổ, gối, cổ chân thì tự nhích và báo đã nhích.
- "Chỗ đứng": kéo người chụp tới lui, kéo điện thoại lên xuống, kéo nền để xoay sa bàn.
- Nút: cỡ khung, dọc ngang, cột đặt người, zoom, độ cao máy, tiến lùi một bước. Đổi cỡ khung thì giữ cột đã đặt; kéo lệch khỏi cột thì lấy cột gần nhất.
- Dòng chữ nói luôn đứng đâu, bấm mấy x, canh vạch nào. Câu đỏ hiện khi đứng quá gần, khi mép khung cắt mất người, khi khung rộng hơn tấm ảnh cảnh.
- Đổi độ cao máy thì chỉ người mẫu đổi góc nhìn. Nền vẫn là tấm ảnh đã chụp.

## 6. Bộ máy vẽ: đã xong, không làm lại

`src/ve/index.ts` là cửa duy nhất. Hàm và kiểu ghi chú sẵn trong file. Bên trong `src/ve/may/` là phần Long đã duyệt: người mẫu 3D, 32 dáng, chín bố cục, mọi công thức khoảng cách và độ cao máy, mọi câu trong hai bài, và phép tính của hai màn chỉnh. Vẽ trên canvas 2D, không cần WebGL, đã chạy trên Chrome và WebKitGTK 2.52.

- Không sửa `src/ve/may/` và `mau/`. `tests/may-ve.test.ts` so từng file với trang mẫu và so 32 dáng với `mau/bang-bai.json`.
- Thiếu hàm thì thêm vào `src/ve/index.ts`, có test kèm.
- Dáng đã chỉnh không cần đăng ký: đưa thẳng `Spot` có `edit` vào mọi hàm vẽ và hai bài. `buildFigure`, `isBuilt`, `drawPoseThumb` nhận mã dáng hoặc cả `Spot`; có `edit` thì phải đưa cả `Spot`.
- Chữ trên canvas dùng phông Be Vietnam Pro: đợi `document.fonts.load` xong rồi mới vẽ lần đầu.
- Dựng một dáng lần đầu mất 0,1 đến 0,4 giây. Dựng từng dáng, giữa hai lần nhường cho màn hình vẽ, dáng đang cần xem dựng trước.
- `OverviewPhoto.number` là số thứ tự tấm khi cảnh có từ 2 tấm; cảnh 1 tấm thì để `null`; bài chạy trên ảnh minh họa thì để `0`, khi đó bài nói thẳng "Đứng cách 3 bước".
- Dáng tính theo người cao 1,6 m, một bước 0,7 m, máy chụp tổng quát cao 1,5 m.

## 7. Gợi ý không cần AI

**Chọn dáng** (`pickPoses`): chỉ xét dáng đúng số người, chưa xóa. Điểm: khớp đồ để dựa +3; khớp nơi chốn hoặc dáng ghi `moi_noi` +2; yêu thích +1; đã chụp trong 24 giờ qua −3. Xếp điểm giảm dần, bằng điểm thì theo `id`. Lấy dáng cao điểm nhất của từng cỡ khung theo thứ tự toàn thân, nửa người, cận mặt. Thiếu cỡ nào thì bù bằng dáng cao điểm kế tiếp.

**Đặt vào ảnh:** ba dáng đó đứng trên tấm số 1 bằng `defaultSpots`. AI trả về dưới 3 chỗ dùng được thì bù bằng cách này, ưu tiên tấm chưa có chỗ nào.

**Chọn nhanh** (`/chon-nhanh`), không cần ảnh: ba câu, mỗi câu một màn chữ to, chạm là qua câu sau, có "Bỏ qua": "Đang ở đâu?" (Quán cà phê, Đường phố, Thiên nhiên, Biển, Công trình đẹp, Trong nhà); "Có gì để dựa vào?" (Ghế, Tường, Bậc thềm, Cửa sổ, Lan can, Lối đi, Không có gì); "Mấy người?". Ra 3 dáng, chạm vào mở màn một dáng. Nút "Đổi 3 dáng khác".

**Bài Cách chụp khi không có ảnh chỗ thật** (chọn nhanh, thư viện, chín bố cục) chạy trên ảnh minh họa có `number: 0`. Dáng đứng tự do (`props` có `khong` hoặc `loi_di`) đứng ở chỗ của bố cục `toan_than`. Dáng cần đồ để dựa thì dùng người và chỗ của bố cục tương ứng trong `compositions`, để không có người ngồi hay tựa vào khoảng không.

## 8. Dữ liệu

Khuôn ở `src/data/types.ts`. Dexie, bốn bảng: `scenes`, `customPoses`, `poseStates`, `images`.

- 32 dáng gốc đọc từ bộ máy, không chép vào cơ sở dữ liệu. Sửa một dáng gốc thì tạo bản sao thành dáng của người dùng.
- Dáng tự thêm mượn hình 3D của một dáng gốc cùng số người, hoặc mang hình riêng đã chỉnh trong `figure` (`registerPose`). Màn thêm dáng cho chọn hình gần giống nhất. Mở app thì đăng ký cả dáng đã xóa mềm, chỉ ẩn khỏi thư viện, vì cảnh cũ có thể đang dùng.
- Ảnh cảnh lưu JPEG cạnh dài 2048, chất lượng 0,85, đứng đúng chiều, bỏ EXIF. Ảnh mẫu của dáng và ảnh vừa chụp lưu cạnh dài 1600, ảnh thu nhỏ 400. Ảnh gốc vẫn nằm trong thư viện ảnh của iPhone.
- Đọc tiêu cự `FocalLengthIn35mmFormat` bằng exifr từ file gốc trước khi thu nhỏ. Không có thì 26. Dưới 20 thì nhắc "Tấm này chụp 0,5x, chụp lại ở 1x sẽ chuẩn hơn", vẫn cho dùng.
- Phần đã chỉnh nằm trong `edit` và `shot` của từng chỗ. Là JSON thuần, lưu thẳng, đưa thẳng vào file sao lưu. App chỉ cất, không đọc bên trong `edit.figure`.
- `figure` đọc từ file ngoài phải qua `isFigure`. Hỏng thì bỏ phần chỉnh, giữ dáng gốc, không làm hỏng cả cảnh.
- Mọi thay đổi lưu ngay khi xảy ra. Xóa là xóa mềm.

## 9. AI đọc ảnh cảnh

Đã có: câu lệnh và khuôn trả lời ở `src/ai/prompt.ts`, phần đọc và loại chỗ sai ở `src/ai/read-result.ts`, test ở `tests/ai.test.ts`, kết quả mẫu ở `mau/ket-qua-ai-mau.json`. Còn thiếu: phần gọi mạng và trang chấm.

- Gọi thẳng Gemini từ trình duyệt bằng khóa người dùng tự dán trong Cài đặt. Khóa chỉ nằm trong máy đó, không vào kho mã, không vào file sao lưu, che bằng `***` trong mọi thông báo lỗi. **[C]**
- `@google/genai` hàm `ai.interactions.create`: `model`, `system_instruction`, `input` gồm một đoạn chữ rồi các ảnh `{type:'image', data, mime_type:'image/jpeg'}`, `response_format: {type:'text', mime_type:'application/json', schema}`, `generation_config: {thinking_level:'low'}`, `store: false`. Đọc kết quả ở `interaction.output_text`. Tra tài liệu hiện hành trước khi viết, chỗ nào khác thì theo tài liệu và ghi lại vào đây.
- Không gắn thêm header ngoài những gì thư viện tự gắn: trình duyệt từng chặn vì header lạ (googleapis/js-genai, issue 1723, đóng ngày 08/07/2026).
- Danh sách model và thứ tự hỏi nằm ở `src/ai/models.ts`: `gemini-helium`, `gemini-robotics-er-2-preview`, `gemini-4-hydrogen`, `gemini-3.5-flash-lite`, `gemini-3.8-flash`. Ngày 23/12/2026 cả năm đều có mức miễn phí, nhận ảnh và trả JSON theo khuôn. Google không bảo đảm chỗ cho gói miễn phí, từng model có thể báo 503 cả ngày.
- Mặc định là "Tự chọn": model đang hỏi báo 429, 5xx, 404 hoặc im quá 40 giây thì hỏi model kế tiếp, mỗi model một lần. Model vừa bận xếp cuối trong 10 phút (`askOrder`, `noteBusy`). Trong Cài đặt vẫn chọn riêng được một model.
- Không hỏi lại chính model vừa báo bận: nhiều người dùng báo trên diễn đàn Google rằng lần 503 vẫn trừ vào số lượt trong ngày, Google chưa trả lời.
- Ảnh gửi đi: cạnh dài 1024, JPEG 0,8, không EXIF. Gửi theo thứ tự tấm 1, 2, 3.
- Kết quả sai khuôn thì gọi lại model đó một lần. Khóa sai, mất mạng, tài khoản hết tiền thì dừng luôn, không hỏi model khác. Tất cả gói trong 90 giây.
- `horizons` của AI lưu vào `ScenePhoto.horizon`. Mỗi chỗ đi qua `placeShot`, làm từng chỗ một để màn hình không đứng.

| Tình huống | Câu hiện ra |
| --- | --- |
| Chưa có khóa | Chưa có khóa AI. Đang gợi ý từ thư viện. |
| Khóa sai (401, 403, hoặc 400 có chữ "API key") | Khóa AI chưa dùng được. Khóa mới tạo cần khoảng một phút mới chạy. |
| Mọi model đều hết lượt hoặc quá tải (429, 500, 503) | AI đang bận hoặc hết lượt miễn phí. Đang gợi ý từ thư viện. |
| Quá 90 giây | AI trả lời quá lâu. Đang gợi ý từ thư viện. |
| Mất mạng | Đang mất mạng. Đang gợi ý từ thư viện. |
| Sai khuôn hai lần | AI trả lời chưa dùng được. Đang gợi ý từ thư viện. |

**Riêng tư:** gói miễn phí cho Google dùng nội dung gửi lên để cải thiện sản phẩm. Lần đầu bấm "Gợi ý cho tôi", app hỏi: "Ảnh cảnh sẽ được gửi cho Google và có thể được dùng để cải thiện sản phẩm của họ. Chỉ gửi ảnh không có mặt người." Bấm đồng ý mới gửi, nhớ lựa chọn này.

**Phần chưa ai chứng minh:** AI đặt người đúng chỗ tới đâu trên ảnh thật. Vì vậy trang chấm `/thu/ai` làm ở đợt 1, và Long chấm 10 cảnh thật trước khi qua đợt 2.

## 10. Phần còn lại của bản 1

- **Thư viện dáng:** lưới 2 cột, lọc theo số người, đồ dựa, yêu thích, "Của tôi"; tìm không phân biệt dấu và hoa thường. "9 bố cục": mỗi thẻ một cặp hình đừng làm và nên làm (`drawMistake`, `drawResult` có `marks`), chạm vào chạy bài Cách chụp của bố cục đó trên cảnh mẫu.
- **Lưu dáng này:** ở chỗ đã chỉnh dáng. Hỏi tên, điền sẵn tên dáng gốc. Tạo `CustomPose` với `basePoseId`, `figure`, `model` lấy từ `edit`, phần còn lại chép của dáng gốc. Từ đó dáng nằm trong thư viện, trong "Đổi dáng" và trong danh sách gửi AI.
- **Thêm dáng:** 0 đến 6 ảnh mẫu, tên, số người, hình 3D gần giống (có nút "Chỉnh hình" mở `EditPose` trên ảnh minh họa), năm câu cho người mẫu, cỡ khung, zoom, câu nói lúc bấm. Mỗi câu tối đa 60 ký tự. Gõ "trái", "phải" ở phần người mẫu thì nhắc: "Hai người đứng đối mặt nên trái phải ngược nhau. Dùng 'phía máy' hoặc đồ vật làm mốc."
- **Nhập dáng bằng JSON** do ChatGPT viết theo `mau/cau-lenh-dien-dang.md`. Xem trước, báo dáng lỗi kèm lý do, rồi mới lưu.
- **So với mẫu:** kéo vạch giữa để xem chồng, không chấm điểm.
- **Tờ hướng dẫn:** một ảnh JPEG gồm các bước của bài Cách chụp xếp lưới 2 cột, kèm câu chữ, gửi qua bảng chia sẻ cho người chụp dùng máy khác.
- **Sao lưu:** xuất một file .zip gồm `data.json` và thư mục `images`; nhập thì gộp theo `id`, bản có `updatedAt` mới hơn thắng. Nhắc khi quá 30 ngày chưa xuất.
- **Cài đặt:** khóa AI (ô che chữ, nút Xóa khóa), model (mặc định "Tự chọn"), tự chạy bài hay không, sao lưu, phiên bản, Kiểm tra máy.
- **Kiểm tra máy:** phiên bản iOS, đang mở từ màn hình chính hay Safari, chạy được khi mất mạng chưa, dung lượng đã dùng, thời gian dựng một dáng, thử camera trong app 5 giây, 20 lỗi gần nhất, nút "Chép báo cáo". Long dùng Windows nên không soi được lỗi Safari từ máy tính, màn này thay cho việc đó.

## 11. Bẫy trên iPhone

| Bẫy | Làm thế này |
| --- | --- |
| iOS 18.5: camera mở trong app đã cài từng bị báo chỉ lên một giây rồi đen (WebKit 252465) | Không có khung ngắm trong app. Chụp bằng app Camera. Chỉ thử trong Kiểm tra máy |
| Mở link `target=_blank` rồi quay lại, iOS 27.2.1 có thể từ chối camera (WebKit 332895) | Không dùng `target=_blank` |
| `CanvasRenderingContext2D.filter` tắt mặc định trên Safari iPhone, Chrome vẫn chạy | Cấm dùng |
| `ImageCapture.grabFrame` chỉ có từ iOS 26 | Cấm dùng |
| Dữ liệu trong app đã cài tách khỏi Safari | Mở bằng Safari trên iPhone thì hiện cách cài app trước, cài xong mới dùng |
| Quay lại từ app Camera, iOS có thể nạp lại app | Nhớ đường dẫn đang mở và chỗ, hình, bước đang xem; mở lại trong 2 giờ thì về đúng đó |
| Canvas quá 16.777.216 điểm ảnh thì trắng trơn | Thu nhỏ ảnh khi giải mã, không tạo canvas bằng cỡ ảnh gốc |
| Ảnh chọn từ thư viện có thể là HEIC, có thể bị xoay. Từ Safari 27, ảnh HEIC không còn tự đổi sang JPEG khi chọn | Luôn vẽ lại thành JPEG đứng đúng chiều trước khi lưu |
| Thanh trạng thái `black-translucent` luôn chữ trắng, không đọc được trên nền sáng | Giữ `default` như `index.html` |
| Mở app qua Wi-Fi trong nhà (http, không phải https) thì không có `crypto.randomUUID`, `navigator.clipboard`, service worker | Tạo mã bằng `newId()` ở `src/core/id.ts`; chỗ nào cần hai thứ kia thì có đường khác, không báo lỗi |
| Kéo trên hình thì trang cuộn theo, hiện kính lúp, bôi đen chữ; kéo từ mép màn hình thì lùi trang | Giữ `touch-action`, `user-select`, `-webkit-touch-callout` trong `app.css` và phần chặn `touchstart` trong `stage-loop.ts` |
| App đã cài có thanh trạng thái cao 47 đến 59 px và vạch dưới cao 34 px, mở bằng Safari thì không có | Màn phủ kín phải chừa `var(--top)`, `var(--bottom)`. Chụp màn phải thử cả khi hai biến này khác 0 |
| Playwright WebKit không phải Safari trên iPhone | Mỗi đợt có mục Long thử trên máy thật |

## 12. Hình thức và chữ

- Màu, cỡ chữ, nút, thẻ: `src/ui/app.css`. Không thêm màu, không thêm phông, không thêm thư viện giao diện. Biểu tượng là SVG nét 2 px như trong mẫu.
- Nút cao ít nhất 44 px. Dùng một tay được, rộng 360 đến 430 px, đọc được ngoài nắng.
- Chữ trên màn hình là tiếng Việt, câu ngắn, nói thẳng việc cần làm. Nút ghi đúng việc nó làm. Lỗi thì nói chuyện gì xảy ra và làm gì tiếp, không xin lỗi, không dấu chấm than.
- Phần người mẫu không dùng "trái", "phải". Phần người chụp được dùng, luôn tính theo màn hình máy. Tả dáng, không nhận xét ngoại hình.
- Không dùng tên, logo, hình của app Pose Book.

## 13. Công nghệ

Đã cài: Vite 8, React 19, TypeScript 7, React Router (`HashRouter`), Dexie, Zod, `@google/genai`, exifr, JSZip, vite-plugin-pwa, Vitest, Playwright. Node 22.12 trở lên. Đặt trên GitHub Pages. Thêm thư viện khác phải hỏi Long.

## 14. Để sau và không làm

**Để sau:** khung ngắm trong app; đồng bộ nhóm; chiều cao người mẫu khác 1,6 m; chỉnh từng ngón tay và nét mặt; chỉnh màu ảnh; AI vẽ thử người thật vào cảnh.

**Không làm:** làm mịn da, chỉnh mặt, ghép người thật; app trên App Store; quảng cáo; chia sẻ công khai; chấm điểm người mẫu.

**Chờ Long:** tên app. "Sổ Dáng" là tên tạm, nằm ở `index.html` và `vite.config.ts`.
