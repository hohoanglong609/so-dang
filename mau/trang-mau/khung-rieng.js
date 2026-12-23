// Khung do người dùng tự kéo. Từ khung đang có suy ra: đây là cỡ gì, nên zoom mấy, canh vạch lưới nào vào đâu, mép dưới cắt chỗ nào.
// may: { co, khung: { cao, u, v }, huong, zoom, cao }. Mục nào bỏ trống thì app tự tính như cũ.
//   co: cỡ khung chọn nhanh. khung: cao mấy mét, chân mày nằm ở phần nào của khung (u từ trái, v từ trên, 0..1)
//   huong: 'doc' | 'ngang'. zoom: '1x'... cao: độ cao máy
import { ZOOM_MM, caoCamBien } from './tinh-khung.js'
const { abs, min, max } = Math

export const cachTheo = (khungM, zoom, huong) => (khungM * ZOOM_MM[zoom]) / caoCamBien(huong === 'doc', huong === 'doc' ? 3 / 4 : 4 / 3)
export const khungTheo = (m, zoom, huong) => (m * caoCamBien(huong === 'doc', huong === 'doc' ? 3 / 4 : 4 / 3)) / ZOOM_MM[zoom]
// Zoom nhỏ nhất mà người chụp không phải đứng sát mặt người mẫu. Zoom gốc của dáng còn hợp thì giữ
export function zoomHop(khungM, huong, goc) {
  const m = (z) => cachTheo(khungM, z, huong)
  if (goc && m(goc) >= 0.85 && m(goc) <= 4.6) return goc
  return m('1x') >= 1.2 ? '1x' : m('2x') >= 0.85 ? '2x' : '3x'
}
// Dáng với phần chụp đã đổi. D: hình 3D của dáng
export function dangRieng(d, D, may) {
  const g = { ...d.photo }
  if (may.huong) g.orientation = may.huong
  if (may.khung) {
    const thay = (1 - may.khung.v) * may.khung.cao // khung lấy được bao nhiêu mét người, tính từ chân mày xuống
    g.framing = thay >= D.mat.y - 0.04 ? (D.hop[4] / may.khung.cao < 0.5 ? 'canh_rong' : 'toan_than') : thay < 0.62 ? 'can_mat' : 'nua_nguoi'
  } else if (may.co) g.framing = may.co
  if (may.zoom) g.zoom = may.zoom
  else if (may.khung) g.zoom = zoomHop(may.khung.cao, g.orientation, g.framing === d.photo.framing ? d.photo.zoom : null)
  else if (may.co && may.co !== d.photo.framing)
    g.zoom = { canh_rong: '1x', toan_than: d.posture === 'ngoi_thap' ? '2x' : '1x', nua_nguoi: '2x', can_mat: '2x' }[may.co]
  return { ...d, photo: g }
}

