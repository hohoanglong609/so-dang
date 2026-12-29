// Khung file sao lưu, các hàm thuần và xuất file zip sao lưu.
import 'fake-indexeddb/auto'
import JSZip from 'jszip'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APP, backupName, backupSchema, exportBackup, groupBySize, NOT_BACKUP, PART_LIMIT, pickNewer, VERSION } from '../src/data/backup'
import { createScene, db, deleteScene, SAMPLE_ID, saveImage, setFavorite, setShots } from '../src/data/db'
import type { NewPhoto } from '../src/data/images'
import { saveSettings } from '../src/data/settings'
import type { CustomPose, SceneShot } from '../src/data/types'

const sampleBackup = () => ({
  app: APP,
  version: VERSION,
  exportedAt: '2026-12-25T08:00:00.000Z',
  part: 1,
  parts: 1,
  scenes: [
    {
      id: 'scene-1',
      title: 'Phố đèn lồng',
      people: 1,
      source: 'ai',
      photos: [
        {
          id: 'photo-1',
          width: 1650,
          height: 2200,
          focal35: 24,
          horizon: 0.5,
          file: 'images/photo-1.jpg',
          type: 'image/jpeg',
        },
      ],
      shots: [{ id: 'shot-1', photo: 0, poseId: 'dung-tay-dut-tui' }],
      createdAt: '2026-12-24T08:00:00.000Z',
      updatedAt: '2026-12-25T07:00:00.000Z',
    },
  ],
  customPoses: [
    {
      id: 'pose-1',
      basePoseId: 'dung-tay-dut-tui',
      name: 'Dáng riêng',
      createdAt: '2026-12-24T08:00:00.000Z',
      updatedAt: '2026-12-24T08:00:00.000Z',
    },
  ],
  poseStates: [
    {
      poseId: 'dung-tay-dut-tui',
      favorite: true,
      shotAt: '2026-12-25T06:00:00.000Z',
      updatedAt: '2026-12-25T06:00:00.000Z',
    },
  ],
  images: [
    {
      id: 'img-1',
      kind: 'da_chup',
      width: 1200,
      height: 1600,
      createdAt: '2026-12-25T06:00:00.000Z',
      updatedAt: '2026-12-25T06:00:00.000Z',
      file: 'images/img-1.jpg',
      type: 'image/jpeg',
      thumbFile: 'images/img-1-thumb.jpg',
      thumbType: 'image/jpeg',
    },
  ],
})

describe('hằng số và tên file sao lưu', () => {
  it('khai báo đúng giá trị mặc định', () => {
    expect(APP).toBe('so-dang')
    expect(VERSION).toBe(1)
    expect(PART_LIMIT).toBe(150 * 1024 * 1024)
    expect(NOT_BACKUP).toBe('File này không phải bản sao lưu của app.')
  })

  it('đặt tên file theo ngày trên máy và số phần', () => {
    expect(backupName(new Date(2026, 11, 5))).toBe('so-dang-2026-12-05.zip')
    expect(backupName(new Date(2026, 11, 5), 2)).toBe('so-dang-2026-12-05-2.zip')
  })
})

describe('backupSchema', () => {
  it('nhận một file mẫu đúng', () => {
    const data = sampleBackup()
    const parsed = backupSchema.safeParse(data)
    expect(parsed.success).toBe(true)
    if (parsed.success) expect(parsed.data).toEqual(data)
  })

  it('trả lỗi khi thiếu app, sai app hoặc scenes không phải mảng', () => {
    const missingApp: Record<string, unknown> = { ...sampleBackup() }
    delete missingApp.app
    expect(backupSchema.safeParse(missingApp).success).toBe(false)

    expect(backupSchema.safeParse({ ...sampleBackup(), app: 'khac' }).success).toBe(false)
    expect(backupSchema.safeParse({ ...sampleBackup(), scenes: 'khong-phai-mang' }).success).toBe(false)
  })

  it('giữ nguyên trường lạ trong cảnh để app sau không mất dữ liệu', () => {
    const data = sampleBackup()
    const withExtra = {
      ...data,
      scenes: [{ ...data.scenes[0]!, truongMoi: { a: 1, b: 'giu-nguyen' } }],
    }
    const parsed = backupSchema.parse(withExtra)
    expect((parsed.scenes[0] as Record<string, unknown>).truongMoi).toEqual({ a: 1, b: 'giu-nguyen' })
  })
})

