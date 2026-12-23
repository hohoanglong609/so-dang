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
- stand: chỉ chỗ cho người mẫu, tối đa 60 ký tự, lấy đồ vật làm mốc, không dùng chữ "trái", "phải".
- camera: người chụp đứng đâu, tối đa 60 ký tự, lấy đồ vật làm mốc. Không viết "lùi", "tiến", không ghi số bước hay số mét: app tự tính khoảng cách.
- why: vì sao chỗ này đẹp, tối đa 90 ký tự, nói cụ thể về nền, sáng hoặc đường nét.
- clean: tối đa 2 đồ vật nằm gần người mẫu nên dọn đi hoặc né, kèm box_2d. Không có thì để mảng rỗng.

Không đặt người ở chỗ nguy hiểm: lòng đường có xe, mép nước, mép mái, đường ray, trên lan can. Không đặt người xuyên qua đồ vật. Ảnh có người lạ thì chọn chỗ tránh họ.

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
        stand: text('Chỗ cho người mẫu, tối đa 60 ký tự, không dùng chữ trái, phải'),
        camera: text('Người chụp đứng đâu, tối đa 60 ký tự'),
        why: text('Tối đa 90 ký tự'),
        clean: { type: 'array', maxItems: 2, items: object({ label: text('Tên đồ vật'), box_2d: box }) },
      }),
    },
  })
}
