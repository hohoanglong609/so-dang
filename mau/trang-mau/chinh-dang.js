// Chỉnh dáng bằng tay: kéo một điểm trên người thì tính ra khung xương mới. Chỉ có phép tính, không vẽ gì.
// Người mẫu p theo đúng khuôn trong dang.js. Mọi hàm trả về p mới, không sửa p cũ.
// Tay chân không co giãn, chân không lún sàn, tay không lọt vào người: ba điều này do file này giữ.
import { VT, XUONG, dungKhop, thanhKhoi, doKhoang, vuon } from './nguoi-mau.js'

const { rad, add, sub, dot, cross, len, unit, mix, ry, trong } = VT
const { abs, min, max, sqrt, sin, cos, acos, atan2, hypot, PI } = Math
const Y = XUONG
const kep = (v, a, b) => max(a, min(b, v))
const muot = (t) => ((t = kep(t, 0, 1)), t * t * (3 - 2 * t))
const doGoc = (r) => (r * 180) / PI
const nhan = (v, s) => [v[0] * s, v[1] * s, v[2] * s]
const BEN = { L: -1, R: 1 }
export const KIA = { L: 'R', R: 'L' }

export const saoDang = (p) => JSON.parse(JSON.stringify(p))
export const khopCua = (p) => dungKhop(p, p.cao ?? 1.6)

/* ---------- Toạ độ ---------- */
// Khung xương viết lúc người quay mặt về máy, đứng ở gốc toạ độ. "Riêng" là toạ độ đó, "chung" là toạ độ trong cảnh.
const vaoRieng = (p, w) => {
  const S = (p.cao ?? 1.6) / 1.6
  return ry([w[0] / S - (p.x ?? 0), (w[1] - (p.dat ?? 0)) / S, w[2] / S - (p.z ?? 0)], -(p.xoay ?? 0))
}
const huongRieng = (p, h) => ry(h, -(p.xoay ?? 0))
const goc180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180

/* ---------- Lật qua gương ---------- */
const lat3 = (v) => v && [-v[0], v[1], v[2]]
export function latDang(p) {
  const q = saoDang(p)
  const tay = (t) =>
    t && {
      ...t,
      at: t.at?.replace(/[LR]$/, (c) => KIA[c]),
      den: lat3(t.den),
      off: lat3(t.off),
      ngon: lat3(t.ngon),
      long: lat3(t.long),
      khuyu: lat3(t.khuyu),
      huong: t.huong?.map(lat3),
    }
  const ben = (b) =>
    b && {
      ...b,
      chan: b.chan && [-b.chan[0], ...b.chan.slice(1)],
      goi: lat3(b.goi),
      huongMui: lat3(b.huongMui),
      mui: b.mui == null ? undefined : -b.mui,
      tay: tay(b.tay),
    }
  const doi = (v) => v && [v[0], -v[1], -v[2]]
  return saoDang({
    ...q,
    x: q.x && -q.x,
    xoay: q.xoay && -q.xoay,
    than: doi(q.than),
    hong: doi(q.hong),
    nhin: q.nhin && [-q.nhin[0], q.nhin[1], -q.nhin[2]],
    ly: lat3(q.ly),
    L: ben(q.R),
    R: ben(q.L),
  })
}

/* ---------- Các điểm nắm ---------- */
export function diemNam(p, J = khopCua(p)) {
  const S = J.S,
    K = J.K,
    D = (o, F, v) => add(J[o], trong(F, v), S),
    ds = [
      { phan: 'dau', ben: null, diem: D('dau', K.dau, [0, 0.128, -0.01]) },
      { phan: 'nguc', ben: null, diem: D('goc', K.vai, [0, -0.075, 0.075]) },
      { phan: 'hong', ben: null, diem: D('hongG', K.eo, [0, 0.03, 0.112]) },
    ]
  for (const s of ['L', 'R'])
    ds.push(
      { phan: 'tay', ben: s, diem: p[s].tay?.tui ? J['tay' + s] : add(J['tay' + s], K['tay' + s].u, 0.055 * S) },
      { phan: 'khuyu', ben: s, diem: J['khuyu' + s] },
      { phan: 'goi', ben: s, diem: J['goi' + s] },
      { phan: 'chan', ben: s, diem: add(J['co' + s], K['ban' + s].f, 0.07 * S) },
    )
  return ds
}
// Khớp thật sự đi theo ngón tay khi kéo một điểm nắm
const KHOP = { dau: 'dau', nguc: 'goc', hong: 'hongG', khuyu: 'khuyu', goi: 'goi', chan: 'co' }
export const khopKeo = (J, phan, ben) => (phan === 'tay' ? longTay(J, ben) : J[KHOP[phan] + (ben ?? '')])

// Đường nhìn gặp phần thân nào trước. tia: { o, h }, h dài 1 và đi ra xa máy
export function chamVao(ds, tia, tu = 0.3, den = 9) {
  let kq = null
  ds.forEach((n, i) => {
    for (const G of n.G) {
      const d = doKhoang([G])
      let t = tu
      for (let k = 0; k < 60 && t < (kq?.t ?? den); k++) {
        const e = d(add(tia.o, tia.h, t))
        if (e < 0.004) {
          kq = { t, i, bo: G.bo, ben: G.ben, diem: add(tia.o, tia.h, t) }
          break
        }
        t += max(0.004, e * 0.92)
      }
    }
  })
  return kq
}
// Từ chỗ chạm trên người suy ra điểm nắm gần nhất của đúng phần thân đó
export function namGan(p, J, cham) {
  const gan = (a, b) => len(sub(cham.diem, a)) - len(sub(cham.diem, b))
  if (cham.bo === 'mat') return { phan: 'dau', ben: null }
  if (cham.bo === 'nguoi') return { phan: gan(mix(J.goc, J.nguc, 0.5), mix(J.hongG, J.eo, 0.35)) < 0 ? 'nguc' : 'hong', ben: null }
  const s = cham.ben
  if (!s) return null
  if (cham.bo === 'tay') return { phan: gan(add(J['tay' + s], J.K['tay' + s].u, 0.05), J['khuyu' + s]) < 0 ? 'tay' : 'khuyu', ben: s }
  return { phan: gan(J['co' + s], J['goi' + s]) < 0 ? 'chan' : 'goi', ben: s }
}

/* ---------- Kiểu tay, chân, người, đầu có sẵn ---------- */
const ngoi = (p) => p.ghe != null
const thap = (p) => ngoi(p) && p.ghe < 0.3
const xom = (p) => thap(p) && p.ghe >= 0.06
// k: -1 là tay ở bên trái màn hình lúc người quay mặt về máy, 1 là bên phải
export const KIEU_TAY = [
  {
    id: 'buong',
    ten: 'Buông',
    cau: 'buông tự nhiên',
    dk: (p) => !thap(p),
    tay: (k, s, J, p) => ({ den: [0.235 * k, hongRieng(p, J)[1] - 0.06, 0.04] }),
  },
  {
    id: 'tui',
    ten: 'Đút túi',
    cau: 'đút túi quần',
    dk: (p) => !ngoi(p),
    hit: 1,
    tay: (k, s) => ({ at: 'hong' + s, off: [0.065 * k, 0, 0.055], tui: 1, khuyu: [1.2 * k, 0, -0.9] }),
  },
  {
    id: 'hong',
    ten: 'Chống hông',
    cau: 'chống hông',
    dk: (p) => !thap(p),
    hit: 1,
    tay: (k, s) => ({
      at: 'hong' + s,
      off: [0.093 * k, 0.082, -0.012],
      ngon: [-0.3 * k, -0.42, 0.86],
      long: [-1 * k, -0.15, -0.3],
      khuyu: [1 * k, 0.05, -0.42],
      nam: 0.55,
    }),
  },
  {
    id: 'cam',
    ten: 'Chống cằm',
    cau: 'chống nhẹ dưới cằm',
    hit: 1,
    tay: (k) => ({ at: 'cam', off: [0.028 * k, -0.06, 0], ngon: [-0.35 * k, 1, 0.1], long: [0, 0.2, -1], khuyuVai: [0.5 * k, -1, 0.35], nam: 0.9 }),
  },
  {
    id: 'ma',
    ten: 'Chạm má',
    cau: 'chạm nhẹ lên má',
    hit: 1,
    tay: (k) => ({
      at: 'ma',
      off: [0.06 * k, -0.105, 0.004],
      ngon: [-0.02 * k, 1, -0.16],
      long: [-0.85 * k, 0, -0.5],
      khuyuVai: [0.6 * k, -1, 0],
      nam: 0.25,
    }),
  },
  {
    id: 'toc',
    ten: 'Vuốt tóc',
    cau: 'vuốt tóc',
    hit: 1,
    tay: (k) => ({ at: 'toc', off: [0.1 * k, -0.015, 0], ngon: [-0.35 * k, 0.85, -0.5], long: [-1 * k, 0, 0], khuyu: [1 * k, -0.5, 0.3] }),
  },
  {
    id: 'nang',
    ten: 'Che nắng',
    cau: 'che nắng trên trán',
    tay: (k) => ({
      at: 'toc',
      off: [0.115 * k, 0.018, 0.075],
      ngon: [-0.93 * k, 0.16, 0.32],
      long: [0.1 * k, -1, 0.1],
      khuyu: [1 * k, -0.45, 0.35],
      nam: 0.15,
    }),
  },
  {
    id: 'gay',
    ten: 'Sau gáy',
    cau: 'đặt sau gáy',
    tay: (k) => ({
      at: 'goc',
      off: [0.075 * k, 0.1, -0.075],
      ngon: [-0.85 * k, 0.2, -0.35],
      long: [-0.3 * k, 0, 1],
      khuyu: [1 * k, 0.25, 0.3],
      nam: 0.5,
    }),
  },
  {
    id: 'nguc',
    ten: 'Đặt lên ngực',
    cau: 'đặt trước ngực',
    hit: 1,
    tay: (k) => ({
      at: 'nguc',
      theo: 'nguc',
      off: [0.03 * k, 0.035, 0.022],
      ngon: [-0.86 * k, 0.45, 0],
      long: [0, 0, -1],
      khuyu: [0.75 * k, -1, 0.1],
    }),
  },
  {
    id: 'vaikia',
    ten: 'Lên vai kia',
    cau: 'đặt lên vai kia',
    hit: 1,
    tay: (k, s) => ({
      at: 'vai' + KIA[s],
      off: [0.06 * k, 0.06, 0.07],
      ngon: [-0.9 * k, 0.35, -0.3],
      long: [0, -0.5, -1],
      khuyu: [0.4 * k, -1, 0.7],
    }),
  },
  {
    id: 'taykia',
    ten: 'Nắm tay kia',
    cau: 'nắm nhẹ khuỷu tay kia',
    dk: (p, s) => !['khuyu' + s, 'tay' + s].includes(p[KIA[s]].tay?.at),
    hit: 1,
    tay: (k, s) => ({
      at: 'khuyu' + KIA[s],
      off: [0.055 * k, -0.03, 0.052],
      ngon: [-0.9 * k, -0.1, -0.42],
      long: [-0.2 * k, 0, -1],
      khuyu: [0.6 * k, -1, 0.1],
      nam: 0.7,
    }),
  },
  {
    id: 'goi',
    ten: 'Lên gối',
    cau: 'đặt trên gối',
    dk: (p) => ngoi(p),
    hit: 1,
    tay: (k, s) => ({ at: 'goi' + s, off: [0.01 * k, 0.085, -0.11], ngon: [-0.2 * k, -0.3, 0.9], long: [0, -1, 0], khuyu: [1 * k, -0.3, -0.5] }),
  },
  {
    id: 'dui',
    ten: 'Lên đùi',
    cau: 'để lỏng trên đùi',
    dk: (p) => ngoi(p) && !thap(p),
    tay: (k, s) => ({ at: 'goi' + s, off: [-0.02 * k, 0.095, -0.24], ngon: [-0.4 * k, -0.15, 0.9], long: [0, -1, 0], khuyu: [1 * k, -0.2, -0.6] }),
  },
  {
    id: 'chongsau',
    ten: 'Chống ra sau',
    cau: 'chống ra sau',
    dk: (p) => ngoi(p),
    hit: 1,
    tay: (k, s, J, p) => ({
      den: [0.27 * k, p.ghe + 0.022, p.ghe > 0.3 ? -0.27 : -0.34],
      ngon: [0.4 * k, -0.15, -0.65],
      long: [0, -1, 0],
      khuyu: [0.6 * k, 0, -0.6],
    }),
  },
  {
    id: 'saulung',
    ten: 'Sau lưng',
    cau: 'để ra sau lưng',
    dk: (p) => !ngoi(p),
    tay: (k, s, J, p) => ({
      den: [0.06 * k, hongRieng(p, J)[1] + 0.05, -0.155],
      ngon: [-1 * k, -0.15, 0],
      long: [0, 0, 1],
      khuyu: [1 * k, -0.1, -0.7],
      nam: 0.5,
    }),
  },
  {
    id: 'vay',
    ten: 'Vẫy tay',
    cau: 'giơ lên vẫy',
    tay: (k, s, J, p) => ({
      den: add(vaiRieng(p, J, s), [0.13 * k, 0.19, 0.14]),
      ngon: [0.1 * k, 1, 0.05],
      long: [-0.1 * k, 0, 1],
      khuyu: [0.8 * k, -1, 0],
      nam: 0.12,
    }),
  },
  {
    id: 'gio',
    ten: 'Giơ cao',
    cau: 'giơ lên cao',
    tay: (k, s, J, p) => ({
      den: add(vaiRieng(p, J, s), [0.12 * k, 0.46, 0.03]),
      ngon: [0.05 * k, 1, 0.05],
      long: [-0.4 * k, 0, 1],
      khuyu: [1 * k, 0, 0.1],
      nam: 0.15,
    }),
  },
]
const khoanh = (L) =>
  L
    ? { at: 'nguc', theo: 'nguc', off: [0.05, -0.044, 0.085], ngon: [0.75, 0.5, -0.25], long: [-0.3, -0.2, -1], khuyu: [-0.55, -1, 0.3], nam: 0.5 }
    : { at: 'nguc', theo: 'nguc', off: [-0.045, -0.104, 0.035], ngon: [-1, 0.05, -0.75], long: [0, 0, -1], khuyu: [0.55, -1, 0.3] }
