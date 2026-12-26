// Mở màn chỉnh bằng đường dẫn (?chinh=dang, ?chinh=chup hoặc ?chinh=sau): vuốt lùi trên iPhone, nút lùi trên Android thì đóng màn chỉnh, không rời khỏi cảnh.
import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { paramsNow } from '../params-now'

export type Editing = 'dang' | 'chup' | 'sau'
const KEY = 'chinh'

export function useEditing(): { editing: Editing | null; open: (what: Editing) => void; close: () => void } {
  const [params, setParams] = useSearchParams(),
    navigate = useNavigate(),
    location = useLocation(),
    value = params.get(KEY),
    editing = value === 'dang' || value === 'chup' || value === 'sau' ? value : null,
    // Đang chuyển mà màn chưa kịp vẽ lại: chạm đúp thì lần thứ hai bỏ qua, nếu không thành hai bước lùi và Xong không đóng được
    moving = useRef(false)
  // Cùng nhịp với lúc màn chỉnh hiện ra và nhận phím: chậm hơn thì Escape bấm ngay lúc đó bị bỏ qua
  useLayoutEffect(() => {
    moving.current = false
  }, [location])
  return {
    editing,
    open(what) {
      if (editing || moving.current) return
      moving.current = true
      const next = paramsNow()
      next.set(KEY, what)
      setParams(next, { state: { fromHere: true } })
    },
    close() {
      if (!editing || moving.current) return
      moving.current = true
      // Mở từ trong app thì lùi một bước. Mở thẳng bằng đường dẫn thì chỉ bỏ phần đuôi, lùi là ra khỏi app
      if ((location.state as { fromHere?: boolean } | null)?.fromHere) return navigate(-1)
      const next = new URLSearchParams(params)
      next.delete(KEY)
      setParams(next, { replace: true })
    },
  }
}
