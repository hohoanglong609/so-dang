// Thư viện dáng và chín bố cục, SPEC mục 10. Bộ lọc và bài đang mở nằm trên đường dẫn: xem một dáng rồi lùi về thì còn nguyên.
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { filterPoses, readFilter, writeFilter, type LibraryFilter } from '../../core/filter'
import { compositionExample } from '../../core/illustration'
import { PEOPLE_NAME, PROP_NAME } from '../../core/names'
import { FRAMING_TEXT, isLandscape } from '../../core/scene-text'
import { openIllustration } from '../../data/illustration-photo'
import { compositions, drawMistake, drawResult, poseById, poses, type Composition, type People, type Prop } from '../../ve'
import { Drawing, PosePicture } from '../../ui/Drawing'
import { Heart } from '../../ui/Heart'
import { Icon } from '../../ui/Icon'
import { IllustratedShoot } from '../../ui/IllustratedShoot'
import { Pick } from '../../ui/Pick'
import { TabBar } from '../../ui/TabBar'
import { NOT_SAVED, usePoseStates } from '../../ui/use-pose-states'
import { useScroll } from '../../ui/use-scroll'

type Tab = 'dang' | 'bo-cuc'
const TABS = [
  ['dang', `${poses.length} dáng`],
  ['bo-cuc', `${compositions.length} bố cục`],
] as const satisfies readonly (readonly [Tab, string])[]
const PEOPLE: People[] = [1, 2, 3],
  PROPS: Prop[] = ['ghe', 'tuong', 'cua_so', 'cau_thang', 'lan_can'],
  WRITE_AFTER = 400 // mili giây. Gõ xong một nhịp mới ghi lên đường dẫn: iPhone chặn khi ghi quá 100 lần trong 30 giây

export function LibraryScreen() {
  const [params, setParams] = useSearchParams(),
    tab: Tab = params.get('xem') === 'bo-cuc' ? 'bo-cuc' : 'dang',
    lesson = tab === 'bo-cuc' && compositions.find((c) => c.id === params.get('bai')),
    filter = readFilter(params),
    // Chữ đang gõ trong ô tìm. null: ô tìm đang đóng
    [typed, setTyped] = useState<string | null>(filter.text ?? null),
    input = useRef<HTMLInputElement>(null),
    peopleBefore = useRef(filter.people)
  const change = (next: LibraryFilter) => setParams(writeFilter(params, next), { replace: true }),
    settle = () => typed !== null && typed !== (filter.text ?? '') && change({ ...filter, text: typed })
  useEffect(() => {
    const t = setTimeout(settle, WRITE_AFTER)
    return () => clearTimeout(t)
  })
  if (lesson) return <CompositionLesson key={lesson.id} composition={lesson} />

  const openSearch = () => {
    // Ô nhập phải có mặt và được chọn ngay trong lượt chạm thì iPhone mới hiện bàn phím
    flushSync(() => setTyped(''))
    input.current?.focus()
    // Tìm theo tên thì tìm trong cả bộ, đừng để nút "1 người" chọn sẵn giấu mất dáng nhóm
    peopleBefore.current = filter.people
    if (filter.people === 1) change({ ...filter, people: undefined })
  }
  const closeSearch = () => {
    setTyped(null)
    change({ ...filter, text: undefined, people: filter.people ?? peopleBefore.current })
  }
  return (
    <main className="screen">
      {typed === null || tab !== 'dang' ? (
        <div className="head" style={{ minHeight: 44 }}>
          <h1>Dáng</h1>
          {tab === 'dang' && (
            <button className="link find" aria-label="Tìm dáng" onClick={openSearch}>
              <Icon name="search" />
            </button>
          )}
        </div>
      ) : (
        <form
          className="head"
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            input.current?.blur()
          }}
        >
          <input
            ref={input}
            className="field"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Tìm dáng"
            placeholder="Tên dáng, đồ để dựa"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
          <button type="button" className="link" onClick={closeSearch}>
            Hủy
          </button>
        </form>
      )}
      <div style={{ marginTop: 10 }}>
        <Pick label="Xem gì" options={TABS} value={tab} onPick={(to) => setParams(to === 'dang' ? {} : { xem: to }, { replace: true })} />
      </div>
      {tab === 'dang' ? <PoseGrid filter={{ ...filter, text: typed ?? undefined }} onChange={change} onLeave={settle} onClear={() => (setTyped(null), change({}))} /> : <CompositionGrid />}
      <div className="grow" />
      <TabBar current="/dang" />
    </main>
  )
}

