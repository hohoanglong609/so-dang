// Nối ảnh, AI, phần bù và cơ sở dữ liệu. AI im hay hỏng thì cảnh vẫn có ba chỗ đứng, và chỗ người dùng đã chỉnh thì không gợi ý nào được thay.
import { analyzeScene, type FailReason } from '../ai/analyze'
import { askOrder } from '../ai/models'
import { placeShot, type AiScene } from '../ai/read-result'
import { newId } from '../core/id'
import { isKept } from '../core/kept'
import { ENOUGH, fillShots, pickPoses, type PlacedSpot } from '../core/pick'
import { getScene, poseStates, SCENE_GONE, setShots, type ScenePatch, type StoredScene } from '../data/db'
import { shrink, toBase64 } from '../data/images'
import { hold } from '../data/revive'
import { loadSettings } from '../data/settings'
import type { AiOffer, PoseState, Scene, SceneShot } from '../data/types'
import { quiet } from '../ui/quiet'
import { stageRatio } from '../ui/stage-ratio'
import { poses, type OverviewPhoto, type Prop } from '../ve'
import { askingNow, crossOff, lostScenes, noteAsked, setAsking, type Asking } from './asking'
import { recordError, recordThrown } from './errors'

interface Options {
  /** Câu cho màn Chờ khi có chuyện khác thường */
  onStep(text: string): void
  signal: AbortSignal
}

/** Phép đặt người chỉ cần cỡ ảnh, tiêu cự và đường chân trời, không cần hình. Mã khác mã lúc vẽ để bộ máy khỏi nhớ lẫn */
export const measures = (photos: StoredScene['photos'], horizons: number[] = []): OverviewPhoto[] =>
  photos.map(({ id, width, height, focal35, horizon }, i) => ({ id: `${id}@dat-cho`, image: null as never, width, height, focal35, horizon: horizons[i] ?? horizon, number: null }))
const toShots = (spots: PlacedSpot[]): SceneShot[] => spots.map(({ spot, photo, doubtful }) => ({ ...spot, id: newId(), photo, doubtful }))

/* ---------- Gợi ý không cần AI ---------- */
/** Ba chỗ từ thư viện. Chỗ phải giữ thì giữ đúng số thứ tự, chỗ mới lấp vào các số còn lại. prop: món đồ người dùng vừa chọn để dựa */
export function fromLibrary(now: StoredScene, states: PoseState[], prop = now.prop): Pick<ScenePatch, 'source' | 'prop' | 'shots'> {
  const kept = now.shots.filter(isKept),
    picks = pickPoses(poses, { people: now.people, place: now.place, prop }, states, Date.now(), kept.map((q) => q.poseId)),
    // Cảnh có chỗ thêm tay thì nhiều hơn ba: chỗ nào của app cũng phải có chỗ khác thay vào
    count = Math.max(ENOUGH, now.shots.length),
    filled = fillShots(kept.map((q) => ({ spot: q, photo: q.photo, doubtful: q.doubtful })), picks, measures(now.photos), now.people, count, stageRatio()),
    fresh = toShots(filled.slice(kept.length)),
    shots = now.shots.flatMap((q) => (isKept(q) ? q : (fresh.shift() ?? [])))
  return { source: 'quy_tac', prop, shots: [...shots, ...fresh] }
}
/** Thêm một chỗ ở tấm chưa có chỗ nào: dáng kế tiếp cảnh chưa dùng, đứng giữa tấm. Trả về cả bộ mới, và chỗ vừa thêm đứng thứ mấy (từ 0) */
export function addSpot(now: StoredScene, states: PoseState[], photo: number): { shots: SceneShot[]; at: number } {
  const { people, place, prop } = now,
    picks = pickPoses(poses, { people, place, prop }, states, Date.now(), now.shots.map((q) => q.poseId)),
    [spot] = toShots(fillShots([], picks, [measures(now.photos)[photo]!], people, 1, stageRatio())),
    // Theo thứ tự tấm. AI có khi đặt tấm đẹp nhất lên trước, các chỗ đó giữ nguyên thứ tự
    at = now.shots.findLastIndex((q) => q.photo < photo) + 1
  return { shots: now.shots.toSpliced(at, 0, { ...spot!, photo, mine: true }), at }
}
/** Dùng gợi ý không cần AI. Có prop là người dùng vừa chọn món đồ để dựa: đổi dáng những chỗ chưa ai đụng tới */
export async function useRules(sceneId: string, prop?: Prop): Promise<void> {
  const states = await poseStates()
  await setShots(sceneId, (now) => {
    if (now.shots.length && (now.source === 'ai' || !prop)) return null
    return { ...fromLibrary(now, states, prop), reason: now.reason ?? 'cancelled' }
  })
}

