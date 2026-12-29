// Màn cảnh: Chọn chỗ, Tạo dáng, Cách chụp trên cùng một cảnh. Đường dẫn giữ chỗ và hình đang xem.
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { useLocation, useNavigate, useOutlet, useParams, useSearchParams } from 'react-router-dom'
import { changePose, keepInside, mirrorSpot, poseById, poseLesson, poses, setSide, shootLesson, type OverviewPhoto, type Prop, type Side, type Spot } from '../../ve'
import { isPlain, spotInUse } from '../../core/depth-off'
import { isChanged, withMarks } from '../../core/kept'
import { BASE, saveQueue } from '../../core/save-queue'
import { leansOnRailing, neededProp, shootFacts } from '../../core/scene-text'
import { NO_SAMPLE_PHOTOS, deleteScene, ensureSampleScene, getScene, markDone, poseStates, saveResult, setShots, updateShot, withPatch, type ScenePatch } from '../../data/db'
import { openPhoto } from '../../data/overview'
import type { ResultPhoto } from '../../data/result-photo'
import { hold } from '../../data/revive'
import { isSample } from '../../data/sample-scene'
import type { PoseState, Scene, SceneShot } from '../../data/types'
import { Compare, useComparing } from '../../ui/Compare'
import { EditPose } from '../../ui/edit/EditPose'
import { EditShot } from '../../ui/edit/EditShot'
import { screenChanged } from '../../ui/edit/second-tap'
import { SpotBoard } from '../../ui/edit/SpotBoard'
import { useEditing } from '../../ui/edit/use-editing'
import { GuideSheet } from '../../ui/GuideSheet'
import { fontsSoon } from '../../ui/late-fonts'
import { LessonPlayer } from '../../ui/LessonPlayer'
import { paramsNow } from '../../ui/params-now'
import { Pick } from '../../ui/Pick'
import { PoseStrip } from '../../ui/PoseStrip'
import { ResultStrip } from '../../ui/ResultStrip'
import { ShootDetails } from '../../ui/ShootDetails'
import { Stage } from '../../ui/Stage'
import { stageRatio } from '../../ui/stage-ratio'
import { useBuilt } from '../../ui/use-built'
import { useLate } from '../../ui/use-late'
import { from } from '../../ui/use-leave'
import type { LessonStart } from '../../ui/use-lesson'
import { addSpot, fromLibrary, isAnswered, measures, stopAsking, takeOffer } from '../analyze-scene'
import { recordThrown } from '../errors'
import { forgetTaken, pickTaken } from '../taken-photo'
import { useAsking } from '../use-asking'
import { useLessonPlace } from '../use-lesson-place'
import type { Matching } from './MatchScreen'
import { AiNews, PropPick } from './NoAi'

type View = 'canh' | 'dang' | 'chup'
const VIEWS = [
    ['canh', 'Chọn chỗ'],
    ['dang', 'Tạo dáng'],
    ['chup', 'Cách chụp'],
  ] as const satisfies readonly (readonly [View, string])[]

/* Dòng nhắc kéo người: làm được một lần là biết, không hiện lại nữa */
const HINT_KEY = 'so-dang:da-biet-keo-nguoi'
const knowsDrag = () => {
  try {
    return localStorage.getItem(HINT_KEY) !== null
  } catch {
    return false
  }
}
const rememberDrag = () => {
  try {
    localStorage.setItem(HINT_KEY, '1')
  } catch {
    // máy chặn lưu trữ thì lần sau nhắc lại, không sao
  }
}
/** Nằm ngay trong khung ảnh đang trống, vừa mở là thấy. Khung của Tạo dáng là người mẫu chứ không phải tấm ảnh, nên ở đó câu này nằm dưới bài */
export const PHOTO_LOST = 'Không mở được tấm ảnh này.\nChọn chỗ ở tấm khác.'
export const PHOTO_UNKEPT = 'Chưa cất được ảnh. Máy có thể đã hết chỗ trống.'
/** Các lần mở màn So với mẫu đã so xong. Vuốt đi tới thì gặp lại bài mở từ lần đó, mà sau lưng nó không còn màn So nữa. Nằm ngoài màn: ra trang Cảnh rồi vuốt đi tới vẫn phải nhớ */
const ended = new Set<string>()
/** Khung ảnh còn trống. Quá một giây mà không có chữ nào thì tưởng app hỏng */
export function Opening() {
  const late = useLate()
  return (
    <p className="lost" role="status">
      {late && 'Đang mở ảnh'}
    </p>
  )
}
/** Màn hình chỉ nói là chưa lưu được, còn vì sao thì nằm ở sổ lỗi */
const noteUnsaved = (e: unknown): never => {
  recordThrown(e, 'Lưu cảnh')
  throw e
}

