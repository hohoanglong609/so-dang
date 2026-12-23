/** Chữ vẽ lên canvas không tự đổi khi phông tới trễ như chữ trên trang: phông còn đang tải thì tải xong gọi repaint. Trả về hàm hủy */
export function onLateFonts(repaint: () => void): () => void {
  let on = document.fonts.status === 'loading'
  if (on) void document.fonts.ready.then(() => on && repaint())
  return () => {
    on = false
  }
}
