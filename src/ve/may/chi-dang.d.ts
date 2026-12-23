import type { Pose } from '../types'
import type { BuocMay, ChoMay, Kieu } from './kieu.js'
export interface BaiDang {
  d: Pose
  buoc: BuocMay[]
  ve(x: CanvasRenderingContext2D, w: number, h: number, o: { i: number; s?: number; goc?: number; kieu?: Kieu; nhap?: boolean; u?: number }): void
  chuan(i: number, o: { w: number; h: number; goc: number; kieu: Kieu; u: number }): boolean
}
export function soanDang(cho: ChoMay): BaiDang
