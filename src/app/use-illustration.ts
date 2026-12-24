import { useCallback, useState } from 'react'
import { openIllustration } from '../data/illustration-photo'
import type { OverviewPhoto } from '../ve'
import { recordThrown } from './errors'

type Name = Parameters<typeof openIllustration>[0]
const LONG_WAIT = 5000, // mili giây
  SLOW = 'Ảnh minh họa chưa tải xong.\nMạng yếu thì đợi thêm một chút.',
  LOST = 'Không mở được ảnh minh họa.\nKiểm tra mạng rồi mở lại.'
let noted: unknown // nhiều hình chung một tấm ảnh thì hỏng chung một lỗi, ghi sổ một lần

/** Mở ảnh minh họa cho một màn. trouble: câu cần nói khi ảnh chưa tới hoặc không tới, null là ổn */
export function useIllustration() {
  const [troubles, setTroubles] = useState<Partial<Record<Name, string | null>>>({}),
    open = useCallback(async (name: Name): Promise<OverviewPhoto> => {
      const say = (text: string | null) => setTroubles((all) => ({ ...all, [name]: text })),
        late = setTimeout(say, LONG_WAIT, SLOW)
      try {
        const photo = await openIllustration(name)
        say(null)
        return photo
      } catch (e) {
        if (e !== noted) recordThrown((noted = e), 'Mở ảnh minh họa')
        say(LOST)
        throw e
      } finally {
        clearTimeout(late)
      }
    }, [])
  return { open, trouble: Object.values(troubles).find((t) => t) ?? null }
}
