// Cất và đọc dữ liệu trong máy. Mọi thay đổi ghi ngay. Xóa dáng là xóa mềm, xóa cảnh thì bỏ hẳn ảnh để trả chỗ trống.
import { Dexie, type Table } from 'dexie'
import type { FailReason } from '../ai/analyze'
import { groupByPhoto } from '../core/group-shots'
import { newId } from '../core/id'
import type { People } from '../ve'
import { fromBytes, jpegSize, shrink, toBytes, type NewPhoto } from './images'
import type { ResultPhoto } from './result-photo'
import { withRevive } from './revive'
import { isSample, sampleScenes, type SampleScene } from './sample-scene'
import type { AiOffer, CustomPose, PoseState, Scene, SceneCard, SceneShot, ScenePhoto, StoredImage } from './types'

/** id: ghi lại đúng cảnh lần trước báo hỏng. cover: ảnh thu nhỏ của tấm đầu cho danh sách cảnh, nếu người gọi đã có sẵn */
export type NewScene = { id?: string; title?: string; people: People; note?: string; photos: NewPhoto[]; cover?: Blob }
export const SAMPLE_ID = 'mau'

/* ---------- Dạng nằm trong kho ---------- */
// WebKit có lúc không cho cất Blob vào IndexedDB (thẻ riêng tư của Safari, WebKit của Playwright), nên trong kho ảnh là byte kèm loại ảnh.
// Chỉ file này thấy dạng đó: các hàm bên dưới nhận Blob và trả Blob.
interface Packed {
  bytes: ArrayBuffer
  type: string
}
type RawPhoto = Omit<ScenePhoto, 'blob'> & { blob: Packed }
type RawScene = Omit<Scene, 'photos'> & { photos: RawPhoto[] }
type RawImage = Omit<StoredImage, 'blob' | 'thumb'> & { blob: Packed; thumb: Packed }
type RawCard = Omit<SceneCard, 'thumb' | 'createdAt'> & { thumb?: Packed; deleted: boolean }

/** Đọc byte của Blob làm phiên ghi IndexedDB tự đóng, nên phải gọi xong trước khi mở transaction */
const pack = async (blob: Blob): Promise<Packed> => ({ bytes: await toBytes(blob), type: blob.type })
const unpack = ({ bytes, type }: Packed): Blob => fromBytes(bytes, type)
const packPhotos = (photos: ScenePhoto[]): Promise<RawPhoto[]> => Promise.all(photos.map(async (p) => ({ ...p, blob: await pack(p.blob) })))
const toScene = (s: RawScene): Scene => ({ ...s, photos: s.photos.map((p) => ({ ...p, blob: unpack(p.blob) })) })

/** Ngoài file này chỉ dùng để đóng, mở, đếm. Đọc ghi thì qua các hàm bên dưới */
export const db = new Dexie('so-dang') as Dexie & {
  scenes: Table<RawScene, string>
  customPoses: Table<CustomPose, string>
  poseStates: Table<PoseState, string>
  images: Table<RawImage, string>
  cards: Table<RawCard, string>
}
// Chỉ kê khóa và cột cần tra. Đã phát hành rồi thì đổi khuôn phải thêm version mới, không sửa dòng này
db.version(1).stores({ scenes: 'id, createdAt', customPoses: 'id', poseStates: 'poseId', images: 'id' })
// cards dựng lại được từ scenes, không phải dữ liệu gốc: không cần đưa vào file sao lưu
db.version(2).stores({ cards: 'id' })

const now = () => new Date().toISOString()

