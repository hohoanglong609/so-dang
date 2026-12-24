import { Link } from 'react-router-dom'
import { Icon, type IconName } from './Icon'

const TABS = [
  ['/', 'scene', 'Cảnh'],
  ['/dang', 'pose', 'Dáng'],
  ['/cai-dat', 'gear', 'Cài đặt'],
] as const satisfies readonly (readonly [string, IconName, string])[]
/** Thanh dưới của ba màn gốc. Đang ở màn nào mà bấm lại nút màn đó thì về đầu trang */
export function TabBar({ current }: { current: (typeof TABS)[number][0] }) {
  return (
    <nav className="tabs">
      {TABS.map(([to, icon, name]) => (
        <Link key={to} to={to} aria-current={to === current ? 'page' : undefined} onClick={to === current ? () => scrollTo(0, 0) : undefined}>
          <Icon name={icon} />
          {name}
        </Link>
      ))}
    </nav>
  )
}
