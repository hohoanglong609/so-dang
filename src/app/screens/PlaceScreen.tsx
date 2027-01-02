import { useLayoutEffect, useRef } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { DEPTH_CARDS } from '../../core/depth-cards'
import { spotsAtPlace } from '../../data/trips'
import type { PlaceRecipe, PlaceSpot } from '../../data/types'
import { PosePicture } from '../../ui/Drawing'
import { Icon } from '../../ui/Icon'
import { from } from '../../ui/use-leave'
import { useScroll } from '../../ui/use-scroll'
import { compositions, poseById } from '../../ve'
import { CityData, MissingPlace, PlaceBack } from './Places'
import { tripPath } from './TripScreen'

const order = { moi: 0, kho: 1, thuong: 2 },
  heights = {
    ngang_goi: 'Ngang gối',
    ngang_hong: 'Ngang hông',
    ngang_nguc: 'Ngang ngực',
    ngang_mat: 'Ngang mắt',
    cao_hon_dau: 'Cao hơn đầu',
  }

export function PlaceScreen() {
  const { placeId } = useParams()
  return (
    <CityData>
      {city => {
        const place = city.places.find(p => p.id === placeId),
          list = `/dia-diem/${city.id}`
        return place ? <Place key={place.id} place={place} list={list} /> : <MissingPlace to={list} message="Không tìm thấy điểm này." />
      }}
    </CityData>
  )
}

function Place({ place, list }: { place: PlaceSpot; list: string }) {
  const { name, when, ticket, note, outfit, sources, unverified } = place,
    recipes = [...place.recipes].sort((a, b) => order[a.level] - order[b.level]),
    [params, setParams] = useSearchParams(),
    { state } = useLocation(),
    selected = params.get('cong-thuc'),
    openCard = useRef<HTMLElement>(null)
  useScroll(place.id)
  // Đường dẫn gửi cho người khác và nút lùi từ thư viện đều về đúng thẻ đang mở.
  useLayoutEffect(() => {
    openCard.current?.scrollIntoView({ block: 'nearest' })
  }, [selected])

  return (
    <main className="screen places one-place">
      <header className="place-header">
        <PlaceBack to={list} />
        <h1>{name}</h1>
      </header>
      <section>
        <h2>
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
          </svg>
          Nên tới
        </h2>
        <p>{when}</p>
      </section>
      <section>
        <h2>
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1.5a1.5 1.5 0 0 0 0 3V15a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1.5a1.5 1.5 0 0 0 0-3V9zM13 7v2m0 2.5v1m0 2.5v2" />
          </svg>
          Vé và lưu ý
        </h2>
        {ticket && <p>{ticket}</p>}
        {note && <p>{note}</p>}
        <p className="price-note">Giá và giờ theo bài viết, hỏi lại tại chỗ.</p>
      </section>
      <section>
        <h2>
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8.5 4.5L5 6.5 3 10.5l3 1.5 1-2V19.5h10V10l1 2 3-1.5-2-4-3.5-2a3.5 3.5 0 0 1-7 0z" />
          </svg>
          Mặc gì
        </h2>
        <p><b>Kiểu:</b> {outfit.style}</p>
        <p><b>Màu hợp nền:</b> {outfit.good}</p>
        <p><b>Màu nên tránh:</b> {outfit.avoid}</p>
        {outfit.props && <p><b>Đạo cụ:</b> {outfit.props}</p>}
      </section>
      {spotsAtPlace(place.id).map(({ trip, spots }) => (
        <section key={trip.id} className="trip-at-place">
          <h2>
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3v4M16 3v4M4 10h16" /></svg>
            Có trong lịch {trip.title}
          </h2>
          {spots.map(spot => (
            <Link key={spot.number} className="trip-link" to={tripPath(trip, spot.number)} state={from(name)}>
              Chỗ {spot.number}: {spot.name}, {spot.angles.length} góc<Icon name="next" />
            </Link>
          ))}
        </section>
      ))}
      <h2>Công thức chụp</h2>
      {recipes.map(recipe => {
        const open = recipe.id === selected
        return (
          <article key={recipe.id} ref={open ? openCard : null} className={open ? 'recipe open' : 'recipe'}>
            <Recipe recipe={recipe} name={name} open={open}
              toggle={() => setParams(open ? {} : { 'cong-thuc': recipe.id }, { replace: true, state })} />
          </article>
        )
      })}
      <footer>
        <h2>Nguồn</h2>
        {sources.map(source => (
          <a key={source.url} href={source.url} target="_blank" rel="noopener">{source.name}, {source.date}</a>
        ))}
        {unverified?.map(line => <p key={line}>{line}</p>)}
      </footer>
    </main>
  )
}

function Recipe({ recipe, name, open, toggle }: { recipe: PlaceRecipe; name: string; open: boolean; toggle: () => void }) {
  const { level, title, poses, composition, zoom, height, depth, stand, camera, look, move, mistakes } = recipe,
    pose = poses[0] && poseById(poses[0]),
    card = DEPTH_CARDS.find(c => c.id === depth),
    back = from(name)

  return (
    <>
      <div className="recipe-summary">
        <button aria-expanded={open} onClick={toggle}>
          {pose && <span className="recipe-pose"><PosePicture pose={pose} /></span>}
          <span>
            {level !== 'thuong' && <span className="place-badge">{level === 'moi' ? 'Cho người mới' : 'Khó hơn'}</span>}
            {title}
          </span>
          <Icon name="next" />
        </button>
        <div className="recipe-chips">
          <span>{compositions.find(c => c.id === composition)?.title}</span>
          <span>{zoom === '05x' ? '0,5x' : zoom}</span>
          <span>{heights[height]}</span>
          {depth === 'nen_cao' && <span>Lấy trọn phía sau</span>}
          {card && <Link to={`/dang?xem=chieu-sau&bai=${card.id}`} state={back}>{card.title}</Link>}
        </div>
      </div>
      {open && (
        <div className="recipe-body">
          <p><b>Chỗ đứng:</b> {stand}</p>
          <p><b>Chỗ đặt máy:</b> {camera}</p>
          <p><b>Hướng nhìn:</b> {look}</p>
          {move && <p><b>Chuyển động:</b> {move}</p>}
          <p className="recipe-warning"><b>Lỗi hay gặp:</b> {mistakes}</p>
          {pose && (
            <div className="row">
              <Link className="btn main" to={`/dang/${pose.id}?hinh=chup`} state={back}>Xem cách chụp</Link>
              <Link className="btn" to={`/dang/${pose.id}`} state={back}>Xem dáng</Link>
            </div>
          )}
        </div>
      )}
    </>
  )
}
