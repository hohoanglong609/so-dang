import { lazy, Suspense } from 'react'
import { Link, Route, Routes } from 'react-router-dom'

const EngineLab = lazy(() => import('../dev/EngineLab').then((m) => ({ default: m.EngineLab })))
const TryScreen = lazy(() => import('../dev/TryScreen').then((m) => ({ default: m.TryScreen })))

/** Trang tạm của khung dự án. Đợt 1 và 2 thay bằng các màn thật theo SPEC mục 4 */
const link = { marginTop: 10, display: 'grid', placeItems: 'center', textDecoration: 'none' } as const
function Start() {
  return (
    <main className="screen">
      <h1>Khung dự án đã chạy</h1>
      <p style={{ marginTop: 8 }}>Các màn của app chưa làm. Những trang dưới đây chạy bằng đúng phần hình sẽ dùng trong app.</p>
      <p className="small" style={{ marginBottom: 6 }}>
        Bản thử ngày 23/12/2026, lần 3
      </p>
      <Link className="btn main big" style={link} to="/thu/chinh">
        Thử chỉnh ngay trên hình
      </Link>
      <a className="btn big" style={link} href="/mau/trang-mau/index.html">
        Trang mẫu đã duyệt
      </a>
      <Link className="btn big" style={link} to="/thu/ve">
        Xem từng dáng, từng bước
      </Link>
    </main>
  )
}
export function App() {
  return (
    <Suspense>
      <Routes>
        <Route path="/" element={<Start />} />
        <Route path="/thu/chinh" element={<TryScreen />} />
        <Route path="/thu/ve" element={<EngineLab />} />
      </Routes>
    </Suspense>
  )
}
