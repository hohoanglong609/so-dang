import { Link } from 'react-router-dom'
import { Icon, type IconName } from './Icon'

const TABS = [
  ['/', 'scene', 'Cảnh'],
  // Phiếu 2-3 làm màn Dáng xong thì thêm lại vào giữa: ['/dang', 'pose', 'Dáng']
  ['/cai-dat', 'gear', 'Cài đặt'],
] as const satisfies readonly (readonly [string, IconName, string])[]
/** Thanh dưới của ba màn gốc */
export function TabBar({ current }: { current: (typeof TABS)[number][0] }) {
  return (
    <nav className="tabs">
      {TABS.map(([to, icon, name]) => (
        <Link key={to} to={to} aria-current={to === current ? 'page' : undefined}>
          <Icon name={icon} />
          {name}
        </Link>
      ))}
    </nav>
  )
}
