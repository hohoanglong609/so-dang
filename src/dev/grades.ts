// Bảng chấm của trang #/thu/ai: cộng dồn qua nhiều cảnh, giữ trong máy, xếp theo model. Không có ảnh, không có khóa.
import { z } from 'zod'
import type { FailReason } from '../ai/analyze'

/** Cảnh mẫu là câu trả lời soạn sẵn: để nhóm riêng, một dòng duy nhất, không lẫn vào số của model thật */
export const SAMPLE_ID = 'mau'
export const SAMPLE_MODEL = 'ket-qua-mau'
export const ALL_MODELS = 'moi-model'
/** Mốc qua đợt 2 trong viec/dot-1.md: 8 trong 10 chỗ, 8 trong 10 cảnh, chấm đủ 10 cảnh */
export const NEED_SCENES = 10
const passes = (good: number, all: number) => all > 0 && good * 10 >= all * 8

const Spot = z.object({
  poseId: z.string(),
  /** Tấm số mấy, đếm từ 1 */
  photo: z.number(),
  /** Khung AI trả về: [ymin, xmin, ymax, xmax], 0..1000 */
  box: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  place: z.boolean(),
  size: z.boolean(),
  want: z.boolean(),
  /** Người chấm đã phải kéo người sang chỗ khác */
  moved: z.boolean(),
  doubtful: z.boolean(),
})
const Scene = z.object({
  id: z.string(),
  /** Bộ ảnh đã hỏi. Hỏi lại cùng bộ ảnh thì cùng giá trị. Không có thì dòng này là một cảnh riêng */
  set: z.string().optional(),
  at: z.string(),
  model: z.string(),
  people: z.number(),
  photoCount: z.number(),
  ms: z.number(),
  /** Đã chấm. Cảnh chưa chấm thì có trong bảng nhưng không cộng vào mốc */
  graded: z.boolean(),
  spots: z.array(Spot),
  dropped: z.array(z.string()),
})
const Fail = z.object({
  at: z.string(),
  model: z.string(),
  reason: z.enum(['no_key', 'bad_key', 'quota', 'timeout', 'network', 'bad_result', 'cancelled']) satisfies z.ZodType<FailReason>,
  detail: z.string(),
})
export type SpotGrade = z.infer<typeof Spot>
export type SceneGrade = z.infer<typeof Scene>
export type FailGrade = z.infer<typeof Fail>
export interface GradeTable {
  version: 1
  scenes: SceneGrade[]
  fails: FailGrade[]
}
export const EMPTY: GradeTable = { version: 1, scenes: [], fails: [] }

/** Nhận ra một bộ ảnh, kể cả khi chọn lại hoặc chọn khác thứ tự. Tính bằng tay vì crypto.subtle không có khi mở app qua Wi-Fi trong nhà */
export const photoSet = (photos: ArrayBuffer[]): string =>
  photos
    .map((p) => {
      let h = 0x811c9dc5
      for (const b of new Uint8Array(p)) h = Math.imul(h ^ b, 0x01000193)
      return (h >>> 0).toString(16)
    })
    .sort()
    .join('-')

/* ---------- Chấm ---------- */
/** Cảnh đã có trong bảng thì giữ nguyên dấu đã chấm */
export const addScene = (t: GradeTable, s: SceneGrade): GradeTable => (t.scenes.some((q) => q.id === s.id) ? t : { ...t, scenes: [...t.scenes, s] })
export const addFail = (t: GradeTable, f: FailGrade): GradeTable => ({ ...t, fails: [...t.fails, f] })
const change = (t: GradeTable, id: string, f: (s: SceneGrade) => SceneGrade): GradeTable => ({ ...t, scenes: t.scenes.map((s) => (s.id === id ? f(s) : s)) })
/** Bấm một trong ba nút là cảnh được tính. Chỉ kéo người thì chưa */
export const gradeSpot = (t: GradeTable, id: string, index: number, patch: Partial<Pick<SpotGrade, 'place' | 'size' | 'want' | 'moved'>>): GradeTable =>
  change(t, id, (s) => ({
    ...s,
    graded: s.graded || 'place' in patch || 'size' in patch || 'want' in patch,
    spots: s.spots.map((q, i) => (i === index ? { ...q, ...patch } : q)),
  }))
/** Chấm xong mà không chỗ nào đạt. Không ghi những cảnh này thì bảng đẹp hơn sự thật */
export const closeScene = (t: GradeTable, id: string): GradeTable => change(t, id, (s) => ({ ...s, graded: true }))

