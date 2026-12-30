// Khung file sao lưu, các hàm thuần và xuất file zip sao lưu.
import { shouldRemind } from '../src/app/backup-reminder'
import 'fake-indexeddb/auto'
import { readFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { markPoseShot, updateShot } from '../src/data/db'
import { applyPoseEdit, applyShotEdit, editPose, editShot, moveSpot, type OverviewPhoto } from '../src/ve'
import JSZip from 'jszip'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APP, backupName, backupSchema, exportBackup, fullMessage, groupBySize, importBackup, isQuotaError, NOT_BACKUP, PART_LIMIT, pickNewer, readBackup, toStored, VERSION, writePoses, writeScene, type StoredImageRow } from '../src/data/backup'
import { createScene, db, deleteScene, getImage, getScene, poseStates, recentScenes, SAMPLE_ID, saveImage, saveResult, setFavorite, setShots } from '../src/data/db'
import { toBytes, type NewPhoto } from '../src/data/images'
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

describe('readBackup', () => {
  beforeEach(async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
  })

  const makeZipBlob = async (build: (zip: JSZip) => void): Promise<Blob> => {
    const zip = new JSZip()
    build(zip)
    const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'STORE' })
    return new Blob([new Uint8Array(bytes)], { type: 'application/zip' })
  }

  const blobBytes = async (blob: Blob): Promise<Uint8Array> => new Uint8Array(await blob.arrayBuffer())

  const makeBackupZip = async (mutate: (data: Record<string, unknown>, zip: JSZip) => void): Promise<Blob> => {
    const [file] = await exportBackup()
    const zip = await JSZip.loadAsync(new Uint8Array(await file!.arrayBuffer()))
    const data = JSON.parse(await zip.file('data.json')!.async('string')) as Record<string, unknown>
    mutate(data, zip)
    zip.file('data.json', JSON.stringify(data), { compression: 'STORE' })
    const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'STORE' })
    return new Blob([new Uint8Array(bytes)], { type: 'application/zip' })
  }

  it('file không phải zip trả NOT_BACKUP', async () => {
    const result = await readBackup(new Blob(['xin chao'], { type: 'text/plain' }))
    expect(result).toEqual({ ok: false, reason: NOT_BACKUP })
  })

  it('zip thiếu data.json, hỏng JSON, sai app hoặc version khác 1 đều trả NOT_BACKUP', async () => {
    const noData = await makeZipBlob((zip) => {
      zip.file('khac.txt', 'xin chao')
    })
    expect(await readBackup(noData)).toEqual({ ok: false, reason: NOT_BACKUP })

    const badJson = await makeZipBlob((zip) => {
      zip.file('data.json', '{khong-phai-json')
    })
    expect(await readBackup(badJson)).toEqual({ ok: false, reason: NOT_BACKUP })

    const wrongApp = await makeZipBlob((zip) => {
      zip.file('data.json', JSON.stringify({ ...sampleBackup(), app: 'app-khac' }))
    })
    expect(await readBackup(wrongApp)).toEqual({ ok: false, reason: NOT_BACKUP })

    const wrongVersion = await makeZipBlob((zip) => {
      zip.file('data.json', JSON.stringify({ ...sampleBackup(), version: 2 }))
    })
    expect(await readBackup(wrongVersion)).toEqual({ ok: false, reason: NOT_BACKUP })
  })

  it('file do exportBackup tạo ra đọc lại ok, đủ cảnh và ảnh thành Blob đúng byte', async () => {
    const seeded = await seedStore()
    const [file] = await exportBackup()

    const result = await readBackup(file!)
    expect(result.ok).toBe(true)
    if (!result.ok) return

    const ids = result.data.scenes.map((s) => s.id).sort()
    expect(ids).toEqual([seeded.s1.id, seeded.s2.id, seeded.s3.id].sort())

    const s1 = result.data.scenes.find((s) => s.id === seeded.s1.id)!
    const s2 = result.data.scenes.find((s) => s.id === seeded.s2.id)!
    const s3 = result.data.scenes.find((s) => s.id === seeded.s3.id)!
    expect(s3.deletedAt).toBeTruthy()

    const expectedByScenePhoto = new Map<string, Uint8Array>()
    for (const [path, bytes] of seeded.bytesByScenePhoto) {
      const fileName = path.split('/').pop()!
      const photoId = fileName.slice(0, fileName.lastIndexOf('.'))
      expectedByScenePhoto.set(photoId, bytes)
    }

    for (const photo of [...s1.photos, ...s2.photos]) {
      expect(photo.blob).toBeInstanceOf(Blob)
      expect(await blobBytes(photo.blob)).toEqual(expectedByScenePhoto.get(photo.id))
    }

    expect(result.data.images).toHaveLength(2)
    const resImg = result.data.images.find((i) => i.id === seeded.storedImages.resultImageId)!
    expect(resImg.blob).toBeInstanceOf(Blob)
    expect(resImg.thumb).toBeInstanceOf(Blob)
    expect(await blobBytes(resImg.blob)).toEqual(seeded.storedImages.resultBytes)
    expect(await blobBytes(resImg.thumb)).toEqual(seeded.storedImages.resultThumbBytes)

    const coverImg = result.data.images.find((i) => i.id === seeded.storedImages.coverImageId)!
    expect(coverImg.blob).toBeInstanceOf(Blob)
    expect(coverImg.thumb).toBeInstanceOf(Blob)
    expect(await blobBytes(coverImg.blob)).toEqual(seeded.storedImages.coverBytes)
    expect(await blobBytes(coverImg.thumb)).toEqual(seeded.storedImages.coverThumbBytes)
  })

  it('xóa một ảnh trong zip thì cảnh vẫn có, ảnh thiếu thành Blob rỗng image/jpeg, ảnh khác còn nguyên', async () => {
    const seeded = await seedStore()
    const missingPath = `images/${seeded.s1.id}/${seeded.s1.photos[0]!.id}.jpg`
    const brokenZip = await makeBackupZip((_data, zip) => {
      zip.remove(missingPath)
    })

    const result = await readBackup(brokenZip)
    expect(result.ok).toBe(true)
    if (!result.ok) return

    const s1 = result.data.scenes.find((s) => s.id === seeded.s1.id)
    expect(s1).toBeDefined()
    expect(s1!.photos).toHaveLength(2)

    const missingPhoto = s1!.photos.find((p) => p.id === seeded.s1.photos[0]!.id)!
    expect(missingPhoto.blob).toBeInstanceOf(Blob)
    expect(missingPhoto.blob.size).toBe(0)
    expect(missingPhoto.blob.type).toBe('image/jpeg')

    const intactPhoto = s1!.photos.find((p) => p.id === seeded.s1.photos[1]!.id)!
    const intactPath = `images/${seeded.s1.id}/${seeded.s1.photos[1]!.id}.png`
    expect(await blobBytes(intactPhoto.blob)).toEqual(seeded.bytesByScenePhoto.get(intactPath))
  })

  it('chỗ có edit.figure hỏng thì bỏ edit, giữ trường khác, giữ edit null và chỗ khác không đổi', async () => {
    const seeded = await seedStore()
    const badShot = makeShot('shot-bad-edit', 0, {
      x: 0.33,
      y: 0.77,
      stand: 'Cạnh cột',
      edit: {
        basePoseId: 'dung-tay-dut-tui',
        figure: { nguoi: 'hong' },
        model: [],
      },
    })
    const nullShot = makeShot('shot-null-edit', 0, { edit: null })
    const cleanShot = makeShot('shot-clean', 1, { stand: 'Giữa sân' })
    await setShots(seeded.s1.id, { shots: [badShot, nullShot, cleanShot] })

    const [file] = await exportBackup()
    const result = await readBackup(file!)
    expect(result.ok).toBe(true)
    if (!result.ok) return

    const s1 = result.data.scenes.find((s) => s.id === seeded.s1.id)!
    const shots = s1.shots as Record<string, unknown>[]
    const readBad = shots.find((s) => s.id === 'shot-bad-edit')!
    expect(readBad.edit).toBeUndefined()
    expect('edit' in readBad).toBe(false)
    const { edit: _dropped, ...expectedBadRest } = badShot
    expect(readBad).toEqual(expectedBadRest)

    const readNull = shots.find((s) => s.id === 'shot-null-edit')!
    expect(readNull.edit).toBeNull()
    expect(readNull).toEqual(nullShot)

    const readClean = shots.find((s) => s.id === 'shot-clean')!
    expect(readClean).toEqual(cleanShot)
  })

  it('dáng riêng có figure hỏng thì giữ dáng, bỏ figure', async () => {
    await seedStore()
    const modified = await makeBackupZip((data) => {
      const poses = data.customPoses as Record<string, unknown>[]
      poses[0] = { ...poses[0]!, figure: { nguoi: 'hong' } }
    })

    const result = await readBackup(modified)
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.data.customPoses).toHaveLength(1)
    const pose = result.data.customPoses[0] as Record<string, unknown>
    expect(pose.id).toBe('pose-custom-1')
    expect(pose.basePoseId).toBe('dung-tay-dut-tui')
    expect(pose.title).toBe('Dáng tự thêm')
    expect(pose.figure).toBeUndefined()
    expect('figure' in pose).toBe(false)
  })

  it('cảnh mẫu trong file (mã mau) bị bỏ', async () => {
    const seeded = await seedStore()
    const withSample = await makeBackupZip((data, zip) => {
      const sampleBytes = new Uint8Array([99, 98, 97])
      zip.file('images/mau/mau-p1.jpg', sampleBytes, { compression: 'STORE' })
      const scenes = data.scenes as Record<string, unknown>[]
      scenes.push({
        id: SAMPLE_ID,
        title: 'Phố tường vàng',
        people: 1,
        source: 'mau',
        photos: [
          {
            id: 'mau-p1',
            width: 100,
            height: 100,
            focal35: 26,
            horizon: 0.5,
            file: 'images/mau/mau-p1.jpg',
            type: 'image/jpeg',
          },
        ],
        shots: [],
        createdAt: '2026-12-20T00:00:00.000Z',
        updatedAt: '2026-12-20T00:00:00.000Z',
      })
    })

    const result = await readBackup(withSample)
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.data.scenes.some((s) => s.id === SAMPLE_ID)).toBe(false)
    expect(result.data.scenes.map((s) => s.id).sort()).toEqual([seeded.s1.id, seeded.s2.id, seeded.s3.id].sort())
  })

  it('đọc file sao lưu không ghi gì vào kho db', async () => {
    await seedStore()
    const [validFile] = await exportBackup()
    const missingImgZip = await makeBackupZip((_data, zip) => {
      const path = Object.keys(zip.files).find((k) => k.startsWith('images/') && !zip.files[k]!.dir)!
      zip.remove(path)
    })

    await db.scenes.clear()
    await db.images.clear()
    const beforeScenes = await db.scenes.count()
    const beforeImages = await db.images.count()

    expect((await readBackup(new Blob(['xin chao']))).ok).toBe(false)
    expect((await readBackup(validFile!)).ok).toBe(true)
    expect((await readBackup(missingImgZip)).ok).toBe(true)

    expect(await db.scenes.count()).toBe(beforeScenes)
    expect(await db.images.count()).toBe(beforeImages)
  })
})

