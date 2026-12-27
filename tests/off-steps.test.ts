// "Lệch chỗ nào thì mở lại bước đó": chỉ lấy các bước canh khung của chính bài đang chiếu, số bước phải trỏ đúng bước trong bài.
import { describe, expect, it } from 'vitest'
import { offSteps } from '../src/core/off-steps'
import { sampleScenes } from '../src/data/sample-scene'
import { poses, shootLesson, type LessonStep, type OverviewPhoto, type Spot } from '../src/ve'

const step = (kind: string, line = `Câu của ${kind}`): LessonStep => ({ kind, part: null, lines: [line], note: null, seconds: 1, holdMs: 1000 }),
  photo: OverviewPhoto = { id: 'anh', image: null as never, width: 1536, height: 2048, focal35: 26, horizon: 0.5, number: 1 }

describe('lệch chỗ nào', () => {
  it('chỉ lấy bước canh khung, giữ đúng số bước trong bài, viết thường chữ đầu', () => {
    expect(offSteps(['dung', 'may', 'zoom', 'vach', 'cot', 'sang', 'don', 'bam'].map((k) => step(k)))).toEqual([
      { step: 3, text: 'câu của vach' },
      { step: 4, text: 'câu của cot' },
    ])
    expect(offSteps([step('ti', 'Để người cao một phần ba khung'), step('lech', 'Đặt người ở vạch dọc bên trái')]).map((s) => s.text)).toEqual(['để người cao một phần ba khung', 'đặt người ở vạch dọc bên trái'])
  })
  it('nhiều hơn ba thì lấy ba bước đầu, không có thì trống', () => {
    expect(offSteps(['dung', 'sau', 'vach', 'chan', 'ti', 'cot', 'lech', 'nhom'].map((k) => step(k))).map((s) => s.step)).toEqual([1, 2, 3])
    expect(offSteps([step('dung'), step('bam')])).toEqual([])
  })
  it('32 dáng và hai cảnh mẫu: bài nào cũng có ít nhất một chỗ để so, câu khớp với bước nó trỏ tới', () => {
    const spots: Spot[] = [
      ...poses.map((p) => ({ poseId: p.id, x: 0.5, y: 0.8, scale: 0.3, mirrored: false, side: null, light: 'deu' as const, stand: null, camera: null, why: null, clean: [] })),
      ...Object.values(sampleScenes).flatMap((s) => s.shots.map((q) => q.spot)),
    ]
    for (const spot of spots) {
      const { steps } = shootLesson(photo, spot),
        found = offSteps(steps)
      expect(found.length, spot.poseId).toBeGreaterThan(0)
      for (const { step, text } of found) expect(steps[step]!.lines[0]!.toLowerCase(), spot.poseId).toBe(text.toLowerCase())
    }
  })
})
