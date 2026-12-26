// Thư viện dáng, chín bố cục, sáu cách tạo chiều sâu, góc máy và nắng, SPEC mục 10 và 15. Bộ lọc và bài đang mở nằm trên đường dẫn: xem một dáng rồi lùi về thì còn nguyên.
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router-dom'
import { DEPTH_CARDS, type DepthCard } from '../../core/depth-cards'
import { byNeed, filterPoses, readFilter, writeFilter, type LibraryFilter } from '../../core/filter'
import { compositionExample, depthExample } from '../../core/illustration'
import { PEOPLE_NAME, PROP_NAME } from '../../core/names'
import { FRAMING_TEXT, isLandscape } from '../../core/scene-text'
import { openIllustration } from '../../data/illustration-photo'
import { compositions, drawMistake, drawResult, poseById, poses, type Composition, type People, type Pose, type Prop } from '../../ve'
import { Drawing, PosePicture } from '../../ui/Drawing'
import { screenChanged } from '../../ui/edit/second-tap'
import { Heart } from '../../ui/Heart'
import { Icon } from '../../ui/Icon'
import { Pick } from '../../ui/Pick'
import { TabBar } from '../../ui/TabBar'
import { from, useLeave } from '../../ui/use-leave'
import { usePoseStates } from '../../ui/use-pose-states'
import { useScroll } from '../../ui/use-scroll'
import { recordThrown } from '../errors'
import { useIllustration } from '../use-illustration'
import { IllustratedShoot } from './IllustratedShoot'

type Tab = 'dang' | 'bo-cuc' | 'chieu-sau' | 'goc-may'
const TABS = [
  ['dang', `${poses.length} dáng`],
  ['bo-cuc', `${compositions.length} bố cục`],
  ['chieu-sau', 'Chiều sâu'],
  ['goc-may', 'Góc máy'],
] as const satisfies readonly (readonly [Tab, string])[]
const PEOPLE: People[] = [1, 2, 3],
  PROPS: Prop[] = ['ghe', 'tuong', 'cua_so', 'cau_thang', 'lan_can'],
  EDGE = 16, // điểm ảnh, lề của màn
  WRITE_AFTER = 400, // mili giây. Gõ xong một nhịp mới ghi lên đường dẫn: iPhone chặn khi ghi quá 100 lần trong 30 giây
  // Số người đang lọc trước lúc mở ô tìm, trước lúc bật Yêu thích. Để ngoài màn: mở một dáng rồi lùi về vẫn trả lại đúng
  before: Record<'search' | 'favorite', People | undefined> = { search: 1, favorite: 1 }

