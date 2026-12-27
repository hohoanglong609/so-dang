// Dữ liệu trong máy: tắt mở lại vẫn y nguyên, hai lần sửa liền nhau không đè mất của nhau, cảnh mẫu chỉ có một.
import 'fake-indexeddb/auto'
import { Dexie } from 'dexie'
import { readFile } from 'node:fs/promises'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanDeleted, createScene, db, deleteScene, ensureSampleScene, getImage, getScene, markDone, markPoseShot, poseStates, recentScenes, SAMPLE_ID, saveImage, saveResult, setFavorite, setShots, updateShot, type NewScene } from '../src/data/db'
import { fitSize, focalFrom, jpegSize, readPhoto, shrink, toBase64, type NewPhoto } from '../src/data/images'
import { openPhoto } from '../src/data/overview'
import { sampleScene } from '../src/data/sample-scene'
import type { Scene, SceneShot, StoredImage } from '../src/data/types'
import { applyPoseEdit, applyShotEdit, editPose, editShot, moveSpot, poseLesson, shootLesson, type OverviewPhoto, type Spot } from '../src/ve'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const file = (name: string) => readFile(new URL(`../public/canh-mau/${name}`, import.meta.url))
const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer())
const newPhoto = (mark = 1): NewPhoto => ({ blob: new Blob([new Uint8Array([mark, 2, 3])], { type: 'image/jpeg' }), width: 1650, height: 2200, focal35: 24, wide: false })
const input = (o: Partial<NewScene> = {}): NewScene => ({ people: 1, photos: [newPhoto(1), newPhoto(2), newPhoto(3)], ...o })
const shot = (id: string, photo: number, o: Partial<SceneShot> = {}): SceneShot => ({
  id,
  photo,
  doubtful: false,
  poseId: 'dung-tay-dut-tui',
  x: 0.46,
  y: 0.86,
  scale: 0.24,
  mirrored: false,
  side: null,
  light: 'deu',
  stand: null,
  camera: null,
  why: null,
  clean: [],
  ...o,
})
/** Thành chữ để so được từng byte: toEqual coi hai ArrayBuffer khác nội dung là bằng nhau */
const plain = (v: unknown): string => JSON.stringify(v, (_, x: unknown) => (x instanceof ArrayBuffer ? [...new Uint8Array(x)].join() : x))
/** Như tắt app rồi mở lại: mọi thứ phải đọc từ ổ, không còn gì trong bộ nhớ */
const reopen = async () => {
  db.close()
  await db.open()
}
const at = (iso: string) => vi.setSystemTime(new Date(iso))
const withShots = async (...shots: SceneShot[]) => {
  const s = await createScene(input())
  await setShots(s.id, { source: 'ai', shots })
  return s.id
}

/** Những cảnh bị kéo cả ảnh gốc ra khỏi kho trong lúc làm việc này */
const readsDuring = async (work: () => Promise<unknown>) => {
  const read: string[] = [],
    note = (s: { id: string }) => (read.push(s.id), s)
  db.scenes.hook('reading', note)
  await work()
  db.scenes.hook('reading').unsubscribe(note)
  return read
}

// WebKit (Safari thẻ riêng tư, Playwright) không cho cất Blob vào IndexedDB. Kho giả vốn dễ tính nên phải bắt nó từ chối y như vậy
const clone = globalThis.structuredClone
const hasBlob = (v: unknown): boolean => v instanceof Blob || (typeof v === 'object' && v !== null && !(v instanceof ArrayBuffer) && !ArrayBuffer.isView(v) && Object.values(v).some(hasBlob))
const strictClone = (v: unknown, o?: StructuredSerializeOptions) => {
  if (hasBlob(v)) throw new DOMException('Error preparing Blob/File data to be stored in object store', 'UnknownError')
  return clone(v, o)
}

