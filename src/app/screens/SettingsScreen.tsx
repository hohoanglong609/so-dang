// Cài đặt (SPEC mục 10). Đổi là lưu ngay.
import { useEffect, useReducer, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AUTO, MODEL_WORDS, MODELS } from '../../ai/models'
import { usageToday } from '../../ai/quota'
import { exportBackup, importBackup } from '../../data/backup'
import { loadSettings, saveSettings, type Settings } from '../../data/settings'
import { Pick } from '../../ui/Pick'
import { TabBar } from '../../ui/TabBar'
import { stopAll } from '../asking'
import { canInstall } from '../install'
import { appVersion } from '../version'

const PLAY = [
    ['co', 'Có'],
    ['khong', 'Không'],
  ] as const,
  CLOCK = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' })

export function SettingsScreen() {
  const navigate = useNavigate(),
    [settings, setSettings] = useState(loadSettings),
    [unsaved, setUnsaved] = useState(false),
    [asking, setAsking] = useState(false),
    [, refresh] = useReducer((n: number) => n + 1, 0)
  // iPhone giữ app nằm chờ qua ngày: mở lại thì đếm lại số lần hỏi AI
  useEffect(() => {
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])
  const save = (patch: Partial<Settings>) => {
      setUnsaved(!saveSettings(patch))
      const now = loadSettings()
      setSettings(now)
      if (!now.aiKey) stopAll()
    },
    { calls, resetAt } = usageToday()
  return (
    <main className="screen">
      <h1>Cài đặt</h1>
      <div className="head" style={{ marginTop: 12, minHeight: 44 }}>
        <h3>
          <label htmlFor="khoa-ai">Khóa AI</label>
        </h3>
        {settings.aiKey && !asking && (
          <button className="link" onClick={() => setAsking(true)}>
            Xóa khóa
          </button>
        )}
      </div>
      {!settings.aiKey && (
        <>
          <p>Cần khóa AI để app xem ảnh. Lấy khóa ở đâu?</p>
          <p className="small" style={{ marginBottom: 8 }}>
            Vào aistudio.google.com bằng tài khoản Google, mở API Keys, bấm Create API key, chép khóa rồi dán vào ô dưới đây.
          </p>
        </>
      )}
      <input
        id="khoa-ai"
        className="field"
        type="password"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder="Dán khóa vào đây"
        value={settings.aiKey}
        onChange={(e) => save({ aiKey: e.target.value })}
      />
      {asking && (
        <div style={{ marginTop: 10 }}>
          <p>Xóa khóa AI khỏi máy này?</p>
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn" onClick={() => setAsking(false)}>
              Giữ lại
            </button>
            <button
              className="btn main"
              onClick={() => {
                save({ aiKey: '' })
                setAsking(false)
              }}
            >
              Xóa khóa
            </button>
          </div>
        </div>
      )}
      <p className="small" style={{ marginTop: 6 }}>
        {calls ? `Hôm nay đã hỏi AI ${calls} lần.` : 'Hôm nay chưa hỏi AI lần nào.'} Google đếm lại lúc {CLOCK.format(resetAt)}.
      </p>
      <p className="small">Khóa chỉ nằm trong máy này, dán một lần là nhớ.</p>
      {unsaved && (
        <p className="warn" role="alert" style={{ marginTop: 6 }}>
          Chưa lưu được thay đổi vừa rồi. Máy có thể đã hết chỗ trống, xóa bớt rồi làm lại.
        </p>
      )}

      <label style={{ marginTop: 20 }}>
        <h3>Model</h3>
        <select className="field" style={{ marginTop: 6, fontFamily: 'inherit' }} value={settings.aiModel} onChange={(e) => save({ aiModel: e.target.value })}>
          <option value={AUTO}>Tự chọn</option>
          {MODELS.map((m) => (
            <option key={m} value={m}>
              {MODEL_WORDS[m]}
            </option>
          ))}
        </select>
      </label>
      <p className="small" style={{ marginTop: 6 }}>
        {settings.aiModel === AUTO ? 'Model nào bận hay hết lượt thì app hỏi model khác.' : settings.aiModel}
      </p>

      <h3 style={{ margin: '20px 0 6px' }}>Tự chạy bài</h3>
      <Pick label="Tự chạy bài" options={PLAY} value={settings.autoPlay ? 'co' : 'khong'} onPick={(v) => save({ autoPlay: v === 'co' })} />
      <p className="small" style={{ marginTop: 6 }}>
        Chọn Không thì bài đứng yên ở bước đầu, bấm nút tròn mới chạy.
      </p>

      <BackupSection lastExportAt={settings.lastExportAt} save={save} />

      <button className="btn" style={{ marginTop: 24 }} onClick={() => navigate('/cai-dat/may')}>
        Kiểm tra máy
      </button>
      {canInstall() && (
        <button className="btn" style={{ marginTop: 8 }} onClick={() => navigate('/cai-app')}>
          Cách cài app
        </button>
      )}
      <p className="small" style={{ marginTop: 14 }}>
        Phiên bản {appVersion()}
      </p>
      <div className="grow" />
      <TabBar current="/cai-dat" />
    </main>
  )
}

