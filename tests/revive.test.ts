// Kho đứt lúc app nằm nền: mở lại, chạy lại đúng một lần, không sinh ra hai bản, lần ghi cũ không đè lên lần ghi mới.
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanDeleted, createScene, db, deleteScene, ensureSampleScene, getImage, getScene, markDone, markPoseShot, poseStates, recentScenes, saveImage, saveResult, setFavorite, setShots, updateShot, type NewScene } from '../src/data/db'
import { hold, watchStore, withRevive } from '../src/data/revive'
import type { SceneShot } from '../src/data/types'

/* ---------- Kết nối giả chết ---------- */
const IPHONE = 'Connection to Indexed Database server lost. Refresh the page to try again',
  lost = () => new DOMException(IPHONE, 'UnknownError'),
  openings: IDBDatabase[] = [], // mọi kết nối app đã mở, theo thứ tự
  dead = new Map<IDBDatabase, 'lost' | 'silent'>()
let next: 'lost' | 'silent' | null = null, // từ giờ kết nối nào mới mở cũng chết kiểu này
  unconfirmed = false // ghi xong thật, mà câu báo xong thì mất
/** Gọi gì cũng được, không bao giờ có câu trả lời */
const inert: any = new Proxy(() => {}, { get: (_, key) => (key === 'then' || typeof key === 'symbol' ? undefined : inert), apply: () => inert, set: () => true, has: () => false })
const real = IDBDatabase.prototype.transaction
IDBDatabase.prototype.transaction = function (this: IDBDatabase, ...asked: Parameters<typeof real>) {
  if (!openings.includes(this)) {
    openings.push(this)
    if (next) dead.set(this, next)
  }
  const how = dead.get(this)
  if (how === 'lost') throw lost()
  if (how === 'silent') return inert
  const tx = real.apply(this, asked)
  if (unconfirmed && asked[1] === 'readwrite') {
    unconfirmed = false
    dead.set(this, 'lost')
    let abort: (e: Event) => void = () => {},
      written = false
    Object.defineProperties(tx, {
      error: { get: () => (written ? lost() : null) },
      onabort: { set: (f) => (abort = f) },
      oncomplete: { set: () => tx.addEventListener('complete', (e) => ((written = true), abort(e))) },
    })
  }
  return tx
}
/** Mọi kết nối đang mở chết cả */
const cut = (how: 'lost' | 'silent' = 'lost') => openings.forEach((c) => dead.set(c, how))

/* ---------- Trang giả ---------- */
const page = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState }),
  see = (state: DocumentVisibilityState) => ((page.visibilityState = state), page.dispatchEvent(new Event('visibilitychange'))),
  reload = vi.fn()
let kept: Map<string, string>, blocked: boolean

const newPhoto = (mark = 1) => ({ blob: new Blob([new Uint8Array([mark, 2, 3])], { type: 'image/jpeg' }), width: 1650, height: 2200, focal35: 24, wide: false }),
  input = (o: Partial<NewScene> = {}): NewScene => ({ people: 1, photos: [newPhoto(1), newPhoto(2)], cover: newPhoto(9).blob, ...o }),
  shot = (id: string, o: Partial<SceneShot> = {}): SceneShot => ({ id, photo: 0, doubtful: false, poseId: 'dung-tay-dut-tui', x: 0.5, y: 0.86, scale: 0.24, mirrored: false, side: null, light: 'deu', stand: null, camera: null, why: null, clean: [], ...o }),
  withShots = async (...shots: SceneShot[]) => {
    const { id } = await createScene(input())
    await setShots(id, { source: 'ai', shots })
    return id
  }