export function SceneScreen() {
  const { id = '' } = useParams(),
    [scene, setScene] = useState<Scene | null>(null),
    [problem, setProblem] = useState<string | null>(null),
    // Đọc sẵn cùng lúc với cảnh: chọn món đồ là có dáng mới ngay, không phải chờ đọc
    states = useRef<PoseState[]>([]),
    navigate = useNavigate()
  useEffect(() => {
    let on = true
    setScene(null)
    setProblem(null)
    void (async () => {
      try {
        if (isSample(id)) await ensureSampleScene(id)
        const [found, known] = await Promise.all([getScene(id), poseStates(), fontsSoon()])
        if (!on) return
        states.current = known
        if (!found) setProblem('Không thấy cảnh này trong máy.')
        else if (found.shots.length) setScene(found)
        // Chưa có gợi ý nào: AI còn đang xem, hoặc app bị tắt lúc đang hỏi
        else navigate(`/canh/${id}/dang-xem`, { replace: true })
      } catch (e) {
        recordThrown(e, 'Mở cảnh')
        if (!on) return
        if (!isSample(id)) setProblem('Không mở được cảnh này. Đóng app rồi mở lại.')
        else if (e instanceof Error && e.message === NO_SAMPLE_PHOTOS) setProblem('Không tải được cảnh mẫu. Kiểm tra mạng rồi mở lại.')
        else setProblem('Không lưu được cảnh mẫu. Máy có thể đã hết chỗ trống, xóa bớt rồi mở lại.')
      }
    })()
    return () => {
      on = false
    }
  }, [id])
  // AI vừa xem xong trong lúc đang mở cảnh: chỉ lấy câu hỏi và lý do mới, các chỗ thì không đổi dưới tay người dùng
  const asking = useAsking().has(id),
    behind = useRef(false),
    opened = scene?.id === id
  if (asking) behind.current = true
  useEffect(() => {
    if (asking || !opened || !behind.current) return
    behind.current = false
    getScene(id).then(
      (s) => setScene((now) => (s && now?.id === s.id ? { ...now, reason: s.reason, offer: s.offer, offerHidden: s.offerHidden } : now)),
      (e) => recordThrown(e, 'Mở cảnh'),
    )
  }, [id, asking, opened])
  if (opened) return <SceneView key={id} scene={scene} onChange={setScene} states={states} />
  if (!problem)
    return (
      <main className="screen full" aria-busy="true">
        <Stage>
          <Opening />
        </Stage>
      </main>
    )
  return (
    <main className="screen">
      <h1>{problem}</h1>
      <button className="btn main big" style={{ marginTop: 16 }} onClick={() => navigate('/')}>
        Về trang Cảnh
      </button>
    </main>
  )
}