export function LibraryScreen() {
  const [params, setParams] = useSearchParams(),
    tab: Tab = TABS.find(([id]) => id === params.get('xem'))?.[0] ?? 'dang',
    lesson = tab === 'bo-cuc' && compositions.find((c) => c.id === params.get('bai')),
    card = (tab === 'chieu-sau' || tab === 'goc-may') && cardsOf(tab).find((c) => c.shot !== undefined && c.id === params.get('bai')),
    filter = readFilter(params),
    // Chữ đang gõ trong ô tìm. null: ô tìm đang đóng
    [typed, setTyped] = useState<string | null>(filter.text ?? null),
    input = useRef<HTMLInputElement>(null),
    { states } = usePoseStates(),
    showing = { ...filter, text: typed ?? undefined },
    shown = filterPoses(poses, states ?? [], showing),
    { key } = useLocation(),
    how = useNavigationType()
  const change = (next: LibraryFilter) => setParams(writeFilter(params, next), { replace: true }),
    settle = () => typed !== null && typed !== (filter.text ?? '') && change({ ...filter, text: typed })
  useEffect(() => {
    // Vừa chạm sang màn khác mà màn đó mở chậm thì màn này còn đứng đây một lúc. Ghi lúc đó là kéo người dùng về lại
    const t = setTimeout(() => /^#\/dang(\?|$)/.test(location.hash) && settle(), WRITE_AFTER)
    return () => clearTimeout(t)
  })
  // Màn này tự đổi đường dẫn thì luôn là REPLACE. Khác đi là vừa bấm nút Dáng ở thanh dưới hay vừa lùi: theo đường dẫn mới
  useLayoutEffect(() => {
    if (how !== 'REPLACE') setTyped(filter.text ?? null)
  }, [key])
  if (lesson) return <CompositionLesson key={lesson.id} composition={lesson} />
  if (card) return <CardLesson key={card.id} tab={tab as CardTab} shot={card.shot!} />

  const openSearch = () => {
    // Ô nhập phải có mặt và được chọn ngay trong lượt chạm thì iPhone mới hiện bàn phím
    flushSync(() => setTyped(''))
    input.current?.focus()
    // Tìm theo tên thì tìm trong cả bộ, đừng để nút "1 người" chọn sẵn giấu mất dáng nhóm
    before.search = filter.people
    if (filter.people === 1) change({ ...filter, people: undefined })
  }
  const closeSearch = () => {
    setTyped(null)
    change({ ...filter, text: undefined, people: filter.people ?? before.search })
  }
  const show = (to: Tab) => {
    const next = new URLSearchParams(params)
    if (to === 'dang') next.delete('xem')
    else next.set('xem', to)
    setParams(next, { replace: true })
  }
  return (
    <main className="screen">
      {typed === null || tab !== 'dang' ? (
        <div className="head" style={{ minHeight: 44 }}>
          <h1>{tab !== 'dang' ? 'Dáng' : shown.length === poses.length ? TABS[0][1] : `${shown.length} trong ${TABS[0][1]}`}</h1>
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
        <Pick label="Xem gì" options={TABS} value={tab} onPick={show} fit />
      </div>
      {tab === 'dang' && <PoseGrid filter={showing} shown={shown} onChange={change} onLeave={() => (settle(), screenChanged())} onClear={() => (setTyped(null), change({}))} />}
      {tab === 'bo-cuc' && <CompositionGrid />}
      {(tab === 'chieu-sau' || tab === 'goc-may') && <CardGrid key={tab} tab={tab} />}
      <div className="grow" />
      <TabBar current="/dang" />
    </main>
  )
}

/* ---------- 32 dáng ---------- */
interface PoseGridProps {
  filter: LibraryFilter
  shown: Pose[]
  onChange: (next: LibraryFilter) => void
  /** Vừa chạm để mở một dáng */
  onLeave: () => void
  onClear: () => void
}
function PoseGrid({ filter, shown, onChange, onLeave, onClear }: PoseGridProps) {
  useScroll('dang')
  const { states, liked, toggle, trouble } = usePoseStates(),
    row = useRef<HTMLDivElement>(null),
    // Nút 1 người chọn sẵn từ đầu, đừng để nó giấu dáng nhóm đã thả tim. Tắt Yêu thích thì trả lại
    favorite = (): LibraryFilter => {
      if (filter.favorite) return { favorite: false, people: filter.people ?? before.favorite }
      before.favorite = filter.people
      return { favorite: true, people: filter.people === 1 ? undefined : filter.people }
    },
    chip = (name: string, on: boolean, next: () => LibraryFilter) => (
      <button key={name} aria-pressed={on} onClick={() => onChange({ ...filter, ...next() })}>
        {name}
      </button>
    )
  // Nút đang bật mà khuất bên phải thì kéo dải nút tới đó, để luôn thấy mình đang lọc gì
  useLayoutEffect(() => {
    const on = [...row.current!.querySelectorAll('[aria-pressed=true]')].at(-1)
    if (on) row.current!.scrollLeft += Math.max(0, on.getBoundingClientRect().right + EDGE - innerWidth)
  }, [filter.people, filter.prop, filter.favorite])
  return (
    <>
      <div className="chips" style={{ marginTop: 12 }} role="group" aria-label="Lọc dáng" ref={row}>
        {/* Đang chọn số người nào thì chỉ hiện nút đó. Chạm lần nữa thì bỏ chọn và hiện cả ba */}
        {PEOPLE.filter((n) => !filter.people || filter.people === n).map((n) => chip(PEOPLE_NAME[n], filter.people === n, () => ({ people: filter.people === n ? undefined : n })))}
        {PROPS.map((p) => chip(PROP_NAME[p], filter.prop === p, () => ({ prop: filter.prop === p ? undefined : p })))}
        {chip('Yêu thích', !!filter.favorite, favorite)}
      </div>
      {trouble && <p className="warn afloat">{trouble}</p>}
      {byNeed(shown, filter.prop).map(([line, list], i) => (
        <Fragment key={line}>
          {line && <h2 style={{ marginTop: i ? 26 : 14 }}>{line}</h2>}
          <ul className="poses" style={{ marginTop: 14 }}>
            {list.map((p) => (
              <li key={p.id}>
                <Link to={`/dang/${p.id}`} state={from('Về thư viện dáng', filter.prop)} onClick={onLeave}>
                  <PosePicture pose={p} />
                  <b>{p.title}</b>
                  <span className="small">{FRAMING_TEXT[p.photo.framing]}</span>
                </Link>
                <Heart pose={p} on={liked.has(p.id)} onToggle={() => toggle(p.id)} />
              </li>
            ))}
          </ul>
        </Fragment>
      ))}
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
const BACK_TO_NINE = 'Về chín bố cục'
function CompositionGrid() {
  useScroll('bo-cuc')
  const { open, trouble } = useIllustration()
  return (
    <>
      {trouble && (
        <p className="warn" style={{ marginTop: 14 }}>
          {trouble}
        </p>
      )}
      <ul className="pairs" style={{ marginTop: 14 }}>
        {compositions.map((c) => {
          const { scene, spot } = compositionExample(c),
            // Bố cục nhóm chụp máy ngang thì hình cũng nằm ngang
            cell = { ...(isLandscape(spot) ? { width: 640, height: 480 } : { width: 480, height: 640 }), ready: () => open(scene) }
          return (
            <li key={c.id}>
              <Link to={`/dang?xem=bo-cuc&bai=${c.id}`} state={from(BACK_TO_NINE)} onClick={screenChanged}>
                <span>
                  <Drawing {...cell} name={`bo-cuc/${c.id}/sai`} draw={async (ctx, w, h) => drawMistake(ctx, w, h, await openIllustration(scene), spot)} />
                  <Drawing {...cell} name={`bo-cuc/${c.id}/dung`} draw={async (ctx, w, h) => drawResult(ctx, w, h, await openIllustration(scene), spot, { marks: true })} />
                </span>
                <b>{c.title}</b>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}
function CompositionLesson({ composition }: { composition: Composition }) {
  useScroll('bai')
  return (
    <main className="screen full" style={{ paddingBottom: 'calc(var(--bottom) + 24px)' }}>
      <IllustratedShoot pose={poseById(composition.sample.poseId)!} at={compositionExample(composition)} {...useLeave('/dang?xem=bo-cuc', BACK_TO_NINE)} />
    </main>
  )
}

/* ---------- Chiều sâu, góc máy và nắng ---------- */
type CardTab = 'chieu-sau' | 'goc-may'
const BACK: Record<CardTab, string> = { 'chieu-sau': 'Về Chiều sâu', 'goc-may': 'Về Góc máy' },
  cardsOf = (tab: CardTab) => DEPTH_CARDS.filter((c) => (c.group === 'chieu_sau') === (tab === 'chieu-sau'))
function CardGrid({ tab }: { tab: CardTab }) {
  useScroll(tab)
  const cards = cardsOf(tab),
    sun = cards.filter((c) => c.group === 'anh_sang')
  return (
    <>
      <CardList tab={tab} cards={cards.filter((c) => !sun.includes(c))} />
      {sun.length > 0 && (
        <>
          <h2 style={{ marginTop: 26 }}>Nắng</h2>
          <CardList tab={tab} cards={sun} />
        </>
      )}
    </>
  )
}
const CardList = ({ tab, cards }: { tab: CardTab; cards: readonly DepthCard[] }) => (
  <ul className="cards" style={{ marginTop: 14 }}>
    {cards.map((c) => {
      const inside = (
        <>
          <span className="pics">
            {c.bad && <Shipped path={c.bad} mark="bad" />}
            <Shipped path={c.good} mark={c.bad ? 'good' : undefined} />
          </span>
          <b>{c.title}</b>
          <p>{c.line}</p>
        </>
      )
      return (
        <li key={c.id} className={c.bad ? 'wide' : undefined}>
          {c.shot === undefined ? (
            inside
          ) : (
            <Link to={`/dang?xem=${tab}&bai=${c.id}`} state={from(BACK[tab])} onClick={screenChanged}>
              {inside}
              <span className="link">Xem cách chụp</span>
            </Link>
          )}
        </li>
      )
    })}
  </ul>
)
/**
 * Ảnh đi kèm app. Lần mở đầu tiên WebKit hỏi thẳng ra mạng những thứ không gọi bằng fetch, như đã gặp với phông chữ:
 * mất mạng lúc đó thì ảnh hỏng dù máy đã cất sẵn, nên hỏng thì lấy lại bằng fetch một lần
 */
function Shipped({ path, mark }: { path: string; mark?: 'good' | 'bad' }) {
  const shipped = import.meta.env.BASE_URL + path,
    [url, setUrl] = useState(shipped)
  useEffect(() => () => void (url !== shipped && URL.revokeObjectURL(url)), [url])
  const again = () =>
    url === shipped &&
    fetch(shipped)
      .then((answer) => answer.blob())
      .then(
        (blob) => setUrl(URL.createObjectURL(blob)),
        (e) => recordThrown(e, 'Mở ảnh góc máy, chiều sâu'),
      )
  return (
    <i className={mark}>
      <img src={url} alt="" width={660} height={880} loading="lazy" onError={() => void again()} />
    </i>
  )
}
function CardLesson({ tab, shot }: { tab: CardTab; shot: number }) {
  useScroll('bai')
  const at = depthExample(shot)
  return (
    <main className="screen full" style={{ paddingBottom: 'calc(var(--bottom) + 24px)' }}>
      <IllustratedShoot pose={poseById(at.spot.poseId)!} at={at} {...useLeave(`/dang?xem=${tab}`, BACK[tab])} />
    </main>
  )
}
