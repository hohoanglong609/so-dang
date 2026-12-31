// Khuôn file sao lưu, các hàm thuần, xuất và đọc kiểm file zip sao lưu.
import JSZip from 'jszip'
import { z } from 'zod'
import { isFigure } from '../ve'
import { db } from './db'
import { toBytes } from './images'
import { withRevive } from './revive'
import { isSample } from './sample-scene'

export const APP = 'so-dang'
export const VERSION = 1
export const PART_LIMIT = 150 * 1024 * 1024
export const NOT_BACKUP = 'File này không phải bản sao lưu của app.'

export function isQuotaError(e: unknown): boolean {
  if (typeof e !== 'object' || e === null) return false
  const error = e as { name?: unknown; inner?: { name?: unknown } | null }
  return error.name === 'QuotaExceededError' || error.inner?.name === 'QuotaExceededError'
}

export const fullMessage = (n: number): string => `Máy hết chỗ. Đã nhập ${n} cảnh, phần còn lại chưa nhập.`

/** Đường dẫn và kiểu ảnh trong file zip */
export interface FileRef {
  file: string
  type: string
}

const two = (n: number) => String(n).padStart(2, '0')

/** Đặt tên file sao lưu theo ngày giờ trong máy, có thể kèm số phần */
export function backupName(day: Date, part?: number): string {
  const date = `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`
  const suffix = part === undefined ? '' : `-${part}`
  return `${APP}-${date}${suffix}.zip`
}

// Dùng looseObject để giữ nguyên các trường app chưa khai báo, phòng bản sau thêm trường
const photoSchema = z.looseObject({
  id: z.string(),
  width: z.number(),
  height: z.number(),
  focal35: z.number(),
  horizon: z.number(),
  file: z.string(),
  type: z.string(),
})

const sceneSchema = z.looseObject({
  id: z.string(),
  title: z.string(),
  people: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  photos: z.array(photoSchema),
  shots: z.array(z.unknown()),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().optional(),
})

