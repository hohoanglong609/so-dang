# Luật cho mọi agent

Web app cài lên iPhone: chụp vài tấm tổng quát của một chỗ, app chỉ chỗ đứng, dáng cho người mẫu và cách chụp cho người chụp. Người quyết định là Long. Nói với Long bằng tiếng Việt, gọi "Anh", báo cáo ngắn, không dùng thuật ngữ khi có từ thường.

Vai: Claude trong khung chat viết SPEC và phiếu rồi soát kết quả. Claude Code viết mã. Antigravity kiểm thử. Cách giao việc nằm trong `TASKS.md`.

## Đọc trước

1. `SPEC.md` là luật của sản phẩm. Phiếu trong `viec/` nói đọc mục nào thì mục đó bắt buộc.
2. `mau/man-hinh/*.jpg` là hình Long đã xem. `mau/trang-mau/` là phần chuyển động Long đã duyệt. `#/thu/chinh` là phần chỉnh ngay trên hình đang chạy thật.
3. SPEC và phiếu nói khác nhau, hoặc thiếu thông tin làm đổi kết quả: chọn cách sát SPEC nhất, làm tiếp, ghi vào mục "Đã tự quyết" của `TASKS.md`. Chỉ dừng hỏi khi việc đó xóa dữ liệu, tốn tiền hoặc đưa thứ gì ra công khai.

## Khóa, không được đụng

4. `src/ve/may/` và `mau/`. Thấy sai thì ghi vào báo cáo, không tự sửa. Không sửa `tests/may-ve.test.ts`, `tests/chinh-dang.test.ts`, `tests/chinh-chup.test.ts` cho qua. `src/ui/edit/` có sẵn, dùng nguyên; gặp lỗi thật thì sửa, kèm test và ghi vào báo cáo. `SPEC.md` và `viec/` do Claude trong khung chat viết, agent code chỉ đánh dấu ô đã xong trong phiếu.
5. Không đưa vào kho mã: khóa API, ảnh có người thật, ảnh lấy từ mạng, file sao lưu. Kho sẽ công khai. Không hỏi xin khóa của Long; Long tự dán vào app.
6. Không đẩy lên GitHub, không xóa nhánh, không cài thêm thư viện khi Long chưa đồng ý.
7. Không dùng tên, logo, hình của app Pose Book.

## Khi viết mã

8. Việc của phiếu chia theo phần, mỗi phần có danh sách file riêng. Hai agent chạy cùng lúc không sửa chung một file. Chỉ agent nối cuối đợt sửa `src/app/App.tsx`.
9. Viết test trước cho phần logic. Logic nằm ở `src/core`, `src/data`, `src/ai`: không import React.
10. App chỉ lấy bộ máy vẽ qua `src/ve/index.ts`.
11. Mỗi màn làm xong phải mở bằng trình duyệt ở 390 × 844, chụp màn hình, đặt cạnh ảnh mẫu tương ứng rồi nhìn. Lệch thứ tự, chữ, cỡ, màu, khoảng cách thì sửa. Thử thêm bề rộng 360 và 430.
12. Chữ trên màn hình lấy nguyên văn từ SPEC, phiếu và mẫu. Tên biến, tên file mới, commit viết tiếng Anh; giá trị có sẵn như `toan_than` giữ nguyên.
13. Đọc SPEC mục 11 trước khi dùng một API trình duyệt mới. Chạy trên Chrome chưa có nghĩa là chạy trên iPhone.
14. Máy của Long chạy Windows. Lệnh trong `package.json` và hướng dẫn cho Long phải chạy được trên PowerShell, không dùng `rm`, `cp`, `export`. `XEM-TREN-IPHONE.cmd` phải luôn chạy được.
15. Không thêm tính năng, màn hình ngoài SPEC. Ý hay thì ghi vào "Ý để sau" trong `TASKS.md`.

## Xong nghĩa là

16. `npm run check` xanh (kiểm kiểu, test, build) và `npm run e2e` xanh.
17. Một agent khác, chưa viết phần đó, đã đọc lại mã và tự bấm thử theo mục "Đạt khi". Lỗi tìm ra đã sửa.
18. Có `bao-cao/dot-N/bao-cao.md`: phần đã làm, lệnh đã chạy kèm kết quả, chỗ tự quyết, việc chưa thử được. Có `bao-cao/dot-N/man/`: mỗi màn, mỗi trạng thái của đợt một ảnh JPEG 390 × 844, và `bao-cao/dot-N/ghep/`: ảnh đó đặt cạnh mẫu. Claude trong khung chat soát bằng những file này. Ảnh chỉ dùng cảnh mẫu, không dùng ảnh của Long.
19. `TASKS.md` đã cập nhật trạng thái và một dòng nhật ký. Mã đã commit.
20. Báo Long: làm được gì, mở thế nào để xem, phần nào phải thử trên iPhone thật. Chưa thử thì nói là chưa thử.

## Bàn giao, phòng khi hết lượt giữa chừng

- Mỗi đợt có `bao-cao/dot-N-tien-do.md`: đã xong, đang dở, bước tiếp theo, kết quả lệnh gần nhất. Xong một việc nhỏ chạy đúng thì cập nhật file này rồi commit ngay. Trước việc dài thì commit trước, phần chưa chạy đúng ghi "DỞ:" ở đầu và nói còn thiếu gì.
- Mở phiên mới hoặc vừa nén ngữ cảnh: đọc phiếu, file tiến độ, `git log`, `git status`, rồi làm từ "Bước tiếp theo". Không làm lại việc đã xong.
- Mỗi lúc chỉ một agent làm trong thư mục này. `npm run dev`, `XEM-TREN-IPHONE.cmd` và `npm run e2e` không chạy cùng lúc.

## Kiểm thử

Khi Long gõ "Kiểm thử viec/dot-N.md": chỉ chạy, bấm thử và ghi. Không sửa mã, không sửa test, không sửa phiếu.

21. Chạy `npm run check` và `npm run e2e`, ghi lại kết quả thật. PowerShell chặn thì gọi `npm.cmd`. Báo thiếu trình duyệt thì chạy `npx.cmd playwright install chromium webkit` một lần (Long đã đồng ý).
22. Mở app ở 390 × 844 rồi 360 × 780. Làm từng dòng của phiếu và mục "Đạt khi". Đặt từng màn cạnh `mau/man-hinh/`.
23. Thử cách dùng sai: bấm liên tục, kéo ra ngoài màn hình, chữ thật dài, bỏ trống, tắt mạng giữa chừng, ảnh hỏng, quay lại rồi đi tới, mở hai cảnh liền nhau.
24. Ghi `bao-cao/dot-N/kiem-thu.md`, lỗi nặng đứng trước. Mỗi lỗi: màn nào, các bước gặp lại, thấy gì, đáng ra phải sao, mức nặng, vừa hoặc nhẹ, ảnh chụp để cùng thư mục. Không có lỗi thì ghi đã thử những gì.
25. Đổi trạng thái của đợt trong `TASKS.md` thành `chờ soát`.
