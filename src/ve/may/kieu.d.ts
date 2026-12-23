// Kiểu dữ liệu bên trong bộ máy vẽ. Chỉ src/ve/index.ts dùng tới.
import type { Box, CameraHeight, DepthKind, FigureStyle, Framing, Light, Orientation, Pose, Side, Sun, Zoom } from '../types'
export interface AnhMay {
  id: string
  hinh: CanvasImageSource
  w: number
  h: number
  focal35: number
  chanTroi?: number
  tam?: number | null
}
/** Phần cách chụp người dùng tự chỉnh, ghi chú ở đầu khung-rieng.js */
export interface MayRieng {
  co?: Framing
  khung?: { cao: number; u: number; v: number }
  huong?: Orientation
  zoom?: Zoom
  cao?: CameraHeight
}
export interface ChoMay {
  id: string
  x: number
  y: number
  s: number
  lat: boolean
  ben: Side | null
  sang?: Light
  cho?: string | null
  chup?: string | null
  vi?: string | null
  don?: { ten: string; hop: Box }[]
  /** Kiểu nắng */
  nang?: Sun | null
  /** Cách tạo chiều sâu, ghi chú ở đầu chieu-sau.js */
  sau?: { loai: DepthKind; ten: string; hop: Box | null } | null
  goc?: 'thap'
  may?: MayRieng
  /** Vẽ mờ món đồ để ngồi, để tựa: chỗ này do người dùng tự đặt, chưa chắc có sẵn */
  mo?: boolean
  o?: number
}
export interface BuocMay {
  loai: string
  ten?: string
  chu?: string
  phu?: string
  dong?: string[]
  dai: number
  ms: number
}
export interface KetQuaDo {
  d: Pose
  ben: Side
  khung: { x: number; y: number; w: number; h: number }
  mat: { x: number; y: number; km: number }
  bao: [number, number, number, number]
  can: { m: number; buoc: number; gan: boolean }
  di: { huong: 'tien' | 'lui' | 'yen'; buoc: number }
  cao: CameraHeight
  thieu: boolean
  sau?: { loai: DepthKind; ten: string; phong: number; trai: boolean; K: { rieng?: boolean } }
}
export type Kieu = FigureStyle
