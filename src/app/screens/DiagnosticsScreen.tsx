// Kiểm tra máy (SPEC mục 10): thử trước khi đi, và gom những gì cần biết khi app hỏng thành một báo cáo để chép ra.
// Long dùng Windows, không soi được lỗi Safari từ máy tính, nên app phải tự nói.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { failWhat, type FailReason } from '../../ai/analyze'
import { pingAi } from '../../ai/ping'
import { usageToday } from '../../ai/quota'
import { iosVersion, isIphoneSafari } from '../../core/device'
import { askToKeep } from '../../data/keep'
import { loadSettings } from '../../data/settings'
import { BackButton } from '../../ui/BackButton'
import { copyText } from '../../ui/copy-text'
import { hasRoom, opensOffline, timeOneFigure, tryCamera, usedBytes, type CameraResult } from '../device-checks'
import { deviceReport, when } from '../device-report'
import { recentErrors, recordError } from '../errors'
import { isInstalled } from '../install'
import { appVersion } from '../version'

/** ok: được. no: chưa được. unknown: máy không cho biết */
interface Check {
  state: 'wait' | 'ok' | 'no' | 'unknown'
  text: string
  todo?: string
}
const ROOM = 200_000_000
const TRY_PAGES = [
  ['/canh/mau?cho=1&hinh=canh', 'Xem thử với cảnh mẫu'],
  ['/canh/mau-sau?cho=1&hinh=chup', 'Góc máy, nắng và chiều sâu'],
  ['/thu/ai', 'Chấm thử AI'],
  ['/thu/chinh', 'Thử chỉnh ngay trên hình'],
  ['/thu/ve', 'Xem từng dáng, từng bước'],
] as const
const WAITING: readonly Check[] = ['Đang hỏi thử AI.', 'Đang xem app đã tải đủ để mở khi mất mạng.', 'Đang đo chỗ trống.'].map((text) => ({ state: 'wait', text }))
const AI_NEXT: Record<FailReason, string> = {
  no_key: 'Vào Cài đặt, dán khóa vào ô Khóa AI.',
  bad_key: 'Đợi một phút rồi bấm kiểm tra lại. Vẫn vậy thì chép lại khóa từ AI Studio.',
  quota: 'Đợi chừng 10 phút rồi bấm kiểm tra lại.',
  timeout: 'Ra chỗ sóng mạnh hơn rồi bấm kiểm tra lại.',
  network: 'Có mạng rồi thì bấm kiểm tra lại.',
  bad_result: 'Bấm kiểm tra lại.',
  cancelled: 'Bấm kiểm tra lại.',
}
type Offline = Awaited<ReturnType<typeof opensOffline>>
const OFFLINE: Record<Offline, { short: string; check: Check }> = {
  yes: { short: 'Được', check: { state: 'ok', text: 'App mở được khi mất mạng.' } },
  loading: { short: 'Đang tải', check: { state: 'no', text: 'App chưa tải xong để mở khi mất mạng.', todo: 'Ở chỗ có mạng, để app mở thêm một phút rồi bấm kiểm tra lại.' } },
  no: { short: 'Chưa được', check: { state: 'no', text: 'App chưa mở được khi mất mạng.', todo: 'Ở chỗ có mạng, tắt hẳn app rồi mở lại, đợi một phút, bấm kiểm tra lại.' } },
}
const roomCheck = (room: boolean | null): Check =>
  room
    ? { state: 'ok', text: 'Máy còn trên 200 MB trống.' }
    : room === false
      ? { state: 'no', text: 'Máy còn dưới 200 MB trống.', todo: 'Vào Cài đặt của iPhone, Cài đặt chung, Dung lượng iPhone để xóa bớt.' }
      : { state: 'unknown', text: 'Không đo được chỗ trống.', todo: 'Xem ở Cài đặt của iPhone, Cài đặt chung, Dung lượng iPhone.' }
async function aiCheck(signal: AbortSignal): Promise<Check> {
  const r = await pingAi(loadSettings().aiKey, signal, { onFail: (detail) => recordError(detail, 'Hỏi thử khóa AI') })
  return r.ok ? { state: 'ok', text: 'Khóa AI trả lời được.' } : { state: 'no', text: failWhat(r.reason), todo: AI_NEXT[r.reason] }
}

