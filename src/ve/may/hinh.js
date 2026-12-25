// Các hình nền tảng: người trong ảnh cảnh, người mẫu xoay được, sa bàn chỗ đứng. Tất cả vẽ trên một canvas 2D.
import { dungNguoi, latNguoi, latLuoi, veLuoi, tachNet, veMat, doTua, hopKhoi, MAU, TUONG } from './nguoi-mau.js'
import { DANG, CHUP, CAO_MAY } from './dang.js'
import { THU_VIEN } from './du-lieu.js'
import { benHop } from './bo-cuc.js'
import { tiLe, caoCamBien, caoMay, khungCaoM, cachDung, diMayBuoc, BUOC, ZOOM_MM } from './tinh-khung.js'
import { catDuoi, dangRieng } from './khung-rieng.js'
import { cachTienCanh, cotNen, cotTienCanh, denCua, doBong, hoaCanh, khungLayDinh, khungSau, laySau, LAT_NEN_CAO, matDinh, NEN_CAO, phongNen, thuDuoc, zoomSau } from './chieu-sau.js'

export const CHU = "'Be Vietnam Pro', system-ui, sans-serif"
export const M = { nen: '#10202F', khung: '#FFD34D', nhan: '#A63D60', nhat: '#FBE6EC', muc: '#2B2328', don: '#FF6B5E', sang: '#FFF3C4' }
export const theoId = Object.fromEntries(THU_VIEN.map((d) => [d.id, d]))
export const TOC = ['dai', 'ngan', 'bui'],
  BO = [MAU.hong, MAU.xanh, MAU.vang],
  { max, min, round, ceil, floor, sin, cos, PI, abs } = Math
export const giay = (w, h) => {
  const c = document.createElement('canvas')
  c.width = max(1, ceil(w))
  c.height = max(1, ceil(h))
  return c
}
export const kep = (v, a, b) => max(a, min(b, v)),
  pha = (a, b, t) => a + (b - a) * t

/* ---------- Dáng: dựng một lần rồi giữ lại ---------- */
const kho = new Map()
// Đồ để ngồi, để tựa của một dáng. Dáng đã chỉnh có thể ngồi cao thấp khác, hoặc lật bên
export const doCua = (p) => {
  let L = doTua(p.do, p.rong)
  if (p.latDo) L = latLuoi(L)
  const k = p.caoDo ?? 1
  return k === 1 ? L : L.map((m) => ({ ...m, P: m.P.map((v, i) => (i % 3 === 1 ? v * k : v)) }))
}
export function layDang(id, lat = false, tho = 1) {
  const khoa = id + (lat ? '|lat' : '') + '|' + tho
  if (kho.has(khoa)) return kho.get(khoa)
  let kq
  if (lat) {
    const g = layDang(id, false, tho)
    kq = { nguoi: g.nguoi.map((n) => ({ ...latNguoi(n), mau: n.mau })), do: latLuoi(g.do), loaiDo: g.loaiDo, moDuoi: g.moDuoi }
  } else {
    const p = DANG[id]
    kq = {
      nguoi: p.nguoi.map((o, i) => ({ ...dungNguoi(o, { bodyM: o.cao ?? 1.6, toc: TOC[i], min_: tho }), mau: BO[i] })),
      do: doCua(p),
      loaiDo: p.do,
      moDuoi: p.moDuoi,
    }
  }
  const h = [9, 9, 9, -9, -9, -9]
  for (const n of kq.nguoi)
    for (const m of n.L)
      for (let i = 0; i < m.P.length; i += 3)
        for (let k = 0; k < 3; k++) {
          const v = m.P[i + k]
          if (v < h[k]) h[k] = v
          if (v > h[k + 3]) h[k + 3] = v
        }
  const tb = (f) => kq.nguoi.reduce((a, n) => a + f(n), 0) / kq.nguoi.length
  kq.hop = h
  kq.mat = { x: tb((n) => n.J.dau[0]), y: tb((n) => n.J.dau[1] + 0.026), z: tb((n) => n.J.dau[2] + 0.05) }
  kq.rong = h[3] - h[0]
  const dx = kq.nguoi.map((n) => n.J.dau[0])
  kq.rongDau = max(...dx) - min(...dx) + 0.28
  kq.ghe = DANG[id].nguoi[0].ghe
  if (kho.size > 60) kho.delete(kho.keys().next().value)
  kho.set(khoa, kq)
  return kq
}
export const daCo = (id, lat = false, tho = 1) => kho.has(id + (lat ? '|lat' : '') + '|' + tho)

/* ---------- Tem: người mẫu đã vẽ sẵn thành một miếng ảnh trong suốt ---------- */
export function tem(
  D,
  may,
  bien,
  { kieu = 'mau', do_ = false, phan = null, net = 2.2, them = [], net2 = 1.6, gioiHan = 2.6e6, nhe = false, vien = null, den = {}, hoa = null } = {},
) {
  // nhe: đang kéo, vẽ ít điểm ảnh cho kịp tay
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9
  const nhom = D.nguoi.map((n) => ({
    ...n,
    mau: kieu === 'tuong' ? { ...TUONG, net: TUONG.net } : n.mau,
    mauBo: phan ? (b) => (b === phan ? n.mau : TUONG) : null,
  }))
  if (do_ && D.do.length) nhom.push({ L: D.do, mau: phan === 'cho' ? { ...TUONG, do: MAU.hong.ao } : MAU.hong })
  nhom.push(...them)
  for (const { L } of nhom)
    for (const m of L)
      for (let i = 0; i < m.P.length; i += 9) {
        const q = may(m.P[i], m.P[i + 1], m.P[i + 2])
        if (q[0] < x0) x0 = q[0]
        if (q[0] > x1) x1 = q[0]
        if (q[1] < y0) y0 = q[1]
        if (q[1] > y1) y1 = q[1]
      }
  const e = net + 5
  x0 = floor(max(x0 - e, bien[0]))
  y0 = floor(max(y0 - e, bien[1]))
  x1 = ceil(min(x1 + e, bien[2]))
  y1 = ceil(min(y1 + e, bien[3]))
  if (x1 - x0 < 2 || y1 - y0 < 2) return null
  const w = x1 - x0,
    h = y1 - y0,
    S = kep(Math.sqrt(gioiHan / (w * h)), nhe ? 0.25 : 1, net2),
    W = ceil(w * S),
    H = ceil(h * S),
    m2 = (X, Y, Z) => {
      const q = may(X, Y, Z)
      return [(q[0] - x0) * S, (q[1] - y0) * S, q[2]]
    }
  const R = veLuoi(nhom, m2, W, H, den),
    a = m2(0, 0, 0),
    b = m2(0, 1, 0),
    pm = abs(a[1] - b[1])
  tachNet(R, max(2, pm * 0.02), 0.5, nhe)
  // hoa: nhân màu cho người mẫu ăn màu với cảnh
  if (hoa) for (let i = 0; i < R.C.length; i += 4) if (R.C[i + 3]) for (let k = 0; k < 3; k++) R.C[i + k] *= hoa[k]
  if (vien) toVien(R, vien.r * S, vien.mau)
  const c = giay(W, H),
    x = c.getContext('2d')
  x.putImageData(new ImageData(R.C, W, H), 0, 0)
  for (const n of nhom) if (n.M) veMat(x, R, n.M, m2, phan && phan !== 'mat' ? TUONG : n.mau)
  return { c, x: x0, y: y0, w, h, S }
}
// Viền vẽ thẳng vào điểm ảnh: đang kéo thì đỡ phải in chồng tám lần
function toVien({ Z, C, W, H }, r, mau) {
  const c = [1, 3, 5].map((i) => parseInt((mau.length < 7 ? mau.replace(/[0-9a-f]/gi, '$&$&') : mau).slice(i, i + 2), 16)),
    n = ceil(r + 0.5),
    ds = []
  for (let j = -n; j <= n; j++)
    for (let i = -n; i <= n; i++) {
      const a = kep(r + 0.5 - Math.hypot(i, j), 0, 1)
      if (a > 0 && (i || j)) ds.push([i, j, round(a * 255)])
    }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const o = y * W + x
      if (Z[o] > 1e8) continue
      if (x && x < W - 1 && y && y < H - 1 && Z[o - 1] < 1e8 && Z[o + 1] < 1e8 && Z[o - W] < 1e8 && Z[o + W] < 1e8) continue
      for (const [i, j, a] of ds) {
        const p = x + i,
          q = y + j
        if (p < 0 || q < 0 || p >= W || q >= H) continue
        const k = q * W + p
        if (Z[k] < 1e8 || C[k * 4 + 3] >= a) continue
        C[k * 4] = c[0]
        C[k * 4 + 1] = c[1]
        C[k * 4 + 2] = c[2]
        C[k * 4 + 3] = a
      }
    }
}
// Viền trắng quanh người cho nổi trên mọi nền
export function vienTrang(t, r, mau = '#fff', nhe = false) {
  if (nhe) {
    const w = t.c.width,
      h = t.c.height,
      e = r * t.S,
      a = giay(w, h),
      y = a.getContext('2d'),
      g = giay(w, h),
      x = g.getContext('2d')
    y.drawImage(t.c, 0, 0)
    y.globalCompositeOperation = 'source-in'
    y.fillStyle = mau
    y.fillRect(0, 0, w, h)
    for (let i = 0; i < 8; i++) x.drawImage(a, cos((i * PI) / 4) * e, sin((i * PI) / 4) * e)
    x.drawImage(t.c, 0, 0)
    return { ...t, c: g }
  }
  const w = t.w,
    h = t.h,
    g = giay(w, h),
    a = giay(w, h),
    y = a.getContext('2d')
  y.imageSmoothingQuality = 'high'
  y.drawImage(t.c, 0, 0, w, h)
  y.globalCompositeOperation = 'source-in'
  y.fillStyle = mau
  y.fillRect(0, 0, w, h)
  const x = g.getContext('2d')
  x.imageSmoothingQuality = 'high'
  const v = r < 6 ? 12 : 20
  for (let i = 0; i < v; i++) x.drawImage(a, cos((i * 2 * PI) / v) * r, sin((i * 2 * PI) / v) * r)
  x.drawImage(t.c, 0, 0, w, h)
  return { ...t, c: g, S: 1 }
}
// Bóng áp đất: ép phần thấp của người xuống mặt sàn (hoặc mặt ghế) rồi làm mờ
const khoThap = new WeakMap(),
  khoDay = new WeakMap()
