// Kiểu dữ liệu dùng chung giữa app và bộ máy vẽ. Giá trị chữ (toan_than, trai...) là giá trị lưu trong dữ liệu, không đổi.
export type People = 1 | 2 | 3
export type Posture = 'dung' | 'tua' | 'di_chuyen' | 'ngoi' | 'ngoi_thap'
export type Framing = 'canh_rong' | 'toan_than' | 'nua_nguoi' | 'can_mat'
export type Orientation = 'doc' | 'ngang'
export type Ratio = '4:3' | '16:9' | '5:4' | '1:1'
export type Zoom = '0.5x' | '1x' | '2x' | '3x'
export type Side = 'trai' | 'giua' | 'phai'
export type Light = 'trai' | 'phai' | 'truoc' | 'sau' | 'deu'
/** Kiểu nắng. gat: nắng gắt chiếu xiên. dinh: nắng trên đỉnh đầu. mem: sáng mềm, chỗ râm. toi: chỗ tối, ban đêm */
export type Sun = 'gat' | 'dinh' | 'mem' | 'toi'
/** Cách tạo chiều sâu cho ảnh, SPEC mục 15 */
export type DepthKind = 'tach_nen' | 'tien_canh' | 'duong_dan' | 'khung_trong_khung' | 'nen_xa' | 'phan_chieu'
export type CameraHeight = 'ngang_goi' | 'ngang_hong' | 'ngang_nguc' | 'ngang_mat'
export type Place = 'cafe' | 'duong_pho' | 'thien_nhien' | 'bien' | 'kien_truc' | 'trong_nha'
export type Prop = 'ghe' | 'tuong' | 'cau_thang' | 'cua_so' | 'lan_can' | 'loi_di' | 'khong'
/** [ymin, xmin, ymax, xmax], số từ 0 đến 1000 theo ảnh */
export type Box = [number, number, number, number]
/** 'mau': người mẫu mặc đồ có màu (mặc định). 'tuong': người mẫu trắng */
export type FigureStyle = 'mau' | 'tuong'

export interface ModelGuide {
  who: string
  place: string
  legs: string
  body: string
  hands: string
  face: string
}
export interface PhotoGuide {
  framing: Framing
  orientation: Orientation
  ratio: Ratio
  zoom: Zoom
  tilt: 'thang' | 'ngua_len' | 'cui_xuong'
  compose: 'giua' | 'lech'
  light: string
  clean: string
  say: string
  move?: string
}
export interface Pose {
  id: string
  title: string
  people: People
  posture: Posture
  scenes: (Place | 'moi_noi')[]
  props: Prop[]
  model: ModelGuide[]
  photo: PhotoGuide
  safety?: string
}

/** Một tấm ảnh tổng quát đã giải mã, sẵn sàng để vẽ */
export interface OverviewPhoto {
  /** Khóa nhớ đệm. Ảnh khác nhau thì id phải khác nhau */
  id: string
  image: CanvasImageSource
  width: number
  height: number
  /** Tiêu cự quy đổi 35 mm, đọc từ EXIF. Không có thì 26 */
  focal35: number
  /** Đường ngang tầm mắt nằm ở đâu theo chiều dọc ảnh, 0 là mép trên. Cầm máy thẳng thì 0.5 */
  horizon: number
  /**
   * Tấm số mấy, bắt đầu từ 1: bài nói "Đứng lại chỗ đã chụp tấm 2 rồi mới đi".
   * null: cảnh chỉ có một tấm, bài nói "Tiến 2 bước" tính từ chỗ vừa đứng.
   * 0: ảnh minh họa, không phải chỗ thật (cảnh mẫu trong thư viện, chọn nhanh), bài nói thẳng "Đứng cách 3 bước".
   */
  number: number | null
}
export interface Depth {
  kind: DepthKind
  /** Tên vật tạo chiều sâu, viết thường: "cổng vòm", "khóm dương xỉ" */
  label: string
  /** Vật đó nằm ở đâu trên ảnh. Chỉ tach_nen được bỏ trống */
  box: Box | null
}
export interface CleanItem {
  label: string
  box: Box
}
/** Khung xương của dáng đã chỉnh tay. App chỉ cất và trả lại, không đọc bên trong. Là JSON thuần nên lưu, xuất file đều được */
export interface Figure {
  readonly [key: string]: unknown
}
/** Dáng người dùng đã chỉnh trên một dáng gốc: hình mới và năm câu mới cho người mẫu */
export interface PoseEdit {
  basePoseId: string
  figure: Figure
  model: ModelGuide[]
}
/** Cách chụp người dùng đã chỉnh. Mục nào bỏ trống thì app tự tính */
export interface ShotEdit {
  /** Cỡ khung chọn nhanh */
  framing?: Framing
  /** Khung tự kéo: cao mấy mét tại chỗ người mẫu, chân mày nằm ở phần nào của khung, tính từ góc trên bên trái, 0..1 */
  frame?: { height: number; faceX: number; faceY: number }
  orientation?: Orientation
  zoom?: Zoom
  cameraHeight?: CameraHeight
}
/** Một chỗ đứng trên một tấm ảnh */
export interface Spot {
  poseId: string
  /** Chỗ hai chân chạm sàn, 0..1 theo ảnh */
  x: number
  y: number
  /** Một mét tại chỗ đó cao bằng mấy phần chiều cao ảnh */
  scale: number
  /** Lật dáng qua gương */
  mirrored: boolean
  /** Đặt người ở cột nào của khung. null: app tự chọn theo hướng nhìn */
  side: Side | null
  light: Light
  stand: string | null
  camera: string | null
  why: string | null
  /** Chỗ AI đã đặt người, chỗ mà ba câu trên viết cho. Chỉ có khi người dùng đã dời đi */
  origin?: { x: number; y: number; scale: number }
  clean: CleanItem[]
  /** Nắng gắt hay mềm. Bỏ trống: chưa biết, app không nói gì thêm về nắng */
  sun?: Sun | null
  /** Vật trong cảnh dùng để tạo chiều sâu */
  depth?: Depth | null
  /** Góc máy thấp: máy ngang gối cho chân dài, lấy được trời và mái. Chỉ có tác dụng với dáng đứng toàn thân */
  low?: boolean
  /** Dáng đã chỉnh. Có thì mọi hình và bài dùng dáng này; poseId vẫn là dáng gốc */
  edit?: PoseEdit | null
  /** Cách chụp đã chỉnh */
  shot?: ShotEdit | null
}

