// Khung nhúng chính thức của từng nền tảng, tua tới giây có góc chụp.
import { tripVideoId, type TripVideo } from './types'

export const videoId = (v: TripVideo) => tripVideoId(v)!

export const PLATFORM = { tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook', instagram: 'Instagram' } satisfies Record<TripVideo['platform'], string>

export function embedUrl(v: TripVideo): string {
  const id = videoId(v)
  switch (v.platform) {
    case 'tiktok': return `https://www.tiktok.com/player/v1/${id}?rel=0&description=0&music_info=0`
    case 'youtube': return `https://www.youtube-nocookie.com/embed/${id}?start=${v.clipAt}&playsinline=1&rel=0`
    case 'facebook': return `https://www.facebook.com/plugins/video.php?${new URLSearchParams({ href: v.url, show_text: 'false', t: String(v.clipAt) })}`
    case 'instagram': return `https://www.instagram.com/reel/${id}/embed/`
  }
}

/** Nơi khung TikTok gửi và nhận tin */
export const TIKTOK = 'https://www.tiktok.com'
/** Tin bảo khung TikTok tua tới clipAt. Nền tảng khác tua trên đường dẫn hoặc không tua được */
export const seekMessage = (v: TripVideo) =>
  v.platform === 'tiktok' ? { type: 'seekTo', value: v.clipAt, 'x-tiktok-player': true } : null

export const clipLabel = (s: number) => s < 60 ? `giây ${s}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
