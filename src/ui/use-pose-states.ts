// Dáng yêu thích và lần chụp gần nhất, đọc từ máy. Chạm tim thì đổi ngay trên màn rồi mới ghi.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { poseStates, setFavorite } from '../data/db'
import type { PoseState } from '../data/types'

// Quay lại màn cũ thì có sẵn, không chớp một nhịp trống
let known: PoseState[] | null = null,
  touches = 0

export function usePoseStates() {
  const [states, setStates] = useState(known),
    [unsaved, setUnsaved] = useState(false),
    put = useCallback((all: PoseState[]) => setStates((known = all)), []),
    read = useCallback(async () => {
      const before = touches,
        all = await poseStates().catch(() => known ?? [])
      // Vừa chạm tim trong lúc đang đọc: bản đọc này đã cũ
      if (touches === before) put(all)
    }, [put]),
    liked = useMemo(() => new Set(states?.filter((s) => s.favorite).map((s) => s.poseId)), [states])
  useEffect(() => void read(), [read])
  const toggle = (poseId: string) => {
    const favorite = !liked.has(poseId),
      all = known ?? []
    touches++
    put([...all.filter((s) => s.poseId !== poseId), { updatedAt: '', ...all.find((s) => s.poseId === poseId), poseId, favorite }])
    setFavorite(poseId, favorite).then(
      () => setUnsaved(false),
      () => {
        setUnsaved(true)
        void read()
      },
    )
  }
  return { states, liked, toggle, unsaved }
}
export const NOT_SAVED = 'Chưa lưu được dáng yêu thích. Máy có thể đã hết chỗ trống, xóa bớt rồi làm lại.'
