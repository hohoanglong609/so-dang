// Trang chấm AI (#/thu/ai): đưa ảnh thật của một chỗ cho AI, xem người đứng ở đâu, chấm từng chỗ, cộng dồn theo model.
// Long chấm 10 cảnh ở đây rồi mới quyết có dùng AI đặt người hay không. Không nằm trong luồng của người dùng.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import sampleAnswer from '../../mau/ket-qua-ai-mau.json'
import { analyzeScene, failWhat, type FailReason } from '../ai/analyze'
import { askOrder, AUTO, MODELS } from '../ai/models'
import { placeShot, readResult, type AiScene, type AiShot } from '../ai/read-result'
import { groupByPhoto } from '../core/group-shots'
import { newId } from '../core/id'
import { createScene, setShots } from '../data/db'
import { decode, readPhoto, release, shrink, sizeOf, type Decoded, type NewPhoto } from '../data/images'
import { sampleScene } from '../data/sample-scene'
import { LAB_KEY, loadSettings } from '../data/settings'
import { BackButton } from '../ui/BackButton'
import { SpotBoard } from '../ui/edit/SpotBoard'
import { Stage } from '../ui/Stage'
import { poseById, poses, type DepthKind, type Light, type OverviewPhoto, type People, type Spot, type Sun } from '../ve'
import {
  addFail,
  addScene,
  ALL_MODELS,
  closeScene,
  EMPTY,
  exportTable,
  gradeSpot,
  loadTable,
  NEED_SCENES,
  overall,
  photoSet,
  SAMPLE_ID,
  SAMPLE_MODEL,
  saveTable,
  summarize,
  type GradeTable,
  type ModelTotal,
  type SceneGrade,
} from './grades'

const MAX_PHOTOS = 5
const AGREED_PLACE = 'so-dang.dong-y-gui-anh-thu'
const LIGHTS: Record<Light, string> = {
  trai: 'Nguồn sáng bên trái màn hình',
  phai: 'Nguồn sáng bên phải màn hình',
  truoc: 'Nguồn sáng sau lưng người chụp',
  sau: 'Nguồn sáng sau lưng người mẫu',
  deu: 'Sáng đều',
}
const SUNS: Record<Sun, string> = { gat: 'nắng gắt', dinh: 'nắng trên đỉnh đầu', mem: 'sáng mềm', toi: 'thiếu sáng' }
const DEPTHS: Record<DepthKind, string> = {
  tach_nen: 'Tách khỏi nền',
  tien_canh: 'Tiền cảnh che góc',
  duong_dan: 'Đường dẫn vào người',
  khung_trong_khung: 'Khung trong khung',
  nen_xa: 'Kéo nền lại gần',
  phan_chieu: 'Soi bóng nước',
}
/** Trang này không có gợi ý từ thư viện, nên thay nửa sau của câu báo lỗi bằng việc làm tiếp ở đây */
const NEXT: Record<FailReason, string> = {
  no_key: 'Dán khóa vào ô Khóa AI, hoặc bấm "Dùng kết quả mẫu" để thử không cần khóa.',
  bad_key: 'Xem lại khóa trong AI Studio rồi hỏi lại.',
  quota: 'Đợi chừng 10 phút rồi hỏi lại, hoặc để Model ở "Tự chọn".',
  timeout: 'Hỏi lại, hoặc đổi model.',
  network: 'Có mạng rồi thì hỏi lại.',
  bad_result: 'Hỏi lại, hoặc đổi model.',
  cancelled: 'Ảnh vẫn còn đây, bấm "Hỏi AI" để hỏi lại.',
}
const FAIL_NAMES: Record<FailReason, string> = {
  no_key: 'chưa có khóa',
  bad_key: 'khóa sai',
  quota: 'bận hoặc hết lượt',
  timeout: 'quá lâu',
  network: 'mất mạng',
  bad_result: 'trả lời hỏng',
  cancelled: 'tự dừng',
}
const seconds = (ms: number) => (ms / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })
const modelName = (m: string) => (m === SAMPLE_MODEL ? 'Kết quả mẫu' : m === ALL_MODELS ? 'Cộng các model' : m)
const rest = () => new Promise<void>((r) => setTimeout(r, 20))

