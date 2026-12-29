// Vẽ tờ hướng dẫn gửi người chụp (SPEC mục 10, 11; phiếu 3-2) thành ảnh JPEG 1080 px.
// Không dùng ctx.filter (tắt mặc định trên Safari iPhone). Trả bộ nhớ mọi canvas ngay khi xong.
import { NOTE, PAD, PICTURE, SHEET_WIDTH, TEXT_PAD, TITLE, planSheet, type Measure } from '../core/guide-sheet'
import { drawSpots, type OverviewPhoto, type ShootLesson, type Spot } from '../ve'
import { fontsSoon } from './late-fonts'

const BG = '#fff8f5' // --bg
const INK = '#2b2328' // --ink
const MUTED = '#6b5f66' // --muted
const ACCENT = '#a63d60' // --accent
const LINE = '#e9cfd7' // --line
const WHITE = '#fff' // --card
const DONT_RED = '#ff3b30' // .steps .dont b

const ERROR_DRAW = 'Không vẽ được tờ hướng dẫn'
const JPEG_QUALITY = 0.85
const FACT_GAP = 120 // khớp bề rộng nhãn khi tính ở planSheet (innerWidth - 120)
const BADGE_RADIUS = 26
const BADGE_INSET = 16
const CROSS_ARM = 10

export interface SheetInput {
  /** Đúng bài Cách chụp đang chạy trên màn, không dựng lại */
  lesson: ShootLesson
  /** Đúng bảng Đứng, Sáng, Dọn đang hiện dưới bài */
  facts: [string, string][]
  /** null: bài trên ảnh minh họa (thư viện, Chọn nhanh), bỏ tấm tổng quát */
  top: { photo: OverviewPhoto; spot: Spot; cho: number; photoNumber: number } | null
}

const font = (size: number, bold: boolean) => `${bold ? 700 : 400} ${size}px 'Be Vietnam Pro'`
const releaseCanvas = (canvas: HTMLCanvasElement) => {
  canvas.width = canvas.height = 0
}
const checkAborted = (signal?: AbortSignal) => {
  if (signal?.aborted) throw new DOMException('Đã đóng', 'AbortError')
}
const yieldFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

function makeCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    releaseCanvas(canvas)
    throw new Error(ERROR_DRAW)
  }
  return { canvas, ctx }
}

/** Vẽ nhiều dòng chữ canh giữa trong từng dòng để dấu tiếng Việt khớp nhau giữa Chrome và Safari */
function drawLines(ctx: CanvasRenderingContext2D, lines: readonly string[], x: number, y: number, lineHeight: number): void {
  ctx.textBaseline = 'middle'
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i]!, x, y + i * lineHeight + lineHeight / 2)
  }
}

/** Vòng tròn đánh số ở góc trên trái mỗi hình bước; bước 0 là vòng đỏ dấu X */
function drawBadge(ctx: CanvasRenderingContext2D, cellX: number, cellY: number, step: number): void {
  const cx = cellX + BADGE_INSET + BADGE_RADIUS
  const cy = cellY + BADGE_INSET + BADGE_RADIUS
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, BADGE_RADIUS, 0, Math.PI * 2)
  ctx.fillStyle = step === 0 ? DONT_RED : ACCENT
  ctx.fill()

  if (step === 0) {
    ctx.strokeStyle = WHITE
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(cx - CROSS_ARM, cy - CROSS_ARM)
    ctx.lineTo(cx + CROSS_ARM, cy + CROSS_ARM)
    ctx.moveTo(cx + CROSS_ARM, cy - CROSS_ARM)
    ctx.lineTo(cx - CROSS_ARM, cy + CROSS_ARM)
    ctx.stroke()
  } else {
    ctx.font = font(NOTE.size, true)
    ctx.fillStyle = WHITE
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(step), cx, cy)
  }
  ctx.restore()
}

