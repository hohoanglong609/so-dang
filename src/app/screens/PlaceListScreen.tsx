import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { words } from '../../core/filter'
import { trips } from '../../data/trips'
import type { City } from '../../data/types'
import { Icon } from '../../ui/Icon'
import { from } from '../../ui/use-leave'
import { useScroll } from '../../ui/use-scroll'
import { CityData, citySummary, PlaceBack } from './Places'
import { angleCount, tripPath } from './TripScreen'

const icons = import.meta.glob<string>('../../ui/place-icons/*.svg', { eager: true, import: 'default', query: '?inline' })

export function PlaceListScreen() {
  return <CityData>{city => <PlaceList city={city} />}</CityData>
}

function PlaceList({ city }: { city: City }) {
  const [params, setParams] = useSearchParams(),
    { state } = useLocation(),
    query = params.get('tim') ?? '',
    typed = words(query),
    month = new Date().getMonth() + 1,
    matches = city.places.filter(place => {
      const name = words(place.name)
      return typed.every(t => name.some(w => w.startsWith(t)))
    }).sort((a, b) => a.order - b.order)
  useScroll(city.id)

  return (
    <main className="screen places">
      <header className="place-header">
        <PlaceBack to="/dia-diem" />
        <div>
          <h1>{city.name}</h1>
          <p className="small">{citySummary(city.places.length, city.gatheredOn)}</p>
        </div>
      </header>
      {trips().filter(trip => trip.cityId === city.id).map(trip => (
        <Link key={trip.id} className="place-row trip-entry" to={tripPath(trip)} state={from(city.name)}>
          <span className="place-icon" aria-hidden="true">
            <svg className="icon" viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3v4M16 3v4M4 10h16" /></svg>
          </span>
          <span>
            <b>Lịch chụp {trip.title}</b>
            {trip.spots.length} chỗ, {angleCount(trip)} góc, theo giờ từng ngày
          </span>
          <Icon name="next" />
        </Link>
      ))}
      <label className="place-search">
        <Icon name="search" />
        <input className="field" type="search" aria-label="Tìm điểm" placeholder="Tìm điểm..." value={query}
          onChange={e => setParams(e.target.value ? { tim: e.target.value } : {}, { replace: true, state })} />
      </label>
      {!matches.length && <p role="status">Không có điểm nào khớp</p>}
      <ul className="place-list">
        {matches.map(({ id, name, kind, when, season }) => {
          const icon = icons[`../../ui/place-icons/${kind.replaceAll('_', '-')}.svg`],
            months = season?.months,
            // Dòng tóm tắt chỉ nêu giờ đến. Giờ rời trung tâm vẫn có trong màn một điểm.
            arrival = when.replace(/^(?:Rời [^,]+, )?có mặt |^Chỉ khi đi /i, '')
          return (
            <li key={id}>
              <Link className="place-row" to={id} state={from(city.name)}>
                <span className="place-icon" aria-hidden="true"><i style={{ maskImage: `url("${icon}")` }} /></span>
                <span>
                  <b>{name}</b>
                  Nên tới {arrival[0]!.toLowerCase() + arrival.slice(1)}
                  {months && !months.includes(month) && (
                    <span className="place-badge">Chỉ tháng {months[0]} đến {months.at(-1)}</span>
                  )}
                </span>
                <Icon name="next" />
              </Link>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
