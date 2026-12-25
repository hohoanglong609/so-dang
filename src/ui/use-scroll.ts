import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const left = new Map<string, number>()
/** Mở màn, hoặc bấm lại nút của chính màn này, thì đứng ở đầu trang. Lùi về thì đứng đúng chỗ lúc rời đi. name: tên của màn */
export function useScroll(name: string): void {
  const how = useNavigationType(),
    { key } = useLocation()
  useLayoutEffect(() => {
    scrollTo(0, (how === 'POP' && left.get(name)) || 0)
    return () => void left.set(name, scrollY)
  }, [name])
  useLayoutEffect(() => {
    if (how === 'PUSH') scrollTo(0, 0)
  }, [key])
}