const customPoseSchema = z.looseObject({
  id: z.string(),
  basePoseId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const poseStateSchema = z.looseObject({
  poseId: z.string(),
  favorite: z.boolean(),
  shotAt: z.string().optional(),
  updatedAt: z.string(),
})

const imageSchema = z.looseObject({
  id: z.string(),
  kind: z.enum(['dang_mau', 'da_chup']),
  width: z.number(),
  height: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
  file: z.string(),
  type: z.string(),
  thumbFile: z.string(),
  thumbType: z.string(),
})

export const backupSchema = z.looseObject({
  app: z.literal(APP),
  version: z.number(),
  exportedAt: z.string(),
  part: z.number(),
  parts: z.number(),
  scenes: z.array(sceneSchema),
  customPoses: z.array(customPoseSchema),
  poseStates: z.array(poseStateSchema),
  images: z.array(imageSchema),
})

export type BackupData = z.infer<typeof backupSchema>

/** Chia các món thành nhóm theo thứ tự cũ sao cho mỗi nhóm không vượt giới hạn. Món quá cỡ đứng một mình */
export function groupBySize<T extends { bytes: number }>(items: T[], limit: number, first = 0): T[][] {
  const groups: T[][] = [[]]
  let used = first
  for (const item of items) {
    if (used > 0 && used + item.bytes > limit) {
      groups.push([item])
      used = item.bytes
    } else {
      groups[groups.length - 1]!.push(item)
      used += item.bytes
    }
  }
  return groups
}

export type MergeChoice = 'add' | 'update' | 'keep'

/** So updatedAt theo thời điểm thật: bản vào mới hơn hẳn thì cập nhật, còn lại giữ bản trong máy */
export function pickNewer(local: { updatedAt: string } | undefined, incoming: { updatedAt: string }): MergeChoice {
  if (!local) return 'add'
  const next = Date.parse(incoming.updatedAt)
  if (Number.isNaN(next)) return 'keep'
  return next > Date.parse(local.updatedAt) ? 'update' : 'keep'
}

const extOf = (type: string): string => {
  if (type === 'image/jpeg') return 'jpg'
  if (type === 'image/png') return 'png'
  if (type === 'image/webp') return 'webp'
  return 'bin'
}

const imageBytes = async (id: string): Promise<number> => {
  const rawImage = await db.images.get(id)
  if (!rawImage || rawImage.deletedAt) return 0
  return rawImage.blob.bytes.byteLength + rawImage.thumb.bytes.byteLength
}

/** Xuất toàn bộ cảnh thật, cảnh đã xóa, dáng riêng, trạng thái dáng và ảnh liên quan thành các file zip STORE theo nhóm cảnh trọn vẹn. */
export async function exportBackup(onProgress?: (done: number, total: number) => void, partLimit = PART_LIMIT): Promise<File[]> {
  return withRevive(async () => {
    const now = new Date()
    const encoder = new TextEncoder()
    const sceneIds = (await db.scenes.toCollection().primaryKeys()).filter((id) => !isSample(id))
    const [customPoses, poseStates] = await Promise.all([db.customPoses.toArray(), db.poseStates.toArray()])
    const coverImageIds = new Set<string>()
    for (const pose of customPoses) {
      if (pose.coverImageId) coverImageIds.add(pose.coverImageId)
    }

    // Lượt một: chỉ giữ { id, bytes } để không kéo hết ảnh lên bộ nhớ cùng lúc
    let poseBytes = 0
    if (customPoses.length > 0) poseBytes += encoder.encode(JSON.stringify(customPoses)).byteLength
    if (poseStates.length > 0) poseBytes += encoder.encode(JSON.stringify(poseStates)).byteLength
    for (const imageId of coverImageIds) {
      poseBytes += await imageBytes(imageId)
    }

    const sceneSizes: { id: string; bytes: number }[] = []
    for (const id of sceneIds) {
      const rawScene = await db.scenes.get(id)
      if (!rawScene) continue
      let bytes = 0
      for (const p of rawScene.photos) bytes += p.blob.bytes.byteLength
      const resultImageIds = new Set<string>()
      for (const shot of rawScene.shots) {
        if (shot.resultImageId) resultImageIds.add(shot.resultImageId)
      }
      for (const imageId of resultImageIds) {
        bytes += await imageBytes(imageId)
      }
      sceneSizes.push({ id, bytes })
    }

    const groups = groupBySize(sceneSizes, partLimit, poseBytes)
    const total = sceneSizes.length
    const parts = groups.length
    const files: File[] = []
    let done = 0

    // Lượt hai: dựng xong zip từng nhóm mới sang nhóm sau; phần dáng chỉ vào zip đầu
    onProgress?.(0, total)
    for (let g = 0; g < groups.length; g++) {
      const zip = new JSZip()
      const scenes: BackupData['scenes'] = []
      const groupImageIds = new Set<string>(g === 0 ? coverImageIds : [])

      for (const { id } of groups[g]!) {
        const rawScene = await db.scenes.get(id)
        if (!rawScene) {
          done++
          onProgress?.(done, total)
          continue
        }
        const photos: BackupData['scenes'][number]['photos'] = []
        for (const p of rawScene.photos) {
          const { blob, ...rest } = p
          const file = `images/${rawScene.id}/${rest.id}.${extOf(blob.type)}`
          zip.file(file, blob.bytes, { compression: 'STORE' })
          photos.push({ ...rest, file, type: blob.type })
        }
        for (const shot of rawScene.shots) {
          if (shot.resultImageId) groupImageIds.add(shot.resultImageId)
        }
        scenes.push({ ...rawScene, photos })
        done++
        onProgress?.(done, total)
      }

      const images: BackupData['images'] = []
      for (const imageId of groupImageIds) {
        const rawImage = await db.images.get(imageId)
        if (!rawImage || rawImage.deletedAt) continue
        const { blob, thumb, ...rest } = rawImage
        const file = `images/luu/${rest.id}.${extOf(blob.type)}`
        const thumbFile = `images/luu/${rest.id}-nho.${extOf(thumb.type)}`
        zip.file(file, blob.bytes, { compression: 'STORE' })
        zip.file(thumbFile, thumb.bytes, { compression: 'STORE' })
        images.push({ ...rest, file, type: blob.type, thumbFile, thumbType: thumb.type })
      }

      const data = {
        app: APP,
        version: VERSION,
        exportedAt: now.toISOString(),
        part: g + 1,
        parts,
        scenes,
        customPoses: g === 0 ? customPoses : [],
        poseStates: g === 0 ? poseStates : [],
        images,
      }
      zip.file('data.json', JSON.stringify(data), { compression: 'STORE' })
      const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'STORE' })
      const name = parts === 1 ? backupName(now) : backupName(now, g + 1)
      files.push(new File([new Uint8Array(bytes)], name, { type: 'application/zip' }))
    }

    return files
  })
}

