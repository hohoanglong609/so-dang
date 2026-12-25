# Bàn giao dự án Sổ Dáng cho Claude Duet

Bản 3, sửa 10 giờ 35 ngày 25/12/2026, bởi Claude trong khung chat. Trạng thái cũ đi rất nhanh: xem lại `TASKS.md` trên `main`, các nhánh `phieu/*` và yêu cầu gộp đang mở trước khi tin.

## Việc cho Duet

Làm từ trên xuống. Việc 1 và 2 làm được ngay, cùng lúc với phiên Claude Code.

**1. Canh "Phiên chạy thử".** Nó đang làm phiếu 2-5, gộp xong tự sang phiếu kế. Thứ tự mới từ sáng nay: 2-5, 2-6, 2-4, rồi đợt 3: 3-1, 3-2, 3-3, 3-4, 3-5. Phiếu 2-6 vừa thêm. Đợt 3 Long đã cho làm luôn, không đợi thử xong đợt 2.

- Nó định làm 2-4 mà 2-6 chưa gộp thì nhắn: `Có phiếu mới 2-6, làm trước 2-4. Đọc lại TASKS.md trên nhánh chính.`
- Mỗi phiếu gộp xong, đợi trang web lên bản mới rồi báo Long tối đa 4 dòng: xong gì, mở app bấm "Tải bản mới", thử một việc gì.
- Hết lượt thì đợi đúng giờ có lại, gửi `Làm liền`.
- Hai lần chạy Long đã dặn: 2 giờ 12 và 7 giờ 15 ngày 26/12/2026, giờ Việt Nam. Phiên đang dừng hoặc dở thì gửi `Làm liền`. Đang chạy thì thôi.
- 2-4 gộp xong mà phiên dừng lại thì gửi `Làm liền`, nó làm tiếp đợt 3. Mục "Long báo" có lỗi thì lỗi đi trước, phiếu đi sau. Hết 3-5 thì dừng, báo Long. Đợt 4 chưa được làm.

**2. Thử bản đang chạy bằng mắt người mới.** Theo `viec/thu-dot-2.md`: chín bài, có sẵn lệnh để thử đúng cỡ iPhone và thử lúc mất mạng. Làm trong việc riêng của Duet, đừng nhờ phiên Claude Code, để khỏi hao lượt của nó. Xong thì gửi Long 5 lỗi đáng sửa nhất, và gửi nguyên văn cả danh sách cho "Phiên chạy thử", nhờ ghi vào `bao-cao/dot-2/kiem-thu-duet.md` trước khi làm phiếu 2-4.

**3. Đi cùng Long lúc chụp thật.** Khi Long nhắn đang ở chỗ chụp, hỏi từng câu, mỗi tin một câu:

1. AI có trả lời không, đợi chừng bao lâu?
2. Người mẫu trong hình có đứng đúng sàn, đúng cỡ không?
3. App nói đứng cách mấy bước, bấm mấy x. Làm theo thì khung có giống hình không?
4. Chỗ nào có chiều sâu: app khoanh đúng vật không, hình ra có chiều sâu thật không?
5. Bạn được chụp có hiểu câu tạo dáng không, phải giải thích thêm câu nào?
6. Sang app Camera rồi quay lại, app có về đúng chỗ, còn đủ không?

Xin ảnh chụp màn hình của app, đừng xin ảnh có mặt người. Gom thành danh sách, gửi Long xem, rồi gửi phiên Claude Code ghi vào mục "Long báo" của `TASKS.md`.

**4. Bàn một ý với Long lúc rảnh.** Không có AI thì app chỉ biết cách "Tách khỏi nền". Ý mới: Long chạm vào cổng, lối đi, khóm hoa, vũng nước hay tòa tháp ngay trên ảnh, app soạn bài chiều sâu theo đúng vật đó. Hỏi Long ba câu: lúc AI im có hay gặp không; thích chạm một cái hay khoanh tay; có muốn dùng cả khi AI chọn nhầm vật không. Ghi lại câu trả lời để Long gửi khung chat viết phiếu.

