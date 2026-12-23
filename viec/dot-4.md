# Đợt 4: soát trước khi dùng thật

**Cần trước:** đợt 1, 2, 3 xong. **Đọc:** toàn bộ SPEC.

Bảy góc chạy song song bằng workflow, báo cáo ở `bao-cao/dot-4/`. Mỗi góc dưới đây giao cho một agent chưa viết phần đó. Mỗi agent chỉ tìm và ghi, không sửa. Mỗi lỗi phải có bước gặp lại, hình hoặc số đo. Một agent khác thử lại từng lỗi, lỗi thật mới đưa vào danh sách sửa.

- [ ] **Đúng quy trình:** đi 7 bước ở SPEC mục 3 với 1, 2, 3 người; 1, 3, 5 tấm; ảnh dọc và ngang; mọi nhánh không có AI.
- [ ] **Đúng chữ và số:** đọc hết chữ trên mọi màn: chính tả, chữ Anh sót lại, câu có "trái", "phải" sai phía, câu nói một đằng hình vẽ một nẻo. So 20 chỗ ngẫu nhiên giữa chữ, hình đứng đâu và khung.
- [ ] **Chỉnh trên hình:** 10 chỗ với 1, 2, 3 người, đứng và ngồi. Mỗi chỗ kéo đủ các chấm ở cả hai cách nhìn, đủ các nút của Chỉnh cách chụp, rồi xem lại hai bài: câu nói, hình vẽ và khung phải khớp nhau. Lưu, tắt app, mở lại, về gốc.
- [ ] **Đẹp:** so mọi màn với mẫu ở 360, 390, 430; trạng thái trống, đang tải, lỗi, chữ dài nhất, 3 người, khung ngang; khoảng cách, thẳng hàng, chữ bị cắt.
- [ ] **iPhone:** từng dòng của SPEC mục 11, tìm trong mã và trong `dist`; bộ nhớ khi mở liền 20 cảnh; quay lại từ app khác.
- [ ] **Người dùng khó:** chỉ bàn phím, VoiceOver (tên nút, thứ tự, thông báo đổi bước), chữ hệ thống phóng to, Giảm chuyển động, tay che nửa dưới màn hình.
- [ ] **Bền:** hết chỗ lưu, ảnh hỏng, ảnh 48 MP, đóng app giữa lúc lưu, hai cảnh phân tích cùng lúc, đồng hồ máy sai.
- [ ] Sửa hết lỗi thật, thêm test cho từng lỗi, chạy lại từ đầu.

## Đạt khi

- `npm run check`, `npm run e2e` xanh. Danh sách lỗi còn lại nằm trong `TASKS.md`, xếp nặng trước.

## Long, trên iPhone

- [ ] Ra ngoài chụp thử 10 chỗ với một người bạn, làm đúng theo app. Đạt khi 8 tấm đúng dáng, đúng khung mà không phải hỏi thêm.
- [ ] Để app qua một đêm, mở lại: dữ liệu còn đủ.
- [ ] Một người bạn dùng Android mở và đi hết quy trình.