export const KIEU_HAI_TAY = [
  { id: 'khoanh', ten: 'Khoanh tay', cau: 'Khoanh hai tay trước ngực', tay: (k) => khoanh(k < 0) },
  {
    id: 'dan',
    ten: 'Đan tay trước',
    cau: 'Hai tay đan nhẹ phía trước',
    dk: (p) => !ngoi(p),
    tay: (k, s, J, p) => ({
      den: [0.04 * k, hongRieng(p, J)[1] - 0.015, 0.185 + (k > 0 ? 0.018 : 0)],
      ngon: [-0.75 * k, -0.62, 0.1],
      long: [-0.3 * k, 0.1, -1],
      khuyu: [0.8 * k, 0, -0.5],
      nam: 0.5,
    }),
  },
  {
    id: 'chapsau',
    ten: 'Chắp sau lưng',
    cau: 'Hai tay chắp sau lưng',
    dk: (p) => !ngoi(p),
    tay: (k, s, J, p) => KIEU_TAY.find((q) => q.id === 'saulung').tay(k, s, J, p),
  },
  {
    id: 'omgoi',
    ten: 'Ôm gối',
    cau: 'Hai tay ôm quanh gối',
    dk: (p) => thap(p),
    tay: (k, s, J, p) => {
      const g = vaoRieng(p, mix(J.goiL, J.goiR, 0.5))
      return {
        den: [0.075 * k, g[1] - 0.15, g[2] + 0.075 + (k > 0 ? 0.012 : 0)],
        ngon: [-1 * k, -0.1, 0.1],
        long: [0, 0, -1],
        khuyu: [1 * k, -0.2, 0],
      }
    },
  },
  {
    id: 'dang',
    ten: 'Dang hai tay',
    cau: 'Dang hai tay sang hai bên',
    tay: (k, s, J, p) => ({
      den: add(vaiRieng(p, J, s), [0.43 * k, -0.1, 0.03]),
      ngon: [1 * k, -0.05, 0.12],
      long: [0, -0.4, 1],
      khuyu: [0.2 * k, -1, -0.3],
      nam: 0.15,
    }),
  },
  { id: 'haima', ten: 'Ôm má', cau: 'Hai tay chạm nhẹ lên má', tay: (k) => KIEU_TAY.find((q) => q.id === 'ma').tay(k) },
]
const hongRieng = (p, J) => vaoRieng(p, J.hongG)
const vaiRieng = (p, J, s) => vaoRieng(p, J['vai' + s])

