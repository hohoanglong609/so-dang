import { describe, expect, test } from 'vitest'
import { createWarmer } from '../src/ve/warm'

const setup = () => {
  const drawn: string[] = [],
    warm = createWarmer(
      (step) => (step < 2 ? [[step + 1, 0], [step + 1, 99]] : []),
      (f, w, h, o) => drawn.push(`${f.join('@')} ${w}x${h} ${o.angle ?? 0}`),
    )
  return { drawn, warm }
}

describe('vẽ thử trước hình của bước sau', () => {
  test('mỗi lần gọi làm đúng một hình, hết hình thì báo hết', () => {
    const { drawn, warm } = setup()
    expect(warm(0, 10, 20, {})).toBe(true)
    expect(drawn).toEqual(['1@0 10x20 0'])
    expect(warm(0, 10, 20, {})).toBe(true)
    expect(drawn).toEqual(['1@0 10x20 0', '1@99 10x20 0'])
    expect(warm(0, 10, 20, {})).toBe(false)
    expect(drawn).toHaveLength(2)
  })
  test('quay lại bước cũ thì không vẽ lại', () => {
    const { drawn, warm } = setup()
    while (warm(0, 10, 20, {}));
    while (warm(1, 10, 20, {}));
    while (warm(0, 10, 20, {}));
    expect(drawn).toHaveLength(4)
  })
  test('đổi cỡ hay đổi góc nhìn thì hình cũ không dùng được nữa', () => {
    const { drawn, warm } = setup()
    while (warm(0, 10, 20, {}));
    while (warm(0, 10, 20, { angle: 30 }));
    while (warm(0, 11, 20, { angle: 30 }));
    while (warm(0, 10, 20, {}));
    expect(drawn.map((d) => d.slice(4))).toHaveLength(8)
  })
  test('bước cuối không còn gì để làm', () => {
    expect(setup().warm(2, 10, 20, {})).toBe(false)
  })
})
