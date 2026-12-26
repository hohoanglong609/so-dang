import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { letStore, quiet } from '../src/ui/quiet'

const store = vi.hoisted(() => ({ busy: false }))
vi.mock('../src/data/revive', () => ({ isStoring: () => store.busy }))
beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

for (const [name, wait] of [
  ['dựng người', letStore],
  ['vẽ thẻ', quiet],
] as const) {
  it(`${name}: thứ vừa bấm đang ghi dở thì đợi ghi xong đã`, async () => {
    const go = vi.fn()
    store.busy = true
    void wait().then(go)
    await vi.advanceTimersByTimeAsync(120)
    expect(go).not.toHaveBeenCalled()
    store.busy = false
    await vi.advanceTimersByTimeAsync(20)
    expect(go).toHaveBeenCalled()
  })
  it(`${name}: kho đứng im thì vẫn làm tiếp, không đợi mãi`, async () => {
    const go = vi.fn()
    store.busy = true
    void wait().then(go)
    await vi.advanceTimersByTimeAsync(300)
    expect(go).toHaveBeenCalled()
  })
}
