import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { cleanDeleted, recentScenes } from '../data/db'
import { askToKeep } from '../data/keep'
import { watchStore } from '../data/revive'
import '../ui/edit/second-tap'
import { recordThrown } from './errors'
import { canInstall, installDue, skipInstall } from './install'
import { LoadGuard } from './LoadGuard'
import { useNewVersion } from './new-version'
import { rememberPlace, stillHere } from './resume'
import { HomeScreen } from './screens/HomeScreen'
import { InstallScreen } from './screens/InstallScreen'

const NewSceneScreen = lazy(() => import('./screens/NewSceneScreen').then((m) => ({ default: m.NewSceneScreen })))
const WaitScreen = lazy(() => import('./screens/WaitScreen').then((m) => ({ default: m.WaitScreen })))
const SceneScreen = lazy(() => import('./screens/SceneScreen').then((m) => ({ default: m.SceneScreen })))
const MatchScreen = lazy(() => import('./screens/MatchScreen').then((m) => ({ default: m.MatchScreen })))
const LibraryScreen = lazy(() => import('./screens/LibraryScreen').then((m) => ({ default: m.LibraryScreen })))
const PoseScreen = lazy(() => import('./screens/PoseScreen').then((m) => ({ default: m.PoseScreen })))
const QuickPickScreen = lazy(() => import('./screens/QuickPickScreen').then((m) => ({ default: m.QuickPickScreen })))
const CityListScreen = lazy(() => import('./screens/CityListScreen').then((m) => ({ default: m.CityListScreen })))
const PlaceListScreen = lazy(() => import('./screens/PlaceListScreen').then((m) => ({ default: m.PlaceListScreen })))
const PlaceScreen = lazy(() => import('./screens/PlaceScreen').then((m) => ({ default: m.PlaceScreen })))
const TripScreen = lazy(() => import('./screens/TripScreen').then((m) => ({ default: m.TripScreen })))
const TripSpotScreen = lazy(() => import('./screens/TripSpotScreen').then((m) => ({ default: m.TripSpotScreen })))
const SettingsScreen = lazy(() => import('./screens/SettingsScreen').then((m) => ({ default: m.SettingsScreen })))
const DiagnosticsScreen = lazy(() => import('./screens/DiagnosticsScreen').then((m) => ({ default: m.DiagnosticsScreen })))
const AiLab = lazy(() => import('../dev/AiLab').then((m) => ({ default: m.AiLab })))
const EngineLab = lazy(() => import('../dev/EngineLab').then((m) => ({ default: m.EngineLab })))
const TryScreen = lazy(() => import('../dev/TryScreen').then((m) => ({ default: m.TryScreen })))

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
  useEffect(watchStore, [])
  useEffect(() => void cleanDeleted().catch((e: unknown) => recordThrown(e, 'Dọn cảnh đã xóa')), [])
  // Chưa có cảnh thật thì chưa có gì để xin giữ. Đọc hỏng thì trang Cảnh nói
  useEffect(() => void recentScenes(1).then((found) => void (found.length && askToKeep()), () => undefined), [])
  // Cảnh nào hỏi AI hụt thì tự hỏi lại. Phần này kéo theo bộ máy vẽ nên tải sau khi trang đầu đã hiện
  useEffect(() => {
    let on = true,
      off = () => {}
    import('./analyze-scene').then(
      (m) => {
        if (on) off = m.watchLostOnes()
      },
      // Mất mạng thoáng qua, hoặc chuyển trang đúng lúc này. Màn nào cần tới phần đó thì tự tải lại, hỏng thật thì màn đó nói
      () => undefined,
    )
    return () => {
      on = false
      off()
    }
  }, [])
  const skip = () => {
    skipInstall()
    setInstall(false)
  }
  return (
    <LoadGuard at={pathname}>
      <Suspense>
        <Routes>
          <Route path="/" element={install ? <InstallScreen onSkip={skip} /> : <HomeScreen takeNew={takeNew} />} />
          <Route path="/canh/moi" element={<NewSceneScreen />} />
          <Route path="/canh/:id/dang-xem" element={<WaitScreen />} />
          <Route path="/canh/:id" element={<SceneScreen />}>
            <Route path="so" element={<MatchScreen />} />
          </Route>
          <Route path="/dang" element={<LibraryScreen />} />
          <Route path="/dang/:poseId" element={<PoseScreen />} />
          <Route path="/chon-nhanh" element={<QuickPickScreen />} />
          <Route path="/dia-diem" element={<CityListScreen />} />
          <Route path="/dia-diem/:cityId" element={<PlaceListScreen />} />
          <Route path="/dia-diem/:cityId/:placeId" element={<PlaceScreen />} />
          <Route path="/lich/:tripId" element={<TripScreen />} />
          <Route path="/lich/:tripId/:spot" element={<TripSpotScreen />} />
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
