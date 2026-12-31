import { useEffect, useState, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { CITY_LOAD_ERROR, loadCity } from '../../data/places'
import type { City } from '../../data/types'
import { Icon } from '../../ui/Icon'
import { useLeave } from '../../ui/use-leave'
import '../../ui/places.css'

export function citySummary(count: number, date: string) {
  return `${count} điểm, gom ngày ${date.split('-').reverse().join('/')}`
}

export function PlaceBack({ to }: { to: string }) {
  const { onLeave } = useLeave(to, 'Quay lại')
  return <button className="place-back" aria-label="Quay lại" onClick={onLeave}><Icon name="back" /></button>
}

export function MissingPlace({ to, message }: { to: string; message: string }) {
  const { onLeave } = useLeave(to, 'Về danh sách')
  return (
    <main className="screen places">
      <p>{message}</p>
      <button className="btn main" onClick={onLeave}>Về danh sách</button>
    </main>
  )
}

export function CityData({ children }: { children: (city: City) => ReactNode }) {
  const { cityId = '' } = useParams(),
    [result, setResult] = useState<{ id: string; city: City | null }>()
  useEffect(() => {
    let active = true
    void loadCity(cityId).then(city => active && setResult({ id: cityId, city }))
    return () => { active = false }
  }, [cityId])
  if (result?.id !== cityId) return <main className="screen places" aria-busy="true">Đang mở địa điểm…</main>
  return result.city ? children(result.city) : <MissingPlace to="/dia-diem" message={CITY_LOAD_ERROR} />
}
