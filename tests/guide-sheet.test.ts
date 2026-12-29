import { describe, expect, it } from 'vitest'
import { NOTE, TEXT_WIDTH, TITLE, wrapText, type Measure } from '../src/core/guide-sheet'

const measure: Measure = (t, size, bold) => t.length * size * (bold ? 0.62 : 0.56)

describe('cắt dòng chữ cho tờ hướng dẫn', () => {
  it('chữ rỗng và toàn dấu cách trả mảng rỗng', () => {
    expect(wrapText('', NOTE.size, NOTE.bold, TEXT_WIDTH, measure)).toEqual([])
    expect(wrapText('   ', NOTE.size, NOTE.bold, TEXT_WIDTH, measure)).toEqual([])
  })

  it('câu ngắn ra đúng một dòng và giữ nguyên chữ', () => {
    const text = 'Đứng lùi lại hai bước'
    expect(wrapText(text, NOTE.size, NOTE.bold, TEXT_WIDTH, measure)).toEqual([text])
  })

  it('bỏ dấu cách thừa ở đầu, cuối và giữa', () => {
    const text = '   Đứng   lùi   lại   hai   bước   '
    expect(wrapText(text, NOTE.size, NOTE.bold, TEXT_WIDTH, measure)).toEqual(['Đứng lùi lại hai bước'])
  })

  it('câu dài 200 ký tự chia nhiều dòng, dòng nào cũng vừa TEXT_WIDTH', () => {
    const text =
      'Đứng lùi lại vài bước rồi nghiêng máy sang bên trái một chút để giữ trọn khung cửa sổ phía sau người mẫu, tránh phần cột điện sát mép phải khung hình và chờ ánh nắng mềm chiếu đều vào gương mặt rồi bấm chụp.'
    expect(text.length).toBeGreaterThanOrEqual(200)
    const lines = wrapText(text, NOTE.size, NOTE.bold, TEXT_WIDTH, measure)
    expect(lines.length).toBeGreaterThan(1)
    for (const line of lines) {
      expect(measure(line, NOTE.size, NOTE.bold)).toBeLessThanOrEqual(TEXT_WIDTH)
    }
  })

  it('một chữ dài 60 ký tự không dấu cách được cắt theo từng ký tự, mỗi dòng vừa maxWidth', () => {
    const word = 'a'.repeat(60)
    const lines = wrapText(word, TITLE.size, TITLE.bold, TEXT_WIDTH, measure)
    expect(lines.length).toBeGreaterThan(1)
    expect(lines.join('')).toBe(word)
    for (const line of lines) {
      expect(measure(line, TITLE.size, TITLE.bold)).toBeLessThanOrEqual(TEXT_WIDTH)
    }
  })

  it('không mất chữ khi xuống dòng, kể cả câu có dấu tiếng Việt', () => {
    const text =
      'Giơ bàn tay ra rồi xoay người một vòng. Phía nào lòng bàn tay sáng đều thì quay mặt về phía đó để gương mặt không bị sấp bóng dưới nắng gắt buổi trưa.'
    const lines = wrapText(text, TITLE.size, TITLE.bold, TEXT_WIDTH, measure)
    expect(lines.length).toBeGreaterThan(1)
    expect(lines.join('').replace(/\s+/g, '')).toBe(text.replace(/\s+/g, ''))
    for (const line of lines) {
      expect(measure(line, TITLE.size, TITLE.bold)).toBeLessThanOrEqual(TEXT_WIDTH)
    }
  })

  it('cỡ chữ tối thiểu cho tiêu đề và câu phụ để đọc rõ sau khi nén', () => {
    expect(TITLE.size).toBeGreaterThanOrEqual(34)
    expect(NOTE.size).toBeGreaterThanOrEqual(28)
  })
})