beforeEach(async () => {
  vi.stubGlobal('structuredClone', strictClone)
  // Chỉ giả đồng hồ, giữ nguyên hẹn giờ thật vì cơ sở dữ liệu cần
  vi.useFakeTimers({ toFake: ['Date'] })
  at('2026-12-22T12:00:00Z')
  await Promise.all(db.tables.map((t) => t.clear()))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('cảnh', () => {
  it('có đúng bốn bảng dữ liệu, thêm một bảng dòng cho danh sách cảnh', () => {
    expect(db.tables.map((t) => t.name).sort()).toEqual(['cards', 'customPoses', 'images', 'poseStates', 'scenes'])
  })
  it('tạo cảnh: mã riêng cho cảnh và từng tấm, mặc định như đã hẹn', async () => {
    const s = await createScene(input({ note: 'Áo trắng' }))
    expect(s).toMatchObject({ title: 'Cảnh mới', people: 1, note: 'Áo trắng', source: 'quy_tac', shots: [], createdAt: '2026-12-22T12:00:00.000Z', updatedAt: '2026-12-22T12:00:00.000Z' })
    expect(s.photos.map((p) => [p.width, p.height, p.focal35, p.horizon])).toEqual(Array(3).fill([1650, 2200, 24, 0.5]))
    const all = [s.id, ...s.photos.map((p) => p.id)]
    expect(new Set(all).size).toBe(4)
    for (const id of all) expect(id).toMatch(UUID)
    expect((await createScene(input({ title: 'Quán góc phố' }))).title).toBe('Quán góc phố')
  })
  it('đóng mở lại cơ sở dữ liệu thì còn nguyên, ảnh đúng từng byte', async () => {
    const s = await createScene(input())
    await setShots(s.id, { source: 'ai', title: 'Phố', shots: [shot('a', 0)] })
    await reopen()
    const back = (await getScene(s.id))!
    expect(back).toMatchObject({ id: s.id, title: 'Phố', source: 'ai', shots: [shot('a', 0)] })
    for (const [i, p] of back.photos.entries()) {
      expect(p.blob).toBeInstanceOf(Blob)
      expect(p.blob.type).toBe('image/jpeg')
      expect(await bytes(p.blob)).toEqual(new Uint8Array([i + 1, 2, 3]))
    }
  })
  it('cảnh gần đây: mới nhất trước, bỏ cảnh đã xóa, mặc định 10', async () => {
    const all: string[] = []
    for (let i = 0; i < 13; i++) {
      at(`2026-12-22T12:${String(i).padStart(2, '0')}:00Z`)
      all.unshift((await createScene(input({ title: `${i}`, photos: [newPhoto()] }))).id)
    }
    expect((await recentScenes()).map((s) => s.id)).toEqual(all.slice(0, 10))
    // Sửa cảnh cũ không làm nó nhảy lên đầu
    await setShots(all[5]!, { source: 'ai', shots: [] })
    await deleteScene(all[0]!)
    expect((await recentScenes()).map((s) => s.id)).toEqual(all.slice(1, 11))
    expect((await recentScenes(2)).map((s) => s.id)).toEqual(all.slice(1, 3))
  })
  it('cảnh đã xóa thì không thấy, không sửa được nữa', async () => {
    const id = await withShots(shot('a', 0))
    await deleteScene(id)
    expect(await getScene(id)).toBeUndefined()
    await expect(updateShot(id, 'a', { x: 0.1 })).rejects.toThrow('Không tìm thấy cảnh')
    await expect(setShots(id, { source: 'ai', shots: [] })).rejects.toThrow('Không tìm thấy cảnh')
    await deleteScene('khong-co')
    expect(await getScene('khong-co')).toBeUndefined()
  })
})

describe('danh sách cảnh', () => {
  const cover = (mark = 9) => new Blob([new Uint8Array([mark, mark])], { type: 'image/jpeg' })
  /** Canvas giả: ảnh thu nhỏ ghi lại byte đầu của ảnh nguồn và cạnh dài, để biết lấy từ tấm nào */
  const fakeCanvas = () => {
    let mark = 0
    const decode = vi.fn(async (b: Blob) => ((mark = (await bytes(b))[0]!), { width: 1650, height: 2200, close: () => {} }))
    vi.stubGlobal('createImageBitmap', decode)
    vi.stubGlobal('document', {
      createElement: () => {
        const c = { width: 0, height: 0, getContext: () => ({ fillRect: () => {}, drawImage: () => {} }), toBlob: (cb: (b: Blob) => void, type: string) => cb(new Blob([new Uint8Array([mark, c.height / 100])], { type })) }
        return c
      },
    })
    return decode
  }

  it('mỗi cảnh một dòng: tên, mấy tấm, mấy chỗ, chụp xong mấy chỗ, ảnh thu nhỏ', async () => {
    const s = await createScene(input({ cover: cover() }))
    await setShots(s.id, { source: 'ai', title: 'Phố tường vàng', shots: [shot('a', 0), shot('b', 1), shot('c', 2)] })
    await markDone(s.id, 'b')
    await reopen()
    const [line, ...more] = await recentScenes()
    expect(more).toEqual([])
    expect(line).toMatchObject({ id: s.id, title: 'Phố tường vàng', photos: 3, total: 3, done: 1 })
    expect(line!.thumb!.type).toBe('image/jpeg')
    expect(await bytes(line!.thumb!)).toEqual(new Uint8Array([9, 9]))
    expect(line).not.toHaveProperty('shots')
  })
  it('dựng danh sách không đọc tới cảnh nào, nên không kéo ảnh gốc lên', async () => {
    const all: string[] = []
    for (let i = 0; i < 4; i++) {
      at(`2026-12-22T12:0${i}:00Z`)
      all.unshift((await createScene(input({ cover: cover(i) }))).id)
    }
    await deleteScene(all[1]!)
    let list: (string | undefined)[][] = []
    expect(await readsDuring(async () => (list = (await recentScenes()).map((s) => [s.id, s.createdAt])))).toEqual([])
    // Giờ tạo để đặt tên cho cảnh AI chưa đặt tên
    expect(list).toEqual([3, 1, 0].map((minute, i) => [[all[0], all[2], all[3]][i], `2026-12-22T12:0${minute}:00.000Z`]))
  })
  it('cảnh có từ trước khi có danh sách: đọc một lần, ảnh thu nhỏ lấy từ tấm đầu, lần sau thôi đọc', async () => {
    fakeCanvas()
    const id = await withShots(shot('a', 0), shot('b', 1, { doneAt: '2026-12-22T11:00:00.000Z' }))
    await db.cards.clear()
    const [line] = await recentScenes()
    expect(line).toMatchObject({ id, photos: 3, total: 2, done: 1 })
    expect(await bytes(line!.thumb!)).toEqual(new Uint8Array([1, 4]))
    await reopen()
    expect(await readsDuring(async () => expect((await recentScenes())[0]!.thumb).toBeInstanceOf(Blob))).toEqual([])
    // Dòng dựng sau vẫn đổi theo cảnh
    await markDone(id, 'a')
    expect((await recentScenes())[0]).toMatchObject({ total: 2, done: 2 })
  })
  it('tấm đầu không thu nhỏ được thì dòng vẫn hiện, chỉ thiếu hình, lần sau thử lại', async () => {
    const { id } = await createScene(input())
    vi.stubGlobal('createImageBitmap', async () => Promise.reject(new Error('InvalidStateError')))
    expect(await recentScenes()).toMatchObject([{ id, title: 'Cảnh mới', thumb: null }])
    fakeCanvas()
    expect((await recentScenes())[0]!.thumb).toBeInstanceOf(Blob)
  })
  it('máy đang có dữ liệu của bản trước: mở bằng bản này vẫn còn cảnh, danh sách có đủ', async () => {
    fakeCanvas()
    const id = await withShots(shot('a', 0)),
      kept = (await db.scenes.get(id))!
    db.close()
    await Dexie.delete('so-dang')
    const before = new Dexie('so-dang')
    before.version(1).stores({ scenes: 'id, createdAt', customPoses: 'id', poseStates: 'poseId', images: 'id' })
    await before.table('scenes').add(kept)
    before.close()
    await db.open()
    expect((await getScene(id))!.shots).toEqual([shot('a', 0)])
    expect(await recentScenes()).toMatchObject([{ id, photos: 3, total: 1, done: 0 }])
  })
  it('nâng từ bản trước đúng lúc máy đầy: chưa cất được gì mà danh sách vẫn hiện đủ, kèm hình. Máy có chỗ lại thì mới cất', async () => {
    fakeCanvas()
    const id = await withShots(shot('a', 0), shot('b', 1, { doneAt: '2026-12-22T11:00:00.000Z' })),
      line = { id, photos: 3, total: 2, done: 1, thumb: expect.any(Blob) }
    await db.cards.clear()
    const full = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('Hết chỗ', 'QuotaExceededError')
    })
    expect(await recentScenes()).toMatchObject([line])
    expect(full).toHaveBeenCalled()
    expect(await db.cards.count()).toBe(0)
    full.mockRestore()
    expect(await recentScenes()).toMatchObject([line])
    expect(await readsDuring(recentScenes)).toEqual([])
  })
  it('cảnh mẫu không nằm trong danh sách', async () => {
    vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(await file(url.split('/').pop()!)), { headers: { 'content-type': 'image/jpeg' } }))
    await ensureSampleScene()
    await ensureSampleScene('mau-sau')
    expect(await recentScenes()).toEqual([])
    const { id } = await createScene(input({ cover: cover() }))
    expect((await recentScenes(1)).map((s) => s.id)).toEqual([id])
  })
  it('xóa rồi thì không hiện nữa, kể cả cảnh đã xóa từ trước khi có danh sách', async () => {
    const [a, b] = [await createScene(input({ cover: cover() })), await createScene(input({ cover: cover() }))]
    await deleteScene(a.id)
    expect((await recentScenes()).map((s) => s.id)).toEqual([b.id])
    await db.cards.clear()
    fakeCanvas()
    expect((await recentScenes()).map((s) => s.id)).toEqual([b.id])
    expect(await readsDuring(recentScenes)).toEqual([])
  })
  it('cất ảnh thu nhỏ hỏng thì cả cảnh không được tạo dở', async () => {
    vi.spyOn(db.cards, 'put').mockRejectedValueOnce(new DOMException('Hết chỗ', 'QuotaExceededError'))
    await expect(createScene(input({ cover: cover() }))).rejects.toThrow('Hết chỗ')
    expect(await db.scenes.count()).toBe(0)
  })
})

