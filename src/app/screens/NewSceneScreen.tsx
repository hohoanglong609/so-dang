// Cảnh mới: chọn tối đa năm tấm, số người, ghi chú, rồi bấm một nút (mẫu 03).
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { newId } from '../../core/id'
import { createScene } from '../../data/db'
import { readPhoto, shrink, type NewPhoto } from '../../data/images'
import { askToKeep } from '../../data/keep'
import { loadSettings } from '../../data/settings'
import { BackButton } from '../../ui/BackButton'
import { Icon } from '../../ui/Icon'
import { Pick } from '../../ui/Pick'
import { useBlobUrl } from '../../ui/use-blob-url'
import type { People } from '../../ve'
import { askAi, finishAsking } from '../analyze-scene'
import { Consent } from '../Consent'
import { recordThrown } from '../errors'

const PLACES = ['Chính diện', 'Chếch một bên', 'Lùi ra xa', 'Góc khác', 'Góc khác'],
  PEOPLE = [
    [1, '1 người'],
    [2, '2 người'],
    [3, '3 người'],
  ] as const satisfies readonly (readonly [People, string])[]

/** Một ô ảnh: đang đọc, đọc xong, hoặc không mở được */
interface Cell {
  key: string
  photo?: NewPhoto
  thumb?: Blob
  problem?: string
}

