import { useEffect, useState } from 'react'
import { buildFigure, isBuilt, type Spot } from '../ve'

/** Dựng người mẫu mất 0,1 đến 0,4 giây: cho hiện nút vừa bấm trước đã rồi mới dựng */
export function useBuilt(spot: Spot): boolean {
  const [built, setBuilt] = useState(() => isBuilt(spot))
  useEffect(() => {
    if (built) return
    const t = setTimeout(() => {
      buildFigure(spot)
      setBuilt(true)
    }, 20)
    return () => clearTimeout(t)
  }, [built, spot])
  return built
}