interface LabPhoto extends NewPhoto {
  id: string
  /** Bản gửi cho AI, cũng là hình nhỏ trên trang */
  small: Blob
  url: string
}
interface Placed {
  ai: AiShot
  doubtful: boolean
  /** Chỗ AI đặt */
  first: Spot
  /** Chỗ đang đứng, đổi khi kéo */
  spot: Spot
}
interface Result {
  scene: AiScene
  photos: Map<number, OverviewPhoto>
  images: Decoded[]
  shots: Placed[]
  /** Dòng của cảnh này trong bảng chấm, lúc chưa chấm gì */
  blank: SceneGrade
}
interface Trouble {
  text: string
  detail?: string
}

// Khóa chỉ ở sessionStorage: đóng thẻ là mất. Trình duyệt chặn thì khóa sống tới khi tải lại trang
function recall(place: string, storage: () => Storage): string {
  try {
    return storage().getItem(place) ?? ''
  } catch {
    return ''
  }
}
function remember(place: string, value: string, storage: () => Storage): void {
  try {
    if (value) storage().setItem(place, value)
    else storage().removeItem(place)
  } catch {
    // Không cất được thì lần sau hỏi lại
  }
}
const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '')
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' })),
    a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

function useTable() {
  const [table, setTable] = useState(loadTable),
    [stored, setStored] = useState(true),
    now = useRef(table),
    ok = useRef(true)
  const update = useCallback((f: (t: GradeTable) => GradeTable) => {
    // Đọc lại trước khi ghi: có thể đang mở trang này ở hai thẻ
    now.current = f(ok.current ? loadTable() : now.current)
    ok.current = saveTable(now.current)
    setTable(now.current)
    setStored(ok.current)
  }, [])
  return { table, stored, update }
}