describe('toStored', () => {
  beforeEach(async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
  })

  const blobBytes = async (blob: Blob): Promise<Uint8Array> => new Uint8Array(await blob.arrayBuffer())

  const stripImages = <
    T extends {
      scenes: { photos: { blob: unknown; [x: string]: unknown }[]; [x: string]: unknown }[]
      images: { blob: unknown; thumb: unknown; [x: string]: unknown }[]
      [x: string]: unknown
    },
  >(
    data: T,
  ) => ({
    ...data,
    scenes: data.scenes.map((scene) => ({
      ...scene,
      photos: scene.photos.map(({ blob: _blob, ...rest }) => rest),
    })),
    images: data.images.map(({ blob: _blob, thumb: _thumb, ...rest }) => rest),
  })

  it('mỗi ảnh gốc đổi sang bytes y hệt byte của Blob cũ và giữ nguyên type (jpeg và png)', async () => {
    const seeded = await seedStore()
    const [file] = await exportBackup()
    const read = await readBackup(file!)
    expect(read.ok).toBe(true)
    if (!read.ok) return

    const s1 = read.data.scenes.find((s) => s.id === seeded.s1.id)!
    const expected = new Map<string, { bytes: Uint8Array; type: string }>()
    for (const scene of read.data.scenes) {
      for (const photo of scene.photos) {
        expected.set(photo.id, { bytes: await blobBytes(photo.blob), type: photo.blob.type })
      }
    }
    expect(s1.photos.map((p) => p.blob.type).sort()).toEqual(['image/jpeg', 'image/png'])

    const stored = await toStored(read.data)

    for (const scene of stored.scenes) {
      for (const photo of scene.photos) {
        const exp = expected.get(photo.id)!
        expect(photo.blob.bytes).toBeInstanceOf(ArrayBuffer)
        expect(new Uint8Array(photo.blob.bytes)).toEqual(exp.bytes)
        expect(photo.blob.type).toBe(exp.type)
      }
    }
  })

  it('ảnh lưu riêng: cả blob và thumb đều đổi sang bytes y hệt và giữ nguyên type', async () => {
    await seedStore()
    const [file] = await exportBackup()
    const read = await readBackup(file!)
    expect(read.ok).toBe(true)
    if (!read.ok) return

    const expected = new Map<string, { blobBytes: Uint8Array; blobType: string; thumbBytes: Uint8Array; thumbType: string }>()
    for (const img of read.data.images) {
      expected.set(img.id, {
        blobBytes: await blobBytes(img.blob),
        blobType: img.blob.type,
        thumbBytes: await blobBytes(img.thumb),
        thumbType: img.thumb.type,
      })
    }
    expect(expected.size).toBe(2)

    const stored = await toStored(read.data)

    expect(stored.images).toHaveLength(2)
    for (const img of stored.images) {
      const exp = expected.get(img.id)!
      expect(img.blob.bytes).toBeInstanceOf(ArrayBuffer)
      expect(new Uint8Array(img.blob.bytes)).toEqual(exp.blobBytes)
      expect(img.blob.type).toBe(exp.blobType)
      expect(img.thumb.bytes).toBeInstanceOf(ArrayBuffer)
      expect(new Uint8Array(img.thumb.bytes)).toEqual(exp.thumbBytes)
      expect(img.thumb.type).toBe(exp.thumbType)
    }
  })

  it('Blob rỗng (ảnh thiếu ở việc 4) ra bytes 0 byte, type image/jpeg', async () => {
    const seeded = await seedStore()
    const [file] = await exportBackup()
    const zip = await JSZip.loadAsync(new Uint8Array(await file!.arrayBuffer()))
    const missingId = seeded.s1.photos[0]!.id
    zip.remove(`images/${seeded.s1.id}/${missingId}.jpg`)
    const brokenZip = new Blob([new Uint8Array(await zip.generateAsync({ type: 'uint8array', compression: 'STORE' }))], {
      type: 'application/zip',
    })

    const read = await readBackup(brokenZip)
    expect(read.ok).toBe(true)
    if (!read.ok) return

    const readMissing = read.data.scenes.find((s) => s.id === seeded.s1.id)!.photos.find((p) => p.id === missingId)!
    expect(readMissing.blob.size).toBe(0)
    expect(readMissing.blob.type).toBe('image/jpeg')

    const stored = await toStored(read.data)
    const storedMissing = stored.scenes.find((s) => s.id === seeded.s1.id)!.photos.find((p) => p.id === missingId)!
    expect(storedMissing.blob.bytes).toBeInstanceOf(ArrayBuffer)
    expect(storedMissing.blob.bytes.byteLength).toBe(0)
    expect(storedMissing.blob.type).toBe('image/jpeg')
  })

  it('các trường khác của cảnh, chỗ, dáng và ảnh giữ nguyên', async () => {
    await seedStore()
    const [file] = await exportBackup()
    const zip = await JSZip.loadAsync(new Uint8Array(await file!.arrayBuffer()))
    const raw = JSON.parse(await zip.file('data.json')!.async('string')) as Record<string, unknown>
    const scenes = raw.scenes as Record<string, unknown>[]
    scenes[0] = { ...scenes[0]!, truongLa: { ghiChu: 'giu-nguyen' } }
    const images = raw.images as Record<string, unknown>[]
    images[0] = { ...images[0]!, truongAnhLa: 42 }
    zip.file('data.json', JSON.stringify(raw), { compression: 'STORE' })
    const mutatedZip = new Blob([new Uint8Array(await zip.generateAsync({ type: 'uint8array', compression: 'STORE' }))], {
      type: 'application/zip',
    })

    const read = await readBackup(mutatedZip)
    expect(read.ok).toBe(true)
    if (!read.ok) return

    const stored = await toStored(read.data)

    expect(stripImages(stored as unknown as Parameters<typeof stripImages>[0])).toEqual(
      stripImages(read.data as unknown as Parameters<typeof stripImages>[0]),
    )
  })

  it('không đổi kho: đếm từng bảng trước và sau bằng nhau', async () => {
    await seedStore()
    const [file] = await exportBackup()
    const read = await readBackup(file!)
    expect(read.ok).toBe(true)
    if (!read.ok) return

    const countAll = async () =>
      Object.fromEntries(await Promise.all(db.tables.map(async (t) => [t.name, await t.count()])))

    const before = await countAll()
    expect(before.scenes).toBeGreaterThan(0)
    expect(before.images).toBeGreaterThan(0)

    await toStored(read.data)

    const after = await countAll()
    expect(after).toEqual(before)
  })
})

interface MakeStoredOptions {
  id?: string
  title?: string
  people?: 1 | 2 | 3
  note?: string
  photos?: { bytes: Uint8Array; type?: string; focal35?: number }[]
  shots?: SceneShot[]
  result?: { shotId: string; bytes: Uint8Array; thumbBytes: Uint8Array; type?: string; thumbType?: string; width?: number; height?: number }
  updatedAt?: string
}

async function makeStored(options: MakeStoredOptions = {}) {
  const photos = options.photos ?? [
    { bytes: new Uint8Array([1, 2, 3, 4]), type: 'image/jpeg' },
    { bytes: new Uint8Array([5, 6, 7, 8, 9]), type: 'image/png' },
  ]
  const created = await createScene({
    ...(options.id ? { id: options.id } : {}),
    title: options.title ?? 'Cảnh sao lưu',
    people: options.people ?? 1,
    ...(options.note ? { note: options.note } : {}),
    photos: photos.map((p) => ({ ...makePhoto(p.bytes, p.type ?? 'image/jpeg'), ...(p.focal35 ? { focal35: p.focal35 } : {}) })),
  })
  if (options.shots) {
    await setShots(created.id, { shots: options.shots })
  }
  let resultImageId: string | undefined
  if (options.result) {
    resultImageId = await saveResult(created.id, options.result.shotId, {
      blob: new Blob([options.result.bytes.slice()], { type: options.result.type ?? 'image/jpeg' }),
      thumb: new Blob([options.result.thumbBytes.slice()], { type: options.result.thumbType ?? 'image/jpeg' }),
      width: options.result.width ?? 1200,
      height: options.result.height ?? 1600,
    })
  }
  if (options.updatedAt) {
    await db.scenes.update(created.id, { updatedAt: options.updatedAt })
  }

  const originalScene = (await getScene(created.id))!
  const originalImage = resultImageId ? (await getImage(resultImageId))! : undefined

  const [file] = await exportBackup()
  const read = await readBackup(file!)
  expect(read.ok).toBe(true)
  if (!read.ok) throw new Error(read.reason)
  const stored = await toStored(read.data)

  await Promise.all(db.tables.map((t) => t.clear()))

  const scene = stored.scenes.find((s) => s.id === created.id)!
  const results = stored.images.filter((img) => img.id === resultImageId)
  return {
    stored,
    scene,
    results,
    originalScene,
    originalImage,
    photoBytes: photos.map((p) => p.bytes),
    resultImageId,
  }
}

