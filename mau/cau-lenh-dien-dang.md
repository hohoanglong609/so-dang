# Câu lệnh nhờ ChatGPT viết dáng từ ảnh mẫu

Dành cho Long. Mở ChatGPT, đính kèm 1 đến 5 ảnh mẫu, dán đoạn dưới. Kết quả dán vào app ở Dáng, Thêm dáng, Nhập bằng JSON. Ảnh mẫu thêm vào từng dáng sau, trong app.

```text
Tôi gửi ảnh mẫu tạo dáng. Với mỗi ảnh, hãy viết một dáng theo đúng khuôn JSON bên dưới và chỉ trả về một mảng JSON, không giải thích.

Quy tắc viết:
- Mỗi câu tối đa 60 ký tự, viết như đang nói với bạn mình, đọc to được trong một hơi.
- Phần model là cho người được chụp, đủ năm dòng theo thứ tự làm: place, legs, body, hands, face. Không dùng chữ "trái", "phải"; dùng "phía máy", "phía sáng", "một tay, tay kia".
- Phần photo là cho người chụp. say là câu người chụp nói to lúc bấm máy, tối đa 40 ký tự.
- Chỉ tả dáng. Không nhận xét ngoại hình, không đoán người trong ảnh là ai.
- Không chắc thì chọn giá trị gần đúng nhất, đừng bỏ trống.

Giá trị được dùng:
- people: 1, 2, 3
- posture: dung, tua, di_chuyen, ngoi (ngồi ghế hoặc bậc cao), ngoi_thap (ngồi bệt, ngồi xổm)
- scenes: cafe, duong_pho, thien_nhien, bien, kien_truc, trong_nha, moi_noi
- props: ghe, tuong, cau_thang, cua_so, lan_can, loi_di, khong
- framing: toan_than, nua_nguoi (tới giữa đùi), can_mat (tới ngực), canh_rong (cảnh là chính, người nhỏ)
- orientation: doc, ngang
- zoom: 1x cho toàn thân, 2x cho nửa người và cận mặt
- tilt: thang, ngua_len, cui_xuong
- compose: giua, lech (mặt nằm lệch một bên, chừa chỗ phía nhìn tới)
- id: chữ thường không dấu, nối bằng gạch ngang, không trùng nhau

Ví dụ một dáng:
{
  "id": "ngoi-ghe-bat-cheo",
  "title": "Ngồi ghế dài, bắt chéo chân",
  "people": 1,
  "posture": "ngoi",
  "scenes": ["cafe", "trong_nha", "duong_pho"],
  "props": ["ghe"],
  "model": [
    {
      "who": "Người mẫu",
      "place": "Ngồi mép trước ghế, lưng không tựa",
      "legs": "Bắt chéo, duỗi mũi chân về phía máy",
      "body": "Xoay chéo khoảng 45 độ, thả vai",
      "hands": "Một tay chống ra sau, tay kia để lỏng trên đùi",
      "face": "Cằm hơi đưa ra và hạ xuống, nhìn vào máy"
    }
  ],
  "photo": {
    "framing": "toan_than",
    "orientation": "doc",
    "ratio": "4:3",
    "zoom": "1x",
    "tilt": "thang",
    "compose": "giua",
    "light": "Để nguồn sáng ở một bên mặt",
    "clean": "Dọn ly cốc, túi, giấy trên ghế",
    "say": "Thả vai ra nào, nhìn vào đây"
  }
}
```

Ảnh rõ mặt bạn bè thì hỏi họ trước khi gửi lên ChatGPT.
