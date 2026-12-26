// Trang thử chỉnh ngay trên hình, chạy trên hai cảnh mẫu hoặc một tấm ảnh vừa chọn từ máy. Không lưu gì. Các màn chỉnh trong src/ui/edit là bản app đang dùng.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  buildFigure,
  changePose,
  defaultSpots,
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
import { floorHorizon, tiltText } from '../core/tilt'
import { decode, readPhoto, release, type Decoded } from '../data/images'
import { readGravity } from '../data/read-tilt'
import { depthScene, sampleScene, type SampleScene, type SampleShot } from '../data/sample-scene'
import { EditDepth } from '../ui/edit/EditDepth'
import { EditPose } from '../ui/edit/EditPose'
import { EditShot } from '../ui/edit/EditShot'
import { SpotBoard } from '../ui/edit/SpotBoard'
import { useEditing } from '../ui/edit/use-editing'
import { Stage } from '../ui/Stage'

async function load(src: string, number: number, { focal35, horizon }: SampleScene): Promise<OverviewPhoto> {
  const image = new Image()
  image.src = import.meta.env.BASE_URL + src
  await image.decode()
  return { id: src, image, width: image.naturalWidth, height: image.naturalHeight, focal35, horizon, number }
}
/** Người đứng giữa tấm ảnh vừa chọn, chờ được kéo đi */
const alone = (photo: OverviewPhoto): SampleShot[] => [{ photo: 0, spot: { ...defaultSpots(1, photo)[0]!, light: 'trai' } }]
type View = 'spot' | 'pose' | 'shoot'
const NEEDS: Partial<Record<Prop, string>> = { ghe: 'ghế', tuong: 'bức tường', cau_thang: 'bậc thềm', cua_so: 'cửa sổ', lan_can: 'lan can' }
const VIEWS: [View, string][] = [
  ['spot', 'Chọn chỗ'],
  ['pose', 'Tạo dáng'],
  ['shoot', 'Cách chụp'],
]

type Source = 'pho' | 'den' | 'may'
export function TryScreen() {
  const [source, setSource] = useState<Source>('pho'),
    [photos, setPhotos] = useState<{ of: Source; list: OverviewPhoto[] } | null>(null),
    [failed, setFailed] = useState<string | null>(null),
    [tilt, setTilt] = useState(''),
    picker = useRef<HTMLInputElement>(null),
    count = useRef(0)
  useEffect(() => {
    if (source === 'may') return
    const scene = source === 'den' ? depthScene : sampleScene
    let on = true
    void Promise.all([Promise.all(scene.photos.map((p, i) => load(p, i + 1, scene))), document.fonts.load("600 16px 'Be Vietnam Pro'", 'Đứng')]).then(([list]) => on && setPhotos({ of: source, list }))
    return () => {
      on = false
    }
  }, [source])
  // Đổi tấm khác thì trả bộ nhớ của tấm cũ, sau khi không còn ai vẽ nó nữa
  useEffect(() => {
    if (photos?.of !== 'may') return
    const image = photos.list[0]!.image as Decoded
    return () => release(image)
  }, [photos])
  const take = async (file: File | undefined) => {
    if (!file) return
    setFailed(null)
    try {
      const g = await readGravity(file),
        p = await readPhoto(file),
        image = await decode(p.blob)
      setPhotos({ of: 'may', list: [{ id: `may-${++count.current}`, image, width: p.width, height: p.height, focal35: p.focal35, horizon: floorHorizon(g, p), number: null }] })
      setTilt(tiltText(g, p))
      setSource('may')
    } catch (e) {
      setFailed(e instanceof Error ? e.message : 'Không mở được ảnh này')
    }
  }
  const solo = useMemo(() => (photos?.of === 'may' ? alone(photos.list[0]!) : []), [photos])
  if (photos?.of !== source) return <main className="screen full" />
  return (
    <TryScene key={source === 'may' ? photos.list[0]!.id : source} photos={photos.list} shots={source === 'pho' ? sampleScene.shots : source === 'den' ? depthScene.shots : solo}>
      <div className="chips" style={{ marginTop: 14 }} role="group" aria-label="Cảnh để thử">
        <button aria-pressed={source === 'pho'} onClick={() => setSource('pho')}>
          Phố tường vàng
        </button>
        <button aria-pressed={source === 'den'} onClick={() => setSource('den')}>
          Phố đèn lồng
        </button>
        <button aria-pressed={source === 'may'} onClick={() => picker.current!.click()}>
          Ảnh của tôi
        </button>
      </div>
      <p className="small" style={{ marginTop: 6 }}>
        {failed ?? (source === 'may' ? tilt : 'Ảnh của tôi: chọn một tấm chụp cầm máy thẳng, không có người. Ảnh chỉ nằm trên máy này, rời trang là hết.')}
      </p>
      <input
        ref={picker}
        type="file"
        accept="image/*"
        hidden
        aria-label="Ảnh để thử"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = '' // chọn lại đúng ảnh cũ thì vẫn báo
          void take(file)
        }}
      />
    </TryScene>
  )
}

function TryScene({ photos, shots, children }: { photos: OverviewPhoto[]; shots: SampleShot[]; children: ReactNode }) {
  const navigate = useNavigate(),
    [spots, setSpots] = useState<Spot[]>(() => shots.map((s) => s.spot)),
    [index, setIndex] = useState(0),
    [view, setView] = useState<View>('spot'),
    [told, setTold] = useState(false),
    { editing, open, close } = useEditing()
  const at = shots[index]!.photo,
    photo = photos[at]!,
    here = useMemo(() => shots.map((_, i) => i).filter((i) => shots[i]!.photo === at), [shots, at]),
    mine = useMemo(() => here.map((i) => spots[i]!), [here, spots]),
    spot = spots[index]!,
    pose = poseById(spot.poseId)!,
    need = spot.stand === null ? NEEDS[pose.props[0]!] : undefined,
    set = (s: Spot) => setSpots((all) => all.map((q, i) => (i === index ? s : q)))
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
      {need && <p className="small">Dáng này cần {need}. Chỗ này có {need} thì kéo người tới, không thì đổi dáng.</p>}
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn main" onClick={() => open('dang')}>
          Chỉnh dáng
        </button>
        <button className="btn main" onClick={() => open('chup')}>
          Chỉnh cách chụp
        </button>
      </div>
      <button className="btn main" style={{ marginTop: 10 }} onClick={() => open('sau')}>
        Chọn vật tạo chiều sâu
      </button>
      <PoseStrip key={pose.people} selected={spot.poseId} people={pose.people} onPick={(id) => set(changePose(spot, id))} />
      <div className="row">
        <button className="btn" onClick={() => set(mirrorSpot(spot))}>
          Lật người
        </button>
        <button className="btn" onClick={() => set(shots[index]!.spot)}>
          Về như gợi ý
        </button>
      </div>
      {children}
      {editing === 'dang' && <EditPose photo={photo} spot={spot} onSave={set} onClose={close} />}
      {editing === 'chup' && <EditShot photo={photo} spot={spot} onSave={set} onClose={close} />}
      {editing === 'sau' && <PickObject photo={photo} spot={spot} onSave={set} onClose={close} />}
    </main>
  )
}

function PickObject({ spot, onSave, ...rest }: { photo: OverviewPhoto; spot: Spot; onSave: (s: Spot) => void; onClose: () => void }) {
  const [first] = useState(spot)
  return <EditDepth {...rest} spot={first} onSave={onSave} onRestore={() => onSave(first)} />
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
