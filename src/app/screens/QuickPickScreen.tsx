// Chọn nhanh: ba câu hỏi rồi ra 3 dáng, không cần ảnh, không cần mạng. SPEC mục 7.
import { useEffect, useMemo, useRef, type MouseEvent } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { answer, askAgain, readPick, showNext, shownNow, type Question } from '../../core/quick-pick'
import { FRAMING_TEXT, propOf } from '../../core/scene-text'
import { poseById, poses } from '../../ve'
import { BackButton } from '../../ui/BackButton'
import { PosePicture } from '../../ui/Drawing'
import { from, useLeave } from '../../ui/use-leave'
import { usePoseStates } from '../../ui/use-pose-states'
import { useScroll } from '../../ui/use-scroll'

const EARLIER = 'Câu trước',
  // Chạm đúp: hai cú cách nhau dưới chừng này mili giây, chừng này điểm ảnh
  DOUBLE = { time: 400, distance: 30 }

export function QuickPickScreen() {
  const [params, setParams] = useSearchParams(),
    { state } = useLocation(),
    { question } = readPick(params),
    before = askAgain(params),
    { onLeave, leaveName } = useLeave(before ? `/chon-nhanh?${before}` : '/', before ? EARLIER : 'Cảnh')
  useScroll('chon-nhanh')
  // Chạm đúp một câu trả lời thì cú thứ hai rơi trúng màn kế vừa hiện ra, người bấm chưa kịp đọc: bỏ cú đó
  const answered = useRef<MouseEvent['nativeEvent'] | null>(null),
    dropDouble = (e: MouseEvent) => {
      const { current: a } = answered,
        { nativeEvent: b } = e
      if (!a || b.timeStamp - a.timeStamp > DOUBLE.time || Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY) > DOUBLE.distance) return
      e.preventDefault()
      e.stopPropagation()
    }
  return (
    <main className={question ? 'screen ask' : 'screen'} onClickCapture={dropDouble}>
      <BackButton onClick={onLeave}>{leaveName}</BackButton>
      {question ? (
        <Ask
          key={question.key}
          question={question}
          onAnswer={(value, e) => {
            answered.current = e.nativeEvent
            setParams(answer(params, question, value), { state: from(EARLIER) })
          }}
        />
      ) : (
        <Picked params={params} onShow={(dang) => setParams({ ...Object.fromEntries(params), dang: dang.join(',') }, { replace: true, state })} />
      )}
    </main>
  )
}

function Ask({ question, onAnswer }: { question: Question; onAnswer: (value: string | null, e: MouseEvent) => void }) {
  return (
    <>
      <div className="grow" />
      <h1>{question.ask}</h1>
      {question.options.map(([value, name]) => (
        <button key={value} className="btn big" onClick={(e) => onAnswer(value, e)}>
          {name}
        </button>
      ))}
      <button className="link" onClick={(e) => onAnswer(null, e)}>
        Bỏ qua
      </button>
    </>
  )
}

function Picked({ params, onShow }: { params: URLSearchParams; onShow: (seen: string[]) => void }) {
  const { states } = usePoseStates(),
    { query, seen } = readPick(params),
    more = () => showNext(poses, query, states ?? [], Date.now(), seen),
    // Lần đầu chưa có gì trên đường dẫn: chọn xong hiện luôn, ghi lên đường dẫn sau
    first = useMemo(() => (seen.length || !states ? null : more()), [seen.length, states]),
    shown = shownNow(first ?? seen)
  useEffect(() => {
    if (first) onShow(first)
  }, [first])
  return (
    <>
      <h1>Thử 3 dáng này</h1>
      <ul className="picked" style={{ marginTop: 14 }}>
        {shown.map((id) => {
          const pose = poseById(id)!,
            need = propOf(pose)
          return (
            <li key={id}>
              <Link to={`/dang/${id}`} state={from('Về 3 dáng vừa ra')}>
                <PosePicture pose={pose} />
                <span>
                  <b>{pose.title}</b>
                  <span className="small">
                    {FRAMING_TEXT[pose.photo.framing]}
                    {need && `, cần ${need}`}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <div className="grow" />
      <div className="dock">
        <button className="btn main big" onClick={() => onShow(more())}>
          Đổi 3 dáng khác
        </button>
      </div>
    </>
  )
}