beforeEach(async () => {
  next = null
  unconfirmed = false
  dead.clear()
  db.close()
  openings.length = 0
  await db.open()
  await Promise.all(db.tables.map((t) => t.clear()))
  kept = new Map()
  blocked = false
  page.visibilityState = 'visible'
  reload.mockReset()
  const touch = () => {
    if (blocked) throw new DOMException('Bị chặn', 'SecurityError')
  }
  vi.stubGlobal('localStorage', { getItem: (k: string) => (touch(), kept.get(k) ?? null), setItem: (k: string, v: string) => (touch(), void kept.set(k, v)) })
  vi.stubGlobal('document', page)
  vi.stubGlobal('location', { hash: '#/', reload })
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page))
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('withRevive', () => {
  const failing = (times: number, e: () => unknown) => {
    let left = times
    return vi.fn(async () => {
      if (left-- > 0) throw e()
      return 'xong'
    })
  }
  it.each([
    ['iPhone cắt kết nối', lost],
    ['đứt giữa lúc ghi', () => new DOMException('An internal error was encountered in the Indexed Database server', 'UnknownError')],
    ['kết nối đang đóng', () => new DOMException("Failed to execute 'transaction' on 'IDBDatabase': The database connection is closing.", 'Error')],
    ['phiên ghi đã mất', () => new DOMException('Attempt to get a record from database without an in-progress transaction', 'UnknownError')],
    ['Dexie nói kho đã đóng', () => Object.assign(new Error('Database has been closed'), { name: 'DatabaseClosedError' })],
    ['trình duyệt nói sai trạng thái', () => new DOMException('', 'InvalidStateError')],
  ])('%s: mở lại kho rồi chạy lại đúng một lần', async (_, e) => {
    const job = failing(1, e)
    expect(await withRevive(job)).toBe('xong')
    expect(job).toHaveBeenCalledTimes(2)
    await db.cards.count()
    expect(openings).toHaveLength(2)
  })
  it('biết lúc nào còn việc ghi dở, kể cả khi việc đó hỏng', async () => {
    const { isStoring, withRevive } = await import('../src/data/revive')
    expect(isStoring()).toBe(false)
    const job = withRevive(async () => {
      throw new Error('hỏng')
    })
    expect(isStoring()).toBe(true)
    await expect(job).rejects.toThrow('hỏng')
    expect(isStoring()).toBe(false)
  })
  it('lỗi khác thì ném ra như cũ: không chạy lại, không đóng kho', async () => {
    for (const e of [new DOMException('Hết chỗ', 'QuotaExceededError'), new DOMException('Unable to store record in object store', 'UnknownError'), new Error('Không tìm thấy cảnh này')]) {
      const job = failing(1, () => e)
      await expect(withRevive(job)).rejects.toBe(e)
      expect(job).toHaveBeenCalledTimes(1)
    }
    expect(openings).toHaveLength(1)
    expect(db.isOpen()).toBe(true)
  })
  it('mở lại mà vẫn đứt thì thôi, ném đúng lỗi đó ra', async () => {
    const job = failing(9, lost)
    await expect(withRevive(job)).rejects.toThrow('Connection to Indexed Database server lost')
    expect(job).toHaveBeenCalledTimes(2)
  })
  it('kho không mở lại được: việc đang đợi báo lỗi chứ không treo, việc sau vẫn thử mở lại', async () => {
    cut()
    next = 'lost'
    await expect(setFavorite('a', true)).rejects.toThrow('Indexed Database server lost')
    next = null
    await setFavorite('b', true)
    expect((await poseStates()).map((s) => s.poseId)).toEqual(['b'])
  })
  it('việc tới đúng lúc đang mở lại kho: đợi mở xong, chạy sau việc cũ, đúng một lần', async () => {
    const ran: string[] = [],
      first = withRevive(async () => {
        ran.push('cũ')
        if (ran.length === 1) throw lost()
      })
    // Chỉ cho mã chạy tiếp, chưa cho kho trả lời
    for (let i = 0; i < 10; i++) await null
    expect(db.isOpen()).toBe(false)
    await Promise.all([first, withRevive(async () => void ran.push('mới'))])
    expect(ran).toEqual(['cũ', 'cũ', 'mới'])
  })
  it('nhiều việc cùng hỏng thì chỉ mở lại một lần', async () => {
    cut()
    await Promise.all([setFavorite('a', true), setFavorite('b', true), poseStates(), recentScenes()])
    expect(openings).toHaveLength(2)
    expect((await poseStates()).map((s) => s.poseId)).toEqual(['a', 'b'])
  })
})

