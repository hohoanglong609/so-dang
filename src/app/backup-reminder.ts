import { z } from 'zod'

const validDate = z.union([z.iso.date(), z.iso.datetime({ offset: true })])
const timestamp = (value?: string) => value && validDate.safeParse(value).success ? Date.parse(value) : NaN

export const SNOOZE_KEY = 'so-dang.nhac-sao-luu', DAYS = 30

export function shouldRemind(o: { scenes: number; oldestAt?: string; lastExportAt?: string; snoozedAt?: string; now: Date }): boolean {
  const cutoff = o.now.getTime() - DAYS * 86_400_000
  return o.scenes >= 3 && timestamp(o.lastExportAt ?? o.oldestAt) < cutoff &&
    (o.snoozedAt === undefined || timestamp(o.snoozedAt) <= cutoff)
}

export const snoozedAt = (): string | undefined => {
  try {
    return localStorage.getItem(SNOOZE_KEY) ?? undefined
  } catch {
    return undefined
  }
}

export function snooze(now = new Date()): void {
  try {
    localStorage.setItem(SNOOZE_KEY, now.toISOString())
  } catch {
    // Vẫn ẩn trong lần mở này.
  }
}
