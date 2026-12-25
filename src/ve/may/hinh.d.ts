import type { Pose } from '../types'
import type { AnhMay, ChoMay, Kieu, KetQuaDo } from './kieu.js'
export const theoId: Record<string, Pose>
export function layDang(id: string, lat?: boolean, tho?: number): unknown
export function daCo(id: string, lat?: boolean, tho?: number): boolean
export function mayCuaAnh(anh: AnhMay, cho: ChoMay): { D: number; f: number; cao: number; cao0: number; k0: number; may(x: number, y: number, z: number): [number, number, number] }
export function doChup(anh: AnhMay, cho: ChoMay): KetQuaDo
export function vungCaCanh(anh: AnhMay, tiLe: number): [number, number, number, number]
export function veTrenAnh(
  x: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  o: { anh: AnhMay; ds: ChoMay[]; chon: number; V: [number, number, number, number]; kieu?: Kieu; nhap?: boolean; dem?: boolean; khung?: boolean; duoi?: (() => void) | null; soDau?: number; u?: number },
): KetQuaDo
/** Viết một nhãn chữ nền tròn hai đầu, tâm ở (cx, cy). bien: [trái, trên, phải, dưới], nhãn không ra khỏi vùng này */
export function nhan(
  x: CanvasRenderingContext2D,
  chu: string,
  cx: number,
  cy: number,
  u: number,
  o?: { nen?: string; mau?: string; co?: number; neo?: 'giua' | 'trai' | 'phai'; bien?: [number, number, number, number] | null },
): [number, number, number, number]
/** Bảng màu của hình vẽ */
export const M: Record<'nen' | 'khung' | 'nhan' | 'nhat' | 'muc' | 'don' | 'sang', string>
export function veDang(
  x: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  o: { id: string; lat?: boolean; tho?: number; nen?: boolean; net2?: number; le?: [number, number]; u?: number; kieu?: Kieu; goc?: number },
): unknown
