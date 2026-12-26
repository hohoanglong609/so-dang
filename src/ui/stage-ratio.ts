/** Khung hình lớn rộng gấp mấy lần cao. Màn đang mở không có khung đó, như màn Chờ, thì tính theo cỡ ghi ở .stage trong app.css */
export function stageRatio(): number {
  const box = document.querySelector('.stage')?.getBoundingClientRect()
  return box?.height ? box.width / box.height : innerWidth / Math.max(330, Math.min(innerWidth * 1.18, innerHeight * 0.54))
}
