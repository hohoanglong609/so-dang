// Dải hình nhỏ để đổi dáng.
import { useEffect, useRef } from 'react'
import { drawPoseThumb, type Pose } from '../ve'
import { quiet } from './quiet'

interface Props {
  poses: readonly Pose[]
  selected: string
  onPick: (poseId: string) => void
}
export function PoseStrip({ poses, selected, onPick }: Props) {
  const box = useRef<HTMLDivElement>(null),
    first = useRef(selected) // chỉ kéo tới dáng đang chọn lúc mới mở, sau đó dải đứng yên cho người dùng chọn tiếp
  useEffect(() => {
    let on = true
    const el = box.current!,
      all = [...el.querySelectorAll('canvas')],
      start = Math.max(0, poses.findIndex((p) => p.id === first.current)),
      button = all[start]?.parentElement
    if (button) el.scrollLeft = button.offsetLeft - (el.clientWidth - button.offsetWidth) / 2
    // Hình đang nhìn thấy vẽ trước, rồi lan dần ra hai bên
    const order = poses.map((_, i) => i).sort((a, b) => Math.abs(a - start) - Math.abs(b - start))
    void (async () => {
      for (const i of order) {
        await quiet()
        if (!on) return
        const c = all[i]!
        drawPoseThumb(c.getContext('2d')!, c.width, c.height, poses[i]!.id)
        c.dataset.ready = '1'
      }
    })()
    return () => {
      on = false
    }
  }, [poses])
  return (
    <div className="strip" style={{ marginTop: 10 }} role="group" aria-label="Đổi dáng" ref={box}>
      {poses.map((p) => (
        <button key={p.id} aria-label={p.title} aria-pressed={p.id === selected} onClick={() => p.id !== selected && onPick(p.id)}>
          <canvas width={184} height={244} />
        </button>
      ))}
    </div>
  )
}