describe('cất ảnh vừa chụp', () => {
  const photo = (mark: string) => ({ blob: new Blob([`${mark} lớn`], { type: 'image/jpeg' }), thumb: new Blob([`${mark} nhỏ`], { type: 'image/jpeg' }), width: 1600, height: 1200 }),
    images = async () => (await db.images.toCollection().primaryKeys()) as string[],
    whole = async () => plain(await Promise.all(db.tables.map((t) => t.toArray()))),
    real = IDBObjectStore.prototype.put
  it('ảnh vào kho loại da_chup, chỗ đó có dấu kèm mã ảnh, dáng cũng được nhớ là đã chụp', async () => {
    const id = await withShots(shot('a', 0), shot('b', 1)),
      made = await saveResult(id, 'b', photo('một'))
    await reopen()
    expect(await getImage(made)).toMatchObject({ id: made, kind: 'da_chup', width: 1600, height: 1200 })
    expect(await (await getImage(made))!.blob.text()).toBe('một lớn')
    expect(await (await getImage(made))!.thumb.text()).toBe('một nhỏ')
    expect((await getScene(id))!.shots).toMatchObject([{ id: 'a' }, { id: 'b', resultImageId: made, doneAt: '2026-12-22T12:00:00.000Z' }])
    expect((await getScene(id))!.shots[0]!.doneAt).toBeUndefined()
    expect(await poseStates()).toMatchObject([{ poseId: 'dung-tay-dut-tui', shotAt: '2026-12-22T12:00:00.000Z' }])
    expect(await recentScenes()).toMatchObject([{ id, done: 1 }])
  })
  it('chỗ đó có ảnh cũ thì ảnh cũ bị xóa hẳn, ảnh của chỗ khác còn nguyên', async () => {
    const id = await withShots(shot('a', 0), shot('b', 1)),
      other = await saveResult(id, 'a', photo('khác')),
      old = await saveResult(id, 'b', photo('cũ')),
      made = await saveResult(id, 'b', photo('mới'))
    expect((await images()).sort()).toEqual([other, made].sort())
    expect(await getImage(old)).toBeUndefined()
    // Đánh dấu lại mà không kèm ảnh thì ảnh đang có vẫn ở đó
    await markDone(id, 'b')
    expect((await getScene(id))!.shots[1]!.resultImageId).toBe(made)
  })
  it('ghi bộ chỗ khác: ảnh của chỗ không còn trong bộ bị xóa cùng lúc, không nằm lại trong máy. Chỗ còn thì ảnh còn', async () => {
    const id = await withShots(shot('a', 0), shot('b', 1)),
      other = await withShots(shot('a', 0)),
      [gone, kept, elsewhere] = [await saveResult(id, 'a', photo('một')), await saveResult(id, 'b', photo('hai')), await saveResult(other, 'a', photo('ba'))]
    // Không đụng tới các chỗ thì không đụng tới ảnh
    await setShots(id, { title: 'Phố' })
    await setShots(id, () => null)
    expect(await images()).toHaveLength(3)
    const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('Hết chỗ', 'QuotaExceededError')
    })
    await expect(setShots(id, (now) => ({ shots: now.shots.filter((q) => q.id === 'b') }))).rejects.toThrow('Hết chỗ')
    put.mockRestore()
    expect(await getImage(gone)).toBeDefined()
    await setShots(id, (now) => ({ shots: now.shots.filter((q) => q.id === 'b') }))
    expect((await images()).sort()).toEqual([kept, elsewhere].sort())
  })
  it('máy đầy ở nhát ghi nào cũng vậy: ảnh cũ, dấu cũ còn nguyên, không sót nửa ảnh mới', async () => {
    const id = await withShots(shot('a', 0))
    await saveResult(id, 'a', photo('cũ'))
    const before = await whole()
    for (const table of ['images', 'scenes', 'poseStates']) {
      const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, ...a) {
        if (this.name === table) throw new DOMException('Hết chỗ', 'QuotaExceededError')
        return real.apply(this, a)
      })
      await expect(saveResult(id, 'a', photo('mới')), table).rejects.toThrow('Hết chỗ')
      put.mockRestore()
      expect(await whole(), table).toBe(before)
    }
  })
  it('chỗ đã bị xóa ở nơi khác thì báo lỗi, không để lại ảnh mồ côi', async () => {
    const id = await withShots(shot('a', 0))
    await expect(saveResult(id, 'x', photo('một'))).rejects.toThrow('Không tìm thấy chỗ này')
    expect(await images()).toEqual([])
  })
  it('xóa cảnh thì ảnh đã chụp của cảnh đó cũng mất, ảnh của cảnh khác còn', async () => {
    const [a, b] = [await withShots(shot('a', 0)), await withShots(shot('b', 0))]
    await saveResult(a, 'a', photo('một'))
    const made = await saveResult(b, 'b', photo('hai'))
    await deleteScene(a)
    expect(await images()).toEqual([made])
  })
})

