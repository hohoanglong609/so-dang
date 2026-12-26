import { Component, useEffect, type ReactNode } from 'react'
import { recordThrown } from './errors'
import { rememberPlace } from './resume'

interface Props {
  /** Đường dẫn đang mở. Đổi đường dẫn thì thử vẽ lại */
  at: string
  children: ReactNode
}
/** Mạng đứt đúng lúc tải mã của một màn, hoặc màn hỏng khi vẽ: nói ra và cho tải lại, không để trang trắng */
export class LoadGuard extends Component<Props, { broken: boolean }> {
  override state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  override componentDidCatch(error: unknown) {
    recordThrown(error)
  }
  override componentDidUpdate(before: Props, was: { broken: boolean }) {
    // Vừa hỏng ngay lúc đổi đường dẫn thì chưa thử lại: vẽ lại liền là hỏng y vậy, sổ lỗi đếm thành hai lần
    if (was.broken && this.state.broken && before.at !== this.props.at) this.setState({ broken: false })
  }
  override render() {
    return this.state.broken ? <Broken home={this.props.at === '/'} /> : this.props.children
  }
}
function Broken({ home }: { home: boolean }) {
  // Mở lại app mà chui đúng vào màn hỏng thì không còn đường ra. Dòng này chạy sau lúc App ghi đường dẫn vừa mở, nên đè lên được
  useEffect(() => rememberPlace('/'), [])
  return (
    <main className="screen">
      <h1>Không mở được màn này. Kiểm tra mạng rồi tải lại.</h1>
      <button className="btn main big" style={{ marginTop: 16 }} onClick={() => location.reload()}>
        Tải lại
      </button>
      {/* Màn hỏng vì chuyện khác mạng thì tải lại vẫn hỏng, mà app đã cài không có thanh địa chỉ để tự đi ra */}
      <button className="btn big" style={{ marginTop: 8 }} onClick={() => (location.hash = home ? '#/cai-dat' : '#/')}>
        {/* Trang Cảnh cũng hỏng thì còn Cài đặt: ở đó có nút chép báo cáo để gửi đi hỏi */}
        {home ? 'Mở Cài đặt' : 'Về trang Cảnh'}
      </button>
    </main>
  )
}