// Các mốc trên người, tính bằng điểm ảnh của tấm tổng quát
export function mocNguoi(Q) {
  const { D, C } = Q,
    n = D.nguoi.length,
    tb = (f) => D.nguoi.reduce((a, p) => a + f(p.J), 0) / n,
    y = (f) =>
      tb((J) => {
        const v = f(J)
        return C.may(v[0], v[1], v[2])[1]
      }),
    cong = (a, K, v) => [0, 1, 2].map((i) => a[i] + K.s[i] * v[0] + K.u[i] * v[1] + K.f[i] * v[2]),
    giua = (a, b) => a.map((v, i) => (v + b[i]) / 2),
    ds = [{ id: 'may_', ten: 'chân mày', y: Q.mat.y }]
  if (n === 1) {
    ds.push({ id: 'dinh', ten: 'đỉnh đầu', y: y((J) => cong(J.dau, J.K.dau, [0, 0.12, 0])) })
    ds.push({ id: 'cam', ten: 'cằm', y: y((J) => cong(J.dau, J.K.dau, [0, -0.1, 0.05])) })
  }
  ds.push({ id: 'vai', ten: 'vai', y: y((J) => giua(J.vaiL, J.vaiR)) })
  if (n === 1) ds.push({ id: 'eo', ten: 'eo', y: y((J) => J.eo) })
  ds.push({ id: 'hong', ten: 'hông', y: y((J) => J.hongG) })
  ds.push({ id: 'goi', ten: 'đầu gối', y: y((J) => giua(J.goiL, J.goiR)) })
  ds.push({ id: 'chan', ten: 'bàn chân', y: Q.bao[3] })
  return ds
}
const VACH = [
  { id: 'tren', f: 1 / 3, ten: 'vạch trên' },
  { id: 'duoi', f: 2 / 3, ten: 'vạch dưới' },
  { id: 'day', f: 0.94, ten: 'mép dưới' },
]
// Vạch lưới nào đang gần mốc nào trên người nhất. Cặp chân mày với vạch trên, bàn chân với mép dưới được ưu tiên vì dễ canh nhất
export function canhVach(moc, k, chi = null) {
  let tot = null
  for (const m of moc)
    for (const v of VACH) {
      if (v.id === 'day' && m.id !== 'chan') continue
      const lech = (m.y - k.y) / k.h - v.f,
        gia =
          abs(lech) +
          ((m.id === 'may_' && v.id === 'tren') || (m.id === 'chan' && v.id === 'day')
            ? 0
            : m.id === 'may_' || m.id === 'vai' || m.id === 'chan'
              ? 0.012
              : 0.02)
      if (chi && !chi(m, v)) continue
      if (!tot || gia < tot.gia) tot = { moc: m, vach: v, lech, gia }
    }
  return tot
}
// Dời khung lên xuống để một mốc trên người nằm đúng vạch, mà mép dưới không cắt ngang khớp nào. Trả về khung gần chỗ người dùng thả nhất.
// Không cách nào vừa đúng vạch vừa tránh khớp ở cỡ này thì đổi cỡ một chút quanh đúng mốc đó
export function chotKhung(Q, kep_) {
  const k = Q.khung,
    { y: my, km } = Q.mat,
    thu = (y, h) => ({ v: (my - y) / h, cao: h / km }),
    hop = (y, h) => {
      const f = thu(y, h)
      return f.v >= 0.02 && f.v <= 0.96 && h >= kep_[0] * km - 1e-6 && h <= kep_[1] * km + 1e-6
    },
    cat = (y, h) => catDuoi({ ...Q, khung: { ...k, y, h } })
  let tot = null
  for (const m of mocNguoi(Q))
    for (const v of VACH) {
      if (v.id === 'day' && m.id !== 'chan') continue
      const uu =
        (m.id === 'may_' && v.id === 'tren') || (m.id === 'chan' && v.id === 'day')
          ? 0
          : m.id === 'may_' || m.id === 'vai' || m.id === 'chan'
            ? 0.012
            : 0.02
      let h = k.h,
        y = m.y - v.f * h,
        c = cat(y, h)
      const dau = c.khop ? c.ten : null
      for (let i = 0; i < 3 && c.khop; i++) {
        h = (c.toi - m.y) / (1 - v.f) + 0.004 * km
        y = m.y - v.f * h
        if (!(h > 0)) break
        c = cat(y, h)
      }
      if (c.khop || !hop(y, h)) continue
      const gia = abs(y - k.y) / k.h + abs(y + h - k.y - k.h) / k.h + uu
      if (!tot || gia < tot.gia) tot = { ...thu(y, h), gia, tranh: dau }
    }
  return tot
}
// Mép dưới của khung cắt ngang chỗ nào. khop: cắt đúng khớp, nhìn như bị cụt
export function catDuoi(Q) {
  const k = Q.khung,
    day = k.y + k.h,
    m = Object.fromEntries(mocNguoi(Q).map((v) => [v.id, v.y])),
    met = Q.C.k0,
    ngoi = Q.d.posture === 'ngoi' || Q.d.posture === 'ngoi_thap'
  if (day >= m.chan - 0.01 * met) return { ten: 'tron', chu: 'Lấy trọn cả bàn chân.', khop: false }
  const J = Q.D.nguoi.map((n) => n.J),
    co = J.reduce((a, j) => a + (Q.C.may(...j.coL)[1] + Q.C.may(...j.coR)[1]) / 2, 0) / J.length
  if (day > co - 0.1 * met) return { ten: 'co_chan', chu: 'Đang cắt ngang cổ chân.', khop: true, toi: m.chan + 0.05 * met }
  if (abs(day - m.goi) < 0.075 * met)
    return { ten: 'goi', chu: 'Đang cắt ngang đầu gối.', khop: true, toi: day > m.goi ? m.goi + 0.12 * met : m.goi - 0.13 * met }
  if (day > m.goi) return { ten: 'ong', chu: 'Mép dưới cắt ngang ống chân.', khop: false }
  if (ngoi && day > m.hong) return { ten: 'dui', chu: 'Mép dưới cắt ngang đùi.', khop: false }
  if (day > m.hong + 0.07 * met) return { ten: 'dui', chu: 'Mép dưới cắt ngang giữa đùi, đừng cắt ở gối.', khop: false }
  if (day > m.hong - 0.06 * met) return { ten: 'hong', chu: 'Mép dưới cắt ngang hông.', khop: false }
  const eo = m.eo ?? m.hong - 0.15 * met
  if (day > eo - 0.05 * met) return { ten: 'eo', chu: 'Mép dưới cắt ngang eo.', khop: false }
  if (day > m.vai + 0.1 * met) return { ten: 'nguc', chu: 'Mép dưới cắt ngang ngực, giữ trọn cằm.', khop: false }
  return { ten: 'co', chu: 'Đang cắt ngang cổ.', khop: true, toi: m.vai + 0.17 * met }
}
// Mép khung bên nào đang cắt mất người. Cận mặt thì chỉ tính cái đầu, vai được phép ra ngoài
export function catBen(Q) {
  const k = Q.khung,
    met = Q.C.k0,
    can = Q.d.photo.framing === 'can_mat',
    diem = Q.D.nguoi.flatMap((n) => {
      const J = n.J
      return can
        ? [[J.dau, 0.12]]
        : [
            [J.dau, 0.12],
            [J.vaiL, 0.05],
            [J.vaiR, 0.05],
            [J.khuyuL, 0.04],
            [J.khuyuR, 0.04],
            [J.tayL, 0.09],
            [J.tayR, 0.09],
            [J.goiL, 0.06],
            [J.goiR, 0.06],
            [J.coL, 0.1],
            [J.coR, 0.1],
          ]
    })
  let trai = 0,
    phai = 0
  for (const [v, r] of diem) {
    const [x, y] = Q.C.may(...v)
    if (y < k.y || y > k.y + k.h) continue
    trai = max(trai, k.x - (x - r * met))
    phai = max(phai, x + r * met - k.x - k.w)
  }
  if (max(trai, phai) < 0.02 * met) return null
  return trai > phai ? 'trai' : 'phai'
}
// Người nằm ở phần nào của khung theo chiều ngang
export function cotDung(u) {
  if (abs(u - 0.5) < 0.035) return { loai: 'cot', u: 0.5 }
  for (const [f, ten] of [
    [1 / 3, 'trái'],
    [2 / 3, 'phải'],
  ])
    if (abs(u - f) < 0.035) return { loai: 'lech', u: f, chu: `Đặt người ở vạch dọc bên ${ten}` }
  const ben = u < 0.5 ? 'trái' : 'phải',
    xa = u < 0.5 ? u < 1 / 3 : u > 2 / 3
  return { loai: 'lech', u, chu: xa ? `Đặt người giữa mép ${ben} và vạch dọc bên ${ben}` : `Đặt người hơi lệch ${ben} so với chính giữa` }
}
// Người cao mấy phần khung, nói bằng phân số quen thuộc
export function phanKhung(t) {
  const ds = [
    [1 / 4, 'một phần tư khung'],
    [1 / 3, 'một phần ba khung'],
    [0.4, 'hai phần năm khung'],
    [1 / 2, 'nửa khung'],
    [2 / 3, 'hai phần ba khung'],
    [3 / 4, 'ba phần tư khung'],
  ]
  return ds.reduce((a, b) => (abs(b[0] - t) < abs(a[0] - t) ? b : a))[1]
}
export const MAY_CAO = {
  ngang_goi: ['ngồi xuống, để máy ngang gối', 'Ngửa máy lên một chút, chân sẽ dài ra.', 'Ngang gối'],
  ngang_hong: ['hạ máy ngang hông', 'Quỳ một gối, ngửa máy lên một chút là đủ.', 'Ngang hông'],
  ngang_nguc: ['cầm máy ngang ngực', 'Giữ máy thẳng, đừng ngửa đừng cúi.', 'Ngang ngực'],
  ngang_mat: ['nâng máy ngang mắt', 'Đứng thẳng, giữ máy không nghiêng.', 'Ngang mắt'],
}
export const kepKhung = (k, cao0, cao1) => ({ cao: max(cao0, min(cao1, k.cao)), u: max(0.05, min(0.95, k.u)), v: max(0.04, min(0.94, k.v)) })
