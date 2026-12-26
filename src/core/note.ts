// Ghi chú của cảnh, câu AI đọc kèm ảnh. Tối đa 200 chữ cái.
export const NOTE_MAX = 200

const oneLine = (t: string) => t.replace(/\s*[\r\n]+\s*/g, ' ')
/**
 * next: chữ vừa có trong ô, con trỏ đứng ở caret. now: chữ trước đó. Trả lại chữ được nhận, và con trỏ phải đứng ở đâu.
 * Quá dài thì chỉ cắt phần vừa gõ, vừa dán, ở hết từ. Chữ đã viết trước đó không mất từ nào
 */
export function fitNote(next: string, now: string, caret: number): { text: string; caret: number } {
  // Phần sau con trỏ, phần đầu giống nhau là chữ cũ. Ở giữa là chữ mới
  let tail = Math.min(next.length - caret, now.length)
  while (tail && !now.endsWith(next.slice(next.length - tail))) tail--
  let head = 0
  while (head < Math.min(now.length, next.length) - tail && next[head] === now[head]) head++
  const after = next.slice(next.length - tail),
    before = next.slice(0, head),
    text = oneLine(next)
  if (text.length <= NOTE_MAX) return { text, caret: oneLine(next.slice(0, next.length - tail)).length }
  const added = oneLine(next.slice(0, next.length - tail)).slice(head),
    // Đoạn dán có dấu cách ngăn với chữ phía sau thì cắt rồi vẫn phải còn
    gap = after && !/^\s/.test(after) && /\s$/.test(added) ? ' ' : '',
    room = NOTE_MAX - before.length - after.length - gap.length,
    // Lấy dư một chữ: chỗ đó là dấu cách thì từ cuối vừa đủ
    end = added.slice(0, Math.max(0, room) + 1).search(/\s\S*$/),
    // Một chữ dài hơn cả ô thì đành cắt ngang, miễn không cắt đôi một biểu tượng cảm xúc
    fits = end < 0 && added.length > NOTE_MAX ? added.slice(0, room).replace(/[\ud800-\udbff]$/, '') : added.slice(0, Math.max(0, end)),
    kept = before + fits + (fits && gap)
  return fits.trim() ? { text: kept + after, caret: kept.length } : { text: now, caret: now.length - tail }
}
