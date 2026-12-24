// Che khóa AI trong mọi câu chữ app viết ra. Để riêng cho nhẹ: sổ lỗi nạp ngay lúc mở app, phần hỏi AI thì không.

/** Dài hơn chừng này thì không phải khóa mà là dán nhầm cả trang chữ. Biểu thức che theo nó dài quá, trình duyệt ném lỗi */
const LONGEST = 300
/** Khóa nằm trong header. Có dấu tiếng Việt hay khoảng trắng thì trình duyệt ném TypeError, dễ nhầm thành mất mạng */
export const isSendable = (key: string): boolean => key.length <= LONGEST && !/[^\x21-\x7e]/.test(key)

/** Che khóa bằng ***, kể cả khi khóa bị đổi dạng trong đường dẫn (%2B) hoặc trong JSON lồng nhau (\u002b, \/) */
export function hider(key: string): (text: string) => string {
  if (!key) return (text) => text
  const pattern = [...key.slice(0, LONGEST)].map((c) => {
    const hex = c.charCodeAt(0).toString(16).padStart(2, '0')
    return `(?:\\\\*${c.replace(/[^A-Za-z0-9]/, '\\$&')}|%(?:25)*${hex}|\\\\+u00${hex})`
  })
  const find = new RegExp(pattern.join(''), 'gi')
  return (text) => text.replace(find, '***')
}
