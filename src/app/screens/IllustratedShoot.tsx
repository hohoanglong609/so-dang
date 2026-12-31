// Bài Cách chụp khi không có ảnh chỗ thật: chạy trên ảnh minh họa, SPEC mục 7. Dùng cho thư viện, chín bố cục và chọn nhanh.
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { borrowedNote, illustratedFacts, type Illustration } from '../../core/illustration'
import { leansOnRailing, shootFacts } from '../../core/scene-text'
import { setSide, shootLesson, type OverviewPhoto, type Pose, type Prop } from '../../ve'
import { GuideSheet } from '../../ui/GuideSheet'
import { fontsSoon } from '../../ui/late-fonts'
import { LessonPlayer } from '../../ui/LessonPlayer'
import { ShootDetails } from '../../ui/ShootDetails'
import { Stage } from '../../ui/Stage'
import { useBuilt } from '../../ui/use-built'
import { useIllustration } from '../use-illustration'
import { useLessonPlace } from '../use-lesson-place'

interface Props {
  /** Dáng đang xem. Người trong hình có thể mượn của dáng khác, xem at */
  pose: Pose
  at: Illustration
  /** Món đồ để dựa đã chọn ở màn trước */
  prop?: Prop
  between?: ReactNode
  children?: ReactNode
  onLeave: () => void
  leaveName: string
}
export function IllustratedShoot({ pose, at, prop, between, children, onLeave, leaveName }: Props) {
  const [photo, setPhoto] = useState<OverviewPhoto | null>(null),
    { open, trouble } = useIllustration(),
    // Nơi gọi vẽ lại thì at là một bản mới, nên phải giữ bản lúc mở màn mới biết người dùng đã đổi chỗ đứng hay chưa
    [first] = useState(at.spot),
    // Đổi Trái, Giữa, Phải chỉ để xem thử, rời màn là về như cũ
    [spot, setSpot] = useState(first),
    [sending, setSending] = useState(false),
    built = useBuilt(spot),
    { onStep, resume } = useLessonPlace(),
    lesson = useMemo(() => (built && photo ? shootLesson(photo, spot) : null), [built, photo, spot])
  useEffect(() => {
    let on = true
    Promise.all([open(at.scene), fontsSoon()]).then(
      ([p]) => on && setPhoto(p),
      () => undefined, // trouble đã nói
    )
    return () => {
      on = false
    }
  }, [at.scene, open])
  if (!lesson)
    return (
      <>
        <Stage onLeave={onLeave} leaveName={leaveName}>
          {trouble && <p className="lost">{trouble}</p>}
        </Stage>
        {between}
      </>
    )
  const column = lesson.steps.findIndex((s) => s.kind === 'cot' || s.kind === 'lech'),
    warnings = [leansOnRailing(pose, prop) && pose.safety, lesson.facts.tooClose && 'Đứng quá gần, mặt dễ méo, tăng zoom lên.'].filter((w): w is string => !!w),
    facts = spot.camera ? shootFacts(spot, lesson.steps) : illustratedFacts(pose)
  return (
    <LessonPlayer
      lesson={lesson}
      start={spot !== first && column >= 0 ? { step: column, autoPlay: false } : resume(lesson)}
      onStep={onStep}
      covered={sending}
      heading={`Bố cục: ${lesson.title.toLowerCase()}`}
      about={borrowedNote(pose, at) ?? undefined}
      warnings={warnings}
      between={between}
      onLeave={onLeave}
      leaveName={leaveName}
      hint="Ảnh minh họa"
    >
      <ShootDetails
        // Bài mẫu của Phố đèn lồng nói về đúng chỗ trong hình, bảng cũng vậy
        facts={facts}
        side={pose.people === 1 && !lesson.facts.centered ? lesson.facts.side : null}
        onSide={(side) => setSpot(setSide(spot, side))}
      />
      {children}
      <button className="btn" style={{ marginTop: 10 }} onClick={() => setSending(true)}>
        Gửi bài này cho người chụp
      </button>
      {sending && <GuideSheet input={{ lesson, facts, top: null }} fileName={`so-dang-${pose.id}.jpg`} onClose={() => setSending(false)} />}
    </LessonPlayer>
  )
}
