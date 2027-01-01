import { cityVideosSchema, type CityVideos, type SpotVideo } from './types'

const files = import.meta.glob('./video-mau/*.json', { import: 'default' })

export async function cityVideos(cityId: string): Promise<CityVideos | null> {
  const load = files[`./video-mau/${cityId}.json`]
  if (!load) return null
  try {
    const parsed = cityVideosSchema.safeParse(await load())
    return parsed.success && parsed.data.cityId === cityId ? parsed.data : null
  } catch {
    return null
  }
}

export async function videosFor(recipeId: string, cityId = 'da-lat'): Promise<SpotVideo[]> {
  const city = await cityVideos(cityId)
  return city?.videos.filter(v => v.recipeId === recipeId) ?? []
}

export async function otherAngles(placeId: string, cityId = 'da-lat'): Promise<SpotVideo[]> {
  const city = await cityVideos(cityId)
  return city?.videos.filter(v => v.placeId === placeId && v.recipeId === null) ?? []
}
