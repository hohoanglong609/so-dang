// Hình nhỏ app tự vẽ, giữ lại trong máy để lần sau mở là có ngay. Mất thì vẽ lại được, nên hỏng chỗ nào cũng coi như chưa có hình.
const PREFIX = 'so-dang-hinh-'
const ANSWER_WITHIN = 800 // mili giây. Kho không trả lời thì vẽ luôn, đừng để ô trống

/** version đổi thì hình cũ bỏ hết: bản mới của app có thể vẽ khác. null: chỉ nhớ trong lúc app đang mở */
export function drawingShelf(version: string | null) {
  const urls = new Map<string, string>(),
    asking = new Map<string, Promise<string | null>>(),
    show = (name: string, image: Blob): string => {
      const url = URL.createObjectURL(image)
      urls.set(name, url)
      return url
    }
  let cleaned = false
  // Mở app qua http thì trình duyệt không có kho này
  const disk = async (): Promise<Cache | null> => {
    if (version === null || typeof caches === 'undefined') return null
    const name = PREFIX + version
    if (!cleaned) {
      cleaned = true
      for (const old of await caches.keys()) if (old.startsWith(PREFIX) && old !== name) await caches.delete(old)
    }
    return caches.open(name)
  }
  const look = async (name: string): Promise<string | null> => {
    const image = await (await (await disk())?.match(name))?.blob()
    return image ? show(name, image) : null
  }
  return {
    /** Đã mở sẵn thì có ngay */
    at: (name: string): string | undefined => urls.get(name),
    /** Đường dẫn này hỏng rồi: lần sau tìm lại trong máy */
    drop: (name: string): void => void urls.delete(name),
    /** Tìm trong máy. null là chưa vẽ lần nào */
    find(name: string): Promise<string | null> {
      const ready = urls.get(name)
      if (ready) return Promise.resolve(ready)
      let answer = asking.get(name)
      if (!answer) {
        answer = Promise.race([look(name).catch(() => null), new Promise<null>((r) => setTimeout(r, ANSWER_WITHIN, null))])
        asking.set(name, answer)
        void answer.then(() => asking.delete(name))
      }
      return answer
    },
    /** Gọi xong là at có hình ngay. Lời hứa trả về là lúc đã ghi vào máy */
    async keep(name: string, image: Blob): Promise<void> {
      show(name, image)
      try {
        await (await disk())?.put(name, new Response(image))
      } catch {
        // hết chỗ trống: lần sau vẽ lại
      }
    },
  }
}
