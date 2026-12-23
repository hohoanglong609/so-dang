// Đặt người mẫu vào ảnh cảnh: từ khung bao AI trả về, hoặc chỗ mặc định khi không có AI.
// Chỗ đứng: { id, x, y, s, lat, ben }. x, y là chỗ hai chân trên ảnh (0..1); s là số phần chiều cao ảnh ứng với một mét tại chỗ đó.
import { layDang, mayCuaAnh, kep } from './hinh.js'
export const CAO_MAY_CANH = 1.5 // ảnh tổng quát chụp với máy ngang tầm mắt, khoảng 1,5 m
// Đứng trên mặt sàn thì cỡ người chỉ phụ thuộc chân nằm dưới đường chân trời bao xa
export const coTheoSan = (anh, y, caoMay = CAO_MAY_CANH) => (y - (anh.chanTroi ?? 0.5)) / caoMay

// box: [ymin, xmin, ymax, xmax], 0..1000, bao cả người từ đỉnh đầu tới bàn chân. Dò tới khi hình 3D vừa khít khung bao
export function datTheoHop(anh, cho, box) {
  const c = { ...cho },
    D = layDang(c.id, c.lat),
    L = D.nguoi.flatMap((n) => n.L),
    [t, l, d, r] = box.map((v) => v / 1000)
  c.s = kep((d - t) / D.hop[4], 0.05, 0.9)
  c.y = d
  c.x = (l + r) / 2
  for (let k = 0; k < 5; k++) {
    const { may } = mayCuaAnh(anh, c)
    let x0 = 9e9,
      x1 = -9e9,
      y0 = 9e9,
      y1 = -9e9
    for (const m of L)
      for (let i = 0; i < m.P.length; i += 60) {
        const q = may(m.P[i], m.P[i + 1], m.P[i + 2])
        x0 = Math.min(x0, q[0])
        x1 = Math.max(x1, q[0])
        y0 = Math.min(y0, q[1])
        y1 = Math.max(y1, q[1])
      }
    c.s = kep((c.s * (d - t) * anh.h) / (y1 - y0), 0.05, 0.9)
    c.y += d - y1 / anh.h
    c.x += (l + r) / 2 - (x0 + x1) / 2 / anh.w
  }
  return c
}

// AI ước cỡ người bằng mắt nên hay lệch một chút. Lệch dưới 28% thì lấy cỡ đúng theo mặt sàn; lệch nhiều hơn thì giữ nguyên, vì có thể người đang đứng trên bậc cao
export function chinhTheoSan(anh, cho, caoMay = CAO_MAY_CANH) {
  const dung = coTheoSan(anh, cho.y, caoMay),
    k = dung > 0.02 ? cho.s / dung : 0
  return k > 0.78 && k < 1.28 ? { ...cho, s: dung, nghi: false } : { ...cho, nghi: k < 0.6 || k > 1.75 }
}

const MAC_DINH = {
  1: ['dung-tay-dut-tui', 'di-roi-ngoai-lai', 'gio-thoi-toc'],
  2: ['hai-nguoi-di-canh-nhau', 'hai-nguoi-khoac-vai', 'hai-nguoi-cham-dau'],
  3: ['ba-nguoi-buoc-toi', 'ba-nguoi-vai-chong-vai', 'ba-nguoi-chum-dau'],
}
// Ba chỗ hợp mọi nơi. ids: đổi dáng khác thì truyền vào
export function choMacDinh(soNguoi, anh, ids = MAC_DINH[soNguoi]) {
  const h = anh.chanTroi ?? 0.5,
    xa = anh.w < anh.h ? [0.34, 0.3, 0.3] : [0.45, 0.41, 0.41]
  return ids.slice(0, 3).map((id, i) => {
    const y = Math.min(0.97, h + xa[i])
    return { id, x: [0.5, 0.22, 0.78][i], y, s: (y - h) / CAO_MAY_CANH, ben: null, lat: false, sang: 'deu' }
  })
}