describe('writeScene', () => {
  beforeEach(async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
  })

  it('kho rỗng, ghi một cảnh 2 ảnh trả add; getScene đúng mọi trường và toBytes y hệt bản gốc', async () => {
    const made = await makeStored({
      title: 'Sân thượng chiều',
      people: 2,
      note: 'Gió nhẹ',
      photos: [
        { bytes: new Uint8Array([10, 20, 30, 40]), type: 'image/jpeg', focal35: 26 },
        { bytes: new Uint8Array([50, 60, 70, 80, 90]), type: 'image/png', focal35: 24 },
      ],
      shots: [makeShot('shot-1', 0, { stand: 'Gần lan can' })],
    })

    const choice = await writeScene(made.scene, made.results)
    expect(choice).toBe('add')

    const actual = await getScene(made.scene.id)
    expect(actual).toBeDefined()
    const withoutBlobs = (s: NonNullable<typeof actual>) => ({
      ...s,
      photos: s.photos.map(({ blob: _blob, ...rest }) => rest),
    })
    expect(withoutBlobs(actual!)).toEqual(withoutBlobs(made.originalScene))
    expect(actual!.photos).toHaveLength(2)
    for (let i = 0; i < 2; i++) {
      expect(new Uint8Array(await toBytes(actual!.photos[i]!.blob))).toEqual(made.photoBytes[i])
      expect(actual!.photos[i]!.blob.type).toBe(made.originalScene.photos[i]!.blob.type)
    }
  })

  it('cảnh có ảnh đã chụp: getImage(mã ảnh) ra đúng byte và kind da_chup', async () => {
    const resultBytes = new Uint8Array([11, 22, 33, 44, 55])
    const thumbBytes = new Uint8Array([66, 77, 88])
    const made = await makeStored({
      shots: [makeShot('shot-res', 0)],
      result: {
        shotId: 'shot-res',
        bytes: resultBytes,
        thumbBytes,
        type: 'image/webp',
        thumbType: 'image/jpeg',
        width: 1080,
        height: 1440,
      },
    })

    expect(await writeScene(made.scene, made.results)).toBe('add')

    const img = await getImage(made.resultImageId!)
    expect(img).toBeDefined()
    expect(img!.kind).toBe('da_chup')
    expect(img!.width).toBe(1080)
    expect(img!.height).toBe(1440)
    expect(img!.createdAt).toBe(made.originalImage!.createdAt)
    expect(img!.updatedAt).toBe(made.originalImage!.updatedAt)
    expect(new Uint8Array(await toBytes(img!.blob))).toEqual(resultBytes)
    expect(img!.blob.type).toBe('image/webp')
    expect(new Uint8Array(await toBytes(img!.thumb))).toEqual(thumbBytes)
    expect(img!.thumb.type).toBe('image/jpeg')
  })

  it('recentScenes() có cảnh đó với đúng tên, số ảnh, số chỗ, số chỗ đã chụp vì dòng cards đã bị xóa', async () => {
    const made = await makeStored({
      title: 'Hẻm hoa giấy',
      photos: [
        { bytes: new Uint8Array([1, 3, 5]), type: 'image/jpeg' },
        { bytes: new Uint8Array([2, 4, 6]), type: 'image/jpeg' },
      ],
      shots: [makeShot('shot-1', 0), makeShot('shot-2', 1)],
      result: {
        shotId: 'shot-1',
        bytes: new Uint8Array([9, 8, 7]),
        thumbBytes: new Uint8Array([6, 5]),
      },
    })
    // Dòng cũ lệch để chắc chắn writeScene có xóa dòng cards thay vì bỏ qua
    await db.cards.put({ id: made.scene.id, title: 'Cũ', photos: 99, total: 99, done: 99, deleted: false })

    expect(await writeScene(made.scene, made.results)).toBe('add')
    expect(await db.cards.get(made.scene.id)).toBeUndefined()

    const list = await recentScenes()
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({
      id: made.scene.id,
      title: 'Hẻm hoa giấy',
      photos: 2,
      total: 2,
      done: 1,
      createdAt: made.scene.createdAt,
    })
  })

  it('updatedAt trong kho bằng đúng updatedAt trong file', async () => {
    const oldTime = '2025-01-02T03:04:05.678Z'
    const made = await makeStored({ updatedAt: oldTime })
    expect(made.scene.updatedAt).toBe(oldTime)

    expect(await writeScene(made.scene, made.results)).toBe('add')

    const actual = await getScene(made.scene.id)
    expect(actual?.updatedAt).toBe(oldTime)
  })

  it('cảnh đã có trong máy trả keep và giữ nguyên kho (cả byte ảnh)', async () => {
    const incomingResultBytes = new Uint8Array([201, 202, 203])
    const incoming = await makeStored({
      id: 'same-scene-id',
      title: 'Bản từ file mới hơn',
      photos: [
        { bytes: new Uint8Array([101, 102, 103]), type: 'image/jpeg' },
        { bytes: new Uint8Array([104, 105, 106]), type: 'image/png' },
      ],
      shots: [makeShot('shot-incoming', 0)],
      result: {
        shotId: 'shot-incoming',
        bytes: incomingResultBytes,
        thumbBytes: new Uint8Array([204, 205]),
      },
      updatedAt: '2026-12-30T10:00:00.000Z',
    })

    const localPhoto0 = new Uint8Array([11, 12, 13, 14])
    const localPhoto1 = new Uint8Array([15, 16, 17, 18])
    const localResultBytes = new Uint8Array([21, 22, 23, 24])
    const localThumbBytes = new Uint8Array([25, 26])
    const localCreated = await createScene({
      id: 'same-scene-id',
      title: 'Bản trong máy',
      people: 1,
      photos: [makePhoto(localPhoto0, 'image/jpeg'), makePhoto(localPhoto1, 'image/webp')],
    })
    await setShots(localCreated.id, { shots: [makeShot('shot-local', 0)] })
    const localResultId = await saveResult(localCreated.id, 'shot-local', {
      blob: new Blob([localResultBytes], { type: 'image/jpeg' }),
      thumb: new Blob([localThumbBytes], { type: 'image/jpeg' }),
      width: 900,
      height: 1200,
    })
    await db.scenes.update(localCreated.id, { updatedAt: '2026-12-30T12:00:00.000Z' })

    const beforeScene = (await getScene(localCreated.id))!
    const beforeImage = (await getImage(localResultId))!
    const beforeCard = await db.cards.get(localCreated.id)

    const choice = await writeScene(incoming.scene, incoming.results)
    expect(choice).toBe('keep')

    expect(await db.scenes.count()).toBe(1)
    expect(await db.images.count()).toBe(1)
    expect(await db.images.get(incoming.resultImageId!)).toBeUndefined()
    expect(await db.cards.get(localCreated.id)).toEqual(beforeCard)

    const afterScene = (await getScene(localCreated.id))!
    const withoutBlobs = (s: NonNullable<typeof afterScene>) => ({
      ...s,
      photos: s.photos.map(({ blob: _blob, ...rest }) => rest),
    })
    expect(withoutBlobs(afterScene)).toEqual(withoutBlobs(beforeScene))
    expect(new Uint8Array(await toBytes(afterScene.photos[0]!.blob))).toEqual(localPhoto0)
    expect(new Uint8Array(await toBytes(afterScene.photos[1]!.blob))).toEqual(localPhoto1)

    const afterImage = (await getImage(localResultId))!
    expect(afterImage.updatedAt).toBe(beforeImage.updatedAt)
    expect(new Uint8Array(await toBytes(afterImage.blob))).toEqual(localResultBytes)
    expect(new Uint8Array(await toBytes(afterImage.thumb))).toEqual(localThumbBytes)
  })

  it('máy có A lúc 10:00, file có A lúc 11:00 (đổi tên khác): trả update, getScene ra tên và ảnh trong file', async () => {
    const incomingPhoto0 = new Uint8Array([201, 202, 203])
    const incomingPhoto1 = new Uint8Array([204, 205])
    const incomingResultBytes = new Uint8Array([211, 212, 213])
    const incomingThumbBytes = new Uint8Array([214, 215])
    const incoming = await makeStored({
      id: 'merge-update-id',
      title: 'Tên mới trong file',
      photos: [
        { bytes: incomingPhoto0, type: 'image/jpeg' },
        { bytes: incomingPhoto1, type: 'image/png' },
      ],
      shots: [makeShot('shot-new', 0, { stand: 'Chỗ mới' })],
      result: {
        shotId: 'shot-new',
        bytes: incomingResultBytes,
        thumbBytes: incomingThumbBytes,
        type: 'image/webp',
        thumbType: 'image/jpeg',
      },
      updatedAt: '2026-12-30T11:00:00.000Z',
    })

    const localCreated = await createScene({
      id: 'merge-update-id',
      title: 'Tên cũ trong máy',
      people: 1,
      photos: [makePhoto(new Uint8Array([11, 12, 13]), 'image/jpeg')],
    })
    await setShots(localCreated.id, { shots: [makeShot('shot-old', 0, { stand: 'Chỗ cũ' })] })
    await db.scenes.update(localCreated.id, { updatedAt: '2026-12-30T10:00:00.000Z' })

    const choice = await writeScene(incoming.scene, incoming.results)
    expect(choice).toBe('update')

    const actual = await getScene('merge-update-id')
    expect(actual).toBeDefined()
    expect(actual!.title).toBe('Tên mới trong file')
    expect(actual!.updatedAt).toBe('2026-12-30T11:00:00.000Z')
    expect(actual!.shots).toEqual(incoming.originalScene.shots)
    expect(actual!.photos).toHaveLength(2)
    expect(new Uint8Array(await toBytes(actual!.photos[0]!.blob))).toEqual(incomingPhoto0)
    expect(actual!.photos[0]!.blob.type).toBe('image/jpeg')
    expect(new Uint8Array(await toBytes(actual!.photos[1]!.blob))).toEqual(incomingPhoto1)
    expect(actual!.photos[1]!.blob.type).toBe('image/png')

    const actualImg = await getImage(incoming.resultImageId!)
    expect(actualImg).toBeDefined()
    expect(new Uint8Array(await toBytes(actualImg!.blob))).toEqual(incomingResultBytes)
    expect(actualImg!.blob.type).toBe('image/webp')
    expect(new Uint8Array(await toBytes(actualImg!.thumb))).toEqual(incomingThumbBytes)
    expect(actualImg!.thumb.type).toBe('image/jpeg')
  })

  it('máy có A lúc 12:00, file có A lúc 11:00: trả keep, tên, chỗ, byte ảnh trong máy không đổi', async () => {
    const incoming = await makeStored({
      id: 'merge-older-id',
      title: 'Tên cũ hơn trong file',
      photos: [{ bytes: new Uint8Array([201, 202]), type: 'image/jpeg' }],
      shots: [makeShot('shot-file', 0, { stand: 'Chỗ trong file' })],
      result: {
        shotId: 'shot-file',
        bytes: new Uint8Array([211, 212]),
        thumbBytes: new Uint8Array([213, 214]),
      },
      updatedAt: '2026-12-30T11:00:00.000Z',
    })

    const localPhoto0 = new Uint8Array([11, 12, 13])
    const localPhoto1 = new Uint8Array([14, 15])
    const localResultBytes = new Uint8Array([21, 22, 23])
    const localThumbBytes = new Uint8Array([24, 25])
    const localCreated = await createScene({
      id: 'merge-older-id',
      title: 'Tên mới trong máy',
      people: 1,
      photos: [makePhoto(localPhoto0, 'image/jpeg'), makePhoto(localPhoto1, 'image/png')],
    })
    const localShots = [makeShot('shot-local', 0, { stand: 'Bậc thềm' })]
    await setShots(localCreated.id, { shots: localShots })
    const localResultId = await saveResult(localCreated.id, 'shot-local', {
      blob: new Blob([localResultBytes], { type: 'image/jpeg' }),
      thumb: new Blob([localThumbBytes], { type: 'image/jpeg' }),
      width: 900,
      height: 1200,
    })
    await db.scenes.update(localCreated.id, { updatedAt: '2026-12-30T12:00:00.000Z' })

    const beforeScene = (await getScene(localCreated.id))!
    const beforeCard = await db.cards.get(localCreated.id)

    const choice = await writeScene(incoming.scene, incoming.results)
    expect(choice).toBe('keep')

    expect(await db.cards.get(localCreated.id)).toEqual(beforeCard)
    expect(await db.images.get(incoming.resultImageId!)).toBeUndefined()

    const afterScene = (await getScene(localCreated.id))!
    expect(afterScene.title).toBe('Tên mới trong máy')
    expect(afterScene.updatedAt).toBe('2026-12-30T12:00:00.000Z')
    expect(afterScene.shots).toEqual(beforeScene.shots)
    expect(afterScene.photos).toHaveLength(2)
    expect(new Uint8Array(await toBytes(afterScene.photos[0]!.blob))).toEqual(localPhoto0)
    expect(new Uint8Array(await toBytes(afterScene.photos[1]!.blob))).toEqual(localPhoto1)

    const afterImage = (await getImage(localResultId))!
    expect(new Uint8Array(await toBytes(afterImage.blob))).toEqual(localResultBytes)
    expect(new Uint8Array(await toBytes(afterImage.thumb))).toEqual(localThumbBytes)
  })

  it('cùng giờ updatedAt: trả keep và không ghi đè', async () => {
    const sameTime = '2026-12-30T11:00:00.000Z'
    const incoming = await makeStored({
      id: 'merge-same-time-id',
      title: 'Tên trong file',
      photos: [{ bytes: new Uint8Array([91, 92, 93]), type: 'image/jpeg' }],
      updatedAt: sameTime,
    })

    const localPhoto = new Uint8Array([31, 32, 33])
    const localCreated = await createScene({
      id: 'merge-same-time-id',
      title: 'Tên trong máy',
      people: 1,
      photos: [makePhoto(localPhoto, 'image/jpeg')],
    })
    await db.scenes.update(localCreated.id, { updatedAt: sameTime })

    const choice = await writeScene(incoming.scene, incoming.results)
    expect(choice).toBe('keep')

    const afterScene = (await getScene(localCreated.id))!
    expect(afterScene.title).toBe('Tên trong máy')
    expect(afterScene.updatedAt).toBe(sameTime)
    expect(new Uint8Array(await toBytes(afterScene.photos[0]!.blob))).toEqual(localPhoto)
  })

  it('sau update, recentScenes() ra tên mới', async () => {
    const incoming = await makeStored({
      id: 'merge-recent-id',
      title: 'Tên sau cập nhật',
      photos: [
        { bytes: new Uint8Array([1, 2, 3]), type: 'image/jpeg' },
        { bytes: new Uint8Array([4, 5, 6]), type: 'image/jpeg' },
      ],
      shots: [makeShot('shot-1', 0), makeShot('shot-2', 1)],
      result: {
        shotId: 'shot-1',
        bytes: new Uint8Array([7, 8, 9]),
        thumbBytes: new Uint8Array([10, 11]),
      },
      updatedAt: '2026-12-30T11:00:00.000Z',
    })

    const localCreated = await createScene({
      id: 'merge-recent-id',
      title: 'Tên cũ trước cập nhật',
      people: 1,
      photos: [makePhoto(new Uint8Array([20, 21]), 'image/jpeg')],
    })
    await setShots(localCreated.id, { shots: [makeShot('shot-old', 0)] })
    await db.scenes.update(localCreated.id, { updatedAt: '2026-12-30T10:00:00.000Z' })
    expect((await recentScenes())[0]?.title).toBe('Tên cũ trước cập nhật')

    expect(await writeScene(incoming.scene, incoming.results)).toBe('update')
    expect(await db.cards.get(incoming.scene.id)).toBeUndefined()

    const list = await recentScenes()
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({
      id: incoming.scene.id,
      title: 'Tên sau cập nhật',
      photos: 2,
      total: 2,
      done: 1,
    })
  })

  it('writeScene hai lần liền với cùng scene: lần hai trả keep', async () => {
    const made = await makeStored({
      id: 'merge-twice-id',
      title: 'Ghi hai lần',
      updatedAt: '2026-12-30T11:00:00.000Z',
    })

    expect(await writeScene(made.scene, made.results)).toBe('add')
    expect(await writeScene(made.scene, made.results)).toBe('keep')

    const actual = await getScene(made.scene.id)
    expect(actual?.title).toBe('Ghi hai lần')
    expect(actual?.updatedAt).toBe('2026-12-30T11:00:00.000Z')
  })

  it('update: bản trong máy dùng ảnh đã chụp X, bản mới hơn không còn dùng X thì X bị xóa khỏi bảng images', async () => {
    const incoming = await makeStored({
      id: 'drop-orphan-id',
      title: 'Bản mới không còn ảnh X',
      shots: [makeShot('shot-new', 0)],
      result: {
        shotId: 'shot-new',
        bytes: new Uint8Array([201, 202, 203]),
        thumbBytes: new Uint8Array([204, 205]),
      },
      updatedAt: '2026-12-30T11:00:00.000Z',
    })

    const localCreated = await createScene({
      id: 'drop-orphan-id',
      title: 'Bản cũ có ảnh X',
      people: 1,
      photos: [makePhoto(new Uint8Array([1, 2, 3]), 'image/jpeg')],
    })
    await setShots(localCreated.id, { shots: [makeShot('shot-old', 0)] })
    const oldResultId = await saveResult(localCreated.id, 'shot-old', {
      blob: new Blob([new Uint8Array([11, 12, 13])], { type: 'image/jpeg' }),
      thumb: new Blob([new Uint8Array([14, 15])], { type: 'image/jpeg' }),
      width: 900,
      height: 1200,
    })
    await db.scenes.update(localCreated.id, { updatedAt: '2026-12-30T10:00:00.000Z' })

    expect(await db.images.get(oldResultId)).toBeDefined()

    const choice = await writeScene(incoming.scene, incoming.results)
    expect(choice).toBe('update')

    expect(await db.images.get(oldResultId)).toBeUndefined()
    expect(await getImage(oldResultId)).toBeUndefined()
    expect(await db.images.get(incoming.resultImageId!)).toBeDefined()
  })

  it('update: bản cũ và bản mới cùng dùng X thì X vẫn còn với byte của file', async () => {
    const fileBytes = new Uint8Array([221, 222, 223, 224])
    const fileThumbBytes = new Uint8Array([225, 226])
    const incoming = await makeStored({
      id: 'keep-shared-id',
      title: 'Bản mới dùng lại X',
      shots: [makeShot('shot-shared', 0)],
      result: {
        shotId: 'shot-shared',
        bytes: fileBytes,
        thumbBytes: fileThumbBytes,
        type: 'image/webp',
        thumbType: 'image/jpeg',
      },
      updatedAt: '2026-12-30T11:00:00.000Z',
    })
    const sharedId = incoming.resultImageId!

    const localCreated = await createScene({
      id: 'keep-shared-id',
      title: 'Bản cũ dùng X',
      people: 1,
      photos: [makePhoto(new Uint8Array([1, 2, 3]), 'image/jpeg')],
    })
    await saveImage({
      id: sharedId,
      kind: 'da_chup',
      blob: new Blob([new Uint8Array([10, 11, 12])], { type: 'image/jpeg' }),
      thumb: new Blob([new Uint8Array([13, 14])], { type: 'image/jpeg' }),
      width: 900,
      height: 1200,
      createdAt: '2026-12-30T09:00:00.000Z',
      updatedAt: '2026-12-30T09:00:00.000Z',
    })
    await setShots(localCreated.id, { shots: [makeShot('shot-old', 0, { resultImageId: sharedId })] })
    await db.scenes.update(localCreated.id, { updatedAt: '2026-12-30T10:00:00.000Z' })

    const choice = await writeScene(incoming.scene, incoming.results)
    expect(choice).toBe('update')

    const actualImg = await getImage(sharedId)
    expect(actualImg).toBeDefined()
    expect(new Uint8Array(await toBytes(actualImg!.blob))).toEqual(fileBytes)
    expect(actualImg!.blob.type).toBe('image/webp')
    expect(new Uint8Array(await toBytes(actualImg!.thumb))).toEqual(fileThumbBytes)
    expect(actualImg!.thumb.type).toBe('image/jpeg')
  })

  it('keep: X trong máy còn nguyên không bị xóa hay ghi đè', async () => {
    const incoming = await makeStored({
      id: 'keep-no-delete-id',
      title: 'Bản cũ hơn trong file',
      shots: [makeShot('shot-file', 0)],
      updatedAt: '2026-12-30T10:00:00.000Z',
    })

    const localBytes = new Uint8Array([31, 32, 33, 34])
    const localThumbBytes = new Uint8Array([35, 36])
    const localCreated = await createScene({
      id: 'keep-no-delete-id',
      title: 'Bản mới hơn trong máy',
      people: 1,
      photos: [makePhoto(new Uint8Array([1, 2, 3]), 'image/jpeg')],
    })
    await setShots(localCreated.id, { shots: [makeShot('shot-local', 0)] })
    const localResultId = await saveResult(localCreated.id, 'shot-local', {
      blob: new Blob([localBytes], { type: 'image/jpeg' }),
      thumb: new Blob([localThumbBytes], { type: 'image/jpeg' }),
      width: 900,
      height: 1200,
    })
    await db.scenes.update(localCreated.id, { updatedAt: '2026-12-30T12:00:00.000Z' })

    const choice = await writeScene(incoming.scene, incoming.results)
    expect(choice).toBe('keep')

    const actualImg = await getImage(localResultId)
    expect(actualImg).toBeDefined()
    expect(new Uint8Array(await toBytes(actualImg!.blob))).toEqual(localBytes)
    expect(new Uint8Array(await toBytes(actualImg!.thumb))).toEqual(localThumbBytes)
  })

  it('update: ảnh bìa dáng (kind dang_mau) trùng mã với resultImageId cũ không bị xóa', async () => {
    const incoming = await makeStored({
      id: 'protect-cover-id',
      title: 'Bản mới không còn mã trùng',
      shots: [makeShot('shot-new', 0)],
      updatedAt: '2026-12-30T11:00:00.000Z',
    })

    const coverId = 'colliding-cover-id'
    const coverBytes = new Uint8Array([70, 71, 72, 73])
    const coverThumbBytes = new Uint8Array([74, 75])
    await saveImage({
      id: coverId,
      kind: 'dang_mau',
      blob: new Blob([coverBytes], { type: 'image/png' }),
      thumb: new Blob([coverThumbBytes], { type: 'image/jpeg' }),
      width: 800,
      height: 1000,
      createdAt: '2026-12-24T08:00:00.000Z',
      updatedAt: '2026-12-24T08:00:00.000Z',
    })
    await db.customPoses.put(makeCustomPose('pose-using-cover', coverId))

    const localCreated = await createScene({
      id: 'protect-cover-id',
      title: 'Bản cũ giả lập trỏ vào mã bìa dáng',
      people: 1,
      photos: [makePhoto(new Uint8Array([1, 2, 3]), 'image/jpeg')],
    })
    await setShots(localCreated.id, { shots: [makeShot('shot-old', 0, { resultImageId: coverId })] })
    await db.scenes.update(localCreated.id, { updatedAt: '2026-12-30T10:00:00.000Z' })

    const choice = await writeScene(incoming.scene, incoming.results)
    expect(choice).toBe('update')

    const actualCover = await getImage(coverId)
    expect(actualCover).toBeDefined()
    expect(actualCover!.kind).toBe('dang_mau')
    expect(new Uint8Array(await toBytes(actualCover!.blob))).toEqual(coverBytes)
    expect(new Uint8Array(await toBytes(actualCover!.thumb))).toEqual(coverThumbBytes)
  })

  it('update: số dòng bảng images sau khi nhập bằng đúng số ảnh các cảnh và dáng đang dùng', async () => {
    const incoming = await makeStored({
      id: 'count-scene-id',
      title: 'Cảnh sau cập nhật',
      shots: [makeShot('shot-new', 0)],
      result: {
        shotId: 'shot-new',
        bytes: new Uint8Array([91, 92, 93]),
        thumbBytes: new Uint8Array([94, 95]),
      },
      updatedAt: '2026-12-30T11:00:00.000Z',
    })

    // Thêm một ảnh dùng chung vào cảnh incoming
    const sharedId = 'shared-result-id'
    const sharedImgRow = {
      id: sharedId,
      kind: 'da_chup' as const,
      width: 900,
      height: 1200,
      createdAt: '2026-12-30T09:00:00.000Z',
      updatedAt: '2026-12-30T11:00:00.000Z',
      blob: { bytes: new Uint8Array([81, 82, 83]).buffer, type: 'image/jpeg' },
      thumb: { bytes: new Uint8Array([84, 85]).buffer, type: 'image/jpeg' },
    }
    const incomingScene = {
      ...incoming.scene,
      shots: [
        ...(incoming.scene.shots as SceneShot[]),
        makeShot('shot-shared', 1, { resultImageId: sharedId }),
      ],
    }
    const incomingResults = [...incoming.results, sharedImgRow]

    // Cảnh local cũ có sharedId và một ảnh cũ sẽ bị bỏ
    const localScene = await createScene({
      id: 'count-scene-id',
      title: 'Cảnh trước cập nhật',
      people: 1,
      photos: [makePhoto(new Uint8Array([1, 2]), 'image/jpeg')],
    })
    await setShots(localScene.id, { shots: [makeShot('shot-old-drop', 0), makeShot('shot-old-shared', 0, { resultImageId: sharedId })] })
    await saveResult(localScene.id, 'shot-old-drop', {
      blob: new Blob([new Uint8Array([11, 12])], { type: 'image/jpeg' }),
      thumb: new Blob([new Uint8Array([13, 14])], { type: 'image/jpeg' }),
      width: 900,
      height: 1200,
    })
    await saveImage({
      id: sharedId,
      kind: 'da_chup',
      blob: new Blob([new Uint8Array([21, 22])], { type: 'image/jpeg' }),
      thumb: new Blob([new Uint8Array([23, 24])], { type: 'image/jpeg' }),
      width: 900,
      height: 1200,
      createdAt: '2026-12-30T09:00:00.000Z',
      updatedAt: '2026-12-30T09:00:00.000Z',
    })
    await db.scenes.update(localScene.id, { updatedAt: '2026-12-30T10:00:00.000Z' })

    // Một cảnh khác không đụng đến
    const otherScene = await createScene({
      title: 'Cảnh khác',
      people: 1,
      photos: [makePhoto(new Uint8Array([3, 4]), 'image/jpeg')],
    })
    await setShots(otherScene.id, { shots: [makeShot('shot-other', 0)] })
    await saveResult(otherScene.id, 'shot-other', {
      blob: new Blob([new Uint8Array([31, 32])], { type: 'image/jpeg' }),
      thumb: new Blob([new Uint8Array([33, 34])], { type: 'image/jpeg' }),
      width: 900,
      height: 1200,
    })

    // Một dáng riêng dùng ảnh bìa
    const coverId = 'pose-cover-count-id'
    await saveImage({
      id: coverId,
      kind: 'dang_mau',
      blob: new Blob([new Uint8Array([41, 42])], { type: 'image/png' }),
      thumb: new Blob([new Uint8Array([43, 44])], { type: 'image/jpeg' }),
      width: 800,
      height: 1000,
      createdAt: '2026-12-24T08:00:00.000Z',
      updatedAt: '2026-12-24T08:00:00.000Z',
    })
    await db.customPoses.put(makeCustomPose('pose-count-1', coverId))

    expect(await writeScene(incomingScene, incomingResults)).toBe('update')

    const usedImageIds = new Set<string>()
    for (const s of await db.scenes.toArray()) {
      for (const shot of s.shots) {
        if (shot.resultImageId) usedImageIds.add(shot.resultImageId)
      }
    }
    for (const p of await db.customPoses.toArray()) {
      if (p.coverImageId) usedImageIds.add(p.coverImageId)
    }

    expect(usedImageIds.size).toBe(4)
    expect(await db.images.count()).toBe(usedImageIds.size)
  })

  it('deletedAt: máy có A còn sống lúc 10:00, file có A đã xóa lúc 11:00 thì giống deleteScene để lại, mất khỏi getScene/recentScenes và mất ảnh đã chụp', async () => {
    const id = 'deleted-update-id'
    const deletedAt = '2026-12-30T11:00:00.000Z'
    const sampleOffer = { title: 'Gợi ý', horizons: [0.5], shots: [makeShot('shot-offer', 0)] }

    const incoming = await makeStored({
      id,
      title: 'Cảnh A',
      people: 1,
      shots: [makeShot('shot-file', 0)],
      result: {
        shotId: 'shot-file',
        bytes: new Uint8Array([201, 202, 203]),
        thumbBytes: new Uint8Array([204, 205]),
      },
      updatedAt: deletedAt,
    })
    const incomingDeleted = {
      ...incoming.scene,
      offer: sampleOffer,
      deletedAt,
      updatedAt: deletedAt,
    }

    // Lấy đúng dòng mẫu do chính deleteScene để lại
    const refScene = await createScene({
      id,
      title: 'Cảnh A',
      people: 1,
      photos: [makePhoto(new Uint8Array([1, 2, 3]), 'image/jpeg')],
    })
    await setShots(refScene.id, { shots: [makeShot('shot-ref', 0)], offer: sampleOffer })
    await db.scenes.update(refScene.id, { createdAt: incoming.scene.createdAt, updatedAt: '2026-12-30T10:00:00.000Z' })
    const isoSpy = vi.spyOn(Date.prototype, 'toISOString').mockReturnValue(deletedAt)
    try {
      await deleteScene(refScene.id)
    } finally {
      isoSpy.mockRestore()
    }
    const expectedRow = await db.scenes.get(id)
    expect(expectedRow).toBeDefined()

    // Dựng lại máy có A còn sống lúc 10:00, kèm ảnh đã chụp và gợi ý đang chờ
    await Promise.all(db.tables.map((t) => t.clear()))
    const localScene = await createScene({
      id,
      title: 'Cảnh A',
      people: 1,
      photos: [makePhoto(new Uint8Array([1, 2, 3]), 'image/jpeg')],
    })
    await setShots(localScene.id, { shots: [makeShot('shot-local', 0)], offer: sampleOffer })
    const localResultId = await saveResult(localScene.id, 'shot-local', {
      blob: new Blob([new Uint8Array([11, 12, 13])], { type: 'image/jpeg' }),
      thumb: new Blob([new Uint8Array([14, 15])], { type: 'image/jpeg' }),
      width: 900,
      height: 1200,
    })
    await db.scenes.update(localScene.id, { createdAt: incoming.scene.createdAt, updatedAt: '2026-12-30T10:00:00.000Z' })

    const choice = await writeScene(incomingDeleted, incoming.results)
    expect(choice).toBe('update')

    const raw = await db.scenes.get(id)
    expect(raw).toEqual(expectedRow)
    expect('offer' in raw!).toBe(false)
    expect(await getScene(id)).toBeUndefined()
    expect(await recentScenes()).toEqual([])
    expect(await db.images.get(localResultId)).toBeUndefined()
    expect(await db.images.get(incoming.resultImageId!)).toBeUndefined()
    expect(await db.images.count()).toBe(0)
  })

  it('deletedAt: máy có A đã xóa lúc 12:00, file có A còn sống lúc 11:00 thì A vẫn là đã xóa và getScene ra undefined', async () => {
    const id = 'deleted-local-wins-id'
    const incoming = await makeStored({
      id,
      title: 'Cảnh A còn sống cũ hơn',
      shots: [makeShot('shot-file', 0)],
      result: {
        shotId: 'shot-file',
        bytes: new Uint8Array([201, 202]),
        thumbBytes: new Uint8Array([203, 204]),
      },
      updatedAt: '2026-12-30T11:00:00.000Z',
    })

    const localScene = await createScene({
      id,
      title: 'Cảnh A',
      people: 1,
      photos: [makePhoto(new Uint8Array([1, 2, 3]), 'image/jpeg')],
    })
    const isoSpy = vi.spyOn(Date.prototype, 'toISOString').mockReturnValue('2026-12-30T12:00:00.000Z')
    try {
      await deleteScene(localScene.id)
    } finally {
      isoSpy.mockRestore()
    }
    const beforeRow = await db.scenes.get(id)
    expect(beforeRow?.deletedAt).toBe('2026-12-30T12:00:00.000Z')

    const choice = await writeScene(incoming.scene, incoming.results)
    expect(choice).toBe('keep')

    expect(await db.scenes.get(id)).toStrictEqual(beforeRow)
    expect(await getScene(id)).toBeUndefined()
    expect(await recentScenes()).toEqual([])
    expect(await db.images.get(incoming.resultImageId!)).toBeUndefined()
  })

  it('deletedAt: máy có A còn sống lúc 12:00, file có A đã xóa lúc 11:00 thì A vẫn sống và đủ ảnh', async () => {
    const id = 'alive-local-wins-id'
    const incoming = await makeStored({
      id,
      title: 'Cảnh A đã xóa cũ hơn',
      shots: [makeShot('shot-file', 0)],
      result: {
        shotId: 'shot-file',
        bytes: new Uint8Array([201, 202]),
        thumbBytes: new Uint8Array([203, 204]),
      },
      updatedAt: '2026-12-30T11:00:00.000Z',
    })
    const incomingDeleted = {
      ...incoming.scene,
      deletedAt: '2026-12-30T11:00:00.000Z',
      updatedAt: '2026-12-30T11:00:00.000Z',
    }

    const localPhoto0 = new Uint8Array([11, 12, 13])
    const localPhoto1 = new Uint8Array([14, 15, 16])
    const localResultBytes = new Uint8Array([21, 22, 23])
    const localThumbBytes = new Uint8Array([24, 25])
    const localScene = await createScene({
      id,
      title: 'Cảnh A vẫn sống',
      people: 1,
      photos: [makePhoto(localPhoto0, 'image/jpeg'), makePhoto(localPhoto1, 'image/png')],
    })
    await setShots(localScene.id, { shots: [makeShot('shot-local', 0)] })
    const localResultId = await saveResult(localScene.id, 'shot-local', {
      blob: new Blob([localResultBytes], { type: 'image/jpeg' }),
      thumb: new Blob([localThumbBytes], { type: 'image/jpeg' }),
      width: 900,
      height: 1200,
    })
    await db.scenes.update(localScene.id, { updatedAt: '2026-12-30T12:00:00.000Z' })
    const beforeScene = (await getScene(id))!

    const choice = await writeScene(incomingDeleted, incoming.results)
    expect(choice).toBe('keep')

    const afterScene = (await getScene(id))!
    expect(afterScene).toBeDefined()
    expect(afterScene.deletedAt).toBeUndefined()
    expect(afterScene.title).toBe('Cảnh A vẫn sống')
    expect(afterScene.shots).toEqual(beforeScene.shots)
    expect(afterScene.photos).toHaveLength(2)
    expect(new Uint8Array(await toBytes(afterScene.photos[0]!.blob))).toEqual(localPhoto0)
    expect(new Uint8Array(await toBytes(afterScene.photos[1]!.blob))).toEqual(localPhoto1)

    const afterImg = (await getImage(localResultId))!
    expect(afterImg).toBeDefined()
    expect(new Uint8Array(await toBytes(afterImg.blob))).toEqual(localResultBytes)
    expect(new Uint8Array(await toBytes(afterImg.thumb))).toEqual(localThumbBytes)
    expect(await db.images.get(incoming.resultImageId!)).toBeUndefined()
  })

  it('deletedAt: máy chưa có A, file có A đã xóa thì chỉ ghi dòng đã xóa và không có ảnh nào của A', async () => {
    const id = 'deleted-new-id'
    const deletedAt = '2026-12-30T11:00:00.000Z'
    const sampleOffer = { title: 'Gợi ý', horizons: [0.5], shots: [makeShot('shot-offer', 0)] }

    const incoming = await makeStored({
      id,
      title: 'Cảnh A mới nhưng đã xóa',
      people: 1,
      shots: [makeShot('shot-file', 0)],
      result: {
        shotId: 'shot-file',
        bytes: new Uint8Array([201, 202, 203]),
        thumbBytes: new Uint8Array([204, 205]),
      },
      updatedAt: deletedAt,
    })
    const incomingDeleted = {
      ...incoming.scene,
      offer: sampleOffer,
      deletedAt,
      updatedAt: deletedAt,
    }

    const refScene = await createScene({
      id,
      title: 'Cảnh A mới nhưng đã xóa',
      people: 1,
      photos: [makePhoto(new Uint8Array([1, 2, 3]), 'image/jpeg')],
    })
    await setShots(refScene.id, { shots: [makeShot('shot-ref', 0)], offer: sampleOffer })
    await db.scenes.update(refScene.id, { createdAt: incoming.scene.createdAt, updatedAt: '2026-12-30T10:00:00.000Z' })
    const isoSpy = vi.spyOn(Date.prototype, 'toISOString').mockReturnValue(deletedAt)
    try {
      await deleteScene(refScene.id)
    } finally {
      isoSpy.mockRestore()
    }
    const expectedRow = await db.scenes.get(id)
    expect(expectedRow).toBeDefined()

    await Promise.all(db.tables.map((t) => t.clear()))

    const choice = await writeScene(incomingDeleted, incoming.results)
    expect(choice).toBe('add')

    const raw = await db.scenes.get(id)
    expect(raw).toEqual(expectedRow)
    expect(raw?.deletedAt).toBe(deletedAt)
    expect(raw?.photos).toEqual([])
    expect(raw?.shots).toEqual([])
    expect('offer' in raw!).toBe(false)
    expect(await getScene(id)).toBeUndefined()
    expect(await recentScenes()).toEqual([])
    expect(await db.images.count()).toBe(0)
  })
})

