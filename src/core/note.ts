// Ghi chú của cảnh, câu AI đọc kèm ảnh. Tối đa 200 chữ cái.
export const NOTE_MAX = 200

/** next: chữ vừa có trong ô. now: chữ trước đó. Dán dài thì cắt ở hết từ. Ô đầy mà gõ thêm thì thôi nhận, không bỏ từ nào đang có */
export function fitNote(next: string, now: string): string {
  const line = next.replace(/\s*[\r\n]+\s*/g, ' ')
  if (line.length <= NOTE_MAX) return line
  // Lấy dư một chữ: chỗ đó là dấu cách thì từ cuối vừa đủ
  const end = line.slice(0, NOTE_MAX + 1).search(/\s\S*$/),
    cut = line.slice(0, end > 0 ? end : NOTE_MAX)
  return cut.length < now.length ? now : cut
}
