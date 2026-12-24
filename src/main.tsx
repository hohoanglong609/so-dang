import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import './ui/app.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { App } from './app/App'
import { watchErrors } from './app/errors'
import { installDue } from './app/install'
import { openLastPlace } from './app/resume'
import { loadFonts } from './ui/late-fonts'

watchErrors()
// Màn đầu có đủ thứ nó cần rồi thì tải nốt các nét chữ khác, không đợi tới màn cần: ở lần mở đầu tiên WebKit hỏi phông thẳng ra mạng, mất mạng là chữ sai kiểu
addEventListener('load', () => void loadFonts().catch(() => undefined))
// Đi trước lúc vẽ, để màn đầu tiên hiện ra đã là chỗ đang xem dở. Trang Cảnh nằm ngay phía sau: vuốt lùi là về đó, không thoát app
const place = openLastPlace(location.hash.slice(1))
if (place && !installDue()) history.pushState(null, '', `#${place}`)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
