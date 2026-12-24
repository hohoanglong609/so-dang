import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { SAMPLE_ID, recentScenes } from '../data/db'
import { isSample } from '../data/sample-scene'
import { TabBar } from '../ui/TabBar'
import { from } from '../ui/use-leave'
import { canInstall, installDue, skipInstall } from './install'
import { LoadGuard } from './LoadGuard'
import { useNewVersion } from './new-version'
import { rememberPlace, stillHere } from './resume'
import { InstallScreen } from './screens/InstallScreen'

const SceneScreen = lazy(() => import('./screens/SceneScreen').then((m) => ({ default: m.SceneScreen })))
const LibraryScreen = lazy(() => import('./screens/LibraryScreen').then((m) => ({ default: m.LibraryScreen })))
const PoseScreen = lazy(() => import('./screens/PoseScreen').then((m) => ({ default: m.PoseScreen })))
const QuickPickScreen = lazy(() => import('./screens/QuickPickScreen').then((m) => ({ default: m.QuickPickScreen })))
const SettingsScreen = lazy(() => import('./screens/SettingsScreen').then((m) => ({ default: m.SettingsScreen })))
const DiagnosticsScreen = lazy(() => import('./screens/DiagnosticsScreen').then((m) => ({ default: m.DiagnosticsScreen })))
const AiLab = lazy(() => import('../dev/AiLab').then((m) => ({ default: m.AiLab })))
const EngineLab = lazy(() => import('../dev/EngineLab').then((m) => ({ default: m.EngineLab })))
const TryScreen = lazy(() => import('../dev/TryScreen').then((m) => ({ default: m.TryScreen })))

/** Trang tạm của đợt 1. Đợt 2 thay bằng Trang Cảnh theo SPEC mục 4 */
const button = { marginTop: 10, display: 'grid', placeItems: 'center', textDecoration: 'none' } as const,
  link = { display: 'grid', alignItems: 'center', textDecoration: 'none' } as const
function Start({ takeNew }: { takeNew: (() => void) | null }) {
  // Cảnh thật mở ra từ trang chấm: thoát rồi còn đường quay lại
  const [mine, setMine] = useState<{ id: string; title: string }[]>([])
  useEffect(() => {
    void recentScenes(6).then(
      (all) => setMine(all.filter((s) => !isSample(s.id)).map(({ id, title }) => ({ id, title }))),
      () => undefined,
    )
  }, [])
  return (
    <main className="screen">
      <h1>Sổ Dáng</h1>
      <p style={{ margin: '8px 0 6px' }}>Bản đợt 1: màn cảnh chạy trên cảnh mẫu, và trang chấm xem AI đặt người đúng tới đâu.</p>
      {takeNew && (
        <button className="btn main big" style={{ width: '100%', margin: '10px 0 14px' }} onClick={takeNew}>
          Tải bản mới
        </button>
      )}
      <Link className="btn main big" style={button} to={`/canh/${SAMPLE_ID}?cho=1&hinh=canh`}>
        Xem thử với cảnh mẫu
      </Link>
      <Link className="btn main big" style={button} to="/canh/mau-sau?cho=1&hinh=chup">
        Góc máy, nắng và chiều sâu
      </Link>
      <Link className="btn big" style={button} to="/thu/ai">
        Chấm thử AI
      </Link>
      <Link className="link" style={link} to="/chon-nhanh" state={from('Cảnh')}>
        Không có mạng? Chọn nhanh một dáng
      </Link>
      {mine.length > 0 && (
        <>
          <h3 style={{ marginTop: 28 }}>Cảnh đã mở</h3>
          {mine.map((s) => (
            <Link key={s.id} className="link" style={link} to={`/canh/${s.id}?cho=1&hinh=canh`}>
              {s.title}
            </Link>
          ))}
        </>
      )}
      <h3 style={{ marginTop: 28 }}>Để đối chiếu</h3>
      <Link className="link" style={link} to="/thu/chinh">
        Thử chỉnh ngay trên hình
      </Link>
      {/* Thư mục mau/ không lên trang web, chỉ mở được trên laptop */}
      {import.meta.env.DEV && (
        <a className="link" style={link} href="/mau/trang-mau/index.html">
          Trang mẫu đã duyệt
        </a>
      )}
      <Link className="link" style={link} to="/thu/ve">
        Xem từng dáng, từng bước
      </Link>
      <div className="grow" />
      <TabBar current="/" />
    </main>
  )
}
export function App() {
  const { pathname, search } = useLocation(),
    here = pathname + search,
    takeNew = useNewVersion(pathname === '/'),
    [install, setInstall] = useState(installDue)
  // Trước mọi useEffect của màn bên trong: bài đang xem ghi thêm bước vào sau, không bị dòng này đè mất
  useLayoutEffect(() => rememberPlace(here), [here])
  useEffect(() => {
    const see = () => stillHere()
    document.addEventListener('visibilitychange', see)
    return () => document.removeEventListener('visibilitychange', see)
  }, [])
  const skip = () => {
    skipInstall()
    setInstall(false)
  }
  return (
    <LoadGuard at={pathname}>
      <Suspense>
        <Routes>
          <Route path="/" element={install ? <InstallScreen onSkip={skip} /> : <Start takeNew={takeNew} />} />
          <Route path="/canh/:id" element={<SceneScreen />} />
          <Route path="/dang" element={<LibraryScreen />} />
          <Route path="/dang/:poseId" element={<PoseScreen />} />
          <Route path="/chon-nhanh" element={<QuickPickScreen />} />
          <Route path="/cai-dat" element={<SettingsScreen />} />
          <Route path="/cai-dat/may" element={<DiagnosticsScreen />} />
          <Route path="/cai-app" element={canInstall() ? <InstallScreen /> : <Navigate to="/" replace />} />
          <Route path="/thu/ai" element={<AiLab />} />
          <Route path="/thu/chinh" element={<TryScreen />} />
          <Route path="/thu/ve" element={<EngineLab />} />
          {/* Chỗ đang xem dở có thể là một trang bản mới đã bỏ. App đã cài không có thanh địa chỉ để tự thoát ra */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </LoadGuard>
  )
}
