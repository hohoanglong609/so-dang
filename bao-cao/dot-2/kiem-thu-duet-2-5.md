# Kiểm thử phiếu 2-5 (Duet)

Ngày 25/12/2026. Bản web https://hohoanglong609.github.io/so-dang/ sau khi gộp PR #13 (main edb0988). Trình duyệt đám mây, cỡ nhỏ nhất 500x844, có xoay ngang 992x600. Không dùng khóa AI. Cảnh dùng: cảnh mẫu "Góc máy, nắng và chiều sâu" (#/canh/mau-sau) và thư viện Dáng, tab Chiều sâu và Góc máy. Chưa tải ảnh thật nào lên.

## Phần chạy được

- Hai tab Chiều sâu và Góc máy hiện đủ. Đi đủ 6 thẻ chiều sâu (tách nền, nền xa, tiền cảnh, đường dẫn, khung trong khung, soi bóng) và thẻ Máy ngang gối: thẻ nào cũng chạy hết bài, tới "Xem lại từ đầu".
- Ảnh các thẻ Nắng tải ra khi cuộn tới.
- "So hai cách" ở cảnh mẫu chỗ 1: hai hình khác nhau rõ (bản chiều sâu tòa tháp to, nền mờ). Chạm hình Chụp thường thì bài đổi theo.
- Bật tắt "Có chiều sâu"/"Chụp thường": tắt rồi bật lại ra đúng bài cũ. Chụp thường còn giữ khi đổi chỗ 1 sang 2 rồi về 1, khi xoay ngang rồi dọc, và khi về trang Cảnh rồi vào lại.

## Lỗi

1. **Chỉnh về 1x mà bài vẫn dạy chiều sâu, So hai cách ra hai bên giống hệt**
   - Màn: cảnh mẫu, chỗ 1, Cách chụp, Có chiều sâu.
   - Bước: bấm Chỉnh cách chụp, đổi zoom 3x sang 1x, bấm Xong, rồi bấm So hai cách.
   - Thấy: bố cục vẫn ghi "kéo nền lại gần"; bước 1 là "Đừng đứng gần rồi để 1x" mà bước kế là "Tiến 2 bước", "Để 1x". Hộp So hai cách ghi cả hai bên "Cách 3 bước, bấm 1x", bên chiều sâu nền vẫn mờ. Nút bật tắt lúc này không còn nghĩa.
   - Đáng ra: đã chỉnh tay thì bài bỏ bước "Đừng" trái với chỉnh sửa (hoặc báo "bạn đã chỉnh, không còn kiểu chiều sâu"), và So hai cách không ghi hai dòng giống nhau.
   - Mức: vừa, nặng nhất trong đợt này.
   - Ảnh: 03-chinh-1x-van-ghi-dung-de-1x.png, 04-so-hai-cach-sau-chinh-1x-giong-nhau.png

2. **Số bước đứng không khớp giữa các chỗ**
   - Màn: cảnh mẫu chỗ 1, Có chiều sâu; hộp So hai cách; thư viện Chiều sâu, thẻ Nền xa.
   - Thấy: bài trong cảnh nói "Lùi 3 bước". So hai cách ghi chiều sâu "Cách 8 bước, bấm 3x", thường "Cách 3 bước, bấm 1x". Bài trong thư viện nói "Đứng cách 8 bước". Một bên đếm thêm, một bên đếm tổng.
   - Đáng ra: cùng một cách đếm ở mọi chỗ, ví dụ "Lùi 5 bước (cách người 8 bước)".
   - Mức: vừa.
   - Ảnh: 02-so-hai-cach-lui-3-buoc-cach-8-buoc.png

3. **Bước "Đừng" vẽ trên nền hồng trống, không có cảnh**
   - Màn: thẻ Tiền cảnh ("Đừng dí máy sát mặt"), Soi bóng, Máy ngang gối, và bài Chụp thường ở cảnh mẫu ("Đừng ngồi thụp xuống rồi chĩa máy lên").
   - Thấy: hình người đứng giữa nền hồng, không có phố, không có nước. Bài chiều sâu cùng chỗ thì bước "Đừng" có cảnh đầy đủ. Bước 2 Soi bóng ghi "Sát mặt nước" mà hình không có nước.
   - Đáng ra: bước "Đừng" vẽ trên cùng cảnh để thấy sai ở đâu; bài Soi bóng có mặt nước.
   - Mức: vừa.
   - Ảnh: 01-soi-bong-buoc-dau-nen-hong-trong.png, soi-bong-nuoc-buoc-2-khong-co-nuoc.png

