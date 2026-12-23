# Báo cáo đợt 1: dữ liệu, AI và màn cảnh

Phiếu: `viec/dot-1.md`. Ngày làm: 23/12/2026.

## Đã làm

- **Dữ liệu.** Cảnh, ảnh, chỗ đứng, phần đã chỉnh và chỗ đã chụp nằm trong máy, tắt mở lại vẫn còn. Ảnh chọn vào được thu còn cạnh dài 2048. Không có AI thì app tự chọn ba dáng theo nơi, đồ dựa và số người.
- **AI.** Phần hỏi Gemini, thử lại khi kết quả sai khuôn, đổi mọi lỗi thành câu tiếng Việt ở SPEC mục 9. Khóa không lọt vào câu lỗi hay file xuất.
- **Trang chấm** `#/thu/ai`. Chọn 1 đến 5 ảnh, hỏi AI hoặc dùng kết quả mẫu, xem người đứng sẵn trong ảnh, chấm từng chỗ, cộng dồn theo model, tải bảng chấm.
- **Màn cảnh.** Chọn chỗ, Tạo dáng, Cách chụp trên cảnh mẫu 5 chỗ. Chỉnh dáng và chỉnh cách chụp mở được từ bốn nơi, chỉnh xong thì thẻ, khung vàng và hai bài đổi theo.
- **Trang đầu** tạm có hai nút "Xem thử với cảnh mẫu" và "Chấm thử AI".

## Soát chéo

Đều do agent chưa viết phần đó soát. Mọi lỗi có danh sách và cách sửa ở `../dot-1-tien-do.md`, mục "Kết quả soát chéo".

- **Dữ liệu, AI:** 5 lỗi nhẹ và vừa, thêm một số test còn hở. Đã sửa. Không lộ khóa, không mất dữ liệu.
- **Bẫy iPhone và mã màn hình:** 16 điểm, 2 nặng. Đã sửa 15. Điểm còn lại là ảnh 48 triệu điểm ảnh bị mở ở cỡ gốc trước khi thu nhỏ. Đợt 1 chưa có màn nào chọn ảnh trên iPhone, nên để đợt 2 đo trên máy thật.
- **SPEC mục 5 từng dòng:** hai agent, 82 dòng. Lần đầu 68 dòng đúng. Đã sửa hết phần nằm ngoài `src/ve/may`, rồi agent tìm ra lỗi thử lại: đạt cả. Lần thử lại thấy thêm vài lỗi có từ trước, đã sửa và được một agent thứ ba soát: đạt. Agent đó thấy thêm một lỗi cũ ở cảnh nhóm (chạm vòng tròn số trên sàn không chọn được chỗ), cũng đã sửa. Riêng bản sửa cuối cùng này mới có test, chưa có agent khác xem. Bảng từng dòng ở `soat-spec5-a.md` và `soat-spec5-b.md`.

Các lỗi đáng kể nhất đã sửa:

- Kéo khuỷu tay hoặc xoay bàn tay rồi bấm Xong thì mất phần vừa chỉnh.
- Chụm hai ngón rồi nhấc một ngón thì người co về cỡ nhỏ nhất và bị lưu.
- Chạm đúp "Chỉnh dáng" làm phần chỉnh sau đó bị mất.
- Đang chỉnh mà iPhone tải lại app thì mất phần đang chỉnh.
- Chỗ 2, 3, 4 không chạm được vào khung vàng để chỉnh cách chụp.
- Máy chậm thì bài chạy lê thê, có bước dài gấp rưỡi.
- Màn chỉnh vẽ lại mãi dù không ai chạm, viền người lúc răng cưa lúc mịn.

## So với mẫu

Ảnh ghép ở `ghep/`: `05` tới `08` và `12` tới `15`. Thứ tự, chữ, cỡ, màu, khoảng cách khớp. Khác còn lại:

