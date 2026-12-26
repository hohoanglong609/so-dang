import { useEffect, useState } from 'react'

/** Đã đợi quá lâu tính từ lúc hiện ra. Mở nhanh thì không nói gì: chữ vừa hiện đã mất là chớp mắt */
export function useLate(after = 1_000): boolean {
  const [late, setLate] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setLate(true), after)
    return () => clearTimeout(t)
  }, [])
  return late
}
