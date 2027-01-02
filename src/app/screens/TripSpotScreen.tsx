// Một chỗ trong lịch: giờ, vé, nắng, từng góc chụp, rồi tránh đông và mưa.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { loadCity } from '../../data/places'
import { tripById, tripPath } from '../../data/trips'
import type { Trip, TripAngle, TripSpot } from '../../data/types'
import { Icon } from '../../ui/Icon'
import { TripVideos } from '../../ui/TripVideos'
import { from } from '../../ui/use-leave'
import { useScroll } from '../../ui/use-scroll'
import { MissingPlace, PlaceBack } from './Places'
import '../../ui/places.css'
import '../../ui/trip.css'

export function TripSpotScreen() {
  const { tripId = '', spot = '' } = useParams(),
    trip = tripById(tripId),
    number = Number(/^cho-([1-9]\d*)$/.exec(spot)?.[1]),
    found = trip?.spots.find(s => s.number === number)
  if (!trip) return <MissingPlace to="/dia-diem" message="Không tìm thấy lịch này." />
  return found ? <Spot key={found.number} trip={trip} spot={found} /> : <MissingPlace to={tripPath(trip)} message="Không tìm thấy chỗ này." />
}

function Spot({ trip, spot }: { trip: Trip; spot: TripSpot }) {
  const [params, setParams] = useSearchParams(),
    { state } = useLocation(),
    selected = Number(params.get('goc')),
    openCard = useRef<HTMLElement>(null),
    names = usePlaceNames(trip.cityId, spot.places),
    title = `Chỗ ${spot.number}`,
    back = from(title),
    prev = trip.spots[spot.number - 2],
    next = trip.spots[spot.number]
  useScroll(`${trip.id}-${spot.number}`)
  useLayoutEffect(() => {
    openCard.current?.scrollIntoView({ block: 'nearest' })
  }, [selected])

  return (
    <main className="screen places one-place trip">
      <header className="place-header">
        <PlaceBack to={tripPath(trip)} />
        <div>
          <h1>{title}: {spot.name}</h1>
          <p className="small">{spot.time}</p>
        </div>
      </header>
      {spot.before.map(block => <Block key={block.title} {...block} />)}
      {spot.outfits && <Block title="Gợi ý đồ" lines={spot.outfits} />}
      <h2>{spot.angles.length} góc chụp</h2>
      {spot.angles.map((angle, i) => {
        const n = i + 1,
          open = n === selected
        return (
          <article key={angle.title} ref={open ? openCard : null} className={open ? 'recipe open' : 'recipe'}>
            <Angle n={n} angle={angle} open={open}
              toggle={() => setParams(open ? {} : { goc: String(n) }, { replace: true, state })} />
          </article>
        )
      })}
      {spot.after.map(block => <Block key={block.title} {...block} />)}
      {spot.places.some(id => names[id]) && (
        <section>
          <h2>Trong mục Địa điểm</h2>
          {spot.places.filter(id => names[id]).map(id => (
            <Link key={id} className="trip-link" to={`/dia-diem/${trip.cityId}/${id}`} state={back}>
              {names[id]}<Icon name="next" />
            </Link>
          ))}
        </section>
      )}
      <nav className="row trip-nav">
        {prev && <Link className="btn" to={tripPath(trip, prev.number)} replace state={state}>Chỗ {prev.number}</Link>}
        {next && <Link className="btn main" to={tripPath(trip, next.number)} replace state={state}>Chỗ tiếp theo: {next.number}</Link>}
      </nav>
    </main>
  )
}

function Block({ title, lines }: { title: string; lines: string[] }) {
  return (
    <section>
      <h2>{title}</h2>
      {lines.map(line => <p key={line}>{line}</p>)}
    </section>
  )
}

function Angle({ n, angle, open, toggle }: { n: number; angle: TripAngle; open: boolean; toggle: () => void }) {
  const { title, time, model, camera, zoom, lens, outfit, note, suggested, videos } = angle
  return (
    <>
      <div className="recipe-summary">
        <button aria-expanded={open} onClick={toggle}>
          <span className="trip-number" aria-hidden="true">{n}</span>
          <span>
            {suggested && <span className="place-badge">Góc gợi ý</span>}
            {title}
          </span>
          <Icon name="next" />
        </button>
        <div className="recipe-chips">
          <span>{time}</span>
          {zoom.map(z => <span key={z}>{z}</span>)}
        </div>
      </div>
      {open && (
        <div className="recipe-body">
          <p><b>Người mẫu:</b> {model}</p>
          <p><b>Người chụp:</b> {camera}</p>
          <p><b>Ống:</b> {lens}</p>
          <p><b>Mặc:</b> {outfit}</p>
          {note && <p className="trip-note">{note}</p>}
          {videos && <TripVideos videos={videos} />}
        </div>
      )}
    </>
  )
}

/** Tên điểm đã có trong mục Địa điểm, đọc từ dữ liệu thành phố */
function usePlaceNames(cityId: string, ids: string[]) {
  const [names, setNames] = useState<Record<string, string>>({})
  const key = ids.join()
  useEffect(() => {
    let on = true
    void loadCity(cityId).then(city => {
      if (on && city) setNames(Object.fromEntries(city.places.filter(p => ids.includes(p.id)).map(p => [p.id, p.name])))
    })
    return () => { on = false }
  }, [cityId, key])
  return names
}
