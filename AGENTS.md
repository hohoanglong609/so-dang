# Luật cho mọi agent

Web app cài lên iPhone: chụp vài tấm tổng quát của một chỗ, app chỉ chỗ đứng, dáng cho người mẫu và cách chụp cho người chụp. Người quyết định là Long. Nói với Long bằng tiếng Việt, gọi "Anh", báo cáo ngắn, không dùng thuật ngữ khi có từ thường.

Vai: Claude trong khung chat viết SPEC và phiếu rồi soát kết quả. Claude Code viết mã, trên laptop hoặc trên cloud. Antigravity kiểm thử khi Long ngồi ở laptop; Long ở ngoài thì GitHub và một phiên Claude Code khác kiểm thử. Cách giao việc nằm trong `TASKS.md`.

## Đọc trước

1. `SPEC.md` là luật của sản phẩm. Phiếu trong `viec/` nói đọc mục nào thì mục đó bắt buộc.
2. `mau/man-hinh/*.jpg` là hình Long đã xem. `mau/trang-mau/` là phần chuyển động Long đã duyệt. `#/thu/chinh` là phần chỉnh ngay trên hình đang chạy thật.
3. SPEC và phiếu nói khác nhau, hoặc thiếu thông tin làm đổi kết quả: chọn cách sát SPEC nhất, làm tiếp, ghi vào mục "Đã tự quyết" của `TASKS.md`. Chỉ dừng hỏi khi việc đó xóa dữ liệu, tốn tiền hoặc đưa thứ gì ra công khai.

## Khóa, không được đụng

4. `src/ve/may/` và `mau/`. Thấy sai thì ghi vào báo cáo, không tự sửa. Không sửa `tests/may-ve.test.ts`, `tests/chinh-dang.test.ts`, `tests/chinh-chup.test.ts` cho qua. `src/ui/edit/` có sẵn, dùng nguyên; gặp lỗi thật thì sửa, kèm test và ghi vào báo cáo. `SPEC.md` và `viec/` do Claude trong khung chat viết, agent code chỉ đánh dấu ô đã xong trong phiếu.
5. Không đưa vào kho mã: khóa API, ảnh có người thật, ảnh lấy từ mạng, file sao lưu. Kho sẽ công khai. Không hỏi xin khóa của Long; Long tự dán vào app.
6. Trên laptop: không đẩy lên GitHub khi Long chưa bảo. Trên cloud: chỉ đẩy nhánh của phiếu đang làm, rồi vào nhánh chính bằng yêu cầu gộp. Ở đâu cũng vậy: không xóa nhánh, không đổi cài đặt của kho, không cài thêm thư viện khi Long chưa đồng ý.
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

## Làm trên cloud

Áp dụng khi phiên chạy trên cloud (biến `CLAUDE_CODE_REMOTE` là `true`). Lúc này Long ở ngoài, chỉ có điện thoại, đọc lướt.

**Long nhắn ngắn, hiểu thế này:**

- "Làm tiếp": lấy phiếu đầu tiên trong bảng "Phiếu đang làm" của `TASKS.md` mà có đủ ba điều: chưa `xong` trên nhánh chính; mọi phiếu ở mục "Cần trước" của nó đã gộp; không phiên nào khác đang làm, tức là nhánh của phiếu đó không được đẩy trong 90 phút qua, trừ nhánh của chính phiên này. Phiếu đang dở thì làm từ "Bước tiếp theo" trong file tiến độ, trên nhánh cũ. Mỗi lần "Làm tiếp" một phiếu, xong thì dừng. Không còn phiếu nào làm được thì nói một câu đang đợi phiếu nào rồi dừng. Long dùng mãi một phiên, giữa hai phiếu gửi `/clear`.
- "Làm liền": làm hết các phiếu còn lại, chọn phiếu như "Làm tiếp", phiếu này gộp xong mới sang phiếu kế. Để phiên chính khỏi đầy ngữ cảnh: mỗi phiếu giao một agent phụ mới làm trọn, một agent phụ khác soát; phiên chính chỉ đọc tóm tắt, mở yêu cầu gộp, đợi GitHub, gộp. Dừng khi gặp việc ở mục 3, khi GitHub đỏ mà sửa hai lần chưa xong, hoặc khi hết phiếu.
- "Tới đâu rồi?": trả lời tối đa 4 dòng, không làm gì thêm.
- "Kiểm thử phiếu 2-1": làm theo mục "Kiểm thử" bên dưới trên nhánh của phiếu đó, ghi vào `bao-cao/dot-2/kiem-thu-2-1.md`. Hội thoại này không được là hội thoại đã viết phiếu đó; đã `/clear` thì được.
- "Đừng gộp": dừng ở yêu cầu gộp, đợi Long.

