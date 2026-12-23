// Lúc hình đứng yên, vẽ thử hình của bước sau ra giấy nháp. Bộ máy giữ lại phần đã dựng,
// nên khi qua bước mới nó chỉ lấy ra dùng, hình không khựng.
export type Frame = readonly [step: number, seconds: number]
interface View<F extends string> {
  angle?: number
  figure?: F
}
/** ahead: đang ở bước này thì cần sẵn những hình nào. Mỗi lần gọi làm một hình, trả về false khi hết việc */
export function createWarmer<F extends string>(
  ahead: (step: number) => readonly Frame[],
  paint: (frame: Frame, width: number, height: number, o: View<F>) => void,
): (step: number, width: number, height: number, o: View<F>) => boolean {
  const done = new Set<string>()
  let view = ''
  return (step, width, height, o) => {
    const now = [width, height, o.angle ?? '', o.figure ?? ''].join('|')
    if (now !== view) {
      view = now
      done.clear()
    }
    const next = ahead(step).find((f) => !done.has(f.join('@')))
    if (!next) return false
    done.add(next.join('@'))
    paint(next, width, height, o)
    return true
  }
}