describe('writePoses', () => {
  beforeEach(async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
  })

  const makeCover = (
    id: string,
    bytes: Uint8Array,
    thumbBytes: Uint8Array,
    updatedAt = '2026-12-30T10:00:00.000Z',
    extra: Partial<StoredImageRow> = {},
  ): StoredImageRow => ({
    id,
    kind: 'dang_mau',
    width: 800,
    height: 1000,
    createdAt: '2026-12-24T08:00:00.000Z',
    updatedAt,
    blob: { bytes: bytes.slice().buffer, type: 'image/png' },
    thumb: { bytes: thumbBytes.slice().buffer, type: 'image/jpeg' },
    ...extra,
  })

  const snapshotImages = async () =>
    (await db.images.toArray()).map((img) => ({
      ...img,
      blob: { bytes: new Uint8Array(img.blob.bytes), type: img.blob.type },
      thumb: { bytes: new Uint8Array(img.thumb.bytes), type: img.thumb.type },
    }))

  it('kho rỗng: đủ dáng, trạng thái, ảnh bìa, byte y hệt', async () => {
    const coverBytes = new Uint8Array([70, 71, 72, 73, 74])
    const coverThumbBytes = new Uint8Array([75, 76, 77])
    const cover = makeCover('pose-cover-empty', coverBytes, coverThumbBytes, '2026-12-30T10:00:00.000Z')
    const pose = {
      ...makeCustomPose('pose-empty-1', cover.id),
      updatedAt: '2026-12-30T10:00:00.000Z',
    }
    const state = {
      poseId: pose.id,
      favorite: true,
      shotAt: '2026-12-30T09:30:00.000Z',
      updatedAt: '2026-12-30T10:00:00.000Z',
    }

    await writePoses([pose], [state], [cover])

    expect(await db.customPoses.toArray()).toEqual([pose])
    expect(await poseStates()).toEqual([state])

    const actualCover = await getImage(cover.id)
    expect(actualCover).toBeDefined()
    expect(actualCover!.kind).toBe('dang_mau')
    expect(actualCover!.width).toBe(800)
    expect(actualCover!.height).toBe(1000)
    expect(actualCover!.createdAt).toBe(cover.createdAt)
    expect(actualCover!.updatedAt).toBe(cover.updatedAt)
    expect(new Uint8Array(await toBytes(actualCover!.blob))).toEqual(coverBytes)
    expect(actualCover!.blob.type).toBe('image/png')
    expect(new Uint8Array(await toBytes(actualCover!.thumb))).toEqual(coverThumbBytes)
    expect(actualCover!.thumb.type).toBe('image/jpeg')
  })

  it('dáng trong máy cũ hơn thì bị thay, mới hơn thì giữ', async () => {
    const localOlder = {
      ...makeCustomPose('pose-older'),
      title: 'Cũ trong máy',
      updatedAt: '2026-12-30T10:00:00.000Z',
    }
    const localNewer = {
      ...makeCustomPose('pose-newer'),
      title: 'Mới trong máy',
      updatedAt: '2026-12-30T12:00:00.000Z',
    }
    await db.customPoses.put(localOlder)
    await db.customPoses.put(localNewer)

    const incomingNewer = {
      ...makeCustomPose('pose-older'),
      title: 'Mới từ file',
      updatedAt: '2026-12-30T11:00:00.000Z',
    }
    const incomingOlder = {
      ...makeCustomPose('pose-newer'),
      title: 'Cũ từ file',
      updatedAt: '2026-12-30T11:00:00.000Z',
    }

    await writePoses([incomingNewer, incomingOlder], [], [])

    expect(await db.customPoses.get('pose-older')).toEqual(incomingNewer)
    expect(await db.customPoses.get('pose-newer')).toEqual(localNewer)
  })

  it('máy thả tim dáng X lúc 12:00, file bỏ tim X lúc 11:00: vẫn tim', async () => {
    const localState = {
      poseId: 'pose-x',
      favorite: true,
      shotAt: '2026-12-30T11:30:00.000Z',
      updatedAt: '2026-12-30T12:00:00.000Z',
    }
    await db.poseStates.put(localState)

    const incomingState = {
      poseId: 'pose-x',
      favorite: false,
      updatedAt: '2026-12-30T11:00:00.000Z',
    }

    await writePoses([], [incomingState], [])

    expect(await db.poseStates.get('pose-x')).toEqual(localState)
  })

  it('dáng đã xóa mềm (deletedAt) mới hơn trong file: dáng trong máy thành đã xóa', async () => {
    const localPose = {
      ...makeCustomPose('pose-soft-del'),
      title: 'Dáng đang sống',
      updatedAt: '2026-12-30T10:00:00.000Z',
    }
    await db.customPoses.put(localPose)

    const incomingDeleted = {
      ...makeCustomPose('pose-soft-del'),
      title: 'Dáng đang sống',
      updatedAt: '2026-12-30T11:00:00.000Z',
      deletedAt: '2026-12-30T11:00:00.000Z',
    }

    await writePoses([incomingDeleted], [], [])

    const actual = await db.customPoses.get('pose-soft-del')
    expect(actual).toEqual(incomingDeleted)
    expect(actual?.deletedAt).toBe('2026-12-30T11:00:00.000Z')
  })

  it('ghi hai lần liền: kho y như ghi một lần', async () => {
    const coverBytes = new Uint8Array([81, 82, 83, 84])
    const coverThumbBytes = new Uint8Array([85, 86])
    const cover = makeCover('pose-cover-twice', coverBytes, coverThumbBytes, '2026-12-30T10:00:00.000Z')
    const pose = {
      ...makeCustomPose('pose-twice-1', cover.id),
      updatedAt: '2026-12-30T10:00:00.000Z',
    }
    const state = {
      poseId: pose.id,
      favorite: true,
      shotAt: '2026-12-30T09:45:00.000Z',
      updatedAt: '2026-12-30T10:00:00.000Z',
    }

    await writePoses([pose], [state], [cover])
    const afterFirst = {
      customPoses: await db.customPoses.toArray(),
      poseStates: await db.poseStates.toArray(),
      images: await snapshotImages(),
    }

    await writePoses([pose], [state], [cover])
    const afterSecond = {
      customPoses: await db.customPoses.toArray(),
      poseStates: await db.poseStates.toArray(),
      images: await snapshotImages(),
    }

    expect(afterSecond).toEqual(afterFirst)
  })
})