**Cách làm:**

- Trước khi làm: `git fetch`. Hai phiên chạy cùng lúc được, mỗi phiên một phiếu. Không sửa file riêng của phiếu mà phiên khác đang làm. File chung (`src/app/App.tsx`, `src/ui/app.css`, `TASKS.md`, báo cáo) thì chỉ thêm phần của mình. Lúc có phiên khác đang chạy thì ghi tiến độ vào file riêng, ví dụ `bao-cao/dot-2-tien-do-2-3.md`.
- Trước khi gộp: lấy nhánh chính mới nhất về nhánh của mình. Vướng thì giữ cả hai phần, chạy lại bài thử, đợi GitHub xanh lại rồi mới gộp.
- Nhánh tên `phieu/2-1`, tách từ nhánh chính mới nhất. Xong mỗi việc nhỏ chạy đúng thì commit rồi đẩy ngay. Máy cloud có thể bị thu lại bất cứ lúc nào, phần chưa đẩy là mất.
- Trước khi hết lượt hoặc trước việc dài: ghi file tiến độ, commit, đẩy.
- Máy cloud chỉ có Chrome. `npm run e2e` ở đó chạy một trình duyệt. GitHub chạy cả Chrome và WebKit khi có yêu cầu gộp.
- `gh pr` không chạy được trên cloud. Dùng công cụ GitHub có sẵn của phiên, hoặc `gh api repos/<chủ>/<kho>/pulls`.
- Đủ mục "Đạt khi" thì mở yêu cầu gộp vào nhánh chính, tên "Phiếu 2-1: app trên máy". Nội dung tiếng Việt, tối đa 15 dòng: làm được gì, Long thử gì trên iPhone, chỗ tự quyết, chưa thử gì, đường dẫn tới ba ảnh màn hình đáng xem nhất trong `bao-cao/`.
- Đợi GitHub kiểm. Đỏ thì tìm nguyên nhân thật rồi sửa. Xanh mà nhật ký ghi có bài phải chạy lại (`flaky`) thì vẫn tìm nguyên nhân trước khi gộp: phiếu 2-3 từng lọt một lỗi thật vì vậy. Xanh hết thì tự đọc lại toàn bộ thay đổi một lượt như người soát, rồi gộp, trừ khi Long đã nói "Đừng gộp". Gộp xong đổi trạng thái phiếu thành `xong`, bản mới tự lên trang web sau vài phút.
- Gộp xong xem `git log -1 --format=%ae origin/main`. Không phải địa chỉ `noreply` thì email thật của Long vừa ra công khai: báo Long ngay, chưa gộp thêm gì.
- Cần Long quyết mà Long chưa trả lời: chọn cách dễ đổi lại nhất, ghi vào "Đã tự quyết", làm tiếp. Chỉ dừng chờ với việc ở mục 3.
- Báo xong tối đa 6 dòng: đường dẫn trang web, một việc cần Long thử, chỗ nào chưa chắc.

## Kiểm thử

Khi Long gõ "Kiểm thử viec/dot-N.md" hoặc "Kiểm thử phiếu 2-1": chỉ chạy, bấm thử và ghi. Không sửa mã, không sửa test, không sửa phiếu.

21. Chạy `npm run check` và `npm run e2e`, ghi lại kết quả thật. PowerShell chặn thì gọi `npm.cmd`. Báo thiếu trình duyệt thì chạy `npx.cmd playwright install chromium webkit` một lần (Long đã đồng ý).
22. Mở app ở 390 × 844 rồi 360 × 780. Làm từng dòng của phiếu và mục "Đạt khi". Đặt từng màn cạnh `mau/man-hinh/`.
23. Thử cách dùng sai: bấm liên tục, kéo ra ngoài màn hình, chữ thật dài, bỏ trống, tắt mạng giữa chừng, ảnh hỏng, quay lại rồi đi tới, mở hai cảnh liền nhau.
24. Ghi `bao-cao/dot-N/kiem-thu.md`, lỗi nặng đứng trước. Mỗi lỗi: màn nào, các bước gặp lại, thấy gì, đáng ra phải sao, mức nặng, vừa hoặc nhẹ, ảnh chụp để cùng thư mục. Không có lỗi thì ghi đã thử những gì.
25. Đổi trạng thái của đợt trong `TASKS.md` thành `chờ soát`.
