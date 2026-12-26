// Cảnh mới: chọn tối đa năm tấm, số người, ghi chú, rồi bấm một nút (mẫu 03).
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { newId } from '../../core/id'
import { fitNote, NOTE_MAX } from '../../core/note'
import { createScene } from '../../data/db'
import { readPhoto, shrink } from '../../data/images'
import { askToKeep } from '../../data/keep'
import { loadSettings } from '../../data/settings'
import { BackButton } from '../../ui/BackButton'
import { Icon } from '../../ui/Icon'
import { Pick } from '../../ui/Pick'
import { useBlobUrl } from '../../ui/use-blob-url'
import type { People } from '../../ve'
import { askAi, finishAsking } from '../analyze-scene'
import { Consent } from '../Consent'
import { draftNow, editDraft, useDraft, type Cell } from '../draft'
import { recordThrown } from '../errors'

const PLACES = ['Chính diện', 'Chếch một bên', 'Lùi ra xa', 'Góc khác', 'Góc khác'],
  PEOPLE = [
    [1, '1 người'],
    [2, '2 người'],
    [3, '3 người'],
  ] as const satisfies readonly (readonly [People, string])[]

/* ---------- Sống ngoài màn: rời màn thì ảnh vẫn đọc tiếp, cảnh vẫn ghi tiếp ---------- */
let line = Promise.resolve(),
  /** Màn này đang mở */
  here = false
const setCells = (change: (now: Cell[]) => Cell[]) => editDraft({ cells: change(draftNow().cells) })
const isSending = () => ['saving', 'made'].includes(draftNow().sent ?? '')

export function NewSceneScreen() {
  const { cells, people, note, sent } = useDraft(),
    // Ô đang mở ra để đổi hoặc xóa
    [open, setOpen] = useState<string | null>(null),
    [tooMany, setTooMany] = useState(false),
    [asking, setAsking] = useState(false),
    picker = useRef<HTMLInputElement>(null),
    changer = useRef<HTMLInputElement>(null),
    // Ghi chú lúc bộ gõ vừa bắt đầu ghép một từ
    beforeWord = useRef<string | null>(null),
    // Có khi cảnh đã vào máy mà máy vẫn báo hỏng: bấm lại thì ghi đè lên đúng cảnh đó, không thành hai cảnh.
    // Rời màn là mã mới, vì cảnh kia có thể đã được mở ra sửa
    [sceneId] = useState(newId),
    navigate = useNavigate()
  useEffect(() => {
    here = true
    return () => {
      here = false
      if (draftNow().sent === 'made') editDraft(null)
    }
  }, [])

  const takeNote = (box: HTMLTextAreaElement) => {
    const { text, caret } = fitNote(box.value, beforeWord.current ?? note, box.selectionStart)
    beforeWord.current = null
    // Để React tự sửa chữ trong ô thì con trỏ nhảy xuống cuối, bấm xóa tiếp là xóa nhầm chữ khác
    if (box.value !== text) {
      box.value = text
      box.setSelectionRange(caret, caret)
    }
    editDraft({ note: text })
  }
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
    line = line.then(async () => {
      // Đã xóa hoặc đã đổi tấm khác
      if (!draftNow().cells.some((c) => c.key === key)) return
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
    setCells((now) => now.map((c) => (c.key === open ? { key } : c)))
    setOpen(null)
    read(key, file)
  }
  const remove = () => {
    setCells((now) => now.filter((c) => c.key !== open))
    setOpen(null)
    setTooMany(false)
  }

  /* ---------- Bấm nút ---------- */
  const go = async (mayAsk: boolean) => {
    // Chạm đúp: lần thứ hai tới trước khi nút kịp tắt
    if (isSending()) return
    setAsking(false)
    editDraft({ sent: 'saving' })
    try {
      const { id } = await createScene({ id: sceneId, people, note: note.trim(), photos: good.map((c) => c.photo!), cover: good[0]!.thumb })
      void askToKeep()
      if (mayAsk) askAi(id)
      // Không gửi, không có khóa, không có mạng thì có gợi ý ngay, khỏi qua màn Chờ. Máy không cho ghi thì màn sau nói
      const quick = !mayAsk || !aiKey || !navigator.onLine
      if (quick) await finishAsking(id).catch((e) => recordThrown(e, 'Gợi ý cho cảnh'))
      // Màn sau chưa mở ra thì ảnh vẫn phải nằm đây, rời màn mới bỏ. Đã lùi về trang Cảnh từ trước thì bỏ ở đây, trang Cảnh thấy vậy là đọc lại danh sách
      editDraft(here ? { sent: 'made' } : null)
      if (here) navigate(quick ? `/canh/${id}?cho=1&hinh=canh` : `/canh/${id}/dang-xem`, { replace: true })
    } catch (e) {
      recordThrown(e, 'Tạo cảnh')
      editDraft({ sent: 'failed' })
    }
  }
  return (
    <main className="screen">
      <BackButton onClick={() => navigate('/')}>Cảnh</BackButton>
      <h1>Chụp 3 đến 5 tấm rộng, mỗi tấm một hướng</h1>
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
      {!reading && good.length === 2 && (
        <p className="small" style={{ marginTop: 8 }}>
          Thêm góc khác thì gợi ý sẽ đa dạng hơn
        </p>
      )}
      <h3 style={{ marginTop: 18 }}>Mấy người mẫu?</h3>
      <div style={{ marginTop: 6 }}>
        <Pick label="Mấy người mẫu" options={PEOPLE} value={people} onPick={(people) => editDraft({ people })} />
      </div>
      <label style={{ marginTop: 16 }}>
        <h3>
          Muốn chụp kiểu gì?{' '}
          <span className="small" style={{ fontWeight: 400 }}>
            Không ghi cũng được
          </span>
        </h3>
        {/* data-text: khuôn ẩn cùng chữ, ô cao theo nó */}
        <span className="grows" data-text={note} style={{ marginTop: 6 }}>
          <textarea
            className="field"
            rows={1}
            value={note}
            enterKeyHint="done"
            // Bộ gõ đang ghép dấu thì để yên cho nó ghép xong: sửa ô lúc đó là đứt từ đang gõ
            onChange={(e) => ((e.nativeEvent as InputEvent).isComposing ? editDraft({ note: e.target.value }) : takeNote(e.target))}
            onCompositionStart={() => (beforeWord.current = note)}
            onCompositionEnd={(e) => takeNote(e.currentTarget)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
              e.preventDefault()
              e.currentTarget.blur()
            }}
          />
        </span>
      </label>
      {note && (
        <p className="small count">
          {note.length}/{NOTE_MAX}
        </p>
      )}
      <div className="grow" />
      <div className={consenting || sent === 'failed' ? 'dock solid' : 'dock'}>
        {sent === 'failed' && <p className="warn">Không lưu được cảnh này. Máy có thể đã hết chỗ trống, xóa bớt rồi bấm lại.</p>}
        {consenting ? (
          <Consent onAnswer={(agreed) => void go(agreed)} />
        ) : (
          <>
            <button className="btn main big" disabled={!sendable || isSending()} onClick={() => (aiKey && !aiConsentAt ? setAsking(true) : void go(true))}>
              Gợi ý cho tôi
            </button>
            {!reading && good.length === 1 && <p className="small">Thêm tấm nữa thì gợi ý nhiều chỗ hơn</p>}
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