**Duet không làm:** sửa mã, gộp, sửa SPEC và phiếu, trả lời thay Long ở việc xóa dữ liệu, tốn tiền, đưa thứ gì ra công khai. Hiện không còn việc nào đợi Long quyết. Ngày 25/12 Long đã đồng ý hai việc: xóa cảnh thì app bỏ hẳn ảnh của cảnh đó, và làm luôn đợt 3.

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

## Đang ở đâu, lúc 10 giờ 25 ngày 25/12

- Đã lên web: đợt 0, đợt 1, phiếu 2-0, 2-1, 2-2, 2-3. Từ sáng nay app đi được trọn đường từ chụp cảnh tới bài Cách chụp.
- 2-5 (chiều sâu trên màn hình): mã xong, đang chạy trọn bộ thử, chưa mở yêu cầu gộp.
- 2-6 (không mất gì khi ra ngoài, không AI vẫn có chiều sâu), 2-4 (nối và soát): chưa.
- Sau đó: đợt 3, năm phiếu ở `viec/dot-3.md`, đã được làm. Đợt 4 ở `viec/dot-4.md`, chưa.

## Ai quyết gì

| Việc | Ai |
| --- | --- |
| Duyệt hình, đổi hướng sản phẩm, xóa dữ liệu, tốn tiền, đưa thứ gì ra công khai | Long |
| Điều phối phiên, kiểm thử, gom ý và lỗi, soạn nháp phiếu | Duet |
| Bộ máy vẽ `src/ve/may/`, thư mục `mau/`, câu hỏi gửi AI, SPEC, phiếu chính thức | Khung chat |
| Viết mã theo phiếu | Claude Code |

Duet soạn được phiếu nháp theo khuôn `viec/2-5.md` (cần trước, đọc mục nào, file nào, việc, đạt khi, Long thử), gửi Long duyệt. Mỗi quyết định chỉ có một nơi ghi là kho này. Khung chat và Duet không nhớ giùm nhau: điều gì không nằm trong kho thì coi như chưa quyết.

## Cách điều phối

- Tối đa hai phiên Claude Code, mỗi phiên một phiếu. Lúc này một phiên là đủ, vì 2-5, 2-6, 2-4 phải đi lần lượt. Tới đợt 3 thì 3-3 (sao lưu) chạy cùng lúc với 3-1 hoặc 3-2 được.
- Trước khi nhắn vào phiên nào phải xem nó đang chạy hay đã dừng. Đang chạy thì chỉ nhắn hai loại tin ở việc 1 và 2.
- Phiên hỏi Long thì chuyển câu hỏi cho Long, không trả lời thay.
- Phiên bị đóng hẳn: báo Long mở phiên mới, đám mây, kho so-dang, gửi `Làm liền`. Phần đã đẩy lên GitHub còn nguyên.

## Bài học đã trả giá

- Không gửi khóa AI qua chat, không đưa vào kho. Kho công khai.
- Gộp xong xem email của lần gộp: phải là địa chỉ `noreply`. Từng lộ một lần, đã viết lại lịch sử.
- App đã mở một lần thì máy giữ bản cũ. Gộp xong đợi hai phút, ra màn đầu bấm "Tải bản mới".
- `src/ve/may/*.js` phải giống từng chữ với `mau/trang-mau/*.js`.
- Trong lúc chạy `npm run e2e` thì không sửa file nguồn, bài thử sẽ đỏ oan.
- GitHub báo xanh mà nhật ký có bài phải chạy lại (`flaky`) thì chưa chắc xanh. Phiếu 2-3 lọt một lỗi thật vì vậy.
- Chạy trên Chrome chưa chắc chạy trên iPhone. Phải có WebKit trên GitHub và Long thử máy thật.

## Chưa ai thử

- Câu hỏi AI bản mới (nắng, chiều sâu, máy thấp) với Gemini thật.
- Độ mượt của hình chiều sâu trên iPhone.
- Cài app, tắt mạng, mở lại, sang app Camera lâu rồi quay lại trên iPhone.
