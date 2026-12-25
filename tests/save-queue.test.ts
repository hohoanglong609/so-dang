import { describe, expect, test } from 'vitest'
import { BASE, saveQueue } from '../src/core/save-queue'

/** Máy lúc ghi được lúc không: mỗi lần ghi chờ tới khi test cho xong hoặc cho hỏng */
function setup() {
  const calls: { id: string; value: number; ok: () => void; fail: () => void }[] = [],
    told: boolean[] = [],
    save = saveQueue<number>(
      (id, value) => new Promise((ok, fail) => calls.push({ id, value, ok, fail: () => fail(new Error('Hết chỗ')) })),
      (lost) => told.push(lost),
    ),
    end = async (i: number, how: 'ok' | 'fail') => {
      calls[i]![how]()
      await new Promise((r) => setTimeout(r))
    }
  return { calls, told, save, end, sent: () => calls.map((c) => `${c.id}${c.value}`) }
}

describe('saveQueue', () => {
  test('ghi được thì báo không còn gì thiếu', async () => {
    const { save, end, told, sent } = setup()
    save('a', 1)
    await end(0, 'ok')
    expect(told).toEqual([false])
    expect(sent()).toEqual(['a1'])
  })

  test('chỗ này hỏng, chỗ khác ghi được: vẫn báo thiếu cho tới khi ghi bù xong', async () => {
    const { save, end, told, sent } = setup()
    save('a', 1)
    await end(0, 'fail')
    expect(told).toEqual([true])
    save('b', 1)
    await end(1, 'ok')
    expect(told.at(-1)).toBe(true)
    expect(sent()).toEqual(['a1', 'b1', 'a1'])
    await end(2, 'ok')
    expect(told.at(-1)).toBe(false)
  })

  test('ghi bù bản mới nhất, không ghi lại bản cũ', async () => {
    const { save, end, told, sent } = setup()
    save('a', 1)
    await end(0, 'fail')
    save('a', 2)
    await end(1, 'ok')
    expect(sent()).toEqual(['a1', 'a2'])
    expect(told.at(-1)).toBe(false)
  })

  test('bản cũ hỏng sau khi đã có bản mới thì không tính', async () => {
    const { save, end, told, sent } = setup()
    save('a', 1)
    save('a', 2)
    await end(1, 'ok')
    await end(0, 'fail')
    expect(told).toEqual([false])
    expect(sent()).toEqual(['a1', 'a2'])
  })

  test('hai chỗ cùng hỏng: mỗi chỗ chỉ ghi bù một lần mỗi lượt, không lặp mãi khi máy vẫn hỏng', async () => {
    const { save, end, told, sent } = setup()
    save('a', 1)
    save('b', 1)
    await end(0, 'fail')
    await end(1, 'fail')
    save('c', 1)
    await end(2, 'ok')
    expect(sent().slice(3)).toEqual(['a1', 'b1'])
    await end(3, 'fail')
    await end(4, 'fail')
    expect(sent()).toHaveLength(5)
    expect(told.at(-1)).toBe(true)
  })
})

// Cả bộ gợi ý mới là món nền: chưa vào được máy thì trong máy chưa có các chỗ đó, sửa chỗ nào cũng không có gì để ghi vào
describe('món nền', () => {
  test('nền hỏng: món tới sau ghi bù nền trước, rồi các món hỏng cũ, rồi mới tới nó', async () => {
    const { save, end, told, sent } = setup()
    save(BASE, 1)
    save('a', 1)
    await end(0, 'fail')
    await end(1, 'fail')
    save('b', 1)
    expect(sent().slice(2)).toEqual([`${BASE}1`])
    await end(2, 'ok')
    expect(told.at(-1)).toBe(true)
    expect(sent().slice(3)).toEqual(['a1', 'b1'])
    await end(3, 'ok')
    await end(4, 'ok')
    expect(told.at(-1)).toBe(false)
  })

  test('nền vẫn hỏng thì vẫn báo thiếu, mỗi món mới thử lại nền một lần, không lặp mãi', async () => {
    const { save, end, told, sent } = setup()
    save(BASE, 1)
    await end(0, 'fail')
    save('a', 1)
    await end(1, 'fail')
    await end(2, 'fail')
    expect(sent()).toEqual([`${BASE}1`, `${BASE}1`, 'a1'])
    expect(told).toEqual([true, true, true])
  })

  test('nền đang ghi dở thì không ghi thêm lần nữa', async () => {
    const { save, end, told, sent } = setup()
    save(BASE, 1)
    save('a', 1)
    await end(0, 'ok')
    await end(1, 'ok')
    expect(sent()).toEqual([`${BASE}1`, 'a1'])
    expect(told.at(-1)).toBe(false)
  })
})
