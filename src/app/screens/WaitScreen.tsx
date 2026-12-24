// Trong lúc chờ AI (mẫu 04). Lượt hỏi sống ở asking.ts: rời màn này nó vẫn chạy, quay lại thì nối vào đúng chỗ đang dở.
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getScene } from '../../data/db'
import type { ScenePhoto } from '../../data/types'
import { BackButton } from '../../ui/BackButton'
import { useBlobUrl } from '../../ui/use-blob-url'
import { finishAsking, useRules } from '../analyze-scene'
import { recordThrown } from '../errors'
import { useAsking } from '../use-asking'

const GUESS = 30_000, // ước lượng cả lượt hỏi
  ENOUGH = 0.9, // chưa có kết quả thì thanh không bao giờ đầy
  TURN = 1_500 // viền dừng ở mỗi tấm chừng này

export function WaitScreen() {
  const { id = '' } = useParams(),
    navigate = useNavigate(),
    live = useAsking().get(id),
    // Vừa xong thì giữ nguyên hình tới lúc sang màn cảnh, không chớp trắng
    last = useRef(live),
    job = (last.current = live ?? last.current),
    [photos, setPhotos] = useState<ScenePhoto[]>([]),
    [unsaved, setUnsaved] = useState(false),
    [tries, setTries] = useState(0),
    [now, setNow] = useState(Date.now),
    enter = () => navigate(`/canh/${id}?cho=1&hinh=canh`, { replace: true }),
    failed = (e: unknown) => {
      recordThrown(e, 'Gợi ý cho cảnh')
      setUnsaved(true)
    }
  useEffect(() => {
    let on = true
    void (async () => {
      try {
        const scene = await getScene(id)
        // Cảnh không còn, hoặc đã có gợi ý: màn cảnh lo
        if (scene && !scene.shots.length) {
          if (on) setPhotos(scene.photos)
          await finishAsking(id)
        }
        if (on) enter()
      } catch (e) {
        if (on) failed(e)
      }
    })()
    return () => {
      on = false
    }
  }, [id, tries])
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [])

  if (unsaved)
    return (
      <main className="screen">
        <BackButton onClick={() => navigate('/')}>Cảnh</BackButton>
        <h1>Không lưu được gợi ý. Máy có thể đã hết chỗ trống, xóa bớt rồi làm lại.</h1>
        <button
          className="btn main big"
          style={{ marginTop: 16 }}
          onClick={() => {
            setUnsaved(false)
            setTries((n) => n + 1)
          }}
        >
          Làm lại
        </button>
      </main>
    )
  if (!job || !photos.length) return <main className="screen" aria-busy="true" />
  const spent = Math.max(0, now - job.since),
    looking = Math.floor(spent / TURN) % photos.length
  return (
    <main className="screen">
      <BackButton onClick={job.stop}>Dừng</BackButton>
      <h1>AI đang xem {photos.length} tấm</h1>
      <p role="status" style={{ marginTop: 8 }}>
        {job.step ?? 'Thường mất 15 đến 40 giây.'}
      </p>
      <div className="watching" style={{ marginTop: 18 }}>
        {photos.map((p, i) => (
          <Tile key={p.id} photo={p.blob} on={i === looking} />
        ))}
      </div>
      <div className="bars" style={{ marginTop: 14 }}>
        <button aria-hidden="true" tabIndex={-1} disabled>
          <i style={{ transform: `scaleX(${Math.min(ENOUGH, spent / GUESS)})`, transition: 'transform 0.5s linear' }} />
        </button>
      </div>
      <h2 style={{ marginTop: 22 }}>Trong lúc chờ, bật lưới cho máy</h2>
      <p style={{ marginTop: 6 }}>Mở Cài đặt, vào Camera, bật Lưới và Thước cân bằng. Bài cách chụp canh theo hai thứ này. Chỉ cần bật một lần.</p>
      <div className="grow" />
      <div className="dock">
        <button className="btn" onClick={() => void useRules(id).then(enter, failed)}>
          Không chờ, gợi ý không cần AI
        </button>
      </div>
    </main>
  )
}
function Tile({ photo, on }: { photo: Blob; on: boolean }) {
  const url = useBlobUrl(photo)
  return <div className={on ? 'on' : undefined} style={url ? { backgroundImage: `url(${url})` } : undefined} />
}
