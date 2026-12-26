// So ảnh vừa chụp với mẫu (mẫu 10). Nằm trong màn cảnh, nên mẫu vẽ đúng bản đang thấy, kể cả chỗ vừa chỉnh mà máy đầy chưa lưu được.
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { offSteps } from '../../core/off-steps'
import { isLandscape } from '../../core/scene-text'
import { getImage } from '../../data/db'
import type { ResultPhoto } from '../../data/result-photo'
import type { SceneShot, StoredImage } from '../../data/types'
import { BackButton } from '../../ui/BackButton'
import { screenChanged } from '../../ui/edit/second-tap'
import { hold } from '../../ui/edit/stage-loop'
import { SLOP } from '../../ui/LessonPlayer'
import { EDGE, StageCanvas } from '../../ui/Stage'
import { useBlobUrl } from '../../ui/use-blob-url'
import { useBuilt } from '../../ui/use-built'
import { useLate } from '../../ui/use-late'
import { useLeave } from '../../ui/use-leave'
import { drawResult, shootLesson, type OverviewPhoto } from '../../ve'
import { recordThrown } from '../errors'
import { dropTaken, isComparing, pickTaken, useTaken, type Taken } from '../taken-photo'
import { Opening, PHOTO_LOST, PHOTO_UNKEPT } from './SceneScreen'

/** Màn cảnh đưa cho */
export interface Matching {
  sceneId: string
  /** Chỗ mấy, đếm từ 1 */
  number: number
  shot: SceneShot
  /** Chỗ này đúng như đang chụp, như ở Cách chụp */
  spot: SceneShot
  /** Tấm ảnh tổng quát của chỗ này. null: chưa mở xong, hoặc hỏng */
  photo: OverviewPhoto | null
  lost: boolean
  /** Đánh dấu đã chụp, không kèm ảnh, rồi về Chọn chỗ */
  onDone: () => void
  /** Cất ảnh vào máy cùng dấu đã chụp. Ném lỗi khi không cất được */
  onKeep: (photo: ResultPhoto) => Promise<void>
  /** Về Chọn chỗ */
  onSpots: () => void
}

