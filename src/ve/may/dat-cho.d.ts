import type { Box, People } from '../types'
import type { AnhMay, ChoMay } from './kieu.js'
export function coTheoSan(anh: AnhMay, y: number, caoMay?: number): number
export function datTheoHop(anh: AnhMay, cho: ChoMay, box: Box): ChoMay
export function choMacDinh(soNguoi: People, anh: AnhMay, ids?: string[]): ChoMay[]
