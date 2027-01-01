import { readFileSync, readdirSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { DEPTH_CARDS } from '../src/core/depth-cards'
import type { City } from '../src/data/types'
import { compositions, poseById, poses } from '../src/ve'

const source = readFileSync('tai-lieu/cong-thuc-da-lat.md', 'utf8')
const read = (name: string) => JSON.parse(readFileSync(`mau/dia-diem/${name}.json`, 'utf8'))
const dalat = (): City => read('da-lat')

it('hai thư mục chỉ có cùng hai file JSON, giống nhau từng byte', () => {
  const files = ['da-lat.json', 'index.json']
  for (const dir of ['mau', 'src/data']) expect(readdirSync(`${dir}/dia-diem`).sort()).toEqual(files)
  for (const file of files) {
    expect(readFileSync(`mau/dia-diem/${file}`).equals(readFileSync(`src/data/dia-diem/${file}`))).toBe(true)
  }
})

it('danh sách và thành phố qua Zod nguyên vẹn, số điểm khớp', async () => {
  const { cities, loadCity, citySchema, cityIndexSchema } = await import('../src/data/places')
  const city = dalat()
  const index = read('index')
  expect(cityIndexSchema.parse(index)).toEqual(index)
  expect(cities()).toEqual(index)
  expect(index).toEqual([{ id: 'da-lat', name: 'Đà Lạt', placeCount: city.places.length, gatheredOn: city.gatheredOn }])
  expect(citySchema.parse(city)).toEqual(city)
  expect(await loadCity('da-lat')).toEqual(city)
})

it('29 điểm theo bảng ưu tiên, 74 công thức, không trùng mã', () => {
  const { places } = dalat()
  expect(places).toHaveLength(29)
  expect(places.map(p => p.order)).toEqual(Array.from(source.matchAll(/^\| (\d+) \|/gm), m => Number(m[1])))
  expect(places.map(p => p.recipes[0]!.id)).toEqual(
    [1, 2, 3, 4, 8, 10, 5, 9, 6, 7, 13, 12, 11, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30]
      .map(n => `DL-${n}.1`),
  )
  expect(new Set(places.map(p => p.id)).size).toBe(29)
  const ids = places.flatMap(p => p.recipes.map(r => r.id))
  expect(ids).toHaveLength(74)
  expect(new Set(ids).size).toBe(74)
  expect(JSON.stringify([read('index'), places, dalat().unverified])).not.toMatch(/Nguyệt Anh|Cối Xay Gió/i)
})

it('mỗi điểm có 2 đến 4 công thức, đúng một bài cho người mới và một bài khó theo bản gốc', () => {
  for (const { name, recipes } of dalat().places) {
    expect(recipes.length, name).toBeGreaterThanOrEqual(2)
    expect(recipes.length, name).toBeLessThanOrEqual(4)
    for (const [level, label] of [['moi', 'Cho người mới'], ['kho', 'Khó hơn']] as const) {
      const matches = recipes.filter(r => r.level === level)
      expect(matches, name).toHaveLength(1)
      expect(source).toContain(`- ${label}: ${matches[0]!.id} `)
    }
  }
})

it('dáng đúng thứ tự trong dòng Dáng, bố cục và thẻ chiều sâu có trong app', () => {
  const poseIds = poses.map(p => p.id)
  expect(poseIds).toHaveLength(32)
  const depthIds = DEPTH_CARDS.filter(c => c.group === 'chieu_sau').map(c => c.id)
  const empty: string[] = []
  for (const r of dalat().places.flatMap(p => p.recipes)) {
    const line = source.split(`### ${r.id} `)[1]!.split('\n')[1]!
    expect(r.poses, r.id).toEqual(line.match(/[a-z]+(?:-[a-z]+)+/g) ?? [])
    if (!r.poses.length) empty.push(r.id)
    for (const id of r.poses) expect(poseIds, r.id).toContain(id)
    expect(compositions.map(c => c.id), r.id).toContain(r.composition)
    if (r.depth !== null && r.depth !== 'nen_cao') expect(depthIds, r.id).toContain(r.depth)
  }
  expect(empty).toEqual(['DL-20.1', 'DL-24.2'])
})

it('chữ hiển thị không lộ mã dáng', () => {
  const text = JSON.stringify(dalat(), (key, value) =>
    ['id', 'poses', 'url'].includes(key) ? undefined : value,
  )
  const leaked = poses.filter(p => text.includes(p.id)).map(p => p.id)
  expect(leaked).toEqual([])
})

it('vé và lưu ý viết hoa chữ đầu, giữ nguyên địa chỉ mở đầu bằng số', () => {
  for (const { name, ticket, note } of dalat().places) {
    if (ticket) expect.soft(ticket, name).toMatch(/^[\p{Lu}0-9]/u)
    if (note) expect.soft(note, name).toMatch(/^\p{Lu}/u)
  }
})

it('giữ nguyên tên, hướng dẫn, trang dẫn và ngày bài', () => {
  for (const p of dalat().places) {
    const number = p.recipes[0]!.id.slice(3).split('.')[0]
    expect(source).toContain(`## ${number}. ${p.name}\n`)
    for (const s of p.sources) expect(source).toContain(`| ${s.name} | ${s.url} | ${s.date} |`)
    for (const r of p.recipes) {
      const block = source.split(`### ${r.id} `)[1]!.split('\n\n')[0]!
        .replace('(nhin-qua-vai)', `(${poseById('nhin-qua-vai')!.title})`)
      expect(block.startsWith(r.title + ' (')).toBe(true)
      for (const line of [`Chỗ đứng: ${r.stand}`, `Chỗ đặt máy: ${r.camera}`, `Hướng nhìn: ${r.look}`,
        `Chuyển động: ${r.move}`, `Lỗi hay gặp: ${r.mistakes}`]) {
        expect(block.split('\n'), r.id).toContain('- ' + line)
      }
    }
  }
})

it('lấy cách đầu, phân biệt mô tả nền, máy sát mặt nước và ngang vai người ngồi', () => {
  const recipes = dalat().places.flatMap(p => p.recipes)
  const byId = (id: string) => recipes.find(r => r.id === id)
  expect(byId('DL-1.4')).toMatchObject({ zoom: '3x', depth: 'nen_xa', height: 'ngang_hong' })
  expect(byId('DL-2.1')).toMatchObject({ height: 'ngang_goi', depth: 'phan_chieu' })
  expect(byId('DL-10.1')).toMatchObject({ scene: 'den-1', composition: 'toan_than', depth: 'nen_xa' })
  expect(byId('DL-13.1')).toMatchObject({ scene: 'quan' })
  expect(byId('DL-16.2')).toMatchObject({ depth: null, height: 'ngang_nguc' })
  expect(byId('DL-30.1')).toMatchObject({ height: 'ngang_nguc', scene: 'pho' })
})

it('mùa hoa, cỏ và lưu ý chưa xác minh của dốc', () => {
  const { places } = dalat()
  const spot = (n: number) => places.find(p => p.recipes[0]!.id === `DL-${n}.1`)
  expect(spot(11)?.season?.months).toEqual([11, 12])
  expect(spot(16)?.season?.months).toEqual([1, 2])
  expect(spot(8)?.unverified?.join(' ')).toContain('ba công thức dưới đây viết theo dốc cũ')
})

it('không có thành phố thì trả null', async () => {
  const { loadCity } = await import('../src/data/places')
  expect(await loadCity('khong-co')).toBeNull()
})

it('dữ liệu sai khuôn thì trả null', async () => {
  const city = dalat()
  city.places[0]!.recipes.length = 1
  vi.doMock('../src/data/dia-diem/da-lat.json', () => ({ default: city }))
  try {
    const { loadCity } = await import('../src/data/places')
    expect(await loadCity('da-lat')).toBeNull()
  } finally {
    vi.doUnmock('../src/data/dia-diem/da-lat.json')
  }
})