describe('mọi hàm của kho sống qua một lần đứt', () => {
  it('đọc', async () => {
    const id = await withShots(shot('a'))
    await setFavorite('nhin-qua-vai', true)
    await saveImage({ id: 'anh', kind: 'da_chup', blob: new Blob(['lớn']), thumb: new Blob(['nhỏ']), width: 1, height: 1, createdAt: '', updatedAt: '' })
    for (const [read, want] of [
      [() => getScene(id), { id }],
      [recentScenes, [{ id }]],
      [poseStates, [{ poseId: 'nhin-qua-vai' }]],
      [() => getImage('anh'), { id: 'anh' }],
    ] as const) {
      cut()
      expect(await read()).toMatchObject(want)
    }
  })
  it('ghi', async () => {
    cut()
    const id = (await createScene(input())).id
    cut()
    await setShots(id, { source: 'ai', shots: [shot('a')] })
    cut()
    await updateShot(id, 'a', { x: 0.1 })
    cut()
    await markDone(id, 'a')
    cut()
    await setFavorite('nhin-qua-vai', true)
    cut()
    await markPoseShot('buoc-di-nhin-sang-ben')
    cut()
    await saveImage({ id: 'anh', kind: 'da_chup', blob: new Blob(['lớn']), thumb: new Blob(['nhỏ']), width: 1, height: 1, createdAt: '', updatedAt: '' })
    expect((await getScene(id))!.shots).toMatchObject([{ id: 'a', x: 0.1, doneAt: expect.any(String) }])
    expect((await poseStates()).map((s) => s.poseId).sort()).toEqual(['buoc-di-nhin-sang-ben', 'dung-tay-dut-tui', 'nhin-qua-vai'])
    expect(await getImage('anh')).toBeDefined()
    cut()
    await deleteScene(id)
    expect(await getScene(id)).toBeUndefined()
  })
  it.each([
    ['kho đang mở', () => {}],
    ['kho đứt', () => cut()],
    // Safari báo trước là đã cắt thì Dexie tự đóng, việc sau tự mở lại, không việc nào hỏng cả
    ['Dexie đã tự đóng kho', () => db.close({ disableAutoOpen: false })],
  ])('ghi rồi đọc liền, %s: đọc ra đúng thứ vừa ghi', async (_, stop) => {
    const id = await withShots(shot('a'))
    stop()
    const [, scene] = await Promise.all([updateShot(id, 'a', { x: 0.7 }), getScene(id)])
    expect(scene!.shots[0]!.x).toBe(0.7)
    stop()
    const [, states] = await Promise.all([markPoseShot('ngoi'), poseStates()])
    expect(states.map((s) => s.poseId)).toEqual(['ngoi'])
  })
  it.each([
    ['kho đang mở', () => {}],
    ['kho đứt', () => cut()],
    ['Dexie đã tự đóng kho', () => db.close({ disableAutoOpen: false })],
  ])('phiên cất ảnh vừa mở mà đọc ảnh liền, %s: ảnh có đó', async (_, stop) => {
    const old = { id: 'anh', kind: 'da_chup' as const, blob: new Blob(['cũ']), thumb: new Blob(['nhỏ']), width: 1, height: 1, createdAt: '', updatedAt: '' }
    await saveImage(old)
    stop()
    // Ghi như saveImage, nhưng byte có sẵn: phiên ghi mở ngay trong nhịp này, lần đọc phải đứng sau nó
    const written = withRevive(() => db.transaction('rw', db.images, async () => void (await db.images.update('anh', { blob: { bytes: new TextEncoder().encode('mới').buffer, type: '' } })))),
      found = await getImage('anh')
    await written
    expect(await found!.blob.text()).toBe('mới')
  })
  it('đứt đúng lúc bấm Đạt rồi: ảnh và dấu đã chụp cùng vào máy, đúng một ảnh', async () => {
    const id = await withShots(shot('a')),
      photo = { blob: new Blob(['lớn']), thumb: new Blob(['nhỏ']), width: 1600, height: 1200 }
    cut()
    const first = await saveResult(id, 'a', photo)
    expect((await getScene(id))!.shots[0]).toMatchObject({ resultImageId: first, doneAt: expect.any(String) })
    // Ghi xong thật mà câu báo xong thì mất: chạy lại không được xóa nhầm chính ảnh vừa cất
    unconfirmed = true
    const second = await saveResult(id, 'a', photo)
    expect((await getScene(id))!.shots[0]!.resultImageId).toBe(second)
    expect(await db.images.toCollection().primaryKeys()).toEqual([second])
    expect(second).not.toBe(first)
  })
  it('đang ghi cảnh mới mà kho đứt, về trang Cảnh lúc kho đang mở lại: danh sách có cảnh vừa tạo', async () => {
    const open = db.open.bind(db)
    let list: ReturnType<typeof recentScenes> | undefined
    vi.spyOn(db, 'open').mockImplementationOnce(() => {
      queueMicrotask(() => (list = recentScenes()))
      return open()
    })
    cut()
    const { id } = await createScene(input())
    expect(await list).toMatchObject([{ id }])
  })
  it('cảnh mẫu: đứt trước khi tải ảnh, đứt trong lúc tải, chỉ tải một lượt', async () => {
    const { readFile } = await import('node:fs/promises'),
      get = vi.fn(async (url: string) => {
        const body = new Uint8Array(await readFile(new URL(`../public/canh-mau/${url.split('/').pop()!}`, import.meta.url)))
        cut()
        return new Response(body)
      })
    vi.stubGlobal('fetch', get)
    cut()
    await ensureSampleScene()
    const { photos, shots } = (await getScene('mau'))!
    expect([photos.length, shots.length]).toEqual([3, 5])
    expect(get).toHaveBeenCalledTimes(3)
  })
  it('đứt giữa lúc đang ghi: ghi lại từ đầu, không mất, không dở dang', async () => {
    const id = await withShots(shot('a')),
      put = IDBObjectStore.prototype.put
    let times = 0
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, ...a: Parameters<typeof put>) {
      // Ghi cảnh xong, tới lượt dòng nhỏ của nó thì đứt
      if (++times !== 2) return put.apply(this, a)
      cut()
      throw lost()
    })
    await markDone(id, 'a')
    expect((await getScene(id))!.shots[0]!.doneAt).toBeDefined()
    expect(await recentScenes()).toMatchObject([{ id, done: 1 }])
    expect(await poseStates()).toHaveLength(1)
  })
  it('đứt giữa lúc dọn cảnh đã xóa: mở lại kho rồi dọn tiếp, không phải đợi lần mở app sau', async () => {
    const ids = [await withShots(shot('a')), await withShots(shot('b')), await withShots(shot('c'))],
      put = IDBObjectStore.prototype.put
    for (const id of ids.slice(0, 2)) {
      await db.scenes.update(id, { deletedAt: '2026-12-20T08:00:00.000Z' })
      await db.cards.update(id, { deleted: true })
    }
    let times = 0
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, ...a: Parameters<typeof put>) {
      // Xong cảnh thứ nhất, cảnh thứ hai mới bỏ ảnh, chưa sửa dòng nhỏ thì đứt
      if (++times !== 4) return put.apply(this, a)
      cut()
      throw lost()
    })
    await cleanDeleted()
    expect((await db.scenes.bulkGet(ids)).map((s) => s!.photos.length)).toEqual([0, 0, 2])
    expect((await recentScenes()).map((s) => s.id)).toEqual([ids[2]])
  })
  it('tạo cảnh đã vào kho rồi mới đứt, chưa kịp báo: chạy lại không thành hai cảnh', async () => {
    unconfirmed = true
    const { id, photos } = await createScene(input())
    expect(openings.length).toBeGreaterThan(1)
    expect(await db.scenes.count()).toBe(1)
    expect((await getScene(id))!.photos.map((p) => p.id)).toEqual(photos.map((p) => p.id))
    expect(await recentScenes()).toMatchObject([{ id, photos: 2, thumb: expect.any(Blob) }])
  })
})

