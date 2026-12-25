// Chọn vật tạo chiều sâu ngay trên ảnh cảnh: chạm một cái hoặc khoanh quanh vật, app dời người rồi soạn lại cách chụp. Không cần AI, không cần mạng.
import { useEffect, useReducer, useRef, useState } from 'react'
import { OBJECTS } from '../../core/depth-object'
import { drawResult, type OverviewPhoto, type Spot } from '../../ve'
import { editDepth } from './depth-stage'
import { EditFrame } from './EditFrame'

interface Props {
  photo: OverviewPhoto
  spot: Spot
  /** Chỗ đứng với vật vừa chọn. Được gọi trước onClose, hoặc lúc màn bị đóng bằng nút lùi. Chưa chọn vật nào thì không gọi */
  onSave: (spot: Spot) => void
  /** Trả chỗ này về như lúc mở màn, vì phần lưu tạm lúc ra khỏi app vừa bị bỏ */
  onRestore: () => void
  onClose: () => void
}
export function EditDepth({ photo, spot, onSave, onRestore, onClose }: Props) {
  // Mở một lần cho mỗi lần chọn. Chỗ khác thì gắn lại màn này bằng key khác
  const [editor] = useState(() => editDepth(photo, spot)),
    [from] = useState(spot),
    [, refresh] = useReducer((n: number) => n + 1, 0),
    chips = useRef<HTMLDivElement>(null),
    small = useRef<HTMLCanvasElement>(null),
    written = useRef(false),
    { object, problem, summary } = editor,
    now = editor.result(),
    save = () => {
      const s = editor.result()
      if (s === from) return written.current && onRestore()
      written.current = true
      onSave(s)
    },
    act = (f: () => void) => () => {
      f()
      refresh()
    }
  // App vừa đoán ra vật nào thì kéo nút của vật đó ra cho thấy
  useEffect(() => {
    const box = chips.current,
      chip = box?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (box && chip) box.scrollTo({ left: chip.offsetLeft - (box.clientWidth - chip.offsetWidth) / 2, behavior: 'smooth' })
  }, [object])
  // Ảnh sẽ ra, bản nhỏ cạnh lời: vẽ sau hình lớn để tay chạm xong là thấy viền ngay
  useEffect(() => {
    const t = setTimeout(() => {
      const c = small.current
      if (c) drawResult(c.getContext('2d')!, c.width, c.height, photo, now)
    }, 90)
    return () => clearTimeout(t)
  }, [photo, now])
  return (
    <EditFrame
      title="Chọn vật tạo chiều sâu"
      stage={editor}
      refresh={refresh}
      onSave={save}
      onRestore={onRestore}
      onClose={onClose}
      views={[
        { id: 'scene', title: 'Cả cảnh' },
        { id: 'result', title: 'Ảnh sẽ ra' },
      ]}
      view={editor.view}
      onView={(v) => editor.setView(v as 'scene' | 'result')}
      tip={editor.view === 'scene' && !editor.canUndo ? 'Chạm vào vật, hoặc khoanh tròn quanh nó' : null}
      warning={problem}
    >
      <div className="told">
        <button aria-label="Xem ảnh sẽ ra" onClick={act(() => editor.setView('result'))}>
          <canvas ref={small} width={editor.landscape ? 264 : 198} height={editor.landscape ? 198 : 264} />
        </button>
        <p className="tell flow">
          {summary ? (
            <>
              <b>{summary.title}.</b> {summary.stand}. {summary.align}.
            </>
          ) : problem ? (
            <>
              <b>Vật này chưa dùng được.</b>{' '}
              {editor.canStand ? 'Đổi sang dáng đứng là được, hoặc chạm vật khác.' : 'Chạm vật khác, hoặc đổi tên ở hàng dưới cho đúng.'}
            </>
          ) : (
            <>
              <b>Chọn một vật trong ảnh.</b> Cổng, lối đi, khóm hoa, tòa nhà hay vũng nước đều được. App dời người tới chỗ hợp rồi soạn lại cách chụp.
            </>
          )}
        </p>
      </div>
      {editor.canStand && (
        <button className="btn main" onClick={act(() => editor.stand())}>
          Đổi sang dáng đứng
        </button>
      )}
      <div className="named">
        <span>Đó là</span>
        <div className="chips" role="group" aria-label="Đó là vật gì" ref={chips}>
          {OBJECTS.map((o) => (
            <button key={o.id} aria-pressed={object === o.id} onClick={act(() => editor.choose(o.id))}>
              {o.title}
            </button>
          ))}
        </div>
      </div>
    </EditFrame>
  )
}