const number = (v: number, digits: number) => v.toLocaleString('vi-VN', { maximumFractionDigits: digits })
function cameraText(r: CameraResult): string {
  if (r.ok) return 'Camera chạy trong app được đủ 5 giây.'
  switch (r.how) {
    case 'ended':
      return `Camera tự tắt sau ${number(r.seconds, 1)} giây.`
    case 'dark':
      return r.seconds ? `Có hình ${number(r.seconds, 1)} giây rồi tối đen.` : 'Hình tối đen từ đầu. Nhấc máy lên khỏi mặt bàn rồi thử lại.'
    case 'frozen':
      return `Hình chạy ${number(r.seconds, 1)} giây rồi đứng yên.`
    case 'nothing':
      return 'Camera mở được mà không lên hình.'
    case 'refused':
      return 'App chưa được dùng camera. Tắt hẳn app rồi mở lại, bấm thử lần nữa, máy hỏi thì bấm Cho phép.'
    case 'missing':
      return 'Máy này không có camera.'
    case 'busy':
      return 'App khác đang giữ camera. Đóng app đó rồi thử lại.'
    case 'unsupported':
      return 'Trình duyệt này không mở được camera trong trang.'
    case 'failed':
      return 'Không mở được camera.'
  }
}

/** Mở camera ngay khi hiện ra, thử xong thì báo rồi được gỡ đi. Rời màn giữa chừng thì tắt camera */
function CameraTest({ onDone }: { onDone: (r: CameraResult) => void }) {
  const video = useRef<HTMLVideoElement>(null),
    done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    const off = new AbortController()
    void tryCamera(video.current!, off.signal).then((r) => r && !off.signal.aborted && done.current(r))
    return () => off.abort()
  }, [])
  return (
    <div className="compare" style={{ aspectRatio: '4/3', marginTop: 8 }}>
      <video ref={video} playsInline muted />
    </div>
  )
}