// Chân: kiểu nào cũng đặt lại cả hai chân, s là chân đang chọn
const san = (p) => min(p.L.chan?.[2] ?? 0, p.R.chan?.[2] ?? 0)
export const KIEU_CHAN = [
  {
    id: 'deu',
    ten: 'Đứng đều',
    cau: 'Hai chân đứng gần nhau, gối thả lỏng',
    dk: (p) => !ngoi(p),
    hong: () => [0, 0, 0],
    chan: (k) => [{ chan: [0.09 * k, 0] }, { chan: [-0.09 * k, 0] }],
  },
  {
    id: 'nghi',
    ten: 'Dồn một chân',
    cau: 'Dồn trọng lượng một chân, chân kia thả lỏng',
    dk: (p) => !ngoi(p),
    hong: (k) => [0, 5 * k, 0],
    chan: (k) => [
      { chan: [0.13 * k, 0.15], got: 0.03, mui: 28 * k },
      { chan: [-0.05 * k, -0.03], mui: -18 * k },
    ],
  },
  {
    id: 'cheo',
    ten: 'Bắt chéo',
    cau: 'Bắt chéo một chân ra trước',
    dk: (p) => !ngoi(p),
    hong: (k) => [0, 3 * k, 0],
    chan: (k) => [
      { chan: [-0.035 * k, 0.15], got: 0.02, mui: -10 * k },
      { chan: [0.045 * k, 0], mui: 8 * k },
    ],
  },
  {
    id: 'buoc',
    ten: 'Bước tới',
    cau: 'Bước một chân ra trước, gót chân sau nhấc lên',
    dk: (p) => !ngoi(p),
    hong: () => [0, 0, 0],
    chan: (k) => [
      { chan: [0.05 * k, 0.29], huongMui: [0.05 * k, 0.28, 0.95] },
      { chan: [-0.05 * k, -0.29], got: 0.1 },
    ],
  },
  {
    id: 'coi',
    ten: 'Co gối',
    cau: 'Co một gối lên, đứng bằng chân kia',
    dk: (p) => !ngoi(p),
    hong: () => [0, 0, 0],
    chan: (k) => [
      { chan: [0.05 * k, 0.03, 0.3], nhac: 1, goi: [0.1 * k, 0.1, 1], huongMui: [0, -0.72, 0.69] },
      { chan: [-0.05 * k, 0], mui: -10 * k },
    ],
  },
  {
    id: 'cosau',
    ten: 'Co chân ra sau',
    cau: 'Co một chân ra sau, đứng bằng chân kia',
    dk: (p) => !ngoi(p),
    hong: () => [0, 0, 0],
    chan: (k) => [
      { chan: [0.07 * k, -0.33, 0.3], nhac: 1, goi: [0.05 * k, -0.4, 1], huongMui: [0, -0.94, -0.34] },
      { chan: [-0.045 * k, 0], mui: -8 * k },
    ],
  },
  {
    id: 'nhon',
    ten: 'Nhón gót',
    cau: 'Nhón gót một chân, gối hơi chụm vào',
    dk: (p) => !ngoi(p),
    hong: (k) => [0, 3 * k, 0],
    chan: (k) => [
      { chan: [0.07 * k, 0.09], got: 0.085, mui: 2 * k, goi: [-0.35 * k, 0.1, 1] },
      { chan: [-0.06 * k, 0], mui: -12 * k },
    ],
  },
  {
    id: 'rong',
    ten: 'Dang rộng',
    cau: 'Hai chân mở rộng hơn vai',
    dk: (p) => !ngoi(p),
    hong: () => [0, 0, 0],
    chan: (k) => [
      { chan: [0.23 * k, 0.02], mui: 22 * k },
      { chan: [-0.23 * k, 0.02], mui: -22 * k },
    ],
  },
  {
    id: 'khep',
    ten: 'Khép gối',
    cau: 'Khép hai gối, hai chân đặt sát nhau',
    dk: (p) => ngoi(p) && !thap(p),
    chan: (k, p) => [
      { chan: [0.055 * k, 0.42 + san(p) * 0.6, san(p)], mui: 4 * k, goi: [-0.12 * k, 1, 0.4] },
      { chan: [-0.055 * k, 0.42 + san(p) * 0.6, san(p)], mui: -4 * k, goi: [0.12 * k, 1, 0.4] },
    ],
  },
  {
    id: 'duoi',
    ten: 'Duỗi một chân',
    cau: 'Duỗi một chân ra trước, chân kia co vừa',
    dk: (p) => ngoi(p) && !thap(p),
    chan: (k, p) => [{ chan: [0.1 * k, 0.7, max(0, san(p) - 0.15)], huongMui: [0.15 * k, 0.45, 0.88] }, { chan: [-0.1 * k, 0.36, san(p)] }],
  },
  {
    id: 'gac',
    ten: 'Vắt chéo chân',
    cau: 'Vắt một chân lên chân kia, duỗi mũi chân',
    dk: (p) => ngoi(p) && !thap(p),
    chan: (k, p) => [
      { chan: [-0.2 * k, 0.6, san(p) + 0.2], goi: [-0.1 * k, 1, 0.7], huongMui: [-0.25 * k, -0.35, 0.9] },
      { chan: [0.05 * k, 0.42, san(p)] },
    ],
  },
  {
    id: 'xomdeu',
    ten: 'Hai gối đều',
    cau: 'Ngồi xổm, hai gối ngang nhau, gót hơi nhấc',
    dk: xom,
    chan: (k) => [
      { chan: [0.09 * k, 0.17], got: 0.05, goi: [0.17 * k, 1, 0.8] },
      { chan: [-0.09 * k, 0.17], got: 0.05, goi: [-0.17 * k, 1, 0.8] },
    ],
  },
  {
    id: 'xomle',
    ten: 'Chân trước chân sau',
    cau: 'Ngồi xổm, một chân đặt trước, chân sau nhấc gót',
    dk: xom,
    chan: (k) => [
      { chan: [0.1 * k, 0.32], goi: [0.2 * k, 1, 0.6] },
      { chan: [-0.09 * k, 0.13], got: 0.09, goi: [-0.24 * k, 1, 1.2] },
    ],
  },
  {
    id: 'coom',
    ten: 'Co hai gối',
    cau: 'Co hai gối lên, hai chân đặt sát nhau',
    dk: (p) => thap(p) && p.ghe < 0.06,
    chan: (k) => [
      { chan: [0.09 * k, 0.38], goi: [0.12 * k, 1, 0.5] },
      { chan: [-0.09 * k, 0.42], goi: [-0.12 * k, 1, 0.5] },
    ],
  },
  {
    id: 'duoibet',
    ten: 'Duỗi một chân',
    cau: 'Duỗi thẳng một chân, chân kia co lên',
    dk: (p) => thap(p) && p.ghe < 0.06,
    chan: (k) => [
      { chan: [0.12 * k, 0.74, 0.02], huongMui: [0.2 * k, 0.8, 0.55] },
      { chan: [-0.09 * k, 0.4], goi: [-0.12 * k, 1, 0.5] },
    ],
  },
]
export const KIEU_NGUOI = [
  { id: 'thang', ten: 'Thẳng lưng', than: (t) => [0, 0, t[2]] },
  { id: 'ngasau', ten: 'Ngả ra sau', than: (t) => [-11, 0, t[2]] },
  { id: 'cuitoi', ten: 'Chúi tới', than: (t) => [15, 0, t[2]] },
  { id: 'nghieng1', ten: 'Nghiêng', than: (t) => [t[0], t[1] > 4 ? -8 : 8, t[2]] },
  { id: 'xoayvai', ten: 'Xoay vai', than: (t) => [t[0], t[1], t[2] > 6 ? -16 : 16] },
]
export const KIEU_DAU = [
  { id: 'may', ten: 'Nhìn máy', nhin: () => [0, 0, 0] },
  { id: 'trai', ten: 'Nhìn sang ◂', nhin: (n, vai) => [kep(-52, vai - 80, vai + 80), 0, 0] },
  { id: 'phai', ten: 'Nhìn sang ▸', nhin: (n, vai) => [kep(52, vai - 80, vai + 80), 0, 0] },
  { id: 'xuong', ten: 'Nhìn xuống', nhin: (n) => [n[0], -24, n[2]] },
  { id: 'len', ten: 'Ngước lên', nhin: (n) => [n[0], 20, n[2]] },
  { id: 'nghieng', ten: 'Nghiêng đầu', nhin: (n) => [n[0], n[1], n[2] > 4 ? -11 : 11] },
]

/* ---------- Áp một kiểu có sẵn ---------- */
export function datKieu(p, loai, id, s) {
  let q = saoDang(p)
  const J = khopCua(p),
    k = BEN[s] ?? 1
  if (loai === 'tay') {
    const doi = KIEU_HAI_TAY.find((v) => v.id === id)
    if (doi) for (const b of ['L', 'R']) q[b] = { ...q[b], tay: { ...doi.tay(BEN[b], b, J, p), kieu: id }, vai: undefined }
    else {
      const v = KIEU_TAY.find((v) => v.id === id)
      q[s] = { ...q[s], tay: { ...v.tay(k, s, J, p), kieu: id }, vai: ['gio', 'vay'].includes(id) ? [0.03, 0] : undefined }
      // Tay kia đang khoanh hay ôm chung thì bỏ ra cho khỏi lơ lửng
      const kia = q[KIA[s]].tay
      if (KIEU_HAI_TAY.some((v) => v.id === kia?.kieu) && kia.kieu !== 'haima')
        q[KIA[s]].tay = { ...KIEU_TAY[ngoi(p) ? 12 : 0].tay(-k, KIA[s], J, p), kieu: ngoi(p) ? 'dui' : 'buong' }
    }
  }
  if (loai === 'chan') {
    const v = KIEU_CHAN.find((v) => v.id === id),
      [a, b] = v.chan(k, p),
      truoc = tayTheo(p, J)
    q[s] = { ...a, tay: q[s].tay, vai: q[s].vai, kieuChan: id }
    q[KIA[s]] = { ...b, tay: q[KIA[s]].tay, vai: q[KIA[s]].vai, kieuChan: id }
    if (v.hong) q.hong = [q.hong?.[0] ?? 0, v.hong(k)[1], q.hong?.[2] ?? 0]
    delete q.chung
    q = suaTay(q, truoc)
  }
  if (loai === 'nguoi') {
    const truoc = tayTheo(p, J)
    q.than = KIEU_NGUOI.find((v) => v.id === id).than(p.than ?? [0, 0, 0])
    q = suaTay(q, truoc)
  }
  if (loai === 'dau')
    q.nhin = KIEU_DAU.find((v) => v.id === id).nhin(p.nhin ?? [0, 0, 0], goc180((p.xoay ?? 0) + (p.than?.[2] ?? 0) + (p.hong?.[2] ?? 0)))
  return saoDang(q)
}
// Kiểu nào hợp với tư thế đang có
export const kieuHop = (p, loai, s) =>
  loai === 'tay'
    ? [...KIEU_TAY.filter((v) => !v.dk || v.dk(p, s)), ...KIEU_HAI_TAY.filter((v) => !v.dk || v.dk(p, s)).map((v) => ({ ...v, haiTay: true }))]
    : loai === 'chan'
      ? KIEU_CHAN.filter((v) => !v.dk || v.dk(p))
      : loai === 'dau'
        ? KIEU_DAU
        : KIEU_NGUOI

/* ---------- Tay đi theo người khi thân, hông, chân đổi ---------- */
// Ghi lại mỗi tay đang bám vào đâu: chạm thân trên thì đi cùng ngực, chống ghế hay đặt trên đùi thì ở yên, còn lại thì đi cùng vai
function tayTheo(p, J) {
  const Gs = thanhKhoi(J, 'ngan', p),
    ds = {}
  for (const s of ['L', 'R']) {
    const t = p[s].tay ?? {}
    if (t.at || t.huong) continue
    const W = J['tay' + s],
      gan = (loc) => doKhoang(Gs.filter(loc))(W),
      nguc = gan((g) => g.mau === 'ao' && g.bo === 'nguoi'),
      dui = gan((g) => g.bo === 'chan' || g.mau === 'quan')
    const bam = nguc < 0.05 && nguc < dui ? 'nguc' : ngoi(p) && (dui < 0.05 || abs(vaoRieng(p, W)[1] - p.ghe) < 0.05) ? 'yen' : 'vai'
    ds[s] = { bam, W: vaoRieng(p, W), V: vaoRieng(p, J['vai' + s]), nguc: { o: J.nguc, K: J.K.nguc } }
  }
  return ds
}
function suaTay(q, truoc) {
  const J = khopCua(q)
  for (const s of ['L', 'R']) {
    const c = truoc[s]
    if (!c || !q[s].tay) continue
    if (c.bam === 'yen') continue
    if (c.bam === 'vai') q[s].tay = { ...q[s].tay, den: add(c.W, sub(vaoRieng(q, J['vai' + s]), c.V)) }
    else {
      const d = sub(c.Wc ?? c.W, c.o ?? vaoRieng(q, c.nguc.o)),
        cu = khungRieng(q, c.nguc.K),
        moi = khungRieng(q, J.K.nguc),
        v = [dot(d, cu.s), dot(d, cu.u), dot(d, cu.f)]
      q[s].tay = { ...q[s].tay, den: add(vaoRieng(q, J.nguc), trong(moi, v)) }
    }
  }
  return q
}
const khungRieng = (p, K) => ({ s: huongRieng(p, K.s), u: huongRieng(p, K.u), f: huongRieng(p, K.f) })

