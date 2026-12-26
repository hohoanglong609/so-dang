import { describe, expect, test } from 'vitest'
import { BASE, saveQueue } from '../src/core/save-queue'

/** Máy lúc ghi được lúc không: mỗi lần ghi chờ tới khi test cho xong hoặc cho hỏng */
function setup() {
  const calls: { id: string; value: number; ok: () => void; fail: () => void }[] = [],
    told: boolean[] = [],
    kept: { again: () => void } = { again: () => {} },
    save = saveQueue<number>(
      (id, value) => new Promise((ok, fail) => calls.push({ id, value, ok, fail: () => fail(new Error('Hết chỗ')) })),
      (lost, again) => {
        told.push(lost)
        kept.again = again
      },
    ),
    end = async (i: number, how: 'ok' | 'fail') => {
      calls[i]![how]()
      await new Promise((r) => setTimeout(r))
    }
  return { calls, told, kept, save, end, sent: () => calls.map((c) => `${c.id}${c.value}`) }
}

describe('saveQueue', () => {
  test('ghi được thì báo không còn gì thiếu', async () => {
    const { save, end, told, sent } = setup()
    save('a', 1)
    await end(0, 'ok')
    expect(told).toEqual([false])
    expect(sent()).toEqual(['a1'])
  })

  test('đợi được tới lúc món này ghi xong, ghi hỏng thì cũng thôi đợi', async () => {
    const { save, end } = setup()
    let over = 0
    void save('a', 1).then(() => over++)
    void save('b', 1).then(() => over++)
    await new Promise((r) => setTimeout(r))
    expect(over).toBe(0)
    await end(0, 'ok')
    expect(over).toBe(1)
    await end(1, 'fail')
    expect(over).toBe(2)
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

  test('máy ghi được trở lại thì ghi bù ngay, không cần ai bấm gì thêm', async () => {
    const { save, end, told, kept, sent } = setup()
    save('a', 1)
    save('b', 1)
    save('c', 1)
    await end(0, 'fail')
    await end(1, 'fail')
    kept.again()
    // Món đang ghi dở thì không gửi thêm lần nữa
    kept.again()
    expect(sent().slice(3)).toEqual(['a1', 'b1'])
    for (const i of [2, 3, 4]) await end(i, 'ok')
    expect(told.at(-1)).toBe(false)
    kept.again()
    expect(sent()).toHaveLength(5)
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

  test('ghi bù cả loạt thì nền đi trước, mỗi món một lần', async () => {
    const { save, end, told, kept, sent } = setup()
    save('a', 1)
    save(BASE, 1)
    await end(0, 'fail')
    await end(1, 'fail')
    kept.again()
    expect(sent().slice(2)).toEqual([`${BASE}1`])
    await end(2, 'ok')
    expect(sent().slice(3)).toEqual(['a1'])
    await end(3, 'ok')
    expect(told.at(-1)).toBe(false)
  })

  test('sửa tiếp một chỗ trong lúc bản trước của nó còn đợi nền: bản cũ không được ghi sau, đè mất bản mới', async () => {
    const { save, end, told, sent } = setup()
    save(BASE, 1)
    save('a', 1)
    await end(0, 'fail')
    await end(1, 'fail')
    // Máy vừa ghi được trở lại: bản 2 đợi nền, nền chưa ghi xong thì đã có bản 3
    save('a', 2)
    save('a', 3)
    expect(sent().slice(2)).toEqual([`${BASE}1`, 'a3'])
    await end(2, 'ok')
    await end(3, 'ok')
    expect(sent().slice(4)).toEqual([])
    expect(told.at(-1)).toBe(false)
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
