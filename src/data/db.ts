// Cất và đọc dữ liệu trong máy. Mọi thay đổi ghi ngay, xóa là xóa mềm.
import { Dexie, type Table } from 'dexie'
import { groupByPhoto } from '../core/group-shots'
import { newId } from '../core/id'
import type { People } from '../ve'
import { jpegSize, type NewPhoto } from './images'
import { sampleScenes, type SampleScene } from './sample-scene'
import type { CustomPose, PoseState, Scene, SceneShot, ScenePhoto, StoredImage } from './types'

export type NewScene = { title?: string; people: People; note?: string; photos: NewPhoto[] }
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

/** Đọc byte của Blob làm phiên ghi IndexedDB tự đóng, nên phải gọi xong trước khi mở transaction */
const pack = async (blob: Blob): Promise<Packed> => ({ bytes: await blob.arrayBuffer(), type: blob.type })
const unpack = ({ bytes, type }: Packed): Blob => new Blob([bytes], { type })
const packPhotos = (photos: ScenePhoto[]): Promise<RawPhoto[]> => Promise.all(photos.map(async (p) => ({ ...p, blob: await pack(p.blob) })))
const toScene = (s: RawScene): Scene => ({ ...s, photos: s.photos.map((p) => ({ ...p, blob: unpack(p.blob) })) })

/** Ngoài file này chỉ dùng để đóng, mở, đếm. Đọc ghi thì qua các hàm bên dưới */
export const db = new Dexie('so-dang') as Dexie & {
  scenes: Table<RawScene, string>
  customPoses: Table<CustomPose, string>
  poseStates: Table<PoseState, string>
  images: Table<RawImage, string>
}
// Chỉ kê khóa và cột cần tra. Đã phát hành rồi thì đổi khuôn phải thêm version mới, không sửa dòng này
db.version(1).stores({ scenes: 'id, createdAt', customPoses: 'id', poseStates: 'poseId', images: 'id' })

const now = () => new Date().toISOString()

/* ---------- Cảnh ---------- */
export async function createScene(input: NewScene): Promise<Scene> {
  const at = now(),
    scene: Scene = {
      id: newId(),
      title: input.title?.trim() || 'Cảnh mới',
      people: input.people,
      ...(input.note ? { note: input.note } : {}),
      source: 'quy_tac',
      photos: input.photos.map(({ blob, width, height, focal35 }) => ({ id: newId(), blob, width, height, focal35, horizon: 0.5 })),
      shots: [],
      createdAt: at,
      updatedAt: at,
    }
  await db.scenes.add({ ...scene, photos: await packPhotos(scene.photos) })
  return scene
}
export async function getScene(id: string): Promise<Scene | undefined> {
  const s = await liveScene(id)
  return s && toScene(s)
}
const liveScene = async (id: string): Promise<RawScene | undefined> => {
  const s = await db.scenes.get(id)
  return s?.deletedAt ? undefined : s
}
/** Mới tạo nhất trước. Đọc theo cột createdAt và dừng khi đủ, không kéo cả kho lên */
export const recentScenes = async (limit = 10): Promise<Scene[]> =>
  (
    await db.scenes
      .orderBy('createdAt')
      .reverse()
      .filter((s) => !s.deletedAt)
      .limit(limit)
      .toArray()
  ).map(toScene)

export async function deleteScene(id: string): Promise<void> {
  const at = now()
  await db.scenes.where({ id }).modify((s) => {
    if (!s.deletedAt) s.deletedAt = s.updatedAt = at
  })
}

/** Đọc rồi ghi trong cùng một lượt khóa bảng: hai lần sửa liền nhau xếp hàng, không đè mất của nhau. Làm thẳng trên dạng trong kho, không đụng tới ảnh */
const editScene = (id: string, change: (s: RawScene) => Partial<RawScene>): Promise<void> =>
  db.transaction('rw', db.scenes, async () => {
    const s = await liveScene(id)
    if (!s) throw new Error('Không tìm thấy cảnh này, có thể đã bị xóa')
    await db.scenes.put({ ...s, ...change(s), updatedAt: now() })
  })

