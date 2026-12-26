// Chỉnh cách chụp ngay trên khung ngắm: kéo hình để dời khung, chụm để vào gần ra xa, hoặc kéo người chụp trong sa bàn.
import { useReducer, useState } from 'react'
import { spotInUse } from '../../core/depth-off'
import { applyShotEdit, editShot, type CameraHeight, type Framing, type OverviewPhoto, type Side, type Spot, type Zoom } from '../../ve'
import { EditFrame } from './EditFrame'

const SIZES: [Framing, string][] = [
    ['can_mat', 'Cận mặt'],
    ['nua_nguoi', 'Nửa người'],
    ['toan_than', 'Toàn thân'],
    ['canh_rong', 'Cảnh rộng'],
  ],
  SIDES: [Side, string][] = [
    ['trai', 'Trái'],
    ['giua', 'Giữa'],
    ['phai', 'Phải'],
  ],
  HEIGHTS: [CameraHeight, string][] = [
    ['ngang_goi', 'Gối'],
    ['ngang_hong', 'Hông'],
    ['ngang_nguc', 'Ngực'],
    ['ngang_mat', 'Mắt'],
  ],
  ZOOMS: Zoom[] = ['1x', '2x', '3x']

interface Props {
  photo: OverviewPhoto
  spot: Spot
  /** Chỗ đứng với cách chụp vừa chỉnh. Được gọi trước onClose, hoặc lúc màn bị đóng bằng nút lùi */
  onSave: (spot: Spot) => void
  onClose: () => void
}
export function EditShot({ photo, spot, onSave, onClose }: Props) {
  // Mở một lần cho mỗi lần chỉnh. Chỗ khác thì gắn lại màn này bằng key khác
  const [editor] = useState(() => editShot(photo, spot)),
    [from] = useState(spot),
    [, refresh] = useReducer((n: number) => n + 1, 0),
    place = editor.view === 'place',
    now = editor.now,
    next = applyShotEdit(from, editor),
    used = spotInUse(photo, next),
    // Để 1x ở chỗ kéo nền thì bấm Xong là ra bài thường. Hình vẫn nhớ vật ở xa để chọn lại 3x còn chừa chỗ, câu ở đây thì phải là câu của bài sắp ra
    s = used.depth === next.depth ? editor.summary : editShot(photo, used).summary,
    act = (f: () => void) => () => {
      f()
      refresh()
    }
  return (
    <EditFrame
      title="Chỉnh cách chụp"
      stage={editor}
      refresh={refresh}
      onSave={() => onSave(applyShotEdit(from, editor))}
      onRestore={() => onSave({ ...from, shot: from.shot })}
      onClose={onClose}
      views={[
        { id: 'frame', title: 'Khung ngắm' },
        { id: 'place', title: 'Chỗ đứng' },
      ]}
      view={editor.view}
      onView={(v) => editor.setView(v as 'frame' | 'place')}
      tip={place ? 'Kéo người chụp hoặc kéo điện thoại' : null}
      beside={
        <div className="switch" role="group" aria-label="Zoom">
          {ZOOMS.map((z) => (
            <button key={z} className="zoom" aria-pressed={now.zoom === z} onClick={act(() => editor.setZoom(z))}>
              {z}
            </button>
          ))}
        </div>
      }
      warning={
        s.tooClose
          ? 'Đứng quá gần, mặt dễ méo, tăng zoom lên'
          : s.cropped
            ? `Mép ${s.cropped === 'trai' ? 'trái' : 'phải'} đang cắt mất người`
            : s.outside
              ? 'Khung rộng hơn tấm ảnh cảnh'
              : null
      }
    >
      <p className="tell flow">
        <b>
          {s.stand}, bấm {s.zoom}.
        </b>{' '}
        {editor.canUndo || editor.changed || place ? `${s.align.join('. ')}.` : 'Kéo hình để dời khung, chụm hai ngón để vào gần hoặc ra xa.'}
      </p>
      <div className="pick fit" role="group" aria-label="Cỡ khung">
        {SIZES.map(([id, name]) => (
          <button key={id} aria-pressed={now.framing === id} onClick={act(() => editor.setFraming(id))}>
            {name}
          </button>
        ))}
      </div>
      {place ? (
        <div className="row">
          <button className="btn" onClick={act(() => editor.walk(-1))}>
            Tiến 1 bước
          </button>
          <button className="btn" onClick={act(() => editor.walk(1))}>
            Lùi 1 bước
          </button>
        </div>
      ) : (
        <div className="pair">
          <div className="pick" role="group" aria-label="Cầm máy">
            <button aria-pressed={now.orientation === 'doc'} onClick={act(() => editor.setOrientation('doc'))}>
              Dọc
            </button>
            <button aria-pressed={now.orientation === 'ngang'} onClick={act(() => editor.setOrientation('ngang'))}>
              Ngang
            </button>
          </div>
          <div className="pick" role="group" aria-label="Người nằm ở đâu trong khung">
            {SIDES.map(([id, name]) => (
              <button key={id} aria-pressed={now.side === id} onClick={act(() => editor.setSide(id))}>
                {name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="named">
        <span>Máy cao ngang</span>
        <div className="pick" role="group" aria-label="Độ cao máy">
          {HEIGHTS.map(([id, name]) => (
            <button key={id} aria-pressed={now.cameraHeight === id} onClick={act(() => editor.setCameraHeight(id))}>
              {name}
            </button>
          ))}
        </div>
      </div>
    </EditFrame>
  )
}