interface SceneViewProps {
  scene: Scene
  onChange: (change: (now: Scene | null) => Scene | null) => void
  /** Dáng nào đã thả tim, đã chụp hôm nay */
  states: RefObject<PoseState[]>
}
function SceneView({ scene, onChange, states }: SceneViewProps) {
  const [params, setParams] = useSearchParams(),
    navigate = useNavigate(),
    { editing, open, close } = useEditing(),
    [photo, setPhoto] = useState<{ index: number; photo: OverviewPhoto } | null>(null),
    [unsaved, setUnsaved] = useState(false),
    // Ảnh vừa chụp cất không được
    [unkept, setUnkept] = useState(false),
    [photoLost, setPhotoLost] = useState(false),
    [knows, setKnows] = useState(knowsDrag),
    [changingPose, setChangingPose] = useState(false),
    // Vừa đổi Trái, Giữa, Phải: chỗ này vào thẳng bước canh cột
    [sided, setSided] = useState<SceneShot | null>(null)
  const { shots } = scene,
    indexIn = (p: URLSearchParams) => Math.max(0, Math.min(shots.length - 1, (Number.parseInt(p.get('cho') ?? '1', 10) || 1) - 1)),
    index = indexIn(params),
    shot = shots[index]!,
    // Chỉ cần cỡ ảnh, nên ảnh chưa mở xong cũng biết chỗ nào đang chụp thường
    sizes = useMemo(() => measures(scene.photos), [scene.photos]),
    inUse = useCallback((s: SceneShot) => spotInUse(sizes[s.photo]!, s), [sizes]),
    spot = useMemo(() => inUse(shot), [inUse, shot]),
    // Nhận gợi ý của AI thì đường chân trời của ảnh đổi theo
    horizon = scene.photos[shot.photo]?.horizon,
    view = VIEWS.find(([v]) => v === params.get('hinh'))?.[0] ?? 'canh'

  /* ---------- Ảnh ---------- */
  const latest = useRef({ scene, at: shot.photo })
  latest.current = { scene, at: shot.photo }
  useEffect(() => {
    let on = true
    setPhotoLost(false)
    openPhoto(latest.current.scene, shot.photo).then(
      (p) => on && setPhoto({ index: shot.photo, photo: p }),
      (e) => {
        recordThrown(e, 'Mở ảnh cảnh')
        if (!on) return
        setPhotoLost(true)
        // Bỏ luôn tấm xem trước đó: trong lúc xem tấm hỏng, vẽ thẻ của các tấm khác là kho ảnh đóng nó mất
        setPhoto(null)
      },
    )
    return () => {
      on = false
    }
  }, [shot.photo, horizon])
  // Mở tấm khác để vẽ thẻ thì tấm đang xem phải được giữ lại: chạm vào nó trước, vì chỉ có ba tấm gần nhất còn mở
  const load = useCallback(async (i: number) => {
      const { scene, at } = latest.current
      // Tấm đang xem hỏng thì thôi, thẻ của tấm khác vẫn phải có hình
      if (i !== at) await openPhoto(scene, at).catch(() => null)
      return openPhoto(scene, i)
    }, []),
    onStage = photo?.index === shot.photo && photo.photo.horizon === horizon ? photo.photo : null
  // Tấm ảnh hỏng thì không có gì để chỉnh. Để nguyên thì chọn sang tấm lành là màn chỉnh tự bật lên
  const stuck = photoLost && editing !== null
  useEffect(() => {
    if (stuck) close()
  }, [stuck])

  /* ---------- Đi lại ---------- */
  // Đổi hình là dựng lại cả nhóm nút, nút đang đứng bị gỡ mất. Đi bằng bàn phím thì đứng tiếp ở nút vừa chọn
  const focused = useRef(false),
    keepFocus = useCallback((group: HTMLDivElement | null) => {
      if (focused.current && document.activeElement === document.body) group?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true })
    }, [])
  const goTo = (to: { cho?: number; hinh?: View }) => {
    const next = paramsNow()
    next.set('cho', String((to.cho ?? indexIn(next)) + 1))
    next.set('hinh', to.hinh ?? view)
    next.delete('so')
    setParams(next, { replace: true })
    if (to.hinh && to.hinh !== view) {
      focused.current = document.activeElement !== document.body
      setSided(null)
      scrollTo({ top: 0 })
    }
  }
  // Mở từ "Lệch chỗ nào" của màn So với mẫu: xem bước đó xong thì lùi về so tiếp. so: lần mở màn So nào
  const { key, state } = useLocation(),
    { step, so = '' } = (state ?? {}) as { step?: number; so?: string },
    seeing = step !== undefined && !ended.has(so),
    leave = () => {
      if (!seeing) return navigate('/')
      screenChanged()
      navigate(-1)
    }

  /* ---------- Sửa chỗ đang chọn, lưu ngay ---------- */
  const [store] = useState(() =>
    saveQueue<() => Promise<void>>(
      (_, write) => write().catch(noteUnsaved),
      (lost, again) => {
        setUnsaved(lost)
        hold(scene.id, lost ? again : null)
      },
    ),
  )
  // Cảnh vừa đọc lại từ kho: món hỏng của lần mở trước không còn trên màn, để nó ghi bù là đè lên thứ sắp sửa
  useEffect(() => hold(scene.id, null), [])
  /** Thẻ đang chọn đúng ở lúc bấm. Vừa chạm thẻ khác mà màn chưa kịp vẽ lại thì shot còn là thẻ cũ */
  const picked = () => latest.current.scene.shots[indexIn(paramsNow())] ?? shot
  const save = (spot: Spot, more: Partial<SceneShot> = {}, of = shot): SceneShot => {
    // Đang chụp thường thì các màn chỉnh nhận chỗ đứng đã bỏ chiều sâu: cách AI tìm ra vẫn phải nằm nguyên để bật lại được
    const next: SceneShot = { ...of, ...spot, depth: of.depth, ...more, mine: of.mine || isChanged(of, spot) },
      // Dấu đã chụp và ảnh của nó ghi riêng: lần sửa này ghi hỏng, tới lúc ghi bù mà mang theo thì trỏ lại vào ảnh cũ đã xóa
      { id, doneAt, resultImageId, ...patch } = next
    onChange((now) => now && { ...now, shots: now.shots.map((s) => (s.id === id ? next : s)) })
    store(id, async () => {
      // Tới lúc ghi bù thì chỗ này có thể đã nhường cho gợi ý mới: không còn gì để ghi
      if (latest.current.scene.shots.some((s) => s.id === id)) await updateShot(scene.id, id, patch)
    })
    return next
  }

  /* ---------- Chụp xong, so với mẫu: /canh/:id/so nằm trong màn này ---------- */
  const here = `/canh/${scene.id}`,
    /** Lượt cất ảnh mới nhất của từng chỗ. Đã có lượt sau thì lượt trước hỏng không cần báo: ảnh đang cần là ảnh sau */
    lastKeep = useRef(new Map<string, string>()),
    toMatch = () => {
      // Chạm hai lần liền
      if (location.hash.split('?')[0] !== `#${here}`) return
      // iPhone chỉ mở bộ chọn ảnh ngay trong cú chạm: gọi trước khi đổi màn. Chỗ đã có ảnh thì mở thẳng ảnh đó
      if (!shot.resultImageId) pickTaken(shot.id)
      // Trình duyệt nhớ chỗ cuộn lúc rời đi: để nguyên thì "Chụp lại" về tới cuối bài, không thấy hình
      scrollTo(0, 0)
      if (seeing) leave()
      else navigate(`${here}/so?cho=${index + 1}`, { state: from('cách chụp') })
    },
    toSpots = () => {
      screenChanged()
      ended.add(key)
      navigate(`${here}?cho=${index + 1}&hinh=canh`, { replace: true })
    },
    /** Chỉ đổi trên màn. Vào kho là việc của markDone và saveResult */
    ticked = (more: (s: SceneShot) => Partial<SceneShot>) => onChange((now) => now && { ...now, shots: now.shots.map((s) => (s.id === shot.id ? { ...s, ...more(s) } : s)) }),
    done = () => {
      // Chuyển hình trước, ghi sau: chờ ghi xong mới chuyển thì người vừa bấm lùi bị kéo lại vào cảnh
      toSpots()
      setUnkept(false)
      ticked(() => ({ doneAt: new Date().toISOString() }))
      store(`đã chụp ${shot.id}`, async () => {
        await markDone(scene.id, shot.id)
        states.current = await poseStates()
      })
    },
    keep = async (photo: ResultPhoto) => {
      const doneAt = new Date().toISOString()
      lastKeep.current.set(shot.id, doneAt)
      setUnkept(false)
      // Hiện dấu ngay lúc bấm: đợi cất xong mới hiện thì trong lúc đó gợi ý mới còn thay được chỗ này, ảnh thành vô chủ
      ticked(() => ({ doneAt }))
      try {
        // Cả bộ chỗ chưa vào được máy thì kho chưa biết chỗ này: ghi bù trước đã. Không phải đợi, kho làm đúng thứ tự gọi
        if (owed.current) writeAll(owed.current)
        const resultImageId = await saveResult(scene.id, shot.id, photo)
        ticked(() => ({ resultImageId }))
      } catch (e) {
        recordThrown(e, 'Cất ảnh vừa chụp')
        // Trong lúc cất mà đã đánh dấu lần nữa thì dấu đó không phải của lượt này
        ticked((s) => (s.doneAt === doneAt ? { doneAt: shot.doneAt } : {}))
        if (lastKeep.current.get(shot.id) === doneAt) setUnkept(true)
        throw e
      }
      poseStates().then(
        (now) => (states.current = now),
        (e) => recordThrown(e, 'Đọc dáng đã chụp'),
      )
    },
    match = useOutlet({ sceneId: scene.id, number: index + 1, shot, spot, photo: onStage, lost: photoLost, onDone: done, onKeep: keep, onSpots: toSpots } satisfies Matching)
  // Sang chỗ khác, ra khỏi cảnh thì thôi giữ ảnh đang so dở
  useEffect(
    () => () => {
      forgetTaken()
      setUnkept(false)
    },
    [shot.id],
  )
  const learned = () => {
    if (knows) return
    rememberDrag()
    setKnows(true)
  }
  const saveEdit = (spot: Spot) => {
    learned()
    save(spot)
  }
  /** Dáng vừa khác đi mà chân, thân ra ngoài hình thì đẩy người vào vừa đủ. Chỉ cần cỡ ảnh, nên ảnh chưa mở xong hay ảnh hỏng cũng tính được */
  const settle = (before: SceneShot, after: Spot): Spot => keepInside(measures(latest.current.scene.photos)[before.photo]!, before, after, stageRatio())

  /* ---------- Cảnh không có AI ---------- */
  /** Các lần đổi cả cảnh chưa vào được máy. Lần sau mang theo phần của lần trước: trong hàng đợi nó thế chỗ lần trước */
  const owed = useRef<ScenePatch | null>(null),
    writeAll = (all: ScenePatch) =>
      store(BASE, async () => {
        await setShots(scene.id, (kept) => {
          if (kept.source === 'ai' && all.source !== 'ai') throw new Error('Cảnh này đã nhận gợi ý của AI ở một thẻ khác')
          // Tới lúc ghi thì có chỗ đã được sửa tiếp, câu nhắc đã bấm "Đã hiểu": lấy đúng thứ đang thấy
          const { shots, warning } = latest.current.scene
          return { ...all, shots: withMarks(shots, kept.shots), warning: all.warning && warning }
        })
        if (owed.current === all) owed.current = null
      })
  /** Thay cả bộ chỗ đứng. Màn hình là bản đúng, kho chép theo: đổi trên màn trước rồi mới ghi, máy ghi chậm hay ghi hỏng cũng không kéo màn hình về bản cũ */
  const swap = (patch: ScenePatch) => {
    // Vẽ xong ngay trong lần chạm này: lần chạm liền sau đó phải gặp người mới, không phải người vừa bị thay
    flushSync(() => onChange((now) => now && withPatch(now, patch)))
    writeAll((owed.current = { ...owed.current, ...patch }))
  }
  /** Ghi lại một câu người dùng vừa trả lời, không đụng tới chỗ nào */
  const mark = (what: string, patch: ScenePatch) => {
    onChange((now) => now && withPatch(now, patch))
    store(what, () => setShots(scene.id, patch))
  }
  const answerOffer = (take: boolean) => {
    if (!take) return mark('không xem', { offerHidden: true })
    const patch = takeOffer(scene)
    if (!patch) return
    swap(patch)
    // Chỗ người dùng giữ lại đứng trước, nên phải chuyển tới chỗ đầu tiên của AI thì mới thấy có gì mới
    goTo({ cho: latest.current.scene.shots.findIndex((s) => scene.offer!.shots.some((o) => o.id === s.id)) })
    scrollTo({ top: 0 })
  }

  if (match) return <Fragment key={shot.id}>{match}</Fragment>
  const tabs = <Pick label="Hình" options={VIEWS} value={view} onPick={(hinh) => goTo({ hinh })} ref={keepFocus} />,
    trouble = (
      <>
        {(unsaved || isAnswered(scene.id)) && <p className="warn">Chưa lưu được thay đổi vừa rồi. Máy có thể đã hết chỗ trống, xóa bớt rồi làm lại.</p>}
        {unkept && <p className="warn">{PHOTO_UNKEPT}</p>}
        {photoLost && view === 'dang' && <p className="warn">{PHOTO_LOST}</p>}
      </>
    )
  return (
    <main className="screen full" style={{ paddingBottom: 'calc(var(--bottom) + 24px)' }}>
      {view === 'canh' ? (
        <SpotView
          // Nhận gợi ý của AI là thành cảnh khác hẳn: dựng lại từ đầu
          key={scene.source}
          {...{ scene, index, photo: onStage, tabs, trouble, load, inUse }}
          lost={photoLost}
          hint={!knows}
          changingPose={changingPose}
          onChangingPose={setChangingPose}
          onSelect={(cho) => goTo({ cho })}
          onAdd={(photo) => {
            const { shots, at } = addSpot(scene, states.current, photo)
            // Các thẻ sau dồn lên dưới ngón tay: chạm đúp thì cú sau bỏ qua, nếu không là thêm luôn ở tấm bên cạnh
            screenChanged()
            swap({ source: scene.source, shots })
            goTo({ cho: at })
          }}
          onLeave={leave}
          onOpen={open}
          // Vừa tự tay đặt chỗ, đặt cỡ thì cỡ này là của người dùng, không còn đáng ngờ
          onMove={(s) => {
            learned()
            save(s, { doubtful: false })
          }}
          onMirror={() => {
            const s = picked()
            save(settle(s, mirrorSpot(s)), {}, s)
          }}
          onPose={(id) => {
            const s = picked(),
              next = settle(s, changePose(s, id))
            // Dáng mới không dùng được cách cũ thì bỏ luôn dấu chụp thường, vì không còn gì để tắt
            save(next, next.depth ? {} : { depth: null, depthOff: undefined }, s)
          }}
          onProp={(prop) => swap(fromLibrary(scene, states.current, prop))}
          onOffer={answerOffer}
          onHeard={() => mark('đã hiểu', { warning: '' })}
          onDelete={async () => {
            try {
              await deleteScene(scene.id)
              stopAsking(scene.id)
              // Thứ chưa vào máy của cảnh này thì khỏi ghi bù
              hold(scene.id, null)
            } catch (e) {
              recordThrown(e, 'Xóa cảnh')
              return setUnsaved(true)
            }
            navigate('/', { replace: true })
          }}
        />
      ) : (
        <LessonView
          key={`${shot.id} ${view}`}
          kind={view}
          cho={index + 1}
          shot={shot}
          spot={spot}
          photo={onStage}
          lost={photoLost}
          start={sided === shot}
          covered={editing !== null && !photoLost}
          // Chỗ thêm ở tấm AI không nói gì tới thì không có mục sun: app cũng không biết nắng ở đâu
          prop={scene.prop}
          lightKnown={scene.source !== 'quy_tac' && (shot.light !== 'deu' || shot.sun !== undefined)}
          tabs={tabs}
          trouble={trouble}
          onLeave={leave}
          leaveName={seeing ? 'Về So với mẫu' : undefined}
          link={
            <button className="link" disabled={photoLost} onClick={() => open(view)}>
              {view === 'dang' ? 'Chỉnh dáng' : 'Chỉnh cách chụp'}
            </button>
          }
          onSide={(side) => setSided(save(setSide(shot, side)))}
          onDepth={(off) => off !== !!shot.depthOff && save(shot, { depthOff: off || undefined })}
        >
          {view === 'dang' ? (
            <button className="btn main big" style={{ marginTop: 16 }} onClick={() => goTo({ hinh: 'chup' })}>
              Đưa máy cho người chụp
            </button>
          ) : (
            <button className="btn main big" style={{ marginTop: 16 }} onClick={toMatch}>
              Tôi chụp xong rồi
            </button>
          )}
        </LessonView>
      )}
      {onStage && editing === 'dang' && <EditPose key={shot.id} photo={onStage} spot={spot} onSave={(s, changed) => saveEdit(changed ? settle(shot, s) : s)} onClose={close} />}
      {/* Đang để 1x ở chỗ kéo nền: màn này vẫn phải biết vật ở xa nằm đâu, vì chọn lại 3x là khung chừa chỗ cho nó */}
      {onStage && editing === 'chup' && <EditShot key={shot.id} photo={onStage} spot={shot.depthOff || spot.depth ? spot : shot} onSave={saveEdit} onClose={close} />}
    </main>
  )
}