describe('importBackup', () => {
  let kept: Map<string, string>

  beforeEach(async () => {
    kept = new Map()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => void kept.set(k, v),
      removeItem: (k: string) => void kept.delete(k),
    })
    await Promise.all(db.tables.map((t) => t.clear()))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  const tableCounts = async () =>
    Object.fromEntries(await Promise.all(db.tables.map(async (t) => [t.name, await t.count()])))

  const byKey = <T>(rows: T[], key: (row: T) => string): T[] =>
    [...rows].sort((a, b) => key(a).localeCompare(key(b)))

  const snapshotStore = async () => ({
    scenes: byKey(await db.scenes.toArray(), (r) => r.id).map((s) => ({
      ...s,
      photos: s.photos.map((p) => ({
        ...p,
        blob: { bytes: new Uint8Array(p.blob.bytes), type: p.blob.type },
      })),
    })),
    customPoses: byKey(await db.customPoses.toArray(), (r) => r.id),
    poseStates: byKey(await db.poseStates.toArray(), (r) => r.poseId),
    images: byKey(await db.images.toArray(), (r) => r.id).map((img) => ({
      ...img,
      blob: { bytes: new Uint8Array(img.blob.bytes), type: img.blob.type },
      thumb: { bytes: new Uint8Array(img.thumb.bytes), type: img.thumb.type },
    })),
    cards: byKey(await db.cards.toArray(), (r) => r.id).map((c) => ({
      ...c,
      ...(c.thumb ? { thumb: { bytes: new Uint8Array(c.thumb.bytes), type: c.thumb.type } } : {}),
    })),
  })

  describe('ghi cảnh bị gián đoạn', () => {
    async function fourScenes() {
      for (let i = 1; i <= 4; i++) {
        const photo = makePhoto(new Uint8Array([i]))
        const scene = await createScene({ title: String(i), people: 1, photos: [photo] })
        await setShots(scene.id, { shots: [makeShot('shot', 0)] })
        await saveResult(scene.id, 'shot', { ...photo, thumb: photo.blob })
      }
      const file = (await exportBackup())[0]!
      const read = await readBackup(file)
      if (!read.ok) throw new Error(read.reason)
      const scenes = read.data.scenes
      expect(scenes).toHaveLength(4)
      await Promise.all(db.tables.map(t => t.clear()))
      return { file, scenes }
    }

    function failThird() {
      const put = db.scenes.put.bind(db.scenes)
      return vi.spyOn(db.scenes, 'put')
        .mockImplementationOnce(put)
        .mockImplementationOnce(put)
        .mockImplementationOnce(() => { throw new DOMException('Hết chỗ', 'QuotaExceededError') })
    }

    it('hết chỗ ở cảnh 3 thì dừng ngay và báo số cảnh đã ghi, kể cả cập nhật', async () => {
      const { file, scenes } = await fourScenes()
      const first = (await importSceneRows(file))[0]!
      await db.scenes.put({ ...first, updatedAt: '2000-01-01T00:00:00.000Z' })
      const spy = failThird()
      expect(await importBackup(file)).toEqual({
        ok: false, reason: 'Máy hết chỗ. Đã nhập 2 cảnh, phần còn lại chưa nhập.',
      })
      expect(spy).toHaveBeenCalledTimes(3)
      expect((await getScene(first.id))?.updatedAt).toBe(scenes[0]!.updatedAt)
    })

    async function importSceneRows(file: File) {
      const read = await readBackup(file)
      if (!read.ok) throw new Error(read.reason)
      return (await toStored(read.data)).scenes as unknown as Parameters<typeof db.scenes.put>[0][]
    }

    it('chỉ có hai cảnh đầu với đủ ảnh và không sót ảnh cảnh 3', async () => {
      const { file, scenes } = await fourScenes()
      failThird()
      await importBackup(file)
      expect(await db.scenes.count()).toBe(2)
      expect(await db.images.count()).toBe(2)
      for (const [i, scene] of scenes.entries()) {
        const resultId = (scene.shots[0] as SceneShot).resultImageId!
        if (i >= 2) {
          expect(await db.scenes.get(scene.id)).toBeUndefined()
          expect(await db.images.get(resultId)).toBeUndefined()
        } else {
          const saved = await getScene(scene.id)
          expect(saved?.photos).toHaveLength(1)
          expect(saved?.shots[0]!.resultImageId).toBe(resultId)
          const bytes = await toBytes(scene.photos[0]!.blob)
          expect(await toBytes(saved!.photos[0]!.blob)).toEqual(bytes)
          expect(await toBytes((await getImage(resultId))!.blob)).toEqual(bytes)
        }
      }
    })

    it('giữ nguyên cảnh 3 cũ và ảnh cũ', async () => {
      const { file } = await fourScenes()
      const third = (await importSceneRows(file))[2]!
      await db.scenes.put({ ...third, title: 'Cũ', shots: [makeShot('old', 0)] })
      const blob = new Blob(['old'])
      const id = await saveResult(third.id, 'old', { blob, thumb: blob, width: 1, height: 1 })
      await db.scenes.update(third.id, { updatedAt: '2000-01-01T00:00:00.000Z' })
      const old = await db.scenes.get(third.id)
      const image = await db.images.get(id)
      failThird()
      await importBackup(file)
      expect(await db.scenes.get(third.id)).toEqual(old)
      expect(await db.images.get(id)).toEqual(image)
    })

    it('nhập lại chỉ thêm hai cảnh thiếu', async () => {
      const { file } = await fourScenes()
      const spy = failThird()
      await importBackup(file)
      spy.mockRestore()
      expect(await importBackup(file)).toEqual({ ok: true, added: 2, updated: 0, kept: 2 })
      expect(await db.scenes.count()).toBe(4)
      expect(await db.images.count()).toBe(4)
    })

    it('ném tiếp lỗi khác ở cảnh 2 và giữ cảnh đầu', async () => {
      const { file, scenes } = await fourScenes()
      const put = db.scenes.put.bind(db.scenes)
      const error = new Error('khác')
      vi.spyOn(db.scenes, 'put').mockImplementationOnce(put).mockImplementationOnce(() => { throw error })
      await expect(importBackup(file)).rejects.toBe(error)
      expect(await db.scenes.toCollection().primaryKeys()).toEqual([scenes[0]!.id])
    })
  })

  describe('lỗi khi ghi dáng riêng', () => {
    const full = { ok: false, reason: 'Máy hết chỗ. Đã nhập 0 cảnh, phần còn lại chưa nhập.' }
    const quota = () => new DOMException('Hết chỗ', 'QuotaExceededError')

    async function prepare(error: unknown) {
      const { s1, s2 } = await seedTwoLiveScenes()
      const file = (await exportBackup())[0]!
      await Promise.all(db.tables.map(t => t.clear()))
      await createScene({ title: 'Có sẵn', people: 1, photos: [makePhoto(new Uint8Array([9]))] })
      const before = await snapshotStore()
      const counts = await tableCounts()
      const spy = vi.spyOn(db.customPoses, 'put').mockImplementationOnce(() => { throw error })
      return { file, before, counts, spy, ids: [s1.id, s2.id] }
    }

    it('hết chỗ ngay lần ghi dáng đầu báo đã nhập 0 cảnh', async () => {
      const { file, spy } = await prepare(quota())
      expect(await importBackup(file)).toEqual(full)
      expect(spy).toHaveBeenCalledTimes(1)
    })

    it('mọi bảng không đổi, không có cảnh nào của file', async () => {
      const { file, before, counts, ids } = await prepare(quota())
      await importBackup(file)
      expect(await tableCounts()).toEqual(counts)
      expect(await snapshotStore()).toEqual(before)
      expect(await db.scenes.bulkGet(ids)).toEqual([undefined, undefined])
    })

    it('nhận lỗi hết chỗ bên trong inner', async () => {
      const { file } = await prepare(Object.assign(new Error('Dexie'), { inner: quota() }))
      expect(await importBackup(file)).toEqual(full)
    })

    it('ném tiếp lỗi khác và giữ nguyên kho', async () => {
      const error = new Error('khác')
      const { file, before } = await prepare(error)
      await expect(importBackup(file)).rejects.toBe(error)
      expect(await snapshotStore()).toEqual(before)
    })
  })

  async function seedTwoLiveScenes() {
    const p1 = new Uint8Array([10, 11, 12, 13])
    const p2 = new Uint8Array([20, 21, 22])
    const resultBytes = new Uint8Array([60, 61, 62, 63])
    const resultThumbBytes = new Uint8Array([64, 65])
    const coverBytes = new Uint8Array([70, 71, 72])
    const coverThumbBytes = new Uint8Array([73, 74])

    const s1 = await createScene({ title: 'Cảnh sống 1', people: 1, photos: [makePhoto(p1, 'image/jpeg')] })
    const s2 = await createScene({ title: 'Cảnh sống 2', people: 2, photos: [makePhoto(p2, 'image/png')] })

    const resultImageId = 'img-import-result-1'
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
    await setShots(s1.id, { shots: [makeShot('shot-import-1', 0, { resultImageId })] })

    const coverImageId = 'img-import-cover-1'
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
    await db.customPoses.put(makeCustomPose('pose-import-1', coverImageId))
    await setFavorite('dung-tay-dut-tui', true)

    return { s1, s2, p1, p2, resultImageId, resultBytes, resultThumbBytes, coverImageId, coverBytes, coverThumbBytes }
  }

  async function seedTwoPartScenes() {
    const size = 30 * 1024
    const scenes = []
    for (let i = 0; i < 3; i++) {
      const photoBytes = new Uint8Array(size)
      photoBytes.fill(i + 1)
      const scene = await createScene({
        title: `Cảnh phần ${i + 1}`,
        people: 1,
        photos: [makePhoto(photoBytes, 'image/jpeg')],
      })
      const resultId = `img-part-result-${i + 1}`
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
      await setShots(scene.id, { shots: [makeShot(`shot-part-${i + 1}`, 0, { resultImageId: resultId })] })
      scenes.push(scene)
    }

    const coverImageId = 'img-part-cover-1'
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
    await db.customPoses.put(makeCustomPose('pose-part-1', coverImageId))
    await setFavorite('dung-tay-dut-tui', true)
    return scenes
  }

  it('kho rỗng, nhập file 2 cảnh: { ok: true, added: 2, updated: 0, kept: 0 } và không ghi localStorage', async () => {
    const seeded = await seedTwoLiveScenes()
    const [file] = await exportBackup()
    await Promise.all(db.tables.map((t) => t.clear()))
    kept.clear()

    const result = await importBackup(file!)
    expect(result).toEqual({ ok: true, added: 2, updated: 0, kept: 0 })
    expect(kept.size).toBe(0)

    const s1 = (await getScene(seeded.s1.id))!
    const s2 = (await getScene(seeded.s2.id))!
    expect(new Uint8Array(await toBytes(s1.photos[0]!.blob))).toEqual(seeded.p1)
    expect(new Uint8Array(await toBytes(s2.photos[0]!.blob))).toEqual(seeded.p2)
    expect(new Uint8Array(await toBytes((await getImage(seeded.resultImageId))!.blob))).toEqual(seeded.resultBytes)
    expect(new Uint8Array(await toBytes((await getImage(seeded.coverImageId))!.blob))).toEqual(seeded.coverBytes)
    expect(await db.customPoses.count()).toBe(1)
    expect(await poseStates()).toHaveLength(1)
  })

  it('nhập cùng file lần hai: added 0, updated 0, kept 2; số dòng từng bảng y như sau lần một', async () => {
    await seedTwoLiveScenes()
    const [file] = await exportBackup()
    await Promise.all(db.tables.map((t) => t.clear()))

    expect(await importBackup(file!)).toEqual({ ok: true, added: 2, updated: 0, kept: 0 })
    const countsAfterFirst = await tableCounts()

    expect(await importBackup(file!)).toEqual({ ok: true, added: 0, updated: 0, kept: 2 })
    expect(await tableCounts()).toEqual(countsAfterFirst)
  })

  it('file có 3 cảnh, trong đó 1 cảnh đã xóa: added 2 và vẫn ghi dòng đã xóa', async () => {
    const seeded = await seedStore()
    const [file] = await exportBackup()
    await Promise.all(db.tables.map((t) => t.clear()))

    const result = await importBackup(file!)
    expect(result).toEqual({ ok: true, added: 2, updated: 0, kept: 0 })

    const deletedRaw = await db.scenes.get(seeded.s3.id)
    expect(deletedRaw?.deletedAt).toBeTruthy()
    expect(deletedRaw?.photos).toEqual([])
    expect(deletedRaw?.shots).toEqual([])
    expect(await getScene(seeded.s3.id)).toBeUndefined()
  })

  it('nhập file -2 trước rồi file -1: kho y như nhập -1 trước -2', async () => {
    await seedTwoPartScenes()
    const files = await exportBackup(undefined, 70_000)
    expect(files).toHaveLength(2)
    expect(files[0]!.name).toMatch(/-1\.zip$/)
    expect(files[1]!.name).toMatch(/-2\.zip$/)

    await Promise.all(db.tables.map((t) => t.clear()))
    const fwd1 = await importBackup(files[0]!)
    const fwd2 = await importBackup(files[1]!)
    expect(fwd1.ok && fwd2.ok).toBe(true)
    const afterForward = await snapshotStore()

    await Promise.all(db.tables.map((t) => t.clear()))
    const rev2 = await importBackup(files[1]!)
    const rev1 = await importBackup(files[0]!)
    expect(rev2.ok && rev1.ok).toBe(true)
    const afterReverse = await snapshotStore()

    expect(afterReverse).toEqual(afterForward)
  })

  it('file lạ: { ok: false, reason: NOT_BACKUP }, kho không đổi', async () => {
    await seedTwoLiveScenes()
    const before = await snapshotStore()

    const result = await importBackup(new Blob(['khong-phai-zip'], { type: 'text/plain' }))
    expect(result).toEqual({ ok: false, reason: NOT_BACKUP })
    expect(await snapshotStore()).toEqual(before)
  })

  it('file có ảnh thiếu: cảnh vẫn vào, ảnh đó 0 byte', async () => {
    const p0 = new Uint8Array([1, 2, 3, 4])
    const p1 = new Uint8Array([5, 6, 7, 8])
    const scene = await createScene({
      title: 'Cảnh thiếu ảnh',
      people: 1,
      photos: [makePhoto(p0, 'image/jpeg'), makePhoto(p1, 'image/png')],
    })
    const [file] = await exportBackup()
    const zip = await JSZip.loadAsync(new Uint8Array(await file!.arrayBuffer()))
    zip.remove(`images/${scene.id}/${scene.photos[0]!.id}.jpg`)
    const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'STORE' })
    const brokenZip = new Blob([new Uint8Array(bytes)], { type: 'application/zip' })

    await Promise.all(db.tables.map((t) => t.clear()))

    const result = await importBackup(brokenZip)
    expect(result).toEqual({ ok: true, added: 1, updated: 0, kept: 0 })

    const imported = (await getScene(scene.id))!
    expect(imported).toBeDefined()
    expect(imported.photos).toHaveLength(2)
    expect(imported.photos[0]!.blob.size).toBe(0)
    expect(imported.photos[0]!.blob.type).toBe('image/jpeg')
    expect(new Uint8Array(await toBytes(imported.photos[1]!.blob))).toEqual(p1)
  })
})


