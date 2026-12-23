import type { AnhMay, BuocMay, ChoMay, KetQuaDo, Kieu } from './kieu.js'
export interface BaiChup {
  Q: KetQuaDo
  ma: string
  ten: string
  buoc: BuocMay[]
}
export function soanChup(anh: AnhMay, cho: ChoMay): BaiChup
export function veBuoc(
  x: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  bai: BaiChup,
  o: { i: number; s?: number; kieu?: Kieu; luoi?: boolean; chu?: boolean; goc?: number; nhap?: boolean; gon?: boolean; dau?: boolean; u?: number },
): void
export function coDongTay(bai: BaiChup, i: number): boolean
