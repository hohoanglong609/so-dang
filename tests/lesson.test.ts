// Trình chạy từng bước của hai bài: nhịp, tạm dừng, giữ tay, Giảm chuyển động. Đối chiếu với mau/trang-mau/app.js.
import { describe, expect, it } from 'vitest'
import { createLessonPlayer, type LessonPlayer } from '../src/core/lesson-player'

const steps = [
  { seconds: 1, holdMs: 2000 },
  { seconds: 0.5, holdMs: 1000 },
  { seconds: 1, holdMs: 1500 },
]
const FRAME = 50
/** Cho đồng hồ chạy từng khung hình, như trình duyệt */
const run = (p: LessonPlayer, ms: number) => {
  for (let t = 0; t < ms; t += FRAME) p.tick(FRAME)
}

describe('tự chạy', () => {
  it('mở bài là chạy từ bước 0, đủ holdMs thì qua bước sau', () => {
    const p = createLessonPlayer(steps)
    expect([p.step, p.playing, p.button]).toEqual([0, true, 'pause'])
    run(p, 1950)
    expect(p.step).toBe(0)
    run(p, 50)
    expect([p.step, p.time]).toEqual([1, 0])
    run(p, 1000)
    expect(p.step).toBe(2)
  })
  it('hết bài thì dừng ở bước cuối, bấm lại thì về đầu', () => {
    const p = createLessonPlayer(steps)
    run(p, 60_000)
    expect([p.step, p.playing, p.button]).toEqual([2, false, 'replay'])
    p.toggle()
    expect([p.step, p.playing, p.time]).toEqual([0, true, 0])
  })
  it('thanh tiến độ: bước đã qua đầy, bước đang chạy dài theo giờ, bước sau trống', () => {
    const p = createLessonPlayer(steps)
    run(p, 2500)
    expect([0, 1, 2].map((i) => p.progress(i))).toEqual([1, 0.5, 0])
    p.toggle()
    expect([0, 1, 2].map((i) => p.progress(i))).toEqual([1, 1, 0])
  })
  it('chỉ đòi vẽ khi hình còn đổi, thêm đúng một lần lúc vừa đứng yên', () => {
    const p = createLessonPlayer(steps)
    let drawn = 0
    for (let t = 0; t < 1900; t += FRAME) if (p.tick(FRAME)) drawn++
    expect(drawn).toBe(1000 / FRAME)
    expect(p.settled).toBe(true)
  })
})

describe('tạm dừng và chạy tiếp', () => {
  it('tạm dừng thì hình chạy nốt rồi đứng, không qua bước sau', () => {
    const p = createLessonPlayer(steps)
    run(p, 300)
    p.toggle()
    expect([p.playing, p.button, p.running]).toEqual([false, 'play', true])
    run(p, 9000)
    expect([p.step, p.settled, p.running]).toEqual([0, true, false])
  })
  it('chạy tiếp khi hình đã xong thì qua bước sau, chưa xong thì chạy lại bước đó', () => {
    const p = createLessonPlayer(steps)
    run(p, 300)
    p.toggle()
    p.toggle()
    expect([p.step, p.time, p.playing]).toEqual([0, 0, true])
    run(p, 1200)
    p.toggle()
    p.toggle()
    expect([p.step, p.time, p.playing]).toEqual([1, 0, true])
  })
})

describe('chạm và giữ', () => {
  it('nhảy bước giữ nguyên đang chạy hay đang dừng, ra ngoài bài thì đứng yên', () => {
    const p = createLessonPlayer(steps)
    run(p, 300)
    p.go(2)
    expect([p.step, p.time, p.playing]).toEqual([2, 0, true])
    p.go(3)
    p.go(-1)
    expect(p.step).toBe(2)
    p.toggle()
    p.go(1)
    expect([p.step, p.playing, p.running]).toEqual([1, false, true])
  })
  it('giữ tay thì đứng, nhả ra thì chạy tiếp từ đúng chỗ đó', () => {
    const p = createLessonPlayer(steps)
    run(p, 1500)
    p.freeze('tay', true)
    run(p, 9000)
    expect([p.step, p.time, p.running]).toEqual([0, 1.5, false])
    p.freeze('tay', false)
    run(p, 500)
    expect(p.step).toBe(1)
  })
  it('còn một lý do đứng thì vẫn đứng: vừa giữ tay vừa bị che', () => {
    const p = createLessonPlayer(steps)
    p.freeze('tay', true)
    p.freeze('che', true)
    p.freeze('tay', false)
    run(p, 9000)
    expect([p.step, p.time]).toEqual([0, 0])
  })
  it('xoay thì bài dừng và hiện hình cuối của bước', () => {
    const p = createLessonPlayer(steps)
    run(p, 300)
    p.settle()
    expect([p.step, p.playing, p.settled, p.running]).toEqual([0, false, true, false])
    p.toggle()
    expect(p.step).toBe(1)
  })
})

describe('Giảm chuyển động', () => {
  it('không tự chạy, mỗi bước hiện luôn hình cuối', () => {
    const p = createLessonPlayer(steps, { reduced: true })
    run(p, 60_000)
    expect([p.step, p.playing, p.settled, p.running]).toEqual([0, false, true, false])
    p.go(1)
    expect([p.step, p.settled, p.time >= 0.5]).toEqual([1, true, true])
  })
  it('người dùng tự bấm chạy thì lật từng bước theo nhịp, hình nào cũng là hình cuối', () => {
    const p = createLessonPlayer(steps, { reduced: true })
    p.toggle()
    expect([p.step, p.playing, p.settled]).toEqual([1, true, true])
    run(p, 1000)
    expect([p.step, p.settled]).toEqual([2, true])
    run(p, 1500)
    expect([p.playing, p.button]).toEqual([false, 'replay'])
  })
})

describe('mở ở giữa bài', () => {
  it('đổi cột đặt người thì vào thẳng bước canh cột, chạy hình bước đó rồi đứng', () => {
    const p = createLessonPlayer(steps, { step: 1, autoPlay: false })
    expect([p.step, p.playing, p.running]).toEqual([1, false, true])
    run(p, 9000)
    expect([p.step, p.settled]).toEqual([1, true])
  })
})
