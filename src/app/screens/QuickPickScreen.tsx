// Chọn nhanh: ba câu hỏi rồi ra 3 dáng, không cần ảnh, không cần mạng. SPEC mục 7.
import { useEffect, useMemo } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { answer, askAgain, readPick, showNext, shownNow, type Question } from '../../core/quick-pick'
import { FRAMING_TEXT, propOf } from '../../core/scene-text'
import { poseById, poses } from '../../ve'
import { BackButton } from '../../ui/BackButton'
import { PosePicture } from '../../ui/Drawing'
import { usePoseStates } from '../../ui/use-pose-states'
import { useScroll } from '../../ui/use-scroll'

export function QuickPickScreen() {
  const [params, setParams] = useSearchParams(),
    navigate = useNavigate(),
    { state } = useLocation(),
    { question } = readPick(params),
    before = askAgain(params)
  useScroll('chon-nhanh')
  // Đi từ trong app thì lùi đúng một bước, còn mở thẳng bằng đường dẫn thì về câu trước hoặc trang Cảnh
  const back = () => {
    if ((state as { fromHere?: boolean } | null)?.fromHere) return navigate(-1)
    if (before) return setParams(before, { replace: true })
    navigate('/', { replace: true })
  }
  return (
    <main className={question ? 'screen ask' : 'screen'}>
      <BackButton onClick={back}>{before ? 'Câu trước' : 'Cảnh'}</BackButton>
      {question ? (
        <Ask key={question.key} question={question} onAnswer={(value) => setParams(answer(params, question, value), { state: { fromHere: true } })} />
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
              <Link to={`/dang/${id}`} state={{ fromHere: true }}>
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
