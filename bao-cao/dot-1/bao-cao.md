# Báo cáo đợt 1: dữ liệu, AI và màn cảnh

DỞ: còn thiếu kết quả soát chéo và lần chạy `npm run check`, `npm run e2e` cuối cùng.

Phiếu: `viec/dot-1.md`. Ngày làm: 23/12/2026.

## Đã làm

- **Dữ liệu.** Cảnh, ảnh, chỗ đứng, phần đã chỉnh và chỗ đã chụp nằm trong máy, tắt mở lại vẫn còn. Ảnh chọn vào được thu còn cạnh dài 2048. Không có AI thì app tự chọn ba dáng theo nơi, đồ dựa và số người.
- **AI.** Phần hỏi Gemini, thử lại khi kết quả sai khuôn, đổi mọi lỗi thành câu tiếng Việt ở SPEC mục 9. Khóa không lọt vào câu lỗi hay file xuất.
- **Trang chấm** `#/thu/ai`. Chọn 1 đến 5 ảnh, hỏi AI hoặc dùng kết quả mẫu, xem người đứng sẵn trong ảnh, chấm từng chỗ, cộng dồn theo model, tải bảng chấm.
- **Màn cảnh.** Chọn chỗ, Tạo dáng, Cách chụp trên cảnh mẫu 5 chỗ. Chỉnh dáng và chỉnh cách chụp mở được từ bốn nơi, chỉnh xong thì thẻ, khung vàng và hai bài đổi theo.
- **Trang đầu** tạm có hai nút "Xem thử với cảnh mẫu" và "Chấm thử AI".

## So với mẫu

Ảnh ghép ở `ghep/`: `05` tới `08` và `12` tới `15`. Thứ tự, chữ, cỡ, màu, khoảng cách khớp. Khác còn lại:

- `13`: góc xoay sân lệch vài độ, vì tay kéo lúc chụp khác nhau.
- `12` tới `15`: viền người hơi răng cưa hơn mẫu. Phần vẽ này không bị sửa trong đợt. Em chưa tìm nguyên nhân.
- `05`: dải thẻ trong app tự cuộn cho thẻ đang chọn vào giữa. Ảnh ghép chụp lúc đã kéo dải về đầu như mẫu.

Mọi màn, mọi trạng thái nằm ở `man/`, 390 × 844, chỉ dùng cảnh mẫu.

## Độ mượt

Đo trên bản đóng gói, trình duyệt không có card đồ họa, ghìm máy chậm 4 lần. Số thô ở `do-khung.txt`, bảng theo từng hàm ở `../dot-1-tien-do.md`.

- **Kéo người trên ảnh:** không nhịp nào quá 100 ms. Trước đó có một nhịp 183 ms khi kéo đi xa, đã sửa.
- **Chạy hai bài:** lúc hình đang chạy không nhịp nào quá 100 ms. Trước đó mỗi lần qua bước khựng tới 650 ms, đã sửa bằng cách dựng sẵn hình bước sau lúc hình đứng yên. Lúc đứng yên máy có bận tới 0,4 giây, chỉ thấy ở vạch tiến độ.
- **Kéo tay, kéo chân: chưa đạt.** Đa số nhịp 17 ms, nhưng có nhịp 106 tới 136 ms, và một nhịp 203 ms lúc mới kéo chân.
- **Xoay sân 3D: chưa đạt.** Nhịp nào cũng chừng 108 ms, dài nhất 159 ms.

Hai chỗ chưa đạt nằm trong `src/ve/may`, phần đã khóa, nên chỉ ghi số đo.

## Chỗ thấy trong phần đã khóa, không sửa

- Chỗ 3, bấm "Đặt người ở: Trái" thì bài nói "Đưa người vào chính giữa", trong khi nút Trái vẫn sáng (`cotThat` trong `src/ve/may/bo-cuc.js`). Bốn chỗ kia ra đúng câu "vạch dọc bên trái".

## File có sẵn đã sửa

- `src/ui/edit/SpotBoard.tsx`: không dựng lại hình người giữa lúc kéo. Có test trong `e2e/scene.spec.ts`. Kéo theo một thay đổi nhỏ: dáng cần ghế, bậc hay tường bị kéo xa chỗ cũ thì hình mờ của món đồ hiện lúc nhả tay, không hiện giữa lúc kéo.
- `src/ve/index.ts`: thêm phần dựng sẵn bước sau, dùng `src/ve/warm.ts`.
- `e2e/edit.spec.ts`: quãng kéo tính theo cỡ khung, vì màn thử của WebKit thấp hơn làm cú kéo cũ vượt quá một nấc.
- `src/app/App.tsx`, `src/ui/app.css`: thêm đường dẫn và vài luật ở cuối file.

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
