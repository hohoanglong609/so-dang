import { readFileSync, readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import type { City, Trip } from '../src/data/types'

const raw = readFileSync('src/data/trips/da-lat-6-7-1.json', 'utf8')
const trip = (): Trip => JSON.parse(raw)
const city = (): City => JSON.parse(readFileSync('src/data/dia-diem/da-lat.json', 'utf8'))

it('chỉ có một lịch, qua Zod nguyên vẹn và đọc được theo mã', async () => {
  const { trips, tripById, tripSchema } = await import('../src/data/trips')
  expect(readdirSync('src/data/trips')).toEqual(['da-lat-6-7-1.json'])
  expect(tripSchema.parse(trip())).toEqual(trip())
  expect(trips()).toEqual([trip()])
  expect(tripById('da-lat-6-7-1')).toEqual(trip())
  expect(tripById('khong-co')).toBeNull()
})

it('sáu chỗ theo lịch hai ngày, đủ số góc như bản lịch', () => {
  const { spots, days } = trip()
  expect(spots.map(s => s.angles.length)).toEqual([7, 6, 8, 7, 7, 8])
  expect(spots.map(s => s.day)).toEqual([1, 1, 1, 1, 2, 2])
  // Mỗi chỗ có dòng trong lịch, đúng ngày, theo thứ tự đi
  const first = spots.map(s => days[s.day - 1]!.rows.findIndex(r => r.spot === s.number))
  expect(first.every(i => i >= 0)).toBe(true)
  expect(days.map(d => d.rows.filter(r => r.spot && spots[r.spot - 1]!.day === days.indexOf(d) + 1).map(r => r.spot)))
    .toEqual([[1, 2, 3, 4], [5, 6]])
  expect(days[1]!.rows.map(r => r.time)).toContain('18:50')
  for (const s of spots) for (const a of s.angles) expect(a.lens, a.title).not.toBe('')
})

it('gắn vào điểm có sẵn của Đà Lạt, không thêm điểm mới', () => {
  const ids = new Set(city().places.map(p => p.id))
  const all = trip().spots.flatMap(s => s.places)
  expect(all.every(id => ids.has(id))).toBe(true)
  expect(trip().spots.map(s => s.places)).toEqual([
    ['doc-suong-nguyet-anh', 'ho-xuan-huong'],
    ['thac-datanla'],
    ['quan-ca-phe-san-may'],
    ['cho-dem-da-lat', 'goc-hongkong'],
    ['quan-ca-phe-san-may'],
    ['thien-vien-truc-lam', 'ho-tuyen-lam'],
  ])
})

it('điểm biết mình có trong lịch, chỗ nào', async () => {
  const { spotsAtPlace } = await import('../src/data/trips')
  expect(spotsAtPlace('quan-ca-phe-san-may').map(({ trip, spots }) => [trip.id, spots.map(s => s.number)]))
    .toEqual([['da-lat-6-7-1', [3, 5]]])
  expect(spotsAtPlace('ga-da-lat')).toEqual([])
})

it('không có đường dẫn, tài khoản hay giọng "em" của bản nháp, trừ phần nguồn của video mẫu', () => {
  const raw = JSON.stringify(trip(), (key, value) => key === 'videos' ? undefined : value)
  expect(raw).not.toMatch(/https?:|www\.|tiktok\.com|@[a-z0-9._]/i)
  expect(raw).not.toMatch(/\bem (gợi ý|chưa|tự|ước|suy)|\bAnh\b/)
  expect(raw).not.toMatch(/Nguyệt Anh/)
})

it('lịch hỏng khuôn thì không hiện', async () => {
  const { parseTrip } = await import('../src/data/trips')
  const broken = { ...trip(), spots: trip().spots.map(s => ({ ...s, number: 9 })) }
  expect(parseTrip(broken)).toBeNull()
  const lens = structuredClone(trip())
  lens.spots[0]!.angles[0]!.zoom = ['3x']
  expect(parseTrip(lens)).toBeNull()
})

it('đường tới lịch, tới một chỗ, và đếm đủ 43 góc', async () => {
  const { tripById, tripPath, angleCount } = await import('../src/data/trips')
  const trip = tripById('da-lat-6-7-1')!
  expect(tripPath(trip)).toBe('/lich/da-lat-6-7-1')
  expect(tripPath(trip, 3)).toBe('/lich/da-lat-6-7-1/cho-3')
  expect(angleCount(trip)).toBe(43)
})