export interface LessonStep {
  /** Dạng bước. Bài dáng: sai, cho, chan, nguoi, tay, mat. Bài chụp: dung, may, zoom, sau, vach, chan, ti, cot, lech, nhom, sang, don, bam */
  kind: string
  /** Tên phần, chỉ bài dáng có: Chỗ, Chân, Người, Tay, Mặt */
  part: string | null
  /** Câu chính. Nhiều người thì mỗi người một câu, theo thứ tự màu áo hồng, xanh, vàng */
  lines: string[]
  note: string | null
  /** Hình động chạy mấy giây rồi đứng yên */
  seconds: number
  /** Tự chạy thì ở lại bước này bao lâu, tính bằng mili giây */
  holdMs: number
}
export interface DrawOptions {
  step: number
  /** Đã chạy bước này mấy giây. Bỏ trống: vẽ lúc đã xong */
  time?: number
  /** Góc xoay, độ */
  angle?: number
  /** Đang kéo xoay: vẽ nháp cho kịp tay */
  draft?: boolean
  figure?: FigureStyle
  grid?: boolean
  labels?: boolean
}
export interface Lesson {
  kind: 'pose' | 'shoot'
  /** Tên dáng, hoặc tên bố cục */
  title: string
  steps: LessonStep[]
  /** Góc lúc mới mở bài */
  angle: number
  /** Bước này kéo ngang để xoay được không */
  canRotate(step: number): boolean
  clampAngle(angle: number): number
  draw(ctx: CanvasRenderingContext2D, width: number, height: number, o: DrawOptions): void
  /** Làm trước một việc nhỏ cho bước sau, gọi lúc hình đứng yên. Trả về false khi hết việc */
  prepare(step: number, width: number, height: number, o: { angle?: number; figure?: FigureStyle }): boolean
}
export interface ShootFacts {
  compositionId: string
  framing: Framing
  orientation: Orientation
  zoom: Zoom
  cameraHeight: CameraHeight
  side: Side
  move: 'tien' | 'lui' | 'yen'
  steps: number
  meters: number
  /** Gần dưới 0,8 m, mặt dễ méo */
  tooClose: boolean
  /** Khung lấn ra ngoài ảnh tổng quát */
  outside: boolean
  /** Cách tạo chiều sâu bài này đang dạy. null: không có, hoặc cách AI chọn không hợp với dáng, với khung đã tự kéo */
  depth: DepthKind | null
  /** Vật ở xa to lên mấy lần so với tấm tổng quát, vì người chụp đứng xa hơn */
  background: number
  /** Bài này luôn đặt người ở giữa (đường dẫn, khung trong khung, bóng nước), đổi Trái, Phải không có tác dụng */
  centered: boolean
  /** Vùng ảnh nằm trong khung, tính bằng điểm ảnh của ảnh tổng quát */
  frame: { x: number; y: number; width: number; height: number }
}
export interface ShootLesson extends Lesson {
  facts: ShootFacts
}
export interface Composition {
  id: string
  title: string
  dont: string
  dontWhy: string
  /** Dáng và chỗ dùng làm ví dụ, đứng trên ảnh mẫu trong public/canh-mau */
  sample: { poseId: string; scene: 'quan' | 'pho'; x: number; y: number; scale: number }
}