function phanThap(m, cao, day) {
  let k = khoThap.get(m)
  if (!k) khoThap.set(m, (k = new Map()))
  const ma = cao + '|' + day
  if (k.has(ma)) return k.get(ma)
  const n = m.P.length / 3,
    so = new Int32Array(n).fill(-1),
    P = [],
    T = [],
    thap = (i) => m.P[i * 3 + 1] < cao + day,
    lay = (i) => {
      if (so[i] < 0) {
        so[i] = P.length / 3
        P.push(m.P[i * 3], cao, m.P[i * 3 + 2])
      }
      return so[i]
    }
  for (let i = 0; i < m.T.length; i += 3)
    if (thap(m.T[i]) && thap(m.T[i + 1]) && thap(m.T[i + 2])) T.push(lay(m.T[i]), lay(m.T[i + 1]), lay(m.T[i + 2]))
  const kq = T.length
    ? { ...m, P: new Float32Array(P), N: new Float32Array(P.length), A: new Float32Array(P.length / 3).fill(1), T: new Uint32Array(T) }
    : null
  k.set(ma, kq)
  return kq
}
export function bongDat(D, may, cao = 0, day = 0.24, loc = null) {
  const L = []
  for (const n of D.nguoi)
    for (const m of n.L) {
      if (loc && !loc(m)) continue
      const p = phanThap(m, cao, day)
      if (p) L.push(p)
    }
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9
  for (const m of L)
    for (let i = 0; i < m.P.length; i += 3) {
      const q = may(m.P[i], cao, m.P[i + 2])
      x0 = min(x0, q[0])
      x1 = max(x1, q[0])
      y0 = min(y0, q[1])
      y1 = max(y1, q[1])
    }
  if (x1 < x0) return null
  const a = may(0, cao, 0),
    b = may(0, cao + 1, 0),
    pm = abs(a[1] - b[1]),
    S = min(1, 150 / pm),
    r = max(1, round(0.03 * pm * S)),
    e = (r * 3 + 3) / S,
    W = ceil((x1 - x0 + 2 * e) * S),
    H = ceil((y1 - y0 + 2 * e) * S)
  const R = veLuoi(
      [{ L, mau: MAU.hong }],
      (X, Y, Z) => {
        const q = may(X, Y, Z)
        return [(q[0] - x0 + e) * S, (q[1] - y0 + e) * S, q[2]]
      },
      W,
      H,
      { haiMat: true },
    ),
    A = new Float32Array(W * H)
  for (let i = 0; i < W * H; i++) A[i] = R.C[i * 4 + 3]
  lamMo(A, W, H, r)
  for (let i = 0; i < W * H; i++) {
    R.C[i * 4] = 24
    R.C[i * 4 + 1] = 16
    R.C[i * 4 + 2] = 22
    R.C[i * 4 + 3] = A[i]
  }
  const c = giay(W, H)
  c.getContext('2d').putImageData(new ImageData(R.C, W, H), 0, 0)
  return { c, x: x0 - e, y: y0 - e, w: W / S, h: H / S }
}
// Bóng nắng: cả người đổ xuống mặt sàn theo hướng nắng. do_: đi sang ngang, ra sau bao nhiêu trên mỗi mét chiều cao
export function bongNang(D, may, [kx, kz]) {
  const L = D.nguoi.flatMap((n) => n.L),
    m = (X, Y, Z) => may(X + kx * Y, 0.004, Z + kz * Y)
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9
  for (const { P } of L)
    for (let i = 0; i < P.length; i += 9) {
      const q = m(P[i], P[i + 1], P[i + 2])
      x0 = min(x0, q[0])
      x1 = max(x1, q[0])
      y0 = min(y0, q[1])
      y1 = max(y1, q[1])
    }
  if (x1 - x0 < 2 || y1 - y0 < 1) return null
  const a = may(0, 0, 0),
    b = may(0, 1, 0),
    pm = abs(a[1] - b[1]),
    S = min(1, 170 / pm, 700 / (x1 - x0), 700 / (y1 - y0)),
    r = max(1, round(0.018 * pm * S)),
    e = (r * 3 + 3) / S,
    W = ceil((x1 - x0 + 2 * e) * S),
    H = ceil((y1 - y0 + 2 * e) * S),
    R = veLuoi(
      [{ L, mau: MAU.hong }],
      (X, Y, Z) => {
        const q = m(X, Y, Z)
        return [(q[0] - x0 + e) * S, (q[1] - y0 + e) * S, q[2]]
      },
      W,
      H,
      { haiMat: true },
    ),
    A = new Float32Array(W * H)
  for (let i = 0; i < W * H; i++) A[i] = R.C[i * 4 + 3]
  lamMo(A, W, H, r)
  for (let i = 0; i < W * H; i++) {
    R.C[i * 4] = 26
    R.C[i * 4 + 1] = 24
    R.C[i * 4 + 2] = 40
    R.C[i * 4 + 3] = A[i] * 0.72
  }
  const c = giay(W, H)
  c.getContext('2d').putImageData(new ImageData(R.C, W, H), 0, 0)
  return { c, x: x0 - e, y: y0 - e, w: W / S, h: H / S }
}
function lamMo(A, W, H, r) {
  const B = new Float32Array(max(W, H)),
    chay = (o, buoc, n) => {
      let t = 0
      for (let i = 0; i < n; i++) B[i] = A[o + i * buoc]
      for (let i = -r; i < n; i++) {
        if (i + r < n) t += B[i + r]
        if (i - r - 1 >= 0) t -= B[i - r - 1]
        if (i >= 0) A[o + i * buoc] = t / (2 * r + 1)
      }
    }
  for (let k = 0; k < 3; k++) {
    for (let y = 0; y < H; y++) chay(y * W, 1, W)
    for (let x = 0; x < W; x++) chay(x, W, H)
  }
}
// Ngồi bậc thềm: mỗi bàn chân một bóng, nằm đúng trên bậc nó đang đặt. Hai chân cùng một mặt sàn thì chung một bóng
const thapNhat = (n, s = null) => {
  let k = khoDay.get(n)
  if (!k) khoDay.set(n, (k = {}))
  return (k[s ?? 'ca'] ??= timDay(n, s))
}
const timDay = (n, s) => {
  let y = 9
  for (const m of n.L) if (!s || (m.ben === s && (m.mau === 'de' || m.mau === 'giay'))) for (let i = 1; i < m.P.length; i += 3) y = min(y, m.P[i])
  return max(0, y)
}
export function bongChan(n, may) {
  const a = thapNhat(n, 'L'),
    b = thapNhat(n, 'R')
  return abs(a - b) < 0.05
    ? [bongDat({ nguoi: [n] }, may, min(a, b))]
    : ['L', 'R'].map((s) => bongDat({ nguoi: [n] }, may, s === 'L' ? a : b, 0.13, (m) => m.ben === s && m.bo === 'chan'))
}
export const veBong = (x, b, dam = 0.5) => {
  if (!b) return
  x.save()
  x.imageSmoothingEnabled = true
  x.imageSmoothingQuality = 'high'
  x.globalAlpha = min(1, dam * 1.3)
  x.drawImage(b.c, b.x, b.y, b.w, b.h)
  x.restore()
}