describe('xóa cảnh là trả chỗ trống', () => {
  const OLD = '2026-12-20T08:00:00.000Z',
    image = (id: string, kind: StoredImage['kind'] = 'da_chup'): StoredImage => ({ id, kind, blob: new Blob([`${id} lớn`]), thumb: new Blob([`${id} nhỏ`]), width: 1600, height: 1200, createdAt: OLD, updatedAt: OLD }),
    imageIds = async () => (await db.images.toCollection().primaryKeys()).sort()
  /** Cảnh có đủ thứ: ba tấm, ảnh thu nhỏ, hai chỗ, một chỗ đã chụp có ảnh, gợi ý AI đang chờ */
  const full = async (title: string) => {
    const { id } = await createScene(input({ title, note: 'Áo trắng', cover: new Blob([`${title} bìa`]) }))
    await setShots(id, { reason: 'network', shots: [shot('a', 0), shot('b', 1)], offer: { title: 'Phố', horizons: [0.4, 0.5, 0.6], shots: [shot('z', 2)] } })
    await saveImage(image(`${title}-chup`))
    await markDone(id, 'a', `${title}-chup`)
    return id
  }
  /** Xóa kiểu bản trước: chỉ đánh dấu, còn ảnh và chỗ đứng vẫn nằm nguyên trong kho */
  const oldDelete = async (id: string) => {
    await db.scenes.update(id, { deletedAt: OLD, updatedAt: OLD })
    await db.cards.update(id, { deleted: true })
  }
  /** Mọi dòng trong kho, trừ dòng của những cảnh này và ảnh đã chụp của nó */
  const without = async (...gone: string[]) => plain(await Promise.all(db.tables.map(async (t) => (await t.toArray()).filter((row) => !gone.includes(row.id)))))
  const emptied = (id: string, title: string) => ({ id, title, people: 1, note: 'Áo trắng', source: 'quy_tac', reason: 'network', photos: [], shots: [], createdAt: '2026-12-22T12:00:00.000Z' })

  it('dọn cảnh đã xóa từ trước: cảnh đó còn 0 byte ảnh, cảnh còn dùng giống từng byte', async () => {
    const [a, b, c, d] = [await full('a'), await full('b'), await full('c'), await full('d')]
    // Ảnh không rõ của cảnh nào, và ảnh mẫu của dáng mà chỗ trong cảnh đã xóa trỏ nhầm tới: đều để yên
    await saveImage(image('khong-ro'))
    await saveImage(image('dang', 'dang_mau'))
    await updateShot(a, 'b', { resultImageId: 'dang' })
    await oldDelete(a)
    await oldDelete(c)
    await reopen()
    const gone = [a, 'a-chup', c, 'c-chup'],
      before = await without(...gone)
    await cleanDeleted()
    await reopen()
    expect(await without(...gone)).toBe(before)
    expect((await recentScenes()).map((s) => s.id).sort()).toEqual([b, d].sort())
    for (const [id, title] of [
      [a, 'a'],
      [c, 'c'],
    ] as const) {
      expect(await db.scenes.get(id)).toEqual({ ...emptied(id, title), deletedAt: OLD, updatedAt: OLD })
      expect(await db.cards.get(id)).toEqual({ id, title, photos: 0, total: 0, done: 0, deleted: true })
    }
    expect(await imageIds()).toEqual(['b-chup', 'd-chup', 'dang', 'khong-ro'])
  })
  it('dọn đứt giữa chừng: cảnh đang dọn dở chưa mất gì, lần mở sau dọn tiếp, cảnh còn dùng vẫn nguyên', async () => {
    const gone = [await full('a'), await full('b')],
      kept = await full('c'),
      before = await without(...gone, 'a-chup', 'b-chup'),
      count = async () => [(await db.scenes.bulkGet(gone)).filter((s) => s!.photos.length).length, await db.images.count()]
    for (const id of gone) await oldDelete(id)
    // Hỏng ở nhát ghi cuối của cảnh thứ hai: các nhát trước của cảnh đó phải được trả lại
    const put = db.cards.put.bind(db.cards)
    vi.spyOn(db.cards, 'put')
      .mockImplementationOnce(put)
      .mockRejectedValueOnce(new DOMException('Hết chỗ', 'QuotaExceededError'))
    await expect(cleanDeleted()).rejects.toThrow('Hết chỗ')
    await reopen()
    expect(await count()).toEqual([1, 2])
    await cleanDeleted()
    expect(await count()).toEqual([0, 1])
    expect(await without(...gone)).toBe(before)
    expect((await recentScenes()).map((s) => s.id)).toEqual([kept])
  })
  it('dọn xong thì lần mở sau không đọc cảnh nào nữa', async () => {
    const id = await full('a')
    await full('b')
    await oldDelete(id)
    expect(await readsDuring(cleanDeleted)).toEqual([id])
    expect(await readsDuring(cleanDeleted)).toEqual([])
  })
  it('chỉ đụng cảnh có deletedAt: dòng ở danh sách ghi nhầm là đã xóa thì cảnh vẫn nguyên', async () => {
    const id = await full('a')
    await db.cards.update(id, { deleted: true })
    const before = await without()
    await cleanDeleted()
    expect(await without()).toBe(before)
  })
  it('cảnh xóa từ trước khi có danh sách cũng được dọn, và không hiện lại', async () => {
    const id = await full('a')
    await oldDelete(id)
    await db.cards.clear()
    await cleanDeleted()
    expect((await db.scenes.get(id))!.photos).toEqual([])
    expect(await recentScenes()).toEqual([])
  })
  it('xóa cảnh: bỏ hẳn ảnh, chỗ đứng, gợi ý đang chờ, ảnh thu nhỏ, ảnh đã chụp. Cảnh khác giống từng byte', async () => {
    const [a, b] = [await full('a'), await full('b')],
      before = await without(a, 'a-chup')
    at('2026-12-22T13:00:00Z')
    await deleteScene(a)
    // Kho đứt mà chạy lại thì thành xóa hai lần: giờ xóa là giờ của lần đầu
    at('2026-12-22T14:00:00Z')
    await deleteScene(a)
    await reopen()
    const deletedAt = '2026-12-22T13:00:00.000Z'
    expect(await db.scenes.get(a)).toEqual({ ...emptied(a, 'a'), deletedAt, updatedAt: deletedAt })
    expect(await db.cards.get(a)).toEqual({ id: a, title: 'a', photos: 0, total: 0, done: 0, deleted: true })
    expect(await imageIds()).toEqual(['b-chup'])
    expect(await without(a)).toBe(before)
    expect((await recentScenes()).map((s) => s.id)).toEqual([b])
  })
  it('máy đầy vẫn xóa được cảnh: chỉ ghi lại một dòng nhỏ, không ghi lại ảnh', async () => {
    const { id } = await createScene(input({ photos: [{ ...newPhoto(), blob: new Blob([new Uint8Array(9_000)]) }], cover: new Blob([new Uint8Array(4_000)]) })),
      put = IDBObjectStore.prototype.put
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
      if (plain(value).length > 1_000) throw new DOMException('Hết chỗ', 'QuotaExceededError')
      return put.call(this, value, key)
    })
    await deleteScene(id)
    expect(await recentScenes()).toEqual([])
  })
})

describe('ảnh nằm trong kho dưới dạng byte', () => {
  it('kho giả trong test từ chối Blob như WebKit', async () => {
    await expect(db.table('images').put({ id: 'a', blob: new Blob(['x']) })).rejects.toThrow('Error preparing Blob')
  })
  it('trong kho là byte kèm loại ảnh, ra ngoài là Blob', async () => {
    const s = await createScene(input())
    expect(s.photos.every((p) => p.blob instanceof Blob)).toBe(true)
    await reopen()
    const raw = (await db.scenes.get(s.id))!.photos[1]!.blob
    expect(raw).not.toBeInstanceOf(Blob)
    expect(raw).toEqual({ bytes: new Uint8Array([2, 2, 3]).buffer, type: 'image/jpeg' })
    const found = (await getScene(s.id))!
    expect(found.photos.map((p) => p.id)).toEqual(s.photos.map((p) => p.id))
    expect(found.photos[1]!.blob).toBeInstanceOf(Blob)
    expect(found.photos[1]!.blob.type).toBe('image/jpeg')
    expect(await bytes(found.photos[1]!.blob)).toEqual(new Uint8Array([2, 2, 3]))
  })
  it('sửa cảnh thì ghi lại nguyên byte cũ, không đổi qua Blob giữa chừng', async () => {
    const id = await withShots(shot('a', 0), shot('b', 1)),
      before = (await db.scenes.get(id))!.photos,
      read = vi.spyOn(Blob.prototype, 'arrayBuffer')
    await updateShot(id, 'a', { x: 0.1 })
    await markDone(id, 'a', 'anh-1')
    await setShots(id, { source: 'ai', shots: [shot('c', 2)], horizons: [0.44, 0.45, 0.46] })
    expect((await db.scenes.get(id))!.photos).toStrictEqual(before.map((p, i) => ({ ...p, horizon: [0.44, 0.45, 0.46][i] })))
    expect(read).not.toHaveBeenCalled()
    read.mockRestore()
  })
  it('kho đứt thì Blob đang giữ cũng hết đọc được: gửi cho AI hay cất lại đều lấy từ byte đã nhớ', async () => {
    const { id } = await createScene(input()),
      { blob } = (await getScene(id))!.photos[1]!
    vi.spyOn(Blob.prototype, 'arrayBuffer').mockRejectedValue(new DOMException('The object can not be found here.', 'NotFoundError'))
    expect(await toBase64(blob)).toBe('AgID')
    const again = await createScene(input({ photos: [{ ...newPhoto(), blob }] }))
    expect((await db.scenes.get(again.id))!.photos[0]!.blob).toStrictEqual({ bytes: new Uint8Array([2, 2, 3]).buffer, type: 'image/jpeg' })
  })
  it('ảnh mẫu của dáng và ảnh vừa chụp cũng vậy, cả ảnh thu nhỏ', async () => {
    const image: StoredImage = { id: 'anh-1', kind: 'da_chup', blob: new Blob(['lớn'], { type: 'image/jpeg' }), thumb: new Blob(['nhỏ'], { type: 'image/png' }), width: 1600, height: 1200, createdAt: '2026-12-22T12:00:00.000Z', updatedAt: '2026-12-22T12:00:00.000Z' }
    await saveImage(image)
    await reopen()
    expect((await db.images.get('anh-1'))!.thumb.bytes).toBeInstanceOf(ArrayBuffer)
    const { blob, thumb, ...rest } = (await getImage('anh-1'))!,
      { blob: _b, thumb: _t, ...want } = image
    expect(rest).toEqual(want)
    expect([await blob.text(), blob.type, await thumb.text(), thumb.type]).toEqual(['lớn', 'image/jpeg', 'nhỏ', 'image/png'])
    await saveImage({ ...image, deletedAt: '2026-12-22T13:00:00.000Z' })
    expect(await getImage('anh-1')).toBeUndefined()
    expect(await db.images.count()).toBe(1)
  })
})