describe('groupBySize', () => {
  const sized = (...sizes: number[]) => sizes.map((bytes, i) => ({ id: i, bytes }))

  it('xếp lần lượt, sang nhóm mới khi vượt giới hạn', () => {
    const items = sized(40, 40, 40)
    const groups = groupBySize(items, 100)
    expect(groups.map((g) => g.map((x) => x.bytes))).toEqual([[40, 40], [40]])
    expect(groups.flat()).toEqual(items)
  })

  it('món lớn hơn giới hạn đứng riêng một nhóm', () => {
    const items = sized(250, 40)
    const groups = groupBySize(items, 100)
    expect(groups.map((g) => g.map((x) => x.bytes))).toEqual([[250], [40]])
    expect(groups.flat()).toEqual(items)
  })

  it('tính trước số byte đã dùng ở nhóm đầu', () => {
    const items = sized(40, 40)
    const groups = groupBySize(items, 100, 90)
    expect(groups.map((g) => g.map((x) => x.bytes))).toEqual([[], [40, 40]])
    expect(groups.flat()).toEqual(items)
  })

  it('mảng rỗng vẫn trả về một nhóm rỗng', () => {
    expect(groupBySize([], 100)).toEqual([[]])
  })
})

describe('pickNewer', () => {
  it('không có bản trong máy thì thêm mới', () => {
    expect(pickNewer(undefined, { updatedAt: '2026-12-25T10:00:00.000Z' })).toBe('add')
  })

  it('bản vào mới hơn thì cập nhật, bằng hoặc cũ hơn thì giữ', () => {
    const local = { updatedAt: '2026-12-25T10:00:00.000Z' }
    expect(pickNewer(local, { updatedAt: '2026-12-25T10:00:01.000Z' })).toBe('update')
    expect(pickNewer(local, { updatedAt: '2026-12-25T10:00:00.000Z' })).toBe('keep')
    expect(pickNewer(local, { updatedAt: '2026-12-25T09:59:59.000Z' })).toBe('keep')
  })

  it('ngày hỏng ở bản vào thì giữ bản trong máy', () => {
    expect(pickNewer({ updatedAt: '2026-12-25T10:00:00.000Z' }, { updatedAt: 'ngay-hong' })).toBe('keep')
  })

  it('so theo thời điểm thật chứ không so chuỗi', () => {
    expect(
      pickNewer({ updatedAt: '2026-12-25T10:00:00.000Z' }, { updatedAt: '2026-12-25T17:00:00+07:00' }),
    ).toBe('keep')
  })
})

const makePhoto = (bytes: Uint8Array, type = 'image/jpeg'): NewPhoto => ({
  blob: new Blob([bytes.slice()], { type }),
  width: 1650,
  height: 2200,
  focal35: 24,
  wide: false,
})

const makeShot = (id: string, photo: number, extra: Partial<SceneShot> = {}): SceneShot => ({
  id,
  photo,
  doubtful: false,
  poseId: 'dung-tay-dut-tui',
  x: 0.45,
  y: 0.85,
  scale: 0.24,
  mirrored: false,
  side: null,
  light: 'deu',
  stand: null,
  camera: null,
  why: null,
  clean: [],
  ...extra,
})

const makeCustomPose = (id: string, coverImageId?: string): CustomPose => ({
  id,
  basePoseId: 'dung-tay-dut-tui',
  title: 'Dáng tự thêm',
  people: 1,
  posture: 'dung',
  scenes: ['moi_noi'],
  props: ['khong'],
  model: [{ who: 'Mẫu', place: 'Trước tường', legs: 'Đứng thoải mái', body: 'Nghiêng nhẹ', hands: 'Đút túi', face: 'Nhìn máy' }],
  photo: {
    framing: 'toan_than',
    orientation: 'doc',
    ratio: '4:3',
    zoom: '1x',
    tilt: 'thang',
    compose: 'giua',
    light: 'Đều',
    clean: 'Nền gọn',
    say: 'Giữ nguyên dáng',
  },
  tags: ['nhe'],
  ...(coverImageId ? { coverImageId } : {}),
  createdAt: '2026-12-24T08:00:00.000Z',
  updatedAt: '2026-12-24T09:00:00.000Z',
})

