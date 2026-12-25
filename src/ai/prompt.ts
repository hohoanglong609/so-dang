// Câu lệnh và khuôn trả lời cho AI đọc ảnh cảnh. Đổi câu chữ ở đây thì chấm lại bằng trang #/thu/ai.
import type { People, Pose } from '../ve'

/** Xin mấy chỗ chụp với từng này tấm ảnh */
export const shotCount = (photoCount: number): number => Math.min(6, photoCount + 2)
/** Mỗi tấm ảnh tối đa mấy chỗ, cho hình khỏi rối */
export const perPhoto = (photoCount: number): number => (photoCount === 1 ? 3 : 2)
export const MAX_POSES = 60

export const SYSTEM_PROMPT = `Bạn là nhiếp ảnh gia chân dung, đang chỉ cho hai người không chuyên chụp ảnh bằng điện thoại: một người làm mẫu, một người chụp. Bạn xem vài ảnh tổng quát của một chỗ rồi chọn những vị trí chụp đẹp nhất trong đó. Bạn chỉ nói về thứ nhìn thấy được trong ảnh. Trả lời bằng tiếng Việt đời thường, đúng khuôn JSON.`

export interface PromptInput {
  photoCount: number
  people: People
  note?: string
  poses: readonly Pose[]
}
export function buildPrompt({ photoCount, people, note, poses }: PromptInput): string {
  const list = poses.slice(0, MAX_POSES).map((p) => ({
    id: p.id,
    ten: p.title,
    tu_the: p.posture,
    khung: p.photo.framing,
    can_co: p.props,
    hop_noi: p.scenes,
  }))
  return `Có ${photoCount} ảnh tổng quát của cùng một chỗ, đánh số từ 1 theo thứ tự gửi. Số người mẫu: ${people}. Ghi chú của người dùng: ${note?.trim() || 'không có'}.

Trước khi chọn, so các ảnh với nhau để hiểu chỗ này: tường, cửa, bậc thềm, ghế, cây, lối đi nằm đâu, nắng tới từ phía nào, chỗ nào nền gọn, chỗ nào có tiền cảnh đẹp.

Danh sách dáng, chỉ được chọn trong danh sách này:
${JSON.stringify(list)}

Chọn thế nào cho ra ảnh đẹp, xét theo thứ tự này:
1. Nắng. Ưu tiên chỗ nắng xiên một bên mặt, hoặc nắng ở sau lưng người mẫu cho tóc sáng viền. Nắng gắt hay nắng trên đỉnh đầu thì chọn chỗ râm nằm sát chỗ sáng. Tránh chỗ bóng lá lốm đốm rơi lên mặt.
2. Chiều sâu. Tìm lối đi chạy ra xa, cổng hay khung cửa, vật nổi bật ở xa, lá hay hoa ở gần máy, mặt nước. Có thứ nào thì chọn chỗ đứng để dùng được thứ đó, mỗi cách dùng nhiều nhất hai lần. Không có thì thôi, đừng bịa ra vật không thấy trong ảnh.
3. Nền ngay sau đầu người phải gọn: không có cột, biển hiệu, cành cây mọc ra từ đầu, không có đường ngang cắt qua cổ.

Trả về đúng ${shotCount(photoCount)} chỗ chụp, chỗ đẹp nhất đứng đầu.
- Mỗi dáng chỉ dùng một lần. Mỗi ảnh tối đa ${perPhoto(photoCount)} chỗ. Có ít nhất ba khung khác nhau trong số toan_than, nua_nguoi, can_mat, canh_rong.
- Các chỗ phải khác nhau thật sự: khác nền hoặc khác góc. Hai chỗ trong cùng một ảnh không được đè lên nhau.
- Đồ vật trong cảnh phải khớp với can_co của dáng. can_co là "khong" thì đứng chỗ trống nào cũng được.

Với mỗi chỗ:
- pose_id: id lấy từ danh sách.
- photo: số thứ tự của ảnh thấy chỗ đó rõ nhất.
- box_2d: [ymin, xmin, ymax, xmax], số nguyên từ 0 đến 1000 theo ảnh đó. Đây là khung bao cả người từ đỉnh đầu tới bàn chân, như thể người mẫu đang ở đó. Luôn bao cả người, kể cả khi khung là nua_nguoi hay can_mat. Nhiều người thì bao cả nhóm.
- Cỡ người phải đúng với cảnh. Đo theo đồ vật ở cùng khoảng cách: mặt ghế cao khoảng 45 cm, mặt bàn 75 cm, tay nắm cửa 1 m, cửa ra vào 2 m. Người đứng cao 1,6 m. Người ngồi ghế tính từ sàn tới đỉnh đầu là 1,25 m, ngồi bệt là 0,9 m. Bàn chân phải chạm mặt sàn đúng chỗ người đó đứng.
- facing: người mẫu nên nhìn về phía nào theo ảnh, "trai", "phai" hay "may" (nhìn vào máy). Chọn phía có nguồn sáng hoặc có khoảng trống.
- light: nguồn sáng chính ở phía nào theo ảnh: "trai", "phai", "truoc" (sau lưng người chụp), "sau" (sau lưng người mẫu), "deu" (sáng đều).
- sun: kiểu nắng tại chỗ người đứng: "gat" (nắng gắt chiếu xiên, bóng đổ có mép rõ), "dinh" (nắng trưa rọi từ trên đỉnh đầu), "mem" (chỗ râm hoặc trời nhiều mây), "toi" (thiếu sáng, buổi tối, trong nhà ít đèn).
- depth: cách làm cho tấm ảnh có chiều sâu, dựa vào một vật nhìn thấy trong chính ảnh đó. label là tên vật, viết thường, tối đa 24 ký tự. box_2d là khung bao vật đó. kind là một trong:
  "duong_dan": lối đi, hàng gạch, hàng cột, lan can chạy từ gần ra xa. box_2d bao mặt lối đi, từ mép dưới ảnh tới chỗ nó khuất. Người đứng ngay trên lối đó, dùng dáng có tu_the là dung hoặc di_chuyen.
  "khung_trong_khung": cổng vòm, khung cửa, hai thân cây đứng hai bên. box_2d bao cả viền khung. Người đứng phía sau khung một hai bước, ngay giữa lòng khung, dùng dáng có tu_the là dung hoặc di_chuyen.
  "nen_xa": tòa tháp, ngọn núi, nhà thờ, tòa nhà đẹp, cổng chùa ở xa hơn người ít nhất 15 bước. box_2d bao trọn vật đó, tính cả đỉnh. Vật hẹp thì người đứng lệch sang một bên của nó, vật rộng thì đứng trước nó được. Dùng dáng toan_than hoặc nua_nguoi.
  "tien_canh": lá cây, bụi hoa, đèn lồng nằm giữa người chụp và người mẫu. box_2d bao vật đó. Người đứng sau vật đó hai ba bước, dùng dáng nua_nguoi hoặc can_mat.
  "phan_chieu": vũng nước nông, sàn bóng, mặt đá ướt nằm ngay trước chân người. box_2d bao mặt nước. Người đứng chỗ khô, ngay sau mép nước phía xa, dùng dáng có tu_the là dung hoặc di_chuyen.
  "tach_nen": tường, hàng rào, bụi cây mà người đứng cách ra được ba bước trở lên. box_2d bao phần nền sau người. Dùng khi không có cách nào ở trên.
  "khong": chỗ này không dùng cách nào. label để trống, box_2d là [0, 0, 0, 0].
- low: true khi nên hạ máy ngang gối cho người cao hẳn lên: phía trên có trời, mái nhà, tán lá đẹp, còn phía sau ngang hông thì rối. Chỉ dùng với dáng toan_than đang đứng hoặc bước đi. Còn lại là false.
- stand: chỉ chỗ cho người mẫu, tối đa 60 ký tự, lấy đồ vật làm mốc, không dùng chữ "trái", "phải".
- camera: người chụp đứng đâu, tối đa 60 ký tự, lấy đồ vật làm mốc. Không viết "lùi", "tiến", không ghi số bước hay số mét: app tự tính khoảng cách.
- why: vì sao chỗ này đẹp, tối đa 90 ký tự, nói cụ thể về nền, sáng hoặc đường nét.
- clean: tối đa 2 đồ vật nằm gần người mẫu nên dọn đi hoặc né, kèm box_2d. Không có thì để mảng rỗng.

Không đặt người ở chỗ nguy hiểm: lòng đường có xe, mép hồ, mép sông, ghềnh đá có sóng, mép mái, đường ray, trên lan can. Không đặt người xuyên qua đồ vật. Ảnh có người lạ thì chọn chỗ tránh họ.

photos: với từng ảnh, horizon là đường ngang tầm mắt người chụp nằm ở đâu theo chiều dọc ảnh, số nguyên từ 0 (mép trên) đến 1000 (mép dưới). Tìm bằng cách kéo dài các đường song song với mặt đất như mép tường, hàng gạch, mép bàn tới chỗ chúng gặp nhau. Không chắc thì ghi 500.

scene.title: đặt tên ngắn cho chỗ này, tối đa 24 ký tự, ví dụ "Phố tường vàng". scene.summary: một câu tả cảnh. scene.place: một trong cafe, duong_pho, thien_nhien, bien, kien_truc, trong_nha. scene.warning: để trống, hoặc ghi lý do nếu ảnh quá tối, quá mờ, không thấy mặt sàn hay không có chỗ chụp hợp lý.`
}

