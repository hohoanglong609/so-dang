// Nhớ chỗ đang xem. Mở app Camera rồi quay lại, iPhone có thể đã tắt app: khi đó app mở lại từ trang đầu, hoặc nạp lại trang đang mở.
// Cả hai lối đều phải về đúng cảnh, chỗ, hình, bước (SPEC mục 11).
const PLACE = 'so-dang.dang-xem',
  KEEP = 2 * 3_600_000,
  STEP = 'buoc'

interface Seen {
  url: string
  at: number
}
function read(): Seen | null {
  try {
    const { url, at } = JSON.parse(localStorage.getItem(PLACE) ?? 'null') ?? {}
    return typeof url === 'string' && typeof at === 'number' ? { url, at } : null
  } catch {
    return null
  }
}
function write(seen: Seen): void {
  try {
    localStorage.setItem(PLACE, JSON.stringify(seen))
  } catch {
    // máy chặn chỗ cất thì lần sau mở từ trang Cảnh, không sao
  }
}
const isHome = (url: string) => ['', '/'].includes(url.split('?')[0]!)

/** Bước đang xem chỉ gắn vào đường dẫn để nhớ, không đưa lên đường dẫn thật: bài tự chạy thì vài giây đã sang bước khác */
export const withStep = (place: string, step: number): string => (step > 0 ? `${place}${place.includes('?') ? '&' : '?'}${STEP}=${step}` : place)
function split(url: string): { place: string; step: number } {
  const [, place, step] = new RegExp(`^(.*)[?&]${STEP}=([^&]*)$`).exec(url) ?? []
  return place === undefined ? { place: url, step: 0 } : { place, step: /^\d+$/.test(step!) ? +step! : 0 }
}

/** Chỗ và bước lúc mở app. Đi khỏi chỗ đó là hết dùng */
let opened: { place: string; step: number } | null = null

export function rememberPlace(url: string, now = Date.now()): void {
  if (opened && split(url).place !== opened.place) opened = null
  write({ url, at: now })
}
/** Vẫn đang mở app ở chỗ cũ: tính lại 2 giờ từ lúc này */
export function stillHere(now = Date.now()): void {
  const seen = read()
  if (seen) write({ ...seen, at: now })
}
/** Chỗ để về khi mở lại app, kèm bước. Quá 2 giờ, hoặc đang ở trang Cảnh thì không có */
export function placeToRestore(now = Date.now()): string | null {
  const seen = read()
  return seen && !isHome(seen.url) && Math.abs(now - seen.at) <= KEEP ? seen.url : null
}

/** Gọi một lần lúc mở trang, trước khi vẽ. at: đường dẫn đang mở. Trả về chỗ phải đi tới, null thì ở yên */
export function openLastPlace(at: string, now = Date.now()): string | null {
  const url = placeToRestore(now)
  opened = url === null ? null : split(url)
  return opened && isHome(at) ? opened.place : null
}
/**
 * Các bước lùi phải có để về chỗ đó. Đang mở màn chỉnh, đang so hai cách thì phía sau là chính cảnh đó: nút lùi của máy đóng tấm phủ, không ra khỏi cảnh.
 * Đang so ảnh vừa chụp với mẫu thì phía sau là bài Cách chụp của chỗ đó
 */
export function entriesTo(place: string): string[] {
  const [, scene, cho] = /^(\/canh\/[^/?]+)\/so(?:\?(.*))?$/.exec(place) ?? []
  if (scene) return [`${scene}?${cho ? `${cho}&` : ''}hinh=chup`, place]
  const [path, query] = place.split('?'),
    rest = (query ?? '').split('&').filter((q) => !/^(chinh|so)=/.test(q)),
    under = [path, ...(rest.join('') ? [rest.join('&')] : [])].join('?')
  return under === place ? [place] : [under, place]
}
/** Bài ở chỗ này mở vào bước mấy. 0: từ đầu */
export const stepAtOpen = (place: string): number => (opened?.place === place ? opened.step : 0)