/* ---------- Bắt đầu kéo ---------- */
const BAN = 0.055 // giữa lòng bàn tay cách cổ tay chừng này: kéo tay là kéo điểm đó
export const longTay = (J, s) => add(J['tay' + s], J.K['tay' + s].u, BAN * J.S)
// Khuỷu đang chĩa về đâu quanh trục vai tới bàn tay. Tay duỗi thẳng thì không có hướng
function huongKhuyu(J, s) {
  const V = J['vai' + s],
    u = unit(sub(longTay(J, s), V)),
    e = sub(J['khuyu' + s], V),
    c = sub(e, nhan(u, dot(e, u)))
  return len(c) > 0.02 * J.S ? { u, c: unit(c) } : null
}
export function batDau(p, phan, ben, toc = 'dai') {
  const J = khopCua(p),
    Gs = thanhKhoi(J, toc, p),
    N = { p, J, phan, ben, theo: tayTheo(p, J), S: J.S }
  if (phan === 'tay' || phan === 'khuyu') {
    N.than = doKhoang(Gs.filter((g) => !(g.bo === 'tay' && g.ben === ben)))
    N.neo = KIEU_TAY.filter((v) => v.hit && (!v.dk || v.dk(p, ben))).map((v) => {
      const tay = { ...v.tay(BEN[ben], ben, J, p), kieu: v.id },
        q = { ...p, [ben]: { ...p[ben], tay, vai: undefined } },
        Jq = khopCua(q)
      return { id: v.id, ten: v.ten, p: q, diem: longTay(Jq, ben), hk: huongKhuyu(Jq, ben) }
    })
    N.hk = huongKhuyu(J, ben)
  }
  return N
}

/* ---------- Kéo bàn tay ---------- */
const doc = (tia, t) => add(tia.o, tia.h, t)
const phapTuyen = (d, v, e = 0.004) => {
  const a = d(add(v, [e, -e, -e])),
    b = d(add(v, [-e, -e, e])),
    c = d(add(v, [-e, e, -e])),
    f = d(add(v, [e, e, e]))
  return unit([a - b - c + f, -a - b + c + f, -a + b - c + f])
}
// Quay véc tơ v theo đúng phép quay đưa a tới b
function quayTheo(a, b, v) {
  const n = cross(a, b),
    s = len(n),
    c = dot(a, b)
  if (s < 1e-5) return v
  const u = nhan(n, 1 / s)
  return add(add(nhan(v, c), cross(u, v), s), u, dot(u, v) * (1 - c))
}
// Khuỷu tự nhiên: tay thấp thì khuỷu ra sau, tay ngang ngực thì khuỷu xuống và ra ngoài, tay quá đầu thì khuỷu ra ngoài
function cucTuNhien(K, k, V, T) {
  const d = unit(sub(T, V)),
    cao = dot(d, K.u),
    thapH = [0.5 * k, -0.2, -1],
    giua = [0.62 * k, -1, -0.12],
    caoH = [1 * k, -0.3, 0.3],
    v = cao < -0.15 ? mix(giua, thapH, muot((-0.15 - cao) / 0.7)) : mix(giua, caoH, muot((cao - 0.1) / 0.7))
  return unit(trong(K, v))
}
const THU = [0, 12, -12, 25, -25, 40, -40, 56, -56, 74, -74, 95, -95, 120, -120]
// Xoay khuỷu quanh trục vai-cổ tay tới góc gần nhất mà cẳng tay không xuyên người
function tranhNguoi(V, T, cuc, than, S, l1, l2, truoc = 0) {
  const u = unit(sub(T, V)),
    c0 = sub(cuc, nhan(u, dot(cuc, u))),
    n1 = len(c0) < 1e-3 ? unit(cross(u, [0, 0, 1])) : unit(c0),
    n2 = cross(u, n1)
  let tot = null
  for (const g of THU) {
    const c = add(nhan(n1, cos(rad(g))), n2, sin(rad(g))),
      [E, W] = vuon(V, T, l1, l2, c),
      thieu =
        max(0, 0.047 * S - than(E)) +
        max(0, 0.037 * S - than(mix(E, W, 0.35))) +
        max(0, 0.028 * S - than(mix(E, W, 0.64))) +
        0.6 * max(0, 0.036 * S - than(mix(V, E, 0.74))),
      gia = thieu * 45 + abs(g) / 110 + abs(g - truoc) / 260
    if (!tot || gia < tot.gia) tot = { gia, g, c, E, W, thieu }
    if (g === 0 && thieu === 0 && truoc === 0) break
  }
  // Khuỷu xoay tới chỗ mới từ từ, không giật
  const g = kep(tot.g, truoc - 13, truoc + 13)
  if (g !== tot.g) {
    const c = add(nhan(n1, cos(rad(g))), n2, sin(rad(g))),
      [E, W] = vuon(V, T, l1, l2, c)
    return { g, c, E, W }
  }
  return tot
}
// Mỗi nhịp xương xoay nhiều nhất chừng này, để có lúc phải đổi hướng gấp thì người mẫu vẫn chuyển động liền
const MOI_NHIP = rad(14)
function quayToi(a, b) {
  const g = acos(kep(dot(a, b), -1, 1))
  if (g <= MOI_NHIP) return [b, false]
  const n = cross(a, b),
    m = unit(len(n) < 1e-3 ? cross(a, [0.01, 1, 0]) : n)
  return [unit(add(nhan(a, cos(MOI_NHIP)), cross(m, a), sin(MOI_NHIP))), true]
}
function keoTay(N, tia, hut) {
  const { p, J, ben: s, than, S } = N,
    k = BEN[s],
    K = J.K.vai,
    Kt = J.K['tay' + s],
    P0 = longTay(J, s)
  // Chỗ hít: tới gần túi, hông, cằm, tóc... thì tay đặt đúng kiểu đó
  let neo = null
  for (const a of N.neo) {
    const d = hut(a.diem),
      nguong = N.dang === a.id ? 1.35 : 1
    if (d < nguong && (!neo || d < neo.d) && !biChe(tia, a, than)) neo = { ...a, d }
  }
  N.dang = neo?.id ?? null
  if (neo) {
    N.t = dot(sub(neo.diem, tia.o), tia.h)
    N.hk = neo.hk
    N.gocKhuyu = 0
    return { p: neo.p, ten: neo.ten }
  }
  const goc = add(J.goc, trong(K, [Y.vai * k, -0.042, 0]), S),
    l1 = Y.bap * S,
    l2 = (Y.cang + BAN) * S,
    R = (l1 + l2) * 0.988,
    m = 0.02 * S,
    sau = dot(sub(P0, tia.o), tia.h)
  let vai = p[s].vai ?? [0, 0],
    V = J['vai' + s],
    T = null
  for (let i = 0; i < 2; i++) {
    T = noiTayToi(tia, V, R, sau, than, m)
    const d = unit(sub(T.diem, goc)),
      cao = dot(d, K.u),
      ra = dot(d, K.f),
      cheo = -dot(d, K.s) * k
    vai = [0.045 * muot((cao + 0.2) / 1), 0.032 * muot((ra - 0.35) / 0.6) + 0.022 * muot(cheo / 0.6)]
    V = add(goc, trong(K, [0, vai[0], vai[1]]), S)
  }
  // Độ sâu đổi từ từ cho tay khỏi nhảy, trừ khi phải nhường chỗ cho thân người
  const t = dot(sub(T.diem, tia.o), tia.h)
  let con = false // còn đang trên đường tới chỗ, nhịp sau đi tiếp dù ngón tay đứng yên
  if (N.t != null && T.trong && t > N.t) {
    const u = min(t, N.t + 0.07 * S)
    if (than(doc(tia, u)) > m * 0.98 && len(sub(doc(tia, u), V)) < R) {
      T.diem = doc(tia, u)
      con = u < t - 1e-4
    }
  }
  N.t = dot(sub(T.diem, tia.o), tia.h)
  const di = muot(len(sub(T.diem, P0)) / (0.17 * S)),
    cu = sub(J['khuyu' + s], mix(J['vai' + s], P0, 0.5)),
    tn = cucTuNhien(K, k, V, T.diem),
    cuc = len(cu) < 0.03 * S ? tn : unit(mix(unit(cu), tn, di))
  let { E, W: P, c, g } = tranhNguoi(V, T.diem, cuc, than, S, l1, l2, N.gocKhuyu)
  N.gocKhuyu = g
  // Khuỷu vòng sang phía khác thì vòng từ từ quanh trục vai tới bàn tay, không bật cái một
  const tr = unit(sub(T.diem, V)),
    ph = sub(c, nhan(tr, dot(c, tr)))
  let hg = len(ph) > 1e-3 ? unit(ph) : N.hk?.c
  if (N.hk && hg) {
    const h0 = quayTheo(N.hk.u, tr, N.hk.c),
      a = atan2(dot(cross(h0, hg), tr), dot(h0, hg)),
      b = kep(a, -MOI_NHIP, MOI_NHIP)
    if (abs(a) > MOI_NHIP) {
      hg = unit(add(nhan(h0, cos(b)), cross(tr, h0), sin(b)))
      ;[E, P] = vuon(V, T.diem, l1, l2, hg)
      c = hg
      con = true
    }
  }
  if (hg) N.hk = { u: tr, c: hg }
  // Bàn tay: chạm người thì úp theo da, còn lại thì nối thẳng cẳng tay
  const cang = unit(sub(P, E)),
    n = T.cham ? phapTuyen(than, P) : null
  let ngon = cang,
    long = ry([-k, 0, 0.12], p.xoay ?? 0)
  if (n) {
    let f = sub(cang, nhan(n, dot(cang, n)))
    if (len(f) < 0.4) f = add(f, sub(nhan(K.s, -k), nhan(n, -k * dot(K.s, n))), 0.5)
    ngon = unit(f)
    long = nhan(n, -1)
  }
  ngon = unit(mix(Kt.u, ngon, di))
  long = unit(mix(Kt.f, long, di))
  const W = add(E, unit(sub(add(P, ngon, -BAN * S), E)), Y.cang * S)
  const tay = { den: vaoRieng(p, W), khuyu: huongRieng(p, c), ngon: huongRieng(p, ngon), long: huongRieng(p, long), nam: n ? 0.3 : 0.35 }
  return { p: { ...p, [s]: { ...p[s], tay, vai } }, cham: !!n, con }
}
// Từ máy nhìn vào, chỗ hít có bị người che không
function biChe(tia, a, than) {
  const t = dot(sub(a.diem, tia.o), tia.h),
    h = unit(sub(a.diem, tia.o))
  for (const lui of [0.12, 0.2, 0.3]) if (lui < t && than(add(a.diem, h, -lui)) < -0.012) return true
  return false
}
// Điểm trên đường nhìn mà cổ tay nên tới: trong tầm với, không lọt vào thân, nằm trước người thì chạm vào người
function noiTayToi(tia, V, R, sau, than, m) {
  const tc = dot(sub(V, tia.o), tia.h),
    C = doc(tia, tc),
    xa = len(sub(C, V))
  let diem,
    cham = false,
    trongTam = false
  if (xa >= R) diem = add(V, unit(sub(C, V)), R)
  else {
    const nua = sqrt(R * R - xa * xa),
      t0 = tc - nua,
      t1 = tc + nua
    let t = kep(sau, t0, t1),
      u = t0 - 0.01
    trongTam = true
    for (let i = 0; i < 48 && u < t1; i++) {
      const d = than(doc(tia, u)) - m
      if (d < 0.002) {
        cham = true
        break
      }
      u += max(0.005, d * 0.9)
    }
    if (cham && t > u - 0.3) t = max(u, t0)
    else cham = false
    diem = doc(tia, t)
  }
  for (let i = 0; i < 5; i++) {
    const d = than(diem)
    if (d >= m * 0.97) break
    diem = add(diem, phapTuyen(than, diem), m - d)
    const r = sub(diem, V),
      l = len(r)
    if (l > R) diem = add(V, r, R / l)
  }
  return { diem, cham, trong: trongTam }
}