/* ---------- Máy ảnh của tấm tổng quát ---------- */
// chup: { id, x, y, s, lat, ben }. x, y là chỗ người đứng trên ảnh (0..1). s là số điểm ảnh trên một mét, chia cho chiều cao ảnh.
// tam: độ cao đặt máy khi vẽ hình trong máy ảnh của bài chụp, tính bằng mét. Bỏ trống thì là độ cao lúc chụp tấm tổng quát
// goc 'thap': máy ngang gối cho chân dài, lấy được trời và mái. Chỉ hợp với dáng đứng toàn thân
const gocThap = (chup, d) => chup.goc === 'thap' && d.people === 1 && d.photo.framing === 'toan_than' && (d.posture === 'dung' || d.posture === 'di_chuyen')
export function mayCuaAnh(anh, chup) {
  const f = (anh.focal35 / caoCamBien(anh.w < anh.h, anh.w / anh.h)) * anh.h,
    k0 = chup.s * anh.h,
    D = f / k0,
    yh = (anh.chanTroi ?? 0.5) * anh.h,
    y = chup.y * anh.h,
    ep = chup.may?.cao,
    cao0 = kep((y - yh) / k0, 0.5, 2.6),
    cao = chup.tam ?? (ep ? CAO_MAY[ep] : cao0),
    X0 = (chup.x * anh.w - anh.w / 2) / k0
  const may = (X, Y, Z) => {
    const d = max(0.25, D - Z),
      k = f / d
    return [anh.w / 2 + (X0 + X) * k, y - cao * k0 + (cao - Y) * k, d]
  }
  return { may, D, f, cao, cao0, k0 }
}
export const xaGan = (anh, y) => (y - (anh.chanTroi ?? 0.5)) / 1.5 // cỡ người đúng phối cảnh khi máy cao 1,5 m
const XA_NEN_CAO = 2.9 // mét, lấy trọn tòa tháp phía sau: máy cách người chừng này thì người thấp hơn nó hẳn
export function doChup(anh, chup) {
  let Q = doMot(anh, chup)
  // Vật ở xa mà cao thì zoom vào là mất đỉnh: bớt zoom, tới 1x vẫn mất thì ngồi xuống lấy trọn nó. Người dùng đã tự chọn zoom, tự kéo khung thì theo người dùng
  if (Q.sau?.loai === 'nen_xa' && !chup.may?.khung && !chup.may?.zoom)
    for (const z of ['2x', '1x']) if (ZOOM_MM[z] < ZOOM_MM[Q.d.photo.zoom] && matDinh(Q, anh, chup)) Q = doMot(anh, chup, z)
  return Q
}
function doMot(anh, chup, epZoom = null) {
  const D = layDang(chup.id, chup.lat),
    kh = chup.may?.khung,
    layTron = epZoom === '1x',
    d1 = chup.may ? dangRieng(theoId[chup.id], D, chup.may) : theoId[chup.id],
    d0 = layTron ? { ...d1, photo: { ...d1.photo, framing: 'toan_than' } } : d1,
    C = mayCuaAnh(anh, chup),
    S1 = laySau(anh, chup, d0),
    S0 = layTron && S1 ? { ...S1, K: NEN_CAO } : S1,
    caoM0 = khungCaoM(d0, D.mat.y, D.rong, 1.6, D.rongDau),
    // Tiền cảnh: máy phải đứng sau vật che góc. Vật nằm quá xa người thì khung nào cũng không với tới, bỏ cách này
    itNhat = S0?.loai === 'tien_canh' ? cachTienCanh(S0, anh, C) : 0,
    voi = !itNhat || kh || itNhat < cachDung({ ...d0, photo: { ...d0.photo, zoom: '3x' } }, caoM0).m * 1.7,
    // Khung đã tự kéo thì ba cách tự quyết khung thôi không dùng nữa
    S = S0 && !(kh && S0.K.rieng) && voi ? S0 : null,
    d = S && !kh ? { ...d0, photo: { ...d0.photo, zoom: epZoom ?? zoomSau(S, d0, caoM0, C.D, chup.may?.zoom, itNhat) } } : d0,
    caoCam = chup.may?.cao ?? S?.K.cao ?? (gocThap(chup, d0) ? 'ngang_goi' : caoMay(d0)),
    // Bài có hạ máy thì hình trong máy vẽ đúng theo độ cao mới: người nhìn từ dưới lên, đường chân trời hạ xuống
    tam = S?.K.ha || (!S && gocThap(chup, d0)) ? (chup.may?.cao ? null : S?.K.tam) ?? CAO_MAY[caoCam] : null,
    goc = { tam, ha: tam ? kep(tam / C.cao0, 0.15, 1.35) : 1 },
    g = d.photo,
    [mx, my] = C.may(D.mat.x, D.mat.y, D.mat.z),
    km = C.f / max(0.25, C.D - D.mat.z),
    a = tiLe(g)
  let cao = (kh ? kh.cao : caoM0) * km
  const b = [1e9, 1e9, -1e9, -1e9]
  for (const X of [D.hop[0], D.hop[3]])
    for (const Y of [D.hop[1], D.hop[4]])
      for (const Z of [D.hop[2] * 0.7, D.hop[5] * 0.85]) {
        const q = C.may(X, Y, Z)
        b[0] = min(b[0], q[0])
        b[1] = min(b[1], q[1])
        b[2] = max(b[2], q[0])
        b[3] = max(b[3], q[1])
      }
  if (kh) {
    // người dùng tự kéo khung: giữ đúng khung đó
    const rong = cao * a,
      x = mx - kh.u * rong,
      y = my - kh.v * cao,
      can = cachDung(d, kh.cao),
      ho = max(-x, -y, x + rong - anh.w, y + cao - anh.h, 0) / cao
    return {
      d,
      D,
      C,
      ben: kh.u < 0.42 ? 'trai' : kh.u > 0.58 ? 'phai' : 'giua',
      khung: { x, y, w: rong, h: cao },
      mat: { x: mx, y: my, km },
      bao: b,
      khungM: kh.cao,
      can,
      di: diMayBuoc(C.D, can.m),
      cao: caoCam,
      ...goc,
      thieu: ho > 0.04,
      tay: { u: kh.u, v: kh.v },
      ...them2(S, { b, mx, C, can, ben: kh.u < 0.42 ? 'trai' : kh.u > 0.58 ? 'phai' : 'giua' }),
    }
  }
  if (S?.K.rieng) {
    const k = khungSau(S, { b, m: { x: mx, y: my }, a, ha: goc.ha }),
      khungM = k.h / km,
      can = cachDung(d, khungM),
      ho = max(-k.x, -k.y, k.x + k.w - anh.w, S.loai === 'phan_chieu' ? 0 : k.y + k.h - anh.h, 0) / k.h
    return {
      d: { ...d, photo: { ...g, framing: (b[3] - b[1]) / k.h < 0.5 ? 'canh_rong' : 'toan_than' } },
      D,
      C,
      ben: 'giua',
      khung: k,
      mat: { x: mx, y: my, km },
      bao: b,
      khungM,
      can,
      di: diMayBuoc(C.D, can.m),
      cao: caoCam,
      ...goc,
      thieu: ho > 0.04,
      vt: { u: 0.5, v: (my - k.y) / k.h },
      ...them2(S, { b, mx, C, can, ben: 'giua' }),
    }
  }
  if (g.framing === 'toan_than') cao = max(cao, ((b[3] - my) / (2 / 3)) * 1.05, (my - b[1]) * 3 * 1.05, (b[2] - b[0]) / 0.9 / a)
  // Kéo nền lại gần: đặt người ở cột nào thấy được vật phía sau nhiều nhất
  const gan = cachDung(d, cao / km).m,
    lui = layTron ? max(1, XA_NEN_CAO / gan) : 1, // lấy trọn tòa tháp thì còn lùi thêm chừng này lần
    benNen = S?.loai === 'nen_xa' ? cotNen(S, { b, m: { x: mx }, rong: cao * lui * a, phong: phongNen(C.D, gan * lui, layTron ? 0.12 : 1), rongAnh: layTron ? anh.w : 0 }) : null,
    benChon = chup.ben ?? benNen ?? (itNhat && S ? cotTienCanh(S, mx, benHop(d, chup)) : benHop(d, chup)),
    cot = { giua: 0.5, trai: 1 / 3, phai: 2 / 3 }[benChon]
  let rongThem = false
  // Đứng đúng cột đã chọn mà bàn tay hay một bên người thò ra ngoài khung thì lùi thêm cho đủ, không dời người khỏi cột. Phải lùi quá xa mới chịu dời
  const canRong = (a0, a1, le) => max((mx - a0) / (cot - le), (a1 - mx) / (1 - cot - le)) / a
  let tay = null
  if (g.framing === 'nua_nguoi' && d.people === 1) {
    const t = ['L', 'R']
        .map((s) => D.nguoi[0].J['tay' + s])
        .filter((v) => v[1] > D.mat.y - 0.62)
        .map((v) => C.may(...v)[0]),
      l = 0.12 * km
    if (t.length) tay = [min(...t) - l, max(...t) + l]
  }
  if (tay || g.framing === 'toan_than') {
    const can = (tay ? canRong(tay[0], tay[1], 0) : canRong(b[0], b[2], 0.04)) * 1.001,
      cu = cao,
      tran = cu * (d.posture === 'ngoi_thap' ? 2 : 1.5)
    if (can > cu) {
      const cat = (h) => tay && catDuoi({ d, D, C, khung: { x: 0, y: my - h / 3, w: h * a, h }, mat: { x: mx, y: my, km }, bao: b }).khop,
        vua = min(can, tay ? tran : cu * 1.35)
      let h = vua
      while (h <= tran && cat(h)) h += cu * 0.02
      if (h > tran) {
        h = vua
        while (h > cu && cat(h)) h -= cu * 0.02
      }
      if (h > cu) {
        cao = h
        rongThem = true
      }
    }
  }
  // Tiền cảnh: lùi cho đủ để đứng sau vật che góc. Máy ngang gối: lùi cho đủ 2 mét, gần hơn thì chân phình to
  const phaiXa = S && itNhat ? itNhat : layTron && S ? XA_NEN_CAO : !S && goc.tam && caoCam === 'ngang_goi' ? 2 : 0
  if (phaiXa) {
    const co = phaiXa / cachDung(d, cao / km).m
    if (co > 1.02) {
      cao *= min(co, 1.8)
      rongThem = true
    }
  }
  if (S && layTron) {
    const nay = ZOOM_MM['1x'] / caoCamBien(true, a) / C.f,
      can = khungLayDinh(S, { chan: b[3], ch: (anh.chanTroi ?? 0.5) * anh.h, ha: goc.ha, nay })
    if (can > cao) {
      cao = min(can, 4.2 * km)
      rongThem = true
    }
  }
  const caoDung = cao
  if (g.framing === 'canh_rong') cao = min(cao, anh.h, anh.w / a) // rộng nhất là cả tấm ảnh cảnh, còn khoảng cách vẫn tính theo khung đúng
  const ben = benChon,
    rong = cao * a
  let x = mx - rong * cot,
    y = g.framing === 'canh_rong' ? b[3] - cao * 0.88 : my - cao / 3
  if (rongThem && !tay) y = min(y, b[3] - 0.94 * cao) // lùi thêm thì chân vẫn sát mép dưới như bài nói
  if (g.framing === 'toan_than') {
    x = min(x, b[0] - rong * 0.04)
    x = max(x, b[2] + rong * 0.04 - rong)
  }
  // nửa người mà tay đưa ra thì nhích khung cho đủ bàn tay, không để mép ảnh cắt ngang cổ tay
  if (tay && tay[1] - tay[0] < rong) x = kep(x, tay[1] - rong, tay[0])
  // Lấn ra ngoài tấm ảnh cảnh chưa tới một phần mười khung thì thôi, vì ngoài đời cảnh vẫn còn đó; giữ khung đúng vạch mà bài sẽ nói. Cảnh rộng thì dời vào cho thấy trọn cảnh thật
  const lan = (v, c, m) => max(-v, v + c - m, 0),
    nhe = (v, c, m) => c <= m && lan(v, c, m) <= 0.1 * c
  if (g.framing === 'canh_rong') {
    const day = (v, c, m) => (nhe(v, c, m) ? kep(v, 0, m - c) : v)
    x = day(x, rong, anh.w)
    y = day(y, cao, anh.h)
  }
  const khungM = max(cao, g.framing === 'canh_rong' ? caoDung : 0) / km,
    can = cachDung(d, khungM),
    di = diMayBuoc(C.D, can.m),
    ho = max(nhe(x, rong, anh.w) ? 0 : lan(x, rong, anh.w), nhe(y, cao, anh.h) ? 0 : lan(y, cao, anh.h)) / cao
  return {
    d,
    D,
    C,
    ben,
    khung: { x, y, w: rong, h: cao },
    mat: { x: mx, y: my, km },
    bao: b,
    khungM,
    them: rongThem,
    can,
    di,
    cao: caoCam,
    ...goc,
    thieu: ho > 0.04 || cao < caoDung * 0.88,
    ...them2(S, { b, mx, C, can, ben, thu: layTron && ((m) => thuDuoc(m, [x, y, x + rong, y + cao], anh, [mx, (anh.chanTroi ?? 0.5) * anh.h], b[3] - (b[3] - (anh.chanTroi ?? 0.5) * anh.h) * goc.ha, LAT_NEN_CAO)) }),
  }
}
// Phần chiều sâu ghi kèm vào kết quả đo: phong là nền xa to lên mấy lần, trai và tren là góc nào có tiền cảnh
function them2(S, { b, mx, C, can, ben, thu }) {
  if (!S) return {}
  const giua = S.hop ? (S.hop[0] + S.hop[2]) / 2 : (b[0] + b[2]) / 2,
    tren = !!S.hop && S.hop[3] < b[1] + (b[3] - b[1]) * 0.45 // cành lá treo trên cao thì che góc trên
  return {
    sau: { ...S, phong: S.loai !== 'nen_xa' ? 1 : thu ? thu(phongNen(C.D, can.m, 0.12)) : phongNen(C.D, can.m), trai: ben === 'giua' ? giua < mx : ben === 'phai', tren },
  }
}

