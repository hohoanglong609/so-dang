// Sân chọn vật tạo chiều sâu: chạm một cái hoặc khoanh quanh vật, app đoán đó là gì, dời người tới chỗ hợp rồi soạn lại bài.
import {
  average,
  boxFromLoop,
  boxFromTap,
  edgesOf,
  guessFromLoop,
  guessFromTap,
  isLoop,
  labelOf,
  objectById,
  OBJECTS,
  reachDown,
  settle,
  type DepthObject,
  type Edges,
  type Point,
} from '../../core/depth-object'
import { buildFigure, changePose, drawObject, drawResult, isBuilt, poseById, shootLesson, visibleArea, type Box, type EditStage, type OverviewPhoto, type Spot } from '../../ve'

/** Vật đang chọn. at có khi chạm, bỏ trống khi khoanh: đổi tên vật thì vật chạm được đoán lại cỡ, vật khoanh thì giữ nét khoanh */
interface Picked {
  id: string
  box: Box
  at: Point | null
}
/** Một lần sửa, để hoàn tác */
interface State {
  picked: Picked | null
  pose: Spot
}
export interface DepthSummary {
  /** Tên cách chụp bài sẽ dạy */
  title: string
  /** Hai câu quan trọng nhất của bài */
  stand: string
  align: string
}
interface Outcome {
  spot: Spot
  summary: DepthSummary | null
  problem: string | null
  canStand: boolean
  landscape: boolean
}
export interface DepthEditor extends EditStage {
  readonly view: 'scene' | 'result'
  setView(view: 'scene' | 'result'): void
  /** Tên vật đang chọn. null: chưa chọn vật nào, hoặc đang là vật do AI đặt tên riêng */
  readonly object: string | null
  /** Đổi tên vật. Chưa chạm vào đâu thì lấy chỗ vật loại đó hay nằm */
  choose(id: string): void
  readonly summary: DepthSummary | null
  /** Vì sao vật này chưa dùng được */
  readonly problem: string | null
  /** Đổi sang dáng đứng thì dùng được vật này */
  readonly canStand: boolean
  stand(): void
  /** Ảnh sẽ ra của result() nằm ngang */
  readonly landscape: boolean
  /** Chỗ đứng để lưu. Vật đang chọn chưa dùng được thì là lần chọn được gần nhất */
  result(): Spot
}
const STANDING: Record<number, string> = { 1: 'dung-tay-dut-tui', 2: 'hai-nguoi-di-canh-nhau' },
  SLOP = 9, // ngón tay trượt chừng này điểm vẫn là chạm
  GROW = 320, // viền vẽ xong trong chừng này mili giây
  TOOLS = 60 // hàng nút nằm trên hình và hàng nút ở đáy hình cao chừng này

/** Ảnh thu nhỏ để tìm cạnh. Máy không cho đọc điểm ảnh thì thôi, vật được đoán theo cỡ thường gặp */
function readEdges(photo: OverviewPhoto): Edges | null {
  const c = document.createElement('canvas'),
    width = 180,
    height = Math.round((width * photo.height) / photo.width),
    k = Math.max(1, Math.min(8, Math.floor(photo.width / width)))
  c.width = width * k
  c.height = height * k
  try {
    const x = c.getContext('2d', { willReadFrequently: true })!
    x.imageSmoothingQuality = 'high'
    x.drawImage(photo.image, 0, 0, c.width, c.height)
    return edgesOf(average(x.getImageData(0, 0, c.width, c.height).data, width, height, k), width, height)
  } catch {
    return null
  } finally {
    c.width = c.height = 0
  }
}

