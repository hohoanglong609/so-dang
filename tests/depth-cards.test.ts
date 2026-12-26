// Thẻ của hai tab "Chiều sâu" và "Góc máy" trong thư viện.
import { readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DEPTH_CARDS } from '../src/core/depth-cards'
import { depthExample } from '../src/core/illustration'
import { depthScene } from '../src/data/sample-scene'
import { shootLesson, type OverviewPhoto } from '../src/ve'

const photo: OverviewPhoto = { id: 'the', image: null as never, width: 1200, height: 1600, focal35: 24, horizon: 0.5, number: 0 },
  of = (group: string) => DEPTH_CARDS.filter((c) => c.group === group),
  taught = DEPTH_CARDS.flatMap((c) => (c.shot === undefined ? [] : [[c.title, c] as const])),
  pictures = DEPTH_CARDS.flatMap((c) => [c.good, c.bad]).filter((p) => p !== undefined)

it('đủ sáu cách tạo chiều sâu, tám góc máy, bốn kiểu nắng, không thẻ nào trùng mã', () => {
  expect(of('chieu_sau').map((c) => c.id).sort()).toEqual(['duong_dan', 'khung_trong_khung', 'nen_xa', 'phan_chieu', 'tach_nen', 'tien_canh'])
  expect([of('goc_may').length, of('anh_sang').length]).toEqual([8, 4])
  expect(new Set(DEPTH_CARDS.map((c) => c.id)).size).toBe(DEPTH_CARDS.length)
})
it('tách khỏi nền và kéo nền lại gần là hai cặp sai và đúng', () => {
  const pairs = DEPTH_CARDS.filter((c) => c.bad).map(({ id, bad, good }) => [id, bad, good])
  expect(pairs).toEqual([
    ['tach_nen', 'goc-may/sau-satnen.jpg', 'goc-may/sau-tachnen.jpg'],
    ['nen_xa', 'goc-may/ok-1x.jpg', 'goc-may/ok-3x.jpg'],
  ])
})
it('câu của thẻ kéo nền lại gần không trái với hình: trong hình đã duyệt người đứng chính giữa', () => {
  const { line } = DEPTH_CARDS.find((c) => c.id === 'nen_xa')!
  expect(line).toContain('đứng yên')
  expect(line).not.toContain('lệch')
})
it('ảnh nào Long đã duyệt cũng có mặt, y nguyên bản mẫu, dưới 120 KB', () => {
  for (const p of pictures) {
    expect(statSync(`public/${p}`).size, p).toBeLessThan(120_000)
    expect(readFileSync(`public/${p}`).equals(readFileSync(`mau/${p}`)), p).toBe(true)
  }
  expect(new Set(pictures).size).toBe(18)
})
it('mỗi thẻ một câu ngắn, câu cho người mẫu không nói trái phải', () => {
  for (const { title, line } of DEPTH_CARDS) {
    expect(line, title).toMatch(/^\p{Lu}[^.!?]+\.$/u)
    expect(line.length, title).toBeLessThanOrEqual(100)
    expect(line, title).not.toMatch(/trái|phải bên|bên phải/i)
  }
  for (const { line } of of('chieu_sau')) expect(line).toMatch(/^Người mẫu .+, người chụp /)
})
it('ngang gối và ngang hông: đọc thẻ nào cũng biết lúc nào dùng cái kia', () => {
  const line = (id: string) => DEPTH_CARDS.find((c) => c.id === id)!.line
  expect(line('ngang_goi')).toMatch(/^Chỉ dùng khi trên đầu có trời, mái, tán lá đẹp/)
  expect(line('ngang_hong')).toContain('trên đầu có gì đẹp mới xuống ngang gối')
})
it('thẻ chiều sâu nào cũng có bài mẫu, thẻ nắng thì không', () => {
  expect(of('chieu_sau').every((c) => c.shot !== undefined)).toBe(true)
  expect(of('anh_sang').some((c) => c.shot !== undefined)).toBe(false)
})
describe.each(taught)('bài mẫu của thẻ %s', (title, card) => {
  const { scene, spot } = depthExample(card.shot!),
    { title: name, steps, facts } = shootLesson(photo, spot)
  it('chạy đúng chỗ dạy cách đó, trên đúng tấm ảnh', () => {
    expect(scene).toBe(`den-${depthScene.shots[card.shot!]!.photo + 1}`)
    if (card.group === 'chieu_sau') {
      expect(facts.depth).toBe(card.id)
      expect(name).toBe(title)
    } else {
      expect([facts.depth, facts.cameraHeight, name]).toEqual([null, 'ngang_goi', 'Góc máy thấp'])
    }
  })
  it('câu trên thẻ nói cùng số zoom và độ cao máy với bài', () => {
    const said = steps.flatMap((s) => [...s.lines, s.note ?? '']).join(' ')
    for (const [zoom] of card.line.matchAll(/\d(,\d)?x( hoặc \dx)?/g)) expect(zoom.split(' hoặc ')).toContain(facts.zoom)
    for (const [height] of card.line.matchAll(/ngang \p{L}+/gu)) expect(said).toContain(height)
  })
})
