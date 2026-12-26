// Chụp lệch ở đâu thì xem lại bước đó: các bước canh khung của chính bài vừa xem.
import type { LessonStep } from '../ve'

const FRAMING = ['sau', 'vach', 'chan', 'ti', 'cot', 'lech', 'nhom'],
  MOST = 3
/** steps phải là của đúng bài màn Cách chụp đang chiếu, không thì số bước trỏ nhầm */
export const offSteps = (steps: readonly LessonStep[]): { step: number; text: string }[] =>
  steps.flatMap(({ kind, lines }, step) => (FRAMING.includes(kind) ? { step, text: lines[0]!.replace(/^./u, (c) => c.toLowerCase()) } : [])).slice(0, MOST)