export function DiagnosticsScreen() {
  const navigate = useNavigate(),
    [checks, setChecks] = useState<readonly Check[] | null>(null),
    [offline, setOffline] = useState<Offline | null>(null),
    [used, setUsed] = useState<number | null>(null),
    /** undefined: đang hỏi máy */
    [kept, setKept] = useState<boolean | null>(),
    [figure, setFigure] = useState<number | null>(null),
    [camera, setCamera] = useState<CameraResult | 'live' | null>(null),
    /** true: đã chép. Chữ: máy không cho chép, hiện báo cáo ra */
    [copied, setCopied] = useState<true | string | null>(null),
    jobs = useRef(new AbortController())
  // Màn thấp thì phải kéo Cài đặt xuống mới bấm được vào đây, mà nút chính của màn này nằm trên cùng
  useLayoutEffect(() => void scrollTo(0, 0), [])
  // Kết quả đổi thì bản đã chép là bản cũ
  useEffect(() => setCopied(null), [checks, offline, used, kept, figure, camera])
  useEffect(() => {
    const { signal } = (jobs.current = new AbortController()),
      keep =
        <T,>(set: (v: T) => void) =>
        (v: T) =>
          signal.aborted || set(v)
    void opensOffline().then(keep(setOffline))
    void usedBytes().then(keep(setUsed))
    void askToKeep().then(keep(setKept))
    // Dựng một dáng làm màn đứng 0,1 đến 0,4 giây: để màn hiện ra trước đã
    const t = setTimeout(() => setFigure(timeOneFigure()), 300)
    return () => {
      clearTimeout(t)
      jobs.current.abort()
    }
  }, [])

  const check = () => {
    const { signal } = jobs.current,
      put = (at: number, c: Check) => signal.aborted || setChecks((all) => all!.map((old, i) => (i === at ? c : old)))
    setChecks(WAITING)
    void aiCheck(signal).then((c) => put(0, c))
    void opensOffline().then((v) => {
      put(1, OFFLINE[v].check)
      if (!signal.aborted) setOffline(v)
    })
    void hasRoom(ROOM, signal).then((v) => put(2, roomCheck(v)))
  }

  const agent = navigator.userAgent,
    // Safari 27 có :heading, Safari 26 có anchor-name (webkit.org/blog/18661, webkit.org/blog/17333)
    engine = CSS.supports('selector(:heading)') ? 27 : CSS.supports('anchor-name', '--a') ? 26 : 0,
    errors = recentErrors(),
    cameraSays = camera && camera !== 'live' ? cameraText(camera) : null,
    rows: [string, string][] = [
      ['Phiên bản app', appVersion()],
      ['Phiên bản iOS', iosVersion(agent, engine) ?? 'Không phải iPhone'],
      ['Đang mở từ', isInstalled() ? 'Màn hình chính' : isIphoneSafari(agent) ? 'Safari' : 'Trình duyệt khác'],
      ['Mở khi mất mạng', offline ? OFFLINE[offline].short : 'Đang xem'],
      ['Dung lượng đã dùng', used === null ? 'Không đo được' : `${number(used / 1e6, 0)} MB`],
      ['Giữ dữ liệu lâu dài', kept === undefined ? 'Đang xem' : kept === null ? 'Máy không cho biết' : kept ? 'Có' : 'Chưa, cài app lên màn hình chính rồi mở lại'],
      ['Dựng một dáng', figure === null ? 'Chưa đo được' : `${number(figure / 1000, 2)} giây`],
    ]
  const copy = async () => {
    const { aiKey, aiModel } = loadSettings(),
      report = deviceReport(
        [
          ...rows,
          ['Kiểm tra trước khi đi', checks ? checks.map((c) => c.text).join(' ') : 'Chưa bấm'],
          ['Khóa AI', aiKey ? `Đã dán, model ${aiModel}` : 'Chưa có'],
          ['Hôm nay hỏi AI', `${usageToday().calls} lần`],
          ['Camera trong app', cameraSays ? `${cameraSays}${camera && camera !== 'live' && 'detail' in camera && camera.detail ? ` (${camera.detail})` : ''}` : 'Chưa thử'],
          ['Màn hình', `${innerWidth} x ${innerHeight}, ${devicePixelRatio}x`],
          ['Trình duyệt', agent],
        ],
        errors,
      )
    setCopied((await copyText(report)) || report)
  }
  return (
    <main className="screen" style={{ paddingBottom: 'calc(var(--bottom) + 24px)' }}>
      <BackButton onClick={() => navigate('/cai-dat')}>Cài đặt</BackButton>
      <h1>Kiểm tra máy</h1>
      <button className="btn main big" style={{ marginTop: 14 }} disabled={checks?.some((c) => c.state === 'wait')} onClick={check}>
        Kiểm tra trước khi đi
      </button>
      {checks && (
        <ul className="checks" aria-live="polite">
          {checks.map(({ state, text, todo }, i) => (
            <li key={i} data-state={state}>
              <p>{text}</p>
              {todo && <p className="small">{todo}</p>}
            </li>
          ))}
        </ul>
      )}

      <h3 style={{ marginTop: 26 }}>Máy này</h3>
      <dl className="facts" style={{ marginTop: 6 }}>
        {rows.map(([name, text]) => (
          <div key={name} style={{ display: 'contents' }}>
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>

      <h3 style={{ marginTop: 26 }}>Camera trong app</h3>
      <p className="small">Chụp ảnh vẫn dùng app Camera của iPhone. Phần này chỉ thử xem camera chạy trong app được bao lâu.</p>
      {camera === 'live' && <CameraTest onDone={setCamera} />}
      {cameraSays && (
        <p role="status" style={{ marginTop: 8, fontWeight: 500 }}>
          {cameraSays}
        </p>
      )}
      <button className="btn" style={{ marginTop: 8 }} disabled={camera === 'live'} onClick={() => setCamera('live')}>
        Thử camera 5 giây
      </button>

      <h3 style={{ marginTop: 26 }}>20 lỗi gần nhất</h3>
      {errors.length ? (
        <ul className="log">
          {errors.map((e, i) => (
            <li key={i}>
              {e.message}
              <p className="small">
                {when(e.at)}, {e.where}
                {e.times && `, ${e.times} lần`}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p>Chưa có lỗi nào.</p>
      )}

      <button className="btn big" style={{ marginTop: 26 }} onClick={() => void copy()}>
        Chép báo cáo
      </button>
      {/* Chừa sẵn một dòng: kéo tới cuối trang rồi bấm thì câu báo hiện trọn trong tầm mắt */}
      <p role="status" style={{ marginTop: 8, minHeight: '1lh' }}>
        {copied === true ? 'Đã chép báo cáo.' : copied && 'Máy không cho chép tự động. Chạm vào ô dưới, chọn tất cả rồi chép.'}
      </p>
      {typeof copied === 'string' && <textarea className="field" style={{ marginTop: 8 }} rows={8} readOnly value={copied} aria-label="Báo cáo" />}

      <h3 style={{ marginTop: 18 }}>Trang thử</h3>
      {TRY_PAGES.map(([to, name]) => (
        <Link key={to} className="link" to={to}>
          {name}
        </Link>
      ))}
      {/* Thư mục mau/ không lên trang web, chỉ mở được trên laptop */}
      {import.meta.env.DEV && (
        <a className="link" href="/mau/trang-mau/index.html">
          Trang mẫu đã duyệt
        </a>
      )}
    </main>
  )
}
