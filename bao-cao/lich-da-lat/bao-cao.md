# Lịch chụp Đà Lạt 6–7/1

Nhánh `phieu/lich-da-lat-6-7-1`, tách từ main 58fd39f.

## Đã làm

- Dữ liệu `src/data/trips/da-lat-6-7-1.json` lấy từ Doc "Đà Lạt 6–7/1: 6 chỗ chụp" bản đã chỉnh giờ trả phòng 19:00. Có lịch hai ngày theo giờ, 6 chỗ, 43 góc (7, 6, 8, 7, 7, 8). Mỗi góc có giờ, người mẫu, người chụp, zoom, mặc gì, ghi chú. Có phương án B, mang theo, mẹo iPhone, chưa chắc.
- Khuôn dữ liệu kiểm bằng Zod trong `src/data/types.ts`, đọc qua `src/data/trips.ts`. Zoom ghi ở chip phải có trong dòng Ống.
- Màn `#/lich/da-lat-6-7-1`: danh sách 6 chỗ, lịch từng ngày (dòng có chỗ bấm vào được), phương án B và các mục còn lại.
- Màn `#/lich/da-lat-6-7-1/cho-N`: trước khi tới, các góc mở từng cái, phần sau, đường tới điểm trong mục Địa điểm, nút sang chỗ trước và chỗ sau.
- Danh sách Đà Lạt có dòng "Lịch chụp Đà Lạt 6–7/1" trên ô tìm. Điểm nào có trong lịch thì hiện mục "Có trong lịch Đà Lạt 6–7/1".

## Lệnh đã chạy

- `npm ci`: xong.
- `npm run check`: 50 file, 1.173 bài xanh, build được.
- `npm run e2e`: không chạy được trên máy cloud này, không có trình duyệt và không tải được (chặn đường tải). GitHub chạy `e2e/trips.spec.ts` và `e2e/places.spec.ts` khi có yêu cầu gộp.

## Soát

Một agent con chưa viết phần này đã đọc lại, đối chiếu từng chữ mà e2e chờ với dữ liệu, sửa ba lỗi hiển thị trong `src/ui/trip.css`. Sau đó em bỏ chữ "Xem điểm" lúc dữ liệu thành phố chưa tải xong và dời `tripPath`, `angleCount` sang `src/data/trips.ts`.

## Chưa thử được

- Chưa có ảnh màn hình 390 × 844, 360, 430 trong `man/` và `ghep/`: máy cloud không có trình duyệt. Cần chụp ở laptop hoặc xem trên iPhone sau khi gộp.
- Chưa thử trên iPhone thật.
