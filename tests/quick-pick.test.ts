// Chọn nhanh: ba câu hỏi, 3 dáng, "Đổi 3 dáng khác". SPEC mục 7.
import { describe, expect, it } from 'vitest'
import { pickPoses } from '../src/core/pick'
import { answer, askAgain, QUESTIONS, readPick, showNext, shownNow } from '../src/core/quick-pick'
import type { PoseState } from '../src/data/types'
import { poseById, poses, type People } from '../src/ve'

const NOW = Date.parse('2026-12-24T09:00:00Z')
const url = (q: string) => new URLSearchParams(q)
const next = (people: People, seen: string[], states: PoseState[] = [], list = poses) => showNext(list, { people }, states, NOW, seen)

describe('ba câu hỏi', () => {
  it('câu chữ và lựa chọn đúng SPEC, đúng thứ tự', () => {
    expect(QUESTIONS.map((q) => [q.ask, q.options.map(([, name]) => name)])).toEqual([
      ['Đang ở đâu?', ['Quán cà phê', 'Đường phố', 'Thiên nhiên', 'Biển', 'Công trình đẹp', 'Trong nhà']],
      ['Có gì để dựa vào?', ['Ghế', 'Tường', 'Bậc thềm', 'Cửa sổ', 'Lan can', 'Lối đi', 'Không có gì']],
      ['Mấy người?', ['1 người', '2 người', '3 người']],
    ])
  })
  it('chạm là qua câu sau, đủ ba câu thì hết hỏi', () => {
    let at = url('')
    const asked: (string | undefined)[] = []
    for (const value of ['bien', 'lan_can', '2']) {
      const { question } = readPick(at)
      asked.push(question?.ask)
      at = answer(at, question!, value)
    }
    expect(asked).toEqual(['Đang ở đâu?', 'Có gì để dựa vào?', 'Mấy người?'])
    expect(readPick(at)).toMatchObject({ question: null, query: { place: 'bien', prop: 'lan_can', people: 2 } })
  })
  it('bỏ qua cả ba câu thì gợi ý cho một người, không theo nơi chốn hay đồ dựa nào', () => {
    let at = url('')
    for (let i = 0; i < 3; i++) at = answer(at, readPick(at).question!, null)
    expect(readPick(at)).toEqual({ question: null, query: { people: 1 }, seen: [] })
  })
  it('bỏ qua một câu không phải là chọn "Không có gì"', () => {
    const { query } = readPick(url('noi=cafe&dua=bo-qua&nguoi=1'))
    expect(query).toEqual({ place: 'cafe', people: 1 })
    expect(readPick(url('noi=cafe&dua=khong&nguoi=1')).query).toEqual({ place: 'cafe', prop: 'khong', people: 1 })
  })
  it('đường dẫn ghi bậy thì hỏi lại câu đó', () => {
    expect(readPick(url('noi=sao_hoa&dua=ghe&nguoi=1')).question?.ask).toBe('Đang ở đâu?')
    expect(readPick(url('noi=toString')).question?.ask).toBe('Đang ở đâu?')
    expect(readPick(url('noi=bien&dua=ghe&nguoi=4')).question?.ask).toBe('Mấy người?')
  })
  it('trả lời lại một câu thì bỏ các dáng đã ra trước đó', () => {
    const at = answer(url('noi=bien&dua=ghe&dang=gio-thoi-toc'), QUESTIONS[2]!, '1')
    expect(at.get('dang')).toBeNull()
  })
  it('lùi một câu: bỏ câu trả lời gần nhất cùng các dáng đã ra, câu đầu thì không còn gì để lùi', () => {
    const back = (q: string) => askAgain(url(q))?.toString()
    expect(back('noi=bien&dua=ghe&nguoi=2&dang=hai-nguoi-tua-lung')).toBe('noi=bien&dua=ghe')
    expect(back('noi=bien&dua=ghe')).toBe('noi=bien')
    expect(back('noi=bo-qua')).toBe('')
    expect(askAgain(url(''))).toBeNull()
    expect(askAgain(url('nguoi=2'))).toBeNull()
  })
  it('chỉ nhận dáng có thật và đúng số người trong đường dẫn', () => {
    expect(readPick(url('noi=bien&dua=ghe&nguoi=1&dang=gio-thoi-toc,xyz,ba-nguoi-chum-dau,nhin-qua-vai')).seen).toEqual(['gio-thoi-toc', 'nhin-qua-vai'])
  })
})

describe('ra 3 dáng, đổi 3 dáng khác', () => {
  it('lần đầu đúng ba dáng của phần gợi ý không cần AI', () => {
    const q = { people: 1, place: 'cafe', prop: 'ghe' } as const
    expect(shownNow(showNext(poses, q, [], NOW, []))).toEqual(pickPoses(poses, q, [], NOW).map((p) => p.id))
  })
  it('mỗi lần đổi là ba dáng chưa thấy, tới khi hết bộ 21 dáng một người', () => {
    let seen: string[] = []
    const all: string[] = []
    for (let i = 0; i < 7; i++) {
      seen = next(1, seen)
      all.push(...shownNow(seen))
    }
    expect(all).toHaveLength(21)
    expect(new Set(all).size).toBe(21)
    for (const id of all) expect(poseById(id)!.people).toBe(1)
  })
  it('hết dáng mới thì quay vòng, không bao giờ trống, không lặp lại y nguyên ba dáng đang thấy', () => {
    for (const people of [1, 2, 3] as const) {
      let seen = next(people, [])
      for (let i = 0; i < 20; i++) {
        const before = shownNow(seen)
        seen = next(people, seen)
        const now = shownNow(seen)
        expect(new Set(now).size, `${people} người, lần ${i}`).toBe(3)
        expect(now.filter((id) => !before.includes(id)).length, `${people} người, lần ${i}`).toBeGreaterThanOrEqual(2)
      }
    }
  })
  it('danh sách đã xem không dài mãi', () => {
    let seen: string[] = []
    for (let i = 0; i < 40; i++) seen = next(1, seen)
    expect(seen.length).toBeLessThanOrEqual(21)
  })
  it('bộ dáng còn ít hơn ba thì ra đúng chừng đó', () => {
    const two = poses.filter((p) => p.people === 1).slice(0, 2)
    let seen = next(1, [], [], two)
    expect(shownNow(seen)).toHaveLength(2)
    seen = next(1, seen, [], two)
    expect([...shownNow(seen)].sort()).toEqual(two.map((p) => p.id).sort())
  })
  it('dáng yêu thích lên trước khi bằng điểm', () => {
    const states: PoseState[] = [{ poseId: 'nhin-qua-vai', favorite: true, updatedAt: '2026-12-24T00:00:00Z' }]
    expect(shownNow(next(1, [], states))).toContain('nhin-qua-vai')
    expect(shownNow(next(1, []))).not.toContain('nhin-qua-vai')
  })
})
