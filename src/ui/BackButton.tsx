import { Icon } from './Icon'

/** Nút lùi ở đầu màn, ghi rõ lùi về đâu */
export function BackButton({ children, onClick }: { children: string; onClick: () => void }) {
  return (
    <button className="back" onClick={onClick}>
      <Icon name="back" />
      {children}
    </button>
  )
}