export function MatchScreen() {
  const { sceneId, number, shot, spot, photo, lost, onDone, onKeep, onSpots } = useOutletContext<Matching>(),
    lessonAt = `/canh/${sceneId}?cho=${number}&hinh=chup`,
    navigate = useNavigate(),
    { key } = useLocation(),
    { onLeave } = useLeave(lessonAt, ''),
    taken = useTaken(shot.id),
    // Lấy một lần lúc mở: vừa cất ảnh mới là mã này đổi, màn đang đóng mà nạp lại ảnh thì chớp một nhịp
    [old] = useState(shot.resultImageId),
    stored = useStored(old),
    shown = taken?.photo ?? stored,
    built = useBuilt(spot),
    lesson = useMemo(() => (built && photo ? shootLesson(photo, spot) : null), [built, photo, spot]),
    wide = isLandscape(spot),
    model = useRef<HTMLCanvasElement>(null),
    crossed = !!shown && shown.width !== shown.height && shown.width > shown.height !== wide,
    [saving, setSaving] = useState(false),
    [failed, setFailed] = useState(false),
    here = useRef(false),
    // So xong với ảnh này rồi. Màn đổi xong mới bỏ ảnh, bỏ trước thì hình trống một nhịp
    over = useRef(() => {})
  useLayoutEffect(() => {
    here.current = true
    return () => {
      here.current = false
      over.current()
      scrollTo(0, 0)
    }
  }, [])
  // Chọn ảnh khác thì câu báo của ảnh trước hết đúng
  useEffect(() => setFailed(false), [taken])

  const finish = (go: () => void, only?: Taken) => () => {
      over.current = () => dropTaken(only)
      go()
    },
    accept = async () => {
      // Đang xem lại ảnh đã cất thì không có gì mới để ghi
      if (!taken?.photo) return finish(onSpots)()
      // Bấm hai lần liền cũng chỉ còn một ảnh: lần ghi sau xóa ảnh của lần trước
      setSaving(true)
      try {
        await onKeep(taken.photo)
      } catch {
        setSaving(false)
        return setFailed(true)
      }
      // Trong lúc cất đã lùi về bài thì đừng kéo người ta đi
      if (here.current) finish(onSpots, taken)()
      // Đã mở lại màn So thì để yên: ảnh đang hiện ở đó, bỏ đi là hình trống
      else if (!isComparing()) dropTaken(taken)
    },
    pick = () => {
      // Chạm đúp thì bộ chọn chỉ mở một lần
      screenChanged()
      pickTaken(shot.id)
    },
    skip = (
      <button className="link" style={{ justifySelf: 'center' }} disabled={saving} onClick={finish(onDone)}>
        Không so, đánh dấu đã chụp
      </button>
    ),
    off = lesson ? offSteps(lesson.steps) : [],
    // Mỗi lúc một câu, câu của việc vừa làm. Đang cất lại thì chưa biết được hay hỏng
    problem = saving ? null : failed ? PHOTO_UNKEPT : taken ? taken.problem : old && stored === null ? 'Không mở được ảnh đã chụp.' : null
  return (
    <main className="screen">
      <BackButton onClick={onLeave}>{`Chỗ ${number}`}</BackButton>
      <div className="head">
        <h1>So với mẫu</h1>
        {shown && old && (
          // Nút cao 44 mà không đẩy hình xuống: thiếu 10 điểm là câu dưới hình chui vào sau hai nút
          <button className="link" style={{ marginBlock: -6 }} disabled={saving} onClick={pick}>
            Chọn ảnh khác
          </button>
        )}
      </div>
      {shown && (
        <p className="small" style={{ marginTop: 4 }}>
          Kéo vạch giữa để xem hai hình chồng lên nhau.
        </p>
      )}
      <Slide photo={shown ?? null} wide={wide} crossed={crossed}>
        {lost ? (
          <p className="lost">{PHOTO_LOST}</p>
        ) : !photo ? (
          <Opening />
        ) : (
          built && (
            <StageCanvas
              canvas={model}
              paint={() => {
                const c = model.current!
                drawResult(c.getContext('2d')!, c.width, c.height, photo, spot, { grid: true })
                c.dataset.ready = '1'
              }}
              role="img"
              aria-label="Mẫu"
            />
          )
        )}
      </Slide>
      {crossed && (
        <p style={{ marginTop: 12 }}>
          {wide ? 'Mẫu cầm máy ngang, ảnh này cầm dọc.' : 'Mẫu cầm máy dọc, ảnh này cầm ngang.'}
        </p>
      )}
      {shown && off.length > 0 && (
        <p className="off" style={{ marginTop: 12 }}>
          Lệch chỗ nào thì mở lại bước đó:{' '}
          {off.map(({ step, text }, i) => (
            <Fragment key={step}>
              <span>
                <button className="link" onClick={() => navigate(lessonAt, { state: { step, so: key } })}>
                  {text}
                </button>
                {i < off.length - 1 ? ',' : '.'}
              </span>{' '}
            </Fragment>
          ))}
        </p>
      )}
      <div className="grow" />
      <div className={problem ? 'dock solid' : 'dock'}>
        {problem && <p className="warn">{problem}</p>}
        {(taken?.reading || (!shown && stored === undefined)) && <Slow>Đang mở ảnh</Slow>}
        {saving && <Slow>Đang cất ảnh</Slow>}
        {shown ? (
          <>
            <div className="row">
              <button className="btn" disabled={saving} onClick={finish(onLeave)}>
                Chụp lại
              </button>
              <button className="btn main" disabled={saving || taken?.reading} onClick={() => void accept()}>
                Đạt rồi
              </button>
            </div>
            {failed && skip}
          </>
        ) : stored === undefined ? null : (
          <>
            <button className="btn main big" disabled={taken?.reading} onClick={pick}>
              Chọn ảnh vừa chụp
            </button>
            {skip}
          </>
        )}
      </div>
    </main>
  )
}
function Slow({ children }: { children: string }) {
  return (
    useLate() && (
      // Nền đặc: câu dưới hình cuộn tới đây thì hai dòng chữ không nằm chồng lên nhau
      <p className="small" role="status" style={{ background: 'var(--bg)' }}>
        {children}
      </p>
    )
  )
}
/** Ảnh của chỗ này đã nằm trong máy. undefined: đang đọc. null: chưa có, hoặc không đọc được */
function useStored(id: string | undefined): StoredImage | null | undefined {
  const [image, setImage] = useState<StoredImage | null | undefined>(id ? undefined : null)
  useEffect(() => {
    if (!id) return
    let on = true
    getImage(id).then(
      (found) => on && setImage(found ?? null),
      (e) => {
        recordThrown(e, 'Mở ảnh đã chụp')
        if (on) setImage(null)
      },
    )
    return () => {
      on = false
    }
  }, [])
  return image
}