export function AiLab() {
  const [photos, setPhotos] = useState<LabPhoto[]>([]),
    [notice, setNotice] = useState(''),
    [people, setPeople] = useState<People>(1),
    [remark, setRemark] = useState(''),
    [model, setModel] = useState<string>(AUTO),
    [ownKey] = useState(() => loadSettings().aiKey),
    [key, setKey] = useState(() => ownKey || recall(LAB_KEY, () => sessionStorage)),
    [agreed, setAgreed] = useState(() => recall(AGREED_PLACE, () => localStorage) !== ''),
    [confirming, setConfirming] = useState(false),
    [work, setWork] = useState<{ text: string; since?: number } | null>(null),
    [trouble, setTrouble] = useState<Trouble | null>(null),
    [result, setResult] = useState<Result | null>(null),
    { table, stored, update } = useTable(),
    picker = useRef<HTMLInputElement>(null),
    top = useRef<HTMLElement>(null),
    run = useRef(0),
    asking = useRef<AbortController | null>(null),
    navigate = useNavigate()
  const images = result?.images,
    shown = result?.blank.id

  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), [photos])
  useEffect(() => () => images?.forEach(release), [images])
  useEffect(
    () => () => {
      run.current++
      asking.current?.abort()
    },
    [],
  )
  useEffect(() => {
    if (shown) top.current?.scrollIntoView({ block: 'start' })
  }, [shown, images])

  /** Bắt đầu một việc dài. Trả về hàm hỏi xem việc này còn là việc mới nhất không */
  const start = (text: string, since?: number) => {
    const mine = ++run.current
    setTrouble(null)
    setConfirming(false)
    setWork({ text, since })
    return () => run.current === mine
  }
  const stop = () => {
    // Đang hỏi AI thì ask() tự báo đã dừng. Đang đọc ảnh hay đang mở kết quả mẫu thì bỏ dở
    if (asking.current) return asking.current.abort()
    run.current++
    setWork(null)
  }

  const choose = async (files: File[]) => {
    if (!files.length) return
    const alive = start('Đang đọc ảnh'),
      taken = files.slice(0, MAX_PHOTOS),
      ready: LabPhoto[] = []
    for (const [i, file] of taken.entries()) {
      setWork({ text: `Đang đọc ảnh ${i + 1} trong ${taken.length}` })
      try {
        const p = await readPhoto(file),
          small = (await shrink(p.blob, 1024, 0.8)).blob
        if (!alive()) return ready.forEach((q) => URL.revokeObjectURL(q.url))
        ready.push({ ...p, id: newId(), small, url: URL.createObjectURL(small) })
      } catch {
        if (!alive()) return ready.forEach((q) => URL.revokeObjectURL(q.url))
      }
    }
    const lost = taken.length - ready.length
    setNotice([files.length > MAX_PHOTOS && `Đã chọn ${files.length} ảnh, trang này lấy ${MAX_PHOTOS} ảnh đầu.`, lost > 0 && `${lost} ảnh không mở được, thử ảnh JPEG hoặc PNG.`].filter(Boolean).join(' '))
    setWork(null)
    if (!ready.length) return
    setPhotos(ready)
    setResult(null)
  }

  /** Mở ảnh, đặt từng người vào chỗ, rồi mới hiện cả cảnh */
  const show = async (alive: () => boolean, scene: AiScene, sources: { id: string; blob: Blob; focal35: number }[], info: { id: string; set?: string; model: string; people: People; ms: number }) => {
    const opened: Decoded[] = [],
      byIndex = new Map<number, OverviewPhoto>(),
      ordered = groupByPhoto(scene.shots),
      shots: Placed[] = []
    try {
      await document.fonts.load("600 16px 'Be Vietnam Pro'", 'Đứng')
      for (const i of new Set(ordered.map((s) => s.photo))) {
        const s = sources[i]!,
          image = await decode(s.blob)
        opened.push(image)
        byIndex.set(i, { id: s.id, image, ...sizeOf(image), focal35: s.focal35, horizon: scene.horizons[i]!, number: sources.length > 1 ? i + 1 : null })
      }
      for (const [i, ai] of ordered.entries()) {
        if (!alive()) break
        setWork({ text: `Đang đặt người vào chỗ ${i + 1} trong ${ordered.length}` })
        await rest()
        const { spot, doubtful } = placeShot(ai, byIndex.get(ai.photo)!)
        shots.push({ ai, doubtful, first: spot, spot })
      }
    } catch (e) {
      opened.forEach(release)
      throw e
    }
    if (!alive()) return opened.forEach(release)
    const blank: SceneGrade = {
      ...info,
      at: new Date().toISOString(),
      photoCount: sources.length,
      graded: false,
      spots: shots.map(({ ai, doubtful }) => ({ poseId: ai.poseId, photo: ai.photo + 1, box: ai.box, place: false, size: false, want: false, moved: false, doubtful })),
      dropped: scene.dropped,
    }
    update((t) => addScene(t, blank))
    setResult({ scene, photos: byIndex, images: opened, shots, blank })
    setWork(null)
  }
  const broken = (alive: () => boolean, text: string) => {
    if (!alive()) return
    setWork(null)
    setTrouble({ text })
  }

  const ask = async () => {
    if (!photos.length) return setTrouble({ text: 'Chưa có ảnh. Chọn 1 đến 5 tấm của cùng một chỗ.' })
    if (!key.trim()) return setTrouble({ text: tell('no_key') })
    if (!agreed && !confirming) return (setTrouble(null), setConfirming(true))
    if (!agreed) {
      setAgreed(true)
      remember(AGREED_PLACE, 'co', () => localStorage)
    }
    const alive = start('Đang hỏi AI', Date.now()),
      control = (asking.current = new AbortController()),
      note = (model: string, reason: FailReason, detail: string) => update((t) => addFail(t, { at: new Date().toISOString(), model, reason, detail })),
      models = askOrder(model),
      failed = (by: string, reason: FailReason, detail: string) => {
        note(by, reason, detail)
        setWork(null)
        setTrouble({ text: tell(reason, models.length), detail })
      }
    setResult(null)
    try {
      const sent = await Promise.all(photos.map(async (p) => ({ base64: await toBase64(p.small) }))),
        r = await analyzeScene(
          { apiKey: key, models, photos: sent, people, note: remark, poses },
          {
            signal: control.signal,
            // Ở đây cần có câu trả lời để chấm, nên chờ lâu hơn ngoài đời
            timeoutMs: models.length > 1 ? 180_000 : undefined,
            onSkip: (s) => {
              if (!alive()) return
              note(s.model, s.reason, s.detail)
              setWork((w) => w && { ...w, text: `${s.model} chưa trả lời được. Đang hỏi ${s.next}` })
            },
          },
        )
      if (!alive()) return
      if (!r.ok) return failed(r.model, r.reason, r.detail)
      const set = photoSet(await Promise.all(photos.map((p) => p.small.arrayBuffer())))
      await show(() => alive() && !control.signal.aborted, r.scene, photos, { id: newId(), set, model: r.model, people, ms: r.ms })
      // AI đã trả lời nhưng người chấm dừng lúc đang đặt người: không có gì để chấm, phải nói ra
      if (alive() && control.signal.aborted) failed(r.model, 'cancelled', '')
    } catch {
      broken(alive, 'Không vẽ được cảnh này. Chọn lại ảnh rồi thử lần nữa.')
    } finally {
      if (asking.current === control) asking.current = null
    }
  }
  const trySample = async () => {
    const alive = start('Đang mở kết quả mẫu')
    setResult(null)
    try {
      const sources = await Promise.all(
          sampleScene.photos.map(async (src) => {
            const answer = await fetch(import.meta.env.BASE_URL + src)
            if (!answer.ok) throw new Error(`${src}: ${answer.status}`)
            return { id: src, blob: await answer.blob(), focal35: sampleScene.focal35 }
          }),
        ),
        r = readResult(JSON.stringify(sampleAnswer), { photoCount: sources.length, people: sampleScene.people, poses })
      if (!r.ok) throw new Error(r.errors.join('; '))
      await show(alive, r.scene, sources, { id: SAMPLE_ID, model: SAMPLE_MODEL, people: sampleScene.people, ms: 0 })
    } catch {
      broken(alive, 'Chưa tải được cảnh mẫu, kiểm tra mạng rồi thử lại.')
    }
  }

  /** Cất cảnh vừa hỏi vào máy rồi mở bằng màn cảnh thật, xem được bài Tạo dáng và Cách chụp ngay tại chỗ */
  const openScene = async ({ scene, shots, blank }: Result) => {
    const alive = start('Đang mở cảnh')
    try {
      const { title, summary, warning, place, horizons } = scene,
        { id } = await createScene({ title, people: blank.people as People, note: remark.trim(), photos })
      await setShots(id, { source: 'ai', title, summary, warning, place: place ?? undefined, horizons, shots: shots.map((s) => ({ ...s.spot, id: newId(), photo: s.ai.photo, doubtful: s.doubtful && s.spot === s.first })) })
      if (alive()) navigate(`/canh/${id}?cho=1&hinh=chup`)
    } catch {
      broken(alive, 'Không cất được cảnh này vào máy. Máy có thể đã hết chỗ trống.')
    }
  }
  const grade = (r: Result, index: number, patch: Parameters<typeof gradeSpot>[3]) => update((t) => gradeSpot(addScene(t, r.blank), r.blank.id, index, patch))
  const move = (r: Result, index: number, spot: Spot, moved: boolean) => {
    setResult({ ...r, shots: r.shots.map((s, i) => (i === index ? { ...s, spot } : s)) })
    grade(r, index, { moved })
  }

  return (
    <main className="screen" style={{ paddingBottom: 32 }}>
      <BackButton onClick={() => navigate('/')}>Cảnh</BackButton>
      <h1>Chấm thử AI</h1>
      <p style={{ marginTop: 8 }}>Chọn 1 đến 5 tấm tổng quát của cùng một chỗ, xem AI đặt người ở đâu, rồi chấm từng chỗ.</p>

      <h3 style={{ marginTop: 16 }}>Ảnh của chỗ đó</h3>
      {photos.length > 0 && (
        <ul className="shots" style={{ marginTop: 6 }}>
          {photos.map((p, i) => (
            <li key={p.id}>
              <div className="cell" role="img" aria-label={`Tấm ${i + 1}`} style={{ backgroundImage: `url(${p.url})` }}>
                <i className="num" style={{ fontStyle: 'normal' }}>
                  {i + 1}
                </i>
              </div>
              {p.wide && <span>Tấm này chụp 0,5x, chụp lại ở 1x sẽ chuẩn hơn</span>}
            </li>
          ))}
        </ul>
      )}
      <input
        ref={picker}
        type="file"
        accept="image/*"
        multiple
        hidden
        aria-label="Ảnh của chỗ đó"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          e.target.value = '' // chọn lại đúng ảnh cũ thì vẫn báo
          void choose(files)
        }}
      />
      <button className="btn" style={{ marginTop: 8 }} disabled={!!work} onClick={() => picker.current?.click()}>
        {photos.length ? 'Chọn lại ảnh' : 'Chọn ảnh'}
      </button>
      {notice && (
        <p className="small" role="status" style={{ marginTop: 6 }}>
          {notice}
        </p>
      )}

      <h3 style={{ marginTop: 16 }}>Mấy người mẫu?</h3>
      <div className="pick" role="group" aria-label="Mấy người mẫu" style={{ marginTop: 6 }}>
        {([1, 2, 3] as const).map((n) => (
          <button key={n} aria-pressed={n === people} onClick={() => setPeople(n)}>
            {n} người
          </button>
        ))}
      </div>
      <label style={{ marginTop: 16 }}>
        <h3>Ghi chú</h3>
        <input className="field" style={{ marginTop: 6 }} value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="Không ghi cũng được" />
      </label>
      <label style={{ marginTop: 16 }}>
        <h3>Model</h3>
        <select className="field" style={{ marginTop: 6, fontFamily: 'inherit' }} value={model} onChange={(e) => setModel(e.target.value)}>
          <option value={AUTO}>Tự chọn: model nào rảnh thì hỏi</option>
          {MODELS.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      {ownKey ? (
        <>
          <div className="head" style={{ marginTop: 10, minHeight: 44 }}>
            <h3>Khóa AI</h3>
            <button className="link" onClick={() => navigate('/cai-dat')}>
              Đổi khóa
            </button>
          </div>
          <p>Đang dùng khóa trong Cài đặt.</p>
        </>
      ) : (
        <>
          <label style={{ marginTop: 16 }}>
            <h3>Khóa AI</h3>
            <input
              className="field"
              style={{ marginTop: 6 }}
              type="password"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={key}
              onChange={(e) => {
                setKey(e.target.value)
                remember(LAB_KEY, e.target.value.trim(), () => sessionStorage)
              }}
            />
          </label>
          <p className="small" style={{ marginTop: 6 }}>
            Khóa chỉ nằm trong thẻ này, đóng thẻ là mất.
          </p>
        </>
      )}

      {work ? (
        <div className="row" style={{ marginTop: 16, alignItems: 'center' }}>
          <p style={{ flex: 1 }} role="status">
            {work.text}
            {work.since && <Elapsed since={work.since} />}
          </p>
          <button className="btn" style={{ flex: 'none', padding: '0 24px' }} onClick={stop}>
            Dừng
          </button>
        </div>
      ) : confirming ? (
        <section style={{ marginTop: 16 }}>
          <p>Ảnh cảnh sẽ được gửi cho Google và có thể được dùng để cải thiện sản phẩm của họ. Chỉ gửi ảnh không có mặt người.</p>
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn" onClick={() => setConfirming(false)}>
              Không gửi
            </button>
            <button className="btn main" onClick={() => void ask()}>
              Đồng ý, hỏi AI
            </button>
          </div>
        </section>
      ) : (
        <>
          <button className="btn main big" style={{ marginTop: 16 }} onClick={() => void ask()}>
            Hỏi AI
          </button>
          <button className="btn" style={{ marginTop: 8 }} onClick={() => void trySample()}>
            Dùng kết quả mẫu
          </button>
        </>
      )}
      {trouble && (
        <div role="alert" style={{ marginTop: 10 }}>
          <p className="warn">{trouble.text}</p>
          {trouble.detail && (
            <p className="small" style={{ marginTop: 4, overflowWrap: 'anywhere' }}>
              Chi tiết: {trouble.detail}
            </p>
          )}
        </div>
      )}

      {result && (
        <section ref={top} style={{ marginTop: 24 }}>
          <ResultView key={result.blank.at} result={result} marks={table.scenes.find((s) => s.id === result.blank.id) ?? result.blank} onGrade={(i, patch) => grade(result, i, patch)} onMove={(i, spot, moved) => move(result, i, spot, moved)} />
          {result.blank.model !== SAMPLE_MODEL && (
            <button className="btn main big" style={{ marginTop: 20 }} onClick={() => void openScene(result)}>
              Mở cảnh này để chụp theo
            </button>
          )}
          <NoneGood
            graded={table.scenes.some((s) => s.id === result.blank.id && s.graded)}
            onClose={() => update((t) => closeScene(addScene(t, result.blank), result.blank.id))}
          />
        </section>
      )}
      <Totals table={table} stored={stored} onDelete={() => update(() => EMPTY)} />
    </main>
  )
}
/** Câu lỗi trong SPEC, thay "Đang gợi ý từ thư viện" bằng việc làm tiếp ở trang này */
const tell = (r: FailReason, asked = 1) => `${failWhat(r)} ${r === 'quota' && asked > 1 ? `Đã hỏi cả ${asked} model đều vậy. Đợi chừng 10 phút rồi hỏi lại.` : NEXT[r]}`

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [])
  return <span aria-hidden="true">, {Math.max(0, Math.floor((now - since) / 1000))} giây</span>
}