export interface ReadPhoto {
  id: string
  width: number
  height: number
  focal35: number
  horizon: number
  blob: Blob
  [x: string]: unknown
}

export interface ReadScene {
  id: string
  title: string
  people: 1 | 2 | 3
  photos: ReadPhoto[]
  shots: unknown[]
  createdAt: string
  updatedAt: string
  deletedAt?: string
  [x: string]: unknown
}

export interface ReadImage {
  id: string
  kind: 'dang_mau' | 'da_chup'
  width: number
  height: number
  createdAt: string
  updatedAt: string
  blob: Blob
  thumb: Blob
  [x: string]: unknown
}

export interface ReadData {
  app: typeof APP
  version: number
  exportedAt: string
  part: number
  parts: number
  scenes: ReadScene[]
  customPoses: BackupData['customPoses']
  poseStates: BackupData['poseStates']
  images: ReadImage[]
}

const missingBlob = () => new Blob([], { type: 'image/jpeg' })

const readBlob = async (zip: JSZip, path: string, type: string): Promise<Blob> => {
  const entry = zip.file(path)
  if (!entry || entry.dir) return missingBlob()
  const bytes = await entry.async('uint8array')
  return new Blob([new Uint8Array(bytes)], { type })
}

const cleanShot = (shot: unknown, people: number): unknown => {
  if (!shot || typeof shot !== 'object') return shot
  const s = shot as Record<string, unknown>
  if (s.edit !== null && s.edit !== undefined && typeof s.edit === 'object' && !isFigure((s.edit as Record<string, unknown>).figure, people)) {
    const { edit: _dropped, ...rest } = s
    return rest
  }
  return shot
}

const cleanPose = (pose: BackupData['customPoses'][number]): BackupData['customPoses'][number] => {
  if ('figure' in pose && pose.figure !== undefined && !isFigure(pose.figure)) {
    const { figure: _dropped, ...rest } = pose
    return rest as BackupData['customPoses'][number]
  }
  return pose
}

