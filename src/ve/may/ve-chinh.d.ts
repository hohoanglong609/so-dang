import type { FigureStyle, ModelGuide } from '../types'
import type { AnhMay, ChoMay } from './kieu.js'
export type Phan = 'dau' | 'nguc' | 'hong' | 'tay' | 'khuyu' | 'chan' | 'goi'
export interface DangChinh {
  tu: string
  lat: boolean
  do: string
  rong?: number
  moDuoi?: number
  latDo: boolean
  caoDo: number
  nguoi: Record<string, unknown>[]
  model: ModelGuide[]
}
export interface SanDang {
  S: { ai: number; chon: { phan: Phan; ben: 'L' | 'R' | null } | null; kieu: 'anh' | '3d'; nhan: string | null; nguoi: Record<string, unknown>[]; lui: string[]; toi: string[] }
  doCo(w: number, h: number): void
  nhip(ms: number): boolean
  nhayToi(): void
  ve(x: CanvasRenderingContext2D, w: number, h: number, o: { nhap?: boolean; kieuAo?: FigureStyle; chiHinh?: boolean }): void
  bat(x: number, y: number): string
  toi(x: number, y: number): boolean
  tha(): 'cham' | 'keo' | null
  bo(): void
  batChum(x: number, y: number): void
  chum(k: number, dx: number, dy: number): void
  thaChum(): void
  chonPhan(nhom: 'dau' | 'nguoi' | 'tay' | 'chan'): void
  nhomPhan(): 'dau' | 'nguoi' | 'tay' | 'chan' | null
  kieuDang(): { id: string; ten: string; dang: boolean; haiTay: boolean }[]
  apKieu(id: string): void
  batXoay(): void
  xoay(do_: number): void
  thaXoay(): void
  lui(): boolean
  tien(): boolean
  doiKieu(k: 'anh' | '3d'): void
  layHuong(): void
  sat(m: number): void
  lat(): void
  veGoc(): void
  daChinh(): boolean
  cauDangNoi(): string
  ketQua(): DangChinh
  tenXoay(): string
  deNga(): boolean
  dangKeo(): string | null
  /** Dáng gốc lúc mở có đang lật không */
  latGoc: boolean
  cho(): { phan: Phan | 'vong'; ben?: 'L' | 'R' | null; px: number[] }[]
}
export function moChinh(o: { anh: AnhMay; cho: ChoMay }): SanDang
