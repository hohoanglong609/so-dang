// Công thức cho người chụp, theo SPEC mục 7. Khác bản tham chiếu một điểm: cỡ người đo thẳng từ hình 3D của dáng.
export const DAI = 34.61,
  NGAN = 25.96,
  BUOC = 0.7
// Tiêu cự thật của iPhone 14 Pro Max (trang thông số của Apple)
export const ZOOM_MM = { '0.5x': 13, '1x': 24, '2x': 48, '3x': 77 }
const TI = { '4:3': 4 / 3, '16:9': 16 / 9, '5:4': 5 / 4, '1:1': 1 }
export const tiLe = (g) => (g.orientation === 'doc' ? 1 / TI[g.ratio] : TI[g.ratio]) // rộng / cao
export const caoCamBien = (doc, asp) => Math.min(doc ? DAI : NGAN, (doc ? NGAN : DAI) / asp)
const NUA = { dung: 0.62, tua: 0.62, di_chuyen: 0.62, ngoi: 0.52, ngoi_thap: 0.42 },
  CAN = 0.34
const CAO = {
  dung: { canh_rong: 'ngang_nguc', toan_than: 'ngang_hong', nua_nguoi: 'ngang_mat', can_mat: 'ngang_mat' },
  ngoi: { toan_than: 'ngang_mat', nua_nguoi: 'ngang_mat', can_mat: 'ngang_nguc' },
  ngoi_thap: { toan_than: 'ngang_goi', nua_nguoi: 'ngang_goi', can_mat: 'ngang_goi' },
}
export const caoMay = (d) => (CAO[d.posture] ?? CAO.dung)[d.photo.framing] ?? CAO.dung[d.photo.framing]
export const CAO_TRONG_CANH = 0.36 // cảnh rộng: người cao chừng một phần ba khung
// matM: chân mày cao bao nhiêu mét so với chỗ đặt chân; rongM: bề ngang cả nhóm, dauM: bề ngang các đầu, đo từ hình 3D
export function khungCaoM(d, matM, rongM = 0, bodyM = 1.6, dauM = 0) {
  const g = d.photo
  if (g.framing === 'canh_rong') return (matM + 0.12) / CAO_TRONG_CANH
  let f = g.framing === 'toan_than' ? matM / (0.92 - 1 / 3) : ((g.framing === 'nua_nguoi' ? NUA[d.posture] : CAN) * bodyM - 0.07 * bodyM) / (2 / 3)
  if (d.people > 1) f = Math.max(f, (g.framing === 'can_mat' ? Math.max(dauM, 0.35 * d.people) : Math.max(rongM, 0.5 * d.people)) / 0.86 / tiLe(g))
  else if (g.framing === 'toan_than') f = Math.max(f, rongM / 0.86 / tiLe(g))
  return f
}
export const cachDung = (d, khungM) => {
  const m = (khungM * ZOOM_MM[d.photo.zoom]) / caoCamBien(d.photo.orientation === 'doc', tiLe(d.photo))
  return { m, buoc: Math.max(1, Math.round(m / BUOC)), gan: m < 0.8 }
}
export const diMayBuoc = (dangCach, canCach) => {
  const e = dangCach - canCach,
    n = Math.round(Math.abs(e) / BUOC)
  return { huong: n === 0 ? 'yen' : e > 0 ? 'tien' : 'lui', buoc: n }
}
