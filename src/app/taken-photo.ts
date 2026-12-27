// Ảnh vừa chụp đang so với mẫu, chưa bấm "Đạt rồi". Ảnh có mặt người nên chỉ nằm trong bộ nhớ, tắt app thì hết.
import { useSyncExternalStore } from 'react'
import { readResult, type ResultPhoto } from '../data/result-photo'
import { hold } from '../data/revive'
import { recordThrown } from './errors'

export interface Taken {
  /** Mã của chỗ chụp */
  of: string
  reading?: boolean
  photo?: ResultPhoto
  problem?: string
}
let taken: Taken | null = null
const watchers = new Set<() => void>(),
  watch = (tell: () => void) => {
    watchers.add(tell)
    return () => void watchers.delete(tell)
  }
function keep(next: Taken | null): Taken | null {
  taken = next
  // Tải lại trang là mất ảnh đang so
  hold('ảnh vừa chụp', next && (() => undefined))
  for (const tell of watchers) tell()
  return next
}
/** only: chỉ bỏ khi thứ đang giữ vẫn là nó. Trong lúc cất có khi đã chọn ảnh khác */
export function dropTaken(only = taken): void {
  if (taken === only) keep(null)
}
/** Sang chỗ khác, ra khỏi cảnh: ảnh đang so thì bỏ, bộ chọn còn mở mà ảnh tới sau cũng thôi. Giữ lại thì không màn nào hiện nó, mà app cũng không dám tự tải lại */
export function forgetTaken(): void {
  if (box) box.onchange = null
  keep(null)
}
/** Đang có màn So với mẫu nào mở */
export const isComparing = (): boolean => watchers.size > 0
export function useTaken(of: string): Taken | null {
  const now = useSyncExternalStore(watch, () => taken)
  return now?.of === of ? now : null
}

// Nằm ngoài mọi màn: bộ chọn đang mở thì màn đã đổi, ô bị gỡ khỏi trang là ảnh vừa chọn không tới được app
let box: HTMLInputElement | undefined
/** Mở bộ chọn ảnh. Phải gọi ngay trong cú chạm, đợi gì đó rồi mới gọi là iPhone không cho mở. Không chọn gì thì mọi thứ như cũ */
export function pickTaken(of: string): void {
  if (!box) {
    box = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', hidden: true })
    document.body.append(box)
  }
  const input = box
  input.onchange = () => {
    const file = input.files?.[0]
    if (file) void read(of, file)
  }
  input.value = '' // chọn lại đúng ảnh cũ thì vẫn báo
  input.click()
}
async function read(of: string, file: File): Promise<void> {
  // Ảnh mới hỏng thì ảnh đang so vẫn còn đó
  const photo = taken?.of === of ? taken.photo : undefined,
    mine = keep({ of, photo, reading: true })
  let next: Taken
  try {
    next = { of, photo: await readResult(file) }
  } catch (e) {
    recordThrown(e, 'Đọc ảnh vừa chụp')
    next = { of, photo, problem: e instanceof Error ? e.message : 'Không mở được ảnh này, thử ảnh JPEG hoặc PNG' }
  }
  // Trong lúc đọc đã chọn ảnh khác, hoặc đã sang chỗ khác
  if (taken === mine) keep(next)
}
