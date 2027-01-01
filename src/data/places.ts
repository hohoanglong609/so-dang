import index from './dia-diem/index.json'
import { cityIndexSchema, citySchema, type City, type CityIndexItem } from './types'

export { cityIndexSchema, citySchema }
export const CITY_LOAD_ERROR = 'Chưa mở được dữ liệu Đà Lạt'

const files = import.meta.glob(['./dia-diem/*.json', '!./dia-diem/index.json'], { import: 'default' })

export function cities(): CityIndexItem[] {
  const result = cityIndexSchema.safeParse(index)
  return result.success ? result.data : []
}

export async function loadCity(id: string): Promise<City | null> {
  const item = cities().find(city => city.id === id)
  const load = files[`./dia-diem/${id}.json`]
  if (!item || !load) return null
  try {
    const result = citySchema.safeParse(await load())
    if (!result.success) return null
    const city = result.data
    if (city.id !== id || city.name !== item.name || city.gatheredOn !== item.gatheredOn || city.places.length !== item.placeCount) return null
    return city
  } catch {
    return null
  }
}
