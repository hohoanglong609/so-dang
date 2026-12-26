// Chọn nhanh: ba câu hỏi rồi ra 3 dáng, không cần ảnh, không cần mạng. SPEC mục 7.
import { useEffect, useMemo } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { shotLately } from '../../core/pick'
import { answer, anyNew, askAgain, readPick, showNext, shownNow, type Question } from '../../core/quick-pick'
import { FRAMING_TEXT, propOf } from '../../core/scene-text'
import { poseById, poses } from '../../ve'
import { BackButton } from '../../ui/BackButton'
import { PosePicture } from '../../ui/Drawing'
import { screenChanged } from '../../ui/edit/second-tap'
import { from, useLeave } from '../../ui/use-leave'
import { usePoseStates } from '../../ui/use-pose-states'
import { useScroll } from '../../ui/use-scroll'

const EARLIER = 'Câu trước'

export function QuickPickScreen() {
  const [params, setParams] = useSearchParams(),
    { state } = useLocation(),
    { question } = readPick(params),
    before = askAgain(params),
    { onLeave, leaveName } = useLeave(before ? `/chon-nhanh?${before}` : '/', before ? EARLIER : 'Cảnh')
  useScroll('chon-nhanh')
  // screenChanged: chạm đúp thì cú thứ hai rơi trúng nút của màn vừa hiện ra, người bấm chưa kịp đọc
  return (
    <main className={question ? 'screen ask' : 'screen'}>
      <BackButton onClick={() => (screenChanged(), onLeave())}>{leaveName}</BackButton>
      {question ? (
        <Ask
          key={question.key}
          question={question}
          onAnswer={(value) => {
            screenChanged()
            setParams(answer(params, question, value), { state: from(EARLIER) })
          }}
        />
      ) : (
        <Picked params={params} onShow={(dang) => setParams({ ...Object.fromEntries(params), dang: dang.join(',') }, { replace: true, state })} />
      )}
    </main>
  )
}

function Ask({ question, onAnswer }: { question: Question; onAnswer: (value: string | null) => void }) {
  return (
    <>
      <div className="grow" />
      <h1>{question.ask}</h1>
      {question.options.map(([value, name]) => (
        <button key={value} className="btn big" onClick={() => onAnswer(value)}>
          {name}
        </button>
      ))}
      <button className="link" onClick={() => onAnswer(null)}>
        Bỏ qua
      </button>
    </>
  )
}

function Picked({ params, onShow }: { params: URLSearchParams; onShow: (seen: string[]) => void }) {
  const { states, trouble } = usePoseStates(),
    { query, seen } = readPick(params),
    more = () => showNext(poses, query, states ?? [], Date.now(), seen),
    // Lần đầu chưa có gì trên đường dẫn: chọn xong hiện luôn, ghi lên đường dẫn sau
    first = useMemo(() => (seen.length || !states ? null : more()), [seen.length, states]),
    out = first ?? seen,
    shown = shownNow(out),
    fresh = anyNew(poses, query, out)
  useEffect(() => {
    if (first) onShow(first)
  }, [first])
  return (
    <>
      <h1>Thử 3 dáng này</h1>
      {trouble && <p className="warn afloat">{trouble}</p>}
      <ul className="picked" style={{ marginTop: 14 }}>
        {shown.map((id) => {
          const pose = poseById(id)!,
            need = propOf(pose)
          return (
            <li key={id}>
              <Link to={`/dang/${id}`} state={from('Về 3 dáng vừa ra')} onClick={screenChanged}>
                <PosePicture pose={pose} />
                <span>
                  <b>{pose.title}</b>
                  <span className="small">
                    {FRAMING_TEXT[pose.photo.framing]}
                    {need && `, cần ${need}`}
                  </span>
                </span>
                {shotLately(states?.find((s) => s.poseId === id), Date.now()) && <i role="img" aria-label="Đã chụp" />}
              </Link>
            </li>
          )
        })}
      </ul>
      <div className="grow" />
      {/* Cả bộ chỉ có đúng mấy dáng đang hiện thì không có gì để đổi */}
      {(fresh || out.length > shown.length) && (
        <div className="dock">
          <button className="btn main big" onClick={() => onShow(more())}>
            {fresh ? 'Đổi 3 dáng khác' : 'Xem lại từ đầu'}
          </button>
        </div>
      )}
    </>
  )
}
