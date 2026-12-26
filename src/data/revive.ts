// Kho đứt thì mở lại. Safari có thể cắt kết nối IndexedDB của app nằm nền vài phút (WebKit 197050, 273827), đúng lúc Long đang ở app Camera.
// Từ đó đọc hay ghi gì cũng hỏng cho tới khi mở lại kho, mà Dexie 4.4.7 chỉ tự mở lại khi gặp InvalidStateError (Dexie 2008).
import { db } from './db'

const LOST = /Indexed Database server|connection is closing|in-progress transaction/i,
  ANSWER_WITHIN = 2_000,
  OPEN_WITHIN = 5_000,
  TICK = 100,
  RELOADED = 'so-dang.tai-lai',
  RELOAD_GAP = 2 * 60_000
const isLost = (e: unknown): boolean => {
  const { name, message } = (e ?? {}) as Partial<Error>
  return name === 'DatabaseClosedError' || name === 'InvalidStateError' || LOST.test(message ?? '')
}
/** Đếm từng nhịp ngắn, không hẹn một lần: máy đang bận vẽ, hay iPhone dừng trang giữa chừng, thì không tính oan cho kho */
const within = <T>(ms: number, work: PromiseLike<T>): Promise<T> => {
  let beat: ReturnType<typeof setInterval>
  return new Promise<T>((ok, no) => {
    let left = ms / TICK
    beat = setInterval(() => --left || no(new DOMException('Kho trong máy không trả lời', 'TimeoutError')), TICK)
    work.then(ok, no)
  }).finally(() => clearInterval(beat))
}

/* ---------- Việc đang chạy ---------- */
interface Work {
  tries: number
  run: () => void
  fail: (e: unknown) => void
}
/** Đúng thứ tự gọi. Kho mở lại thì chạy lại cũng theo thứ tự đó, nên lần ghi cũ không đè lên lần ghi mới */
const works = new Set<Work>()
let reviving: Promise<void> | null = null
/** Đang đọc hay ghi dở */
export const isStoring = (): boolean => works.size > 0

/** Kho đứt thì đóng, mở lại, chạy job thêm đúng một lần. Chỉ bọc hàm ngoài cùng: chạy lại bên trong một phiên ghi đã chết thì vô ích */
export const withRevive = <T>(job: () => Promise<T>): Promise<T> =>
  new Promise<T>((ok, no) => {
    const work: Work = {
      tries: 0,
      run: () => {
        const mine = ++work.tries
        job().then(
          (value) => {
            works.delete(work)
            ok(value)
          },
          (e) => {
            // Lượt này đã bị bỏ, lượt sau đang chạy
            if (mine !== work.tries) return
            if (mine === 1 && isLost(e)) return void revive(e).catch(() => undefined)
            work.fail(e)
          },
        )
      },
      fail: (e) => {
        works.delete(work)
        no(e)
        // Chạy lại rồi vẫn đứt: không đợi tới lần sau app hiện lại
        if (isLost(e)) checkLater()
      },
    }
    works.add(work)
    if (!reviving) work.run()
  })

/** Nhiều việc cùng hỏng thì chỉ mở lại một lần. Việc nào đang dở cũng bỏ, chạy lại trên kết nối mới: đợi kết nối cũ thì có khi đợi mãi */
const revive = (cause: unknown): Promise<void> =>
  (reviving ??= reopen().then(
    () => {
      reviving = null
      for (const w of [...works]) w.tries < 2 ? w.run() : w.fail(cause)
    },
    (e: unknown) => {
      reviving = null
      for (const w of [...works]) w.fail(cause)
      throw e
    },
  ))
async function reopen(): Promise<void> {
  db.close({ disableAutoOpen: false })
  try {
    await within(OPEN_WITHIN, db.open())
  } catch (e) {
    // Lượt mở này đang treo mà để đó thì lần sau Dexie lại nối vào đúng nó
    db.close()
    throw e
  }
}

/* ---------- App hiện lại ---------- */
/** Thứ mới nằm trong bộ nhớ, tải lại trang là mất, và cách ghi bù nó */
const held = new Map<string, () => void>()
/** again: kho sống lại thì gọi. null: không còn gì phải giữ */
export const hold = (what: string, again: (() => void) | null): void => void (again ? held.set(what, again) : held.delete(what))

let checking = false,
  later: ReturnType<typeof setTimeout> | undefined
/** Đọc thử một dòng. Đứt hoặc im thì mở lại kho, mở lại vẫn hỏng thì tải lại trang */
async function check(): Promise<void> {
  if (checking || document.visibilityState !== 'visible') return
  checking = true
  const state = await answers()
  checking = false
  if (state === 'alive') for (const again of [...held.values()]) again()
  else if (state === 'dead')
    // Còn thứ mới nằm trong bộ nhớ thì tải lại trang là mất: đợi vào được máy đã
    if (works.size || held.size) checkLater()
    else reload()
}
function checkLater(): void {
  clearTimeout(later)
  later = setTimeout(check, ANSWER_WITHIN)
}
async function answers(): Promise<'alive' | 'dead' | 'blocked'> {
  // Bảng nhỏ, mà lượt ghi cảnh nào cũng khóa nó: một phiên ghi bị kẹt thì đọc ở đây mới thấy
  const probe = () => within(ANSWER_WITHIN, db.cards.limit(1).toArray())
  try {
    await probe()
  } catch (e) {
    // Dexie bọc lý do mở hỏng vào trong. Máy chặn hẳn kho thì mở lại hay tải lại trang cũng vậy
    const why = (e as { inner?: Error | null }).inner ?? (e as Error)
    if (!isLost(why) && why.name !== 'TimeoutError') return 'blocked'
    try {
      await revive(e)
      await probe()
    } catch {
      return 'dead'
    }
  }
  return 'alive'
}
function reload(): void {
  try {
    if (Math.abs(Date.now() - Number(localStorage.getItem(RELOADED))) < RELOAD_GAP) return
    localStorage.setItem(RELOADED, String(Date.now()))
  } catch {
    // không nhớ được là vừa tải lại thì thôi: lặp mãi còn tệ hơn
    return
  }
  location.reload()
}
/** Canh lúc app hiện lại. Trả về hàm thôi canh */
export function watchStore(): () => void {
  const off = new AbortController(),
    look = () => void check()
  document.addEventListener('visibilitychange', look, { signal: off.signal })
  addEventListener('pageshow', look, { signal: off.signal })
  return () => off.abort()
}