/* ---------- Chọn chỗ ---------- */
interface SpotViewProps {
  scene: Scene
  index: number
  photo: OverviewPhoto | null
  tabs: ReactNode
  trouble: ReactNode
  /** Không mở được tấm ảnh của chỗ này */
  lost: boolean
  hint: boolean
  changingPose: boolean
  onChangingPose: (open: boolean) => void
  load: (photo: number) => Promise<OverviewPhoto>
  /** Chỗ đứng đúng như đang chụp: có chiều sâu hay chụp thường */
  inUse: (shot: SceneShot) => SceneShot
  onSelect: (index: number) => void
  onAdd: (photo: number) => void
  onLeave: () => void
  onOpen: (what: 'dang' | 'chup') => void
  onMove: (spot: Spot) => void
  onMirror: () => void
  onPose: (id: string) => void
  /** Cảnh không có AI: vừa chọn món đồ để dựa */
  onProp: (prop: Prop) => void
  /** Cảnh không có AI: xem hay không xem gợi ý AI vừa trả về */
  onOffer: (take: boolean) => void
  /** Đã đọc lời AI nhắc về ảnh */
  onHeard: () => void
  onDelete: () => void
}
function SpotView({ scene, index, photo, tabs, trouble, lost, hint, changingPose, onChangingPose, load, inUse, onSelect, onAdd, onLeave, onOpen, onMove, onMirror, onPose, onProp, onOffer, onHeard, onDelete }: SpotViewProps) {
  const { shots } = scene,
    noAi = scene.source === 'quy_tac',
    shot = shots[index]!,
    pose = poseById(shot.poseId)!,
    need = neededProp(shot, scene.prop),
    // Các chỗ cùng tấm nằm liền nhau (setShots xếp sẵn), nên số trên hình đếm tiếp từ chỗ đầu
    here = useMemo(() => shots.map((s, i) => ({ s, i })).filter(({ s }) => s.photo === shot.photo), [shots, shot.photo]),
    spots = useMemo(() => here.map(({ s }) => inUse(s)), [here, inUse]),
    choices = useMemo(() => poses.filter((p) => p.people === scene.people), [scene.people]),
    [asking, setAsking] = useState(false),
    // Dải hình mở ra ở dưới mép màn hình: vừa bấm mở thì cuộn tới. Quay lại từ hình khác thì trang vẫn ở đầu
    strip = useRef<HTMLDivElement>(null),
    wasOpen = useRef(changingPose)
  useEffect(() => {
    if (changingPose && !wasOpen.current) strip.current?.scrollIntoView({ block: 'nearest' })
    wasOpen.current = changingPose
  }, [changingPose])
  return (
    <>
      {noAi && <AiNews scene={scene} onOffer={onOffer} />}
      {!noAi && scene.warning && (
        <div className="news">
          <p role="status">{scene.warning}</p>
          {/* Dải này mất thì tấm ảnh dồn lên dưới ngón tay: chạm đúp thì cú sau bỏ qua */}
          <button className="link" onClick={() => (screenChanged(), onHeard())}>
            Đã hiểu
          </button>
        </div>
      )}
      <Stage onLeave={onLeave}>
        {photo ? (
          <SpotBoard
            photo={photo}
            spots={spots}
            selected={here.findIndex(({ i }) => i === index)}
            firstNumber={here[0]!.i + 1}
            onSelect={(i) => onSelect(here[i]!.i)}
            onOpenPose={() => onOpen('dang')}
            onOpenShot={() => onOpen('chup')}
            onMove={onMove}
            tapFloor={noAi}
          />
        ) : lost ? (
          <p className="lost">{PHOTO_LOST}</p>
        ) : (
          <Opening />
        )}
        {/* Chân ở phần dưới hình thì câu này lên đầu hình, khỏi che đúng chỗ đang phải nhìn */}
        {photo && hint && <div className={shot.y > 0.75 ? 'hint up' : 'hint'}>{noAi ? 'Chạm vào sàn để dời người tới đó' : 'Kéo người để đổi chỗ, chạm người để chỉnh dáng'}</div>}
      </Stage>
      {tabs}
      <ResultStrip shots={shots} selected={index} photos={scene.photos} load={load} inUse={inUse} onSelect={onSelect} onAdd={onAdd} />
      {noAi && <PropPick value={scene.prop} onPick={onProp} />}
      <div className="row" style={{ marginTop: 4 }}>
        <button className="btn main" disabled={lost} onClick={() => onOpen('dang')}>
          Chỉnh dáng
        </button>
        <button className="btn main" disabled={lost} onClick={() => onOpen('chup')}>
          Chỉnh cách chụp
        </button>
      </div>
      <h2 style={{ marginTop: 10 }}>
        {pose.title}
        {shot.edit ? ', đã chỉnh' : ''}
      </h2>
      {/* Lý do của AI nói về cách có chiều sâu, như "Lá xanh mờ che một góc". Đang chụp thường thì không còn đúng */}
      {shot.why && !isPlain(shot, inUse(shot)) && <p>{shot.why}</p>}
      {need && (
        <p>
          Dáng này cần {need}. Chỗ này có {need} thì kéo người tới, không thì đổi dáng.
        </p>
      )}
      {shot.doubtful && <p className="warn">Cỡ người chỗ này có thể chưa đúng, chụm hai ngón để chỉnh</p>}
      {trouble}
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn" aria-expanded={changingPose} onClick={() => onChangingPose(!changingPose)}>
          Đổi dáng
        </button>
        <button className="btn" onClick={onMirror}>
          Lật người
        </button>
      </div>
      {changingPose && (
        <div ref={strip} style={{ scrollMarginBottom: 'calc(var(--bottom) + 8px)' }}>
          <PoseStrip poses={choices} selected={shot.poseId} onPick={onPose} />
        </div>
      )}
      {asking ? (
        <div style={{ marginTop: 20 }}>
          <p>Xóa cảnh này cùng các chỗ đã chỉnh? Ảnh gốc vẫn nằm trong thư viện ảnh của iPhone.</p>
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn" onClick={() => setAsking(false)}>
              Giữ lại
            </button>
            <button className="btn main" onClick={onDelete}>
              Xóa cảnh
            </button>
          </div>
        </div>
      ) : (
        <button className="link" style={{ marginTop: 12, alignSelf: 'start' }} onClick={() => setAsking(true)}>
          Xóa cảnh
        </button>
      )}
    </>
  )
}