export function editDepth(photo: OverviewPhoto, from: Spot): DepthEditor {
  // Khung tự kéo và cỡ khung cũ là của bài cũ: bài có chiều sâu tự tính khung mới
  const base: Spot = { ...from, shot: null },
    known = from.depth?.box ? from.depth : null,
    named = known && OBJECTS.find((o) => o.kind === known.kind && labelOf(o) === known.label),
    opened: State = { picked: null, pose: base },
    outcomes = new WeakMap<State, Outcome>()
  let history: State[] = [opened],
    at = 0,
    view: 'scene' | 'result' = 'scene',
    size = { w: 390, h: 520 },
    edges: Edges | null | undefined,
    stroke: { x: number; y: number }[] | null = null,
    grow = 1

  const now = () => history[at]!,
    /** Từ điểm trên hình sang phần nghìn của ảnh */
    toPhoto = (p: { x: number; y: number }): Point => {
      const [x0, y0, x1, y1] = visibleArea(photo, size.w / size.h)
      return { x: ((x0 + (p.x / size.w) * (x1 - x0)) / photo.width) * 1000, y: ((y0 + (p.y / size.h) * (y1 - y0)) / photo.height) * 1000 }
    },
    push = (s: State) => {
      history = [...history.slice(0, at + 1), s]
      at = history.length - 1
      grow = 0
    },
    find = () => (edges === undefined ? (edges = readEdges(photo)) : edges),
    lesson = (spot: Spot) => {
      if (!isBuilt(spot)) buildFigure(spot)
      return shootLesson(photo, spot)
    },
    good = (spot: Spot): Outcome => {
      const l = lesson(spot),
        line = (kind: string) => l.steps.find((s) => s.kind === kind)?.lines[0] ?? ''
      return {
        spot,
        summary: l.facts.depth ? { title: l.title, stand: line('may'), align: line('sau') } : null,
        problem: null,
        canStand: false,
        landscape: l.facts.orientation === 'ngang',
      }
    },
    /** Dời người cho hợp với vật. null: dáng này hoặc chỗ này không dùng vật đó được */
    fit = (pose: Spot, object: DepthObject, box: Box): Spot | null => {
      const spot = settle(photo, pose, object, box),
        upright: Spot = { ...spot, shot: { orientation: 'doc' } } // dáng hay cầm máy ngang thì chưa có bài chiều sâu: cầm dọc lại
      return [spot, upright].find((s) => lesson(s).facts.depth === object.kind) ?? null
    },
    standing = (pose: Spot): Spot | null => {
      const id = STANDING[poseById(pose.poseId)!.people]
      return id && id !== pose.poseId ? { ...changePose(pose, id), shot: null } : null
    },
    work = (s: State): Outcome => {
      if (!s.picked) return good(s === opened ? from : s.pose)
      const object = objectById(s.picked.id),
        spot = fit(s.pose, object, s.picked.box)
      if (spot) return good(spot)
      const other = standing(s.pose),
        canStand = !!other && !!fit(other, object, s.picked.box),
        label = labelOf(object)
      return {
        spot: s.pose,
        summary: null,
        problem: canStand
          ? `Dáng này chưa hợp với ${label}`
          : poseById(s.pose.poseId)!.people > 2 && object.kind !== 'tien_canh' && object.kind !== 'nen_xa'
            ? `Ba người thì chưa có bài với ${label}`
            : object.kind === 'tien_canh'
              ? `${object.title} ở xa quá, chọn thứ gần máy hơn`
              : `Người không đứng được ở chỗ ${label} này`,
        canStand,
        landscape: false,
      }
    },
    outcome = (s = now()): Outcome => {
      let o = outcomes.get(s)
      if (!o) outcomes.set(s, (o = work(s)))
      return o
    },
    /** Lần chọn gần nhất dùng được. Không có thì là lúc mở màn */
    saved = (): Outcome => {
      for (let i = at; i > 0; i--) if (!outcome(history[i]).problem) return outcome(history[i])
      return outcome(opened)
    },
    tap = (p: Point, pose: Spot): Picked => {
      const id = guessFromTap(photo, pose, p, find())
      return { id, box: boxFromTap(photo, pose, p, objectById(id).kind, find()), at: p }
    },
    pick = (points: { x: number; y: number }[]) => {
      const all = points.map(toPhoto),
        pose = now().pose,
        moved = Math.max(...points.map((p) => Math.hypot(p.x - points[0]!.x, p.y - points[0]!.y))) > SLOP,
        box = moved && isLoop(all) ? boxFromLoop(all) : null
      if (box) {
        const id = guessFromLoop(photo, pose, box, find())
        return push({ picked: { id, box: reachDown(photo, objectById(id).kind, box), at: null }, pose })
      }
      // Quẹt một nét ngang hay dọc qua vật: tính như chạm vào giữa nét
      const mean = (k: 'x' | 'y') => all.reduce((sum, p) => sum + p[k], 0) / all.length,
        p = moved ? { x: mean('x'), y: mean('y') } : all[0]!
      if (p.x >= 0 && p.x <= 1000 && p.y >= 0 && p.y <= 1000) push({ picked: tap(p, pose), pose })
    },
    /** Chưa chạm vào đâu mà đã chọn tên: chỗ loại vật đó hay nằm so với người */
    usual = (id: string): Point => {
      const hz = photo.horizon * 1000,
        x = now().pose.x * 1000
      return {
        duong_dan: { x, y: 900 },
        khung_trong_khung: { x: 500, y: hz },
        nen_xa: { x: 500, y: hz - 90 },
        tien_canh: { x: x > 500 ? 130 : 870, y: 880 },
        phan_chieu: { x, y: 920 },
        tach_nen: { x: 500, y: hz - 90 },
      }[objectById(id).kind]
    }

  return {
    resize(w, h) {
      size = { w, h }
    },
    tick(ms) {
      if (grow >= 1) return false
      grow = Math.min(1, grow + ms / GROW)
      return true
    },
    draw(ctx, width, height, o = {}) {
      const u = width / size.w
      if (view === 'result') {
        const { spot, landscape } = saved()
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.fillStyle = '#0B1119'
        ctx.fillRect(0, 0, width, height)
        const ratio = landscape ? 4 / 3 : 3 / 4,
          h = Math.min(height - 2 * TOOLS * u, (width - 24 * u) / ratio),
          c = document.createElement('canvas')
        c.width = Math.round(h * ratio)
        c.height = Math.round(h)
        drawResult(c.getContext('2d')!, c.width, c.height, photo, spot)
        ctx.drawImage(c, Math.round((width - c.width) / 2), Math.round((height - c.height) / 2))
        c.width = c.height = 0
        return
      }
      const picked = now().picked,
        object = picked && objectById(picked.id)
      drawObject(ctx, width, height, {
        photo,
        spot: outcome().spot,
        object: picked && object ? { kind: object.kind, label: labelOf(object), box: picked.box } : now() === opened ? known : null,
        grow,
        draft: !!stroke || (o.draft ?? false),
      })
      if (!stroke || stroke.length < 2) return
      ctx.save()
      ctx.lineCap = ctx.lineJoin = 'round'
      for (const [wide, color] of [
        [9, 'rgba(16,32,47,.55)'],
        [5, '#fff'],
      ] as const) {
        ctx.lineWidth = wide * u
        ctx.strokeStyle = color
        ctx.beginPath()
        stroke.forEach((p, i) => (i ? ctx.lineTo(p.x * u, p.y * u) : ctx.moveTo(p.x * u, p.y * u)))
        ctx.stroke()
      }
      ctx.restore()
    },
    traces: true,
    grab(x, y) {
      if (view === 'scene') stroke = [{ x, y }]
    },
    drag(x, y) {
      const last = stroke?.at(-1)
      if (!stroke || !last || Math.hypot(x - last.x, y - last.y) < 3) return false
      stroke.push({ x, y })
      return true
    },
    release() {
      const points = stroke,
        before = at
      stroke = null
      if (points) pick(points)
      return at === before ? null : now().picked?.at ? 'tap' : 'drag'
    },
    cancel() {
      stroke = null
    },
    // Không phóng to thu nhỏ: hai ngón đặt xuống thì bỏ nét đang vẽ
    pinchStart() {
      stroke = null
    },
    pinch() {},
    pinchEnd() {},
    undo() {
      if (at) at--
      grow = 1
    },
    redo() {
      if (at < history.length - 1) at++
      grow = 1
    },
    reset() {
      if (now() !== opened) push(opened)
      grow = 1
    },
    get canUndo() {
      return at > 0
    },
    get canRedo() {
      return at < history.length - 1
    },
    get changed() {
      return now() !== opened
    },
    get busy() {
      return stroke !== null && stroke.length > 1
    },
    get label() {
      return null
    },
    get view() {
      return view
    },
    setView(v) {
      view = v
      stroke = null
    },
    get object() {
      return now().picked?.id ?? (now() === opened ? (named?.id ?? null) : null)
    },
    choose(id) {
      const s = now(),
        kind = objectById(id).kind,
        old: Picked | null = s.picked ?? (s === opened && known ? { id: named?.id ?? '', box: known.box!, at: null } : null)
      if (old?.id === id) return
      const was = s.picked ? objectById(s.picked.id).kind : known?.kind,
        point = old ? old.at : usual(id),
        // Cùng một loại thì chỉ đổi tên. Vật đã khoanh thì giữ nét khoanh. Vật mới chạm thì đo lại theo loại mới
        box = old && (was === kind || !point) ? reachDown(photo, kind, old.box) : boxFromTap(photo, s.pose, point!, kind, find())
      push({ picked: { id, box, at: point }, pose: s.pose })
      if (old && was === kind) grow = 1
    },
    get summary() {
      return outcome().summary
    },
    get problem() {
      return outcome().problem
    },
    get canStand() {
      return outcome().canStand
    },
    get landscape() {
      return saved().landscape
    },
    stand() {
      const pose = standing(now().pose)
      if (!pose) return
      push({ ...now(), pose })
      grow = 1
    },
    result() {
      return saved().spot
    },
  }
}
