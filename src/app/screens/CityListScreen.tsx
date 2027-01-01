import { Link } from 'react-router-dom'
import { cities } from '../../data/places'
import { Icon } from '../../ui/Icon'
import { from } from '../../ui/use-leave'
import { useScroll } from '../../ui/use-scroll'
import { citySummary, PlaceBack } from './Places'

export function CityListScreen() {
  useScroll('thanh-pho')
  return (
    <main className="screen places">
      <header className="head">
        <h1>Đi chụp ở đâu?</h1>
        <PlaceBack to="/" />
      </header>
      {cities().map(city => (
        <Link className="place-row city-row" key={city.id} to={`/dia-diem/${city.id}`} state={from('Đi chụp ở đâu?')}>
          <span className="place-icon">
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="17" cy="7" r="2.5" />
              <path d="M3 18l5.5-7 4 4.5 3.5-4L21 18H3z" />
            </svg>
          </span>
          <span>
            <b>{city.name}</b>
            {citySummary(city.placeCount, city.gatheredOn)}
          </span>
          <Icon name="next" />
        </Link>
      ))}
      <p className="city-empty">Thành phố khác: chưa có</p>
    </main>
  )
}