// Vùng nhìn vượt ra ngoài ảnh cảnh thì lật gương cho liền
export function veCanh(x, anh, V, kv) {
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const a = i * anh.w,
        b = j * anh.h
      if (a + anh.w <= V[0] || a >= V[2] || b + anh.h <= V[1] || b >= V[3]) continue
      x.save()
      x.translate((a - V[0]) * kv, (b - V[1]) * kv)
      if (i) {
        x.translate(anh.w * kv, 0)
        x.scale(-1, 1)
      }
      if (j) {
        x.translate(0, anh.h * kv)
        x.scale(1, -1)
      }
      x.drawImage(anh.hinh, 0, 0, anh.w * kv + 0.6, anh.h * kv + 0.6)
      x.restore()
    }
}

/* ---------- Chữ và nét trên hình ---------- */
export function nhan(x, chu, cx, cy, u, { nen = 'rgba(16,32,47,.86)', mau = '#fff', co = 13, neo = 'giua', bien = null } = {}) {
  x.font = `600 ${co * u}px ${CHU}`
  const w = x.measureText(chu).width + 18 * u,
    h = (co + 13) * u
  let l = neo === 'trai' ? cx : neo === 'phai' ? cx - w : cx - w / 2,
    t = cy - h / 2
  if (bien) {
    l = kep(l, bien[0] + 6 * u, bien[2] - w - 6 * u)
    t = kep(t, bien[1] + 6 * u, bien[3] - h - 6 * u)
  }
  x.beginPath()
  x.roundRect(l, t, w, h, h / 2)
  x.fillStyle = nen
  x.fill()
  x.fillStyle = mau
  x.textBaseline = 'middle'
  x.textAlign = 'left'
  x.fillText(chu, l + 9 * u, t + h / 2 + 0.5 * u)
  return [l, t, w, h]
}
function goc4(x, k, u, day = 3.5, dai = 0.13) {
  const n = min(k.w, k.h) * dai,
    r = 10 * u,
    v = (w, m) => {
      x.lineWidth = w
      x.strokeStyle = m
      x.beginPath()
      for (const [a, b, p, q] of [
        [k.x, k.y, 1, 1],
        [k.x + k.w, k.y, -1, 1],
        [k.x + k.w, k.y + k.h, -1, -1],
        [k.x, k.y + k.h, 1, -1],
      ]) {
        x.moveTo(a, b + n * q)
        x.lineTo(a, b + r * q)
        x.quadraticCurveTo(a, b, a + r * p, b)
        x.lineTo(a + n * p, b)
      }
      x.stroke()
    }
  x.lineCap = 'round'
  v((day + 3) * u, 'rgba(16,32,47,.55)')
  v(day * u, M.khung)
}
export function muiTen(x, a, b, u, mau) {
  const g = Math.atan2(b[1] - a[1], b[0] - a[0])
  x.strokeStyle = mau
  x.fillStyle = mau
  x.lineWidth = 4 * u
  x.lineCap = 'round'
  x.beginPath()
  x.moveTo(a[0], a[1])
  x.lineTo(b[0] - cos(g) * 9 * u, b[1] - sin(g) * 9 * u)
  x.stroke()
  x.beginPath()
  x.moveTo(b[0], b[1])
  for (const s of [-1, 1]) x.lineTo(b[0] - cos(g + s * 0.5) * 16 * u, b[1] - sin(g + s * 0.5) * 16 * u)
  x.closePath()
  x.fill()
}