4. **Thẻ Tiền cảnh tự cãi nhau**
   - Màn: thư viện, Chiều sâu, Tiền cảnh.
   - Thấy: bước "Đừng dí máy sát mặt" rồi bước sau "Đưa máy sát khóm dương xỉ". Hình cuối là cận mặt trên bức tường cam phẳng, còn ảnh thẻ là toàn thân ngoài phố. Thẻ ghi "2x hoặc 3x", bài ghi "Bấm 3x".
   - Đáng ra: nói rõ sát lá chứ không sát mặt người; hình cuối giống ảnh thẻ; số zoom thống nhất.
   - Mức: vừa.

5. **Tên thẻ và lời dặn Góc máy trái nhau**
   - Màn: thư viện, tab Góc máy.
   - Thấy: thẻ "Máy ngang gối" mở ra bài tên "Góc máy thấp". Thẻ "Máy ngang gối" bảo chụp dáng đứng toàn thân, thẻ "Máy ngang hông" cũng bảo "chụp toàn thân thì hạ máy ngang hông". Người đọc không biết chọn cái nào.
   - Đáng ra: tên bài giống tên thẻ; hai thẻ nói rõ khi nào gối, khi nào hông.
   - Mức: vừa.

6. **Ảnh thẻ không khớp chữ**
   - Thẻ "Máy cao hơn đầu" ghi chỉ dùng cho dáng ngồi mà ảnh là người đứng.
   - Cùng một ảnh (ok-1x) bị gạch ✗ ở tab Chiều sâu nhưng lại là ảnh mẫu đúng ở thẻ "Zoom 1x".
   - Mức: nhẹ.

7. **Chụp thường làm mất dòng Đứng và đổi chỗ đặt người**
   - Màn: cảnh mẫu chỗ 1, bấm Chụp thường.
   - Thấy: dòng "Đứng: Giữa phố, quay về tòa tháp" biến mất; "Đặt người ở" tự nhảy Trái sang Giữa. Bật lại chiều sâu thì về Trái.
   - Đáng ra: dòng Đứng giữ nguyên (chỗ đứng không đổi); nếu đổi vị trí người thì nói lý do.
   - Mức: nhẹ.

8. **Chữ khó hiểu**
   - "Đứng: Giữa phố, quay về tòa tháp": người mẫu quay về tháp hay người chụp quay về tháp? Đọc như người mẫu quay lưng.
   - "Ngược sáng: kéo mặt trời lên" là chữ nghề, người mới không hiểu.
   - Bài Chụp thường ghi "Còn cách khoảng 1,8 m" trong khi nhãn ghi "Cách 3 bước".
   - Mức: nhẹ.

9. **Bài vẫn chạy sau hộp So hai cách**
   - Mở So hai cách thì bài phía sau vẫn đổi bước, chữ đầu trang nhảy. Nên tạm dừng khi hộp đang mở.
   - Mức: nhẹ.

10. **Khung 3x cắt đỉnh tháp**
    - Màn Chỉnh cách chụp ở 3x: đỉnh tòa tháp sát mép trên. Hình cuối bài Nền xa: đỉnh tháp nằm dưới dấu ✓.
    - Mức: nhẹ.

11. **Cảnh mẫu chiều sâu khó tìm**
    - Cảnh "Góc máy, nắng và chiều sâu" chỉ mở được từ Cài đặt > Kiểm tra máy. Long thử bước 1 cần mở nó, nên đáng có lối từ trang Cảnh hoặc thư viện.
    - Mở #/canh/mau-sau không kèm ?cho=1 thì ra trang trắng.
    - Mức: nhẹ.

## Lỗi cũ (đợt 2) còn đó

- #5: nhãn "Máy ngang" cạnh hàng Gối/Hông/Ngực/Mắt trong Chỉnh cách chụp.
- #13: bài Chụp thường "Đừng ngồi thụp xuống" rồi ở chỗ khác lại "Quỳ một gối" (bài chiều sâu chỗ 1 sau khi chỉnh cũng ghi "Quỳ một gối").
- #12: trang Cảnh vẫn hai cảnh cùng tên "Cảnh mới".

## Chưa thử được

- npm run e2e và kịch bản ảnh 360/390/430: máy không tải được trình duyệt cho Playwright. Trình duyệt đám mây không thu nhỏ dưới 500 px. Cần Long mở trên iPhone.
- "Không lỗi trong bảng điều khiển": không có công cụ đọc bảng điều khiển.
- Tắt mạng.
- So hai cách ở cảnh thật từ ảnh Long chụp.
- Đi đủ 7 chỗ của cảnh mẫu xem hình có giật không: chỉ đi chỗ 1 và 2; độ mượt phải xem trên iPhone thật.
