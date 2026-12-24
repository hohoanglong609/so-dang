import { useEffect, useState } from 'react'

/** Đường dẫn tạm để hiện một ảnh nằm trong bộ nhớ. Thôi dùng thì trả lại, không thì iPhone giữ ảnh tới khi đóng app */
export function useBlobUrl(blob: Blob | null): string | undefined {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob) return
    const made = URL.createObjectURL(blob)
    setUrl(made)
    return () => {
      setUrl(undefined)
      URL.revokeObjectURL(made)
    }
  }, [blob])
  return url
}