describe('app hiện lại', () => {
  /** Đồng hồ giả cho hẹn giờ. Kho giả chạy bằng setImmediate nên không bị dừng theo */
  const clock = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'], now: new Date('2026-12-25T09:00:00Z') }),
    /** Cho kho làm hết việc đang có, không cho đồng hồ chạy */
    settle = async () => {
      for (let i = 0; i < 40; i++) await new Promise((r) => setImmediate(r))
    },
    pass = async (ms: number) => {
      for (let t = 0; t < ms; t += 100) {
        await vi.advanceTimersByTimeAsync(100)
        await settle()
      }
    },
    back = async () => {
      see('visible')
      await settle()
    }
  let off = () => {}
  beforeEach(() => {
    clock()
    off = watchStore()
  })
  afterEach(async () => {
    // Bài sau không được dính lượt canh của bài này
    page.visibilityState = 'hidden'
    next = null
    await pass(10_000)
    off()
    hold('x', null)
  })

  it('kho còn sống thì chỉ đọc thử, không mở lại, không tải lại trang', async () => {
    await back()
    await pass(3000)
    expect(openings).toHaveLength(1)
    expect(reload).not.toHaveBeenCalled()
  })
  it('kho đứt thì mở lại ngay, chưa ai đụng tới gì', async () => {
    cut()
    await back()
    expect(openings).toHaveLength(2)
    await pass(3000)
    expect(openings).toHaveLength(2)
    expect(reload).not.toHaveBeenCalled()
  })
  it('quay lại bằng nút lùi của Safari (pageshow) cũng thử', async () => {
    cut()
    page.dispatchEvent(new Event('pageshow'))
    await settle()
    expect(openings).toHaveLength(2)
  })
  it('app đang bị che thì không làm gì, thôi canh rồi cũng vậy', async () => {
    cut()
    see('hidden')
    await settle()
    expect(openings).toHaveLength(1)
    off()
    await back()
    expect(openings).toHaveLength(1)
  })
  it('kho im quá 2 giây thì mở lại, việc đang chờ chạy lại theo đúng thứ tự đã bấm', async () => {
    const id = await withShots(shot('a'))
    cut('silent')
    const done: string[] = [],
      all = [updateShot(id, 'a', { x: 0.1 }).then(() => done.push('một')), updateShot(id, 'a', { x: 0.2 }).then(() => done.push('hai')), updateShot(id, 'a', { x: 0.3 }).then(() => done.push('ba'))]
    await back()
    await pass(1800)
    expect([openings.length, done]).toEqual([1, []])
    await pass(300)
    await Promise.all(all)
    expect(openings).toHaveLength(2)
    expect(done).toEqual(['một', 'hai', 'ba'])
    expect((await getScene(id))!.shots[0]!.x).toBe(0.3)
  })
  it('lần ghi sau báo đứt trước cả lần ghi trước đang im: bản cuối cùng vẫn là bản bấm sau', async () => {
    const id = await withShots(shot('a'))
    cut('silent')
    const first = updateShot(id, 'a', { x: 0.1 })
    await settle()
    cut('lost')
    const second = updateShot(id, 'a', { x: 0.2 })
    await Promise.all([first, second])
    expect((await getScene(id))!.shots[0]!.x).toBe(0.2)
  })
  it('đã mở lại và đang chạy lại thì lượt cũ mới báo đứt: lượt cũ không kéo hỏng lượt mới', async () => {
    const tries: { ok: (v: string) => void; no: (e: unknown) => void }[] = [],
      job = () => new Promise<string>((ok, no) => tries.push({ ok, no }))
    cut('silent')
    const work = withRevive(job)
    await back()
    await pass(2200)
    expect(tries).toHaveLength(2)
    tries[0]!.no(lost())
    await settle()
    tries[1]!.ok('xong')
    expect(await work).toBe('xong')
  })
  it('máy bận không trả lời kịp thì không tính oan: chỉ đếm những lúc trang rảnh', async () => {
    cut('silent')
    await back()
    // Máy đứng hình 5 giây rồi mới chạy tiếp: hẹn giờ nào quá hạn cũng chỉ chạy một nhịp
    vi.setSystemTime(Date.now() + 5000)
    await vi.advanceTimersToNextTimerAsync()
    await settle()
    expect(openings).toHaveLength(1)
  })
  it('lỗi không phải do đứt thì để yên', async () => {
    db.close()
    const open = vi.spyOn(IDBFactory.prototype, 'open').mockImplementation(() => {
      throw new DOMException('Máy chặn kho', 'SecurityError')
    })
    await db.open().catch(() => undefined)
    db.close({ disableAutoOpen: false })
    open.mockClear()
    await back()
    await pass(12_000)
    expect(open).toHaveBeenCalledTimes(1)
    expect(reload).not.toHaveBeenCalled()
  })

  describe('mở lại vẫn hỏng', () => {
    it('tải lại trang một lần, trong 2 phút không lặp lại, quá 2 phút mới được thêm lần nữa', async () => {
      cut()
      next = 'lost'
      await back()
      expect(reload).toHaveBeenCalledTimes(1)
      for (let i = 0; i < 5; i++) {
        await pass(20_000)
        await back()
        page.dispatchEvent(new Event('pageshow'))
        await settle()
      }
      expect(reload).toHaveBeenCalledTimes(1)
      await pass(21_000)
      expect(reload).toHaveBeenCalledTimes(1)
      await back()
      expect(reload).toHaveBeenCalledTimes(2)
    })
    it('đồng hồ của máy vừa bị vặn lùi một ngày thì vẫn còn được tải lại', async () => {
      kept.set('so-dang.tai-lai', String(Date.now() + 86_400_000))
      cut()
      next = 'lost'
      await back()
      expect(reload).toHaveBeenCalledTimes(1)
    })
    it('kho im mãi, mở lại cũng im: cũng tải lại', async () => {
      cut('silent')
      next = 'silent'
      await back()
      await pass(12_000)
      expect(reload).toHaveBeenCalledTimes(1)
      // Hết hạn thì thôi đếm, đừng để nhịp nào chạy mãi
      expect(vi.getTimerCount()).toBe(0)
    })
    it('không nhớ được là vừa tải lại thì thôi không tải, kẻo lặp mãi', async () => {
      blocked = true
      cut()
      next = 'lost'
      await back()
      await pass(5000)
      expect(reload).not.toHaveBeenCalled()
    })
    it('lượt mở kho bị treo thì lần sau mở lượt khác, không nối vào lượt treo', async () => {
      const id = await withShots(shot('a')),
        open = vi.spyOn(IDBFactory.prototype, 'open').mockImplementation(() => new EventTarget() as IDBOpenDBRequest)
      cut()
      blocked = true // chỉ xem phần mở lại, không cần tải lại trang
      await back()
      await pass(8000)
      open.mockRestore()
      await back()
      await pass(500)
      expect((await getScene(id))!.shots).toHaveLength(1)
    })
    it('còn lượt ghi chưa xong thì không tải lại. Kho sống lại là ghi bù ngay, khỏi phải tải lại', async () => {
      const again = vi.fn(() => hold('x', null))
      hold('x', again)
      cut()
      next = 'lost'
      await back()
      await pass(30_000)
      expect([reload.mock.calls.length, again.mock.calls.length]).toEqual([0, 0])
      next = null
      await pass(4000)
      expect([reload.mock.calls.length, again.mock.calls.length]).toEqual([0, 1])
    })
    it('lượt ghi đang chạy lại chưa có câu trả lời thì chưa tải lại trang, bỏ cuộc rồi mới tải', async () => {
      const id = await withShots(shot('a'))
      cut('silent')
      next = 'silent'
      let failed = false
      void updateShot(id, 'a', { x: 0.1 }).catch(() => (failed = true))
      await back()
      await pass(4500)
      expect([failed, reload.mock.calls.length]).toEqual([false, 0])
      await pass(7000)
      expect([failed, reload.mock.calls.length]).toEqual([true, 1])
    })
    it('đang đợi mà thứ chưa ghi đã được bỏ thì tải lại', async () => {
      hold('x', () => {})
      cut()
      next = 'lost'
      await back()
      await pass(5000)
      expect(reload).not.toHaveBeenCalled()
      hold('x', null)
      await pass(4000)
      expect(reload).toHaveBeenCalledTimes(1)
    })
    it('app lại bị che trong lúc đợi thì thôi, hiện lại mới thử tiếp', async () => {
      hold('x', () => {})
      cut()
      next = 'lost'
      await back()
      see('hidden')
      await pass(4000)
      const before = openings.length
      hold('x', null)
      await pass(20_000)
      expect([openings.length, reload.mock.calls.length]).toEqual([before, 0])
      await back()
      expect(reload).toHaveBeenCalledTimes(1)
    })
    it('đang mở app mà việc nào chạy lại vẫn đứt thì cũng tự tìm cách mở lại, không đợi tới lần sau', async () => {
      const again = vi.fn()
      hold('x', again)
      cut()
      next = 'lost'
      await expect(setFavorite('a', true)).rejects.toThrow('Indexed Database server lost')
      next = null
      await pass(4000)
      expect(again).toHaveBeenCalledTimes(1)
      hold('x', null)
    })
  })
})