/* ---------- 32 dáng ---------- */
interface PoseGridProps {
  filter: LibraryFilter
  onChange: (next: LibraryFilter) => void
  /** Sắp mở một dáng */
  onLeave: () => void
  onClear: () => void
}
function PoseGrid({ filter, onChange, onLeave, onClear }: PoseGridProps) {
  useScroll('dang')
  const { states, liked, toggle, unsaved } = usePoseStates(),
    shown = filterPoses(poses, states ?? [], filter),
    chip = (name: string, on: boolean, next: LibraryFilter) => (
      <button key={name} aria-pressed={on} onClick={() => onChange({ ...filter, ...next })}>
        {name}
      </button>
    )
  return (
    <>
      <div className="chips" style={{ marginTop: 12 }} role="group" aria-label="Lọc dáng">
        {/* Đang chọn số người nào thì chỉ hiện nút đó. Chạm lần nữa thì bỏ chọn và hiện cả ba */}
        {PEOPLE.filter((n) => !filter.people || filter.people === n).map((n) => chip(PEOPLE_NAME[n], filter.people === n, { people: filter.people === n ? undefined : n }))}
        {PROPS.map((p) => chip(PROP_NAME[p], filter.prop === p, { prop: filter.prop === p ? undefined : p }))}
        {chip('Yêu thích', !!filter.favorite, { favorite: !filter.favorite })}
      </div>
      {unsaved && <p className="warn">{NOT_SAVED}</p>}
      <ul className="poses" style={{ marginTop: 14 }}>
        {shown.map((p) => (
          <li key={p.id}>
            <Link to={`/dang/${p.id}`} state={{ fromHere: true }} onClick={onLeave}>
              <PosePicture pose={p} />
              <b>{p.title}</b>
              <span className="small">{FRAMING_TEXT[p.photo.framing]}</span>
            </Link>
            <Heart pose={p} on={liked.has(p.id)} onToggle={() => toggle(p.id)} />
          </li>
        ))}
      </ul>
      {states && !shown.length && (
        <>
          <p style={{ marginTop: 14 }}>{filter.favorite && !liked.size ? 'Chưa có dáng yêu thích nào. Chạm vào tim trên hình để giữ lại.' : 'Không có dáng nào khớp.'}</p>
          <button className="btn main big" style={{ marginTop: 16 }} onClick={onClear}>
            Bỏ lọc
          </button>
        </>
      )}
    </>
  )
}

/* ---------- 9 bố cục ---------- */
function CompositionGrid() {
  useScroll('bo-cuc')
  return (
    <ul className="pairs" style={{ marginTop: 14 }}>
      {compositions.map((c) => {
        const { scene, spot } = compositionExample(c),
          // Bố cục nhóm chụp máy ngang thì hình cũng nằm ngang
          size = isLandscape(spot) ? { width: 640, height: 480 } : { width: 480, height: 640 }
        return (
          <li key={c.id}>
            <Link to={`/dang?xem=bo-cuc&bai=${c.id}`} state={{ fromHere: true }}>
              <span>
                <Drawing {...size} name={`bo-cuc/${c.id}/sai`} draw={async (ctx, w, h) => drawMistake(ctx, w, h, await openIllustration(scene), spot)} />
                <Drawing {...size} name={`bo-cuc/${c.id}/dung`} draw={async (ctx, w, h) => drawResult(ctx, w, h, await openIllustration(scene), spot, { marks: true })} />
              </span>
              <b>{c.title}</b>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
function CompositionLesson({ composition }: { composition: Composition }) {
  const navigate = useNavigate(),
    { state } = useLocation(),
    pose = poseById(composition.sample.poseId)!
  useScroll('bai')
  return (
    <main className="screen full" style={{ paddingBottom: 'calc(var(--bottom) + 24px)' }}>
      <IllustratedShoot
        pose={pose}
        at={compositionExample(composition)}
        onLeave={() => ((state as { fromHere?: boolean } | null)?.fromHere ? navigate(-1) : navigate('/dang?xem=bo-cuc', { replace: true }))}
        leaveName="Về chín bố cục"
      />
    </main>
  )
}
