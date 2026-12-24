// Google giả cho các bài thử có hỏi AI: mọi lời gọi được trả lời ngay trong trình duyệt, không có gì ra ngoài.
import { readFileSync } from 'node:fs'
import type { Page, Route } from '@playwright/test'

export const KEY = 'khoa-gia+e2e/123'
export const ANSWER = readFileSync('mau/ket-qua-ai-mau.json', 'utf8')
// Đưa ảnh qua bộ nhớ: WebKit của Playwright trên Windows đọc file từ ổ đĩa lúc được lúc không
export const PHOTOS = [1, 2, 3].map((n) => ({ name: `pho-${n}.jpg`, mimeType: 'image/jpeg', buffer: readFileSync(`public/canh-mau/pho-${n}.jpg`) }))
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }

/** Trả lời giả của Google. Trả về các lần gọi thật sự, không tính câu hỏi thăm trước (OPTIONS) */
export const google = async (page: Page, reply: (r: Route, n: number) => Promise<void> | void) => {
  const calls: { url: string; body: any }[] = []
  await page.route(/googleapis\.com/, async (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS })
    calls.push({ url: r.request().url(), body: r.request().postDataJSON() })
    await reply(r, calls.length)
  })
  return calls
}
export const json = (r: Route, status: number, body: unknown) => r.fulfill({ status, headers: CORS, contentType: 'application/json', body: JSON.stringify(body) })
/** Model trả lời xong, nội dung là text */
export const spoken = (text: string) => ({ id: 'i', object: 'interaction', status: 'completed', model: 'gemini-4-hydrogen', created: '2026-12-23T00:00:00Z', updated: '2026-12-23T00:00:00Z', steps: [{ type: 'model_output', content: [{ type: 'text', text }] }] })
export const says = (r: Route, text: string) => json(r, 200, spoken(text))
export const done = (r: Route) => says(r, ANSWER)
export const quota = (r: Route) => json(r, 429, { error: { code: 'rate_limit_exceeded', message: 'Resource has been exhausted' } })
export const badKey = (r: Route) => json(r, 400, { error: { code: 'invalid_request', message: `API key not valid: ${encodeURIComponent(KEY)}` } })
