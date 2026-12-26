// Một dáng của thư viện: hình xoay được, bài Tạo dáng, bài Cách chụp. Đường dẫn giữ hình đang xem.
import { useMemo, type ReactNode } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { alone, illustrate } from '../../core/illustration'
import { FRAMING_TEXT, leansOnRailing, propOf } from '../../core/scene-text'
import { poseById, poseLesson, type Pose, type Prop, type Spot } from '../../ve'
import { Heart } from '../../ui/Heart'
import { LessonPlayer } from '../../ui/LessonPlayer'
import { Pick } from '../../ui/Pick'
import { Stage } from '../../ui/Stage'
import { TurnFigure } from '../../ui/TurnFigure'
import { useBuilt } from '../../ui/use-built'
import { useLeave } from '../../ui/use-leave'
import { usePoseStates } from '../../ui/use-pose-states'
import { useScroll } from '../../ui/use-scroll'
import { useLessonPlace } from '../use-lesson-place'
import { IllustratedShoot } from './IllustratedShoot'

type View = 'xem' | 'dang' | 'chup'
const VIEWS = [
  ['xem', 'Xem dáng'],
  ['dang', 'Tạo dáng'],
  ['chup', 'Cách chụp'],
] as const satisfies readonly (readonly [View, string])[]
const HOME = ['/dang', 'Về thư viện dáng'] as const

export function PoseScreen() {
  const { poseId = '' } = useParams(),
    navigate = useNavigate(),
    pose = poseById(poseId)
  if (pose) return <PoseView key={poseId} pose={pose} />
  return (
    <main className="screen">
      <h1>Không thấy dáng này trong máy.</h1>
      <button className="btn main big" style={{ marginTop: 16 }} onClick={() => navigate(HOME[0], { replace: true })}>
        {HOME[1]}
      </button>
    </main>
  )
}

function PoseView({ pose }: { pose: Pose }) {
  const [params, setParams] = useSearchParams(),
    { state } = useLocation(),
    leave = useLeave(...HOME),
    { liked, toggle, shot, trouble } = usePoseStates(),
    view = VIEWS.find(([v]) => v === params.get('hinh'))?.[0] ?? 'xem',
    spot = useMemo(() => alone(pose), [pose]),
    at = useMemo(() => (view === 'chup' ? illustrate(pose) : null), [view, pose]),
    // Chọn lan can rồi mở dáng tựa đâu cũng được thì màn này cũng phải nói lan can
    prop = (state as { prop?: Prop } | null)?.prop,
    need = propOf(pose, prop),
    safety = leansOnRailing(pose, prop) ? pose.safety : undefined
  useScroll('mot-dang')

  const show = (hinh: View) => {
    if (hinh === view) return
    // Giữ state: nút lùi còn biết là mở từ đâu
    setParams({ hinh }, { replace: true, state })
    scrollTo(0, 0)
  }
  const tabs = <Pick label="Hình" options={VIEWS} value={view} onPick={show} />,
    heart = <Heart pose={pose} on={liked.has(pose.id)} onToggle={() => toggle(pose.id)} />,
    sorry = trouble && <p className="warn">{trouble}</p>
  return (
    <main className="screen full" style={{ paddingBottom: 'calc(var(--bottom) + 24px)' }}>
      {at ? (
        <IllustratedShoot pose={pose} at={at} prop={prop} between={tabs} {...leave}>
          <button
            className="btn main big"
            style={{ marginTop: 16 }}
            onClick={() => {
              shot(pose.id)
              leave.onLeave()
            }}
          >
            Tôi chụp xong rồi
          </button>
        </IllustratedShoot>
      ) : view === 'dang' ? (
        <PoseLesson spot={spot} tabs={tabs} heart={heart} safety={safety} leave={leave}>
          {sorry}
          <button className="btn main big" style={{ marginTop: 16 }} onClick={() => show('chup')}>
            Đưa máy cho người chụp
          </button>
        </PoseLesson>
      ) : (
        <>
          <TurnFigure spot={spot} title={pose.title} {...leave} />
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
          {sorry}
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
  leave: ReturnType<typeof useLeave>
  children: ReactNode
}
function PoseLesson({ spot, tabs, heart, safety, leave, children }: PoseLessonProps) {
  const built = useBuilt(spot),
    { onStep, resume } = useLessonPlace(),
    lesson = useMemo(() => (built ? poseLesson(spot) : null), [built, spot])
  if (!lesson)
    return (
      <>
        <Stage {...leave} light>
          {null}
        </Stage>
        {tabs}
      </>
    )
  return (
    <LessonPlayer
      lesson={lesson}
      start={resume(lesson)}
      onStep={onStep}
      heading={lesson.title}
      link={heart}
      warnings={safety ? [safety] : []}
      between={tabs}
      {...leave}
    >
      {children}
    </LessonPlayer>
  )
}
