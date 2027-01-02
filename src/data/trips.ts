import daLat from './trips/da-lat-6-7-1.json'
import { tripSchema, tripVideoSchema, type Trip, type TripSpot } from './types'

export { tripSchema, tripVideoSchema }

export function parseTrip(data: unknown): Trip | null {
  const result = tripSchema.safeParse(data)
  return result.success ? result.data : null
}

const all = [daLat].map(parseTrip).filter((t): t is Trip => t !== null)

export function trips(): Trip[] {
  return all
}

export function tripById(id: string): Trip | null {
  return all.find(t => t.id === id) ?? null
}

/** Những chỗ trong lịch gắn với điểm này, theo từng lịch */
export function spotsAtPlace(placeId: string): { trip: Trip; spots: TripSpot[] }[] {
  return all
    .map(trip => ({ trip, spots: trip.spots.filter(s => s.places.includes(placeId)) }))
    .filter(m => m.spots.length)
}

/** Đường tới lịch, hoặc tới một chỗ trong lịch */
export const tripPath = (trip: Pick<Trip, 'id'>, spot?: number) => `/lich/${trip.id}${spot ? `/cho-${spot}` : ''}`
/** Tổng số góc chụp của cả lịch */
export const angleCount = (trip: Trip) => trip.spots.reduce((n, s) => n + s.angles.length, 0)
