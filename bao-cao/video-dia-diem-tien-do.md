# Video góc chụp Đà Lạt, phần 1

Ngày 01/01/2027. Nhánh `phieu/video-dia-diem` từ `58fd39f`.

## Thử trước khi tạo nhánh

[Clip của @qingindalat](https://www.tiktok.com/@qingindalat/video/7723819403917200648) phát trong trình duyệt Firecrawl mới, chưa đăng nhập, bộ đếm tăng từ 3,87 lên 7,37 giây. Chromium trên máy cloud gặp ERR_TUNNEL_CONNECTION_FAILED. Khi TikTok hiện hộp đăng nhập, mở lại liên kết vẫn xem được mà không cần tài khoản.

Ở 0:12 thấy cây thông cao tách hai thân sau người đứng trên mũi cỏ, bên phải là nụ atisô xanh sọc ở quảng trường Lâm Viên bên kia hồ. Ở 0:07 thấy cả đường cong bờ cỏ và cành thông vươn ngang mặt nước. Đây là góc riêng của hồ Xuân Hương. Xem khung hình trong bộ nhớ, không lưu vào kho.

## Nhật ký

- Kho sạch, `git fetch origin` cập nhật main tới 58fd39f. Chưa có nhánh phiếu trên origin. Tạo nhánh, đẩy và chạy `npm ci` thành công.
- `npm test -- tests/video-mau.test.ts` đỏ vì chưa có video-mau/da-lat.json. Tiếp theo viết khuôn và chọn clip cho 26 công thức.
- Đã viết ba khuôn Zod và các hàm đọc tệp theo thành phố, công thức, góc riêng. Chưa có tệp dữ liệu nên bài thử độ phủ còn đỏ.
- Đã xem cả 9 TikTok Anh gửi. Clip của @qingindalat qua phép thử ban đầu. Khi tuyển theo mục D, oEmbed trả đúng mã và iframe nhưng thiếu tiêu đề và tài khoản, trình phát nhúng trả 42901. Để ngoài dữ liệu nếu chưa đối chiếu được. Hai clip dốc cũ thiếu bậc mới. [Ảnh Thanh Niên sau sửa](https://thanhnien.vn/con-doc-view-trieu-do-noi-tieng-da-lat-thay-doi-the-nao-sau-6-thang-185261205171718844.htm) cho thấy các bậc đỏ vòng cung có dải cây thấp và cầu thang gỗ sẫm cạnh lối dốc.
- DỞ: đang xem thêm YouTube và tìm trên Facebook. Đã thấy cảnh tựa cửa toa gỗ ở ga. Tiếp theo ghi video đã xác minh và lý do còn thiếu cho từng công thức, chạy kiểm tra và nhờ soát độc lập.

## Mốc 1/8 · Dốc Sương Nguyệt Ánh

- Đã đối chiếu `d025416` trên GitHub bằng `git ls-remote`. Commit bài thử đỏ `7d81bf1` nằm ngay trước đó. Các mốc sau cũng đối chiếu HEAD với `refs/heads/phieu/video-dia-diem` sau mỗi lần đẩy.
- Đã thêm dữ liệu và tài liệu cho DL-8.1. [Lê Công Bình](https://www.facebook.com/reel/2789198914880041/) đăng ngày 26/12/2026, ghi ngắm hoàng hôn. Mở bài gốc, mở lại Reel khi chưa đăng nhập, thấy bộ đếm 2,64 → 3,94 giây. 0:10 thấy người quay lưng, đường uốn cong sát hồ. 0:16 thấy các bậc gạch đỏ hình vòng cung xen dải hoa giống ảnh báo sau sửa ở trên.
- Đã xem ít nhất 16 video dốc, nhận 1. Loại hai TikTok thiếu dấu hiệu mới cùng các cảnh quay xe, đám đông hoặc không thấy đúng tư thế. DL-8.2 chỉ thấy ghế gỗ, DL-8.3 chưa thấy dáng đi ngang ở dốc mới. Đã ghi hai lý do và từ khóa.
- `npm test -- tests/video-mau.test.ts` lọc khuôn, liên kết, hàm đọc và DL-8 qua 36 bài, bỏ qua 30 bài của bảy điểm khác.
- **DỞ:** khối 1 chưa đạt. Bước kế tiếp kiểm thêm cổng và bậc thềm nhà thờ Con Gà, ghi từng công thức DL-5, rồi làm tiếp các điểm còn lại. Còn phải chạy toàn bộ kiểm tra và soát độc lập. Claude Code chỉ tiếp tục khối 1 sau khi Codex dừng, từ commit đã kiểm trên nhánh này.

## Mốc 2/8 · Nhà thờ Con Gà

Đã xem khung hình của 24 video, nhận 2, loại 22. Phần lớn cảnh lấy trọn tháp quay từ trên cao hoặc từ ngoài đường. Cảnh người đi ngang thiếu chân dung bên tường nắng sớm. Tách riêng cảnh cầm ô vì góc này ở hông nhà thờ.

- [@chupanhngoaicanhalat99k](https://www.youtube.com/watch?v=cfhQkrQncV8) · DL-5.3 · 2026-12-07 · 0,57 → 1,90 giây · 0:58 · Bậc đá bên cột vuông, sau lưng là hai cửa gỗ có thánh giá vàng dưới vòm lớn thấy ở 0:17.
- [@thaihaminhanhtv](https://www.youtube.com/watch?v=Fy9XaFHOmCI) · Cầm ô dọc hông nhà thờ · 2026-12-22 · 1,94 → 3,24 giây · 1:38 · Hai tầng cửa vòm dọc tường màu đào, chân tường ốp đá và tháp chuông ở đầu dãy.

Đã đối chiếu tiêu đề và tác giả qua YouTube oEmbed. Các cặp số giây là hai lần đọc đồng hồ phát khi mở liên kết chưa đăng nhập, trước khi tua. `npm test -- tests/video-mau.test.ts` lọc hai điểm và khuôn, 40 qua, 26 chưa chạy.

**DỞ:** DL-5.1, DL-5.2 chưa có clip đạt. Khối 1 chưa đủ điều kiện bàn giao hoàn tất. Bước tiếp theo xem thêm mảng tường hồng, đối chiếu khóm hoa và sân chính tại Domaine de Marie rồi kiểm DL-4.

## Mốc 3–8/8 · Sáu điểm còn lại (Claude Code, tiếp sau Codex)

Bắt đầu từ `bb01d10`, đã đối chiếu đúng đầu nhánh trên GitHub trước khi sửa. Tìm 12 lượt trên TikTok qua dữ liệu tìm kiếm, khoảng 360 kết quả, rồi mở từng clip đáng thử trong trình duyệt chưa đăng nhập. Bộ đếm phát chạy khi mở (ví dụ 00:00 → 00:01 → 00:05), nên clip phát công khai. Sau khoảng 5 giây TikTok hiện khung đăng nhập che giữa hình, nút bỏ qua dẫn tới ô hỏi ngày sinh nên không điền. Vì vậy chỉ nhận clip thấy đúng dáng và dấu mốc trong một hai giây đầu. Lấy tác giả, ngày đăng và tiêu đề từ trang TikTok và dữ liệu tìm kiếm, vì máy này không gọi được oEmbed của TikTok.

- [@lequanghung4668](https://www.tiktok.com/@lequanghung4668/video/7724726971795672340) · DL-4.3 · 2026-12-29 · gắn điểm Domaine de Marie Church · 0:01 người đứng giữa lối chính, thấy trọn tháp và thánh giá; 0:05 cận tường hồng.
- [@huydl331](https://www.tiktok.com/@huydl331/video/7720440137410186514) · góc riêng Hồ Xuân Hương · 2026-12-18 · 0:00 người đứng cuối bến gỗ, Thủy Tạ phía sau, người chụp nằm trên bờ cỏ. Không tính cho DL-9.2 vì máy không ở đầu bến.
- [@lananhne95](https://www.tiktok.com/@lananhne95/video/7719471173897161992) · góc riêng Hồ Xuân Hương · 2026-12-15 · 0:01 ngồi trên bờ cỏ sát mép hồ, thuyền thiên nga bên trái, Thủy Tạ phía xa.
- [@chutai.dalat](https://www.tiktok.com/@chutai.dalat/video/7543928718192905480) · góc riêng Hồ Tuyền Lâm · 2025-08-29 · 0:01 tựa lan can đập nhìn hồ.
- [@chutai.dalat](https://www.tiktok.com/@chutai.dalat/video/7515632684253646098) · góc riêng cầu Hongkong · 2025-06-14 · 0:00 hai người đứng trước lan can, máy thẳng trước mặt. Không tính cho DL-10.1 vì công thức cần máy chéo dọc cầu và người nhìn xa về phía chợ.

Loại: một clip nhà thờ khác bị gắn nhầm tên Domaine, cặp cưới trước tường sỏi đỏ (không phải tường hồng trơn), clip trụ điện gió không có người, clip ga chỉ quay mặt tiền và đồng hồ, các clip "HongKong Cổ Trấn" ở Trại Mát. Clip hoàng hôn Tuyền Lâm bị khung đăng nhập che trước khi thấy dáng. YouTube trong trình duyệt này đòi xác minh người máy nên không dùng.

Đã ghi 19 dòng thiếu kèm từ khóa và lý do cho DL-4.1, 4.2, 9.1–9.3, 1.1–1.4, 2.1–2.3, 3.1–3.4, 10.1–10.3. `npx vitest run tests/video-mau.test.ts`: 66 qua.

**Chưa xác minh:** phần sau giây thứ 5 của các clip TikTok. Nhiều công thức thiếu có thể có clip đạt nếu xem được trọn clip, nên cần một lượt xem trên máy đã đăng nhập hoặc trên iPhone.

Đã nhờ một agent khác mở lại cả bốn clip và soát dữ liệu: không có lỗi nặng. Đã sửa lý do DL-10.1, tên góc và dấu mốc Tuyền Lâm, cầu Hongkong, Domaine, thêm gợi ý zoom 3x cho bến gỗ, ghi rõ chỉ mới tìm trên TikTok, ghi lại việc nhật ký cũ từng thấy cảnh tựa cửa toa gỗ mà không có liên kết. Xem thêm ba clip Hồ Xuân Hương agent soát gợi ý, nhận một góc riêng ngồi bờ cỏ, loại clip sương mù vì không có người.

Bước tiếp theo: Dot và Duet soát khối 1. Nếu cần tăng độ phủ, xem trọn các clip trên máy đã đăng nhập hoặc trên iPhone, tìm thêm YouTube và Facebook cho 19 công thức còn thiếu. Khối 2 chưa mở.
