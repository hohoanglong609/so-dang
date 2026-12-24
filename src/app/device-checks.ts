// Những phép thử trên chính chiếc máy đang cầm, cho màn Kiểm tra máy. Long không soi được lỗi Safari từ máy tính nên app phải tự thử.
import { buildFigure, isBuilt, poses } from '../ve'

const sleep = (ms: number) => new Promise<null>((done) => setTimeout(() => done(null), ms))

/* ---------- Chỗ trống ---------- */
const PROBE = 'so-dang-do-cho-trong',
  PIECE = 8_000_000,
  WRITE_LIMIT = 20_000
/**
 * Máy còn chừng này byte trống không. null: không đo được, hoặc signal bảo thôi.
 * Con số quota của trình duyệt là mức trần tính theo cả ổ đĩa, không phải chỗ còn trống, máy gần đầy nó vẫn nói còn cả chục GB
 * (https://webkit.org/blog/14403/updates-to-storage-policy/). Muốn biết thật thì phải ghi thử rồi xóa.
 */
export async function hasRoom(bytes: number, signal?: AbortSignal): Promise<boolean | null> {
  const storage = navigator.storage as StorageManager | undefined,
    limit = await storage?.estimate?.().catch(() => undefined)
  if (limit?.quota !== undefined && limit.quota - (limit.usage ?? 0) < bytes) return false
  let root: FileSystemDirectoryHandle | undefined, out: FileSystemWritableFileStream | undefined
  // Kể cả phần còn sót từ lần trước app bị tắt giữa chừng
  const clean = () => root?.removeEntry(PROBE).catch(() => undefined)
  try {
    root = await storage!.getDirectory()
    await clean()
    const file = await root.getFileHandle(PROBE, { create: true }),
      writer = (out = await file.createWritable()),
      piece = crypto.getRandomValues(new Uint8Array(PIECE).subarray(0, 65_536)),
      whole = new Uint8Array(piece.buffer)
    for (let done = piece.length; done < PIECE; done *= 2) whole.copyWithin(done, 0, done)
    let quit = false
    const write = async () => {
        for (let left = bytes; left > 0; left -= PIECE) {
          if (quit) return null
          await writer.write(whole.subarray(0, Math.min(left, PIECE)))
        }
        await writer.close()
        return (await file.getFile()).size >= bytes
      },
      stopped = new Promise<null>((done) => {
        if (signal?.aborted) done(null)
        signal?.addEventListener('abort', () => done(null))
      }),
      result = await Promise.race([stopped, write().catch(() => false), sleep(WRITE_LIMIT)])
    quit = true
    return result
  } catch {
    return null
  } finally {
    // Đang ghi dở thì phải bỏ phần ghi trước, máy mới cho xóa. Ghi xong rồi thì lệnh bỏ này báo lỗi, không sao
    if (out) await Promise.race([out.abort().catch(() => null), sleep(2000)])
    await clean()
  }
}
/** App đang chiếm bao nhiêu byte trong máy */
export const usedBytes = async (): Promise<number | null> => (await (navigator.storage as StorageManager | undefined)?.estimate?.().catch(() => undefined))?.usage ?? null

/* ---------- Mất mạng ---------- */
/**
 * Mất mạng thì app mở được không. Phần giữ file chỉ chạy khi đã tải trọn bộ, thiếu một file là nó không chạy,
 * nên chỉ xem nó đã chạy chưa và những file trang này đang dùng còn nằm trong máy không. loading: còn đang tải
 */
export async function opensOffline(patience = 30_000): Promise<'yes' | 'loading' | 'no'> {
  // Mở qua http trong nhà, hoặc trong Zalo, Facebook thì không có phần này
  if (!('serviceWorker' in navigator) || typeof caches === 'undefined') return 'no'
  const { serviceWorker } = navigator
  // Trang nạp xong mới gắn phần giữ file, vào màn này nhanh quá thì có khi chưa kịp
  if (!(await serviceWorker.getRegistration())) await sleep(2000)
  if (!(await serviceWorker.getRegistration())) return 'no'
  if (!(await Promise.race([serviceWorker.ready, sleep(patience)]))) return 'loading'
  const own = [...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src], link[rel="stylesheet"]')]
      .map((e) => ('src' in e && e.src) || (e as HTMLLinkElement).href)
      .filter((url) => new URL(url).origin === location.origin),
    files = [...['index.html', 'canh-mau/pho-1.jpg'].map((f) => new URL(f, document.baseURI).href), ...own],
    kept = await Promise.all(files.map((f) => caches.match(f, { ignoreSearch: true })))
  return kept.every(Boolean) ? 'yes' : 'no'
}

/* ---------- Tốc độ ---------- */
/** Dựng một dáng một người chưa dựng lần nào, trả về mili giây. null: dáng nào cũng dựng sẵn rồi */
export function timeOneFigure(): number | null {
  const pose = poses.find((p) => p.people === 1 && !isBuilt(p.id))
  if (!pose) return null
  const from = performance.now()
  buildFigure(pose.id)
  return performance.now() - from
}

/* ---------- Camera ---------- */
export interface CameraSample {
  /** Mili giây từ lúc camera mở */
  at: number
  /** Khung hình thứ mấy. Đứng yên một số là hình đứng yên */
  frame: number
  dark: boolean
  ended: boolean
}
export type CameraResult =
  | { ok: true }
  /** Có mở được, rồi hỏng ở giây này */
  | { ok: false; how: 'ended' | 'dark' | 'frozen' | 'nothing'; seconds: number }
  /** Không mở được */
  | { ok: false; how: 'refused' | 'missing' | 'busy' | 'unsupported' | 'failed'; detail: string }
/** Hình ngừng chừng này mà không lên lại thì là hỏng, ngắn hơn là khựng một nhịp */
const GAP = 1000
export function judgeCamera(samples: readonly CameraSample[]): CameraResult {
  const cut = samples.findIndex((s) => s.ended)
  if (cut >= 0) return { ok: false, how: 'ended', seconds: (samples[cut - 1]?.at ?? 0) / 1000 }
  const fresh = samples.map((s, i) => s.frame > (samples[i - 1]?.frame ?? 0)),
    lastFresh = fresh.lastIndexOf(true),
    lastGood = samples.findLastIndex((s, i) => fresh[i] && !s.dark),
    end = samples.at(-1)?.at ?? 0,
    since = (i: number) => samples[i]?.at ?? 0
  if (lastFresh < 0) return { ok: false, how: 'nothing', seconds: 0 }
  if (end - since(lastGood) < GAP) return { ok: true }
  return { ok: false, how: end - since(lastFresh) < GAP ? 'dark' : 'frozen', seconds: since(lastGood) / 1000 }
}
