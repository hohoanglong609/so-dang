// Chỉnh dáng ngay trên người mẫu: kéo chấm tròn, chọn kiểu có sẵn, xoay từng chút, xem từ mọi phía.
import { useEffect, useReducer, useRef, useState } from 'react'
import { applyPoseEdit, editPose, type BodyPart, type OverviewPhoto, type Spot } from '../../ve'
import { Dial } from './Dial'
import { EditFrame } from './EditFrame'

const PARTS: [BodyPart, string][] = [
  ['dau', 'Đầu'],
  ['nguoi', 'Thân'],
  ['tay', 'Tay'],
  ['chan', 'Chân'],
]
interface Props {
  photo: OverviewPhoto
  spot: Spot
  /** Chỗ đứng với dáng vừa chỉnh, và lần mở này có chỉnh gì không. Được gọi trước onClose, hoặc lúc màn bị đóng bằng nút lùi */
  onSave: (spot: Spot, changed: boolean) => void
  onClose: () => void
}
export function EditPose({ photo, spot, onSave, onClose }: Props) {
  // Mở một lần cho mỗi lần chỉnh. Chỗ khác thì gắn lại màn này bằng key khác
  const [editor] = useState(() => editPose(photo, spot)),
    [from] = useState(spot),
    [, refresh] = useReducer((n: number) => n + 1, 0),
    chips = useRef<HTMLDivElement>(null),
    orbit = editor.view === 'orbit',
    part = editor.part,
    act = (f: () => void) => () => {
      f()
      refresh()
    }
  // Tay vừa hít vào kiểu nào thì kéo nút của kiểu đó ra cho thấy
  const active = editor.presets.find((p) => p.active)?.id
  useEffect(() => {
    const box = chips.current,
      chip = box?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (box && chip) box.scrollTo({ left: chip.offsetLeft - (box.clientWidth - chip.offsetWidth) / 2, behavior: 'smooth' })
  }, [active, part])
  return (
    <EditFrame
      title="Chỉnh dáng"
      stage={editor}
      refresh={refresh}
      onSave={() => onSave(applyPoseEdit(from, editor), editor.canUndo)}
      onRestore={() => onSave({ ...from, edit: from.edit }, false)}
      onClose={onClose}
      views={[
        { id: 'photo', title: 'Trong ảnh' },
        { id: 'orbit', title: 'Xoay 3D' },
      ]}
      view={editor.view}
      onView={(v) => editor.setView(v as 'photo' | 'orbit')}
      beside={
        orbit && (
          <button className="float" onClick={act(() => editor.keepAngle())}>
            Giữ hướng này
          </button>
        )
      }
      tip={orbit ? 'Kéo nền để xoay ngang, xoay dọc' : null}
      warning={editor.unstable ? 'Dáng này khó đứng vững, đặt chân rộng ra' : null}
    >
      <div className="tell">
        {editor.canUndo || editor.changed || part ? <p>{editor.sentence}</p> : <p className="how">Kéo chấm tròn để đổi dáng. Kéo nền để xoay người.</p>}
      </div>
      <div className="pick" role="group" aria-label="Phần đang chỉnh">
        {PARTS.map(([id, name]) => (
          <button key={id} aria-pressed={part === id} onClick={act(() => editor.pick(id))}>
            {name}
            {part === id && (id === 'tay' || id === 'chan') && <small>bên kia</small>}
          </button>
        ))}
      </div>
      <div className="chips" role="group" aria-label="Kiểu có sẵn" ref={chips}>
        {part ? (
          editor.presets.map((p) => (
            <button key={p.id} aria-pressed={p.active} onClick={act(() => editor.applyPreset(p.id))}>
              {p.title}
            </button>
          ))
        ) : (
          <button onClick={act(() => editor.mirror())}>Lật qua gương</button>
        )}
        {part === 'nguoi' && editor.people > 1 && (
          <>
            <button onClick={act(() => editor.spread(-0.04))}>Đứng sát hơn</button>
            <button onClick={act(() => editor.spread(0.04))}>Đứng xa hơn</button>
          </>
        )}
      </div>
      <Dial
        label={editor.turnLabel}
        rate={part ? 0.35 : 0.6}
        onStart={() => editor.turnStart()}
        onTurn={(d) => {
          editor.turn(d)
          refresh()
        }}
        onEnd={act(() => editor.turnEnd())}
      />
    </EditFrame>
  )
}