/** Đọc và kiểm tra file sao lưu zip, dựng lại Blob ảnh và lọc khung xương hỏng / cảnh mẫu; không ghi vào kho. */
export async function readBackup(file: Blob): Promise<{ ok: true; data: ReadData } | { ok: false; reason: string }> {
  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer())
  } catch {
    return { ok: false, reason: NOT_BACKUP }
  }

  const dataEntry = zip.file('data.json')
  if (!dataEntry || dataEntry.dir) return { ok: false, reason: NOT_BACKUP }

  let raw: unknown
  try {
    raw = JSON.parse(await dataEntry.async('string'))
  } catch {
    return { ok: false, reason: NOT_BACKUP }
  }

  const parsed = backupSchema.safeParse(raw)
  if (!parsed.success || parsed.data.app !== APP || parsed.data.version !== VERSION) {
    return { ok: false, reason: NOT_BACKUP }
  }

  const { app, version, exportedAt, part, parts } = parsed.data
  const scenes: ReadScene[] = []
  for (const scene of parsed.data.scenes) {
    if (isSample(scene.id)) continue
    const photos: ReadPhoto[] = []
    for (const p of scene.photos) {
      const { file: path, type, ...rest } = p
      photos.push({ ...rest, blob: await readBlob(zip, path, type) })
    }
    const shots = scene.shots.map((shot) => cleanShot(shot, scene.people))
    scenes.push({ ...scene, photos, shots })
  }

  const customPoses = parsed.data.customPoses.map(cleanPose)
  const poseStates = parsed.data.poseStates
  const images: ReadImage[] = []
  for (const img of parsed.data.images) {
    const { file: path, type, thumbFile, thumbType, ...rest } = img
    const blob = await readBlob(zip, path, type)
    const thumb = await readBlob(zip, thumbFile, thumbType)
    images.push({ ...rest, blob, thumb })
  }

  return {
    ok: true,
    data: { app, version, exportedAt, part, parts, scenes, customPoses, poseStates, images },
  }
}

// Phải giữ giống hệt interface Packed trong src/data/db.ts
export type Packed = { bytes: ArrayBuffer; type: string }

export interface StoredPhoto {
  id: string
  width: number
  height: number
  focal35: number
  horizon: number
  blob: Packed
  [x: string]: unknown
}

export interface StoredScene {
  id: string
  title: string
  people: 1 | 2 | 3
  photos: StoredPhoto[]
  shots: unknown[]
  createdAt: string
  updatedAt: string
  deletedAt?: string
  [x: string]: unknown
}

export interface StoredImageRow {
  id: string
  kind: 'dang_mau' | 'da_chup'
  width: number
  height: number
  createdAt: string
  updatedAt: string
  blob: Packed
  thumb: Packed
  [x: string]: unknown
}

export interface StoredBackup {
  app: typeof APP
  version: number
  exportedAt: string
  part: number
  parts: number
  scenes: StoredScene[]
  customPoses: BackupData['customPoses']
  poseStates: BackupData['poseStates']
  images: StoredImageRow[]
}

const pack = async (blob: Blob): Promise<Packed> => ({ bytes: await toBytes(blob), type: blob.type })

/** Đổi toàn bộ Blob trong ReadData sang { bytes, type } trước khi mở phiên ghi IndexedDB; không ghi vào kho. */
export async function toStored(data: ReadData): Promise<StoredBackup> {
  const scenes: StoredScene[] = []
  for (const scene of data.scenes) {
    const photos: StoredPhoto[] = []
    for (const photo of scene.photos) {
      photos.push({ ...photo, blob: await pack(photo.blob) })
    }
    scenes.push({ ...scene, photos })
  }

  const images: StoredImageRow[] = []
  for (const img of data.images) {
    images.push({ ...img, blob: await pack(img.blob), thumb: await pack(img.thumb) })
  }

  return { ...data, scenes, images }
}

const resultIdsOf = (shots: unknown[]): string[] =>
  shots.flatMap((shot) => {
    if (!shot || typeof shot !== 'object') return []
    const id = (shot as { resultImageId?: unknown }).resultImageId
    return typeof id === 'string' && id ? [id] : []
  })

const toDeleted = (scene: StoredScene): StoredScene => {
  const { offer: _offer, ...rest } = scene
  return { ...rest, photos: [], shots: [] }
}