describe('isQuotaError', () => {
  it('nhận ra lỗi hết chỗ trực tiếp', () => {
    expect(isQuotaError(new DOMException('Hết chỗ', 'QuotaExceededError'))).toBe(true)
  })

  it('nhận ra lỗi hết chỗ khi Dexie bọc trong inner', () => {
    expect(isQuotaError({ name: 'AbortError', inner: new DOMException('x', 'QuotaExceededError') })).toBe(true)
  })

  it('bỏ qua lỗi khác và các giá trị không phải lỗi', () => {
    for (const value of [new Error('Hết chỗ'), new DOMException('x', 'AbortError'), null, undefined, 'QuotaExceededError', 0]) {
      expect(isQuotaError(value)).toBe(false)
    }
  })
})

it('fullMessage báo đúng số cảnh đã nhập khi máy hết chỗ', () => {
  expect(fullMessage(2)).toBe('Máy hết chỗ. Đã nhập 2 cảnh, phần còn lại chưa nhập.')
})

describe('khôi phục kho từ file xuất', () => {
  const clearStore = () => Promise.all(db.tables.map(t => t.clear()))
  beforeEach(async () => { await clearStore() })
  afterEach(async () => { await clearStore() })

  it('xuất rồi nhập ra y như cũ', async () => {
    const sample = async (path: string, type = 'image/jpeg') =>
      makePhoto(await readFile(new URL('../public/' + path, import.meta.url)), type)
    const a = await createScene({ title: 'Phố', people: 1, photos: [await sample('canh-mau/pho-1.jpg')] })
    const b = await createScene({ title: 'Đèn', people: 1, photos: [await sample('canh-mau/den-1.jpg')] })
    const c = await createScene({ title: 'Nhóm', people: 3, photos: [await sample('bieu-tuong-180.png', 'image/png')] })

    const photo: OverviewPhoto = { id: 'doc', image: null as never, width: 1650, height: 2200, focal35: 24, horizon: 0.5, number: 1 }
    const moved = makeShot('move', 0), posed = makeShot('pose', 0), framed = makeShot('frame', 0)
    await setShots(a.id, { shots: [moved, posed, framed] })
    await updateShot(a.id, moved.id, moveSpot(photo, moved, 0.08, -0.02))
    const pose = editPose(photo, posed)
    pose.resize(390, 590)
    pose.pick('tay')
    pose.applyPreset(pose.presets.find(p => !p.active)!.id)
    pose.turnStart()
    pose.turn(25)
    pose.turnEnd()
    await updateShot(a.id, posed.id, applyPoseEdit(posed, pose))
    const frame = editShot(photo, framed)
    frame.resize(390, 580)
    frame.setFraming('can_mat')
    frame.setSide('trai')
    frame.setCameraHeight('ngang_mat')
    await updateShot(a.id, framed.id, applyShotEdit(framed, frame))

    const depth: SceneShot['depth'] = { kind: 'tien_canh', label: 'cành lá', box: [0, 600, 300, 1000] }
    await setShots(b.id, { shots: [
      makeShot('mine', 0, { mine: true, depth, depthOff: true }),
      makeShot('done', 0),
      makeShot('plain', 0, { depth, depthOff: true }),
    ] })
    const result = await sample('canh-mau/den-2.jpg')
    const resultId = await saveResult(b.id, 'done', { ...result, thumb: new Blob(['thumb'], { type: 'image/jpeg' }) })
    await db.customPoses.put(makeCustomPose('my-pose'))
    await setFavorite('my-pose', true)
    await markPoseShot('dung-tay-dut-tui')

    const capture = async () => {
      const scenes = []
      const images = []
      // So chuỗi mã hóa đủ từng byte vì toEqual trên ArrayBuffer có thể bỏ lọt ảnh khác nội dung.
      const pack = async (blob: Blob) => ({ type: blob.type, bytes: Buffer.from(await toBytes(blob)).toString('base64') })
      for (const id of [a.id, b.id, c.id]) {
        const scene = (await getScene(id))!
        const photos = await Promise.all(scene.photos.map(async p => ({ ...p, blob: await pack(p.blob) })))
        scenes.push({ ...scene, photos })
        for (const shot of scene.shots) {
          if (!shot.resultImageId) continue
          const image = (await getImage(shot.resultImageId))!
          images.push({ ...image, blob: await pack(image.blob), thumb: await pack(image.thumb) })
        }
      }
      return { scenes, images, states: await poseStates(), poses: await db.customPoses.toArray() }
    }
    const before = await capture()
    const shots = before.scenes[0]!.shots
    expect(shots[0]!.x).not.toBe(moved.x)
    expect(shots[1]!.edit).toBeTruthy()
    expect(shots[2]!.shot).toBeTruthy()
    expect(before.scenes[1]!.shots).toMatchObject([
      { mine: true }, { doneAt: expect.any(String), resultImageId: resultId }, { depthOff: true },
    ])
    expect(before.states).toEqual(expect.arrayContaining([
      expect.objectContaining({ favorite: true }), expect.objectContaining({ shotAt: expect.any(String) }),
    ]))
    const files = await exportBackup()
    await clearStore()
    for (const file of files) expect((await importBackup(file)).ok).toBe(true)
    expect(await capture()).toEqual(before)
  })

  it('kho 60 cảnh × 4 ảnh', async () => {
    for (let i = 0; i < 60; i++) {
      const photos = Array.from({ length: 4 }, () => makePhoto(randomBytes(1024 * 1024)))
      await createScene({ title: String(i), people: 1, photos })
    }
    const start = performance.now()
    const files = await exportBackup()
    const elapsed = performance.now() - start
    expect(files).toHaveLength(2)
    await clearStore()
    const restart = performance.now()
    for (const file of files) expect((await importBackup(file)).ok).toBe(true)
    const imported = performance.now() - restart
    console.log(`kho 60 cảnh × 4 ảnh, xuất ${elapsed.toFixed(0)} ms, nhập ${imported.toFixed(0)} ms, ${files.map(f => f.size).join(' + ')} byte`)
    expect(await db.scenes.count()).toBe(60)
    let count = 0
    await db.scenes.each(scene => { count += scene.photos.filter(p => p.blob.bytes.byteLength === 1024 * 1024).length })
    expect(count).toBe(240)
  }, 180_000)
})

