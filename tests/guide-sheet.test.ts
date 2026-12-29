import { describe, expect, it } from 'vitest'
import { GAP, NOTE, PAD, PICTURE, TEXT_WIDTH, TITLE, layoutSheet, wrapText, type Measure, type SheetCell } from '../src/core/guide-sheet'
import { depthScene } from '../src/data/sample-scene'
import { poses, shootLesson, type LessonStep, type OverviewPhoto, type Spot } from '../src/ve'

const measure: Measure = (t, size, bold) => t.length * size * (bold ? 0.62 : 0.56)
const wideMeasure: Measure = (t, size, bold) => measure(t, size, bold) * 1.2

const stripSpaces = (s: string) => s.replace(/\s+/g, '')

const sheetPhoto: OverviewPhoto = { id: 'to', image: null as never, width: 1650, height: 2200, focal35: 26, horizon: 0.5, number: 2 }
const depthPhoto: OverviewPhoto = { id: 'den', image: null as never, width: 1200, height: 1600, focal35: 24, horizon: 0.5, number: 1 }
const own = (poseId: string): Spot => ({ poseId, x: 0.46, y: 0.86, scale: 0.24, mirrored: false, side: null, light: 'deu', stand: null, camera: null, why: null, clean: [] })

const totalChars = (steps: readonly LessonStep[]) =>
  steps.reduce((sum, s) => sum + s.lines.join('. ').length + (s.note ?? s.part ?? '').length, 0)

function findLongestPose() {
  let best = poses[0]!
  let bestSteps = shootLesson(sheetPhoto, own(best.id)).steps
  let bestLen = totalChars(bestSteps)
  for (const p of poses.slice(1)) {
    const steps = shootLesson(sheetPhoto, own(p.id)).steps
    const len = totalChars(steps)
    if (len > bestLen) {
      best = p
      bestSteps = steps
      bestLen = len
    }
  }
  return { pose: best, steps: bestSteps, chars: bestLen }
}

function checkLayout(steps: readonly LessonStep[], layout: { width: 1080; height: number; cells: SheetCell[] }, m: Measure) {
  expect(layout.width).toBe(1080)
  expect(layout.height).toBeGreaterThan(0)
  expect(layout.cells.length).toBe(steps.length)

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i]!
    const cell = layout.cells[i]!
    expect(cell.step).toBe(i)
    expect([40, 552]).toContain(cell.x)
    expect(cell.x).toBe(PAD + (i % 2) * (488 + GAP))
    expect(cell.width).toBe(488)
    for (const line of cell.title) {
      expect(m(line, TITLE.size, true)).toBeLessThanOrEqual(TEXT_WIDTH)
    }
    for (const line of cell.note) {
      expect(m(line, NOTE.size, false)).toBeLessThanOrEqual(TEXT_WIDTH)
    }
    expect(stripSpaces(cell.title.join(''))).toBe(stripSpaces(step.lines.join('. ')))
    const expectedNote = step.note ?? step.part ?? ''
    expect(stripSpaces(cell.note.join(''))).toBe(stripSpaces(expectedNote))
    const expectedHeight = PICTURE.height + 16 + cell.title.length * TITLE.line + (cell.note.length ? 8 + cell.note.length * NOTE.line : 0) + 16
    expect(cell.height).toBe(expectedHeight)
  }

  const rows: SheetCell[][] = []
  for (let i = 0; i < layout.cells.length; i += 2) {
    rows.push(layout.cells.slice(i, i + 2))
  }
  expect(rows[0]![0]!.y).toBe(0)
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r]!
    const rowY = row[0]!.y
    for (const cell of row) expect(cell.y).toBe(rowY)
    const maxH = Math.max(...row.map((c) => c.height))
    if (r + 1 < rows.length) {
      expect(rows[r + 1]![0]!.y).toBeGreaterThanOrEqual(rowY + maxH)
      expect(rows[r + 1]![0]!.y).toBe(rowY + maxH + GAP)
    } else {
      expect(layout.height).toBe(rowY + maxH)
    }
  }
}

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

describe('bố cục ô các bước trên tờ hướng dẫn', () => {
  const longest = findLongestPose()
  const deepSpot = depthScene.shots.find((s) => s.spot.depth)!.spot
  const deepSteps = shootLesson(depthPhoto, deepSpot).steps
  const threeSteps = shootLesson(sheetPhoto, own('ba-nguoi-ngoi-so-le')).steps

  it('không có bước nào thì height bằng 0 và cells rỗng', () => {
    expect(layoutSheet([], measure)).toEqual({ width: 1080, height: 0, cells: [] })
  })

  it('bài dài nhất trong 32 dáng xếp ô đúng, không chồng hàng, không quá bề rộng', () => {
    const layout = layoutSheet(longest.steps, measure)
    checkLayout(longest.steps, layout, measure)
  })

  it('chỗ có chiều sâu xếp ô đúng, không chồng hàng, không quá bề rộng', () => {
    const layout = layoutSheet(deepSteps, measure)
    checkLayout(deepSteps, layout, measure)
  })

  it('dáng 3 người ba-nguoi-ngoi-so-le xếp ô đúng, không chồng hàng, không quá bề rộng', () => {
    const layout = layoutSheet(threeSteps, measure)
    checkLayout(threeSteps, layout, measure)
  })

  it('cả 32 dáng không ô nào có dòng quá TEXT_WIDTH', () => {
    for (const p of poses) {
      const steps = shootLesson(sheetPhoto, own(p.id)).steps
      const layout = layoutSheet(steps, measure)
      expect(layout.cells.length, p.id).toBe(steps.length)
      for (const cell of layout.cells) {
        for (const line of cell.title) {
          expect(measure(line, TITLE.size, true), `${p.id} bước ${cell.step}`).toBeLessThanOrEqual(TEXT_WIDTH)
        }
        for (const line of cell.note) {
          expect(measure(line, NOTE.size, false), `${p.id} bước ${cell.step}`).toBeLessThanOrEqual(TEXT_WIDTH)
        }
      }
    }
  })

  it('thước giả rộng hơn 20% vẫn không ô nào quá TEXT_WIDTH và không mất chữ', () => {
    for (const [, steps] of [
      ['dài nhất', longest.steps],
      ['chiều sâu', deepSteps],
      ['3 người', threeSteps],
    ] as const) {
      const normal = layoutSheet(steps, measure)
      const wider = layoutSheet(steps, wideMeasure)
      checkLayout(steps, wider, wideMeasure)
      const countLines = (c: SheetCell[]) => c.reduce((sum, cell) => sum + cell.title.length + cell.note.length, 0)
      expect(countLines(wider.cells)).toBeGreaterThan(countLines(normal.cells))
    }
  })
})