/* ---------- Kéo khuỷu ---------- */
// Điểm trên mặt cầu quanh khớp gốc mà ngón tay đang chỉ, bên gần độ sâu cũ nhất
function trenCau(tia, O, r, cu) {
  const tc = dot(sub(O, tia.o), tia.h),
    C = doc(tia, tc),
    xa = len(sub(C, O))
  if (xa >= r) return add(O, unit(sub(C, O)), r)
  const nua = sqrt(r * r - xa * xa),
    t = dot(sub(cu, tia.o), tia.h)
  return doc(tia, abs(tc - nua - t) <= abs(tc + nua - t) ? tc - nua : tc + nua)
}
// Đường nhìn cắt mặt cầu ở hai điểm, gần và xa. Không cắt thì lấy điểm gần đường nhìn nhất
function haiDiem(tia, O, r) {
  const tc = dot(sub(O, tia.o), tia.h),
    C = doc(tia, tc),
    xa = len(sub(C, O))
  if (xa >= r) return [add(O, unit(sub(C, O)), r)]
  const nua = sqrt(r * r - xa * xa)
  return [doc(tia, tc - nua), doc(tia, tc + nua)]
}
function keoKhuyu(N, tia) {
  const { p, J, ben: s, than, S } = N,
    V = J['vai' + s],
    W0 = J['tay' + s],
    E0 = J['khuyu' + s],
    l1 = Y.bap * S,
    l2 = Y.cang * S,
    t0 = p[s].tay ?? {}
  let E = trenCau(tia, V, l1, N.E ?? E0)
  for (let i = 0; i < 4; i++) {
    const d = than(E)
    if (d >= 0.044 * S) break
    E = add(V, unit(sub(add(E, phapTuyen(than, E), 0.046 * S - d), V)), l1)
  }
  const [hE, con] = quayToi(unit(sub(N.E ?? E0, V)), unit(sub(E, V)))
  E = add(V, hE, l1)
  N.E = E
  const u = unit(sub(W0, V)),
    giu = t0.at || than(W0) < 0.035 * S // tay đang chạm chỗ nào thì vẫn chạm chỗ đó, khuỷu xoay quanh
  if (giu && len(sub(W0, V)) < (l1 + l2) * 0.97) {
    const e = sub(E, V),
      c = sub(e, nhan(u, dot(e, u)))
    return { con, p: { ...p, [s]: { ...p[s], tay: { ...t0, khuyu: t0.theo ? nguoc(J.K[t0.theo], c) : huongRieng(p, c) } } } }
  }
  let W = add(E, unit(sub(W0, E)), l2)
  for (let i = 0; i < 4; i++) {
    const d = than(W)
    if (d >= 0.025 * S) break
    W = add(E, unit(sub(add(W, phapTuyen(than, W), 0.027 * S - d), E)), l2)
  }
  const a = unit(sub(W0, E0)),
    b = unit(sub(W, E)),
    Kt = J.K['tay' + s],
    v = sub(W, V),
    truc = unit(v),
    e = sub(E, V)
  return {
    con,
    p: {
      ...p,
      [s]: {
        ...p[s],
        tay: {
          den: vaoRieng(p, W),
          khuyu: huongRieng(p, sub(e, nhan(truc, dot(e, truc)))),
          ngon: huongRieng(p, quayTheo(a, b, Kt.u)),
          long: huongRieng(p, quayTheo(a, b, Kt.f)),
          nam: t0.nam ?? 0.35,
        },
      },
    },
  }
}
const nguoc = (K, v) => [dot(v, K.s), dot(v, K.u), dot(v, K.f)]

/* ---------- Kéo bàn chân ---------- */
const NHAC = 0.11 // gót nhấc quá chừng này thì cả bàn chân rời đất
// Hông cao thấp theo chỗ đặt chân: chưa cần thì không tụt xuống, và lên xuống từ từ
const hongCao = (q) => {
  const J = khopCua(q)
  return (J.hongG[1] - (q.dat ?? 0)) / J.S
}
function giuCao(N, q) {
  if (ngoi(q)) return [q, false]
  const c0 = N.p.chung ?? 0,
    py0 = (N.J.hongG[1] - (N.p.dat ?? 0)) / N.S,
    het = hongCao({ ...q, chung: 0 }), // cao nhất mà hai chân còn với tới
    muon = het - min(c0, max(0, het - py0)),
    cu = N.py ?? py0,
    py = min(het, kep(muon, cu - 0.045, cu + 0.045)),
    chung = het - py
  N.py = py
  return [{ ...q, chung: abs(chung - c0) < 1e-6 ? N.p.chung : chung > 0.002 ? chung : undefined }, abs(py - muon) > 0.003]
}
// Đứng hai chân mà bước rộng thì hông đi theo tới giữa hai chân. Hông ở yên thì người phải khuỵu xuống mới với tới
const theoChan = (a, b) => {
  const t = 0.5 * muot((hypot(a[0] - b[0], a[1] - b[1]) - 0.12) / 0.4)
  return [(a[0] + b[0]) * t, (a[1] + b[1]) * t]
}
function keoChan(N, tia) {
  const { p, J, ben: s, S } = N,
    A0 = J['co' + s],
    b = p[s],
    o = KIA[s],
    lo = b.nhac && !ngoi(p)
  let T
  if (lo) {
    // chân đang nhấc: đi trong mặt phẳng song song màn hình
    T = doc(tia, dot(sub(A0, tia.o), tia.truoc) / dot(tia.h, tia.truoc))
    T[1] = max(T[1], (p.dat ?? 0) + Y.coChan * S)
  } else {
    // chân đứng đất: trượt trên mặt sàn, hoặc trên bậc nó đang đặt
    const t = tia.h[1] < -0.05 ? (A0[1] - tia.o[1]) / tia.h[1] : dot(sub(A0, tia.o), tia.truoc) / dot(tia.h, tia.truoc)
    T = doc(tia, kep(t, 0.4, 12))
    T[1] = A0[1]
  }
  let v = vaoRieng(p, T),
    con = false
  // nhìn xiên thì ngón tay nhích một chút là chân đã đi rất xa trên sàn: cho chân bước theo từ từ
  const cu = N.v ?? [b.chan[0], v[1], b.chan[1]],
    xaCu = hypot(v[0] - cu[0], v[2] - cu[2])
  if (!lo && xaCu > 0.11) {
    v = [cu[0] + ((v[0] - cu[0]) * 0.11) / xaCu, v[1], cu[2] + ((v[2] - cu[2]) * 0.11) / xaCu]
    con = true
  }
  const kia = p[o].chan,
    haiChan = !lo && !ngoi(p) && kia && !p[o].nhac && !N.tua
  if (haiChan) {
    const l = hypot(v[0] - kia[0], v[2] - kia[1])
    if (l > 0.92) v = [kia[0] + ((v[0] - kia[0]) * 0.92) / l, v[1], kia[1] + ((v[2] - kia[1]) * 0.92) / l]
  }
  const h0 = haiChan ? theoChan(b.chan, kia) : [0, 0],
    h1 = haiChan ? theoChan([v[0], v[2]], kia) : [0, 0],
    di = [h1[0] - h0[0], h1[1] - h0[1]] // hông đi theo bao nhiêu
  const H = add(vaoRieng(p, J['hong' + s]), [di[0], 0, di[1]]),
    xa = ngoi(p) ? sqrt(max(0.04, ((Y.dui + Y.ong) * 0.992) ** 2 - (H[1] - v[1]) ** 2)) : lo ? 0.72 : 0.6,
    d = hypot(v[0] - H[0], v[2] - H[2])
  if (d > xa) v = [H[0] + ((v[0] - H[0]) * xa) / d, v[1], H[2] + ((v[2] - H[2]) * xa) / d]
  if (lo) {
    // chân nhấc chỉ với tới hết tầm: hạ xuống đất ở đâu thì người vẫn đứng cao như cũ
    const r = sub(v, H),
      l = len(r),
      R = (Y.dui + Y.ong) * 0.985
    if (l > R) v = add(H, r, R / l)
    v[1] = max(v[1], Y.coChan)
  }
  // hai cổ chân không chồng lên nhau
  if (kia && abs(v[1] - Y.coChan - (kia[2] ?? 0)) < 0.09) {
    const dx = v[0] - kia[0],
      dz = v[2] - kia[1],
      l = hypot(dx, dz)
    if (l < 0.095) {
      const g = l < 1e-3 ? [BEN[s], 0] : [dx / l, dz / l]
      v[0] = kia[0] + g[0] * 0.095
      v[2] = kia[1] + g[1] * 0.095
    }
  }
  // đã hết tầm thì thôi, không đi tiếp nữa
  if (con && N.v && hypot(v[0] - N.v[0], v[2] - N.v[2]) < 0.01) con = false
  N.v = [...v]
  const got = b.got ?? 0,
    q = { ...p, [s]: { ...b, chan: [v[0] - di[0], v[2] - di[1], max(0, v[1] - Y.coChan - got)], kieuChan: undefined } }
  if (di[0] || di[1]) {
    const w = ry([di[0], 0, di[1]], p.xoay ?? 0)
    q.x = (p.x ?? 0) + w[0]
    q.z = (p.z ?? 0) + w[2]
    q[o] = { ...p[o], chan: [kia[0] - di[0], kia[1] - di[1], ...kia.slice(2)] }
  }
  if (lo && q[s].chan[2] < 0.03) q[s] = { ...q[s], chan: [v[0], v[2], 0], nhac: undefined, huongMui: undefined, goi: undefined }
  const [r, dang] = giuCao(N, q)
  return { p: suaTay(saoDang(r), N.theo), con: con || dang }
}

