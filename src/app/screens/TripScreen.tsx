// Lịch chụp một chuyến đi: các chỗ theo thứ tự hai ngày, phương án B, đồ mang theo.
import { Link, useParams } from 'react-router-dom'
import { tripById } from '../../data/trips'
import type { Trip } from '../../data/types'
import { Icon } from '../../ui/Icon'
import { from } from '../../ui/use-leave'
import { useScroll } from '../../ui/use-scroll'
import { MissingPlace, PlaceBack } from './Places'
import '../../ui/places.css'
import '../../ui/trip.css'

export const tripPath = (trip: Pick<Trip, 'id'>, spot?: number) => `/lich/${trip.id}${spot ? `/cho-${spot}` : ''}`
export const angleCount = (trip: Trip) => trip.spots.reduce((n, s) => n + s.angles.length, 0)

export function TripScreen() {
  const trip = tripById(useParams().tripId ?? '')
  return trip ? <TripPage trip={trip} /> : <MissingPlace to="/dia-diem" message="Không tìm thấy lịch này." />
}

function TripPage({ trip }: { trip: Trip }) {
  useScroll(trip.id)
  const back = from(trip.title)
  return (
    <main className="screen places one-place trip">
      <header className="place-header">
        <PlaceBack to={`/dia-diem/${trip.cityId}`} />
        <div>
          <h1>{trip.title}</h1>
          <p className="small">{trip.spots.length} chỗ chụp, {angleCount(trip)} góc</p>
        </div>
      </header>
      <ol className="trip-spots">
        {trip.spots.map(spot => (
          <li key={spot.number}>
            <Link className="place-row" to={tripPath(trip, spot.number)} state={back}>
              <span className="trip-number" aria-hidden="true">{spot.number}</span>
              <span>
                <b>Chỗ {spot.number}: {spot.name}</b>
                {spot.time}, {spot.angles.length} góc
              </span>
              <Icon name="next" />
            </Link>
          </li>
        ))}
      </ol>
      {trip.days.map(day => (
        <section key={day.title} className="trip-day">
          <h2>{day.title}</h2>
          <ul>
            {day.rows.map(row => {
              const text = (
                <>
                  <span className="trip-time">{row.time}</span>
                  <span>
                    {row.what}
                    {row.travel && <span className="trip-travel">{row.travel}</span>}
                  </span>
                </>
              )
              return (
                <li key={row.time + row.what}>
                  {row.spot ? <Link to={tripPath(trip, row.spot)} state={back}>{text}<Icon name="next" /></Link> : <div>{text}</div>}
                </li>
              )
            })}
          </ul>
          {day.note && <p className="trip-note">{day.note}</p>}
        </section>
      ))}
      <section>
        <h2>Phương án B</h2>
        {trip.planB.map(line => <p key={line}>{line}</p>)}
      </section>
      <section>
        <h2>Trước khi đi</h2>
        {trip.summary.map(line => <p key={line}>{line}</p>)}
      </section>
      <section>
        <h2>Mang theo</h2>
        <p>{trip.bring}</p>
      </section>
      <section>
        <h2>Mẹo iPhone</h2>
        <ul className="trip-bullets">{trip.tips.map(line => <li key={line}>{line}</li>)}</ul>
      </section>
      <section>
        <h2>Chưa chắc, xem tại chỗ</h2>
        <ul className="trip-bullets">{trip.unverified.map(line => <li key={line}>{line}</li>)}</ul>
      </section>
    </main>
  )
}
