// Trang thử chỉnh ngay trên hình, chạy trên cảnh mẫu. Đợt 1 thay bằng màn cảnh thật, hai màn chỉnh trong src/ui/edit giữ nguyên.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  buildFigure,
  changePose,
  drawPoseThumb,
  isBuilt,
  mirrorSpot,
  poseById,
  poseLesson,
  poses,
  shootLesson,
  type Lesson,
  type OverviewPhoto,
  type Prop,
  type Spot,
} from '../ve'
import { sampleScene } from '../data/sample-scene'
import { EditPose } from '../ui/edit/EditPose'
import { EditShot } from '../ui/edit/EditShot'
import { SpotBoard } from '../ui/edit/SpotBoard'
import { useEditing } from '../ui/edit/use-editing'
import { Stage } from '../ui/Stage'

async function load(src: string, number: number): Promise<OverviewPhoto> {
  const image = new Image()
  image.src = import.meta.env.BASE_URL + src
  await image.decode()
  return { id: src, image, width: image.naturalWidth, height: image.naturalHeight, focal35: sampleScene.focal35, horizon: sampleScene.horizon, number }
}
type View = 'spot' | 'pose' | 'shoot'
const NEEDS: Partial<Record<Prop, string>> = { ghe: 'ghế', tuong: 'bức tường', cau_thang: 'bậc thềm', cua_so: 'cửa sổ', lan_can: 'lan can' }
const VIEWS: [View, string][] = [
  ['spot', 'Chọn chỗ'],
  ['pose', 'Tạo dáng'],
  ['shoot', 'Cách chụp'],
]

export function TryScreen() {
  const navigate = useNavigate(),
    [photos, setPhotos] = useState<OverviewPhoto[]>([]),
    [spots, setSpots] = useState<Spot[]>(() => sampleScene.shots.map((s) => s.spot)),
    [index, setIndex] = useState(0),
    [view, setView] = useState<View>('spot'),
    [told, setTold] = useState(false),
    { editing, open, close } = useEditing()
  useEffect(() => {
    void Promise.all([Promise.all(sampleScene.photos.map((p, i) => load(p, i + 1))), document.fonts.load("600 16px 'Be Vietnam Pro'", 'Đứng')]).then(([all]) => setPhotos(all))
  }, [])
  const at = sampleScene.shots[index]!.photo,
    photo = photos[at],
    here = useMemo(() => sampleScene.shots.map((_, i) => i).filter((i) => sampleScene.shots[i]!.photo === at), [at]),
    mine = useMemo(() => here.map((i) => spots[i]!), [here, spots]),
    spot = spots[index]!,
    pose = poseById(spot.poseId)!,
    need = spot.stand === null ? NEEDS[pose.props[0]!] : undefined,
    set = (s: Spot) => setSpots((all) => all.map((q, i) => (i === index ? s : q)))
  if (!photo) return <main className="screen full" />
  return (
    <main className="screen full" style={{ paddingBottom: 24 }}>
      <Stage onLeave={() => navigate('/')}>
        {view === 'spot' ? (
          <SpotBoard photo={photo} spots={mine} selected={here.indexOf(index)} firstNumber={here[0]! + 1} onSelect={(i) => setIndex(here[i]!)} onOpenPose={() => open('dang')} onOpenShot={() => open('chup')} onMove={(s) => (setTold(true), set(s))} />
        ) : (
          <LessonPreview key={view} photo={photo} spot={spot} kind={view} />
        )}
      </Stage>
      <div className="pick" role="group" aria-label="Hình">
        {VIEWS.map(([id, name]) => (
          <button key={id} aria-pressed={id === view} onClick={() => setView(id)}>
            {name}
          </button>
        ))}
      </div>
      <div className="chips" style={{ marginTop: 10 }}>
        {spots.map((s, i) => (
          <button key={i} aria-pressed={i === index} onClick={() => setIndex(i)}>
            Chỗ {i + 1}
            {s.edit || s.shot ? ' (đã chỉnh)' : ''}
          </button>
        ))}
      </div>
      {view === 'spot' && !told && (
        <p className="small" style={{ marginTop: 10 }}>
          Kéo người để đổi chỗ. Chạm người để chỉnh dáng. Chạm khung vàng để chỉnh cách chụp.
        </p>
      )}
      <h2 style={{ marginTop: 12 }}>
        {pose.title}
        {spot.edit ? ', đã chỉnh' : ''}
      </h2>
      {need && <p className="small">Dáng này cần {need}. Kéo người tới đúng chỗ có {need}.</p>}
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn main" onClick={() => open('dang')}>
          Chỉnh dáng
        </button>
        <button className="btn main" onClick={() => open('chup')}>
          Chỉnh cách chụp
        </button>
      </div>
      <PoseStrip key={pose.people} selected={spot.poseId} people={pose.people} onPick={(id) => set(changePose(spot, id))} />
      <div className="row">
        <button className="btn" onClick={() => set(mirrorSpot(spot))}>
          Lật người
        </button>
        <button className="btn" onClick={() => set(sampleScene.shots[index]!.spot)}>
          Về như gợi ý
        </button>
      </div>
      {editing === 'dang' && <EditPose photo={photo} spot={spot} onSave={set} onClose={close} />}
      {editing === 'chup' && <EditShot photo={photo} spot={spot} onSave={set} onClose={close} />}
    </main>
  )
}