export async function buildSheet(input: SheetInput, signal?: AbortSignal): Promise<Blob> {
  const { lesson, facts, top } = input

  // Đợi phông trước khi đo chữ: đo bằng phông máy rồi vẽ bằng phông thật sẽ tràn dòng
  await fontsSoon()
  checkAborted(signal)

  const ruler = makeCanvas(1, 1)
  let plan: ReturnType<typeof planSheet>
  try {
    const measure: Measure = (text, size, bold) => {
      ruler.ctx.font = font(size, bold)
      return ruler.ctx.measureText(text).width
    }
    plan = planSheet(
      lesson.steps,
      facts,
      top ? { width: top.photo.width, height: top.photo.height, number: top.photoNumber } : null,
      measure,
    )
  } finally {
    releaseCanvas(ruler.canvas)
  }

  checkAborted(signal)
  const main = makeCanvas(SHEET_WIDTH, plan.height)
  try {
    const { ctx } = main
    ctx.fillStyle = BG
    ctx.fillRect(0, 0, SHEET_WIDTH, plan.height)

    if (plan.top && top) {
      const topCanvas = makeCanvas(plan.top.width, plan.top.height)
      try {
        drawSpots(topCanvas.ctx, plan.top.width, plan.top.height, {
          photo: top.photo,
          spots: [top.spot],
          selected: 0,
          firstNumber: top.cho,
        })
        ctx.drawImage(topCanvas.canvas, plan.top.x, plan.top.y)
      } finally {
        releaseCanvas(topCanvas.canvas)
      }

      if (plan.topLine) {
        ctx.font = font(TITLE.size, TITLE.bold)
        ctx.fillStyle = INK
        ctx.textAlign = 'left'
        drawLines(ctx, plan.topLine.lines, PAD, plan.topLine.y, TITLE.line)
      }
    }

    for (const cell of plan.cells) {
      checkAborted(signal)
      await yieldFrame()
      checkAborted(signal)

      const cellCanvas = makeCanvas(PICTURE.width, PICTURE.height)
      try {
        const step = lesson.steps[cell.step]
        lesson.draw(cellCanvas.ctx, PICTURE.width, PICTURE.height, { step: cell.step, time: step?.seconds })
        ctx.drawImage(cellCanvas.canvas, cell.x, cell.y)
      } finally {
        releaseCanvas(cellCanvas.canvas)
      }

      drawBadge(ctx, cell.x, cell.y, cell.step)

      const titleY = cell.y + PICTURE.height + 16
      ctx.font = font(TITLE.size, TITLE.bold)
      ctx.fillStyle = INK
      ctx.textAlign = 'left'
      drawLines(ctx, cell.title, cell.x + TEXT_PAD, titleY, TITLE.line)

      if (cell.note.length > 0) {
        const noteY = titleY + cell.title.length * TITLE.line + 8
        ctx.font = font(NOTE.size, NOTE.bold)
        ctx.fillStyle = MUTED
        ctx.textAlign = 'left'
        drawLines(ctx, cell.note, cell.x + TEXT_PAD, noteY, NOTE.line)
      }
    }

    if (plan.facts.length > 0) {
      const dividerY = plan.facts[0]!.y - 20
      ctx.strokeStyle = LINE
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(PAD, dividerY)
      ctx.lineTo(SHEET_WIDTH - PAD, dividerY)
      ctx.stroke()

      for (const row of plan.facts) {
        ctx.font = font(NOTE.size, true)
        ctx.fillStyle = MUTED
        ctx.textAlign = 'left'
        drawLines(ctx, [row.label], PAD, row.y, NOTE.line)

        ctx.font = font(NOTE.size, NOTE.bold)
        ctx.fillStyle = INK
        ctx.textAlign = 'left'
        drawLines(ctx, row.lines, PAD + FACT_GAP, row.y, NOTE.line)
      }
    }

    const blob = await new Promise<Blob | null>((done) => main.canvas.toBlob(done, 'image/jpeg', JPEG_QUALITY))
    releaseCanvas(main.canvas)
    if (!blob) throw new Error(ERROR_DRAW)
    return blob
  } finally {
    releaseCanvas(main.canvas)
  }
}
