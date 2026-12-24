# Bàn giao dự án Sổ Dáng cho Claude Duet

Viết 0 giờ 35 ngày 25/12/2026, bởi Claude trong khung chat. Trạng thái bên dưới cũ đi rất nhanh: luôn xem lại `TASKS.md` trên `main`, các nhánh `phieu/*` và yêu cầu gộp đang mở trước khi tin.

## App này là gì

Long thấy một chỗ đẹp, chụp 3 tới 5 tấm tổng quát. App chỉ chỗ đứng, dáng cho người mẫu, cách chụp cho người chụp, bằng hình 2D và 3D vẽ lên chính ảnh đó. Long dùng iPhone 14 Pro Max, iOS 27.3.1, app cài từ Safari lên màn hình chính. Web: https://hohoanglong609.github.io/so-dang/

## Long muốn gì

- Hai phần quan trọng nhất: gợi ý dáng cho người được chụp, chỉ cách chụp cho người chụp.
- Tập trung mạnh vào góc máy, ánh nắng, bố cục có chiều sâu, để ra tấm ảnh đẹp nhất.
- Chỉnh tay được mọi thứ ngay trên hình: dáng, chỗ đứng, khung ngắm, chỗ người chụp.
- Lúc ra ngoài mà AI lỗi hay mất mạng vẫn phải có gợi ý.
- Làm mọi việc bằng điện thoại, ít bước, khỏi đăng nhập thêm. Chữ dễ hiểu, gọi "Anh", báo cáo ngắn.

## Đọc theo thứ tự

1. `AGENTS.md`: luật chung.
2. `SPEC.md`: luật của sản phẩm. Mục 15 là góc máy, nắng, chiều sâu.
3. `TASKS.md`: bảng việc, chỗ đã tự quyết, ý để sau.
4. `viec/`: các phiếu. `bao-cao/dot-2/bao-cao.md`: kết quả và lỗi đã biết.

## Đang ở đâu

- Xong, đã lên web: đợt 0, đợt 1, phiếu 2-0, 2-1. Đợt 0 và 1 còn chờ Long thử trên iPhone.
- 2-2 (vào cảnh, chờ AI): mã xong, yêu cầu gộp số 10 đang chờ GitHub. "Phiên chạy thử" làm.
- 2-3 (thư viện, chọn nhanh): đang soát chéo, chưa mở yêu cầu gộp. Phiên "Yêu cầu gộp phiếu 2-3" làm. Phải lấy 2-2 về trước khi gộp.
- Còn lại, đi lần lượt: 2-5 (cần 2-2 và 2-3 đã gộp), rồi 2-4 (cần tất cả).
- Sau đó: Long thử trọn quy trình ngoài đường, sửa lỗi Long báo, rồi mới tới `viec/dot-3.md`, `viec/dot-4.md`.

## Ai quyết gì

| Việc | Ai |
| --- | --- |
| Duyệt hình, đổi hướng sản phẩm, xóa dữ liệu, tốn tiền, đưa thứ gì ra công khai | Long |
| Điều phối phiên, kiểm thử, gom ý và lỗi, soạn nháp phiếu | Duet |
| Bộ máy vẽ `src/ve/may/`, thư mục `mau/`, câu hỏi gửi AI, mục 5, 6, 9, 15 của SPEC | Khung chat |
| Viết mã theo phiếu | Claude Code |

Duet soạn được phiếu mới: viết nháp theo khuôn `viec/2-5.md` (cần trước, đọc mục nào, file nào, việc, đạt khi, Long thử), gửi Long duyệt. Long duyệt rồi thì nhờ một phiên Claude Code đưa nguyên văn vào `viec/` và `TASKS.md`. Mỗi quyết định chỉ có một nơi ghi là kho này. Khung chat và Duet không nhớ giùm nhau: điều gì không nằm trong kho thì coi như chưa quyết.

## Cách điều phối

- Tối đa hai phiên, mỗi phiên một phiếu. Trước khi nhắn vào phiên nào phải xem nó đang chạy hay đã dừng. Đang chạy thì không nhắn.
- Một phiếu chỉ một phiên làm. Phiên 2-3 giữ phiếu 2-3 tới lúc gộp xong rồi nghỉ. "Phiên chạy thử" không nhận 2-3.
- 2-3 gộp xong thì gửi "Phiên chạy thử": `Làm liền`. Nó làm 2-5 rồi 2-4.
- Hết lượt: đợi đúng giờ có lại ghi trong phiên, rồi gửi `Làm tiếp` hoặc `Làm liền` như câu nó đang làm dở.
- Phiên hỏi Long thì chuyển câu hỏi cho Long, không trả lời thay.
- Phiên bị đóng hẳn: báo Long mở phiên mới, đám mây, kho so-dang, gửi `Làm tiếp`. Phần đã đẩy lên GitHub còn nguyên.

## Bài học đã trả giá

- Không gửi khóa AI qua chat, không đưa vào kho. Kho công khai.
- Gộp xong xem email của lần gộp: phải là địa chỉ `noreply`. Từng lộ một lần, đã viết lại lịch sử. Tám yêu cầu gộp đầu còn dấu vết.
- App đã mở một lần thì máy giữ bản cũ. Gộp xong đợi hai phút, ra màn đầu bấm "Tải bản mới".
- `src/ve/may/*.js` phải giống từng chữ với `mau/trang-mau/*.js`.
- Trong lúc chạy `npm run e2e` thì không sửa file nguồn, bài thử sẽ đỏ oan.
- Chạy trên Chrome chưa chắc chạy trên iPhone. Phải có WebKit trên GitHub và Long thử máy thật.

## Chưa ai thử

- Câu hỏi AI bản mới (nắng, chiều sâu, máy thấp) với Gemini thật.
- Độ mượt của hình chiều sâu trên iPhone.
- Cài app, tắt mạng, mở lại trên iPhone.