/* ---------- Tạo dáng và Cách chụp ---------- */
interface LessonViewProps {
  kind: 'dang' | 'chup'
  /** Số thứ tự chỗ đang mở, bắt đầu từ 1 */
  cho: number
  shot: SceneShot
  /** Chỗ này đúng như đang chụp: đã bỏ chiều sâu nếu người dùng tắt */
  spot: Spot
  photo: OverviewPhoto | null
  /** Không mở được tấm ảnh của chỗ này */
  lost: boolean
  /** Vào thẳng bước canh cột vì vừa đổi chỗ đặt người trong khung */
  start: boolean
  covered: boolean
  /** Cảnh không có AI: món đồ để dựa người dùng đã chọn */
  prop?: Prop
  /** AI đã xem ảnh nên biết nguồn sáng ở đâu */
  lightKnown: boolean
  tabs: ReactNode
  trouble: ReactNode
  link: ReactNode
  /** Nút cuối bài */
  children: ReactNode
  onSide: (side: Side) => void
  /** Chụp thường, hay có chiều sâu */
  onDepth: (off: boolean) => void
  onLeave: () => void
  leaveName?: string
}
const WAYS = [
  [0, 'Có chiều sâu'],
  [1, 'Chụp thường'],
] as const satisfies readonly (readonly [0 | 1, string])[]
function LessonView({ kind, cho, shot, spot, photo, lost, start, covered, prop, lightKnown, tabs, trouble, link, children, onSide, onDepth, onLeave, leaveName }: LessonViewProps) {
  const ready = useBuilt(spot) && (kind === 'dang' || photo !== null),
    { onStep, resume } = useLessonPlace(),
    pose = poseById(shot.poseId)!,
    shoot = useMemo(() => (ready && kind === 'chup' && photo ? shootLesson(photo, spot) : null), [ready, kind, photo, spot]),
    lesson = useMemo(() => shoot ?? (ready && kind === 'dang' ? poseLesson(spot) : null), [shoot, ready, kind, spot]),
    // Bộ máy tự bỏ cách không hợp với dáng, với khung, với chỗ người đứng: lúc đó hai cách ra cùng một bài
    deep = useMemo(() => (shoot ? spotInUse(photo!, { ...shot, depthOff: undefined }) : shot), [shoot, photo, shot]),
    deepens = useMemo(() => !!shoot && shootLesson(photo!, deep).facts.depth !== null, [shoot, photo, deep]),
    { comparing, open: compare, close: endCompare } = useComparing(),
    [sending, setSending] = useState(false),
    column = lesson?.steps.findIndex((s) => s.kind === 'cot' || s.kind === 'lech') ?? -1,
    from: LessonStart | null = start && column >= 0 ? { step: column, autoPlay: false } : resume(lesson)
  // Mở lại app đúng lúc đang so mà chỗ này không còn hai cách
  const pointless = comparing && !!lesson && !deepens
  useEffect(() => {
    if (pointless) endCompare()
  }, [pointless])
  if (!lesson)
    return (
      <>
        <Stage onLeave={onLeave} leaveName={leaveName}>{kind === 'chup' && (lost ? <p className="lost">{PHOTO_LOST}</p> : !photo && <Opening />)}</Stage>
        {tabs}
        {trouble}
      </>
    )
  const warnings = [
    leansOnRailing(pose, prop) && pose.safety,
    shoot?.facts.tooClose && 'Đứng quá gần, mặt dễ méo, tăng zoom lên.',
    shoot?.facts.outside && 'Ảnh cảnh chưa đủ rộng, lùi lại chụp thêm một tấm sẽ canh chuẩn hơn.',
  ].filter((w): w is string => !!w)
  return (
    <LessonPlayer
      lesson={lesson}
      start={from}
      onStep={onStep}
      covered={covered || comparing || sending}
      heading={shoot ? `Bố cục: ${shoot.title.toLowerCase()}` : lesson.title}
      link={link}
      choice={
        shoot && shot.depth && (deepens || shot.depthOff) ? (
          <>
            <div className="ways">
              <Pick label="Chụp kiểu nào" options={WAYS} value={shot.depthOff ? 1 : 0} onPick={(v) => onDepth(v === 1)} fit />
              {deepens && (
                <button className="link" onClick={compare}>
                  So hai cách
                </button>
              )}
            </div>
            {!deepens && <p className="small">Đã đổi dáng, đổi khung hoặc dời người, nên bật lên cũng chưa có chiều sâu.</p>}
          </>
        ) : null
      }
      warnings={warnings}
      between={tabs}
      onLeave={onLeave}
      leaveName={leaveName}
    >
      {shoot && (
        <ShootDetails facts={shootFacts(shot, shoot.steps, lightKnown, isPlain(shot, spot))} side={pose.people === 1 && !shoot.facts.centered ? shoot.facts.side : null} onSide={onSide} />
      )}
      {trouble}
      {children}
      {shoot && (
        <>
          <button className="btn" style={{ marginTop: 10 }} onClick={() => setSending(true)}>
            Gửi bài này cho người chụp
          </button>
          {sending && (
            <GuideSheet
              input={{
                lesson: shoot,
                facts: shootFacts(shot, shoot.steps, lightKnown, isPlain(shot, spot)),
                top: photo ? { photo, spot, cho, photoNumber: photo.number ?? 1 } : null,
              }}
              fileName={`so-dang-cho-${cho}.jpg`}
              onClose={() => setSending(false)}
            />
          )}
        </>
      )}
      {comparing && deepens && <Compare photo={photo!} plain={{ ...shot, depth: null }} deep={deep} off={!!shot.depthOff} onPick={onDepth} onClose={endCompare} />}
    </LessonPlayer>
  )
}