/** Đọc mã kiểu nén của mọi mục trong byte file zip (0 = STORE, 8 = DEFLATE) */
function zipCompressionMethods(buf: Uint8Array): { local: number[]; central: number[] } {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  const local: number[] = []
  const central: number[] = []
  for (let i = 0; i + 30 <= buf.length; i++) {
    const sig = view.getUint32(i, true)
    if (sig === 0x04034b50) local.push(view.getUint16(i + 8, true))
    else if (sig === 0x02014b50 && i + 46 <= buf.length) central.push(view.getUint16(i + 10, true))
  }
  return { local, central }
}

async function seedStore() {
  const p1a = new Uint8Array([10, 11, 12, 13, 14])
  const p1b = new Uint8Array([20, 21, 22, 23])
  const p2a = new Uint8Array([30, 31, 32])
  const p2b = new Uint8Array([40, 41, 42, 43, 44, 45])
  const p3a = new Uint8Array([50, 51])
  const p3b = new Uint8Array([52, 53])
  const resultBytes = new Uint8Array([60, 61, 62, 63])
  const resultThumbBytes = new Uint8Array([64, 65])
  const coverBytes = new Uint8Array([70, 71, 72])
  const coverThumbBytes = new Uint8Array([73, 74])

  const s1 = await createScene({ title: 'Cảnh 1', people: 1, photos: [makePhoto(p1a, 'image/jpeg'), makePhoto(p1b, 'image/png')] })
  const s2 = await createScene({ title: 'Cảnh 2', people: 2, photos: [makePhoto(p2a, 'image/webp'), makePhoto(p2b, 'application/octet-stream')] })
  const s3 = await createScene({ title: 'Cảnh đã xóa', people: 1, photos: [makePhoto(p3a, 'image/jpeg'), makePhoto(p3b, 'image/jpeg')] })

  const resultImageId = 'img-result-1'
  await saveImage({
    id: resultImageId,
    kind: 'da_chup',
    blob: new Blob([resultBytes], { type: 'image/webp' }),
    thumb: new Blob([resultThumbBytes], { type: 'image/jpeg' }),
    width: 1200,
    height: 1600,
    createdAt: '2026-12-25T06:00:00.000Z',
    updatedAt: '2026-12-25T06:00:00.000Z',
  })
  await setShots(s1.id, { shots: [makeShot('shot-1', 0, { resultImageId })] })

  await deleteScene(s3.id)

  await db.scenes.put({
    id: SAMPLE_ID,
    title: 'Phố tường vàng',
    people: 1,
    source: 'mau',
    photos: [{ id: 'mau-p1', blob: { bytes: new Uint8Array([99, 98, 97]).buffer, type: 'image/jpeg' }, width: 100, height: 100, focal35: 26, horizon: 0.5 }],
    shots: [],
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-20T00:00:00.000Z',
  })

  const coverImageId = 'img-cover-1'
  await saveImage({
    id: coverImageId,
    kind: 'dang_mau',
    blob: new Blob([coverBytes], { type: 'image/png' }),
    thumb: new Blob([coverThumbBytes], { type: 'image/jpeg' }),
    width: 800,
    height: 1000,
    createdAt: '2026-12-24T08:00:00.000Z',
    updatedAt: '2026-12-24T08:00:00.000Z',
  })
  await db.customPoses.put(makeCustomPose('pose-custom-1', coverImageId))
  await setFavorite('dung-tay-dut-tui', true)

  return {
    s1,
    s2,
    s3,
    bytesByScenePhoto: new Map<string, Uint8Array>([
      [`images/${s1.id}/${s1.photos[0]!.id}.jpg`, p1a],
      [`images/${s1.id}/${s1.photos[1]!.id}.png`, p1b],
      [`images/${s2.id}/${s2.photos[0]!.id}.webp`, p2a],
      [`images/${s2.id}/${s2.photos[1]!.id}.bin`, p2b],
    ]),
    storedImages: {
      resultImageId,
      resultBytes,
      resultThumbBytes,
      coverImageId,
      coverBytes,
      coverThumbBytes,
    },
  }
}

