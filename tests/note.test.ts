// Ô "Muốn chụp kiểu gì?" ở Cảnh mới: tối đa 200 chữ cái, dán dài thì cắt ở hết từ.
import { describe, expect, it } from 'vitest'
import { fitNote, NOTE_MAX } from '../src/core/note'

const long = 'ưu tiên dáng đứng '.repeat(20)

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
  })
})
