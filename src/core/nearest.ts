/** Một ô trên màn hình, tính từ mép trên của phần đang nhìn thấy */
export interface Box {
  top: number
  bottom: number
  left: number
}
/** Ô nên vẽ trước: đang nhìn thấy, từ trên xuống, trái sang phải. Không còn ô nào như vậy thì tới ô gần màn hình nhất */
export function nearest<T>(items: Iterable<T>, boxOf: (item: T) => Box, height: number): T | undefined {
  let best: { item: T; box: Box; away: number } | undefined
  for (const item of items) {
    const box = boxOf(item),
      away = Math.max(0, box.top - height, -box.bottom)
    if (!best || (away - best.away || box.top - best.box.top || box.left - best.box.left) < 0) best = { item, box, away }
  }
  return best?.item
}