/* ---------- Người đứng trong ảnh cảnh ---------- */
const khoTem = new Map()
export function temAnh(anh, chup, kv, vung, kieu, nhap) {
  const p = [chup.id, chup.lat ? 1 : 0, kieu, anh.id, chup.may?.cao ?? '', chup.mo ? 1 : 0, chup.sang ?? '', chup.nang ?? '', chup.tam ?? ''].join('|'),
    k = [chup.x.toFixed(4), chup.y.toFixed(4), chup.s.toFixed(4), kv.toFixed(3), vung.map((v) => round(v / 8)).join()].join('|'),
    cu = khoTem.get(p + chup.o)
  if (cu && (cu.k === k || nhap)) return cu
  const { may } = mayCuaAnh(anh, chup),
    D = layDang(chup.id, chup.lat),
    m = (X, Y, Z) => {
      const q = may(X, Y, Z)
      return [q[0] * kv, q[1] * kv, q[2]]
    },
    bi = vung.map((v) => v * kv)
  let t = tem(D, m, bi, { kieu, den: denCua(chup), hoa: kieu === 'tuong' ? null : hoaCanh(anh, chup) })
  if (!t) return null
  const net = kep(kv * chup.s * anh.h * 0.0075, 1.6, 5)
  t = vienTrang(t, net, kieu === 'tuong' ? '#4A4250' : '#fff')
  if (D.moDuoi) {
    const x = t.c.getContext('2d'),
      a = m(0, D.moDuoi + 0.07, 0.1)[1] - t.y,
      b = m(0, D.moDuoi - 0.05, 0.1)[1] - t.y,
      g = x.createLinearGradient(0, a, 0, b)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, '#000')
    x.globalCompositeOperation = 'destination-out'
    x.fillStyle = g
    x.fillRect(0, a, t.w, t.h)
    x.globalCompositeOperation = 'source-over'
  }
  const bong = D.moDuoi ? [] : D.loaiDo === 'bac' ? D.nguoi.flatMap((n) => bongChan(n, m)) : [bongDat(D, m)]
  if (D.ghe > 0.1 && !D.moDuoi) bong.push(bongDat(D, m, D.ghe + 0.01, 0.13, (v) => v.mau === 'quan'))
  // Đứng dưới nắng thì có bóng đổ trên sàn. Ngồi ghế, ngồi bậc thì bóng gãy khúc, không vẽ
  const do2 = !D.moDuoi && !(D.ghe > 0.1) && D.loaiDo !== 'bac' ? doBong(chup) : null
  if (do2) bong.unshift(bongNang(D, m, do2))
  // Người dùng tự đặt dáng cần ghế, tường, lan can: vẽ mờ món đồ đó để không ai ngồi vào khoảng không
  const doMo = chup.mo && D.do.length ? doMoCua(D.do, m, bi, net) : null
  const kq = { k, t, kv, bong, doMo, goc: { x: chup.x, y: chup.y, s: chup.s } }
  if (khoTem.size > 11) khoTem.delete(khoTem.keys().next().value)
  khoTem.delete(p + chup.o)
  khoTem.set(p + chup.o, kq)
  return kq
}
export const datTem = (x, anh, T, chup, V, kv, b) => {
  const r = chup.s / T.goc.s,
    q = kv / T.kv,
    ox = chup.x * anh.w * kv - T.goc.x * anh.w * T.kv * q * r,
    oy = chup.y * anh.h * kv - T.goc.y * anh.h * T.kv * q * r
  return [b.x * q * r + ox - V[0] * kv, b.y * q * r + oy - V[1] * kv, b.w * q * r, b.h * q * r, q * r]
}

