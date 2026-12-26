import { expect, it } from 'vitest'
import { poses } from '../src/ve'
import { footingOf, measure } from '../src/ve/footing'
import { layDang } from '../src/ve/may/hinh.js'

it('số đo chân có sẵn khớp với hình 3D của cả bộ dáng', async () => {
  // Đổi khung xương trong bộ máy thì bài này đỏ: chạy "npx vitest run tests/footing.test.ts -u" để đo lại
  const lines = poses.map((p) => `  "${p.id}": ${JSON.stringify(measure(p.id))}`)
  await expect(`{\n${lines.join(',\n')}\n}\n`).toMatchFileSnapshot('../src/ve/footings.json')
})
it('lật người thì trái thành phải, đúng như hình 3D lật', () => {
  const id = 'ngoi-bac-thang-chong-cam',
    xs = (layDang(id, true) as { nguoi: { L: { P: ArrayLike<number> }[] }[] }).nguoi[0]!.L.flatMap(({ P }) => Array.from({ length: P.length / 3 }, (_, i) => P[i * 3]!)),
    [one] = footingOf(id, true)
  expect(one!.middle).toBeCloseTo((Math.min(...xs) + Math.max(...xs)) / 2, 3)
  expect(Math.abs(one!.middle)).toBeGreaterThan(0.02)
})
