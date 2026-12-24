// Một dáng của thư viện: hình xoay được, bài Tạo dáng, bài Cách chụp. Đường dẫn giữ hình đang xem.
import { useMemo, type ReactNode } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { alone, illustrate } from '../../core/illustration'
import { FRAMING_TEXT, leansOnRailing, propOf } from '../../core/scene-text'
import { poseById, poseLesson, type Pose, type Spot } from '../../ve'
import { Heart } from '../../ui/Heart'
import { IllustratedShoot } from '../../ui/IllustratedShoot'
import { LessonPlayer } from '../../ui/LessonPlayer'
import { Pick } from '../../ui/Pick'
import { Stage } from '../../ui/Stage'
import { TurnFigure } from '../../ui/TurnFigure'
import { useBuilt } from '../../ui/use-built'
import { NOT_SAVED, usePoseStates } from '../../ui/use-pose-states'
import { useScroll } from '../../ui/use-scroll'

type View = 'xem' | 'dang' | 'chup'
const VIEWS = [
  ['xem', 'Xem dáng'],
  ['dang', 'Tạo dáng'],
  ['chup', 'Cách chụp'],
] as const satisfies readonly (readonly [View, string])[]
const LEAVE = 'Về thư viện dáng'

export function PoseScreen() {
  const { poseId = '' } = useParams(),
    navigate = useNavigate(),
    pose = poseById(poseId)
  if (pose) return <PoseView key={poseId} pose={pose} />
  return (
    <main className="screen">
      <h1>Không thấy dáng này trong máy.</h1>
      <button className="btn main big" style={{ marginTop: 16 }} onClick={() => navigate('/dang', { replace: true })}>
        {LEAVE}
      </button>
    </main>
  )
}

function PoseView({ pose }: { pose: Pose }) {
  const [params, setParams] = useSearchParams(),
    navigate = useNavigate(),
    { state } = useLocation(),
    { liked, toggle, unsaved } = usePoseStates(),
    view = VIEWS.find(([v]) => v === params.get('hinh'))?.[0] ?? 'xem',
    spot = useMemo(() => alone(pose), [pose]),
    at = useMemo(() => (view === 'chup' ? illustrate(pose) : null), [view, pose]),
    need = propOf(pose),
    safety = leansOnRailing(pose) ? pose.safety : undefined
  useScroll('mot-dang')

  const show = (hinh: View) => {
    if (hinh === view) return
    // Giữ state: nút lùi còn biết là mở từ trong app
    setParams({ hinh }, { replace: true, state })
    scrollTo(0, 0)
  }
  const leave = () => ((state as { fromHere?: boolean } | null)?.fromHere ? navigate(-1) : navigate('/dang', { replace: true })),
    tabs = <Pick label="Hình" options={VIEWS} value={view} onPick={show} />,
    heart = <Heart pose={pose} on={liked.has(pose.id)} onToggle={() => toggle(pose.id)} />,
    trouble = unsaved && <p className="warn">{NOT_SAVED}</p>
  return (
    <main className="screen full" style={{ paddingBottom: 'calc(var(--bottom) + 24px)' }}>
      {at ? (
        <IllustratedShoot pose={pose} at={at} between={tabs} onLeave={leave} leaveName={LEAVE} />
      ) : view === 'dang' ? (
        <PoseLesson spot={spot} tabs={tabs} heart={heart} safety={safety} onLeave={leave}>
          {trouble}
          <button className="btn main big" style={{ marginTop: 16 }} onClick={() => show('chup')}>
            Đưa máy cho người chụp
          </button>
        </PoseLesson>
      ) : (
        <>
          <TurnFigure spot={spot} title={pose.title} onLeave={leave} leaveName={LEAVE} />
          {tabs}
          <div className="head" style={{ marginTop: 10 }}>
            <h2>{pose.title}</h2>
            {heart}
          </div>
          <p className="small">
            {FRAMING_TEXT[pose.photo.framing]}
            {need && `, cần ${need}`}
          </p>
          {safety && (
            <p className="warn" style={{ marginTop: 8 }}>
              {safety}
            </p>
          )}
          {trouble}
        </>
      )}
    </main>
  )
}

interface PoseLessonProps {
  spot: Spot
  tabs: ReactNode
  heart: ReactNode
  safety?: string
  onLeave: () => void
  children: ReactNode
}
function PoseLesson({ spot, tabs, heart, safety, onLeave, children }: PoseLessonProps) {
  const built = useBuilt(spot),
    lesson = useMemo(() => (built ? poseLesson(spot) : null), [built, spot])
  if (!lesson)
    return (
      <>
        <Stage onLeave={onLeave} leaveName={LEAVE} light>
          {null}
        </Stage>
        {tabs}
      </>
    )
  return (
    <LessonPlayer lesson={lesson} heading={lesson.title} link={heart} warnings={safety ? [safety] : []} between={tabs} onLeave={onLeave} leaveName={LEAVE}>
      {children}
    </LessonPlayer>
  )
}