// Món đồ vẽ mờ: viền trắng rõ, bên trong nhìn xuyên được
export const MO_DO = 0.56
export function doMoCua(L, may, bien, net, o = {}) {
  const t = tem({ nguoi: [], do: L }, may, bien, { do_: true, net2: 1, ...o })
  return t && vienTrang(t, max(1.4, net * 0.7), '#fff', !!o.nhe)
}
// Phần nằm dưới người: đồ vẽ mờ rồi tới bóng
export function veDuoi(x, anh, T, chup, V, kv) {
  if (T.doMo) {
    const q = datTem(x, anh, T, chup, V, kv, T.doMo)
    x.globalAlpha = MO_DO
    x.drawImage(T.doMo.c, q[0], q[1], q[2], q[3])
    x.globalAlpha = 1
  }
  for (const b of T.bong)
    if (b) {
      const q = datTem(x, anh, T, chup, V, kv, b)
      veBong(x, { ...b, x: q[0], y: q[1], w: q[2], h: q[3] }, 0.55)
    }
}
export function vungCaCanh(anh, ti) {
  const a = anh.w / anh.h
  if (a <= ti && a > ti * 0.78) {
    const h = anh.w / ti
    return [0, (anh.h - h) * 0.8, anh.w, (anh.h - h) * 0.8 + h]
  }
  return a > ti ? [0, (anh.h - anh.w / ti) / 2, anh.w, (anh.h + anh.w / ti) / 2] : [(anh.w - anh.h * ti) / 2, 0, (anh.w + anh.h * ti) / 2, anh.h]
}

export const mauHang = (anh) => {
  if (anh.hang) return anh.hang
  const n = giay(24, 24),
    z = n.getContext('2d')
  z.imageSmoothingQuality = 'high'
  z.drawImage(anh.hinh, 0, 0, 24, 24)
  const d = z.getImageData(0, 0, 24, 24).data
  anh.hang = Array.from({ length: 6 }, (_, k) => {
    const m = [0, 0, 0]
    for (let j = k * 4; j < k * 4 + 4; j++) for (let i = 0; i < 24; i++) for (let q = 0; q < 3; q++) m[q] += d[(j * 24 + i) * 4 + q] / 96
    return `rgb(${m.map((v, q) => round(v * 0.3 + [16, 32, 47][q] * 0.7)).join()})`
  })
  return anh.hang
}
// nhap: đang kéo, dùng lại tem cũ cho nhanh. dem: đánh số các chỗ. soDau: số của chỗ đầu tiên, khi các chỗ chia ra nhiều tấm ảnh
// khung: vẽ bốn góc vàng của khung hình sẽ chụp. duoi: vẽ thêm gì đó lên ảnh, nằm dưới người
export function veTrenAnh(x, cw, ch, { anh, ds, chon, V, kieu = 'mau', nhap = false, dem = true, khung = true, duoi = null, soDau = 1, u = cw / 390 }) {
  const kv = cw / (V[2] - V[0]),
    P = (a, b) => [(a - V[0]) * kv, (b - V[1]) * kv],
    c = ds[chon],
    nhom = theoId[c.id].people > 1
  x.setTransform(1, 0, 0, 1, 0, 0)
  x.globalAlpha = 1
  x.fillStyle = M.nen
  x.fillRect(0, 0, cw, ch)
  x.imageSmoothingEnabled = true
  x.imageSmoothingQuality = 'high'
  if (V[0] < -1 || V[1] < -1 || V[2] > anh.w + 1 || V[3] > anh.h + 1) {
    const g = x.createLinearGradient(0, 0, 0, ch)
    mauHang(anh).forEach((m, i, d) => g.addColorStop(i / (d.length - 1), m))
    x.fillStyle = g
    x.fillRect(0, 0, cw, ch)
  }
  const [ax, ay] = P(0, 0),
    so = (chu, a, b, r, nen, co) => {
      x.beginPath()
      x.arc(a, b, r, 0, 7)
      x.fillStyle = nen
      x.fill()
      x.lineWidth = 2 * u
      x.strokeStyle = '#fff'
      x.stroke()
      x.fillStyle = '#fff'
      x.font = `700 ${co * u}px ${CHU}`
      x.textAlign = 'center'
      x.textBaseline = 'middle'
      x.fillText(chu, a, b + 0.5 * u)
    }
  x.drawImage(anh.hinh, ax, ay, anh.w * kv, anh.h * kv)
  duoi?.()
  // nhóm hai, ba người: chỗ chưa chọn chỉ hiện vòng tròn trên sàn cho đỡ rối
  if (dem && nhom)
    ds.forEach((c2, i) => {
      if (i === chon) return
      const C2 = mayCuaAnh(anh, c2),
        e = P(...C2.may(0, 0, 0)),
        w = 0.27 * C2.k0 * kv
      x.lineWidth = 2.6 * u
      x.strokeStyle = '#fff'
      x.fillStyle = 'rgba(16,32,47,.8)'
      x.beginPath()
      x.ellipse(e[0], e[1], w, w * 0.42, 0, 0, 7)
      x.fill()
      x.stroke()
      x.fillStyle = '#fff'
      x.font = `700 ${15 * u}px ${CHU}`
      x.textAlign = 'center'
      x.textBaseline = 'middle'
      x.fillText(String(i + soDau), e[0], e[1] + 0.5 * u)
    })
  for (const { c2, i } of ds
    .map((c2, i) => ({ c2, i }))
    .filter((q) => q.i === chon || !nhom)
    .sort((a, b) => a.c2.y - b.c2.y)) {
    const T = temAnh(anh, c2, kv, [-anh.w * 0.05, -anh.h * 0.05, anh.w * 1.05, anh.h * 1.05], kieu, nhap)
    if (!T) continue
    veDuoi(x, anh, T, c2, V, kv)
    const q = datTem(x, anh, T, c2, V, kv, T.t)
    x.drawImage(T.t.c, q[0], q[1], q[2], q[3])
  }
  const Q = doChup(anh, c),
    k = Q.khung,
    [kx, ky] = P(k.x, k.y)
  if (khung) goc4(x, { x: kx, y: ky, w: k.w * kv, h: k.h * kv }, u, 2.6)
  if (dem)
    ds.forEach((c2, i) => {
      if (i !== chon && nhom) return
      const D = layDang(c2.id, c2.lat),
        m = mayCuaAnh(anh, c2).may(D.mat.x, D.hop[4], D.mat.z),
        [a, b] = P(m[0], m[1]),
        r = (i === chon ? 15 : 13) * u
      so(String(i + soDau), a, max(b - r - 7 * u, r + 4 * u), r, i === chon ? M.nhan : 'rgba(16,32,47,.88)', i === chon ? 16 : 14)
    })
  return Q
}

