// Che khóa AI trong mọi câu chữ app viết ra. Để riêng cho nhẹ: sổ lỗi nạp ngay lúc mở app, phần hỏi AI thì không.

/** Che khóa bằng ***, kể cả khi khóa bị đổi dạng trong đường dẫn (%2B) hoặc trong JSON lồng nhau (\u002b, \/) */
export function hider(key: string): (text: string) => string {
  if (!key) return (text) => text
  const pattern = [...key].map((c) => {
    const hex = c.charCodeAt(0).toString(16).padStart(2, '0')
    return `(?:\\\\*${c.replace(/[^A-Za-z0-9]/, '\\$&')}|%(?:25)*${hex}|\\\\+u00${hex})`
  })
  const find = new RegExp(pattern.join(''), 'gi')
  return (text) => text.replace(find, '***')
}
