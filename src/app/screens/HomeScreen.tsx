// Trang Cảnh: lối vào chụp cảnh mới và mười cảnh gần đây (mẫu 02).
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { sceneName } from '../../core/names'
import { db, SAMPLE_ID, recentScenes } from '../../data/db'
import { isSample } from '../../data/sample-scene'
import { withRevive } from '../../data/revive'
import { loadSettings } from '../../data/settings'
import { shouldRemind, snooze, snoozedAt } from '../backup-reminder'
import type { SceneCard } from '../../data/types'
import { TabBar } from '../../ui/TabBar'
import { useBlobUrl } from '../../ui/use-blob-url'
import { useLate } from '../../ui/use-late'
import { from } from '../../ui/use-leave'
import { isWorthKeeping, useDraft } from '../draft'
import { recordThrown } from '../errors'
import { useAsking } from '../use-asking'

const RETRY = 3_000 // mili giây
const COVER = { backgroundImage: `url(${import.meta.env.BASE_URL}canh-mau/pho-3.jpg)`, backgroundPosition: '42% center' }

export function HomeScreen({ takeNew }: { takeNew: (() => void) | null }) {
  const [scenes, setScenes] = useState<SceneCard[] | 'broken' | null>(null),
    [remind, setRemind] = useState(false),
    asking = useAsking(),
    draft = useDraft(),
    drafting = isWorthKeeping(draft),
    [tries, setTries] = useState(0),
    late = useLate(),
    // AI xem xong cảnh nào thì tên và số chỗ của cảnh đó vừa đổi
    waiting = [...asking.keys()].join(),
    navigate = useNavigate()
  useEffect(() => {
    let on = true,
      again: ReturnType<typeof setTimeout> | undefined
    recentScenes().then(
      async (all) => {
        if (!on) return
        setScenes(all)
        const { lastExportAt } = loadSettings()
        let oldestAt = all.at(-1)?.createdAt
        // Danh sách chỉ hiện mười cảnh. Khi đầy, tìm từ đầu kho.
        if (!lastExportAt && all.length === 10) {
          try {
            oldestAt = (await withRevive(() => db.scenes.orderBy('createdAt').filter((s) => !isSample(s.id) && !s.deletedAt).first()))?.createdAt
          } catch {
            return
          }
        }
        if (on) setRemind(shouldRemind({ scenes: all.length, oldestAt, lastExportAt, snoozedAt: snoozedAt(), now: new Date() }))
      },
      (e) => {
        if (!tries) recordThrown(e, 'Mở danh sách cảnh')
        if (!on) return
        setScenes('broken')
        // Kho có khi tự sống lại lúc app hiện lại: thử tiếp, khỏi bắt người ta đóng app
        again = setTimeout(() => setTries(tries + 1), RETRY)
      },
    )
    return () => {
      on = false
      clearTimeout(again)
    }
    // Bấm "Không gửi" rồi lùi ngay thì cảnh mới đó còn đang ghi: ghi xong là đọc lại
  }, [waiting, draft.sent, tries])
  return (
    <main className="screen">
      <h1>Cảnh</h1>
      {/* Tải bản mới là nạp lại trang, lượt đang hỏi AI và ảnh đang chọn dở sẽ mất: đợi xong mới mời */}
      {takeNew && !asking.size && !drafting && (
        <button className="btn" style={{ marginTop: 12 }} onClick={takeNew}>
          Tải bản mới
        </button>
      )}
      <section className="finder" style={COVER}>
        <h2>Thấy chỗ đẹp?</h2>
        <p>Chụp 3 đến 5 tấm tổng quát, app chỉ chỗ đứng, dáng và cách chụp.</p>
        <button className="btn main big" onClick={() => navigate('/canh/moi')}>
          Chụp cảnh mới
        </button>
      </section>
      {scenes === 'broken' ? (
        <p className="warn" style={{ marginTop: 20 }}>
          Không mở được danh sách cảnh. Đóng app rồi mở lại.
        </p>
      ) : scenes?.length ? (
        <>
          {remind && (
            <div className="backup-reminder">
              <span>Đã lâu chưa sao lưu.</span>
              <button className="btn" onClick={() => navigate('/cai-dat')}>Sao lưu</button>
              <button className="btn" onClick={() => { snooze(); setRemind(false) }}>Để sau</button>
            </div>
          )}
          <h2 style={{ marginTop: 20 }}>Cảnh gần đây</h2>
          <ul className="list" style={{ marginTop: 4 }}>
            {scenes.map((s) => (
              <Row key={s.id} scene={s} asking={asking.has(s.id)} />
            ))}
          </ul>
        </>
      ) : (
        scenes && (
          <Link className="btn big" style={{ marginTop: 20 }} to={`/canh/${SAMPLE_ID}?cho=1&hinh=canh`}>
            Xem thử với cảnh mẫu
          </Link>
        )
      )}
      {/* Hiện sẵn thì danh sách vừa ra là đẩy nút này đi, ngón tay đang bấm rơi vào thứ khác. Kho mãi không trả lời thì vẫn phải có */}
      {(scenes || late) && (
        <>
          <Link className="link" to="/chon-nhanh" state={from('Cảnh')}>
            Không có mạng? Chọn nhanh một dáng
          </Link>
          <Link className="link" to="/dia-diem" state={from('Cảnh')}>
            Đi chụp ở đâu? Xem các điểm đẹp
          </Link>
        </>
      )}
      <div className="grow" />
      <TabBar current="/" />
    </main>
  )
}
function Row({ scene: { id, title, photos, total, done, createdAt, thumb }, asking }: { scene: SceneCard; asking: boolean }) {
  const url = useBlobUrl(thumb)
  return (
    <li>
      {/* Cảnh chưa có chỗ nào thì màn Chờ lo: AI đang xem, hoặc app bị tắt lúc đang hỏi */}
      <Link to={total ? `/canh/${id}?cho=1&hinh=canh` : `/canh/${id}/dang-xem`}>
        <img src={url} alt="" />
        <span>
          <b>{sceneName(title, createdAt)}</b>
          <span className="small">{total ? `Đã chụp ${done} trong ${total} chỗ` : asking ? `AI đang xem ${photos} tấm` : `${photos} tấm, chưa có gợi ý`}</span>
        </span>
        <span className="done" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <i key={i} className={i < done ? 'on' : undefined} />
          ))}
        </span>
      </Link>
    </li>
  )
}