describe('chỗ đứng', () => {
  it('lưu các chỗ: cùng tấm thì nằm liền nhau, ghi đường chân trời của từng tấm', async () => {
    const s = await createScene(input({ title: 'Cũ' }))
    at('2026-12-22T12:05:00Z')
    await setShots(s.id, { source: 'ai', title: 'Phố tường vàng', place: 'duong_pho', summary: 'Nắng xiên', shots: [shot('a', 1), shot('b', 0), shot('c', 1), shot('d', 2)], horizons: [0.48, 0.52] })
    const back = (await getScene(s.id))!
    expect(back.shots.map((q) => q.id)).toEqual(['a', 'c', 'b', 'd'])
    expect(back.photos.map((p) => p.horizon)).toEqual([0.48, 0.52, 0.5])
    expect(back).toMatchObject({ title: 'Phố tường vàng', place: 'duong_pho', summary: 'Nắng xiên', updatedAt: '2026-12-22T12:05:00.000Z', createdAt: s.createdAt })
    expect(back).not.toHaveProperty('horizons')
    // Phần không gửi, hoặc gửi undefined, thì giữ
    await setShots(s.id, { source: 'quy_tac', title: undefined, shots: [] })
    expect(await getScene(s.id)).toMatchObject({ title: 'Phố tường vàng', summary: 'Nắng xiên', source: 'quy_tac', shots: [] })
  })
  it('sửa theo đúng bản đang nằm trong máy: hàm nhận cảnh lúc ghi, trả null thì không ghi gì', async () => {
    const id = await withShots(shot('a', 0), shot('b', 1))
    await Promise.all([
      updateShot(id, 'a', { x: 0.1 }),
      setShots(id, (now) => ({ source: 'quy_tac', shots: now.shots.filter((q) => q.x === 0.1), horizons: now.photos.map((p) => p.horizon - 0.1) })),
    ])
    const back = (await getScene(id))!
    expect(back).toMatchObject({ source: 'quy_tac', shots: [{ id: 'a', x: 0.1 }] })
    expect(back.photos.map((p) => p.horizon)).toEqual([0.4, 0.4, 0.4])
    at('2026-12-22T14:00:00Z')
    await setShots(id, () => null)
    expect((await getScene(id))!.updatedAt).toBe('2026-12-22T12:00:00.000Z')
  })
  it('lý do không có AI và gợi ý AI về sau: không gửi thì giữ, gửi null thì bỏ. Món đồ để dựa thì nhớ', async () => {
    const id = await withShots(shot('a', 0)),
      offer = { title: 'Phố', horizons: [0.5, 0.5, 0.5], shots: [shot('z', 2)] }
    await setShots(id, { reason: 'network', offer, prop: 'ghe' })
    await setShots(id, { shots: [shot('b', 1)] })
    await reopen()
    expect(await getScene(id)).toMatchObject({ source: 'ai', reason: 'network', offer, prop: 'ghe', shots: [{ id: 'b' }] })
    await setShots(id, { reason: null, offer: null })
    const back = (await getScene(id))!
    expect([back.reason, back.offer, back.prop]).toEqual([undefined, undefined, 'ghe'])
    expect(back.shots.map((q) => q.id)).toEqual(['b'])
  })
  it('sửa một chỗ, các chỗ khác giữ nguyên', async () => {
    const id = await withShots(shot('a', 0), shot('b', 1))
    at('2026-12-22T12:09:00Z')
    await updateShot(id, 'b', { x: 0.2, mirrored: true, doubtful: false })
    await reopen()
    const back = (await getScene(id))!
    expect(back.shots).toEqual([shot('a', 0), shot('b', 1, { x: 0.2, mirrored: true })])
    expect(back.updatedAt).toBe('2026-12-22T12:09:00.000Z')
  })
  it('nhiều lần sửa cùng lúc không mất lần nào', async () => {
    const id = await withShots(shot('a', 0), shot('b', 1))
    await Promise.all([
      updateShot(id, 'a', { x: 0.1 }),
      updateShot(id, 'a', { y: 0.7 }),
      updateShot(id, 'b', { side: 'trai' }),
      markDone(id, 'b', 'anh-1'),
      updateShot(id, 'a', { shot: { zoom: '2x' } }),
      setFavorite('dung-tay-dut-tui', true),
    ])
    expect((await getScene(id))!.shots).toEqual([
      shot('a', 0, { x: 0.1, y: 0.7, shot: { zoom: '2x' } }),
      shot('b', 1, { side: 'trai', doneAt: '2026-12-22T12:00:00.000Z', resultImageId: 'anh-1' }),
    ])
    expect(await poseStates()).toMatchObject([{ favorite: true, shotAt: '2026-12-22T12:00:00.000Z' }])
  })
  it('edit và shot để null thì lưu là null', async () => {
    const id = await withShots(shot('a', 0, { edit: { basePoseId: 'dung-tay-dut-tui', figure: { la: 'gì cũng cất' }, model: [] }, shot: { zoom: '2x' } }))
    expect((await getScene(id))!.shots[0]!.edit!.figure).toEqual({ la: 'gì cũng cất' })
    await updateShot(id, 'a', { edit: null, shot: null })
    const s = (await getScene(id))!.shots[0]!
    expect(s.edit).toBeNull()
    expect(s.shot).toBeNull()
  })
  it('sửa gì cũng không đổi mã của chỗ', async () => {
    const id = await withShots(shot('a', 0), shot('b', 0))
    await updateShot(id, 'a', { ...shot('b', 0), x: 0.9 })
    expect((await getScene(id))!.shots.map((s) => [s.id, s.x])).toEqual([
      ['a', 0.9],
      ['b', 0.46],
    ])
  })
  it('không có cảnh hay chỗ đó thì báo lỗi, không ghi gì', async () => {
    const id = await withShots(shot('a', 0))
    await expect(updateShot('khong-co', 'a', {})).rejects.toThrow('Không tìm thấy cảnh')
    await expect(updateShot(id, 'khong-co', {})).rejects.toThrow('Không tìm thấy chỗ')
    await expect(setShots('khong-co', { source: 'ai', shots: [] })).rejects.toThrow('Không tìm thấy cảnh')
    await expect(markDone(id, 'khong-co')).rejects.toThrow('Không tìm thấy chỗ')
    expect(await poseStates()).toEqual([])
    expect((await getScene(id))!.shots).toEqual([shot('a', 0)])
  })
  it('đánh dấu đã chụp: ghi vào chỗ và vào dáng, giữ dấu yêu thích', async () => {
    const id = await withShots(shot('a', 0, { poseId: 'nhin-qua-vai' }), shot('b', 1))
    await setFavorite('nhin-qua-vai', true)
    at('2026-12-22T15:00:00Z')
    await markDone(id, 'a', 'anh-1')
    await markDone(id, 'b')
    await reopen()
    const [a, b] = (await getScene(id))!.shots
    expect(a).toMatchObject({ doneAt: '2026-12-22T15:00:00.000Z', resultImageId: 'anh-1' })
    expect(b!.doneAt).toBe('2026-12-22T15:00:00.000Z')
    expect(b!.resultImageId).toBeUndefined()
    const states = await poseStates()
    expect(states.find((s) => s.poseId === 'nhin-qua-vai')).toEqual({ poseId: 'nhin-qua-vai', favorite: true, shotAt: '2026-12-22T15:00:00.000Z', updatedAt: '2026-12-22T15:00:00.000Z' })
    expect(states.find((s) => s.poseId === 'dung-tay-dut-tui')).toMatchObject({ favorite: false, shotAt: '2026-12-22T15:00:00.000Z' })
    await setFavorite('nhin-qua-vai', false)
    expect((await poseStates()).find((s) => s.poseId === 'nhin-qua-vai')).toMatchObject({ favorite: false, shotAt: '2026-12-22T15:00:00.000Z' })
  })
  it('chụp xong một dáng không thuộc cảnh nào: ghi giờ vào dáng đó, giữ dấu yêu thích', async () => {
    await setFavorite('nhin-qua-vai', true)
    at('2026-12-22T15:00:00Z')
    await markPoseShot('nhin-qua-vai')
    await markPoseShot('buoc-di-nhin-sang-ben')
    await reopen()
    const time = '2026-12-22T15:00:00.000Z'
    expect(await poseStates()).toEqual([
      { poseId: 'buoc-di-nhin-sang-ben', favorite: false, shotAt: time, updatedAt: time },
      { poseId: 'nhin-qua-vai', favorite: true, shotAt: time, updatedAt: time },
    ])
  })
})