- `13`: góc xoay sân lệch vài độ, vì tay kéo lúc chụp khác nhau.
- `14`: người trong app đứng đúng vạch dọc bên trái như câu chữ nói, trong mẫu lệch sang trái một chút.
- `05`: dải thẻ trong app tự cuộn cho thẻ đang chọn vào giữa. Ảnh ghép chụp lúc đã kéo dải về đầu như mẫu.

Mọi màn, mọi trạng thái nằm ở `man/`, 390 × 844, chỉ dùng cảnh mẫu. Số `11` là các lúc có sự cố: mất mạng, máy đầy, ảnh hỏng.

## Lệnh đã chạy

| Lệnh | Kết quả |
| --- | --- |
| `npm run check` (kiểm kiểu, test, đóng gói) | xanh, 370 test trong 16 file |
| `npm run e2e` (Chromium và WebKit) | xanh, 144 trên 144, 3,7 phút |

Trước đó có một lần chạy trọn bộ đỏ 1 bài: test tải lại trang 10 phần nghìn giây sau khi bấm "Tôi chụp xong rồi", trong khi máy cần khoảng 80 phần nghìn giây để ghi xong. Đã đo ra nguyên nhân, sửa test cho chờ ghi xong. Tay người không nhanh tới mức đó nên app giữ nguyên.

Ba bề rộng 360, 390, 430 có test riêng: không tràn ngang, nút đủ cao.

## Độ mượt

Đo trên bản đóng gói, trình duyệt không có card đồ họa, ghìm máy chậm 4 lần. Số thô ở `do-khung.txt`, bảng theo từng hàm ở `../dot-1-tien-do.md`.

- **Kéo người trên ảnh:** không nhịp nào quá 100 ms. Trước đó có một nhịp 183 ms khi kéo đi xa, đã sửa.
- **Chạy hai bài:** lúc hình đang chạy không nhịp nào quá 100 ms. Trước đó mỗi lần qua bước khựng tới 650 ms, đã sửa bằng cách dựng sẵn hình bước sau lúc hình đứng yên. Lúc đứng yên máy có bận tới 0,4 giây, chỉ thấy ở vạch tiến độ.
- **Kéo tay, kéo chân: chưa đạt.** Đa số nhịp 17 ms, nhưng có nhịp 106 tới 136 ms, và một nhịp 203 ms lúc mới kéo chân.
- **Xoay sân 3D: chưa đạt.** Nhịp nào cũng chừng 108 ms, dài nhất 159 ms.

Hai chỗ chưa đạt nằm trong `src/ve/may`, phần đã khóa, nên chỉ ghi số đo.

## Chỗ thấy trong phần đã khóa, không sửa

- Chỉnh cách chụp: thả tay thì có lúc không mốc nào nằm đúng vạch mà câu vẫn nói như đúng, lệch tới 9 phần trăm khung (`chinh-chup.js:202`). Trái với SPEC mục 5.
- Chỉnh cách chụp: kéo khung lệch cột rồi đổi cỡ thì người nhảy về cột của lần bấm trước (`chinh-chup.js:240`). Trái với SPEC mục 5.
- Dáng hai người đứng xa hẳn mà câu vẫn nói "Vai gần chạm nhau" (`loiMoi` trong `chinh-dang.js`).
- Dáng "Nghiêng mặt về phía sáng" cần cửa sổ mà không có cửa sổ vẽ mờ (`dang.js:210`).
- Chỗ 3, bấm "Đặt người ở: Trái" thì bài nói "Đưa người vào chính giữa", trong khi nút Trái vẫn sáng (`cotThat` trong `src/ve/may/bo-cuc.js`). Bốn chỗ kia ra đúng câu "vạch dọc bên trái".

## File có sẵn đã sửa

Trong `src/ui/edit/`, đều vì lỗi thật và đều có test:

