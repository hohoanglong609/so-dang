import { Component, type ReactNode } from 'react'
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
    // Mở lại app mà chui đúng vào màn hỏng thì không còn đường ra
    rememberPlace('/')
  }
  override componentDidUpdate(before: Props) {
    if (this.state.broken && before.at !== this.props.at) this.setState({ broken: false })
  }
  override render() {
    if (!this.state.broken) return this.props.children
    return (
      <main className="screen">
        <h1>Không mở được màn này. Kiểm tra mạng rồi tải lại.</h1>
        <button className="btn main big" style={{ marginTop: 16 }} onClick={() => location.reload()}>
          Tải lại
        </button>
      </main>
    )
  }
}
