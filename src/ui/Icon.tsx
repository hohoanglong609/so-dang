// Biểu tượng SVG nét 2 px, lấy từ mau/man-hinh/man-hinh.ts.
const PATHS = {
  back: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  add: 'M12 5v14M5 12h14',
  scene: 'M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3M8.8 12a3.2 3.2 0 1 0 6.4 0 3.2 3.2 0 1 0-6.4 0',
  pose: 'M10.2 4.4a2.2 2.2 0 1 0 4.4 0 2.2 2.2 0 1 0-4.4 0M12 9.2 9.4 14l2.6 2-1 5M12 9.2l3.6 2.6 2.4-2.4M12 9.2 8.4 10.6 7 14M12 16l3.4 1.6.8 3.6',
  gear: 'M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M5.6 18.4l1.7-1.7M16.7 7.3l1.7-1.7',
  search: 'M4 10.5a6.5 6.5 0 1 0 13 0 6.5 6.5 0 1 0-13 0M15.3 15.3 20 20',
  heart: 'M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z',
  /** Nút mở trình đơn của trang trong Safari, vẽ theo hướng dẫn iPhone của Apple */
  lines: 'M4 7h16M4 12h16M4 17h10',
}
export type IconName = keyof typeof PATHS
export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
