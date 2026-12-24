// Chọn nhanh: ba câu hỏi rồi ra 3 dáng, không cần ảnh, không cần mạng. SPEC mục 7.
// Câu trả lời và các dáng đã ra nằm trong đường dẫn: quay lại là về câu trước, xem một dáng rồi quay ra vẫn gặp đúng ba dáng cũ.
import type { PoseState } from '../data/types'
import { poseById, type People, type Place, type Pose, type Prop } from '../ve'
import { PEOPLE_NAME, PLACE_NAME, PROP_NAME } from './names'
import { pickPoses, type PickQuery } from './pick'

export interface Question {
  key: 'noi' | 'dua' | 'nguoi'
  ask: string
  options: readonly (readonly [value: string, name: string])[]
}
export const QUESTIONS: readonly Question[] = [
  { key: 'noi', ask: 'Đang ở đâu?', options: Object.entries(PLACE_NAME) },
  { key: 'dua', ask: 'Có gì để dựa vào?', options: Object.entries(PROP_NAME) },
  { key: 'nguoi', ask: 'Mấy người?', options: Object.entries(PEOPLE_NAME) },
]
const SKIPPED = 'bo-qua'
const SHOWN = 3

/** Đang ở câu nào, đã trả lời gì. question là null khi đã qua đủ ba câu */
export function readPick(params: URLSearchParams): { question: Question | null; query: PickQuery; seen: string[] } {
  const said = ({ key, options }: Question) => options.find(([value]) => value === params.get(key))?.[0],
    [place, prop, people] = QUESTIONS.map(said) as [Place?, Prop?, string?],
    query: PickQuery = { ...(place ? { place } : {}), ...(prop ? { prop } : {}), people: Number(people ?? 1) as People }
  return {
    question: QUESTIONS.find((q) => !said(q) && params.get(q.key) !== SKIPPED) ?? null,
    query,
    seen: (params.get('dang') ?? '').split(',').filter((id) => poseById(id)?.people === query.people),
  }
}

/** value là null khi bấm "Bỏ qua" */
export function answer(params: URLSearchParams, { key }: Question, value: string | null): URLSearchParams {
  const next = new URLSearchParams(params)
  next.set(key, value ?? SKIPPED)
  next.delete('dang')
  return next
}

/** Đường dẫn của câu liền trước. null: đang ở câu đầu */
export function askAgain(params: URLSearchParams): URLSearchParams | null {
  const { question } = readPick(params),
    at = question ? QUESTIONS.indexOf(question) : QUESTIONS.length
  if (!at) return null
  const next = new URLSearchParams(params)
  for (const { key } of QUESTIONS.slice(at - 1)) next.delete(key)
  next.delete('dang')
  return next
}

/** Các dáng đang hiện là ba dáng cuối trong danh sách đã ra */
export const shownNow = (seen: readonly string[]): string[] => seen.slice(-SHOWN)

/** Danh sách đã ra sau khi thêm ba dáng chưa thấy. Hết dáng mới thì bắt đầu vòng khác, dáng đang hiện chỉ lấy lại khi không còn dáng nào */
export function showNext(poses: readonly Pose[], q: PickQuery, states: PoseState[], now: number, seen: readonly string[]): string[] {
  const pick = (skip: readonly string[]) => pickPoses(poses, q, states, now, [...skip]).map((p) => p.id),
    fresh = pick(seen)
  if (fresh.length === SHOWN) return [...seen, ...fresh]
  for (const skip of [shownNow(seen), []]) fresh.push(...pick([...fresh, ...skip]).slice(0, SHOWN - fresh.length))
  return fresh
}