describe('chỗ đã chỉnh trên hình', () => {
  it('lưu, tắt, mở lại thì hai bài ra y như trước khi lưu', async () => {
    const photo: OverviewPhoto = { id: 'doc', image: null as never, width: 1650, height: 2200, focal35: 24, horizon: 0.5, number: 1 },
      from = shot('a', 0),
      pose = editPose(photo, from)
    pose.resize(390, 590)
    pose.pick('tay')
    pose.applyPreset(pose.presets.find((p) => !p.active)!.id)
    pose.turnStart()
    pose.turn(25)
    pose.turnEnd()
    const posed = applyPoseEdit(from, pose),
      frame = editShot(photo, posed)
    frame.resize(390, 580)
    frame.setFraming('can_mat')
    frame.setSide('trai')
    frame.setCameraHeight('ngang_mat')
    const done = applyShotEdit(posed, frame),
      steps = (s: Spot) => ({ pose: poseLesson(s).steps, shoot: shootLesson(photo, s).steps, facts: shootLesson(photo, s).facts })
    expect(done.edit).toBeTruthy()
    expect(done.shot).toBeTruthy()
    const before = steps(done)
    expect(before.pose).not.toEqual(steps(from).pose)
    expect(before.shoot).not.toEqual(steps(from).shoot)

    const id = await withShots(from)
    await updateShot(id, 'a', done)
    await reopen()
    const back = (await getScene(id))!.shots[0]!
    // Phải là bản đọc từ ổ, không phải chính đối tượng cũ, thì phép so mới có nghĩa
    expect(back.edit).not.toBe(done.edit)
    expect(back.edit).toEqual(done.edit)
    expect(back.shot).toEqual(done.shot)
    expect(steps(back)).toEqual(before)
  })
})

describe('cảnh mẫu', () => {
  const serve = vi.fn(async (url: string | URL | Request) => new Response(new Uint8Array(await file(String(url).split('/').pop()!)), { headers: { 'content-type': 'image/jpeg' } }))
  beforeEach(() => {
    serve.mockClear()
    vi.stubGlobal('fetch', serve)
  })

  it('dựng từ số liệu có sẵn, ảnh giữ nguyên từng byte, cỡ đọc từ chính ảnh', async () => {
    expect(await ensureSampleScene()).toBe('mau')
    expect(serve.mock.calls.map(([u]) => String(u))).toEqual(sampleScene.photos.map((p) => import.meta.env.BASE_URL + p))
    await reopen()
    const s = (await getScene(SAMPLE_ID))!
    expect(s).toMatchObject({ id: 'mau', source: 'mau', title: 'Phố tường vàng', people: 1, place: 'duong_pho' })
    expect(s.shots.map((q) => q.id)).toEqual(['mau-1', 'mau-2', 'mau-3', 'mau-4', 'mau-5'])
    expect(s.shots.map(({ id: _, photo, doubtful, ...spot }) => ({ photo, spot, doubtful }))).toEqual(sampleScene.shots.map((q) => ({ ...q, doubtful: false })))
    expect(s.photos).toHaveLength(3)
    for (const [i, p] of s.photos.entries()) {
      const raw = new Uint8Array(await file(sampleScene.photos[i]!.split('/').pop()!))
      expect(await bytes(p.blob)).toEqual(raw)
      expect(p).toMatchObject({ focal35: 26, horizon: 0.5, ...jpegSize(raw) })
      expect(p.width).toBeGreaterThan(1000)
    }
  })
  it('gọi nhiều lần, cả cùng lúc, vẫn một cảnh và chỗ đã kéo không bị ghi đè', async () => {
    expect(await Promise.all([ensureSampleScene(), ensureSampleScene(), ensureSampleScene()])).toEqual(['mau', 'mau', 'mau'])
    const first = (await getScene('mau'))!,
      view = { id: 'x', image: null as never, width: 1650, height: 2200, focal35: 26, horizon: 0.5, number: 1 },
      moved = moveSpot(view, first.shots[0]!, 0.2, -0.05)
    await updateShot('mau', 'mau-1', moved)
    serve.mockClear()
    await Promise.all([ensureSampleScene(), ensureSampleScene()])
    await ensureSampleScene()
    expect(serve).not.toHaveBeenCalled()
    const back = (await getScene('mau'))!
    expect(await db.scenes.count()).toBe(1)
    expect(back.shots[0]).toEqual({ ...first.shots[0], ...moved })
    expect(back.shots[0]!.x).toBeCloseTo(sampleScene.shots[0]!.spot.x + 0.2, 6)
    expect(back.shots.slice(1)).toEqual(first.shots.slice(1))
  })
  it('kéo chỗ trong lúc một lượt gọi khác còn đang tải ảnh thì vẫn giữ', async () => {
    let release = () => {}
    const wait = new Promise<void>((r) => (release = r)),
      stuck = vi.fn(async (u: string) => (await wait, serve(u)))
    vi.stubGlobal('fetch', stuck)
    const slow = ensureSampleScene()
    await vi.waitFor(() => expect(stuck).toHaveBeenCalledTimes(3))
    vi.stubGlobal('fetch', serve)
    await ensureSampleScene()
    await updateShot('mau', 'mau-2', { x: 0.9 })
    release()
    await slow
    expect((await getScene('mau'))!.shots[1]!.x).toBe(0.9)
  })
  it('đã xóa thì lần sau dựng lại mới', async () => {
    await ensureSampleScene()
    await updateShot('mau', 'mau-1', { x: 0.9 })
    await deleteScene('mau')
    expect(await getScene('mau')).toBeUndefined()
    expect(await db.scenes.get('mau')).toMatchObject({ photos: [], shots: [] })
    await ensureSampleScene()
    const back = (await getScene('mau'))!
    expect(back.shots[0]!.x).toBe(sampleScene.shots[0]!.spot.x)
    expect(back.photos).toHaveLength(3)
    // Mở app lần nữa: cảnh mẫu vừa dựng lại không bị dọn nhầm, kể cả khi đã kéo
    await updateShot('mau', 'mau-1', { x: 0.7 })
    await cleanDeleted()
    expect((await getScene('mau'))!).toMatchObject({ photos: { length: 3 }, shots: { 0: { x: 0.7 } } })
  })
  it('xóa cảnh mẫu bằng bản trước: mở app thì dọn, mở lại vẫn dựng được, dọn đúng lúc đang dựng cũng không mất', async () => {
    const old = { deletedAt: '2026-12-20T08:00:00.000Z', updatedAt: '2026-12-20T08:00:00.000Z' }
    await ensureSampleScene()
    await db.scenes.update('mau', old)
    await cleanDeleted()
    expect((await db.scenes.get('mau'))!.photos).toEqual([])
    await ensureSampleScene()
    expect((await getScene('mau'))!.photos).toHaveLength(3)
    await db.scenes.update('mau', old)
    await db.cards.clear()
    await Promise.all([cleanDeleted(), ensureSampleScene()])
    expect((await getScene('mau'))!.photos).toHaveLength(3)
    expect((await getScene('mau'))!.shots).toHaveLength(5)
  })
  it.each([
    ['mất mạng', async () => Promise.reject(new TypeError('Failed to fetch'))],
    ['không có file', async () => new Response('', { status: 404 })],
    ['trả về trang web thay vì ảnh', async () => new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } })],
  ])('%s thì báo lỗi và không lưu cảnh dở', async (_, answer) => {
    vi.stubGlobal('fetch', async (u: string) => (u.endsWith('pho-3.jpg') ? answer() : serve(u)))
    await expect(ensureSampleScene()).rejects.toThrow('Chưa tải được cảnh mẫu')
    expect(await db.scenes.count()).toBe(0)
    vi.stubGlobal('fetch', serve)
    expect(await ensureSampleScene()).toBe('mau')
  })
})

