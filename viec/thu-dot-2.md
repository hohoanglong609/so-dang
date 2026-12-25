# Kịch bản thử đợt 2 bằng mắt người mới

Dành cho Claude Duet, Antigravity hoặc một phiên Claude Code chưa viết phần nào của đợt 2. Bài thử tự động đã có hơn 200 bài, nên ở đây tìm thứ máy không thấy được: chữ khó hiểu, hình nói một đằng chữ nói một nẻo, chỗ người mới bị kẹt.

Chỉ thử và ghi. Không sửa mã, không sửa phiếu, không gộp gì.

## Thử ở đâu

- **Bản trên web:** https://hohoanglong609.github.io/so-dang/ . Trình duyệt không thu hẹp được bằng điện thoại thì vẫn thử được luồng và chữ, nhưng chưa kết luận gì về xuống dòng, chữ bị cắt.
- **Đúng cỡ iPhone và tắt mạng:** cần máy chạy được lệnh, có Node 22.

```bash
git clone https://github.com/hohoanglong609/so-dang && cd so-dang
npm ci && npm run build
npx vite preview --port 4199     # để chạy ở một cửa sổ riêng
```

```js
// thu.mjs, chạy: node thu.mjs
import { chromium } from '@playwright/test'
const b = await chromium.launch()
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const p = await c.newPage()
await p.goto('http://localhost:4199/')
await p.waitForTimeout(6000)                       // đợi app cất đủ file để mở khi mất mạng
await p.getByRole('button', { name: 'Chụp cảnh mới' }).tap()
await p.getByLabel('Ảnh của chỗ đó').setInputFiles(['pho-1', 'pho-2', 'pho-3'].map((n) => `public/canh-mau/${n}.jpg`))
await p.getByRole('button', { name: 'Gợi ý cho tôi' }).tap()
await p.waitForTimeout(4000)
await p.screenshot({ path: 'canh.png' })
// tắt mạng: await c.setOffline(true); await p.reload()
await b.close()
```

Ảnh để thử: `public/canh-mau/pho-*.jpg`, `den-*.jpg` (phố) và `mau/anh-thu/quan-*.jpg` (quán cà phê). Không dùng ảnh có người thật. Không dán khóa AI, không hỏi xin khóa của Long.

## Chín bài thử

1. **Phút đầu tiên.** Mở app như người chưa nghe gì về nó. Màn đầu có nói rõ app làm gì, phải bấm gì trước không? Bấm "Xem thử với cảnh mẫu", đi hết Chọn chỗ, Tạo dáng, Cách chụp. Ghi chỗ nào phải dừng lại đoán.
2. **Cảnh mới, chưa có khóa AI.** Ba tấm một người; năm tấm hai người; một tấm ba người; ảnh dọc lẫn ảnh ngang. Lần nào cũng phải có người đứng sẵn, có hai bài đủ bước, và có lý do vì sao chưa có AI.
3. **Chữ khớp hình.** Lấy 10 chỗ bất kỳ, một nửa ở cảnh mẫu. Đọc từng bước của Cách chụp rồi nhìn hình của đúng bước đó: đứng đâu, tiến hay lùi, máy cao ngang đâu, bấm mấy x, đặt người bên trái hay bên phải. Đọc Tạo dáng rồi nhìn người mẫu: tay, chân, mặt có đúng câu đó không.
4. **Chỉnh trên hình.** Kéo người sang chỗ khác, đổi dáng, lật người, chỉnh một tay và một chân, xoay 3D, đổi khung, đổi zoom. Sau mỗi lần, đọc lại hai bài xem câu có đổi theo không. Thoát ra trang Cảnh, vào lại, tải lại trang: còn nguyên không.
5. **Thư viện.** Tìm "ghe", "ghế", "hai nguoi", một chữ vô nghĩa, một câu dài 200 chữ. Lọc theo từng món đồ. Bấm tim rồi lọc Yêu thích. Mở ba bài trong "9 bố cục".
6. **Chọn nhanh.** Trả lời ba câu. Làm lại, lần này bấm "Bỏ qua" hết. Bấm "Đổi 3 dáng khác" tới khi hết dáng. Ba dáng ra có hợp với câu trả lời không?
7. **Mất mạng** (cần máy chạy lệnh). Mở app một lần, tắt mạng, mở lại, làm lại bài 2, 5, 6. Có mạng lại giữa chừng thì sao?
8. **Dùng sai.** Chạm đúp mọi nút. Lùi rồi tới liên tục. Kéo ra ngoài màn hình. Ghi chú 200 chữ có biểu tượng. Chọn một file không phải ảnh. Xóa cảnh đang mở. Mở hai cảnh liền nhau.
9. **Đọc chữ.** Đọc mọi chữ trên mọi màn như một người chưa từng học chụp ảnh. Ghi câu nào phải đọc hai lần, từ nào là từ nghề, chữ Anh còn sót, lỗi chính tả. Đề nghị câu thay, không dài hơn câu cũ. Phần người mẫu không được có chữ "trái", "phải".

Khi phiếu 2-5 đã lên web thì thêm: tab "Chiều sâu", "Góc máy" trong Dáng; ở cảnh "Phố đèn lồng" (Cài đặt, Kiểm tra máy, mục Trang thử) bấm "So hai cách" ở từng chỗ. Có thấy ngay hai cách khác nhau ở đâu không?

## Ghi thế nào

Tối đa 20 mục, nặng đứng trước. Mỗi mục: màn nào; các bước để gặp lại; thấy gì; đáng ra phải sao; nặng, vừa hay nhẹ; một ảnh nếu có. Cuối cùng một dòng nói đã thử bài nào, bài nào chưa thử được và vì sao. Không thấy lỗi thì nói đã thử những gì, đừng ghi "ổn".

Đã biết rồi, đừng ghi lại: các việc trong `viec/2-6.md`, `viec/2-4.md`, và mục "Lỗi đã biết, chưa sửa" trong `bao-cao/dot-2/bao-cao.md`.

Kết quả nằm ở `bao-cao/dot-2/kiem-thu-<tên người thử>.md`. Người thử không đẩy được vào kho thì gửi nguyên văn cho phiên Claude Code đang làm, nhờ ghi vào file đó trước khi làm phiếu 2-4.