const DATE = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })

function BackupSection({ lastExportAt, save }: { lastExportAt: string | undefined; save: (patch: Partial<Settings>) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const [message, setMessage] = useState('')
  const date = lastExportAt ? new Date(lastExportAt) : null

  async function prepare() {
    if (busy) return
    setBusy(true)
    setFiles([])
    setMessage('Đang chuẩn bị file sao lưu (0/0)')
    try {
      setFiles(await exportBackup((done, total) => setMessage(`Đang chuẩn bị file sao lưu (${done}/${total})`)))
      setMessage('')
    } catch {
      setMessage('Không xuất được file sao lưu.')
    } finally {
      setBusy(false)
    }
  }

  function saveFile(file: File) {
    const done = () => {
      save({ lastExportAt: new Date().toISOString() })
      setBusy(false)
    }
    const download = () => {
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = file.name
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 0)
      done()
    }
    const failed = (error: unknown) => {
      setBusy(false)
      if (error && typeof error === 'object' && 'name' in error && error.name === 'AbortError') return
      download()
    }
    // iPhone cần gọi chia sẻ ngay trong lần chạm vào nút lưu.
    setBusy(true)
    const files = [file]
    if (navigator.canShare?.({ files })) {
      navigator.share({ files }).then(done, failed)
    } else {
      download()
    }
  }

  async function restore(selected: File[]) {
    if (busy || !selected.length) return
    setBusy(true)
    // Sau khi nhập, bản vừa xuất có thể không còn đủ cảnh.
    setFiles([])
    setMessage('')
    let added = 0, updated = 0, kept = 0
    try {
      for (const file of selected) {
        const result = await importBackup(file)
        if (!result.ok) {
          setMessage(result.reason)
          return
        }
        added += result.added
        updated += result.updated
        kept += result.kept
      }
      setMessage(`Đã nhập: thêm ${added} cảnh, cập nhật ${updated} cảnh, giữ nguyên ${kept} cảnh.`)
    } catch {
      setMessage('Không nhập được file này.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 20 }}>
      <h3>Sao lưu</h3>
      <p>{date && Number.isFinite(date.getTime()) ? `Lần gần nhất: ${DATE.format(date)}` : 'Chưa sao lưu lần nào'}</p>
      <div className="row">
        <button className="btn" disabled={busy} onClick={prepare}>Xuất file sao lưu</button>
        <button className="btn" disabled={busy} onClick={() => input.current?.click()}>Nhập file sao lưu</button>
      </div>
      <input
        ref={input}
        hidden
        type="file"
        multiple
        accept=".zip,application/zip"
        disabled={busy}
        onChange={(event) => {
          const selected = Array.from(event.currentTarget.files ?? [])
          event.currentTarget.value = ''
          void restore(selected)
        }}
      />
      <p className="small">File có ảnh của bạn, cất ở nơi riêng tư. Khóa AI không nằm trong file.</p>
      {message && <p role="status">{message}</p>}
      {files.map((file, i) => (
        <button key={file.name} className="btn main" disabled={busy} onClick={() => saveFile(file)}>
          {files.length === 1 ? 'Lưu file' : `Lưu file ${i + 1}/${files.length}`}
        </button>
      ))}
    </section>
  )
}