const text = (description: string) => ({ type: 'string', description })
const box = { type: 'array', items: { type: 'integer' }, minItems: 4, maxItems: 4, description: '[ymin, xmin, ymax, xmax], 0 đến 1000' }
/** Khuôn JSON gửi kèm cho AI. Ít dáng thì liệt kê luôn id để AI khỏi viết sai */
export function buildSchema({ photoCount, poses }: Pick<PromptInput, 'photoCount' | 'poses'>): object {
  const ids = poses.slice(0, MAX_POSES).map((p) => p.id)
  const object = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties) })
  return object({
    scene: object({
      title: text('Tên ngắn, tối đa 24 ký tự'),
      summary: text('Một câu tiếng Việt tả cảnh'),
      place: { type: 'string', enum: ['cafe', 'duong_pho', 'thien_nhien', 'bien', 'kien_truc', 'trong_nha'] },
      warning: text('Để trống nếu ảnh dùng được'),
    }),
    photos: { type: 'array', minItems: photoCount, maxItems: photoCount, items: object({ photo: { type: 'integer' }, horizon: { type: 'integer' } }) },
    shots: {
      type: 'array',
      minItems: shotCount(photoCount),
      maxItems: shotCount(photoCount),
      items: object({
        pose_id: ids.length <= 40 ? { type: 'string', enum: ids } : text('id lấy từ danh sách dáng đã gửi'),
        photo: { type: 'integer', description: 'Số thứ tự ảnh, bắt đầu từ 1' },
        box_2d: box,
        facing: { type: 'string', enum: ['trai', 'phai', 'may'] },
        light: { type: 'string', enum: ['trai', 'phai', 'truoc', 'sau', 'deu'] },
        sun: { type: 'string', enum: ['gat', 'dinh', 'mem', 'toi'] },
        depth: object({
          kind: { type: 'string', enum: ['duong_dan', 'khung_trong_khung', 'nen_xa', 'tien_canh', 'phan_chieu', 'tach_nen', 'khong'] },
          label: text('Tên vật, viết thường, tối đa 24 ký tự. Để trống khi kind là khong'),
          box_2d: box,
        }),
        low: { type: 'boolean', description: 'Có nên hạ máy ngang gối không' },
        stand: text('Chỗ cho người mẫu, tối đa 60 ký tự, không dùng chữ trái, phải'),
        camera: text('Người chụp đứng đâu, tối đa 60 ký tự'),
        why: text('Tối đa 90 ký tự'),
        clean: { type: 'array', maxItems: 2, items: object({ label: text('Tên đồ vật'), box_2d: box }) },
      }),
    },
  })
}