/* ---------- Cộng dồn ---------- */
export interface ModelTotal {
  model: string
  sample: boolean
  /** Số cảnh đã chấm. Hỏi lại cùng bộ ảnh vẫn là một cảnh */
  scenes: number
  /** Số câu trả lời đã chấm. Hai mốc tính trên số này, nên hỏi lại cho tới khi đẹp cũng không giấu được lần xấu */
  answers: number
  /** Số cảnh AI đã trả lời mà chưa chấm */
  waiting: number
  spots: number
  /** Vừa đúng chỗ vừa đúng cỡ */
  good: number
  /** Số câu trả lời có ít nhất một chỗ muốn chụp theo */
  want: number
  moved: number
  doubtful: number
  /** Số chỗ AI đặt hỏng, app phải bỏ */
  dropped: number
  averageMs: number | null
  fails: Partial<Record<FailReason, number>>
  spotsPass: boolean
  scenesPass: boolean
  enough: boolean
}
function add(model: string, all: SceneGrade[], failed: FailGrade[]): ModelTotal {
  const done = all.filter((s) => s.graded),
    spots = done.flatMap((s) => s.spots),
    scenes = new Set(done.map((s) => s.set ?? s.id)).size,
    good = spots.filter((s) => s.place && s.size).length,
    want = done.filter((s) => s.spots.some((q) => q.want)).length,
    fails: ModelTotal['fails'] = {}
  for (const f of failed) fails[f.reason] = (fails[f.reason] ?? 0) + 1
  return {
    model,
    sample: model === SAMPLE_MODEL,
    scenes,
    answers: done.length,
    waiting: all.length - done.length,
    spots: spots.length,
    good,
    want,
    moved: spots.filter((s) => s.moved).length,
    doubtful: spots.filter((s) => s.doubtful).length,
    dropped: done.reduce((n, s) => n + s.dropped.length, 0),
    averageMs: all.length ? Math.round(all.reduce((n, s) => n + s.ms, 0) / all.length) : null,
    fails,
    spotsPass: passes(good, spots.length),
    scenesPass: passes(want, done.length),
    enough: scenes >= NEED_SCENES,
  }
}
export function summarize(t: GradeTable): ModelTotal[] {
  const models = [...new Set([...t.scenes, ...t.fails].map((q) => q.model))],
    of = <T extends { model: string }>(list: T[], model: string) => list.filter((q) => q.model === model)
  return models.map((m) => add(m, of(t.scenes, m), of(t.fails, m))).sort((a, b) => +a.sample - +b.sample || b.scenes - a.scenes || a.model.localeCompare(b.model))
}
/** Cộng mọi model thật. App tự đổi model khi có model bận, nên mốc qua đợt 2 xét trên số này. Mới có một model trả lời thì không cần */
export function overall(t: GradeTable): ModelTotal | null {
  const real = t.scenes.filter((s) => s.model !== SAMPLE_MODEL)
  return new Set(real.map((s) => s.model)).size > 1 ? add(ALL_MODELS, real, t.fails) : null
}

/* ---------- Cất trong máy ---------- */
const PLACE = 'so-dang.bang-cham-ai'
/** Nội dung hỏng thì bỏ phần hỏng, giữ phần đọc được */
export function readTable(raw: string | null): GradeTable {
  let json: { scenes?: unknown; fails?: unknown } | null = null
  try {
    json = JSON.parse(raw ?? 'null')
  } catch {
    return EMPTY
  }
  const list = <T>(v: unknown, kind: z.ZodType<T>): T[] =>
      Array.isArray(v)
        ? v.flatMap((q) => {
            const r = kind.safeParse(q)
            return r.success ? [r.data] : []
          })
        : [],
    scenes = list(json?.scenes, Scene)
  return { version: 1, scenes: scenes.filter((s, i) => scenes.findIndex((q) => q.id === s.id) === i), fails: list(json?.fails, Fail) }
}
// Chế độ riêng tư chặn cả việc nhắc tới localStorage, nên lấy qua hàm để bắt được lỗi
export function loadTable(storage: () => Storage = () => localStorage): GradeTable {
  try {
    return readTable(storage().getItem(PLACE))
  } catch {
    return EMPTY
  }
}
/** false: máy không cho cất hoặc hết chỗ */
export function saveTable(t: GradeTable, storage: () => Storage = () => localStorage): boolean {
  try {
    storage().setItem(PLACE, JSON.stringify(t))
    return true
  } catch {
    return false
  }
}

/* ---------- Tải về ---------- */
export const exportTable = (t: GradeTable, now: Date): string =>
  JSON.stringify({ kind: 'so-dang/bang-cham-ai', version: 1, exportedAt: now.toISOString(), totals: summarize(t), overall: overall(t), scenes: t.scenes, fails: t.fails }, null, 2)