/* ---------- Cảnh ---------- */
export async function createScene(input: NewScene): Promise<Scene> {
  const at = now(),
    scene: Scene = {
      id: input.id ?? newId(),
      title: input.title?.trim() || 'Cảnh mới',
      people: input.people,
      ...(input.note ? { note: input.note } : {}),
      source: 'quy_tac',
      photos: input.photos.map(({ blob, width, height, focal35 }) => ({ id: newId(), blob, width, height, focal35, horizon: 0.5 })),
      shots: [],
      createdAt: at,
      updatedAt: at,
    }
  const raw: RawScene = { ...scene, photos: await packPhotos(scene.photos) },
    thumb = input.cover && (await pack(input.cover))
  await withRevive(() =>
    db.transaction('rw', db.scenes, db.cards, async () => {
      // put, không phải add: kho đứt mà chạy lại thì lần trước có khi đã ghi xong
      await db.scenes.put(raw)
      await db.cards.put({ ...cardOf(raw), thumb })
    }),
  )
  return scene
}
// Đọc cũng mở phiên như lúc ghi. Đọc trần thì Dexie cho đi trước phiên ghi vừa gọi một nhịp, ra bản chưa có lần ghi đó
export const getScene = (id: string): Promise<Scene | undefined> =>
  withRevive(async () => {
    const s = await db.transaction('r', db.scenes, () => liveScene(id))
    return s && toScene(s)
  })
const liveScene = async (id: string): Promise<RawScene | undefined> => {
  const s = await db.scenes.get(id)
  return s?.deletedAt ? undefined : s
}

/** Bỏ hẳn, không lấy lại được: ảnh, chỗ đứng, gợi ý đang chờ, ảnh đã chụp của cảnh này */
export function deleteScene(id: string): Promise<void> {
  const at = now()
  return withRevive(() => empty(id, at))
}
/**
 * Dọn những cảnh xóa bằng bản trước, hồi đó xóa chỉ là đánh dấu, ảnh vẫn nằm trong kho.
 * Mỗi cảnh một lượt ghi: đứt giữa chừng thì lần mở sau dọn tiếp. Dọn xong thì dòng ở cards còn 0 tấm nên không phải đọc lại cảnh
 */
export const cleanDeleted = (): Promise<void> =>
  withRevive(async () => {
    for (const id of await db.scenes.toCollection().primaryKeys()) {
      const { deleted, photos } = (await db.cards.get(id)) ?? (await addCard(id))
      if (deleted && photos) await empty(id)
    }
  })
/** Cảnh đã xóa chỉ còn một dòng có deletedAt, để bản sao lưu cũ không làm nó sống lại. at: xóa lúc này. Không gửi thì chỉ đụng cảnh đã xóa từ trước */
const empty = (id: string, at?: string): Promise<void> =>
  db.transaction('rw', db.scenes, db.cards, db.images, async () => {
    const s = await db.scenes.get(id),
      deletedAt = s?.deletedAt ?? at
    if (!s || !deletedAt) return
    const gone = { photos: [], shots: [], offer: undefined, deletedAt, updatedAt: deletedAt }
    // Ghi một lần, một dòng nhỏ: máy đầy thì vẫn xóa được
    await db.scenes.update(id, gone)
    await db.cards.put(cardOf({ ...s, ...gone }))
    await db.images
      .where('id')
      .anyOf(s.shots.flatMap((q) => q.resultImageId ?? []))
      .filter((i) => i.kind === 'da_chup')
      .delete()
  })

export const SCENE_GONE = 'Không tìm thấy cảnh này, có thể đã bị xóa'
/** Mã các ảnh đã chụp */
const resultsOf = (shots: SceneShot[]): string[] => shots.flatMap((q) => q.resultImageId ?? [])
/** Đọc rồi ghi trong cùng một lượt khóa bảng: hai lần sửa liền nhau xếp hàng, không đè mất của nhau. Làm thẳng trên dạng trong kho, không đụng tới ảnh. change trả null thì thôi */
const editScene = (id: string, change: (s: RawScene) => Partial<RawScene> | null): Promise<void> =>
  db.transaction('rw', db.scenes, db.cards, db.images, async () => {
    const s = await liveScene(id)
    if (!s) throw new Error(SCENE_GONE)
    const changed = change(s)
    if (!changed) return
    const next = { ...s, ...changed, updatedAt: now() }
    await db.scenes.put(next)
    await db.cards.update(id, cardOf(next))
    // Chỗ bị thay, hay có ảnh mới, thì ảnh cũ không còn đường nào mở ra, xóa cảnh cũng không tìm thấy nó nữa
    const left = resultsOf(next.shots)
    await db.images.bulkDelete(resultsOf(s.shots).filter((i) => !left.includes(i)))
  })