describe('shouldRemind', () => {
  const now = new Date('2026-11-01T00:00:00Z')
  const ago = (days: number) => new Date(now.getTime() - days * 86400000).toISOString()
  const base = { now, scenes: 3, oldestAt: ago(40) }

  it('chưa đủ ba cảnh', () => {
    expect(shouldRemind({ ...base, scenes: 2 })).toBe(false)
  })
  it('quá ba mươi ngày kể từ lần xuất', () => {
    for (const days of [29, 30, 31]) {
      expect(shouldRemind({ ...base, lastExportAt: ago(days) })).toBe(days === 31)
    }
  })
  it('chưa xuất thì tính từ cảnh đầu tiên', () => {
    expect(shouldRemind({ ...base, oldestAt: ago(0) })).toBe(false)
    expect(shouldRemind(base)).toBe(true)
    expect(shouldRemind({ now, scenes: 3 })).toBe(false)
  })
  it('để sau ba mươi ngày', () => {
    expect(shouldRemind({ ...base, snoozedAt: ago(10) })).toBe(false)
    expect(shouldRemind({ ...base, snoozedAt: ago(31) })).toBe(true)
  })
  it('không nhắc khi ngày hỏng', () => {
    expect(shouldRemind({ ...base, lastExportAt: 'hỏng' })).toBe(false)
    expect(shouldRemind({ ...base, lastExportAt: '2024-02-31T00:00:00.000Z' })).toBe(false)
    expect(shouldRemind({ ...base, snoozedAt: 'hỏng' })).toBe(false)
  })
})
