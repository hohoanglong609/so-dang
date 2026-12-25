// Cảnh mới đang soạn: ảnh đã chọn, mấy người, ghi chú. Nằm trong bộ nhớ, không ghi vào kho: rời màn rồi quay lại thì còn, tắt app thì hết.
import { useSyncExternalStore } from 'react'
import type { NewPhoto } from '../data/images'
import { hold } from '../data/revive'
import type { People } from '../ve'

/** Một ô ảnh: đang đọc, đọc xong, hoặc không mở được */
export interface Cell {
  key: string
  photo?: NewPhoto
  thumb?: Blob
  problem?: string
}
interface Draft {
  cells: Cell[]
  people: People
  note: string
  /** Bấm nút rồi thì tới đâu. made: cảnh đã nằm trong máy, chỉ còn đợi màn sau mở ra */
  sent?: 'saving' | 'failed' | 'made'
}
const EMPTY: Draft = { cells: [], people: 1, note: '' }
let draft = EMPTY
const watchers = new Set<() => void>()
const watch = (tell: () => void) => {
  watchers.add(tell)
  return () => void watchers.delete(tell)
}

export const draftNow = (): Draft => draft
/** null: bỏ hết */
export function editDraft(change: Partial<Draft> | null): void {
  draft = change ? { ...draft, ...change } : EMPTY
  hold('cảnh mới', isWorthKeeping(draft) ? () => undefined : null)
  for (const tell of watchers) tell()
}
export const useDraft = (): Draft => useSyncExternalStore(watch, draftNow)
/** Tải lại trang là mất: có ảnh hay ghi chú rồi thì đừng tải */
export const isWorthKeeping = ({ cells, note }: Draft): boolean => cells.length > 0 || note !== ''