/* ---------- Danh sách cảnh ---------- */
// IndexedDB không đọc được nửa bản ghi: đọc tên một cảnh là kéo cả ảnh gốc của nó lên, mười cảnh là vài chục MB.
// Nên mỗi cảnh có thêm một dòng nhỏ ở bảng cards, sửa cảnh thì dòng đổi theo trong cùng lượt ghi.
const cardOf = (s: RawScene): RawCard => ({ id: s.id, title: s.title, photos: s.photos.length, total: s.shots.length, done: s.shots.filter((q) => q.doneAt).length, deleted: !!s.deletedAt })

/** Mới tạo nhất trước, không có cảnh mẫu. Cảnh nào chưa có dòng hoặc chưa có ảnh thu nhỏ thì mới phải đọc, một lần */
export const recentScenes = (limit = 10): Promise<SceneCard[]> =>
  withRevive(async () => {
    const found: SceneCard[] = [],
      made = new Map<string, string>()
    // Mở phiên như getScene: các lần đọc sau đứng sau lần này nên cũng thấy lần vừa ghi. Giờ tạo nằm ngay trong chỉ mục, không phải đọc cảnh
    await db.transaction('r', db.scenes, () => db.scenes.orderBy('createdAt').reverse().eachPrimaryKey((id, at) => void made.set(id, at.key as string)))
    for (const [id, createdAt] of made) {
      if (found.length === limit) break
      if (isSample(id)) continue
      const { deleted, thumb, ...line } = (await db.cards.get(id)) ?? (await addCard(id))
      if (!deleted) found.push({ ...line, createdAt, thumb: thumb ? unpack(thumb) : await addThumb(id) })
    }
    return found
  })
/** Máy đầy thì chưa cất được, nhưng danh sách vẫn phải hiện: trả về thứ vừa tính, lần mở sau cất lại */
async function addCard(id: string): Promise<RawCard> {
  let card: RawCard | undefined
  await db
    .transaction('rw', db.scenes, db.cards, async () => {
      card = cardOf((await db.scenes.get(id))!)
      await db.cards.put(card)
    })
    .catch((e) => {
      if (!card) throw e
    })
  return card!
}
async function addThumb(id: string): Promise<Blob | null> {
  try {
    const { blob } = await shrink(unpack((await db.scenes.get(id))!.photos[0]!.blob), 400, 0.8),
      thumb = await pack(blob)
    await db.cards.update(id, { thumb }).catch(() => undefined)
    return blob
  } catch {
    // Dòng đó thiếu hình, lần mở sau thử lại. Ảnh hỏng thật thì mở cảnh ra app sẽ nói
    return null
  }
}

