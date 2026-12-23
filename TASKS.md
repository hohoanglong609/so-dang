# Bảng việc

## Ai làm gì

| Ai | Vai | Việc |
| --- | --- | --- |
| Claude trong khung chat | Đầu não | Nghe Long, viết SPEC và phiếu, đọc kết quả, viết việc cần sửa. Không viết mã của app |
| Claude Code | Thợ code | Làm trọn từng phiếu trong `viec/` |
| Codex | Người kiểm thử | Chạy, bấm thử, ghi lỗi. Không sửa mã |
| Long | Người quyết định | Giao việc, thử trên iPhone, duyệt |

## Một vòng cho mỗi đợt

1. **Claude Code.** Mở app Claude, vào Code, tạo phiên mới: Local, thư mục `so-dang`, model Opus 5.6, mức Max, chế độ Auto. Gõ:

   ```text
   ultracode: làm trọn viec/dot-1.md
   ```

2. **Codex.** Mở PowerShell trong thư mục `so-dang`, gõ `codex`, rồi:

   ```text
   Kiểm thử viec/dot-1.md theo mục Kiểm thử trong AGENTS.md
   ```

3. **Khung chat.** Nhắn Claude: `Soát đợt 1`. Claude đọc thẳng thư mục này, xem ảnh chụp màn và báo cáo, rồi nói đạt hoặc viết `viec/dot-1-sua.md` để Long giao lại Claude Code.
4. Làm mục "Long thử" ở cuối phiếu. Đạt thì qua đợt sau, đổi số 1 thành 2, 3, 4.

Chế độ Auto để Claude Code khỏi dừng lại hỏi từng lệnh. Đẩy lên GitHub hoặc đụng vào phần hình đã duyệt thì nó vẫn hỏi. Hết lượt giữa chừng thì cứ để app Claude mở: nó chờ rồi chạy tiếp nếu lượt có lại trong 24 giờ, tối đa hai lần chờ. Hết lượt nhanh quá thì hạ từ Max xuống mức ngay dưới.

## Các đợt

Trạng thái: `chưa`, `đang làm`, `chờ kiểm thử`, `chờ soát`, `cần sửa`, `chờ Long thử`, `xong`.

| Đợt | Việc | Long xem gì | Trạng thái |
| --- | --- | --- | --- |
| 0 | Khung dự án, bộ máy vẽ, chỉnh dáng và chỉnh cách chụp trên hình, câu lệnh AI, màn mẫu, test nền | Trang thử chỉnh và trang mẫu trên iPhone | chờ Long thử |
| [1](viec/dot-1.md) | Dữ liệu, AI và trang chấm, màn cảnh với ba hình | Cảnh mẫu trên iPhone, chấm 10 cảnh thật | chưa |
| [2](viec/dot-2.md) | Trọn quy trình, thư viện, cài lên iPhone | Ra ngoài chụp thử | chưa |
| [3](viec/dot-3.md) | So với mẫu, dáng của nhóm, sao lưu | Gửi bài cho bạn, nhập dáng mới | chưa |
| [4](viec/dot-4.md) | Soát toàn bộ | Chụp thử 10 chỗ | chưa |

## Việc của Long

- [ ] **Thử chỉnh ngay trên hình bằng iPhone** (làm trước đợt 1, 5 phút). Trên laptop bấm đúp `XEM-TREN-IPHONE.cmd` (lần đầu máy tự cài thư viện, khoảng một phút), đợi mã QR, lấy iPhone cùng Wi-Fi quét mã, bấm "Thử chỉnh ngay trên hình". Kéo thử tay, gối, bàn chân, đầu, hông; xoay 3D; kéo khung ngắm; kéo người chụp. Chỗ nào giật, khó nắm trúng, hay ra dáng kỳ thì chụp màn hình báo Claude.
- [ ] **Khóa AI** (cần khi chấm ở đợt 1). Vào aistudio.google.com bằng tài khoản Google cá nhân, mở API Keys, bấm Create API key, chép khóa. Khóa giống mật khẩu: chỉ dán vào ô khóa trong app, không gửi cho agent, không để trong thư mục này. Lộ thì vào chỗ cũ xóa khóa, tạo khóa mới.
- [ ] **Chụp 10 cảnh** (cần khi chấm ở đợt 1). Mỗi cảnh 3 tấm tổng quát, để 1x, cầm máy thẳng ngang mắt, thấy mặt sàn, không có mặt người. Để ngoài thư mục này vì kho mã sẽ công khai. Muốn thử trước ở nhà thì dùng hai cảnh dựng sẵn trong `mau/anh-thu/`.
- [ ] **Kho GitHub** (cần ở đợt 2). Kho công khai, bật Pages với nguồn GitHub Actions.
- [ ] **Tên app.** "Sổ Dáng" là tên tạm.

## Long báo

Ghi lỗi hoặc điều chưa ưng vào đây, hoặc nhắn thẳng cho Claude trong khung chat: màn nào, bấm gì, thấy gì, muốn gì.

## Đã tự quyết

Agent ghi vào đây những chỗ SPEC chưa nói rõ mà mình đã chọn.

## Ý để sau

## Nhật ký

- 23/12/2026: thêm vào đợt 0 phần chỉnh dáng và chỉnh cách chụp ngay trên hình (`src/ui/edit/`, thử ở `#/thu/chinh`), SPEC bản 4, bốn màn mẫu `12` tới `15`. Đã chạy: test tính toán, test trình duyệt trên Chromium ở ba bề rộng. Chưa thử: iPhone thật.
- 23/12/2026: đợt 0. Có bộ máy vẽ 32 dáng, chín bố cục, đặt người theo khung của AI, câu lệnh và phần đọc trả lời AI, 11 màn mẫu, cảnh mẫu 3 tấm. Test chạy trên Chromium và WebKitGTK 2.52. Chưa thử: iPhone thật, một lần gọi AI thật.
