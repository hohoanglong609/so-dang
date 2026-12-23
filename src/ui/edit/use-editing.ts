// Mở màn chỉnh bằng đường dẫn (?chinh=dang hoặc ?chinh=chup): vuốt lùi trên iPhone, nút lùi trên Android thì đóng màn chỉnh, không rời khỏi cảnh.
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'

export type Editing = 'dang' | 'chup'
const KEY = 'chinh'

export function useEditing(): { editing: Editing | null; open: (what: Editing) => void; close: () => void } {
  const [params, setParams] = useSearchParams(),
    navigate = useNavigate(),
    location = useLocation(),
    value = params.get(KEY),
    editing = value === 'dang' || value === 'chup' ? value : null
  return {
    editing,
    open(what) {
      const next = new URLSearchParams(params)
      next.set(KEY, what)
      setParams(next, { state: { fromHere: true } })
    },
    close() {
      if (!editing) return
      // Mở từ trong app thì lùi một bước. Mở thẳng bằng đường dẫn thì chỉ bỏ phần đuôi, lùi là ra khỏi app
      if ((location.state as { fromHere?: boolean } | null)?.fromHere) return navigate(-1)
      const next = new URLSearchParams(params)
      next.delete(KEY)
      setParams(next, { replace: true })
    },
  }
}
