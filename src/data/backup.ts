// Khuôn file sao lưu, các hàm thuần và xuất file zip sao lưu.
import JSZip from 'jszip'
import { z } from 'zod'
import { db } from './db'
import { withRevive } from './revive'
import { isSample } from './sample-scene'

export const APP = 'so-dang'
export const VERSION = 1
export const PART_LIMIT = 150 * 1024 * 1024
export const NOT_BACKUP = 'File này không phải bản sao lưu của app.'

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

/** Xuất toàn bộ cảnh thật, cảnh đã xóa, dáng riêng, trạng thái dáng và ảnh liên quan thành file zip STORE. */
export async function exportBackup(onProgress?: (done: number, total: number) => void, partLimit = PART_LIMIT): Promise<File[]> {
  // Việc 3 mới chia nhiều phần theo partLimit
  void partLimit
  return withRevive(async () => {
    const zip = new JSZip()
    const now = new Date()
    const sceneIds = (await db.scenes.toCollection().primaryKeys()).filter((id) => !isSample(id))
    const total = sceneIds.length
    const [customPoses, poseStates] = await Promise.all([db.customPoses.toArray(), db.poseStates.toArray()])
    const usedImageIds = new Set<string>()
    for (const pose of customPoses) {
      if (pose.coverImageId) usedImageIds.add(pose.coverImageId)
    }

    const scenes: BackupData['scenes'] = []
    onProgress?.(0, total)
    for (let i = 0; i < sceneIds.length; i++) {
      // Đọc từng cảnh một để không kéo hết ảnh gốc lên bộ nhớ cùng lúc
      const rawScene = await db.scenes.get(sceneIds[i]!)
      if (!rawScene) {
        onProgress?.(i + 1, total)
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
        if (shot.resultImageId) usedImageIds.add(shot.resultImageId)
      }
      scenes.push({ ...rawScene, photos })
      onProgress?.(i + 1, total)
    }

    const images: BackupData['images'] = []
    for (const imageId of usedImageIds) {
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
      part: 1,
      parts: 1,
      scenes,
      customPoses,
      poseStates,
      images,
    }
    zip.file('data.json', JSON.stringify(data), { compression: 'STORE' })
    const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'STORE' })
    return [new File([new Uint8Array(bytes)], backupName(now), { type: 'application/zip' })]
  })
}