describe('exportBackup', () => {
  let kept: Map<string, string>
  let tab: Map<string, string>

  beforeEach(async () => {
    kept = new Map()
    tab = new Map()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => void kept.set(k, v),
      removeItem: (k: string) => void kept.delete(k),
    })
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => tab.get(k) ?? null,
      setItem: (k: string, v: string) => void tab.set(k, v),
      removeItem: (k: string) => void tab.delete(k),
    })
    await Promise.all(db.tables.map((t) => t.clear()))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('xuất đúng 1 file zip hợp lệ gồm 3 cảnh (2 thật, 1 đã xóa), bỏ cảnh mẫu, ảnh giống từng byte', async () => {
    const seeded = await seedStore()
    const toArraySpy = vi.spyOn(db.scenes, 'toArray')
    const cardsGetSpy = vi.spyOn(db.cards, 'get')
    const cardsToArraySpy = vi.spyOn(db.cards, 'toArray')

    const files = await exportBackup()
    expect(files).toHaveLength(1)
    const file = files[0]!
    expect(file).toBeInstanceOf(File)
    expect(file.name).toBe(backupName(new Date()))
    expect(file.type).toBe('application/zip')

    expect(toArraySpy).not.toHaveBeenCalled()
    expect(cardsGetSpy).not.toHaveBeenCalled()
    expect(cardsToArraySpy).not.toHaveBeenCalled()

    const zip = await JSZip.loadAsync(new Uint8Array(await file.arrayBuffer()))
    const dataEntry = zip.file('data.json')
    expect(dataEntry).not.toBeNull()

    const raw = JSON.parse(await dataEntry!.async('string'))
    const parsed = backupSchema.safeParse(raw)
    expect(parsed.success).toBe(true)
    if (!parsed.success) return

    const ids = parsed.data.scenes.map((s) => s.id).sort()
    expect(ids).toEqual([seeded.s1.id, seeded.s2.id, seeded.s3.id].sort())
    expect(parsed.data.scenes.some((s) => s.id === SAMPLE_ID)).toBe(false)
    expect(parsed.data.scenes.find((s) => s.id === seeded.s3.id)?.deletedAt).toBeTruthy()
    expect(parsed.data.customPoses).toHaveLength(1)
    expect(parsed.data.poseStates).toHaveLength(1)
    expect(parsed.data.images).toHaveLength(2)

    for (const [path, expected] of seeded.bytesByScenePhoto) {
      const entry = zip.file(path)
      expect(entry, `thiếu file ${path}`).not.toBeNull()
      const actual = await entry!.async('uint8array')
      expect(actual).toEqual(expected)
    }

    const { resultImageId, resultBytes, resultThumbBytes, coverImageId, coverBytes, coverThumbBytes } = seeded.storedImages
    expect(await zip.file(`images/luu/${resultImageId}.webp`)!.async('uint8array')).toEqual(resultBytes)
    expect(await zip.file(`images/luu/${resultImageId}-nho.jpg`)!.async('uint8array')).toEqual(resultThumbBytes)
    expect(await zip.file(`images/luu/${coverImageId}.png`)!.async('uint8array')).toEqual(coverBytes)
    expect(await zip.file(`images/luu/${coverImageId}-nho.jpg`)!.async('uint8array')).toEqual(coverThumbBytes)
  })

  it('không có file nào trong zip chứa khóa AI đã lưu trong cài đặt', async () => {
    const fakeKey = 'AIzaGIA-khong-that-123'
    saveSettings({ aiKey: fakeKey, aiModel: 'gemini-3.8-flash' })
    await seedStore()

    const [file] = await exportBackup()
    const zip = await JSZip.loadAsync(new Uint8Array(await file!.arrayBuffer()))
    const decoder = new TextDecoder('utf-8', { fatal: false })

    for (const [name, entry] of Object.entries(zip.files)) {
      if (entry.dir) continue
      const content = decoder.decode(await entry.async('uint8array'))
      expect(content, `phát hiện khóa trong ${name}`).not.toContain(fakeKey)
    }
  })

  it('data.json không chứa trường cards, aiKey hay aiModel', async () => {
    saveSettings({ aiKey: 'AIzaGIA-khong-that-123', aiModel: 'gemini-3.8-flash' })
    await seedStore()

    const [file] = await exportBackup()
    const zip = await JSZip.loadAsync(new Uint8Array(await file!.arrayBuffer()))
    const raw = JSON.parse(await zip.file('data.json')!.async('string')) as Record<string, unknown>

    expect('cards' in raw).toBe(false)
    expect('aiKey' in raw).toBe(false)
    expect('aiModel' in raw).toBe(false)
  })

  it('mọi file trong zip đều nén kiểu STORE', async () => {
    await seedStore()

    const [file] = await exportBackup()
    const zipBytes = new Uint8Array(await file!.arrayBuffer())
    const { local, central } = zipCompressionMethods(zipBytes)

    expect(local.length).toBeGreaterThanOrEqual(9)
    expect(central.length).toBe(local.length)
    expect(local.every((m) => m === 0)).toBe(true)
    expect(central.every((m) => m === 0)).toBe(true)
  })

  it('gọi onProgress tăng dần và kết thúc ở (tổng số cảnh, tổng số cảnh)', async () => {
    await seedStore()
    const progress = vi.fn<(done: number, total: number) => void>()

    await exportBackup(progress)

    expect(progress).toHaveBeenCalled()
    const calls = progress.mock.calls
    for (let i = 0; i < calls.length; i++) {
      expect(calls[i]![1]).toBe(3)
      if (i > 0) expect(calls[i]![0]).toBeGreaterThan(calls[i - 1]![0])
    }
    expect(calls[calls.length - 1]).toEqual([3, 3])
  })

  async function seedFiveScenes(options: { withPoses?: boolean; withResults?: boolean } = {}) {
    const size = 30 * 1024
    const scenes = []
    const resultByScene = new Map<string, { id: string; bytes: Uint8Array; thumbBytes: Uint8Array }>()

    for (let i = 0; i < 5; i++) {
      const photoBytes = new Uint8Array(size)
      photoBytes.fill(i + 1)
      const scene = await createScene({
        title: `Cảnh ${i + 1}`,
        people: 1,
        photos: [makePhoto(photoBytes, 'image/jpeg')],
      })
      if (options.withResults) {
        const resultId = `img-split-result-${i + 1}`
        const bytes = new Uint8Array(1024)
        bytes.fill(100 + i)
        const thumbBytes = new Uint8Array(256)
        thumbBytes.fill(200 + i)
        await saveImage({
          id: resultId,
          kind: 'da_chup',
          blob: new Blob([bytes], { type: 'image/jpeg' }),
          thumb: new Blob([thumbBytes], { type: 'image/jpeg' }),
          width: 1200,
          height: 1600,
          createdAt: '2026-12-25T06:00:00.000Z',
          updatedAt: '2026-12-25T06:00:00.000Z',
        })
        await setShots(scene.id, { shots: [makeShot(`shot-split-${i + 1}`, 0, { resultImageId: resultId })] })
        resultByScene.set(scene.id, { id: resultId, bytes, thumbBytes })
      }
      scenes.push(scene)
    }

    let coverImageId: string | undefined
    if (options.withPoses) {
      coverImageId = 'img-split-cover-1'
      const coverBytes = new Uint8Array(1024)
      coverBytes.fill(55)
      const coverThumbBytes = new Uint8Array(256)
      coverThumbBytes.fill(66)
      await saveImage({
        id: coverImageId,
        kind: 'dang_mau',
        blob: new Blob([coverBytes], { type: 'image/png' }),
        thumb: new Blob([coverThumbBytes], { type: 'image/jpeg' }),
        width: 800,
        height: 1000,
        createdAt: '2026-12-24T08:00:00.000Z',
        updatedAt: '2026-12-24T08:00:00.000Z',
      })
      await db.customPoses.put(makeCustomPose('pose-split-1', coverImageId))
      await setFavorite('dung-tay-dut-tui', true)
    }

    return { scenes, resultByScene, coverImageId }
  }

  async function readParts(files: File[]) {
    const parts = []
    for (const file of files) {
      const zip = await JSZip.loadAsync(new Uint8Array(await file.arrayBuffer()))
      const data = backupSchema.parse(JSON.parse(await zip.file('data.json')!.async('string')))
      parts.push({ file, zip, data })
    }
    return parts
  }

  it('chia kho 5 cảnh (~30 KB/cảnh) theo giới hạn 70_000 thành nhiều file đánh số đúng thứ tự', async () => {
    await seedFiveScenes()
    const today = new Date()

    const files = await exportBackup(undefined, 70_000)

    expect(files.length).toBeGreaterThanOrEqual(2)
    expect(files.map((f) => f.name)).toEqual(files.map((_, i) => backupName(today, i + 1)))

    const parts = await readParts(files)
    parts.forEach((p, i) => {
      expect(p.data.part).toBe(i + 1)
      expect(p.data.parts).toBe(files.length)
    })
  })

  it('gộp mọi file lại: mỗi cảnh xuất hiện đúng một lần và đủ ảnh gốc cùng file với cảnh', async () => {
    const { scenes } = await seedFiveScenes()

    const files = await exportBackup(undefined, 70_000)
    expect(files.length).toBeGreaterThanOrEqual(2)

    const parts = await readParts(files)
    const seenIds: string[] = []
    for (const { zip, data } of parts) {
      for (const scene of data.scenes) {
        seenIds.push(scene.id)
        for (const photo of scene.photos) {
          expect(zip.file(photo.file), `ảnh ${photo.file} phải nằm cùng file với cảnh ${scene.id}`).not.toBeNull()
        }
      }
    }

    expect(seenIds.sort()).toEqual(scenes.map((s) => s.id).sort())
    expect(new Set(seenIds).size).toBe(scenes.length)
  })

  it('dáng riêng, trạng thái dáng và ảnh bìa dáng chỉ nằm ở file 1', async () => {
    const { coverImageId } = await seedFiveScenes({ withPoses: true })

    const files = await exportBackup(undefined, 70_000)
    expect(files.length).toBeGreaterThanOrEqual(2)

    const parts = await readParts(files)
    const first = parts[0]!
    expect(first.data.customPoses).toHaveLength(1)
    expect(first.data.poseStates).toHaveLength(1)
    expect(first.data.images.some((img) => img.id === coverImageId)).toBe(true)
    const coverEntry = first.data.images.find((img) => img.id === coverImageId)!
    expect(first.zip.file(coverEntry.file)).not.toBeNull()
    expect(first.zip.file(coverEntry.thumbFile)).not.toBeNull()

    for (const rest of parts.slice(1)) {
      expect(rest.data.customPoses).toEqual([])
      expect(rest.data.poseStates).toEqual([])
      expect(rest.data.images.some((img) => img.id === coverImageId)).toBe(false)
      expect(rest.zip.file(`images/luu/${coverImageId}.png`)).toBeNull()
      expect(rest.zip.file(`images/luu/${coverImageId}-nho.jpg`)).toBeNull()
    }
  })

  it('ảnh đã chụp của một cảnh nằm cùng file với cảnh đó', async () => {
    const { resultByScene } = await seedFiveScenes({ withResults: true })

    const files = await exportBackup(undefined, 70_000)
    expect(files.length).toBeGreaterThanOrEqual(2)

    const parts = await readParts(files)
    const seenResultIds = new Set<string>()
    for (const { zip, data } of parts) {
      for (const scene of data.scenes) {
        const expected = resultByScene.get(scene.id)!
        seenResultIds.add(expected.id)
        const meta = data.images.find((img) => img.id === expected.id)
        expect(meta, `thiếu metadata ảnh đã chụp ${expected.id} trong file chứa cảnh ${scene.id}`).toBeDefined()
        expect(await zip.file(meta!.file)!.async('uint8array')).toEqual(expected.bytes)
        expect(await zip.file(meta!.thumbFile)!.async('uint8array')).toEqual(expected.thumbBytes)
      }
      for (const other of parts) {
        if (other === parts[data.part - 1]) continue
        for (const scene of data.scenes) {
          const expected = resultByScene.get(scene.id)!
          expect(other.data.images.some((img) => img.id === expected.id)).toBe(false)
        }
      }
    }

    expect(seenResultIds.size).toBe(resultByScene.size)
  })

  it('kho chỉ có một cảnh lớn hơn giới hạn vẫn ra 1 file và tên không có -1', async () => {
    const bigBytes = new Uint8Array(100 * 1024)
    bigBytes.fill(9)
    await createScene({ title: 'Cảnh lớn', people: 1, photos: [makePhoto(bigBytes, 'image/jpeg')] })
    const today = new Date()

    const files = await exportBackup(undefined, 70_000)

    expect(files).toHaveLength(1)
    expect(files[0]!.name).toBe(backupName(today))
    expect(files[0]!.name).not.toContain('-1.zip')
    const [part] = await readParts(files)
    expect(part!.data.part).toBe(1)
    expect(part!.data.parts).toBe(1)
  })

  it('chỉ một file thì tên không có số phần', async () => {
    await seedStore()
    const today = new Date()

    const files = await exportBackup(undefined, 1024 * 1024)

    expect(files).toHaveLength(1)
    expect(files[0]!.name).toBe(backupName(today))
    expect(files[0]!.name).toMatch(/^so-dang-\d{4}-\d{2}-\d{2}\.zip$/)
  })
})