/** Thay toàn bộ chỗ đứng của cảnh. Phần nào không gửi thì giữ như cũ */
export function setShots(
  sceneId: string,
  patch: Pick<Scene, 'source' | 'shots'> & Partial<Pick<Scene, 'title' | 'summary' | 'warning' | 'place'>> & { horizons?: number[] },
): Promise<void> {
  const { horizons = [], source, shots, title, summary, warning, place } = patch
  return editScene(sceneId, (s) => ({
    source,
    shots: groupByPhoto(shots),
    title: title ?? s.title,
    summary: summary ?? s.summary,
    warning: warning ?? s.warning,
    place: place ?? s.place,
    photos: s.photos.map((p, i) => ({ ...p, horizon: horizons[i] ?? p.horizon })),
  }))
}
export function updateShot(sceneId: string, shotId: string, patch: Partial<SceneShot>): Promise<void> {
  return editScene(sceneId, (s) => {
    findShot(s, shotId)
    return { shots: groupByPhoto(s.shots.map((q) => (q.id === shotId ? { ...q, ...patch, id: q.id } : q))) }
  })
}
function findShot(s: RawScene, shotId: string): SceneShot {
  const q = s.shots.find((v) => v.id === shotId)
  if (!q) throw new Error('Không tìm thấy chỗ này trong cảnh, mở lại cảnh rồi thử lại')
  return q
}
/** Chụp xong một chỗ: ghi vào chỗ đó, và vào dáng để lần sau gợi ý dáng khác. Không gửi ảnh thì giữ ảnh cũ */
export async function markDone(sceneId: string, shotId: string, resultImageId?: string): Promise<void> {
  await db.transaction('rw', db.scenes, db.poseStates, async () => {
    const doneAt = now()
    let poseId = ''
    await editScene(sceneId, (s) => {
      poseId = findShot(s, shotId).poseId
      return { shots: s.shots.map((q) => (q.id === shotId ? { ...q, doneAt, ...(resultImageId ? { resultImageId } : {}) } : q)) }
    })
    await editState(poseId, { shotAt: doneAt })
  })
}

/* ---------- Dáng ---------- */
const editState = (poseId: string, change: Partial<PoseState>): Promise<void> =>
  db.transaction('rw', db.poseStates, async () => {
    const old = await db.poseStates.get(poseId)
    await db.poseStates.put({ favorite: false, ...old, ...change, poseId, updatedAt: now() })
  })
export const setFavorite = (poseId: string, on: boolean): Promise<void> => editState(poseId, { favorite: on })
export const poseStates = async (): Promise<PoseState[]> => db.poseStates.toArray()

/* ---------- Ảnh mẫu của dáng và ảnh vừa chụp ---------- */
export async function saveImage(image: StoredImage): Promise<void> {
  const [blob, thumb] = await Promise.all([pack(image.blob), pack(image.thumb)])
  await db.images.put({ ...image, blob, thumb })
}
export async function getImage(id: string): Promise<StoredImage | undefined> {
  const i = await db.images.get(id)
  return i && !i.deletedAt ? { ...i, blob: unpack(i.blob), thumb: unpack(i.thumb) } : undefined
}

/* ---------- Cảnh mẫu ---------- */
/** Câu lỗi khi hỏng ở khúc tải ảnh mẫu. Lỗi khác là hỏng ở khúc cất vào máy */
export const NO_SAMPLE_PHOTOS = 'Chưa tải được cảnh mẫu, kiểm tra mạng rồi thử lại'
/** Dựng cảnh mẫu nếu chưa có hoặc đã xóa. Gọi bao nhiêu lần cũng một cảnh, chỗ đã kéo giữ nguyên. id: khóa trong sampleScenes */
export async function ensureSampleScene(id: string = SAMPLE_ID): Promise<string> {
  if (await liveScene(id)) return id
  const sample = sampleScenes[id]!,
    photos = await Promise.all(sample.photos.map((p) => loadSample(p, sample))).catch((cause) => {
      throw new Error(NO_SAMPLE_PHOTOS, { cause })
    }),
    at = now(),
    { title, people, place, shots } = sample
  await db.transaction('rw', db.scenes, async () => {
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
  })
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