/* ---------- Kéo đầu gối ---------- */
function keoGoi(N, tia) {
  const { p, J, ben: s, S } = N,
    o = KIA[s],
    H = J['hong' + s],
    A0 = J['co' + s],
    l1 = Y.dui * S,
    l2 = Y.ong * S,
    dat = p.dat ?? 0,
    b = p[s]
  const k = BEN[s],
    cu = unit(sub(N.G ?? J['goi' + s], H))
  // Đùi chỉ xoay được trong tầm của khớp hông: không gập ngược ra sau quá 25 độ, không dạng quá 60 độ
  const trongTam = (K) => {
    const r = huongRieng(p, sub(K, H))
    let doc2 = atan2(r[2], -r[1]),
      ngang = atan2(r[0] * k, hypot(r[1], r[2]))
    if (doc2 < rad(-110)) doc2 += 2 * PI // gối kéo quá đỉnh đầu ra sau thì vẫn là giơ cao, không phải gập ngược
    // Đang ngồi thì đùi tựa trên mặt ghế, ghế càng thấp đùi càng phải nằm ngang. Đứng hay ngồi gối cũng không chạm sàn
    doc2 = kep(doc2, ngoi(p) ? rad(kep(84 - (p.ghe - 0.15) * 90, 20, 84)) : rad(-25), rad(ngoi(p) ? 155 : 135))
    ngang = kep(ngang, rad(-32), rad(60))
    const thapNhat = (H[1] - dat - (ngoi(p) ? 0.06 : 0.15) * S) / (cos(ngang) * l1)
    if (thapNhat < 1) doc2 = max(doc2, acos(max(-0.5, thapNhat)))
    const h = ry([sin(ngang) * k, -cos(ngang) * cos(doc2), cos(ngang) * sin(doc2)], p.xoay ?? 0),
      v = sub(add(H, h, l1), tia.o),
      lech = len(sub(v, nhan(tia.h, dot(v, tia.h)))) // gối cách ngón tay bao xa
    // gối người chỉ co ra trước: hai cách đều trúng ngón tay thì lấy cách gập ra trước
    return { h, gia: lech / 0.05 + acos(kep(dot(h, cu), -1, 1)) + max(0, rad(16) - doc2) * 3 }
  }
  const [hK, xoayGoi] = quayToi(
    cu,
    haiDiem(tia, H, l1)
      .map(trongTam)
      .reduce((a, b) => (b.gia < a.gia ? b : a)).h,
  )
  let con = xoayGoi,
    K = add(H, hK, l1)
  N.G = K
  // Bàn chân nằm về phía nào của gối. Gối đi ngang qua ngay trên bàn chân thì cho bàn chân vòng ra trước, không để nó quay tít
  const K0 = J['goi' + s],
    F = ry([0, 0, 1], p.xoay ?? 0),
    phia = dot(sub(A0, K0), F) < -0.05 ? -0.2 : 0.2,
    // bàn chân cũng chỉ vòng quanh gối từ từ
    huongOng = (K) => {
      const h = add(sub(A0, K), F, phia * muot(len(sub(K, K0)) / 0.08)),
        b = hypot(h[0], h[2]) > 1e-3 ? unit([h[0], 0, h[2]]) : (N.ong ?? F),
        [d, cham] = N.ong ? quayToi(N.ong, b) : [b, false]
      con ||= cham
      return (N.ong = d)
    }
  let A,
    chan,
    them = {}
  const sanY = dat + (Y.coChan + (b.nhac ? 0 : (b.chan[2] ?? 0))) * S
  if (ngoi(p)) {
    const dy = K[1] - A0[1],
      cham = !b.huongMui || (b.chan[2] ?? 0) < 0.01
    if (cham && dy < l2 * 0.995 && dy > -l2) {
      const h = huongOng(K),
        w = hypot(h[0], h[2]) || 1,
        g = sqrt(max(0, l2 * l2 - dy * dy))
      A = [K[0] + (h[0] / w) * g, A0[1], K[2] + (h[2] / w) * g]
    } else A = add(K, unit(sub(A0, K)), l2)
    if (A[1] < dat + Y.coChan * S) A[1] = dat + Y.coChan * S
    const v = vaoRieng(p, A)
    chan = [v[0], v[2], max(0, v[1] - Y.coChan - (b.got ?? 0))]
  } else {
    A = add(K, unit(sub(A0, K)), l2)
    let cao = (A[1] - sanY) / S
    const kiaNhac = !!p[o].nhac
    if (kiaNhac) cao = min(cao, NHAC * 0.95)
    if (cao < NHAC) {
      // mũi chân còn chạm đất: gót nhấc theo gối
      cao = max(0, cao)
      const y = sanY + cao * S,
        dy = K[1] - y,
        h = huongOng(K),
        w = hypot(h[0], h[2]) || 1,
        g = sqrt(max(0, l2 * l2 - dy * dy))
      A = [K[0] + (h[0] / w) * g, y, K[2] + (h[2] / w) * g]
      const v = vaoRieng(p, A)
      chan = [v[0], v[2], b.nhac ? 0 : (b.chan[2] ?? 0)]
      them = { got: cao > 0.008 ? cao : undefined, nhac: undefined, huongMui: undefined }
    } else {
      const v = vaoRieng(p, A),
        xuong = huongRieng(p, unit(sub(A, K))),
        truoc = [sin(rad(b.mui ?? 14 * k)) * 0.5, 0, 1]
      chan = [v[0], v[2], v[1] - Y.coChan]
      them = { nhac: 1, got: undefined, huongMui: unit(mix(truoc, xuong, 0.52)) }
    }
  }
  const truc = unit(sub(A, H)),
    e = sub(K, H),
    q = { ...p, [s]: { ...b, ...them, chan, goi: huongRieng(p, unit(sub(e, nhan(truc, dot(e, truc) - 1e-4)))), kieuChan: undefined } }
  const [q2, dang] = giuCao(N, q)
  return { p: suaTay(saoDang(q2), N.theo), con: con || dang }
}

/* ---------- Kéo hông ---------- */
function keoHong(N, tia) {
  const { p, J, S } = N,
    T = doc(tia, dot(sub(J.hongG, tia.o), tia.truoc) / dot(tia.h, tia.truoc)),
    d = nhan(huongRieng(p, sub(T, J.hongG)), 1 / S),
    q = saoDang(p)
  if (ngoi(p)) {
    // đang ngồi: lên xuống là đổi chiều cao chỗ ngồi, qua lại là nhích trên ghế, chân ở yên
    q.ghe = kep(p.ghe + d[1], 0, 0.78)
    const dx = kep(d[0], -0.25, 0.25),
      dz = kep(d[2], -0.2, 0.2),
      w = ry([dx, 0, dz], p.xoay ?? 0)
    q.x = (p.x ?? 0) + w[0]
    q.z = (p.z ?? 0) + w[2]
    for (const s of ['L', 'R']) q[s].chan = [p[s].chan[0] - dx, p[s].chan[1] - dz, ...p[s].chan.slice(2)]
    return { p: suaTay(q, N.theo) }
  }
  q.chung = kep((p.chung ?? 0) - d[1], 0, 0.5)
  // đẩy hông: hai chân và vai ở yên, hông lệch đi trên chân trụ
  const dung = ['L', 'R'].filter((s) => !p[s].nhac),
    cx = dung.reduce((a, s) => a + p[s].chan[0], 0) / dung.length,
    cz = dung.reduce((a, s) => a + p[s].chan[1], 0) / dung.length,
    dx = kep(d[0] - cx, min(-0.12, -cx), max(0.12, -cx)) + cx,
    dz = kep(d[2] - cz, min(-0.13, -cz), max(0.13, -cz)) + cz,
    w = ry([dx, 0, dz], p.xoay ?? 0)
  q.x = (p.x ?? 0) + w[0]
  q.z = (p.z ?? 0) + w[2]
  for (const s of ['L', 'R']) {
    q[s].chan = [p[s].chan[0] - dx, p[s].chan[1] - dz, ...p[s].chan.slice(2)]
    q[s].kieuChan = undefined
  }
  q.chung = min(q.chung, max(0, hongCao({ ...q, chung: 0 }) - 0.3)) // xuống thấp nhất là ngồi xổm
  const h = p.hong ?? [0, 0, 0],
    t = p.than ?? [0, 0, 0]
  q.hong = [h[0], kep(h[1] - dx * 55, -9, 9), h[2]]
  q.than = [kep(t[0] - doGoc(dz / 0.33), -28, 60), kep(t[1] - doGoc(dx / 0.33), -26, 26), t[2]]
  return { p: suaTay(saoDang(q), N.theo) }
}