describe('mở ảnh để vẽ', () => {
  type Fake = { width: number; height: number; close: ReturnType<typeof vi.fn>; name: number }
  let decoded: Fake[]
  const fake = (name: number): Fake => ({ name, width: 1650, height: 2200, close: vi.fn() })
  // Mỗi test một bộ mã ảnh riêng vì kho ảnh sống suốt đời app
  let serial = 0
  const sceneOf = (count: number): Scene => ({
    id: `c${++serial}`,
    title: '',
    people: 1,
    source: 'ai',
    shots: [],
    createdAt: '',
    updatedAt: '',
    photos: Array.from({ length: count }, (_, i) => ({ id: `t${serial}-${i}`, blob: new Blob([new Uint8Array([i])]), width: 1650, height: 2200, focal35: 24, horizon: 0.5 })),
  })
  const nameOf = async (b: Blob) => (await bytes(b))[0]!
  const isClosed = (p: OverviewPhoto) => (p.image as unknown as Fake).close.mock.calls.length > 0
  let decode: ReturnType<typeof vi.fn>
  beforeEach(() => {
    decoded = []
    decode = vi.fn(async (b: Blob) => {
      const f = fake(await nameOf(b))
      decoded.push(f)
      return f
    })
    vi.stubGlobal('createImageBitmap', decode)
  })

  it('đủ số liệu cho bộ máy vẽ, cảnh một tấm thì không có số', async () => {
    const s = sceneOf(3),
      p = await openPhoto(s, 1)
    expect(p).toMatchObject({ id: `${s.photos[1]!.id}@0.5`, width: 1650, height: 2200, focal35: 24, horizon: 0.5, number: 2 })
    expect(p.image).toBe(decoded[0])
    expect((await openPhoto(sceneOf(1), 0)).number).toBeNull()
    await expect(openPhoto(s, 3)).rejects.toThrow('không có tấm 4')
  })
  it('giữ ba tấm gọi gần nhất, tấm cũ thì đóng', async () => {
    const s = sceneOf(5),
      a = await openPhoto(s, 0),
      b = await openPhoto(s, 1)
    await openPhoto(s, 2)
    // Gọi lại tấm 1 thì tính là vừa dùng, tấm 2 thành cũ nhất
    expect(await openPhoto(s, 0)).toBe(a)
    const d = await openPhoto(s, 3)
    expect([a, b, d].map(isClosed)).toEqual([false, true, false])
    expect(decoded.filter((f) => !f.close.mock.calls.length)).toHaveLength(3)
    expect(decode).toHaveBeenCalledTimes(4)
    const again = await openPhoto(s, 1)
    expect(again).not.toBe(b)
    expect(isClosed(again)).toBe(false)
    expect(decode).toHaveBeenCalledTimes(5)
    for (const f of decoded) expect(f.close.mock.calls.length).toBeLessThanOrEqual(1)
  })
  it('hai lượt gọi cùng lúc một tấm thì chỉ giải mã một lần', async () => {
    const s = sceneOf(2),
      [a, b] = await Promise.all([openPhoto(s, 0), openPhoto(s, 0)])
    expect(a).toBe(b)
    expect(decode).toHaveBeenCalledTimes(1)
  })
  it('đổi đường chân trời thì ra ảnh mới cho bộ máy vẽ nhưng dùng lại hình đã giải mã', async () => {
    const s = sceneOf(2),
      a = await openPhoto(s, 0),
      moved: Scene = { ...s, photos: s.photos.map((p) => ({ ...p, horizon: 0.44 })) },
      b = await openPhoto(moved, 0)
    expect(b).not.toBe(a)
    expect(b.id).not.toBe(a.id)
    expect(b.horizon).toBe(0.44)
    expect(b.image).toBe(a.image)
    expect(decode).toHaveBeenCalledTimes(1)
    expect(await openPhoto(moved, 0)).toBe(b)
  })
  it('giải mã hỏng thì báo lỗi, lần sau thử lại từ đầu', async () => {
    const s = sceneOf(2)
    decode.mockRejectedValueOnce(new Error('InvalidStateError'))
    const both = await Promise.allSettled([openPhoto(s, 0), openPhoto(s, 0)])
    expect(both.map((r) => r.status)).toEqual(['rejected', 'rejected'])
    expect(String((both[0] as PromiseRejectedResult).reason)).toContain('Không mở được')
    expect(isClosed(await openPhoto(s, 0))).toBe(false)
  })
  it('năm tấm gọi cùng lúc, về lộn thứ tự: không bao giờ trả ra tấm đã đóng, ba tấm gọi sau cùng còn mở', async () => {
    const done = new Map<number, () => void>()
    decode.mockImplementation(async (b: Blob) => {
      const name = await nameOf(b)
      await new Promise<void>((r) => done.set(name, r))
      const f = fake(name)
      decoded.push(f)
      return f
    })
    const s = sceneOf(5),
      got: OverviewPhoto[] = [],
      calls = [0, 1, 2, 3, 4].map((i) =>
        openPhoto(s, i).then((p) => {
          expect(isClosed(p), `tấm ${i + 1} vừa trả ra`).toBe(false)
          got[i] = p
        }),
      )
    await vi.waitFor(() => expect(done.size).toBe(5))
    // Tấm gọi cuối về trước, tấm gọi đầu về sau cùng
    for (const i of [4, 1, 3, 2, 0]) {
      done.get(i)!()
      await calls[i]
    }
    expect([2, 3, 4].map((i) => isClosed(got[i]!))).toEqual([false, false, false])
    expect(isClosed(got[1]!)).toBe(true)
    // Ba tấm còn giữ là đúng ba tấm gọi sau cùng, gọi lại không phải giải mã lần nữa
    for (const i of [2, 3, 4]) expect(await openPhoto(s, i)).toBe(got[i])
    expect(decode).toHaveBeenCalledTimes(5)
  })
  it('máy không nhận ảnh qua createImageBitmap thì mở bằng thẻ ảnh, xong thì trả lại đường dẫn tạm', async () => {
    decode.mockRejectedValue(new TypeError('imageOrientation'))
    const revoke = vi.spyOn(URL, 'revokeObjectURL')
    vi.stubGlobal(
      'Image',
      class {
        src = ''
        naturalWidth = 1650
        naturalHeight = 2200
        decode = async () => expect(revoke).not.toHaveBeenCalled()
      },
    )
    const p = await openPhoto(sceneOf(1), 0)
    expect((p.image as HTMLImageElement).src).toMatch(/^blob:/)
    expect(revoke).toHaveBeenCalledTimes(1)
    revoke.mockRestore()
  })
})