/* ---------- Kết quả của một cảnh ---------- */
function ResultView({ result, marks, onGrade, onMove }: { result: Result; marks: SceneGrade; onGrade: (index: number, patch: { place?: boolean; size?: boolean; want?: boolean }) => void; onMove: (index: number, spot: Spot, moved: boolean) => void }) {
  const { scene, photos, shots, blank } = result,
    // Mỗi tấm một hình riêng, nên mỗi tấm nhớ người đang chọn của nó
    [picked, setPicked] = useState<Record<number, number>>({}),
    order = [...new Set(shots.map((s) => s.ai.photo))]
  return (
    <>
      <h2>{scene.title}</h2>
      {scene.summary && <p>{scene.summary}</p>}
      {scene.warning && <p className="warn">AI nhắc: {scene.warning}</p>}
      <p className="small" style={{ marginTop: 4 }}>
        {blank.model === SAMPLE_MODEL ? 'Kết quả mẫu soạn sẵn, không hỏi AI.' : `${blank.model}, chờ ${seconds(blank.ms)} giây.`} {blank.photoCount} tấm, {shots.length} chỗ.
      </p>
      {scene.dropped.length > 0 && (
        <>
          <p className="small" style={{ marginTop: 8 }}>
            Bỏ {scene.dropped.length} chỗ AI trả về, số đếm theo thứ tự AI viết:
          </p>
          <ul className="list small">
            {scene.dropped.map((d, i) => (
              <li key={i} style={{ overflowWrap: 'anywhere' }}>
                {d}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="small" style={{ marginTop: 8 }}>
        Chấm theo chỗ AI đặt lúc đầu. Kéo người sang chỗ khác thì trang tự ghi là phải kéo.
      </p>
      {order.map((photo) => {
        const from = shots.findIndex((s) => s.ai.photo === photo),
          mine = shots.filter((s) => s.ai.photo === photo),
          selected = picked[photo] ?? 0
        return (
          <section key={photo} style={{ marginTop: 16 }}>
            <h3>Tấm {photo + 1}</h3>
            <div style={{ marginTop: 6 }}>
              <Stage>
                <PhotoSpots photo={photos.get(photo)!} shots={mine} selected={selected} firstNumber={from + 1} onSelect={(i) => setPicked((p) => ({ ...p, [photo]: i }))} onMove={(s) => onMove(from + selected, s, true)} />
              </Stage>
            </div>
            {mine.map((s, k) => (
              <SpotCard key={k} shot={s} number={from + k + 1} mark={marks.spots[from + k] ?? blank.spots[from + k]!} onGrade={(patch) => onGrade(from + k, patch)} onReset={() => onMove(from + k, s.first, false)} />
            ))}
          </section>
        )
      })}
    </>
  )
}
/** SpotBoard dựng lại hình mỗi khi danh sách chỗ là mảng mới, nên giữ nguyên mảng khi không ai bị kéo */
function PhotoSpots({ photo, shots, selected, firstNumber, onSelect, onMove }: { photo: OverviewPhoto; shots: Placed[]; selected: number; firstNumber: number; onSelect: (i: number) => void; onMove: (s: Spot) => void }) {
  const kept = useRef<Spot[]>([]),
    spots = shots.map((s) => s.spot)
  if (spots.length !== kept.current.length || spots.some((s, i) => s !== kept.current[i])) kept.current = spots
  return <SpotBoard photo={photo} spots={kept.current} selected={selected} firstNumber={firstNumber} onSelect={onSelect} onOpenPose={() => {}} onOpenShot={() => {}} onMove={onMove} />
}
function SpotCard({ shot, number, mark, onGrade, onReset }: { shot: Placed; number: number; mark: SceneGrade['spots'][number]; onGrade: (patch: { place?: boolean; size?: boolean; want?: boolean }) => void; onReset: () => void }) {
  const { ai, doubtful, first, spot } = shot,
    said: [string, string | null][] = [
      ['Đứng', ai.stand],
      ['Chụp từ', ai.camera],
      ['Vì sao', ai.why],
      ['Dọn', ai.clean.map((c) => c.label).join(', ') || null],
      ['Sáng', ai.sun ? `${LIGHTS[ai.light]}, ${SUNS[ai.sun]}` : LIGHTS[ai.light]],
      ['Chiều sâu', ai.depth ? `${DEPTHS[ai.depth.kind]}: ${ai.depth.label}` : 'Không dùng'],
    ]
  return (
    <article style={{ marginTop: 14 }}>
      <h3>
        {number}. {poseById(ai.poseId)!.title}
      </h3>
      {doubtful && spot === first && <p className="warn">Cỡ người chỗ này có thể chưa đúng, chụm hai ngón để chỉnh</p>}
      <dl className="facts small" style={{ marginTop: 4 }}>
        {said.map(([name, text]) => (
          <div key={name} style={{ display: 'contents' }}>
            <dt>{name}</dt>
            <dd>{text ?? 'AI không ghi'}</dd>
          </div>
        ))}
      </dl>
      <div className="row" role="group" aria-label={`Chấm chỗ ${number}`} style={{ marginTop: 8 }}>
        {(
          [
            ['place', 'Đúng chỗ'],
            ['size', 'Đúng cỡ'],
            ['want', 'Muốn chụp theo'],
          ] as const
        ).map(([k, name]) => (
          <button key={k} className={mark[k] ? 'btn main' : 'btn'} aria-pressed={mark[k]} onClick={() => onGrade({ [k]: !mark[k] })}>
            {name}
          </button>
        ))}
      </div>
      {spot !== first && (
        <button className="link" onClick={onReset}>
          Về như gợi ý
        </button>
      )}
    </article>
  )
}
function NoneGood({ graded, onClose }: { graded: boolean; onClose: () => void }) {
  return graded ? (
    <p className="small" style={{ marginTop: 14 }}>
      Cảnh này đã tính vào bảng chấm.
    </p>
  ) : (
    <button className="btn" style={{ marginTop: 14, width: '100%' }} onClick={onClose}>
      Không chỗ nào đạt
    </button>
  )
}

/* ---------- Bảng chấm ---------- */
function Totals({ table, stored, onDelete }: { table: GradeTable; stored: boolean; onDelete: () => void }) {
  const [sure, setSure] = useState(false),
    totals = summarize(table),
    all = overall(table)
  return (
    <section style={{ marginTop: 28 }}>
      <h2>Bảng chấm</h2>
      <p className="small">Mốc qua đợt 2: 8 trong 10 chỗ vừa đúng chỗ vừa đúng cỡ, 8 trong 10 cảnh có một chỗ muốn chụp theo, chấm đủ {NEED_SCENES} cảnh.</p>
      {!stored && <p className="warn">Máy này không cho lưu. Tải bảng chấm trước khi đóng trang.</p>}
      {totals.length === 0 && <p style={{ marginTop: 8 }}>Chưa chấm cảnh nào.</p>}
      {all && <ModelView m={all} />}
      {totals.map((m) => (
        <ModelView key={m.model} m={m} part={all !== null && !m.sample} />
      ))}
      {totals.length > 0 &&
        (sure ? (
          <div role="alert" style={{ marginTop: 14 }}>
            <p className="warn">Xóa hết {table.scenes.length} cảnh trong bảng? Xóa rồi không lấy lại được.</p>
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn" onClick={() => setSure(false)}>
                Giữ lại
              </button>
              <button className="btn main" onClick={() => (onDelete(), setSure(false))}>
                Xóa hẳn
              </button>
            </div>
          </div>
        ) : (
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn main" onClick={() => download(exportTable(table, new Date()), `bang-cham-ai-${new Date().toLocaleDateString('sv-SE')}.json`)}>
              Tải bảng chấm
            </button>
            <button className="btn" onClick={() => setSure(true)}>
              Xóa bảng chấm
            </button>
          </div>
        ))}
    </section>
  )
}
/** part: đã có dòng cộng các model ở trên thì từng model không kết luận riêng */
function ModelView({ m, part = false }: { m: ModelTotal; part?: boolean }) {
  const fails = (Object.entries(m.fails) as [FailReason, number][]).map(([r, n]) => `${FAIL_NAMES[r]} ${n}`),
    lines: [string, string][] = [['Đã chấm', `${m.scenes} cảnh${m.answers > m.scenes ? `, ${m.answers} lần hỏi` : ''}${m.waiting ? `, còn ${m.waiting} cảnh chưa chấm` : ''}`]]
  if (m.scenes)
    lines.push(
      ['Đúng chỗ, đúng cỡ', `${m.good} trong ${m.spots} chỗ${m.spots && !m.sample ? (m.spotsPass ? ', đạt mốc' : ', chưa đạt mốc') : ''}`],
      ['Muốn chụp theo', `${m.want} trong ${m.answers} ${m.answers > m.scenes ? 'lần hỏi' : 'cảnh'}${!m.sample ? (m.scenesPass ? ', đạt mốc' : ', chưa đạt mốc') : ''}`],
      ['Phải kéo lại', `${m.moved} chỗ`],
      ['Cỡ đáng ngờ', `${m.doubtful} chỗ`],
    )
  if (m.dropped) lines.push(['AI đặt hỏng', `${m.dropped} chỗ, app đã bỏ`])
  if (m.averageMs !== null && !m.sample) lines.push(['Chờ trung bình', `${seconds(m.averageMs)} giây`])
  if (fails.length) lines.push(['Lần hỏi hỏng', fails.join(', ')])
  return (
    <section style={{ marginTop: 14 }}>
      <h3 style={{ overflowWrap: 'anywhere' }}>{modelName(m.model)}</h3>
      <dl className="facts" style={{ marginTop: 4 }}>
        {lines.map(([name, text]) => (
          <div key={name} style={{ display: 'contents' }}>
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      {!part && (
        <p className="small" style={{ marginTop: 4 }}>
          {m.sample
            ? 'Để thử trang, không tính vào mốc.'
            : !m.enough
              ? `Chấm thêm ${NEED_SCENES - m.scenes} cảnh nữa mới kết luận được.`
              : m.spotsPass && m.scenesPass
                ? 'Đủ mốc để qua đợt 2.'
                : 'Chưa đủ mốc để qua đợt 2. Tải bảng chấm gửi cho Claude.'}
        </p>
      )}
    </section>
  )
}