/* ---------- Người mẫu xoay được ---------- */
export const quay = (goc, cao, cx, cy, cz, k, w, h, xa = 9) => {
  const a = (goc * PI) / 180,
    e = (cao * PI) / 180,
    ca = cos(a),
    sa = sin(a),
    ce = cos(e),
    se = sin(e)
  return (X, Y, Z) => {
    const x = X - cx,
      y = Y - cy,
      z = Z - cz,
      u = x * ca - z * sa,
      v = x * sa + z * ca,
      q = y * ce - v * se,
      d = xa - (y * se + v * ce),
      s = (k * xa) / d
    return [w / 2 + u * s, h / 2 - q * s, d]
  }
}
export const veDang = (x, cw, ch, { id, lat = false, tho = 1, ...o }) => veNguoiMau(x, cw, ch, { D: layDang(id, lat, tho), ...o })
// D: người và đồ đã dựng. hop: vùng cần thấy. san: tem vẽ sẵn, đưa vào thì khỏi vẽ lại
export function veNguoiMau(
  x,
  cw,
  ch,
  {
    D,
    hop = D.hop,
    goc = 0,
    phan = null,
    kieu = 'mau',
    net2 = 1.5,
    nen = true,
    vien = false,
    le = [0.06, 0.06],
    u = cw / 390,
    do_ = true,
    san = null,
  },
) {
  const h = [...hop]
  if (do_)
    for (const m of D.do)
      for (let i = 0; i < m.P.length; i += 3) {
        h[0] = min(h[0], max(m.P[i], hop[0] - 0.35))
        h[3] = max(h[3], min(m.P[i], hop[3] + 0.35))
      }
  x.setTransform(1, 0, 0, 1, 0, 0)
  if (nen) {
    x.fillStyle = M.nhat
    x.fillRect(0, 0, cw, ch)
  } else x.clearRect(0, 0, cw, ch)
  const cx = (h[0] + h[3]) / 2,
    cz = (hop[2] + hop[5]) / 2,
    r = max((h[3] - h[0]) / 2, ((hop[5] - hop[2]) / 2) * 0.9),
    H0 = ch * (1 - le[0] - le[1]),
    k = min(H0 / (hop[4] + 0.16), (cw * 0.95) / (2 * r + 0.1)),
    may0 = quay(goc, 7, cx, hop[4] / 2, cz, k, cw, 0),
    dy = ch * le[0] + H0 / 2,
    may = (X, Y, Z) => {
      const q = may0(X, Y, Z)
      return [q[0], q[1] + dy, q[2]]
    }
  if (nen) {
    x.save()
    x.globalAlpha = 0.6
    const o = may(cx, 0, cz)
    x.fillStyle = '#F3CBD7'
    x.beginPath()
    x.ellipse(o[0], o[1], r * k * 1.25, r * k * 0.3 + 14 * u, 0, 0, 7)
    x.fill()
    x.restore()
  }
  const bong = san ? san.bong : nen ? bongDat(D, may) : null
  if (nen) veBong(x, bong, 0.42)
  let t = san?.t ?? tem(D, may, [-9, -9, cw + 9, ch + 9], { kieu, do_, phan, net2 })
  if (!t) return { may }
  if (vien) t = vienTrang(t, max(1, 1.6 * u))
  x.imageSmoothingQuality = 'high'
  x.drawImage(t.c, t.x, t.y, t.w, t.h)
  return { t, bong, may }
}

