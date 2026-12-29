// Kích thước và cách cắt dòng chữ cho tờ hướng dẫn gửi người chụp (SPEC mục 10, phiếu 3-2).
// Không import React, không đụng document hay canvas để test thuần.
import type { LessonStep } from '../ve'

export const SHEET_WIDTH = 1080
export const PAD = 40
export const GAP = 24
export const COL = 488
export const TEXT_PAD = 12
export const TEXT_WIDTH = COL - 2 * TEXT_PAD

export const PICTURE = { width: 488, height: 570 }

export const TITLE = { size: 34, line: 44, bold: true }
export const NOTE = { size: 28, line: 38, bold: false }

export const MAX_PIXELS = 16_777_216

export type Measure = (text: string, size: number, bold: boolean) => number

export interface SheetCell {
  step: number
  x: number
  y: number
  width: number
  height: number
  title: string[]
  note: string[]
}

/** Cắt một chữ quá dài thành các đoạn vừa maxWidth theo từng ký tự */
function splitLongWord(word: string, size: number, bold: boolean, maxWidth: number, measure: Measure): string[] {
  const parts: string[] = []
  let part = ''
  for (const ch of word) {
    const next = part + ch
    if (part && measure(next, size, bold) > maxWidth) {
      parts.push(part)
      part = ch
    } else {
      part = next
    }
  }
  if (part) parts.push(part)
  return parts
}

/** Cắt chữ theo dấu cách sao cho mỗi dòng có độ rộng <= maxWidth; chữ đơn quá dài thì cắt theo ký tự */
export function wrapText(text: string, size: number, bold: boolean, maxWidth: number, measure: Measure): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []

  const lines: string[] = []
  let current = ''

  for (const word of words) {
    if (current) {
      const candidate = `${current} ${word}`
      if (measure(candidate, size, bold) <= maxWidth) {
        current = candidate
        continue
      }
      lines.push(current)
      current = ''
    }

    if (measure(word, size, bold) <= maxWidth) {
      current = word
    } else {
      const parts = splitLongWord(word, size, bold, maxWidth, measure)
      lines.push(...parts.slice(0, -1))
      current = parts[parts.length - 1] ?? ''
    }
  }

  if (current) lines.push(current)
  return lines
}

/** Xếp các bước thành hai cột, y tính từ 0 (chưa gồm đầu tờ và bảng cuối tờ) */
export function layoutSheet(steps: readonly LessonStep[], measure: Measure): { width: 1080; height: number; cells: SheetCell[] } {
  const cells: SheetCell[] = []
  let rowY = 0
  let rowMaxH = 0

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i]!
    const col = i % 2
    if (col === 0 && i > 0) {
      rowY += rowMaxH + GAP
      rowMaxH = 0
    }

    const title = wrapText(step.lines.join('. '), TITLE.size, true, TEXT_WIDTH, measure)
    const note = wrapText(step.note ?? step.part ?? '', NOTE.size, false, TEXT_WIDTH, measure)
    const height = PICTURE.height + 16 + title.length * TITLE.line + (note.length ? 8 + note.length * NOTE.line : 0) + 16

    cells.push({
      step: i,
      x: PAD + col * (COL + GAP),
      y: rowY,
      width: COL,
      height,
      title,
      note,
    })
    if (height > rowMaxH) rowMaxH = height
  }

  return {
    width: SHEET_WIDTH as 1080,
    height: steps.length ? rowY + rowMaxH : 0,
    cells,
  }
}

export interface SheetPlan {
  width: 1080
  height: number
  /** Chỗ vẽ tấm tổng quát. null: bài trên ảnh minh họa, không có tấm tổng quát */
  top: { x: number; y: number; width: number; height: number } | null
  /** Dòng "Đứng lại chỗ đã chụp tấm N" */
  topLine: { y: number; lines: string[] } | null
  /** Các ô của layoutSheet, y đã cộng phần đầu tờ */
  cells: SheetCell[]
  /** Bảng cuối tờ */
  facts: { y: number; label: string; lines: string[] }[]
}

/** Tính bố cục cả tờ hướng dẫn: đầu tờ (tùy chọn), các ô bước, bảng cuối tờ */
export function planSheet(
  steps: readonly LessonStep[],
  facts: readonly [string, string][],
  top: { width: number; height: number; number: number } | null,
  measure: Measure,
): SheetPlan {
  const innerWidth = SHEET_WIDTH - 2 * PAD
  let topRect: SheetPlan['top'] = null
  let topLine: SheetPlan['topLine'] = null
  let cellsY = PAD

  if (top) {
    const topHeight = Math.min(1333, Math.round((innerWidth * top.height) / top.width))
    topRect = { x: PAD, y: PAD, width: innerWidth, height: topHeight }
    const lines = wrapText(`Đứng lại chỗ đã chụp tấm ${top.number}`, TITLE.size, true, innerWidth, measure)
    topLine = { y: topRect.y + topRect.height + 24, lines }
    cellsY = topLine.y + lines.length * TITLE.line + 32
  }

  const layout = layoutSheet(steps, measure)
  const cells = layout.cells.map((cell) => ({ ...cell, y: cell.y + cellsY }))

  let bottom = cells.length > 0 ? cellsY + layout.height : topLine ? topLine.y + topLine.lines.length * TITLE.line : 0
  const factRows: SheetPlan['facts'] = []
  if (facts.length > 0) {
    let factY = bottom + 40
    for (const [label, text] of facts) {
      const lines = wrapText(text, NOTE.size, false, innerWidth - 120, measure)
      factRows.push({ y: factY, label, lines })
      bottom = factY + lines.length * NOTE.line
      factY = bottom + 16
    }
  }

  const height = bottom + PAD
  if (SHEET_WIDTH * height >= MAX_PIXELS) {
    throw new Error('Tờ hướng dẫn quá dài')
  }

  return {
    width: SHEET_WIDTH as 1080,
    height,
    top: topRect,
    topLine,
    cells,
    facts: factRows,
  }
}

