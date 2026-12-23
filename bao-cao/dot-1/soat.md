# Soát đợt 1

Người soát: Claude trong khung chat, 23/12/2026. Đọc `bao-cao.md`, `kiem-thu.md`, hai bản soát SPEC và mã trên laptop ở commit `3e75c16`.

Kết luận: phần mã của đợt 1 đạt. Còn chờ Long thử trên iPhone và chấm 10 cảnh thật.

## Lỗi trong `kiem-thu.md`

| Lỗi | Xử lý |
| --- | --- |
| 1. Chỗ 3 bấm Trái mà bài nói chính giữa | Đã sửa trong `hinh.js`. Tay thò ra ngoài khung thì khung lùi thêm, người vẫn ở vạch trái. Thử 21 dáng một người, 3 cỡ khung, 2 phía: 126 trên 126 đúng phía |
| 2. Chỗ 5 bước 1 nói tiến, bảng Đứng nói lùi | Đã sửa cảnh mẫu, câu lệnh AI và phần đọc trả lời: `camera` nói lùi, tiến, số bước thì bỏ. Bước 3 đổi thành "Để người cao một phần ba khung" |
| 3. Nút hai màn chỉnh cao 40, 42 | Đã nâng lên 44, đo ở bề rộng 360. Vạch tiến độ giữ nguyên: nhìn cao 28 nhưng vùng bấm đã đủ 44, có test |

## Lỗi trong phần khóa mà `bao-cao.md` ghi

- Thả khung mà không mốc nào đúng vạch: đã sửa (`chotKhung`). Test 5 dáng, 25 mức kéo, lệch dưới 0,5 phần trăm khung.
- Đổi cỡ khung thì người nhảy về cột cũ: đã sửa, lấy cột gần nhất.
- Nhóm đứng xa mà vẫn nói chạm vai: đã sửa, nói khoảng cách thật.
- "Nghiêng mặt về phía sáng" cần cửa sổ: dáng này đứng đâu có sáng cũng được, đã thêm "không cần đồ" vào danh sách.
- Khựng khi kéo: đo trên cùng một máy, giả lập chậm 4 lần, nhịp dài nhất. Xoay 3D 227 còn 88 ms. Kéo tay 172 còn 145 ms. Kéo chân 244 còn 186 ms. Kéo nền xoay người 206 còn 135 ms. Kéo tay chân chưa xuống dưới 100 ms ở mức giả lập này, chờ số đo trên iPhone thật rồi mới quyết sửa tiếp. Số thô trong `do-khung.txt` là của bản cũ.

## Đã chạy

`npx tsc --noEmit` xanh, `npx vitest run` 375 test xanh, `npx vite build` xanh, `e2e` trên Chromium 72 trên 72 xanh. WebKit chưa chạy lại với bản này.
