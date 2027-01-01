// Lọc và tìm trong thư viện dáng (SPEC mục 10), và ghi bộ lọc lên đường dẫn: xem một dáng rồi quay lại thì bộ lọc còn nguyên.
import type { CustomPose, PoseState } from '../data/types'
import type { Framing, People, Pose, Prop } from '../ve'
import { PROP_NAME } from './names'
import { mustHave, standsFree } from './scene-text'

export interface LibraryFilter {
  text?: string
  people?: People
  prop?: Prop
  framing?: Framing
  favorite?: boolean
}

/** Tách thành từng chữ, bỏ dấu, bỏ hoa thường */
export const words = (text: string): string[] =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll('đ', 'd')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
/** Chữ để tìm ra một dáng: tên, thẻ người dùng tự ghi, và món đồ dáng đó phải có. "dựa" và "tựa" là một */
const wordsOf = (p: Pose): string[] =>
  words(
    [p.title, ...((p as Partial<CustomPose>).tags ?? []), ...(standsFree(p) ? [] : p.props.map((q) => PROP_NAME[q]))]
      .join(' ')
      .normalize('NFC')
      .toLowerCase()
      .replace(/[dt]ựa/gu, 'tựa dựa'),
  )

const COUNTS: Record<string, People> = { 1: 1, mot: 1, 2: 2, hai: 2, 3: 3, ba: 3 }
/** Chữ đã gõ. "hai người", "3 người" là số người mẫu, không phải chữ trong tên dáng */
function readText(text: string): { typed: string[]; count?: People } {
  const all = words(text),
    at = all.findIndex((w, i) => COUNTS[w] && all[i + 1] === 'nguoi')
  return at < 0 ? { typed: all } : { typed: all.toSpliced(at, 2), count: COUNTS[all[at]!] }
}

/** Đúng mọi điều đã chọn, giữ thứ tự của bộ dáng */
export function filterPoses(poses: readonly Pose[], states: PoseState[], f: LibraryFilter): Pose[] {
  const { typed, count } = readText(f.text ?? ''),
    liked = new Set(states.filter((s) => s.favorite).map((s) => s.poseId)),
    named = (p: Pose) => {
      const known = wordsOf(p)
      return typed.every((t) => known.some((w) => w.startsWith(t)))
    }
  return poses.filter(
    (p) =>
      !(p as Partial<CustomPose>).deletedAt &&
      (!f.people || p.people === f.people) &&
      (!count || p.people === count) &&
      (!f.prop || p.props.includes(f.prop)) &&
      (!f.framing || p.photo.framing === f.framing) &&
      (!f.favorite || liked.has(p.id)) &&
      named(p),
  )
}

/** Đang lọc theo món đồ: dáng phải có món đó trước, dáng cũng dùng được ở đó sau, mỗi nhóm một dòng chữ. Không lọc thì là một nhóm không có dòng nào */
export function byNeed(shown: readonly Pose[], prop: Prop | undefined): [line: string | null, poses: Pose[]][] {
  if (!prop) return [[null, [...shown]]]
  const needs = (p: Pose) => mustHave(p) === prop,
    groups: [string, Pose[]][] = [
      [`Cần ${PROP_NAME[prop].toLowerCase()}`, shown.filter(needs)],
      ['Cũng hợp', shown.filter((p) => !needs(p))],
    ]
  return groups.filter(([, list]) => list.length)
}

/* ---------- Bộ lọc trên đường dẫn ---------- */
// Mới mở thì lọc 1 người như mẫu 11, đường dẫn để trống. Cỡ khung chưa có nút trên màn nên không ghi
const ANY = 'het'
export function readFilter(params: URLSearchParams): LibraryFilter {
  const people = params.get('nguoi'),
    prop = params.get('do'),
    text = params.get('chu')
  return {
    ...(people === ANY ? {} : { people: people === '2' || people === '3' ? (+people as People) : 1 }),
    ...(prop && Object.hasOwn(PROP_NAME, prop) ? { prop: prop as Prop } : {}),
    ...(params.get('tim') === '1' ? { favorite: true } : {}),
    ...(text ? { text } : {}),
  }
}
export function writeFilter(params: URLSearchParams, f: LibraryFilter): URLSearchParams {
  const next = new URLSearchParams(params)
  for (const [name, value] of [
    ['nguoi', f.people === 1 ? '' : String(f.people ?? ANY)],
    ['do', f.prop],
    ['tim', f.favorite ? '1' : ''],
    ['chu', f.text],
  ] as const)
    if (value) next.set(name, value)
    else next.delete(name)
  return next
}
