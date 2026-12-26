// Phần chỉ có ở cảnh không có AI, trên màn Chọn chỗ (SPEC mục 7): vì sao không có, hỏi lại, và món đồ để dựa.
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { failText } from '../../ai/analyze'
import { loadSettings } from '../../data/settings'
import type { Scene } from '../../data/types'
import { screenChanged } from '../../ui/edit/second-tap'
import { onLateFonts } from '../../ui/late-fonts'
import type { Prop } from '../../ve'
import { askAi, isAnswered } from '../analyze-scene'
import { Consent } from '../Consent'
import { useAsking } from '../use-asking'

const PROPS = [
  ['ghe', 'Ghế'],
  ['tuong', 'Tường'],
  ['cau_thang', 'Bậc thềm'],
  ['cua_so', 'Cửa sổ'],
  ['lan_can', 'Lan can'],
  ['khong', 'Không có gì'],
] as const satisfies readonly (readonly [Prop, string])[]

interface NewsProps {
  scene: Scene
  /** Đồng ý thay bằng gợi ý AI vừa trả về, hoặc thôi */
  onOffer: (take: boolean) => void
}
/** Dòng trên cùng */
export function AiNews({ scene: { id, photos, reason, offer, offerHidden }, onOffer }: NewsProps) {
  const job = useAsking().get(id),
    navigate = useNavigate(),
    [consenting, setConsenting] = useState(false)
  const answer = (take: boolean) => {
    // Bấm xong là có nút khác nằm đúng chỗ ngón tay: chạm đúp thì cú sau bỏ qua
    screenChanged()
    onOffer(take)
  }
  if (offer && !offerHidden)
    return (
      <div className="news offer">
        <p role="status">Có gợi ý từ AI, xem không?</p>
        <button className="link" onClick={() => answer(false)}>
          Không
        </button>
        <button className="link" onClick={() => answer(true)}>
          Xem
        </button>
      </div>
    )
  if (job)
    return (
      <div className="news">
        <p role="status">{job.step ?? `AI đang xem ${photos.length} tấm`}</p>
      </div>
    )
  if (consenting)
    return (
      <div className="news ask">
        <Consent
          onAnswer={(agreed) => {
            setConsenting(false)
            if (agreed) askAi(id)
          }}
        />
      </div>
    )
  const { aiKey, aiConsentAt } = loadSettings(),
    // Ảnh này AI chưa xem lần nào: chưa có khóa, hoặc vừa dán khóa xong quay lại
    never = reason === 'no_key'
  const again = () => {
    // Câu trả lời lần trước máy đầy chưa cất được thì chỉ việc cất lại, không gửi gì đi
    if (isAnswered(id) || (aiKey && aiConsentAt)) askAi(id)
    // Chưa có khóa thì hỏi cũng như không: đưa tới chỗ dán khóa
    else if (!aiKey) navigate('/cai-dat')
    else setConsenting(true)
  }
  return (
    <div className="news">
      <p role="status">{offer || (never && aiKey) ? 'Đang gợi ý từ thư viện.' : failText(reason ?? 'cancelled')}</p>
      <div className="links">
        <button className="link" onClick={offer ? () => answer(true) : again}>
          {offer ? 'Xem gợi ý AI' : never || !(aiKey || isAnswered(id)) ? 'Hỏi AI' : 'Hỏi AI lại'}
        </button>
        {/* Khóa sai thật thì hỏi lại bao nhiêu lần cũng vậy: đưa tới chỗ dán khóa khác. Chưa có khóa thì nút trên đã đi tới đó */}
        {reason === 'bad_key' && aiKey && !offer && (
          <button className="link" onClick={() => navigate('/cai-dat')}>
            Mở Cài đặt
          </button>
        )}
      </div>
    </div>
  )
}

/** Dưới dải thẻ */
export function PropPick({ value, onPick }: { value: Prop | undefined; onPick: (prop: Prop) => void }) {
  const row = useRef<HTMLDivElement>(null)
  // Món đang chọn luôn nằm trong tầm mắt, kể cả khi phông tới trễ làm các nút đổi bề rộng. Chỉ cuộn hàng này, không cuộn cả trang
  useEffect(() => {
    const show = () => {
      const el = row.current,
        chip = el?.querySelector<HTMLElement>('[aria-pressed="true"]')
      if (el && chip) el.scrollTo({ left: chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2, behavior: 'smooth' })
    }
    show()
    return onLateFonts(show)
  }, [value])
  return (
    <>
      <h3 id="de-dua" style={{ marginTop: 10 }}>
        Ở đây có gì để dựa?
      </h3>
      <div className="chips" role="group" aria-labelledby="de-dua" style={{ marginTop: 4, marginBottom: 8 }} ref={row}>
        {PROPS.map(([id, name]) => (
          <button key={id} aria-pressed={id === value} onClick={() => onPick(id)}>
            {name}
          </button>
        ))}
      </div>
    </>
  )
}