export function NewSceneScreen() {
  const [cells, setCells] = useState<Cell[]>([]),
    // Ô đang mở ra để đổi hoặc xóa
    [open, setOpen] = useState<string | null>(null),
    [tooMany, setTooMany] = useState(false),
    [people, setPeople] = useState<People>(1),
    [note, setNote] = useState(''),
    [asking, setAsking] = useState(false),
    [saving, setSaving] = useState(false),
    [unsaved, setUnsaved] = useState(false),
    picker = useRef<HTMLInputElement>(null),
    changer = useRef<HTMLInputElement>(null),
    alive = useRef(true),
    line = useRef(Promise.resolve()),
    dropped = useRef(new Set<string>()),
    sent = useRef(false),
    navigate = useNavigate()
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const good = cells.filter((c) => c.photo),
    reading = cells.some((c) => !c.photo && !c.problem),
    sendable = good.length > 0 && !reading,
    consenting = asking && sendable,
    opened = cells.findIndex((c) => c.key === open),
    // Ảnh hỏng không vào cảnh nên không có số: số ở đây phải trùng số tấm mà hai bài sẽ nói
    openedNumber = good.findIndex((c) => c.key === open) + 1,
    called = openedNumber ? `tấm ${openedNumber}` : 'ảnh này',
    { aiKey, aiConsentAt } = loadSettings()

  /* ---------- Đọc ảnh ---------- */
  const read = (key: string, file: File) => {
    // Từng tấm một: ảnh 12 triệu điểm ảnh mở ra chiếm gần 50 MB, năm tấm một lúc thì iPhone tắt app
    line.current = line.current.then(async () => {
      if (!alive.current || dropped.current.has(key)) return
      const cell: Cell = { key }
      try {
        cell.photo = await readPhoto(file)
        cell.thumb = (await shrink(cell.photo.blob, 400, 0.8)).blob
      } catch (e) {
        recordThrown(e, 'Đọc ảnh vừa chọn')
        delete cell.photo
        cell.problem = e instanceof Error ? e.message : 'Không mở được ảnh này, thử ảnh JPEG hoặc PNG'
      }
      setCells((now) => now.map((c) => (c.key === key ? cell : c)))
    })
  }
  const take = (input: HTMLInputElement) => {
    const files = [...(input.files ?? [])]
    input.value = '' // chọn lại đúng ảnh cũ thì vẫn báo
    return files
  }
  const add = (files: File[]) => {
    const room = PLACES.length - cells.length,
      fresh = files.slice(0, room).map((file) => ({ key: newId(), file }))
    setTooMany(files.length > room)
    setCells((now) => [...now, ...fresh.map(({ key }) => ({ key }))])
    for (const { key, file } of fresh) read(key, file)
  }
  const change = ([file]: File[]) => {
    if (!file || !open) return
    const key = newId()
    dropped.current.add(open)
    setCells((now) => now.map((c) => (c.key === open ? { key } : c)))
    setOpen(null)
    read(key, file)
  }
  const remove = () => {
    dropped.current.add(open!)
    setCells((now) => now.filter((c) => c.key !== open))
    setOpen(null)
    setTooMany(false)
  }

  /* ---------- Bấm nút ---------- */
  const go = async (mayAsk: boolean) => {
    // Chạm đúp: lần thứ hai tới trước khi nút kịp tắt
    if (sent.current) return
    sent.current = true
    setAsking(false)
    setSaving(true)
    setUnsaved(false)
    try {
      const { id } = await createScene({ people, note: note.trim(), photos: good.map((c) => c.photo!), cover: good[0]!.thumb })
      void askToKeep()
      if (mayAsk) askAi(id)
      // Không gửi, không có khóa, không có mạng thì có gợi ý ngay, khỏi qua màn Chờ. Máy không cho ghi thì màn sau nói
      const quick = !mayAsk || !aiKey || !navigator.onLine
      if (quick) await finishAsking(id).catch((e) => recordThrown(e, 'Gợi ý cho cảnh'))
      if (alive.current) navigate(quick ? `/canh/${id}?cho=1&hinh=canh` : `/canh/${id}/dang-xem`, { replace: true })
    } catch (e) {
      recordThrown(e, 'Tạo cảnh')
      sent.current = false
      setSaving(false)
      setUnsaved(true)
    }
  }
  return (
    <main className="screen">
      <BackButton onClick={() => navigate('/')}>Cảnh</BackButton>
      <h1>Thêm 3 đến 5 tấm</h1>
      <p style={{ marginTop: 8 }}>Để 1x, cầm máy thẳng ngang mắt, thấy cả mặt sàn.</p>
      <ul className="shots" style={{ marginTop: 14 }}>
        {PLACES.map((place, i) => (
          <li key={cells[i]?.key ?? i}>
            {cells[i] ? (
              <Filled cell={cells[i]} number={good.indexOf(cells[i]) + 1} open={i === opened} onOpen={() => setOpen(i === opened ? null : cells[i]!.key)} />
            ) : (
              <button className="cell empty" aria-label="Thêm ảnh" onClick={() => picker.current!.click()}>
                <Icon name="add" />
              </button>
            )}
            <span>{place}</span>
            {cells[i]?.photo?.wide && <span>Tấm này chụp 0,5x, chụp lại ở 1x sẽ chuẩn hơn</span>}
          </li>
        ))}
      </ul>
      <input ref={picker} type="file" accept="image/*" multiple hidden aria-label="Ảnh của chỗ đó" onChange={(e) => add(take(e.target))} />
      <input ref={changer} type="file" accept="image/*" hidden aria-label="Ảnh thay cho tấm này" onChange={(e) => change(take(e.target))} />
      {opened >= 0 && (
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn" onClick={() => changer.current!.click()}>
            Đổi {called}
          </button>
          <button className="btn" onClick={remove}>
            Xóa {called}
          </button>
        </div>
      )}
      {tooMany && (
        <p className="small" role="status" style={{ marginTop: 8 }}>
          Tối đa 5 tấm, app lấy 5 tấm đầu.
        </p>
      )}
      {!reading && good.length > 0 && good.length < 3 && (
        <p className="small" style={{ marginTop: 8 }}>
          Thêm góc khác thì gợi ý sẽ đa dạng hơn
        </p>
      )}
      <h3 style={{ marginTop: 18 }}>Mấy người mẫu?</h3>
      <div style={{ marginTop: 6 }}>
        <Pick label="Mấy người mẫu" options={PEOPLE} value={people} onPick={setPeople} />
      </div>
      <label style={{ marginTop: 16 }}>
        <h3>
          Muốn chụp kiểu gì?{' '}
          <span className="small" style={{ fontWeight: 400 }}>
            Không ghi cũng được
          </span>
        </h3>
        <input className="field" style={{ marginTop: 6 }} value={note} maxLength={200} enterKeyHint="done" onChange={(e) => setNote(e.target.value)} />
      </label>
      <div className="grow" />
      <div className={consenting || unsaved ? 'dock solid' : 'dock'}>
        {unsaved && <p className="warn">Không lưu được cảnh này. Máy có thể đã hết chỗ trống, xóa bớt rồi bấm lại.</p>}
        {consenting ? (
          <Consent onAnswer={(agreed) => void go(agreed)} />
        ) : (
          <>
            <button className="btn main big" disabled={!sendable || saving} onClick={() => (aiKey && !aiConsentAt ? setAsking(true) : void go(true))}>
              Gợi ý cho tôi
            </button>
            <p className="small">{aiKey ? 'Ảnh được gửi cho Google để phân tích. Chỉ gửi ảnh không có mặt người.' : 'Chưa có khóa AI nên ảnh không gửi đi đâu.'}</p>
          </>
        )}
      </div>
    </main>
  )
}
function Filled({ cell, number, open, onOpen }: { cell: Cell; number: number; open: boolean; onOpen: () => void }) {
  const url = useBlobUrl(cell.thumb ?? null),
    reading = !cell.photo && !cell.problem
  return (
    <button
      className={cell.problem ? 'cell bad' : 'cell'}
      style={url ? { backgroundImage: `url(${url})` } : undefined}
      aria-label={cell.problem ?? (reading ? 'Đang đọc ảnh' : `Tấm ${number}, chạm để đổi hoặc xóa`)}
      aria-expanded={open}
      aria-busy={reading}
      onClick={onOpen}
    >
      {reading && <i className="spin" />}
      {cell.problem}
      {number > 0 && (
        <i className="num" style={{ fontStyle: 'normal' }}>
          {number}
        </i>
      )}
    </button>
  )
}
