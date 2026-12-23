// Đồng hồ của bài chỉ từng bước: đang ở bước nào, hình chạy tới giây thứ mấy, có tự qua bước sau không.
// Không biết gì về canvas hay React. Nhịp và cách bấm y như mau/trang-mau/app.js.

export interface StepTiming {
  /** Hình chạy mấy giây rồi đứng yên */
  seconds: number
  /** Tự chạy thì ở lại bước này bao lâu, mili giây */
  holdMs: number
}
export interface LessonPlayer {
  readonly step: number
  /** Hình của bước này đã chạy mấy giây */
  readonly time: number
  /** Hết bước thì tự qua bước sau */
  readonly playing: boolean
  /** Hình đã đứng yên */
  readonly settled: boolean
  /** Còn phải gọi tick. Đang bị giữ, hoặc đã dừng và hình đã yên thì không */
  readonly running: boolean
  /** Nút tròn đang là Tạm dừng, Xem lại từ đầu hay Chạy tiếp */
  readonly button: 'pause' | 'replay' | 'play'
  /** Vạch tiến độ của một bước, 0..1 */
  progress(step: number): number
  /** Một khung hình trôi qua. Trả về true khi hình phải vẽ lại */
  tick(ms: number): boolean
  go(step: number): void
  /** Bấm nút tròn */
  toggle(): void
  /** Người dùng xoay hình: bài dừng, hiện hình cuối của bước */
  settle(): void
  /** Đứng đồng hồ vì một lý do (giữ tay, màn bị che, cuộn khuất...). Hết mọi lý do mới chạy lại */
  freeze(reason: string, on: boolean): void
}
export function createLessonPlayer(steps: readonly StepTiming[], o: { step?: number; autoPlay?: boolean; reduced?: boolean } = {}): LessonPlayer {
  const { reduced = false } = o,
    last = steps.length - 1,
    frozen = new Set<string>()
  let step = Math.max(0, Math.min(last, o.step ?? 0)),
    playing = (o.autoPlay ?? true) && !reduced,
    ms = 0, // đã ở bước này bao lâu
    jumped = reduced // hiện luôn hình cuối
  const now = () => steps[step]!,
    settled = () => jumped || ms >= now().seconds * 1000,
    open = (i: number) => {
      step = i
      ms = 0
      jumped = reduced
    }
  return {
    get step() {
      return step
    },
    get time() {
      return jumped ? Math.max(ms / 1000, now().seconds) : ms / 1000
    },
    get playing() {
      return playing
    },
    get settled() {
      return settled()
    },
    get running() {
      return !frozen.size && (playing || !settled())
    },
    get button() {
      return playing ? 'pause' : step === last && settled() ? 'replay' : 'play'
    },
    progress: (i) => (i < step ? 1 : i > step ? 0 : playing ? Math.min(1, ms / now().holdMs) : 1),
    tick(passed) {
      if (frozen.size || (!playing && settled())) return false
      const wasSettled = settled()
      ms += passed
      if (playing && ms >= now().holdMs) {
        if (step < last) {
          open(step + 1)
          return true
        }
        playing = false
      }
      return !wasSettled
    },
    go(i) {
      if (i >= 0 && i <= last) open(i)
    },
    toggle() {
      if (playing) {
        playing = false
        return
      }
      playing = true
      open(!settled() ? step : step === last ? 0 : step + 1)
    },
    settle() {
      playing = false
      jumped = true
    },
    freeze(reason, on) {
      if (on) frozen.add(reason)
      else frozen.delete(reason)
    },
  }
}
