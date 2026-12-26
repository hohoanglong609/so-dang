// Dáng yêu thích và lần chụp gần nhất, đọc từ máy. Chạm thì đổi ngay trên màn rồi mới ghi.
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { markPoseShot, poseStates, setFavorite } from '../data/db'
import type { PoseState } from '../data/types'

interface Known {
  states: PoseState[] | null
  /** Lần ghi vừa rồi không vào máy thì đây là câu báo, và lúc báo */
  trouble: string
  told: number
}
// Chung cho mọi màn: quay lại màn cũ thì có sẵn, không chớp một nhịp trống. "Tôi chụp xong rồi" lùi màn trước rồi mới ghi xong, nên màn sau là nơi báo hỏng
let known: Known = { states: null, trouble: '', told: 0 },
  touches = 0
const ANSWER_WITHIN = 1000, // mili giây
  READ_IN = 2000, // mili giây. Câu báo hiện chừng này là đã đọc xong: màn mở sau đó thôi nhắc lại
  FULL = 'Máy có thể đã hết chỗ trống, xóa bớt rồi làm lại.',
  screens = new Set<() => void>(),
  watch = (look: () => void) => {
    screens.add(look)
    return () => void screens.delete(look)
  },
  put = (part: Partial<Known>) => {
    known = { ...known, ...part }
    for (const look of screens) look()
  }

async function read(): Promise<void> {
  const before = touches,
    // Kho trong máy không trả lời thì coi như chưa có gì: mất mạng, kẹt máy vẫn phải chọn được dáng
    late = setTimeout(() => known.states ?? put({ states: [] }), ANSWER_WITHIN),
    states = await poseStates().catch(() => known.states ?? [])
  clearTimeout(late)
  // Vừa chạm trong lúc đang đọc: bản đọc này thiếu cú chạm đó, đọc lại
  if (touches === before) put({ states })
  else await read()
}
function change(poseId: string, to: Partial<PoseState>, saved: Promise<void>, sorry: string): void {
  const all = known.states ?? []
  touches++
  put({ states: [...all.filter((s) => s.poseId !== poseId), { favorite: false, updatedAt: '', ...all.find((s) => s.poseId === poseId), poseId, ...to }] })
  saved.then(
    () => put({ trouble: '' }),
    () => {
      put({ trouble: `${sorry} ${FULL}`, told: performance.now() })
      void read()
    },
  )
}
const toggle = (poseId: string): void => {
  const favorite = !known.states?.find((s) => s.poseId === poseId)?.favorite
  change(poseId, { favorite }, setFavorite(poseId, favorite), 'Chưa lưu được dáng yêu thích.')
}
/** Vừa chụp xong dáng này */
const shot = (poseId: string): void => change(poseId, { shotAt: new Date().toISOString() }, markPoseShot(poseId), 'Chưa lưu được thay đổi vừa rồi.')

export function usePoseStates() {
  const { states, trouble, told } = useSyncExternalStore(watch, () => known),
    [opened] = useState(() => performance.now()),
    liked = useMemo(() => new Set(states?.filter((s) => s.favorite).map((s) => s.poseId)), [states])
  useEffect(() => void read(), [])
  return { states, liked, toggle, shot, trouble: told > opened - READ_IN ? trouble : '' }
}