/* ---------- Kéo vai, đầu; xoay ---------- */
// dx sang phải, dy đi lên, tính bằng mét trên màn hình. phai, lai: hướng phải của màn hình và hướng về phía máy
function keoNguc(N, { dx, dy, phai, lai }) {
  const { p, S } = N,
    t = p.than ?? [0, 0, 0],
    f = ry([0, 0, 1], p.xoay ?? 0),
    r = ry([1, 0, 0], p.xoay ?? 0),
    q = saoDang(p),
    gx = doGoc(dx / S / 0.33)
  const nga = kep(t[0] + gx * dot(f, phai) - (dy / S) * 150 * dot(f, lai), -26, 62),
    ben = kep(t[1] + gx * dot(r, phai), -26, 26),
    thang = hypot(nga, ben) < 3
  q.than = thang ? [0, 0, t[2]] : [nga, ben, t[2]]
  return { p: suaTay(q, N.theo), ten: thang ? 'Thẳng lưng' : null }
}
const vaiHuong = (p) => goc180((p.xoay ?? 0) + (p.than?.[2] ?? 0) + (p.hong?.[2] ?? 0))
const CO = 86 // cổ quay được chừng này so với vai
const cosNhin = (p, y) => {
  const v = vaiHuong(p)
  return goc180(v + kep(goc180(y - v), -CO, CO))
}
function keoDau(N, dyaw, dpitch) {
  const { p } = N,
    n = p.nhin ?? [0, 0, 0]
  let y = cosNhin(p, n[0] + dyaw),
    c = kep(n[1] + dpitch, -38, 36),
    ten = null
  if (hypot(y, c) < 7) {
    y = 0
    c = 0
    ten = 'Nhìn vào máy'
  }
  return { p: { ...p, nhin: [y, c, n[2]] }, ten }
}
// Xoay cả người. Đang nhìn máy thì mắt vẫn nhìn máy tới khi cổ hết tầm, đang nhìn chỗ khác thì đầu xoay theo người
export function xoayNguoi(p, d) {
  const n = p.nhin ?? [0, 0, 0],
    q = { ...p, xoay: goc180((p.xoay ?? 0) + d) }
  q.nhin = [cosNhin(q, abs(goc180(n[0])) < 14 ? n[0] : n[0] + d), n[1], n[2]]
  return q
}
// Vòng xoay nhỏ của phần đang chọn
export function xoayPhan(p, phan, s, d) {
  const q = saoDang(p)
  if (phan === 'dau') q.nhin = [p.nhin?.[0] ?? 0, p.nhin?.[1] ?? 0, kep((p.nhin?.[2] ?? 0) + d, -30, 30)]
  else if (phan === 'nguc' || phan === 'hong') {
    const truoc = tayTheo(p, khopCua(p)),
      t = p.than ?? [0, 0, 0]
    q.than = [t[0], t[1], kep(t[2] + d, -45, 45)]
    q.nhin = [cosNhin(q, q.nhin?.[0] ?? 0), q.nhin?.[1] ?? 0, q.nhin?.[2] ?? 0]
    return suaTay(q, truoc)
  } else if (phan === 'tay' || phan === 'khuyu') {
    const J = khopCua(p),
      K = J.K['tay' + s],
      a = rad(d * BEN[s]),
      f = add(nhan(K.f, cos(a)), K.s, sin(a)),
      t = p[s].tay ?? {},
      H = (v) => (t.theo ? nguoc(J.K[t.theo], v) : huongRieng(p, v))
    q[s].tay = { ...t, ngon: H(K.u), long: H(f) }
  } else {
    const b = q[s]
    if (b.huongMui) b.huongMui = unit(b.nhac ? VT.rx(b.huongMui, d * 0.7) : ry(b.huongMui, d))
    else b.mui = kep((b.mui ?? 14 * BEN[s]) + d, -75, 75)
  }
  return q
}
export const TEN_XOAY = {
  dau: 'Nghiêng đầu',
  nguc: 'Xoay vai',
  hong: 'Xoay vai',
  tay: 'Xoay bàn tay',
  khuyu: 'Xoay bàn tay',
  chan: 'Xoay mũi chân',
  goi: 'Xoay mũi chân',
}
export const TEN_PHAN = { dau: 'Đầu', nguc: 'Vai', hong: 'Hông', tay: 'Bàn tay', khuyu: 'Khuỷu tay', chan: 'Bàn chân', goi: 'Đầu gối' }

/* ---------- Cửa vào chung khi đang kéo ---------- */
// tia: { o, h, truoc } đường nhìn qua chỗ ngón tay muốn khớp tới. hut(v): 0 là trúng, 1 là vừa ra khỏi tầm hít.
// keo: { dx, dy, phai, lai, px, py } quãng kéo tính bằng mét và bằng điểm trên màn hình
export function keoToi(N, tia, hut, keo) {
  if (N.phan === 'tay') return keoTay(N, tia, hut)
  if (N.phan === 'khuyu') return keoKhuyu(N, tia)
  if (N.phan === 'chan') return keoChan(N, tia)
  if (N.phan === 'goi') return keoGoi(N, tia)
  if (N.phan === 'hong') return keoHong(N, tia)
  if (N.phan === 'nguc') return keoNguc(N, keo)
  return keoDau(N, keo.px * 0.42, -keo.py * 0.38)
}

/* ---------- Đứng có vững không ---------- */
// Trọng tâm lọt ra ngoài phần chân đang chống bao nhiêu mét. Số dương là dễ ngã
export function lechTrongTam(p) {
  if (ngoi(p)) return -1
  const J = khopCua(p),
    S = J.S,
    kl = [
      [J.dau, 0.08],
      [mix(J.hongG, J.nguc, 0.55), 0.5],
      [J.khuyuL, 0.05],
      [J.khuyuR, 0.05],
      [mix(J.hongL, J.goiL, 0.45), 0.1],
      [mix(J.hongR, J.goiR, 0.45), 0.1],
      [mix(J.goiL, J.coL, 0.5), 0.06],
      [mix(J.goiR, J.coR, 0.5), 0.06],
    ],
    c = [0, 1, 2].map((i) => kl.reduce((a, [v, m]) => a + v[i] * m, 0)),
    d = []
  for (const s of ['L', 'R']) {
    if (p[s].nhac) continue
    const K = J.K['ban' + s],
      A = J['co' + s],
      f = unit([K.f[0], 0, K.f[2]]),
      n = [f[2], 0, -f[0]]
    for (const [a, b] of [
      [(p[s].got ?? 0) > 0.02 ? 0.08 : -0.055, 0.04],
      [0.165, 0.045],
    ])
      for (const e of [-1, 1]) d.push([A[0] + (f[0] * a + n[0] * b * e) * S, A[2] + (f[2] * a + n[2] * b * e) * S])
  }
  const bao = baoLoi(d)
  let x = -9
  for (let i = 0; i < bao.length; i++) {
    const [a, b] = [bao[i], bao[(i + 1) % bao.length]],
      l = hypot(b[0] - a[0], b[1] - a[1]) || 1
    x = max(x, ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[1])) / l)
  }
  return x
}
function baoLoi(d) {
  const q = [...d].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]),
    nua = (L) => {
      const r = []
      for (const v of L) {
        while (r.length > 1 && c(r[r.length - 2], r[r.length - 1], v) <= 0) r.pop()
        r.push(v)
      }
      r.pop()
      return r
    }
  return [...nua(q), ...nua(q.reverse())]
}

/* ---------- Tả lại thành lời cho người mẫu ---------- */
// Năm câu trong bài Tạo dáng. Chỉ câu nào có phần bị đổi mới viết lại, câu khác giữ nguyên lời gốc.
const gan = (a, b, e) => abs((a ?? 0) - (b ?? 0)) < e
const giong = (a, b, e = 0.012) =>
  a == null || b == null
    ? a == b
    : typeof a === 'number'
      ? gan(a, b, e)
      : Array.isArray(a)
        ? a.length === b.length && a.every((v, i) => giong(v, b[i], e))
        : a === b
function daDoi(p, g) {
  const A = khopCua(p),
    B = khopCua(g),
    lech = (n, e) => len(sub(vaoRieng(p, A[n]), vaoRieng(g, B[n]))) > e,
    huong = (n, t, e) => dot(huongRieng(p, A.K[n][t]), huongRieng(g, B.K[n][t])) < cos(rad(e))
  const chan =
    ['coL', 'coR', 'goiL', 'goiR'].some((n) => lech(n, 0.025)) || huong('banL', 'f', 9) || huong('banR', 'f', 9) || !gan(p.ghe, g.ghe, 0.03)
  const t = p.than ?? [0, 0, 0],
    u = g.than ?? [0, 0, 0],
    nguoi =
      abs(goc180((p.xoay ?? 0) - (g.xoay ?? 0))) > 7 ||
      abs(t[0] - u[0]) > 4 ||
      abs(t[1] - u[1]) > 4 ||
      abs(t[2] - u[2]) > 6 ||
      !giong(p.hong ?? [0, 0, 0], g.hong ?? [0, 0, 0], 3)
  const tay = ['L', 'R'].some(
    (s) => (p[s].tay?.kieu ?? null) !== (g[s].tay?.kieu ?? null) || p[s].tay?.at !== g[s].tay?.at || lechTay(p, g, A, B, s) > 0.05,
  )
  const n = p.nhin ?? [0, 0, 0],
    m = g.nhin ?? [0, 0, 0],
    mat = abs(goc180(n[0] - m[0])) > 8 || abs(n[1] - m[1]) > 6 || abs(n[2] - m[2]) > 5
  return { chan, nguoi, tay, mat }
}
// Tay so theo vai, để ngả người mà tay vẫn thế thì không tính là đổi tay
const lechTay = (p, g, A, B, s) =>
  len(sub(sub(vaoRieng(p, A['tay' + s]), vaoRieng(p, A['vai' + s])), sub(vaoRieng(g, B['tay' + s]), vaoRieng(g, B['vai' + s]))))