/* ---------- Chỗ đứng ---------- */
/** Cảnh đúng như đang nằm trong kho, không kèm byte ảnh */
export type StoredScene = Omit<Scene, 'photos'> & { photos: Omit<ScenePhoto, 'blob'>[] }
/** shots thay toàn bộ chỗ đứng. Phần nào không gửi thì giữ như cũ; reason và offer gửi null thì bỏ hẳn */
export type ScenePatch = Partial<Pick<Scene, 'source' | 'shots' | 'title' | 'summary' | 'warning' | 'place' | 'prop' | 'offerHidden'>> & {
  horizons?: number[]
  reason?: FailReason | null
  offer?: AiOffer | null
}
/** Cảnh sau khi đổi. Màn hình và kho cùng tính bằng hàm này nên hai bên không lệch nhau */
export const withPatch = <S extends StoredScene>(s: S, p: ScenePatch): S => ({
  ...s,
  source: p.source ?? s.source,
  shots: p.shots ? groupByPhoto(p.shots) : s.shots,
  title: p.title ?? s.title,
  summary: p.summary ?? s.summary,
  warning: p.warning ?? s.warning,
  place: p.place ?? s.place,
  prop: p.prop ?? s.prop,
  reason: p.reason === undefined ? s.reason : (p.reason ?? undefined),
  offer: p.offer === undefined ? s.offer : (p.offer ?? undefined),
  // Gợi ý khác về, hoặc đã nhận rồi, thì câu "không" cũ hết hiệu lực
  offerHidden: p.offerHidden ?? (p.offer === undefined ? s.offerHidden : undefined),
  photos: s.photos.map((q, i) => ({ ...q, horizon: p.horizons?.[i] ?? q.horizon })),
})
/** Muốn sửa dựa trên các chỗ đang có thì đưa vào một hàm: nó chạy trên đúng bản trong kho, không ai chen vào giữa lúc đọc và lúc ghi. Trả null thì thôi */
export const setShots = (sceneId: string, patch: ScenePatch | ((now: StoredScene) => ScenePatch | null)): Promise<void> =>
  withRevive(() =>
    editScene(sceneId, (s) => {
      const p = typeof patch === 'function' ? patch(s) : patch
      return p && withPatch(s, p)
    }),
  )
export const updateShot = (sceneId: string, shotId: string, patch: Partial<SceneShot>): Promise<void> =>
  withRevive(() =>
    editScene(sceneId, (s) => {
      findShot(s, shotId)
      return { shots: groupByPhoto(s.shots.map((q) => (q.id === shotId ? { ...q, ...patch, id: q.id } : q))) }
    }),
  )
function findShot(s: RawScene, shotId: string): SceneShot {
  const q = s.shots.find((v) => v.id === shotId)
  if (!q) throw new Error('Không tìm thấy chỗ này trong cảnh, mở lại cảnh rồi thử lại')
  return q
}
/** Chụp xong một chỗ: ghi vào chỗ đó, và vào dáng để lần sau gợi ý dáng khác */
const tick = (sceneId: string, shotId: string, resultImageId?: string): Promise<void> =>
  db.transaction('rw', db.scenes, db.cards, db.poseStates, db.images, async () => {
    const doneAt = now()
    let poseId = ''
    await editScene(sceneId, (s) => {
      poseId = findShot(s, shotId).poseId
      return { shots: s.shots.map((q) => (q.id === shotId ? { ...q, doneAt, ...(resultImageId ? { resultImageId } : {}) } : q)) }
    })
    await editState(poseId, { shotAt: doneAt })
  })
/** Không gửi ảnh thì giữ ảnh cũ */
export const markDone = (sceneId: string, shotId: string, resultImageId?: string): Promise<void> => withRevive(() => tick(sceneId, shotId, resultImageId))
/** Cất ảnh vừa chụp, đánh dấu xong, bỏ ảnh cũ trong cùng một lượt ghi: máy đầy hay đứt giữa chừng thì ảnh cũ và dấu cũ còn nguyên. Trả về mã ảnh */
export async function saveResult(sceneId: string, shotId: string, { blob, thumb, width, height }: ResultPhoto): Promise<string> {
  const id = newId(),
    at = now(),
    raw: RawImage = { id, kind: 'da_chup', blob: await pack(blob), thumb: await pack(thumb), width, height, createdAt: at, updatedAt: at }
  await withRevive(() =>
    db.transaction('rw', db.scenes, db.cards, db.poseStates, db.images, async () => {
      await db.images.put(raw)
      await tick(sceneId, shotId, id)
    }),
  )
  return id
}

