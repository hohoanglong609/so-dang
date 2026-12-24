// Đọc tên máy và trình duyệt từ chuỗi userAgent.

/** Đúng Safari trên iPhone: chỉ có Version, Mobile, Safari đứng liền nhau. Chrome, Edge, Zalo chen tên của mình vào giữa hoặc bỏ bớt */
export const isIphoneSafari = (ua: string): boolean => /\(iPhone;.* Version\/[\d.]+ Mobile\/\w+ Safari\/[\d.]+$/.test(ua)

const major = (version: string) => Number.parseInt(version, 10)
/**
 * Phiên bản iOS, null khi không phải iPhone.
 * Từ iOS 26, Safari để số iPhone OS đứng yên ở 18.x, số thật nằm ở Version (https://bugs.webkit.org/show_bug.cgi?id=298473).
 * App đã cài thì không có Version, chỉ còn cách xem máy có thứ mới của đời nào (engine, 0 là không biết)
 */
export function iosVersion(ua: string, engine: number): string | null {
  const os = /iPhone OS ([\d_]+)/.exec(ua)?.[1]?.replaceAll('_', '.'),
    version = / Version\/([\d.]+)/.exec(ua)?.[1]
  if (!os) return null
  if (version && major(version) > major(os)) return version
  return engine > major(os) ? `${engine} trở lên` : os
}
