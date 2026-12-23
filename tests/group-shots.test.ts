import { describe, expect, it } from 'vitest'
import { groupByPhoto } from '../src/core/group-shots'

describe('xếp chỗ theo tấm', () => {
  it('chỗ cùng tấm nằm liền nhau, tấm có chỗ đẹp nhất đứng trước, thứ tự trong tấm giữ nguyên', () => {
    const shots = [
      { id: 'a', photo: 1 },
      { id: 'b', photo: 0 },
      { id: 'c', photo: 1 },
      { id: 'd', photo: 2 },
      { id: 'e', photo: 0 },
    ]
    expect(groupByPhoto(shots).map((s) => s.id)).toEqual(['a', 'c', 'b', 'e', 'd'])
    expect(shots.map((s) => s.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })
  it('đã liền nhau thì giữ nguyên', () => {
    const shots = [{ photo: 0 }, { photo: 0 }, { photo: 1 }]
    expect(groupByPhoto(shots)).toEqual(shots)
    expect(groupByPhoto([])).toEqual([])
  })
})