/* ---------- Dáng ---------- */
const editState = (poseId: string, change: Partial<PoseState>): Promise<void> =>
  db.transaction('rw', db.poseStates, async () => {
    const old = await db.poseStates.get(poseId)
    await db.poseStates.put({ favorite: false, ...old, ...change, poseId, updatedAt: now() })
  })
export const setFavorite = (poseId: string, on: boolean): Promise<void> => withRevive(() => editState(poseId, { favorite: on }))
/** Chụp xong một dáng không thuộc cảnh nào: mở từ thư viện, từ Chọn nhanh */
export const markPoseShot = (poseId: string): Promise<void> => withRevive(() => editState(poseId, { shotAt: now() }))
/** Mở phiên như getScene: bấm "Tôi chụp xong rồi" là màn trước đọc lại ngay, phải thấy lần vừa ghi */
export const poseStates = (): Promise<PoseState[]> => withRevive(() => db.transaction('r', db.poseStates, () => db.poseStates.toArray()))

/* ---------- Ảnh mẫu của dáng và ảnh vừa chụp ---------- */
export async function saveImage(image: StoredImage): Promise<void> {
  const [blob, thumb] = await Promise.all([pack(image.blob), pack(image.thumb)])
  await withRevive(() => db.images.put({ ...image, blob, thumb }))
}
/** Mở phiên như getScene: vừa cất xong mà mở ra xem liền thì phải thấy ảnh đó */
export async function getImage(id: string): Promise<StoredImage | undefined> {
  const i = await withRevive(() => db.transaction('r', db.images, () => db.images.get(id)))
  return i && !i.deletedAt ? { ...i, blob: unpack(i.blob), thumb: unpack(i.thumb) } : undefined
}

/* ---------- Cảnh mẫu ---------- */
/** Câu lỗi khi hỏng ở khúc tải ảnh mẫu. Lỗi khác là hỏng ở khúc cất vào máy */
export const NO_SAMPLE_PHOTOS = 'Chưa tải được cảnh mẫu, kiểm tra mạng rồi thử lại'
/** Dựng cảnh mẫu nếu chưa có hoặc đã xóa. Gọi bao nhiêu lần cũng một cảnh, chỗ đã kéo giữ nguyên. id: khóa trong sampleScenes */
export async function ensureSampleScene(id: string = SAMPLE_ID): Promise<string> {
  if (await withRevive(() => liveScene(id))) return id
  const sample = sampleScenes[id]!,
    photos = await Promise.all(sample.photos.map((p) => loadSample(p, sample))).catch((cause) => {
      throw new Error(NO_SAMPLE_PHOTOS, { cause })
    }),
    at = now(),
    { title, people, place, shots } = sample
  await withRevive(() =>
    db.transaction('rw', db.scenes, async () => {
      // Trong lúc tải ảnh có thể lượt gọi khác đã dựng xong và người dùng đã kéo
      if (await liveScene(id)) return
      await db.scenes.put({
        id,
        title,
        people,
        place,
        source: 'mau',
        photos,
        shots: shots.map((s, i) => ({ ...s.spot, id: `${id}-${i + 1}`, photo: s.photo, doubtful: false })),
        createdAt: at,
        updatedAt: at,
      })
    }),
  )
  return id
}
/** Tải một tấm ảnh đi kèm app */
export async function loadSample(path: string, { focal35, horizon }: Pick<SampleScene, 'focal35' | 'horizon'>): Promise<RawPhoto> {
  const answer = await fetch(import.meta.env.BASE_URL + path)
  if (!answer.ok) throw new Error(`${path}: ${answer.status}`)
  const bytes = await answer.arrayBuffer(),
    // Máy chủ có thể trả trang web thay cho file thiếu, nên phải nhìn đúng là JPEG
    size = jpegSize(new Uint8Array(bytes))
  if (!size) throw new Error(`${path}: không phải JPEG`)
  return { id: newId(), blob: { bytes, type: 'image/jpeg' }, ...size, focal35, horizon }
}