/* ---------- Hỏi AI ---------- */
/** Lần cuối app bị che, hiện lại, hoặc có mạng lại. iPhone cắt mạng của app đang bị che: lượt hỏi vắt qua lúc đó mà hỏng thì không phải tại AI */
let shaken = -Infinity
const canAskNow = () => navigator.onLine && document.visibilityState === 'visible'

/** Hỏi AI về một cảnh rồi ghi kết quả vào máy. AI không trả lời được thì ghi gợi ý từ thư viện, kèm lý do. Chỉ ném lỗi khi cảnh không còn hoặc máy không cho ghi */
export async function runAnalysis(sceneId: string, o: Options): Promise<{ source: 'ai' | 'quy_tac'; reason?: FailReason }> {
  let reason: FailReason
  for (;;) {
    const started = performance.now(),
      r = await askOnce(sceneId, o)
    if (r === 'ai') {
      crossOff(sceneId)
      return { source: 'ai' }
    }
    reason = r
    const interrupted = shaken >= started
    if (reason !== 'network' && !(reason === 'timeout' && interrupted)) crossOff(sceneId)
    else if (interrupted && canAskNow() && crossOff(sceneId)) continue
    break
  }
  const states = await poseStates()
  await setShots(sceneId, (now) => ({ ...(now.shots.length ? {} : fromLibrary(now, states)), reason }))
  return { source: 'quy_tac', reason }
}
/** Câu trả lời của AI mà máy đầy nên chưa cất được. Hỏi lại là cất lại câu này, không tốn thêm lượt */
const unwritten = new Map<string, AiOffer>()
export const isAnswered = (sceneId: string): boolean => unwritten.has(sceneId)

async function askOnce(sceneId: string, o: Options): Promise<'ai' | FailReason> {
  const found = unwritten.get(sceneId) ?? (await getAnswer(sceneId, o))
  if (typeof found === 'string') return found
  await setShots(sceneId, (now) => {
    // Kho đứt ngay sau khi ghi xong thì hàm này chạy lại, mà câu trả lời đã nằm trong cảnh rồi
    if (now.source === 'ai') return null
    // Đã có chỗ đứng là người dùng đã vào cảnh rồi: đợi họ chịu xem mới thay
    return now.shots.length ? { offer: found, reason: null } : { ...found, source: 'ai', reason: null }
  }).catch((e: unknown) => {
    unwritten.set(sceneId, found)
    throw e
  })
  unwritten.delete(sceneId)
  return 'ai'
}
async function getAnswer(sceneId: string, o: Options): Promise<AiOffer | FailReason> {
  const { aiKey, aiModel, aiConsentAt } = loadSettings()
  if (!aiKey) return 'no_key'
  // Chưa ai đồng ý gửi ảnh thì ảnh không rời máy, dù màn nào gọi
  if (!aiConsentAt || o.signal.aborted) return 'cancelled'
  if (!navigator.onLine) return 'network'
  const scene = await getScene(sceneId)
  if (!scene) throw new Error(SCENE_GONE)
  try {
    const photos: { base64: string }[] = []
    for (const p of scene.photos) if (!o.signal.aborted) photos.push({ base64: await toBase64((await shrink(p.blob, 1024, 0.8)).blob) })
    const r = await analyzeScene(
      { apiKey: aiKey, models: askOrder(aiModel), photos, people: scene.people, note: scene.note, poses },
      { signal: o.signal, onSkip: () => o.onStep('AI này đang bận, đang hỏi AI khác') },
    )
    if (!r.ok) {
      if (r.reason !== 'cancelled') recordError(`${r.reason}: ${r.detail}`, 'Hỏi AI')
      return r.reason
    }
    if (r.scene.dropped.length) recordError(r.scene.dropped.join('. '), 'AI trả về chỗ không dùng được')
    return await place(scene, r.scene)
  } catch (e) {
    recordThrown(e, 'Hỏi AI')
    return 'bad_result'
  }
}
/** Đặt từng chỗ AI chọn vào ảnh, thiếu thì bù cho đủ ba */
async function place(scene: Scene, { title, summary, warning, place, horizons, shots }: AiScene): Promise<AiOffer> {
  const photos = measures(scene.photos, horizons),
    placed: PlacedSpot[] = []
  for (const shot of shots) {
    // Dựng một người mất 0,1 đến 0,4 giây: từng người một, giữa hai lần nhường cho màn hình vẽ
    await quiet()
    placed.push({ ...placeShot(shot, photos[shot.photo]!), photo: shot.photo })
  }
  const at = place ?? undefined,
    // Kho hỏng đúng lúc này thì chỉ thiếu phần tim và dáng chụp hôm nay, không vì vậy mà bỏ cả câu trả lời của AI
    states = await poseStates().catch(() => []),
    picks = pickPoses(poses, { people: scene.people, place: at }, states, Date.now(), placed.map((v) => v.spot.poseId))
  return { title, summary, warning, place: at, horizons, shots: toShots(fillShots(placed, picks, photos, scene.people, ENOUGH, stageRatio())) }
}

