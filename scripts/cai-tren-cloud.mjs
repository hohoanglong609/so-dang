// Chạy lúc mở phiên Claude Code (khai trong .claude/settings.json).
// Trên laptop của Long thì thoát ngay. Trên cloud thì cài thư viện, vì mỗi phiên là một máy mới tinh.
// Những gì in ra đây được đưa cho Claude Code đọc.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

if (process.env.CLAUDE_CODE_REMOTE !== 'true') process.exit(0)

const root = new URL('../', import.meta.url),
  mark = new URL('node_modules/.da-cai', root),
  want = createHash('sha256').update(readFileSync(new URL('package-lock.json', root))).digest('hex')
let state = 'Thư viện đã có sẵn.'
if (!existsSync(mark) || readFileSync(mark, 'utf8') !== want) {
  try {
    execFileSync('npm', ['ci', '--no-audit', '--no-fund', '--loglevel=error'], { cwd: fileURLToPath(root), stdio: ['ignore', 'ignore', 'pipe'] })
    writeFileSync(mark, want)
    state = 'Đã cài thư viện xong.'
  } catch (e) {
    state = `Chưa cài được thư viện, chạy "npm ci" để xem lỗi. ${String(e.stderr ?? e.message).slice(0, 300)}`
  }
}
console.log(`Phiên này chạy trên cloud. ${state} Làm theo mục "Làm trên cloud" trong AGENTS.md: mỗi phiên một phiếu, commit rồi đẩy nhánh sau từng việc nhỏ. "npm run e2e" ở đây chỉ chạy Chrome có sẵn trong máy, WebKit chạy trên GitHub.`)
