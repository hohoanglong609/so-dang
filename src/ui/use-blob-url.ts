import { useEffect, useState } from 'react'
import { fresh } from '../data/images'

/** Đường dẫn tạm để hiện một ảnh nằm trong bộ nhớ. Thôi dùng thì trả lại, không thì iPhone giữ ảnh tới khi đóng app */
export function useBlobUrl(blob: Blob | null): string | undefined {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob) return
    const made = URL.createObjectURL(fresh(blob))
    setUrl(made)
    return () => {
      setUrl(undefined)
      // Trả ngay thì tấm nào còn đang mở dở là Safari báo lỗi không tải được
      setTimeout(() => URL.revokeObjectURL(made), 10_000)
    }
  }, [blob])
  return url
}
