// Trang thử cho người làm app: xem từng dáng, từng bước, từng giây của bộ máy vẽ. Không nằm trong luồng của người dùng.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { drawSpots, poseById, poseLesson, poses, shootLesson, type OverviewPhoto, type Spot } from '../ve'
import { sampleScene } from '../data/sample-scene'
import { Stage } from '../ui/Stage'

async function load(src: string, number: number): Promise<OverviewPhoto> {
  const image = new Image()
  image.src = import.meta.env.BASE_URL + src
  await image.decode()
  return { id: src, image, width: image.naturalWidth, height: image.naturalHeight, focal35: sampleScene.focal35, horizon: sampleScene.horizon, number }
}
type View = 'spots' | 'pose' | 'shoot'

export function EngineLab() {
  const navigate = useNavigate(),
    [photos, setPhotos] = useState<OverviewPhoto[]>([]),
    [index, setIndex] = useState(2),
    [poseId, setPoseId] = useState<string | null>(null),
    [view, setView] = useState<View>('spots'),
    [step, setStep] = useState(0),
    [time, setTime] = useState(99),
    [angle, setAngle] = useState<number | null>(null),
    canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    void Promise.all([...sampleScene.photos.map((p, i) => load(p, i + 1)), document.fonts.load("600 16px 'Be Vietnam Pro'", 'Đứng')]).then((all) =>
      setPhotos(all.slice(0, sampleScene.photos.length) as OverviewPhoto[]),
    )
  }, [])
  const base = sampleScene.shots[index]!,
    spot = useMemo<Spot>(() => (poseId ? { ...base.spot, poseId, mirrored: false } : base.spot), [base, poseId]),
    photo = photos[base.photo],
    lesson = useMemo(() => (!photo || view === 'spots' ? null : view === 'pose' ? poseLesson(spot) : shootLesson(photo, spot)), [photo, spot, view]),
    at = Math.min(step, (lesson?.steps.length ?? 1) - 1)
  useEffect(() => {
    const c = canvas.current,
      x = c?.getContext('2d')
    if (!c || !x || !photo) return
    const k = Math.min(devicePixelRatio, 3)
    c.width = Math.round(c.clientWidth * k)
    c.height = Math.round(c.clientHeight * k)
    if (lesson) lesson.draw(x, c.width, c.height, { step: at, time: time > 5 ? undefined : time, angle: angle ?? lesson.angle })
    else {
      const same = sampleScene.shots.map((s, i) => ({ s, i })).filter(({ s }) => s.photo === base.photo)
      drawSpots(x, c.width, c.height, { photo, spots: same.map(({ s, i }) => (i === index ? spot : s.spot)), selected: same.findIndex((q) => q.i === index), firstNumber: same[0]!.i + 1 })
    }
    c.dataset.ready = `${view}-${at}`
  }, [photo, lesson, at, time, angle, spot, base, index, view])
  const now = lesson?.steps[at]
  return (
    <main className="screen full">
      <Stage onLeave={() => navigate('/')}>
        <canvas ref={canvas} />
      </Stage>
      <div className="pick" role="group" aria-label="Hình">
        {(['spots', 'pose', 'shoot'] as const).map((v, i) => (
          <button key={v} aria-pressed={v === view} onClick={() => (setView(v), setAngle(null))}>
            {['Chọn chỗ', 'Tạo dáng', 'Cách chụp'][i]}
          </button>
        ))}
      </div>
      <div className="chips" style={{ marginTop: 10 }}>
        {sampleScene.shots.map((s, i) => (
          <button key={i} aria-pressed={i === index} onClick={() => (setIndex(i), setPoseId(null))}>
            {i + 1}. {poseById(s.spot.poseId)!.title}
          </button>
        ))}
      </div>
      <select className="field" style={{ marginTop: 10 }} aria-label="Dáng" value={spot.poseId} onChange={(e) => setPoseId(e.target.value)}>
        {poses.map((p) => (
          <option key={p.id} value={p.id}>
            {p.people} người: {p.title}
          </option>
        ))}
      </select>
      {lesson && now && (
        <section style={{ marginTop: 10 }}>
          <label className="small">
            Bước {at} trong {lesson.steps.length - 1}
            <input type="range" min={0} max={lesson.steps.length - 1} value={at} onChange={(e) => setStep(+e.target.value)} style={{ width: '100%' }} />
          </label>
          <label className="small">
            Giây {time > 5 ? 'cuối' : time.toFixed(1)}
            <input type="range" min={0} max={5.1} step={0.1} value={Math.min(time, 5.1)} onChange={(e) => setTime(+e.target.value > 5 ? 99 : +e.target.value)} style={{ width: '100%' }} />
          </label>
          {lesson.canRotate(at) && (
            <label className="small">
              Góc xoay
              <input type="range" min={-180} max={180} value={angle ?? lesson.angle} onChange={(e) => setAngle(lesson.clampAngle(+e.target.value))} style={{ width: '100%' }} />
            </label>
          )}
          <div className="say">
            {now.lines.map((t) => (
              <p key={t}>{t}</p>
            ))}
            <p className="note">{now.note ?? now.part}</p>
          </div>
        </section>
      )}
    </main>
  )
}
