// Đủ bốn nét chữ của app. Canvas chỉ dùng hai nét đậm, nhưng nét nào tới trễ cũng làm nút trên trang đổi bề rộng
const FACES = ['400', '500', '600', '700'].map((w) => `${w} 16px 'Be Vietnam Pro'`)
let have = false
/** Xong khi phông đã về thật. Không tải được thì báo lỗi, gọi lại vẫn nhận lỗi cũ chứ không hỏi lại mạng: chữ giữ phông của máy cho tới khi tải lại trang.
 * Chỉ tin load. WebKit có lúc báo ready quá sớm khi bảng kiểu bị dựng lại, và có bản báo check là "đã có" lúc phông còn đang tải */
export const loadFonts = () => Promise.all(FACES.map((f) => document.fonts.load(f, 'Đứng 1'))).then(() => void (have = true))
/** Phông chữ trên canvas phải có trước lần vẽ đầu tiên. Quá lâu thì vẽ bằng phông của máy */
export const fontsSoon = () =>
  Promise.race([
    loadFonts().catch(() => undefined),
    new Promise((r) => setTimeout(r, 1500)),
  ])

/** Chữ vẽ lên canvas không tự đổi khi phông tới trễ như chữ trên trang, hàng nút đã cuộn thì lệch đi: phông tới thì gọi repaint. Trả về hàm hủy */
export function onLateFonts(repaint: () => void): () => void {
  let on = !have
  if (on)
    loadFonts().then(
      () => on && repaint(),
      () => undefined,
    )
  return () => {
    on = false
  }
}
