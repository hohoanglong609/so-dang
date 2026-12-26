// Ô "Muốn chụp kiểu gì?" ở Cảnh mới: tối đa 200 chữ cái, dán dài thì cắt ở hết từ.
import { describe, expect, it } from 'vitest'
import { fitNote as fitNoteAt, NOTE_MAX } from '../src/core/note'

const long = 'ưu tiên dáng đứng '.repeat(20),
  /** Gõ, dán ở cuối ô */
  fitNote = (next: string, now: string) => fitNoteAt(next, now, next.length).text

describe('ghi chú của cảnh', () => {
  it('còn chỗ thì giữ nguyên, kể cả dấu cách đang gõ dở', () => {
    for (const text of ['', 'Áo trắng ', 'x'.repeat(NOTE_MAX)]) expect(fitNote(text, '')).toBe(text)
  })
  it('dán dài thì cắt ở hết từ, không cắt ngang chữ', () => {
    // Chữ cái thứ 200 rơi vào đủ mọi chỗ của một câu: giữa từ, cuối từ, dấu cách
    for (let i = 0; i < 18; i++) {
      const text = long.slice(i),
        got = fitNote(text, '')
      expect(got.length).toBeLessThanOrEqual(NOTE_MAX)
      expect(got.length).toBeGreaterThan(NOTE_MAX - 10)
      expect(text.startsWith(got)).toBe(true)
      expect(text[got.length]).toBe(' ')
      expect(got).toMatch(/\S$/)
    }
  })
  it('đúng 200 chữ cái là vừa hết một từ thì không bỏ từ đó', () => {
    const word = 'a'.repeat(99)
    expect(fitNote(`${word} ${word}b thêm`, '')).toBe(`${word} ${word}b`)
  })
  it('một chữ dài hơn cả ô thì đành cắt ngang', () => {
    expect(fitNote('x'.repeat(500), '')).toHaveLength(NOTE_MAX)
  })
  it('ô đã đầy mà gõ thêm thì không mất gì đang có', () => {
    const full = `${'áo trắng '.repeat(22)}ab`
    expect(full).toHaveLength(NOTE_MAX)
    expect(fitNote(`${full}c`, full)).toBe(full)
  })
  it('dán nhiều dòng thì nối thành một dòng', () => {
    expect(fitNote('Áo trắng\n\nlên nhạc\r\nít đồ', '')).toBe('Áo trắng lên nhạc ít đồ')
  })})
describe('ghi chú: gõ, dán vào giữa câu', () => {
  /** Ô đang có now, con trỏ hoặc phần đang bôi đen là dấu | hoặc [ ]. Chèn put rồi trả lại chữ, con trỏ là | */
  const put = (now: string, piece: string) => {
    const [from, to] = now.includes('|') ? [now.indexOf('|'), now.indexOf('|')] : [now.indexOf('['), now.indexOf(']') - 1],
      text = now.replace(/[|[\]]/g, ''),
      { text: got, caret } = fitNoteAt(text.slice(0, from) + piece + text.slice(to), text, from + piece.length)
    return `${got.slice(0, caret)}|${got.slice(caret)}`
  }
  it('dán dài vào giữa thì chỉ cắt phần vừa dán: chữ đã viết ở trước, ở sau còn nguyên', () => {
    const got = put('ĐẦU câu của tôi.| CUỐI câu quan trọng', ` ${long}`),
      text = got.replace('|', '')
    expect(got).toMatch(/^ĐẦU câu của tôi\. ưu tiên dáng đứng .*\S\| CUỐI câu quan trọng$/)
    expect(text.length).toBeLessThanOrEqual(NOTE_MAX)
    expect(text.length).toBeGreaterThan(NOTE_MAX - 8)
    // Cắt ở hết từ
    expect(` ${long}`.includes(`${got.slice(0, got.indexOf('|')).split(' ').at(-1)!} `)).toBe(true)
  })
  it('đoạn dán có dấu cách ở cuối thì cắt rồi vẫn không dính vào chữ phía sau', () => {
    expect(put('đầu |cuối', long)).toMatch(/^đầu ưu .*[^ ] \|cuối$/)
    expect(put('đầu |cuối', long).length).toBeLessThanOrEqual(NOTE_MAX + 1)
  })
  it('dán có xuống dòng: nối thành một dòng, con trỏ ở ngay sau đoạn vừa dán', () => {
    expect(put('một| hai', '\nhai dòng\n')).toBe('một hai dòng |hai')
    expect(put('một|', '\nhai\r\n\r\nba')).toBe('một hai ba|')
    expect(put('một| bốn', '\n\nhai\r\nba')).toBe('một hai ba| bốn')
  })
  it('ô đã đầy: gõ thêm ở đâu cũng không nhận, con trỏ đứng yên. Xóa bớt thì gõ được lại', () => {
    const full = `${'aa '.repeat(66)}aa`
    expect(full).toHaveLength(NOTE_MAX)
    expect(put(`aa a|${full.slice(4)}`, 'a')).toBe(`aa a|${full.slice(4)}`)
    expect(put(`${full.slice(0, 5)}|${full.slice(6)}`, 'b')).toBe(`${full.slice(0, 5)}b|${full.slice(6)}`)
    expect(put(`${full.slice(0, 5)}[${full.slice(5, 9)}]${full.slice(9)}`, '')).toBe(`${full.slice(0, 5)}|${full.slice(9)}`)
  })
  it('thay chỗ đang bôi đen bằng từ dài quá thì giữ nguyên chỗ cũ, không mất chữ', () => {
    const full = `${'aa '.repeat(66)}aa`
    expect(put(`${full.slice(0, 3)}[aa]${full.slice(5)}`, 'nghiêng')).toBe(`${full.slice(0, 5)}|${full.slice(5)}`)
  })
  it('không cắt đôi một biểu tượng cảm xúc', () => {
    expect(put(`${'x'.repeat(199)}|`, '🌅')).toBe(`${'x'.repeat(199)}|`)
    expect(fitNoteAt('🌅'.repeat(150) + 'x', 'x', 300).text).toBe('🌅'.repeat(99) + 'x')
  })
  it('con trỏ máy báo không khớp (hoàn tác, kéo thả chữ): vẫn chỉ cắt phần mới', () => {
    expect(fitNoteAt(`đầu ${long}cuối`, 'đầu cuối', 0).text).toMatch(/^đầu ưu .*cuối$/)
  })
})
