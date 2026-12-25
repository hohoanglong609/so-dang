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
/** Vẽ viền quanh một vật. hop: [trái, trên, phải, dưới] trên canvas. p: đã vẽ được mấy phần. vom: bo tròn phía trên như cổng */
export function khoanhVat(x: CanvasRenderingContext2D, hop: [number, number, number, number], u: number, p: number, o?: { vom?: boolean; mo?: number }): void
export function laVom(ten: string, hop: [number, number, number, number]): boolean
export function coDongTay(bai: BaiChup, i: number): boolean