/** Bài chỉ chạy từng bước: chạm bên phải qua bước sau, chạm bên trái về bước trước. Trình chạy đầy đủ làm ở đợt 1 */
function LessonPreview({ photo, spot, kind }: { photo: OverviewPhoto; spot: Spot; kind: 'pose' | 'shoot' }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    lesson = useMemo<Lesson>(() => (kind === 'pose' ? poseLesson(spot) : shootLesson(photo, spot)), [kind, photo, spot]),
    [step, setStep] = useState(0),
    i = Math.min(step, lesson.steps.length - 1),
    now = lesson.steps[i]!
  useEffect(() => {
    const c = canvas.current!,
      x = c.getContext('2d')!,
      r = c.getBoundingClientRect(),
      k = Math.min(devicePixelRatio || 1, 3, 1300 / r.width),
      t0 = performance.now()
    c.width = Math.round(r.width * k)
    c.height = Math.round(r.height * k)
    let frame = 0
    const run = () => {
      const t = (performance.now() - t0) / 1000
      lesson.draw(x, c.width, c.height, { step: i, time: t })
      c.dataset.step = `${kind}-${i}`
      if (t < now.seconds + 0.1) frame = requestAnimationFrame(run)
    }
    run()
    const next = setTimeout(() => setStep((s) => (s < lesson.steps.length - 1 ? s + 1 : s)), now.holdMs)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(next)
    }
  }, [lesson, i, now, kind])
  return (
    <>
      <canvas
        ref={canvas}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect(),
            d = e.clientX - r.left < r.width / 3 ? -1 : 1
          setStep(Math.max(0, Math.min(lesson.steps.length - 1, i + d)))
        }}
      />
      <p className="caption">
        {i ? `${i}. ` : ''}
        {now.lines.join('. ')}
      </p>
    </>
  )
}

function PoseStrip({ people, selected, onPick }: { people: number; selected: string; onPick: (id: string) => void }) {
  const list = useMemo(() => poses.filter((p) => p.people === people), [people]),
    box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let on = true
    void (async () => {
      const all = [...box.current!.querySelectorAll('canvas')]
      for (const [i, c] of all.entries()) {
        await new Promise((r) => setTimeout(r, 40))
        if (!on) return
        drawPoseThumb(c.getContext('2d')!, c.width, c.height, list[i]!.id)
      }
    })()
    return () => {
      on = false
    }
  }, [list])
  return (
    <div className="strip" style={{ marginTop: 10 }} role="group" aria-label="Đổi dáng" ref={box}>
      {list.map((p) => (
        <button
          key={p.id}
          aria-label={p.title}
          aria-pressed={p.id === selected}
          onClick={() => {
            if (!isBuilt(p.id)) buildFigure(p.id)
            onPick(p.id)
          }}
        >
          <canvas width={184} height={244} />
        </button>
      ))}
    </div>
  )
}