/** Ghi một cảnh kèm ảnh đã chụp trong một phiên ghi; cảnh đã có trong máy thì so updatedAt bằng pickNewer. Cảnh có deletedAt chỉ ghi dòng đã xóa (photos, shots rỗng, bỏ offer), không ghi results; khi update thì xóa ảnh đã chụp cũ không còn dùng. */
export function writeScene(scene: StoredScene, results: StoredImageRow[]): Promise<MergeChoice> {
  return db.transaction('rw', db.scenes, db.cards, db.images, async () => {
    const local = await db.scenes.get(scene.id)
    const choice = pickNewer(local, scene)
    if (choice === 'keep') return 'keep'
    const next = scene.deletedAt ? toDeleted(scene) : scene
    await db.scenes.put(next as unknown as Parameters<typeof db.scenes.put>[0])
    if (!scene.deletedAt) {
      await db.images.bulkPut(results as unknown as Parameters<typeof db.images.bulkPut>[0])
    }
    await db.cards.delete(scene.id)
    if (choice === 'update' && local) {
      const left = new Set(resultIdsOf(next.shots))
      const dropped = resultIdsOf(local.shots).filter((id) => !left.has(id))
      if (dropped.length > 0) {
        await db.images
          .where('id')
          .anyOf(dropped)
          .filter((i) => i.kind === 'da_chup')
          .delete()
      }
    }
    return choice
  })
}

/** Ghi dáng riêng, trạng thái dáng và ảnh bìa dáng trong một phiên ghi; mỗi dòng so updatedAt bằng pickNewer. Chỉ ghi ảnh kind 'dang_mau' và không bao giờ ghi đè dòng kind 'da_chup'. */
export function writePoses(
  customPoses: StoredBackup['customPoses'],
  poseStates: StoredBackup['poseStates'],
  covers: StoredImageRow[],
): Promise<void> {
  return db.transaction('rw', db.customPoses, db.poseStates, db.images, async () => {
    for (const pose of customPoses) {
      const local = await db.customPoses.get(pose.id)
      if (pickNewer(local, pose) !== 'keep') {
        await db.customPoses.put(pose as unknown as Parameters<typeof db.customPoses.put>[0])
      }
    }
    for (const state of poseStates) {
      const local = await db.poseStates.get(state.poseId)
      if (pickNewer(local, state) !== 'keep') {
        await db.poseStates.put(state as unknown as Parameters<typeof db.poseStates.put>[0])
      }
    }
    for (const cover of covers) {
      if (cover.kind !== 'dang_mau') continue
      const local = await db.images.get(cover.id)
      if (local?.kind === 'da_chup') continue
      if (pickNewer(local, cover) !== 'keep') {
        await db.images.put(cover as unknown as Parameters<typeof db.images.put>[0])
      }
    }
  })
}

/** Nhập một file sao lưu zip vào kho: đọc kiểm, đổi hết ảnh trước, ghi phần dáng rồi ghi từng cảnh theo đúng thứ tự trong file; cảnh đã xóa vẫn ghi nhưng không đếm. */
export function importBackup(
  file: Blob,
): Promise<{ ok: true; added: number; updated: number; kept: number } | { ok: false; reason: string }> {
  return withRevive(async () => {
    const read = await readBackup(file)
    if (!read.ok) return read

    const stored = await toStored(read.data)
    const covers = stored.images.filter((img) => img.kind === 'dang_mau')
    try {
      await writePoses(stored.customPoses, stored.poseStates, covers)
    } catch (error) {
      if (isQuotaError(error)) return { ok: false, reason: fullMessage(0) }
      throw error
    }

    let added = 0
    let updated = 0
    let kept = 0
    for (const scene of stored.scenes) {
      const ids = new Set(resultIdsOf(scene.shots))
      const results = stored.images.filter((img) => img.kind === 'da_chup' && ids.has(img.id))
      let choice: MergeChoice
      try {
        choice = await writeScene(scene, results)
      } catch (error) {
        if (isQuotaError(error)) return { ok: false, reason: fullMessage(added + updated) }
        throw error
      }
      if (!scene.deletedAt) {
        if (choice === 'add') added++
        else if (choice === 'update') updated++
        else kept++
      }
    }

    return { ok: true, added, updated, kept }
  })
}

