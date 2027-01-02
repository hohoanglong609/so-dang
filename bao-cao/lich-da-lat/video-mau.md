# Video mẫu cho lịch chụp Đà Lạt 6–7/1

Nhánh `claude/gracious-ptolemy-9ab7kl`, tách từ main 0e6f6f5.

## Kết quả

28 trên 43 góc có video, 15 góc chưa có. Tổng 60 đoạn lấy từ 55 video TikTok.

| Chỗ | Góc có video | Tổng số góc |
| --- | --- | --- |
| 1. Dốc Sương Nguyệt Ánh | 4 | 7 |
| 2. Thác Datanla | 4 | 6 |
| 3. Túi Mơ To | 6 | 8 |
| 4. Chợ đêm | 5 | 7 |
| 5. Hoàng Hôn Chiều | 4 | 7 |
| 6. Trúc Lâm, Tuyền Lâm | 5 | 8 |

## Đã làm

- Mỗi góc có video thêm mục "Video mẫu", ẩn sẵn. Bấm mới tải khung nhúng chính thức, rồi app gửi lệnh tua tới đúng giây. Dưới khung có dòng "Xem từ giây X", tên tài khoản, ngày đăng, ánh sáng và nút mở trên TikTok. TikTok báo lỗi thì app hiện câu chỉ sang nút đó.
- Mỗi chỗ thêm mục "Gợi ý đồ", rút từ đồ thấy trong các video của chỗ đó.
- Chữ hướng dẫn cũ giữ nguyên.
- Kho chỉ lưu đường dẫn và lời mô tả. Hình cắt từ video gửi riêng cho Long, không nằm trong kho.

## Soát

Một agent con chưa tham gia tìm video đã mở lại cả 56 video, tự chụp và tự nhìn đúng giây. Lượt đầu: 38 mục đạt, 22 mục phải sửa chữ hoặc giây, 2 mục phải bỏ (góc 1.2, và một video ở góc 2.1). Sửa xong soát lượt hai: đạt, thêm hai câu chỉnh nhỏ đã làm theo. Mã video của cả 56 video khớp mã khung nhúng TikTok trả về.

## Lệnh đã chạy

- `npm ci`: xong.
- `npm run check`: 51 file, 1.191 bài xanh, build được.
- Toàn bộ bài thử trình duyệt trên Chrome, chạy chia hai phần: 424 bài xanh, 1 bài bỏ qua sẵn, 1 bài đỏ.
- Bài đỏ là `e2e/backup.spec.ts:43` (sao lưu), cũng đỏ trên main ở máy này. Máy cloud không đặt bảng mã UTF-8 nên Chrome không đọc được file có dấu tiếng Việt trong đường dẫn. Chạy lại với `LANG=C.UTF-8 LC_ALL=C.UTF-8` thì xanh 3 trên 3 lần. Không phải lỗi của app.
- GitHub: Chrome 425 bài xanh, WebKit 424 bài xanh và 1 bài phải chạy lại.
- Bài chạy lại là `e2e/scene-review.spec.ts:351`, từng chập chờn y như vậy ngày 31/12/2026. Sau khi đánh dấu đã chụp, app ghi dấu trước rồi ghi bù chỗ đứng ngay sau, bài thử đọc đúng lúc ở giữa. Dữ liệu không mất. Bài thử giờ đợi cả hai nằm trong máy; tắt phần ghi bù của app thì bài vẫn đỏ.

## Chưa chắc, chưa thử được

- TikTok chặn khung nhúng từ máy cloud (lỗi quá nhiều lượt gọi). Chưa xem được video chạy trong app và chưa biết lệnh tua có ăn trên iPhone. Định dạng lệnh tua đã đối chiếu với đoạn trích trang tài liệu Embed Player của TikTok. Bài thử tự động dùng khung giả.
- Facebook và YouTube chặn đường tải video ở máy này. Instagram cũng chặn máy chủ hình. Vì vậy chỉ có video TikTok.
- Một số video đúng chỗ nhưng khác dáng hoặc thiếu một vật mốc, dòng "Xem từ giây X" ghi rõ chỗ khác.
- Hai video đăng quá 12 tháng: góc 6.7 (29/8/2025) và một video ở góc 6.8 (12/10/2025).
- Quán ở góc 5.3 (`@tn96193`) và 5.2 (`@dienodalat.py`) nhận ra qua chú thích và kiểu lan can, chưa có nguồn thứ hai.
- Tiêu đề góc 6.6 ghi "lan can gỗ", trong hai video trông giống ống sơn nâu. Chưa sửa vì chữ cũ phải giữ.
- Video có thể bị chủ xóa hoặc khóa bất cứ lúc nào.