/* ---------- Gợi ý của AI về sau ---------- */
/** Chịu xem: chỗ đã chỉnh, đã chụp ở lại phía trước, chỗ của AI nối vào sau */
export function takeOffer({ offer, shots }: StoredScene): ScenePatch | null {
  if (!offer) return null
  const kept = shots.filter(isKept).map((q) => {
    // Từ giờ cảnh này nói được nắng ở đâu, nên chỗ giữ lại phải lấy hướng sáng AI đã thấy trên chính tấm đó
    const seen = offer.shots.find((s) => s.photo === q.photo)
    return seen ? { ...q, light: seen.light, sun: seen.sun } : q
  })
  return { ...offer, source: 'ai', reason: null, offer: null, shots: [...kept, ...offer.shots] }
}

/* ---------- Các lượt đang hỏi ---------- */
function start(sceneId: string): Asking {
  const stop = new AbortController(),
    job: Asking = {
      since: Date.now(),
      step: null,
      stop: () => stop.abort(),
      done: runAnalysis(sceneId, { signal: stop.signal, onStep: (step) => setAsking(sceneId, { ...job, step }) })
        .catch((e: unknown) => {
          // Cảnh vừa bị xóa thì không còn gì để làm
          if (e instanceof Error && e.message === SCENE_GONE) unwritten.delete(sceneId)
          else recordThrown(e, 'Gợi ý cho cảnh')
        })
        .then(() => {
          setAsking(sceneId, null)
          keepPage(sceneId, isAnswered(sceneId) ? () => askAi(sceneId) : null)
        }),
    }
  setAsking(sceneId, job)
  keepPage(sceneId, () => {})
  return job
}
/** Câu trả lời đang đợi, hoặc chưa cất được, chỉ nằm trong bộ nhớ. Tải lại trang là phải hỏi lại, tốn thêm một lượt */
const keepPage = (sceneId: string, again: (() => void) | null) => hold(`AI ${sceneId}`, again)
/** Hỏi AI cho cảnh này. Đang hỏi dở thì nối vào lượt đó */
export function askAi(sceneId: string): Asking {
  const job = askingNow().get(sceneId)
  if (job) return job
  noteAsked(sceneId)
  return start(sceneId)
}
/** Cảnh đã xóa: thôi hỏi, cũng không tự hỏi lại */
export function stopAsking(sceneId: string): void {
  unwritten.delete(sceneId)
  keepPage(sceneId, null)
  crossOff(sceneId)
  askingNow().get(sceneId)?.stop()
}
/** Cảnh nào hỏi hụt trong 2 giờ qua thì hỏi lại */
export function askLostOnes(): void {
  if (!canAskNow()) return
  for (const id of lostScenes()) if (!askingNow().has(id) && crossOff(id)) start(id)
}
/** Cho màn Chờ: đợi tới khi cảnh có chỗ đứng. App vừa bị tắt giữa chừng thì hỏi lại, không hỏi lại được nữa thì dùng thư viện. Ném lỗi khi máy không cho ghi */
export async function finishAsking(sceneId: string): Promise<void> {
  // Lần trước cất không được, giờ bấm "Làm lại"
  if (isAnswered(sceneId)) askAi(sceneId)
  askLostOnes()
  await askingNow().get(sceneId)?.done
  const states = await poseStates(),
    reason = !navigator.onLine && lostScenes().includes(sceneId) ? 'network' : 'cancelled'
  await setShots(sceneId, (now) => (now.shots.length ? null : { ...fromLibrary(now, states), reason }))
}
/** Canh lúc có mạng lại và lúc app hiện lại. Trả về hàm thôi canh */
export function watchLostOnes(): () => void {
  const off = new AbortController(),
    look = () => {
      shaken = performance.now()
      askLostOnes()
    }
  addEventListener('online', look, { signal: off.signal })
  document.addEventListener('visibilitychange', look, { signal: off.signal })
  askLostOnes()
  return () => off.abort()
}