function taMotTay(p, J, s, do_) {
  const t = p[s].tay ?? {},
    k = BEN[s],
    v = KIEU_TAY.find((q) => q.id === t.kieu)
  if (v) return v.cau
  if (t.tui) return 'đút túi quần'
  if (t.at === 'cam') return 'chống nhẹ dưới cằm'
  if (t.at === 'ma') return 'chạm nhẹ lên má'
  if (t.at === 'toc') return 'vuốt tóc'
  if (t.at?.startsWith('goi')) return 'đặt trên gối'
  if (t.at?.startsWith('khuyu') || t.at?.startsWith('tay')) return 'đỡ khuỷu tay kia'
  if (t.at?.startsWith('vai')) return 'đặt lên vai kia'
  const W = vaoRieng(p, J['tay' + s]),
    V = vaoRieng(p, J['vai' + s]),
    H = vaoRieng(p, J.hongG),
    d = sub(W, V),
    Gs = thanhKhoi(J, 'ngan', p),
    toi = (loc) => doKhoang(Gs.filter(loc))(J['tay' + s])
  const dau = toi((g) => g.bo === 'mat'),
    ao = toi((g) => g.mau === 'ao' && g.bo === 'nguoi'),
    quan = toi((g) => g.mau === 'quan'),
    kia = toi((g) => g.bo === 'tay' && g.ben === KIA[s])
  if (do_ === 'ban' && gan(W[1], 0.79, 0.06) && W[2] > 0.25) return 'để nhẹ trên bàn'
  if (do_?.startsWith('lancan') && ((gan(W[1], 1.05, 0.09) && (W[2] > 0.25 || abs(W[0]) > 0.25)) || t.huong)) return 'gác lên lan can'
  if (ngoi(p) && gan(W[1], p.ghe, 0.07) && W[2] < -0.12) return 'chống ra sau'
  if (dau < 0.05) return W[1] > vaoRieng(p, J.dau)[1] + 0.02 ? 'chạm nhẹ lên tóc' : 'chạm nhẹ lên mặt'
  if (min(ao, quan, kia) < 0.05) {
    if (kia <= min(ao, quan)) return 'chạm nhẹ tay kia'
    if (quan < ao || W[1] < H[1] - 0.02) return ngoi(p) ? 'để lỏng trên đùi' : W[1] > H[1] - 0.08 ? 'đặt lên hông' : 'đặt nhẹ bên đùi'
    return W[2] < H[2] - 0.05 ? 'để ra sau lưng' : W[1] > H[1] + 0.27 ? 'đặt trước ngực' : abs(W[0]) > 0.1 ? 'đặt lên eo' : 'đặt trước bụng'
  }
  const ra = d[0] * k
  if (d[1] > 0.3) return 'giơ lên cao'
  if (d[1] > 0.06) return d[2] > 0.2 ? 'giơ lên phía trước' : 'giơ ngang đầu'
  if (ra < -0.18 && d[1] > -0.32) return 'đưa ngang trước ngực'
  if (d[1] > -0.2 && d[2] > 0.14) return 'đưa nhẹ lên trước'
  if (ra > 0.26) return d[1] > -0.2 ? 'dang ngang sang bên' : 'đưa nhẹ ra xa người'
  if (d[2] > 0.24) return 'đưa ra phía trước'
  if (d[2] < -0.16) return 'đưa ra phía sau'
  if (d[1] > -0.12) return 'gập ngang vai'
  if (d[1] > -0.36) return 'gập nhẹ ngang eo'
  return 'buông tự nhiên'
}
const khoanhTay = (p, J) => {
  if (['L', 'R'].some((s) => ['cam', 'ma', 'toc'].includes(p[s].tay?.at) || p[s].tay?.kieu)) return false
  const N = J.nguc,
    f = (s) => {
      const a = vaoRieng(p, J['tay' + s]),
        c = vaoRieng(p, N)
      return a[0] * BEN[s] < 0.03 && abs(a[1] - c[1]) < 0.17 && a[2] - c[2] > 0.06
    }
  return f('L') && f('R')
}
export function taTay(p, do_) {
  const J = khopCua(p),
    hai = KIEU_HAI_TAY.find((v) => v.id === p.L.tay?.kieu && v.id === p.R.tay?.kieu)
  if (hai) return hai.cau
  if (khoanhTay(p, J)) return 'Khoanh hai tay trước ngực'
  const a = taMotTay(p, J, 'L', do_),
    b = taMotTay(p, J, 'R', do_)
  if (a === b) return a.includes('tay kia') ? 'Hai tay chạm nhẹ vào nhau' : 'Hai tay ' + a
  // tay làm việc nói trước, tay buông nói sau
  const [x, y] = a.startsWith('buông') ? [b, a] : [a, b]
  return `Một tay ${x}, tay kia ${y}`
}
export function taChan(p) {
  const v = p.L.kieuChan && p.L.kieuChan === p.R.kieuChan ? KIEU_CHAN.find((q) => q.id === p.L.kieuChan) : null
  if (v) return v.cau
  const [a, b] = [p.L, p.R],
    dz = abs(a.chan[1] - b.chan[1]),
    dx = b.chan[0] - a.chan[0]
  if (ngoi(p)) {
    const J = khopCua(p),
      dau = ['L', 'R'].map((s) => len(sub(J['co' + s], J['hong' + s])))
    if (dx < -0.02) return 'Bắt chéo hai chân'
    if (abs(dau[0] - dau[1]) > 0.13 || dz > 0.16) return 'Duỗi một chân ra trước, chân kia co vừa'
    return dx < 0.2 ? 'Hai chân đặt sát nhau' : 'Hai chân mở nhẹ, đặt chắc trên sàn'
  }
  if (a.nhac || b.nhac) return (a.nhac ? a : b).chan[1] < -0.12 ? 'Co một chân ra sau, đứng bằng chân kia' : 'Co một gối lên, đứng bằng chân kia'
  if ((p.chung ?? 0) > 0.28) return dz > 0.3 ? 'Một chân bước ra trước, gập sâu hai gối, hạ thấp người' : 'Gập sâu hai gối, hạ người xuống thật thấp'
  if ((p.chung ?? 0) > 0.09) return 'Hơi khuỵu gối, hạ thấp người xuống'
  if (dx < 0.02) return 'Bắt chéo một chân ra trước'
  if (dz > 0.34 && dz > dx * 0.8) return 'Bước một chân ra trước'
  if (dx > 0.36) return 'Hai chân mở rộng hơn vai'
  if (max(a.got ?? 0, b.got ?? 0) > 0.05) return 'Dồn trọng lượng một chân, chân kia nhón gót'
  if (dz > 0.09 || max(a.got ?? 0, b.got ?? 0) > 0.012) return 'Dồn trọng lượng một chân, chân kia đưa nhẹ ra trước'
  return 'Hai chân đứng gần nhau, gối thả lỏng'
}
export function taNguoi(p) {
  const x = abs(goc180(p.xoay ?? 0)),
    [a, b, c] = p.than ?? [0, 0, 0]
  const huong =
    x < 12
      ? 'Quay thẳng về phía máy'
      : x < 30
        ? 'Xoay người hơi chéo với máy'
        : x < 62
          ? 'Xoay người chéo khoảng 45 độ'
          : x < 118
            ? 'Đứng nghiêng, vai hướng về máy'
            : x < 155
              ? 'Quay lưng chéo với máy'
              : 'Quay lưng về phía máy'
  const h = ngoi(p) ? huong.replace('Đứng nghiêng', 'Ngồi nghiêng') : huong
  const them =
    a < -6
      ? 'ngả nhẹ ra sau'
      : a > 22
        ? 'cúi người ra trước'
        : a > 8
          ? 'chúi nhẹ ra trước'
          : abs(b) > 6
            ? 'nghiêng nhẹ một bên'
            : abs(p.hong?.[1] ?? 0) > 3 && !ngoi(p)
              ? 'đẩy hông một bên'
              : abs(c) > 11
                ? 'xoay thêm vai'
                : 'thả lỏng vai'
  return `${h}, ${them}`
}
export function taMat(p) {
  const [y0, c, r] = p.nhin ?? [0, 0, 0],
    y = abs(goc180(y0)),
    n = abs(r) > 7 ? ', nghiêng đầu nhẹ' : ''
  if (y < 14) return (c < -14 ? 'Cúi mặt nhìn xuống' : c > 12 ? 'Ngước mặt lên trời' : 'Nhìn thẳng vào máy') + n
  if (c < -14) return 'Nhìn xuống một bên, không nhìn máy' + n
  if (c > 12) return 'Ngước nhìn lên cao, không nhìn máy' + n
  return (y > 42 ? 'Nhìn xa sang một bên, không nhìn máy' : 'Mắt nhìn chếch qua bên cạnh máy') + n
}
// Lời cho từng người. goc: các người mẫu trước khi chỉnh, loi: lời gốc.
// Dáng nhóm có một câu chung cho cả nhóm: phần nào không ai đổi thì giữ câu chung, phần nào có người đổi thì mỗi người một câu.
const PHAN_LOI = [
  ['legs', 'chan', (p) => taChan(p)],
  ['body', 'nguoi', (p) => taNguoi(p)],
  ['hands', 'tay', (p, do_) => taTay(p, do_)],
  ['face', 'mat', (p) => taMat(p)],
]
// Dáng nhóm bị kéo ra xa nhau hơn dáng gốc: nói khoảng cách thật, bỏ các câu còn bảo chạm vai, khoác vai
export function cachNhau(nguoi, goc) {
  if (nguoi.length < 2) return null
  const thu = goc.map((_, i) => i).sort((a, b) => (goc[a].x ?? 0) - (goc[b].x ?? 0)),
    xa = (ds, a, b) => hypot((ds[a].x ?? 0) - (ds[b].x ?? 0), (ds[a].z ?? 0) - (ds[b].z ?? 0))
  let tot = null
  for (let i = 1; i < thu.length; i++) {
    const m = xa(nguoi, thu[i - 1], thu[i]),
      them = m - xa(goc, thu[i - 1], thu[i])
    if (them > 0.07 && (!tot || m > tot)) tot = m
  }
  if (tot == null) return null
  const ho = tot - 0.36 // trừ bề ngang hai nửa vai
  return ho < 0.1 ? null : ho < 0.3 ? 'một gang tay' : ho < 0.6 ? 'nửa bước' : 'một bước'
}
const GAN_NHAU = { body: /nhau|vai người|chạm vai|chạm lưng/i, hands: /nhau|khoác|vai bạn/i, face: /chạm|chụm/i }
export function loiMoi(nguoi, goc, loi, do_) {
  const xa = cachNhau(nguoi, goc),
    doi = nguoi.map((p, i) => {
      const d = daDoi(p, goc[i]),
        m = loi[min(i, loi.length - 1)]
      return xa ? { ...d, tay: d.tay || GAN_NHAU.hands.test(m.hands), mat: d.mat || GAN_NHAU.face.test(m.face) } : d
    }),
    chung = loi.length < nguoi.length,
    raXa = (m, i) => {
      if (!xa) return m
      const dong = /^Đi|đi về/.test(m.place) ? 'Đi' : ngoi(nguoi[i]) ? 'Ngồi' : 'Đứng'
      return {
        ...m,
        place: /bậc/.test(m.place) ? m.place : `${dong} cách nhau ${xa}`,
        body: GAN_NHAU.body.test(m.body) ? `Giữ khoảng cách ${xa}, thả lỏng vai` : m.body,
      }
    }
  if (!doi.some((d) => Object.values(d).some(Boolean))) return loi.map((m, i) => raXa({ ...m }, i))
  return nguoi.map((p, i) => {
    const m = raXa({ ...loi[min(i, loi.length - 1)] }, i)
    if (chung) m.who = `Người ${i + 1}`
    for (const [cau, phan, ta] of PHAN_LOI) if (chung ? doi.some((d) => d[phan]) : doi[i][phan]) m[cau] = ta(p, do_)
    return m
  })
}
export const coDoi = (nguoi, goc) =>
  nguoi.some((p, i) => Object.values(daDoi(p, goc[i])).some(Boolean) || !gan(p.x, goc[i].x, 0.01) || !gan(p.z, goc[i].z, 0.01))