/* ---------- Sa bàn: người chụp đứng đâu, cầm máy cao bao nhiêu ---------- */
let temCu = null
const nhoTem = (k, lam) => (temCu?.k === k ? temCu.t : (temCu = { k, t: lam() }).t) // sa bàn đứng yên thì khỏi vẽ lại
const nguoiChup = new Map()
const layChup = (c) => {
  if (!nguoiChup.has(c)) nguoiChup.set(c, { ...dungNguoi(CHUP[c], { bodyM: 1.65, toc: 'ngan' }), mau: { ...TUONG } })
  return nguoiChup.get(c)
}
export function veChoDung(
  x,
  cw,
  ch,
  {
    anh,
    chup,
    goc = 30,
    kieu = 'mau',
    chu = true,
    net2 = 1.5,
    u = cw / 390,
    le = [58, 30],
    ngang = 0,
    nhanMay = null,
    di = 1,
    nghieng = 27,
    nhe = false,
    nam = null,
  },
) {
  // di: 0..1 dấu chân hiện dần; ngang: 0..1 vạch độ cao máy chạy từ điện thoại tới người mẫu
  const Q = doChup(anh, chup),
    { D, d } = Q,
    zM = Q.can.m,
    zN = Q.C.D,
    xa = anh.tam === 0 ? zM : min(zN, zM + 2.9),
    doc = d.photo.orientation === 'doc',
    yM = CAO_MAY[Q.cao],
    zP = zM + CHUP[Q.cao].may[2]
  const zS = D.loaiDo === 'tuong' ? -0.2 : D.loaiDo === 'bac' ? -0.6 : -0.62,
    zE = max(zP, xa) + 0.55
  const kM = Q.khungM,
    wM = kM * tiLe(d.photo),
    tay = Q.tay ?? Q.vt,
    xM = D.mat.x + (tay ? 0.5 - tay.u : { giua: 0, trai: 1 / 6, phai: -1 / 6 }[Q.ben]) * wM,
    rongCanh = d.photo.framing === 'canh_rong',
    y1 = tay ? D.mat.y + tay.v * kM : rongCanh ? kM * 0.88 : D.mat.y + kM / 3,
    y0 = max(0.0, y1 - kM),
    z0 = D.mat.z,
    W0 = rongCanh ? max(-xM, xM) + wM / 2 + 0.15 : max(1.05, D.rong / 2 + 0.4),
    hN = rongCanh ? y1 + 0.35 : 2.15,
    G = [
      [xM - wM / 2, y1, z0],
      [xM + wM / 2, y1, z0],
      [xM + wM / 2, y0, z0],
      [xM - wM / 2, y0, z0],
    ],
    mP = [0, yM, zM]
  const may1 = quay(goc, nghieng, 0, 0.7, (zE + zS) / 2, 100, cw, 0, 15)
  let b = [1e9, 1e9, -1e9, -1e9]
  const them = (X, Y, Z) => {
    const q = may1(X, Y, Z)
    b = [min(b[0], q[0]), min(b[1], q[1]), max(b[2], q[0]), max(b[3], q[1])]
  }
  for (const X of [-W0, W0]) {
    them(X, 0, zS)
    them(X, hN, zS)
    them(X * 0.95, -0.06, zE)
  }
  them(0, 1.75, zP)
  for (const X of [D.hop[0], D.hop[3]]) them(X, D.hop[4], 0)
  for (const g of G) them(...g)
  const k = min((cw - 20 * u) / (b[2] - b[0]), (ch - (le[0] + le[1]) * u) / (b[3] - b[1])),
    ox = cw / 2 - ((b[0] + b[2]) / 2 - cw / 2) * k - cw / 2,
    may = (X, Y, Z) => {
      const q = may1(X, Y, Z)
      return [cw / 2 + ox + (q[0] - cw / 2) * k, le[0] * u + (ch - (le[0] + le[1]) * u) / 2 + (q[1] - (b[1] + b[3]) / 2) * k, q[2]]
    },
    pm = 100 * k
  const da = (ds, mau, vien) => {
    x.beginPath()
    ds.forEach((v, i) => {
      const q = may(...v)
      i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])
    })
    x.closePath()
    if (mau) {
      x.fillStyle = mau
      x.fill()
    }
    if (vien) {
      x.strokeStyle = vien
      x.stroke()
    }
  }
  x.setTransform(1, 0, 0, 1, 0, 0)
  x.fillStyle = M.nhat
  x.fillRect(0, 0, cw, ch)
  x.lineJoin = 'round'
  // mặt sàn, mỗi vạch là một bước chân
  da(
    [
      [-W0, -0.06, zS],
      [W0, -0.06, zS],
      [W0 * 0.95, -0.06, zE],
      [-W0 * 0.95, -0.06, zE],
    ],
    '#D9A9B8',
  )
  da(
    [
      [-W0, 0, zS],
      [W0, 0, zS],
      [W0 * 0.95, 0, zE],
      [-W0 * 0.95, 0, zE],
    ],
    '#FFF8F5',
  )
  x.lineWidth = 1.4 * u
  x.strokeStyle = '#EBD3DA'
  for (let z = BUOC; z < zE; z += BUOC) {
    x.beginPath()
    let q = may(-W0 * 0.95, 0, z)
    x.moveTo(q[0], q[1])
    q = may(W0 * 0.95, 0, z)
    x.lineTo(q[0], q[1])
    x.stroke()
  }
  // phông nền là đúng khoảng ảnh phía sau người mẫu
  {
    const A = Q.C.may(-W0, hN, zS),
      B = Q.C.may(W0, 0, zS),
      sx = max(0, A[0]),
      sy = max(0, A[1]),
      ex = min(anh.w, B[0]),
      ey = min(anh.h, B[1]),
      gx = (v) => pha(-W0, W0, (v - A[0]) / (B[0] - A[0])),
      gy = (v) => pha(hN, 0, (v - A[1]) / (B[1] - A[1])),
      n = 26
    if (ex > sx && ey > sy) {
      x.save()
      x.lineWidth = 7 * u
      da(
        [
          [gx(sx), gy(sy), zS],
          [gx(ex), gy(sy), zS],
          [gx(ex), gy(ey), zS],
          [gx(sx), gy(ey), zS],
        ],
        '#fff',
        '#fff',
      )
      for (let i = 0; i < n; i++) {
        const a = pha(sx, ex, i / n),
          c = pha(sx, ex, (i + 1) / n),
          p = may(gx(a), gy(sy), zS),
          q = may(gx(c), gy(sy), zS),
          r = may(gx(a), gy(ey), zS),
          w = c - a,
          h = ey - sy
        x.setTransform((q[0] - p[0]) / w, (q[1] - p[1]) / w, (r[0] - p[0]) / h, (r[1] - p[1]) / h, p[0], p[1])
        x.drawImage(anh.hinh, a, sy, w + (i < n - 1 ? 1.5 : 0), h, 0, 0, w + (i < n - 1 ? 1.5 : 0), h)
      }
      x.restore()
      x.setTransform(1, 0, 0, 1, 0, 0)
    }
  }
  // chỗ vừa đứng chụp tổng quát và dấu chân đi tới chỗ mới
  const chan = (z, i, dam) => {
    const xx = 0.5 + (i % 2 ? 0.1 : -0.1),
      s = zN > zM ? 1 : -1
    x.save()
    x.globalAlpha = dam
    x.fillStyle = M.nhan
    for (const [dz, r, w] of [
      [0, 0.062, 0.043],
      [0.105, 0.036, 0.033],
    ]) {
      x.beginPath()
      for (let a = 0; a < 18; a++) {
        const q = may(xx + cos((a * PI) / 9) * w, 0.002, z + dz * s + sin((a * PI) / 9) * r)
        a ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])
      }
      x.fill()
    }
    x.restore()
  }
  const n = anh.tam === 0 ? 0 : Q.di.buoc,
    xuoi = zN > zM ? 1 : -1
  if (n > 0)
    for (let i = 1; i <= n; i++) {
      const z = zM + 0.36 + xuoi * i * BUOC,
        hien = kep(di * n - (n - i), 0, 1)
      if (hien > 0 && z < zE - 0.1 && z > 0.4) chan(z, i, hien * pha(0.95, 0.4, i / n))
    }
  // khung hình tại chỗ người mẫu, và vị trí điện thoại
  veBong(x, bongDat(D, may), 0.45)
  const nc = layChup(Q.cao),
    dich = { ...nc, L: nc.L.map((m) => ({ ...m, P: m.P.map((v, i) => (i % 3 === 2 ? v + zP : v)) })), M: null }
  veBong(
    x,
    bongDat({ nguoi: [nc] }, (X, Y, Z) => may(X, Y, Z + zP)),
    0.45,
  )
  da([mP, G[0], G[3]], 'rgba(255,211,77,.20)')
  da([mP, G[0], G[1]], 'rgba(255,211,77,.12)')
  const dt = hopKhoi([0, yM, zM], doc ? [0.078, 0.158, 0.012] : [0.158, 0.078, 0.012], 'may'),
    t = nhoTem(
      [
        anh.id,
        anh.tam,
        chup.id,
        chup.lat,
        chup.x,
        chup.y,
        chup.s,
        Q.ben,
        kieu,
        goc,
        nghieng,
        zM.toFixed(3),
        Q.cao,
        k.toFixed(3),
        cw,
        ch,
        net2,
        nhe,
        le,
      ].join('|'),
      () =>
        tem({ ...D, do: D.loaiDo === 'tuong' ? [] : D.do }, may, [-20, -20, cw + 20, ch + 20], {
          kieu,
          do_: true,
          net2,
          nhe,
          gioiHan: nhe ? 2.4e5 : 2.6e6,
          them: [dich, { L: [dt], mau: MAU.hong }],
        }),
    )
  if (t) {
    x.imageSmoothingQuality = 'high'
    x.drawImage(t.c, t.x, t.y, t.w, t.h)
  }
  if (ngang) {
    const p = may(0, yM, zM - 0.05),
      r = may(0, yM, pha(zM - 0.05, D.hop[2] - 0.12, ngang))
    x.setLineDash([8 * u, 6 * u])
    x.lineCap = 'round'
    x.lineWidth = 5 * u
    x.strokeStyle = 'rgba(255,255,255,.9)'
    x.beginPath()
    x.moveTo(p[0], p[1])
    x.lineTo(r[0], r[1])
    x.stroke()
    x.lineWidth = 3 * u
    x.strokeStyle = M.nhan
    x.stroke()
    x.setLineDash([])
  }
  x.lineWidth = 1.6 * u
  x.strokeStyle = 'rgba(214,150,0,.75)'
  for (const g of G) {
    const a = may(...mP),
      c = may(...g)
    x.beginPath()
    x.moveTo(a[0], a[1])
    x.lineTo(c[0], c[1])
    x.stroke()
  }
  x.lineWidth = 6 * u
  da(G, null, 'rgba(43,35,40,.35)')
  x.lineWidth = 3.4 * u
  da(G, null, M.khung)
  if (chu) {
    const bi = [0, 0, cw, ch],
      ben = goc >= 0 ? 1 : -1,
      a = may(W0 * 0.62 * ben, 0, zM * 0.52),
      dau = { ngang_mat: 1.68, ngang_nguc: 1.68, ngang_hong: 1.26, ngang_goi: 0.95 }[Q.cao],
      m = may(0, dau, zP)
    nhan(x, `Cách ${Q.can.buoc} bước`, a[0], a[1], u, { bien: bi, co: 14 })
    nhan(
      x,
      nhanMay ?? { ngang_goi: 'Máy ngang gối', ngang_hong: 'Máy ngang hông', ngang_nguc: 'Máy ngang ngực', ngang_mat: 'Máy ngang mắt' }[Q.cao],
      m[0] - 14 * u * ben,
      m[1] - 18 * u,
      u,
      { nen: M.khung, mau: M.muc, bien: bi, co: 14 },
    )
    if (n > 0) {
      const z = zM + 0.36 + xuoi * n * BUOC,
        q = may(0.5, 0, kep(z, 0.5, zE - 0.15))
      nhan(x, anh.tam ? `Chỗ chụp tấm ${anh.tam}` : 'Vừa đứng đây', q[0], q[1] + 20 * u, u, { nen: M.nhan, bien: bi })
    }
  }
  // Chỗ nắm để tự chỉnh: người chụp đi tới lui, điện thoại lên xuống
  const cho = {
    nguoi: may(0, 0.02, zP),
    may: may(0, yM, zM),
    met: may(0, 0, zP + 1).map((v, i) => v - may(0, 0, zP)[i]),
    cao: may(0, 1, zM)[1] - may(0, 0, zM)[1],
  }
  if (nam) {
    const nut = (q, dung, chon) => {
      const r = (chon ? 19 : 17) * u,
        a = dung ? PI / 2 : Math.atan2(cho.met[1], cho.met[0])
      x.beginPath()
      x.arc(q[0], q[1], r, 0, 7)
      x.fillStyle = M.nhan
      x.fill()
      x.lineWidth = 2.6 * u
      x.strokeStyle = '#fff'
      x.stroke()
      x.save()
      x.translate(q[0], q[1])
      x.rotate(a)
      x.lineWidth = 2.6 * u
      x.lineCap = 'round'
      x.lineJoin = 'round'
      x.beginPath()
      for (const e of [-1, 1]) {
        x.moveTo(2.4 * e * u, 0)
        x.lineTo(10 * e * u, 0)
        x.moveTo(6 * e * u, -4 * u)
        x.lineTo(10.4 * e * u, 0)
        x.lineTo(6 * e * u, 4 * u)
      }
      x.stroke()
      x.restore()
    }
    if (nam !== 'may') nut(cho.nguoi, false, nam === 'nguoi')
    if (nam !== 'nguoi') nut([cho.may[0], cho.may[1]], true, nam === 'may')
  }
  return { ...Q, cho }
}
