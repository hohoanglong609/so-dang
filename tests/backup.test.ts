// Khung file sao lưu và các hàm thuần: đặt tên file, kiểm bằng zod, chia nhóm theo cỡ, chọn bản mới hơn.
import { describe, expect, it } from 'vitest'
import { APP, backupName, backupSchema, groupBySize, NOT_BACKUP, PART_LIMIT, pickNewer, VERSION } from '../src/data/backup'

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
