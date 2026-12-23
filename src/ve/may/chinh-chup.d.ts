import type { CameraHeight, FigureStyle, Framing, Orientation, Side, Zoom } from '../types'
import type { AnhMay, ChoMay, KetQuaDo, MayRieng } from './kieu.js'
export interface SanChup {
  S: { kieu: 'khung' | 'dung'; hit: { u?: number; v?: number; ten?: string } | null; nhac: string | null; lui: string[]; toi: string[]; cho?: { nguoi: number[]; may: number[]; met: number[]; cao: number } }
  Q(): KetQuaDo
  chup(): ChoMay
  doCo(w: number, h: number): void
  ve(x: CanvasRenderingContext2D, w: number, h: number, o: { nhap?: boolean; kieuAo?: FigureStyle }): void
  nhip(ms: number): boolean
  trongKhung(): { left: number; top: number; width: number; height: number }
  bat(x: number, y: number): string
  toi(x: number, y: number): boolean
  tha(): 'cham' | 'keo' | null
  bo(): void
  batChum(x: number, y: number): void
  chum(k: number, dx: number, dy: number): void
  thaChum(): void
  datCo(co: Framing): void
  datBen(ben: Side): void
  datHuong(huong: Orientation): void
  datZoom(zoom: Zoom): void
  datCao(cao: CameraHeight): void
  buoc(n: number): void
  veGoc(): void
  lui(): void
  tien(): void
  doiKieu(k: 'khung' | 'dung'): void
  tomTat(): { dung: string; xa: number; buoc: number; zoom: Zoom; canh: string[]; gan: boolean; thieu: boolean; cat: 'trai' | 'phai' | null; ten: string }
  dangKeo(): string | null
  dangChon(): { co: Framing; huong: Orientation; zoom: Zoom; cao: CameraHeight; ben: Side | null }
  daChinh(): boolean
  ketQua(): { may: MayRieng | null; ben: Side | null }
}
export function moChinhChup(o: { anh: AnhMay; cho: ChoMay }): SanChup
