// "Video mẫu" của một góc trong lịch: ẩn sẵn, bấm mới tải khung nhúng.
import { useEffect, useId, useRef, useState } from 'react'
import { clipLabel, embedUrl, PLATFORM, seekMessage, TIKTOK } from '../data/trip-video'
import type { TripVideo } from '../data/types'
import { Icon } from './Icon'

export function TripVideos({ videos }: { videos: TripVideo[] }) {
  const [open, setOpen] = useState(false),
    [shown, setShown] = useState(0),
    id = useId(),
    video = videos[shown]!
  return (
    <div className="trip-videos">
      <button className="trip-videos-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        Video mẫu{videos.length > 1 && ` (${videos.length})`}<Icon name="next" />
      </button>
      <div id={id} hidden={!open}>
        {open && (
          <>
            {videos.length > 1 && (
              <div className="row">
                {videos.map((v, i) => (
                  <button key={v.url} className="btn" aria-pressed={i === shown} onClick={() => setShown(i)}>Video {i + 1}</button>
                ))}
              </div>
            )}
            <Player key={video.url} video={video} />
            <p>Xem từ {clipLabel(video.clipAt)}: {video.look}</p>
            <p className="trip-note">{video.author}, {PLATFORM[video.platform]}, đăng {video.postedOn.split('-').reverse().join('/')}. Ánh sáng: {video.light}.</p>
            <a href={video.url} target="_blank" rel="noopener noreferrer">Mở trên {PLATFORM[video.platform]}</a>
          </>
        )}
      </div>
    </div>
  )
}

function Player({ video }: { video: TripVideo }) {
  const frame = useRef<HTMLIFrameElement>(null),
    [failed, setFailed] = useState(false)
  useEffect(() => {
    const message = seekMessage(video)
    if (!message) return
    // Tua lúc khung sẵn sàng, rồi một lần nữa khi bắt đầu chạy phòng khi lần đầu chưa ăn
    const sent = { ready: false, playing: false }
    const onMessage = (e: MessageEvent) => {
      const player = frame.current?.contentWindow
      if (!player || e.source !== player || e.origin !== TIKTOK) return
      const type = e.data?.type
      if (type === 'onPlayerError') return setFailed(true)
      const step = type === 'onPlayerReady' ? 'ready' : type === 'onStateChange' && e.data.value === 1 ? 'playing' : null
      if (step === 'playing') setFailed(false)
      if (!step || sent[step]) return
      sent[step] = true
      player.postMessage(message, TIKTOK)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [video])
  return (
    <>
      <iframe ref={frame} className="trip-video" src={embedUrl(video)} title={`Video mẫu của ${video.author}`} allow="fullscreen; encrypted-media; picture-in-picture" allowFullScreen />
      <p role="status">{failed && `${PLATFORM[video.platform]} chưa phát được ở đây. Bấm "Mở trên ${PLATFORM[video.platform]}" bên dưới.`}</p>
    </>
  )
}
