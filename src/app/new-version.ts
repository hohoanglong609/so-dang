import { useEffect, useState } from 'react'

/**
 * App đã mở một lần thì máy giữ nguyên bản đó. Trả về việc cần làm khi bấm "Tải bản mới", chưa có bản mới thì null.
 * Không tự nạp lại trang: Long có thể đang chụp dở. Đang ở màn đầu (home) thì hỏi trang web thêm một lần.
 */
export function useNewVersion(home: boolean) {
  const [fresh, setFresh] = useState<ServiceWorker | null>(null)
  useEffect(() => {
    // Mở qua Wi-Fi trong nhà (http) thì trình duyệt không có phần này
    if (!('serviceWorker' in navigator)) return
    const off = new AbortController(),
      { signal } = off
    void navigator.serviceWorker.ready.then((app) => {
      if (signal.aborted) return
      // Đang cài thì đợi cài xong, đang nằm đợi thì mời luôn
      const look = () => {
          const next = app.installing
          next?.addEventListener('statechange', () => next.state !== 'redundant' && setFresh(next), { signal })
          if (app.waiting) setFresh(app.waiting)
        },
        // Hỏi xong thì tự nhìn: trang vừa mở mà máy bận thì WebKit có lúc quên báo updatefound, bản mới nằm đợi mà app không hay
        ask = () => void app.update().catch(() => undefined).then(look)
      app.addEventListener('updatefound', look, { signal })
      // iPhone giữ app nằm chờ cả ngày, mở lại không nạp lại trang: phải tự hỏi trang web có bản mới chưa
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && ask(), { signal })
      look()
      if (home) ask()
    })
    return () => off.abort()
  }, [home])
  return (
    fresh &&
    (() => {
      // Thẻ khác đã bấm trước, hoặc không trang nào còn giữ bản cũ: bản mới thay xong rồi, chỉ cần nạp lại
      if (fresh.state === 'activated') return location.reload()
      fresh.addEventListener('statechange', () => fresh.state === 'activated' && location.reload())
      fresh.postMessage({ type: 'SKIP_WAITING' })
    })
  )
}