## 15 góc chưa có video

| Góc | Lý do | Từ khóa đã thử |
| --- | --- | --- |
| 1.2 | Các video chỉ quay đỉnh dốc hoặc bậc đá rời bên đường, không thấy lối gỗ giữa cỏ lau. | dốc Sương Nguyệt Ánh lối gỗ mới; dốc Sương Nguyệt Ánh chụp ảnh tạo dáng; dốc Sương Nguyệt Ánh cỏ lau |
| 1.4 | Chỉ thấy một mẩu ghế đỏ trắng ở mép khung, không ai ngồi. | dốc Sương Nguyệt Ánh ghế ngắm hồ; ghế trắng đỏ; view triệu đô ghế ngồi; con dốc view hồ Xuân Hương ghế đỏ trắng |
| 1.5 | Cột đỏ trắng có hiện trong video khác, nhưng không có cúc họa mi phía trước và không ai tạo dáng. | dốc Sương Nguyệt Ánh cúc họa mi; hồ Xuân Hương cúc họa mi; Festival Hoa dốc Sương Nguyệt Ánh |
| 2.3 | Video tìm được đều đứng trên đá, không có ai ngồi trên tảng giữa vũng nước. | Datanla tảng đá; Datanla ngồi tảng đá áo trắng; Datanla falls sitting rock photo |
| 2.4 | Không có video người ngồi trên tảng lớn, vươn tay về thác. | thác Datanla tạo dáng; Datanla outfit; Datanla waterfall pose |
| 3.3 | Chỉ thấy nhà kính không người, hoặc hồ nước không có nhà kính. | Túi Mơ To nhà kính hồ nước lối gỗ; Túi Mơ To outfit; tuimoto dalat outfit |
| 3.4 | Có ghế gỗ trên bãi cỏ, không phải ghế trước sườn hoa. | Túi Mơ To vườn hoa ngồi ghế; Túi Mơ To cúc họa mi |
| 4.3 | Có video quay chợ từ trên cao nhưng không có người mẫu quay lưng ở lan can trong khung. | cầu Hongkong chợ đêm Đà Lạt nhìn xuống chợ quay lưng lan can; chợ đêm Đà Lạt nhìn từ trên cầu xuống |
| 4.6 | Không tìm được video có người ở cầu thang đèn lồng này. | cầu thang đèn lồng TASTY Đà Lạt; cầu thang đèn lồng chợ đêm Đà Lạt outfit |
| 5.4 | Thấy ghế bập bênh trong hai video, không ai ngồi. | Hoàng Hôn Chiều ghế bập bênh; Hoàng Hôn Chiều xích đu ghế gỗ; Hoàng Hôn Chiều outfit |
| 5.6 | Không tìm được video nào quay ghế trắng trên đồi. | Hoàng Hôn Chiều ghế trắng; Hoàng Hôn Chiều váy trắng; Hoàng Hôn Chiều Trại Mát |
| 5.7 | Không tìm được video nào quay cửa sổ tròn ở quán này. | Hoàng Hôn Chiều cửa sổ tròn; Hoàng Hôn Chiều outfit |
| 6.3 | Có cảnh hồ nhìn qua hàng thông nhưng không có người trong khung. | Thiền viện Trúc Lâm view hồ quay lưng; Thiền viện Trúc Lâm tạo dáng |
| 6.4 | Có luống cẩm tú cầu nhưng không có người và không thấy gác trống. | Thiền viện Trúc Lâm cẩm tú cầu; Thiền viện Trúc Lâm áo dài |
| 6.5 | Không tìm được video quay đúng lối đá này. | Thiền viện Trúc Lâm lối thông xuống bến; Thiền viện Trúc Lâm outfit chánh điện; Truc Lam pagoda dalat travel girl |

Thử thêm bản tiếng Anh cho từng chỗ: "Datanla waterfall pose", "tuimoto dalat outfit", "dalat night market ootd", "cloud hunting pose", "Truc Lam pagoda dalat travel girl".

## Ảnh màn hình

`man/` có bốn màn ở 390, và màn mở video ở 360, 430. Khung TikTok trong ảnh là khung trống, vì hình của người khác không được vào kho. SPEC chưa có mẫu cho phần này nên không có ảnh ghép.