- `SpotBoard.tsx`: không dựng lại hình người giữa lúc kéo; chạm trúng thân người mới mở Chỉnh dáng, chỗ còn lại trong khung vàng mở Chỉnh cách chụp; chụm hai ngón đặt đâu cũng được; số trên đầu đúng ngay từ lần vẽ đầu. Kéo theo một thay đổi nhỏ: dáng cần ghế, bậc hay tường bị kéo xa chỗ cũ thì hình mờ của món đồ hiện lúc nhả tay, không hiện giữa lúc kéo.
- `EditFrame.tsx`, `EditPose.tsx`, `EditShot.tsx`: lưu tạm khi ra khỏi app, bấm Hủy thì trả bản cũ.
- `use-editing.ts`, `second-tap.ts` (mới): chạm đúp không mở, đóng hai lần và không bấm trúng nút phía sau.
- `stage-loop.ts`: ngón tay dừng thì tên kiểu tay và số độ theo kịp; chữ tới trễ thì vẽ lại; không ai chạm thì thôi vẽ.

Ngoài thư mục đó:

- `src/ve/index.ts`: dựng sẵn bước sau (`src/ve/warm.ts`); quyết "đã chỉnh hay chưa" bằng chính hình, không bằng câu chữ; cho biết điểm chạm có trúng người, trúng vòng tròn số trên sàn không.
- `e2e/edit.spec.ts`: quãng kéo tính theo cỡ khung, vì màn thử của WebKit thấp hơn làm cú kéo cũ vượt quá một nấc.
- `playwright.config.ts`: chờ tối đa 15 giây cho một hình hiện ra, vì máy bận thì 5 giây không đủ.
- `src/app/App.tsx`, `src/ui/app.css`: thêm đường dẫn và vài luật.

Không đụng: `src/ve/may/`, `mau/`, `SPEC.md`, ba file test khóa, danh sách thư viện.

## Chỗ tự quyết

Ghi đủ trong `TASKS.md`, mục "Đã tự quyết". Ba chỗ khung chat nên xem:

- Mốc 10 cảnh của trang chấm đếm theo số bộ ảnh khác nhau, không theo số lần hỏi.
- "Tôi chụp xong rồi" chỉ đánh dấu rồi về Chọn chỗ, vì So với mẫu thuộc đợt 3.
- Cảnh mẫu, chỗ 5: bài nói "Tiến 2 bước", bảng ngay dưới nói "Lùi ra hết sân". Hai câu lấy từ hai nguồn, câu sau nằm ở `src/data/sample-scene.ts:44`. App giữ nguyên.

## Ô chưa đánh dấu trong phiếu

"Soát chéo theo ba góc": đã soát đủ ba góc, nhưng mốc 100 ms chưa đạt khi kéo tay chân và khi xoay sân 3D. Muốn đạt phải sửa trong `src/ve/may`.

## Thư viện Gemini khác SPEC mục 9 chỗ nào

- Thư viện mặc định gọi bản `v1`. Model có chữ `-preview` cần `v1beta`, app tự chọn.
- Thư viện tự gọi lại tới 4 lần. App tắt đi, vì phiếu bảo các lỗi này không gọi lại.
- Lỗi khuôn quá phức tạp trả mã `invalid_request`, tài liệu ghi `INVALID_ARGUMENT`. App nhận cả hai.

## Chưa thử

- iPhone thật: kéo, chụm, vuốt lùi, độ mượt, cài lên màn hình chính, bộ nhớ khi mở ảnh lớn.
- Một lần hỏi AI thật: AI đặt người đúng tới đâu, chờ bao lâu, Gemini có nhận trọn khuôn không.
- Ảnh HEIC và ảnh 24, 48 triệu điểm ảnh chụp từ iPhone.

## Lưu ý khi chạy

Tắt `npm run dev` rồi mới chạy `npm run e2e`. Vite 8 chỉ cho mỗi thư mục mở một máy chủ, mở hai thì bộ test không khởi động được.
