// Khuôn file sao lưu và các hàm thuần. Chưa đụng kho dữ liệu và chưa đóng/mở zip.
import { z } from 'zod'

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
