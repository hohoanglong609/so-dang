// Ghi từng món xuống máy. Món nào ghi hỏng thì giữ bản mới nhất, tới lúc máy ghi được trở lại là ghi bù.
interface Item<T> {
  value: T
  failed: boolean
  sending: boolean
}
/** Mã của món nền: các món khác nằm trên nó, nó chưa vào được máy thì chưa có chỗ để ghi chúng */
export const BASE = 'cả bộ'
/** tell(true): còn món chưa nằm trong máy, gọi again là ghi bù. Hàm trả về đợi được tới lúc món đó ghi xong, ghi hỏng cũng thôi đợi */
export function saveQueue<T>(write: (id: string, value: T) => Promise<void>, tell: (lost: boolean, again: () => void) => void): (id: string, value: T) => Promise<void> {
  const waiting = new Map<string, Item<T>>(),
    again = () => {
      for (const [id, item] of [...waiting]) if (item.failed && !item.sending) void send(id, item)
    }
  const send = async (id: string, item: Item<T>) => {
    item.sending = true
    // Nền hỏng thì ghi bù nền trước. Nền vào được là nó kéo theo các món hỏng cũ, nên thứ tự ghi vẫn đúng thứ tự bấm
    const base = waiting.get(BASE)
    if (base?.failed && !base.sending && id !== BASE) {
      await send(BASE, base)
      // Trong lúc đợi, món này đã được sửa tiếp và bản mới tự ghi rồi: ghi bản cũ sau là đè mất bản mới
      if (waiting.get(id) !== item) return
    }
    const ok = await write(id, item.value).then(
      () => true,
      () => false,
    )
    item.sending = false
    const latest = waiting.get(id) === item // đã có bản mới hơn thì bản này được hay hỏng không còn quan trọng
    if (!ok) {
      if (!latest) return
      item.failed = true
      return tell(true, again)
    }
    if (latest) waiting.delete(id)
    tell(
      [...waiting.values()].some((i) => i.failed),
      again,
    )
    again()
  }
  return (id, value) => {
    const item = { value, failed: false, sending: false }
    waiting.set(id, item)
    return send(id, item)
  }
}
