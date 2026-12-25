// Xin iPhone giữ dữ liệu của app lâu dài.
import { afterEach, expect, it, vi } from 'vitest'
import { askToKeep } from '../src/data/keep'

afterEach(() => vi.unstubAllGlobals())
/** Máy giả: đang giữ sẵn chưa, xin thì có cho không */
const phone = (kept: () => unknown, ask: () => unknown) => {
  const persist = vi.fn(async () => ask())
  vi.stubGlobal('navigator', { storage: { persisted: async () => kept(), persist } })
  return persist
}
const broken = () => {
  throw new DOMException('Bị chặn', 'SecurityError')
}

it('đang giữ sẵn rồi thì không xin nữa', async () => {
  const persist = phone(() => true, broken)
  expect(await askToKeep()).toBe(true)
  expect(persist).not.toHaveBeenCalled()
})
it('chưa giữ thì xin một lần, máy cho hay không thì nói lại đúng vậy', async () => {
  for (const answer of [true, false]) {
    const persist = phone(() => false, () => answer)
    expect(await askToKeep()).toBe(answer)
    expect(persist).toHaveBeenCalledTimes(1)
  }
})
it('máy không có API này, hoặc có mà báo lỗi: không biết, và không ném lỗi', async () => {
  for (const navigator of [{}, { storage: {} }]) {
    vi.stubGlobal('navigator', navigator)
    expect(await askToKeep()).toBeNull()
  }
  phone(broken, () => true)
  expect(await askToKeep()).toBeNull()
  phone(() => false, broken)
  expect(await askToKeep()).toBeNull()
})
