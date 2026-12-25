import { useLocation, useNavigate } from 'react-router-dom'

/** Gắn vào liên kết mở một màn khác, để nút lùi ở màn đó biết mình sẽ về đâu */
export const from = (leaveName: string) => ({ from: leaveName })

/** Nút lùi: mở từ trong app thì lùi đúng một bước, còn mở thẳng bằng đường dẫn thì về home */
export function useLeave(home: string, homeName: string): { onLeave: () => void; leaveName: string } {
  const navigate = useNavigate(),
    cameFrom = (useLocation().state as { from?: string } | null)?.from
  return { onLeave: () => (cameFrom ? navigate(-1) : navigate(home, { replace: true })), leaveName: cameFrom ?? homeName }
}