/* ---------- Chỉnh ngay trên hình ---------- */
/** Phần chung của hai sân chỉnh. Toạ độ tính bằng điểm ảnh CSS, gốc ở góc trên bên trái của sân */
export interface EditStage {
  resize(width: number, height: number): void
  /** Một nhịp chuyển động, ms là thời gian từ nhịp trước. Trả về true khi hình còn đang chuyển */
  tick(ms: number): boolean
  /** draft: đang kéo, vẽ nhanh cho kịp tay. Thả tay thì gọi lại một lần không draft */
  draw(ctx: CanvasRenderingContext2D, width: number, height: number, o?: { draft?: boolean; figure?: FigureStyle }): void
  /** Đặt một ngón xuống */
  grab(x: number, y: number): void
  /** Ngón đó đi tới. Trả về true khi phải vẽ lại */
  drag(x: number, y: number): boolean
  /** Sân này đọc cả đường ngón tay đi, như nét khoanh. Không có thì mỗi khung hình drag chỉ nhận chỗ cuối cùng */
  readonly traces?: boolean
  /** Nhả tay. 'tap': chỉ chạm. 'drag': có kéo */
  release(): 'tap' | 'drag' | null
  /** Bỏ phép kéo đang làm, trả hình về trước đó */
  cancel(): void
  /** Ngón thứ hai đặt xuống: x, y là điểm giữa hai ngón */
  pinchStart(x: number, y: number): void
  /** scale, dx, dy tính từ lúc pinchStart */
  pinch(scale: number, dx: number, dy: number): void
  pinchEnd(): void
  undo(): void
  redo(): void
  /** Trả về như app gợi ý */
  reset(): void
  readonly canUndo: boolean
  readonly canRedo: boolean
  /** Có khác với gợi ý của app không */
  readonly changed: boolean
  /** Đang có ngón tay kéo trên hình */
  readonly busy: boolean
  /** Chữ ngắn đang cần hiện trên hình: tên phần đang nắm, kiểu tay vừa hít vào, khung vừa được nhích */
  readonly label: string | null
}
export type BodyPart = 'dau' | 'nguoi' | 'tay' | 'chan'
export interface PosePreset {
  id: string
  title: string
  active: boolean
  /** Kiểu này đổi cả hai tay */
  bothArms: boolean
}
export interface PoseEditor extends EditStage {
  /** Phần đang chọn. null: chưa chọn gì, vòng xoay đang xoay cả người */
  readonly part: BodyPart | null
  /** Chọn phần thân. Chọn lại đúng phần đang chọn thì đổi sang tay kia, chân kia */
  pick(part: BodyPart): void
  /** Kiểu có sẵn cho phần đang chọn, đã lọc theo tư thế đứng hay ngồi */
  readonly presets: PosePreset[]
  applyPreset(id: string): void
  /** Vòng xoay nhỏ: tên việc nó đang làm, ví dụ "Xoay vai" */
  readonly turnLabel: string
  turnStart(): void
  /** Số độ tính từ turnStart */
  turn(degrees: number): void
  turnEnd(): void
  /** 'photo': trong ảnh. 'orbit': xoay 3D mọi phía */
  readonly view: 'photo' | 'orbit'
  setView(view: 'photo' | 'orbit'): void
  /** Đang xoay 3D: cho người mẫu đứng đúng hướng đang nhìn rồi về lại trong ảnh */
  keepAngle(): void
  /** Dáng nhóm: người đang chỉnh đứng sát lại hoặc xa ra, tính bằng mét */
  spread(meters: number): void
  readonly person: number
  readonly people: number
  mirror(): void
  /** Dáng gợi ý ban đầu có đang lật qua gương không */
  readonly baseMirrored: boolean
  /** Câu app sẽ nói với người mẫu về phần đang chọn */
  readonly sentence: string
  /** Trọng tâm lọt ra ngoài chân đang chống */
  readonly unstable: boolean
  result(): PoseEdit
}
export interface ShotSummary {
  /** Đứng đâu, cầm máy sao */
  stand: string
  meters: number
  steps: number
  zoom: Zoom
  /** Canh vạch nào vào đâu */
  align: string[]
  tooClose: boolean
  outside: boolean
  /** Mép khung bên nào đang cắt mất tay, vai hoặc đầu */
  cropped: 'trai' | 'phai' | null
  /** Cỡ khung: Toàn thân, Nửa người... */
  title: string
}
export interface ShotEditor extends EditStage {
  /** 'frame': khung ngắm. 'place': sa bàn chỗ đứng */
  readonly view: 'frame' | 'place'
  setView(view: 'frame' | 'place'): void
  readonly now: { framing: Framing; orientation: Orientation; zoom: Zoom; cameraHeight: CameraHeight; side: Side | null }
  setFraming(v: Framing): void
  setSide(v: Side): void
  setOrientation(v: Orientation): void
  setZoom(v: Zoom): void
  setCameraHeight(v: CameraHeight): void
  /** Tiến lại gần (số âm) hoặc lùi ra mấy bước, giữ nguyên zoom */
  walk(steps: number): void
  readonly summary: ShotSummary
  result(): { shot: ShotEdit | null; side: Side | null }
}
