import { useLayoutEffect } from 'react'
import { useNavigationType } from 'react-router-dom'

const left = new Map<string, number>()
/** Mở màn thì đứng ở đầu trang. Lùi về màn này thì đứng đúng chỗ lúc rời đi. name: tên của màn */
export function useScroll(name: string): void {
  const back = useNavigationType() === 'POP'
  useLayoutEffect(() => {
    scrollTo(0, (back && left.get(name)) || 0)
    return () => void left.set(name, scrollY)
  }, [name])
}
