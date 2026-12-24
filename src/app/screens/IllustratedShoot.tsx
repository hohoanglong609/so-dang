// Bài Cách chụp khi không có ảnh chỗ thật: chạy trên ảnh minh họa, SPEC mục 7. Dùng cho thư viện, chín bố cục và chọn nhanh.
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { borrowed, illustratedFacts, type Illustration } from '../../core/illustration'
import { leansOnRailing } from '../../core/scene-text'
import { openIllustration } from '../../data/illustration-photo'
import { setSide, shootLesson, type OverviewPhoto, type Pose } from '../../ve'
import { fontsSoon } from '../../ui/late-fonts'
import { LessonPlayer } from '../../ui/LessonPlayer'
import { ShootDetails } from '../../ui/ShootDetails'
import { Stage } from '../../ui/Stage'
import { useBuilt } from '../../ui/use-built'
import { recordThrown } from '../errors'
import { useLessonPlace } from '../use-lesson-place'

interface Props {
  /** Dáng đang xem. Người trong hình có thể mượn của dáng khác, xem at */
  pose: Pose
  at: Illustration
  between?: ReactNode
  children?: ReactNode
  onLeave: () => void
  leaveName: string
}
export function IllustratedShoot({ pose, at, between, children, onLeave, leaveName }: Props) {
  const [photo, setPhoto] = useState<OverviewPhoto | null>(null),
    [lost, setLost] = useState(false),
    // Nơi gọi vẽ lại thì at là một bản mới, nên phải giữ bản lúc mở màn mới biết người dùng đã đổi chỗ đứng hay chưa
    [first] = useState(at.spot),
    // Đổi Trái, Giữa, Phải chỉ để xem thử, rời màn là về như cũ
    [spot, setSpot] = useState(first),
    built = useBuilt(spot),
    { onStep, resume } = useLessonPlace(),
    lesson = useMemo(() => (built && photo ? shootLesson(photo, spot) : null), [built, photo, spot])
  useEffect(() => {
    let on = true
    Promise.all([openIllustration(at.scene), fontsSoon()]).then(
      ([p]) => on && setPhoto(p),
      (e) => {
        recordThrown(e, 'Mở ảnh minh họa')
        if (on) setLost(true)
      },
    )
    return () => {
      on = false
    }
  }, [at.scene])
  if (!lesson)
    return (
      <>
        <Stage onLeave={onLeave} leaveName={leaveName}>
          {lost && <p className="lost">{'Không mở được ảnh minh họa.\nKiểm tra mạng rồi mở lại.'}</p>}
        </Stage>
        {between}
      </>
    )
  const column = lesson.steps.findIndex((s) => s.kind === 'cot' || s.kind === 'lech'),
    warnings = [leansOnRailing(pose) && pose.safety, lesson.facts.tooClose && 'Đứng quá gần, mặt dễ méo, tăng zoom lên.'].filter((w): w is string => !!w)
  return (
    <LessonPlayer
      lesson={lesson}
      start={spot !== first && column >= 0 ? { step: column, autoPlay: false } : resume(lesson)}
      onStep={onStep}
      heading={`Bố cục: ${lesson.title.toLowerCase()}`}
      about={borrowed(at) ? 'Người trong hình làm dáng khác. Chỗ đứng, zoom, cách canh là của dáng này.' : undefined}
      warnings={warnings}
      between={between}
      onLeave={onLeave}
      leaveName={leaveName}
      hint="Ảnh minh họa"
    >
      <ShootDetails
        facts={illustratedFacts(pose)}
        side={pose.people === 1 && !lesson.facts.centered ? lesson.facts.side : null}
        onSide={(side) => setSpot(setSide(spot, side))}
      />
      {children}
    </LessonPlayer>
  )
}
