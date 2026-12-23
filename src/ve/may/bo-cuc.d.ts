import type { Pose, Side } from '../types'
import type { ChoMay } from './kieu.js'
export const BO_CUC: Record<string, { ten: string; mau: [string, 'quan' | 'pho', number, number]; dung: [string, string, string]; may?: [string, string, string] }>
export function benHop(d: Pose, cho: ChoMay): Side