const HALF = 50, // phần trăm bề ngang
  KEY_STEP = 5,
  KEYS: Record<string, number> = { ArrowLeft: -KEY_STEP, ArrowDown: -KEY_STEP, ArrowRight: KEY_STEP, ArrowUp: KEY_STEP }
/** Trái là mẫu, phải là ảnh vừa chụp, chồng khít lên nhau. Chưa có ảnh thì chỉ có mẫu */
function Slide({ photo, wide, crossed, children }: { photo: Pick<ResultPhoto, 'blob'> | null; wide: boolean; crossed: boolean; children: ReactNode }) {
  const [cut, setCut] = useState(HALF),
    box = useRef<HTMLDivElement>(null),
    drag = useRef<{ id: number; x: number; on: boolean } | null>(null),
    url = useBlobUrl(photo?.blob ?? null),
    slides = photo !== null,
    moveTo = (to: number) => setCut(Math.max(0, Math.min(100, to)))
  // Khung nằm sát mép màn hình: kéo từ đó thì đừng để iPhone lùi trang
  useEffect(() => {
    if (!slides) return
    const el = box.current!,
      guard = (e: TouchEvent) => {
        const x = e.touches[0]?.clientX ?? 99
        if (x < EDGE || x > innerWidth - EDGE) e.preventDefault()
      }
    el.addEventListener('touchstart', guard, { passive: false })
    return () => el.removeEventListener('touchstart', guard)
  }, [slides])
  const down = (e: PointerEvent<HTMLDivElement>) => {
      if (drag.current || e.button > 0) return
      hold(e.currentTarget, e.pointerId)
      drag.current = { id: e.pointerId, x: e.clientX, on: false }
    },
    move = (e: PointerEvent<HTMLDivElement>) => {
      const d = drag.current
      if (d?.id !== e.pointerId) return
      // Vuốt dọc để cuộn trang thì ngón tay cũng xê ngang một chút
      d.on ||= Math.abs(e.clientX - d.x) >= SLOP
      if (!d.on) return
      const { left, width } = e.currentTarget.getBoundingClientRect()
      moveTo(((e.clientX - left) / width) * 100)
    },
    up = (e: PointerEvent) => {
      if (drag.current?.id === e.pointerId) drag.current = null
    },
    key = (e: KeyboardEvent) => {
      const by = KEYS[e.key]
      if (!by) return
      e.preventDefault()
      moveTo(cut + by)
    }
  return (
    <div
      className="compare"
      ref={box}
      style={{ marginTop: 12, aspectRatio: wide ? '4/3' : undefined, '--cut': `${cut}%` } as CSSProperties}
      {...(slides && {
        role: 'slider',
        tabIndex: 0,
        'aria-label': 'Vạch giữa',
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': Math.round(cut),
        onPointerDown: down,
        onPointerMove: move,
        onPointerUp: up,
        onPointerCancel: up,
        onKeyDown: key,
      })}
    >
      {children}
      {slides && (
        <>
          {url && <img className={crossed ? 'top whole' : 'top'} src={url} alt="Ảnh vừa chụp" />}
          <div className="bar" />
          <div className="tag">Mẫu</div>
          <div className="tag right">Vừa chụp</div>
        </>
      )}
    </div>
  )
}
