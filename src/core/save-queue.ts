// Ghi từng món xuống máy. Món nào ghi hỏng thì giữ bản mới nhất, tới lúc máy ghi được trở lại là ghi bù.
interface Item<T> {
  value: T
  failed: boolean
  sending: boolean
}
/** Mã của món nền: các món khác nằm trên nó, nó chưa vào được máy thì chưa có chỗ để ghi chúng */
export const BASE = 'cả bộ'
/** tell(true): còn món chưa nằm trong máy */
export function saveQueue<T>(write: (id: string, value: T) => Promise<void>, tell: (lost: boolean) => void): (id: string, value: T) => void {
  const waiting = new Map<string, Item<T>>()
  const send = async (id: string, item: Item<T>) => {
    item.sending = true
    // Nền hỏng thì ghi bù nền trước. Nền vào được là nó kéo theo các món hỏng cũ, nên thứ tự ghi vẫn đúng thứ tự bấm
    const base = waiting.get(BASE)
    if (base?.failed && !base.sending && id !== BASE) await send(BASE, base)
    const ok = await write(id, item.value).then(
      () => true,
      () => false,
    )
    item.sending = false
    const latest = waiting.get(id) === item // đã có bản mới hơn thì bản này được hay hỏng không còn quan trọng
    if (!ok) {
      if (!latest) return
      item.failed = true
      return tell(true)
    }
    if (latest) waiting.delete(id)
    const lost = [...waiting].filter(([, i]) => i.failed)
    tell(lost.length > 0)
    for (const [other, i] of lost) if (!i.sending) void send(other, i)
  }
  return (id, value) => {
    const item = { value, failed: false, sending: false }
    waiting.set(id, item)
    void send(id, item)
  }
}
