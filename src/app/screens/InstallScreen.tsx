// Cách cài app, chỉ hiện trong Safari trên iPhone khi chưa cài. Chữ ba bước theo hướng dẫn iPhone của Apple, iOS 27:
// https://support.apple.com/vi-vn/guide/iphone/iphea86e5236/ios
import { useLayoutEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { BackButton } from '../../ui/BackButton'
import { Icon } from '../../ui/Icon'

/** onSkip: màn này đang đứng thay trang Cảnh, cho bấm qua */
export function InstallScreen({ onSkip }: { onSkip?: () => void }) {
  const navigate = useNavigate()
  useLayoutEffect(() => void scrollTo(0, 0), [])
  return (
    <main className="screen" style={{ paddingBottom: 'calc(var(--bottom) + 16px)' }}>
      {!onSkip && <BackButton onClick={() => navigate('/cai-dat')}>Cài đặt</BackButton>}
      <h1>Cách cài app</h1>
      <p style={{ marginTop: 6 }}>Cài lên màn hình chính rồi mở app từ đó.</p>
      <ol className="guide">
        <li>
          <b>1</b>
          <div>
            <p>Bấm nút ba vạch bên trái địa chỉ trang, chọn Chia sẻ.</p>
            <div className="address" aria-hidden="true">
              <i>
                <Icon name="lines" />
              </i>
              {location.host}
            </div>
          </div>
        </li>
        <li>
          <b>2</b>
          <p>Cuộn xuống, chọn Thêm vào Màn hình chính.</p>
        </li>
        <li>
          <b>3</b>
          <p>Bật Mở dưới dạng ứng dụng web, bấm Thêm.</p>
        </li>
      </ol>
      <p className="small" style={{ marginTop: 22 }}>
        Không có nút ba vạch thì bấm nút Chia sẻ, hình ô vuông có mũi tên lên. Dữ liệu trong Safari không chuyển sang app.
      </p>
      {onSkip && (
        <button className="link" style={{ marginTop: 12, alignSelf: 'start' }} onClick={onSkip}>
          Dùng tạm trong Safari
        </button>
      )}
    </main>
  )
}
