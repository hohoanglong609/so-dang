import type { Pose } from '../ve'
import { Icon } from './Icon'

export function Heart({ pose, on, onToggle }: { pose: Pose; on: boolean; onToggle: () => void }) {
  return (
    <button className="heart" aria-pressed={on} aria-label={`Yêu thích: ${pose.title}`} onClick={onToggle}>
      <Icon name="heart" />
    </button>
  )
}