describe('đọc ảnh vừa chọn', () => {
  /** JPEG thật, gắn thêm một mẩu EXIF chỉ có tiêu cự */
  const withFocal = async (focal: number) => {
    const jpeg = new Uint8Array(await file('pho-3.jpg')),
      exif = new DataView(new ArrayBuffer(54)),
      put = (at: number, v: number[]) => v.forEach((b, i) => exif.setUint8(at + i, b))
    put(0, [0xff, 0xe1, 0, 52, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x49, 0x49, 0x2a, 0]) // APP1, "Exif", đầu TIFF
    const t = 10
    exif.setUint32(t + 4, 8, true)
    exif.setUint16(t + 8, 1, true) // IFD0: một dòng, trỏ tới phần Exif
    exif.setUint16(t + 10, 0x8769, true)
    exif.setUint16(t + 12, 4, true)
    exif.setUint32(t + 14, 1, true)
    exif.setUint32(t + 18, 26, true)
    exif.setUint16(t + 26, 1, true) // Exif: một dòng, FocalLengthIn35mmFormat
    exif.setUint16(t + 28, 0xa405, true)
    exif.setUint16(t + 30, 3, true)
    exif.setUint32(t + 32, 1, true)
    exif.setUint16(t + 36, focal, true)
    return new Blob([jpeg.slice(0, 2), exif.buffer, jpeg.slice(2)], { type: 'image/jpeg' })
  }
  let steps: string[], canvas: { width: number; height: number }
  const stub = (width: number, height: number) => {
    steps = []
    const bitmap = { width, height, close: vi.fn(() => void steps.push('đóng')) },
      make = vi.fn(async () => bitmap)
    vi.stubGlobal('createImageBitmap', make)
    vi.stubGlobal('document', {
      createElement: () => {
        const ctx = {
          fillStyle: '',
          fillRect: (...a: number[]) => void steps.push(`nền ${ctx.fillStyle} ${a.join(' ')}`),
          drawImage: (_: unknown, ...a: number[]) => void steps.push(`vẽ ${a.join(' ')}`),
        }
        canvas = Object.assign({ width: 0, height: 0 }, {
          getContext: () => ctx,
          toBlob: (cb: (b: Blob | null) => void, type: string, quality: number) => {
            steps.push(`${type} ${quality} ${canvas.width}x${canvas.height}`)
            cb(new Blob(['x'], { type }))
          },
        })
        return canvas
      },
    })
    return { bitmap, make }
  }

  it('cỡ sau khi thu: cạnh dài đúng mức, giữ tỉ lệ, không bao giờ phóng to', () => {
    expect(fitSize(4032, 3024, 2048)).toEqual({ width: 2048, height: 1536 })
    expect(fitSize(3024, 4032, 2048)).toEqual({ width: 1536, height: 2048 })
    expect(fitSize(6048, 8064, 2048)).toEqual({ width: 1536, height: 2048 })
    expect(fitSize(1200, 900, 2048)).toEqual({ width: 1200, height: 900 })
    expect(fitSize(10000, 2, 400)).toEqual({ width: 400, height: 1 })
  })
  it('tiêu cự thiếu hoặc vô lý thì coi như 26', () => {
    expect([13, 10, 200, 77].map(focalFrom)).toEqual([13, 10, 200, 77])
    expect([undefined, null, 0, 9, 201, NaN, '24', Infinity].map(focalFrom)).toEqual(Array(8).fill(26))
  })
  it('tiêu cự dưới 20 mới là chụp 0,5x', async () => {
    stub(3024, 4032)
    for (const [focal, wide] of [[13, true], [19, true], [20, false], [24, false]] as const) expect((await readPhoto(await withFocal(focal))).wide, String(focal)).toBe(wide)
  })
  it('đọc cỡ từ đầu file JPEG', async () => {
    for (const name of ['pho-1.jpg', 'pho-2.jpg', 'pho-3.jpg', 'quan-1.jpg']) {
      const size = jpegSize(new Uint8Array(await file(name)))!
      expect(Math.max(size.width, size.height)).toBeGreaterThan(1000)
    }
    // Có thêm mẩu EXIF ở trước vẫn đọc đúng
    expect(jpegSize(await bytes(await withFocal(24)))).toEqual(jpegSize(new Uint8Array(await file('pho-3.jpg'))))
    expect(jpegSize(new TextEncoder().encode('<!doctype html>'))).toBeNull()
    expect(jpegSize(new Uint8Array([0xff, 0xd8, 0xff]))).toBeNull()
    expect(jpegSize(new Uint8Array())).toBeNull()
  })
  it('đọc tiêu cự từ file gốc rồi mới thu nhỏ, đứng đúng chiều, nền trắng, đóng ảnh gốc', async () => {
    const { bitmap, make } = stub(3024, 4032),
      src = await withFocal(14),
      p = await readPhoto(src)
    expect(p).toMatchObject({ width: 1536, height: 2048, focal35: 14, wide: true })
    expect(p.blob.type).toBe('image/jpeg')
    expect(make).toHaveBeenCalledWith(src, { imageOrientation: 'from-image' })
    expect(steps).toEqual(['nền #fff 0 0 1536 2048', 'vẽ 0 0 1536 2048', 'đóng', 'image/jpeg 0.85 1536x2048'])
    expect(bitmap.close).toHaveBeenCalledTimes(1)
    // Trả bộ nhớ của canvas ngay, iPhone không tự dọn kịp
    expect([canvas.width, canvas.height]).toEqual([0, 0])
  })
  it('1x thì không nhắc, không có EXIF thì coi như 26', async () => {
    stub(1200, 900)
    expect(await readPhoto(await withFocal(24))).toMatchObject({ focal35: 24, wide: false, width: 1200, height: 900 })
    expect(await readPhoto(new Blob([new Uint8Array(await file('pho-1.jpg'))]))).toMatchObject({ focal35: 26, wide: false })
    expect(await readPhoto(new Blob(['không phải ảnh nhưng máy vẫn mở']))).toMatchObject({ focal35: 26 })
  })
  it('năm tấm đọc cùng lúc thì làm lần lượt, không giải mã năm tấm lớn một lượt', async () => {
    const { make, bitmap } = stub(4284, 5712)
    let open = 0,
      most = 0
    make.mockImplementation(async () => {
      most = Math.max(most, ++open)
      await new Promise((r) => setTimeout(r, 2))
      return bitmap
    })
    bitmap.close.mockImplementation(() => void open--)
    expect(await Promise.all(Array.from({ length: 5 }, () => shrink(new Blob(['x']), 1024, 0.8)))).toHaveLength(5)
    expect(most).toBe(1)
  })
  it('file hỏng thì nói phải làm gì, tấm sau vẫn đọc được', async () => {
    const { make } = stub(1200, 900)
    make.mockRejectedValueOnce(new Error('InvalidStateError'))
    await expect(readPhoto(new Blob(['hỏng']))).rejects.toThrow('Không mở được ảnh này, thử ảnh JPEG hoặc PNG')
    expect(await readPhoto(new Blob(['tốt']))).toMatchObject({ width: 1200 })
  })
})
