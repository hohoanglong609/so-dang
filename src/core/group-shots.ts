/**
 * Xếp các chỗ cùng một tấm ảnh nằm liền nhau: số thứ tự đếm chung cho cả cảnh, mà bộ máy vẽ in số trên một tấm theo dãy liền.
 * Tấm có chỗ đẹp nhất đứng trước, thứ tự các chỗ trong một tấm giữ nguyên.
 */
export function groupByPhoto<T extends { photo: number }>(shots: readonly T[]): T[] {
  const byPhoto = new Map<number, T[]>()
  for (const s of shots) byPhoto.set(s.photo, [...(byPhoto.get(s.photo) ?? []), s])
  return [...byPhoto.values()].flat()
}
