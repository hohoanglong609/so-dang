import { useLocation, useNavigate } from 'react-router-dom'
import type { Prop } from '../ve'
import { screenChanged } from './edit/second-tap'

/** Gắn vào liên kết mở một màn khác, để nút lùi ở màn đó biết mình sẽ về đâu. prop: món đồ để dựa đã chọn ở màn trước */
export const from = (leaveName: string, prop?: Prop) => ({ from: leaveName, prop })

/** Nút lùi: mở từ trong app thì lùi đúng một bước, còn mở thẳng bằng đường dẫn thì về home */
export function useLeave(home: string, homeName: string): { onLeave: () => void; leaveName: string } {
  const navigate = useNavigate(),
    cameFrom = (useLocation().state as { from?: string } | null)?.from
  return {
    onLeave() {
      // navigate(-1) đổi đường dẫn sau khi click đã xong nên second-tap không tự nhận ra: chạm đúp là lùi hai màn
      screenChanged()
      if (cameFrom) navigate(-1)
      else navigate(home, { replace: true })
    },
    leaveName: cameFrom ?? homeName,
  }
}
