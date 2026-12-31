import { saveSettings } from '../data/settings'

/** Hỏi trước khi gửi ảnh lần đầu (SPEC mục 9). Đồng ý thì nhớ, không đồng ý thì lần sau hỏi lại */
export function Consent({ onAnswer }: { onAnswer: (agreed: boolean) => void }) {
  return (
    <div role="group" aria-label="Gửi ảnh cho Google">
      <p>Ảnh cảnh sẽ được gửi cho Google. Với khóa miễn phí, Google có thể dùng ảnh để cải thiện sản phẩm và người của họ có thể xem ảnh. Chỉ gửi ảnh không có mặt người.</p>
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn" onClick={() => onAnswer(false)}>
          Không gửi
        </button>
        <button
          className="btn main"
          onClick={() => {
            saveSettings({ aiConsentAt: new Date().toISOString() })
            onAnswer(true)
          }}
        >
          Đồng ý, hỏi AI
        </button>
      </div>
    </div>
  )
}
