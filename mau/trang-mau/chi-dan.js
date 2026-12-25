// Bài chỉ người chụp: màn hình máy ảnh giả lập, mỗi bước một dấu, chạy như xem clip.
import { dungNguoi, doTua, MAU } from './nguoi-mau.js'
import { SAI } from './dang.js'
import { cacBuoc } from './bo-cuc.js'
import { phanKhung } from './khung-rieng.js'
import { diemTu, doBong, LAT_NEN_CAO, mepNuoc, nenMoi, NEN_CAO, tienCanh, toNhap, veBongNuoc, veMo, vePhong, veTienCanh } from './chieu-sau.js'
import { tiLe, ZOOM_MM, caoCamBien } from './tinh-khung.js'
import { CHU, M, giay, kep, pha, layDang, tem, bongDat, veBong, temAnh, datTem, nhan, doChup, veChoDung, veCanh, veDuoi } from './hinh.js'
const { max, min, abs, sin, cos, PI, round } = Math,
  DO = '#FF3B30',
  XANH = '#1FA75A',
  em = (t) => {
    t = kep(t, 0, 1)
    return t * t * (3 - 2 * t)
  }
export const doan = (s, a, b) => em((s - a) / (b - a)) // 0 trước giây a, 1 sau giây b
const DAI = { dung: 2.3, may: 2, zoom: 2.2, vach: 2.4, chan: 2.4, ti: 2.4, cot: 2.4, lech: 2.4, nhom: 2.4, sau: 2.8, sang: 2.8, don: 1, bam: 1.6 } // mỗi bước chạy mấy giây rồi đứng yên
export const docLau = (dai, ...chu) => round(1000 * max(dai + 0.9, 1 + chu.join(' ').length / 28)) // đủ lâu để đọc xong chữ

/* ---------- Soạn bài từ dáng và chỗ đứng ---------- */
const trongAnh = (anh, [a, b, c, d]) => {
  let w = c - a,
    h = d - b
  const k = min(1, anh.w / w, anh.h / h),
    mx = (a + c) / 2,
    my = (b + d) / 2
  w *= k
  h *= k
  const x = kep(mx - w / 2, 0, anh.w - w),
    y = kep(my - h / 2, 0, anh.h - h)
  return [x, y, x + w, y + h]
}
export function soanChup(anh, c) {
  const Q = doChup(anh, c),
    k = Q.khung,
    dich = [k.x, k.y, k.x + k.w, k.y + k.h],
    hop = (v) => [(v[1] * anh.w) / 1000, (v[0] * anh.h) / 1000, (v[3] * anh.w) / 1000, (v[2] * anh.h) / 1000]
  const trong = (c.don ?? [])
      .map((q) => ({ ten: q.ten, o: hop(q.hop) }))
      .filter(({ o }) => o[2] > dich[0] && o[0] < dich[2] && o[3] > dich[1] && o[1] < dich[3]),
    bai = cacBuoc(Q, c, trong, anh.tam),
    z = ZOOM_MM[Q.d.photo.zoom] / ZOOM_MM['1x'],
    V = (cx, cy, w = k.w, h = k.h) => [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]
  // Mỗi bước đi từ khung còn lệch tới khung đúng: lúc đầu người nằm lệch, mặt ở giữa ảnh hoặc thừa nhiều sàn, là lỗi hay gặp nhất
  const cx = k.x + k.w / 2,
    cy = k.y + k.h / 2,
    giua = Q.ben === 'giua',
    xe = (Q.d.people > 1 ? 0.1 : 0.19) * k.w,
    thua = (l) => max(0, k.w / 2 - l) + max(0, l + k.w / 2 - anh.w),
    lx = !giua ? Q.mat.x : thua(cx - xe) <= thua(cx + xe) ? cx - xe : cx + xe,
    co = (l) => bai.buoc.some((b) => b.loai === l),
    y0 = co('chan') ? cy + 0.15 * k.h : Q.mat.y + 0.02 * k.h
  const gan = co('ti') ? V(Q.mat.x, (Q.bao[1] + Q.bao[3]) / 2, k.w * 0.56, k.h * 0.56) : V(lx, y0),
    giuaDuong = V(lx, cy),
    rong = z === 1 ? gan : trongAnh(anh, V(lx, pha(y0, cy, 0.4), k.w * z, k.h * z)),
    di = {
      zoom: [rong, gan],
      vach: [gan, giuaDuong],
      chan: [gan, giuaDuong],
      ti: [gan, giuaDuong],
      cot: [giuaDuong, dich],
      lech: [giuaDuong, dich],
      nhom: [giuaDuong, dich],
      don: [dich, dich],
      bam: [dich, dich],
      sang: [dich, dich],
      sau: [gan, gan],
    }
  // Cách tạo chiều sâu tự quyết khung: đi từ khung còn thiếu tới khung đủ, rồi mới canh người vào giữa
  const S = Q.sau
  if (S?.K.rieng) {
    const lech = S.loai === 'khung_trong_khung' ? dich : V(cx - xe * 0.55, cy),
      thieu =
        S.loai === 'khung_trong_khung'
          ? V(cx, pha(cy, (Q.bao[1] + Q.bao[3]) / 2, 0.7), k.w * 0.6, k.h * 0.6)
          : S.loai === 'duong_dan'
            ? V(lech[0] + k.w / 2, cy - 0.17 * k.h)
            : V(lech[0] + k.w / 2, cy - 0.26 * k.h)
    di.zoom = [thieu, thieu]
    di.sau = [thieu, lech]
    di.cot = [lech, dich]
  } else if (S?.loai === 'nen_xa') {
    di.zoom = [gan, gan]
    di.sau = [giuaDuong, dich]
  }
  const gop = [gan, giuaDuong, dich, ...Object.values(di).flat()].reduce((a, v) => [min(a[0], v[0]), min(a[1], v[1]), max(a[2], v[2]), max(a[3], v[3])])
  const buoc = bai.buoc
    .map((b) => ({ ...b, dai: b.loai === 'zoom' && z === 1 ? 1.4 : b.loai === 'zoom' && S?.loai === 'nen_xa' ? 3 : DAI[b.loai], di: di[b.loai] }))
    .map((b) => ({ ...b, ms: docLau(b.dai, b.chu, b.phu) }))
  return { Q, anh, c, ma: bai.ma, ten: bai.ten, buoc, dich, rong, gop }
}

/* ---------- Ảnh thấy trong máy ---------- */
// sau: chiều sâu đã tới đâu, 0..1. sang: đã lấy sáng tới đâu, 0..1. tuong: người mẫu còn đứng dính vào nền tới đâu, 0..1
// phong: ép nền to nhỏ theo số này, cho hình "đừng làm". sai: máy còn ở độ cao cũ, chưa hạ xuống
// nhap: đang kéo ở màn chỉnh, dùng lại người mẫu đã vẽ cho kịp tay
export function veAnhMay(x0, bai, V, P, o, kvTem, vung, kieu, { sau = 0, sang = 0, tuong = 0, phong = null, sai = false, nhap = false } = {}) {
  const { anh, c, Q } = bai,
    S = Q.sau,
    kv = P.w / (V[2] - V[0]),
    B = Q.bao,
    // Người sẽ lùi về sát nền thì phải vẽ trọn cả người, kể cả phần đang nằm ngoài khung
    vungDu = S?.loai === 'tach_nen' ? [min(vung[0], B[0]), min(vung[1], B[1]), max(vung[2], B[2]), max(vung[3], B[3] + 0.05 * anh.h)] : vung,
    ha = sai ? 1 : Q.ha,
    T = temAnh(anh, { ...c, o, tam: (sai ? null : Q.tam) ?? undefined }, kvTem, vungDu, kieu, nhap),
    chan = c.y * anh.h,
    m = phong ?? (S?.loai === 'nen_xa' ? pha(1, S.phong, sau) : 1),
    neo = [Q.mat.x, (anh.chanTroi ?? 0.5) * anh.h, chan],
    N = nenMoi(neo, m, ha),
    // Soi bóng nước thì phải có sẵn nửa trên mới lật xuống được. du: vẽ dư lên trên mấy hàng, vì bóng lật quanh chân người mà chân nằm cao hơn mép nước
    nuoc = S?.loai === 'phan_chieu',
    du = nuoc ? round(max(0, P.h - 2 * (chan - V[1]) * kv)) : 0,
    U = du ? [V[0], V[1] - du / kv, V[2], V[3]] : V,
    g = nuoc ? toNhap('nuoc', P.w, P.h + du) : null,
    x = g ? g.getContext('2d') : x0,
    nen = (z, a = anh) => {
      z.imageSmoothingEnabled = true
      z.imageSmoothingQuality = nhap ? 'low' : 'high'
      if (abs(m - 1) > 0.01 || abs(ha - 1) > 0.02) vePhong(z, a, U, kv, m, neo, ha, S?.K === NEN_CAO ? { lat: LAT_NEN_CAO, hop: S.hop } : null)
      else veCanh(z, a, U, kv)
    }
  x0.save()
  x0.translate(P.x, P.y)
  x0.imageSmoothingEnabled = true
  x0.imageSmoothingQuality = 'high'
  nen(x)
  // Mờ đúng như máy thật: chụp Chân dung thì nền mờ hẳn, chụp Ảnh thường thì vật ở xa chỉ hơi mềm đi
  const mo = { tach_nen: 0.034, tien_canh: 0.009, nen_xa: 0.006 }[S?.loai]
  if (mo && sau > 0)
    veMo(x, anh, Q.khung.w, P.w, P.h, nen, (chan - V[1]) * kv, (N.ch - V[1]) * kv, mo, sau)
  if (T) {
    let c2 = c
    if (tuong > 0) {
      // Còn dính vào nền: chân ở sát mép tường, bóng in ngay sau lưng
      c2 = satNen(bai, tuong)
      const q = datTem(x, anh, T, c2, U, kv, T.t),
        l = doBong({ ...c, nang: 'gat' }) ?? [0.4, -0.4],
        d = 0.2 * c2.s * anh.h * kv,
        b = bongTuong(T.t)
      x.globalAlpha = 0.5 * tuong
      x.drawImage(b, q[0] + (l[0] >= 0 ? d : -d), q[1] + d * 0.3, q[2], q[3])
      x.globalAlpha = 1
    }
    if (tuong < 0.5) {
      x.globalAlpha = 1
      veDuoi(x, anh, T, c2, U, kv)
    }
    const q = datTem(x, anh, T, c2, U, kv, T.t)
    x.drawImage(T.t.c, q[0], q[1], q[2], q[3])
  }
  if (g) {
    x0.drawImage(g, 0, -du)
    veBongNuoc(x0, g, P.w, P.h, du, (mepNuoc(S, Q) - V[1]) * kv, (chan - V[1]) * kv)
  }
  if (S?.loai === 'tien_canh' && sau > 0) {
    const h = S.hop
    veTienCanh(x0, P.w, P.h, tienCanh(anh, S), S, sau, [(h[0] - V[0]) * kv, (h[1] - V[1]) * kv, (h[2] - h[0]) * kv, (h[3] - h[1]) * kv])
  }
  if (sang > 0 && c.sang === 'sau') {
    x0.globalCompositeOperation = 'screen'
    x0.fillStyle = `rgba(255,236,210,${0.2 * sang})`
    x0.fillRect(0, 0, P.w, P.h)
    x0.globalCompositeOperation = 'source-over'
  }
  x0.restore()
  return (a, b) => [P.x + (a - V[0]) * kv, P.y + (b - V[1]) * kv]
}
// Chỗ đứng sát nền: chân ở mép dưới của hộp nền, nhỏ lại đúng theo mặt sàn
function satNen(bai, t) {
  const { anh, c, Q } = bai,
    ch = anh.chanTroi ?? 0.5,
    h = Q.sau?.hop,
    y = h ? h[3] / anh.h + 0.012 : c.y - 0.04
  if (y >= c.y - 0.012 || y <= ch + 0.05) return c
  const k0 = 1 / (c.y - ch),
    k1 = 1 / (y - ch),
    e = 1 / pha(k0, k1, t)
  return { ...c, y: ch + e, s: (c.s * e) / (c.y - ch) }
}
const khoBongTuong = new WeakMap()
function bongTuong(t) {
  let b = khoBongTuong.get(t)
  if (!b) {
    b = giay(t.c.width / 3, t.c.height / 3)
    const y = b.getContext('2d')
    y.drawImage(t.c, 0, 0, b.width, b.height)
    y.globalCompositeOperation = 'source-in'
    y.fillStyle = '#2a1c22'
    y.fillRect(0, 0, b.width, b.height)
    khoBongTuong.set(t, b)
  }
  return b
}
// Bước nào làm ra chiều sâu, bước nào lấy sáng: trước đó thì chưa có, sau đó thì giữ nguyên
function hieuUng(bai, i, s) {
  const S = bai.Q.sau,
    tim = (l) => bai.buoc.findIndex((b) => b.loai === l),
    di = (j, a, b) => (j < 0 || i < j ? 0 : i > j ? 1 : doan(s, a, b)),
    xa = S?.loai === 'nen_xa' && S.K !== NEN_CAO,
    j = S ? tim(xa ? 'zoom' : 'sau') : -1,
    sau = di(j, xa ? 1.1 : 1, xa ? 2.7 : 2.1)
  return { sau, sang: di(tim('sang'), 1.1, 2.1), tuong: S?.loai === 'tach_nen' && i === j ? 1 - sau : 0 }
}

/* ---------- Hình "đừng làm": cùng người mẫu, máy đặt sai chỗ ---------- */
const mayGoc = ({ h, D, nga = 0, x = 0 }, doc, W, H) => {
  const f = (26 / caoCamBien(doc, W / H)) * H,
    a = (nga * PI) / 180,
    C = cos(a),
    S = sin(a)
  return (X, Y, Z) => {
    const z = D - Z,
      y = Y - h,
      t = max(0.05, z * C + y * S),
      v = -z * S + y * C
    return [W / 2 + ((X - x) * f) / t, H / 2 - (v * f) / t, t]
  }
}
const khoSai = new Map(),
  nguoiSai = (k) => {
    if (!khoSai.has(k))
      khoSai.set(k, {
        nguoi: SAI[k].nguoi.map((o, i) => ({
          ...dungNguoi(o, { bodyM: [1.6, 1.62, 1.6][i], toc: ['dai', 'ngan', 'bui'][i], min_: 1.3 }),
          mau: [MAU.hong, MAU.xanh, MAU.vang][i],
        })),
        do: doTua(SAI[k].do),
      })
    return khoSai.get(k)
  }
let saiCu = null
function anhSai(bai, kieu, W, H, mauNguoi) {
  const khoa = [bai.c.id, bai.c.lat, kieu, W, H, mauNguoi].join('|')
  if (saiCu?.khoa === khoa) return saiCu
  const D = SAI[kieu] ? nguoiSai(kieu) : layDang(bai.c.id, bai.c.lat),
    m = D.mat ?? { x: 0, y: 1.2, z: 0 },
    g = giay(W, H),
    x = g.getContext('2d'),
    J = D.nguoi[0].J,
    cam = {
      thap: { h: 0.22, D: 1.14 + max(0, (m.y - 1.42) * 0.4), nga: 36, x: m.x * 0.5 },
      gan: { h: m.y - 0.07, D: m.z + 0.36, nga: 3, x: m.x },
      cao: { h: m.y + 0.72, D: 0.92, nga: -46, x: m.x * 0.5 },
      goi: { h: 0.62, D: 1.42, nga: 1 },
      hang: { h: 1.3, D: 2.2, nga: -4 },
    }[kieu],
    may = mayGoc(cam, W < H, W, H)
  x.fillStyle = '#F6D5DF'
  x.fillRect(0, 0, W, H)
  const e = may(cam.x ?? 0, 0, -1.6)[1]
  if (e < H) {
    const n = x.createLinearGradient(0, e, 0, H)
    n.addColorStop(0, '#E2AEBD')
    n.addColorStop(1, '#EDC3CF')
    x.fillStyle = n
    x.fillRect(0, max(0, e), W, H)
  }
  veBong(x, bongDat(D, may), 0.4)
  const t = tem(D, may, [-4, -4, W + 4, H + 4], { kieu: mauNguoi, do_: kieu === 'goi', net2: 1.4 })
  if (t) {
    x.imageSmoothingQuality = 'high'
    x.drawImage(t.c, t.x, t.y, t.w, t.h)
  }
  const q = (v, rx, ry = rx) => {
      const a = may(...v),
        b = may(v[0], v[1] + 0.1, v[2]),
        k = Math.hypot(a[0] - b[0], a[1] - b[1]) * 10
      return [a[0], a[1], rx * k, ry * k]
    },
    giua = (a, b) => a.map((v, i) => (v + b[i]) / 2)
  const vong = {
    thap: () => q([m.x, m.y - 0.03, m.z - 0.05], 0.15, 0.17),
    gan: () => q([J.dau[0] + J.K.dau.f[0] * 0.09, J.dau[1] - 0.03, J.dau[2] + J.K.dau.f[2] * 0.09], 0.036),
    cao: () => q([m.x, m.y - 0.03, m.z - 0.05], 0.15, 0.16),
    goi: () => q(giua(J.goiL, J.goiR), 0.21, 0.13),
    hang: () => null,
  }[kieu]()
  return (saiCu = { khoa, g, vong, dinh: kieu === 'hang' ? D.nguoi.map((n) => may(n.J.dau[0], n.J.dau[1] + 0.12, n.J.dau[2])) : null })
}

/* ---------- Các dấu ---------- */
const vien = (x, ve, u, day, mau) => {
  x.lineCap = 'round'
  x.lineJoin = 'round'
  for (const [w, m] of [
    [day + 4, 'rgba(255,255,255,.95)'],
    [day, mau],
  ]) {
    x.lineWidth = w * u
    x.strokeStyle = m
    ve()
    x.stroke()
  }
}
function banTay(x, a, b, u) {
  x.save()
  x.translate(a, b)
  x.rotate(-0.32)
  x.scale(u, u)
  const o = () => {
    x.beginPath()
    x.roundRect(-6, 0, 12, 34, 6)
    x.roundRect(4, 17, 10, 22, 5)
    x.roundRect(12, 19, 9, 20, 4.5)
    x.roundRect(-6, 24, 27, 22, 8)
    x.roundRect(-15, 22, 11, 17, 5)
  }
  x.lineJoin = 'round'
  o()
  x.lineWidth = 6
  x.strokeStyle = '#2B2328'
  x.stroke()
  x.beginPath()
  x.roundRect(-5, 44, 25, 10, 3)
  x.lineWidth = 5
  x.stroke()
  x.fillStyle = M.nhan
  x.fill()
  o()
  x.fillStyle = '#fff'
  x.fill()
  x.restore()
}
const cheo = (x, a, b, r, k = 1, l = 1) => {
  x.beginPath()
  x.moveTo(a - r, b - r)
  x.lineTo(a - r + 2 * r * k, b - r + 2 * r * k)
  if (l > 0) {
    x.moveTo(a + r, b - r)
    x.lineTo(a + r - 2 * r * l, b - r + 2 * r * l)
  }
}
// Dấu X đóng giữa hình rồi thu về góc, chừa chỗ cho người xem thấy sai ở đâu
export function dauSai(x, P, u, s) {
  const p = kep((s - 0.35) / 0.35, 0, 1),
    t = doan(s, 1.3, 1.75)
  if (p <= 0) return
  const gx = P.x + P.w - 28 * u,
    gy = P.y + 28 * u,
    a = pha(P.x + P.w / 2, gx, t),
    b = pha(P.y + P.h / 2, gy, t),
    r = pha(P.w * 0.17, 7 * u, t)
  if (t > 0.6) {
    x.globalAlpha = (t - 0.6) / 0.4
    x.beginPath()
    x.arc(gx, gy, 18 * u, 0, 7)
    x.fillStyle = DO
    x.fill()
    x.lineWidth = 3 * u
    x.strokeStyle = '#fff'
    x.stroke()
    x.globalAlpha = 1
  }
  if (t < 1) vien(x, () => cheo(x, a, b, r, min(1, p * 2), p * 2 - 1), u, pha(13, 5, t), DO)
  else {
    x.lineCap = 'round'
    x.lineWidth = 4.6 * u
    x.strokeStyle = '#fff'
    cheo(x, gx, gy, 6.5 * u)
    x.stroke()
  }
}
export function dauDung(x, a, b, u, p) {
  if (p <= 0) return
  const s = (0.5 + 0.5 * em(p)) * u
  x.save()
  x.translate(a, b)
  x.scale(s, s)
  x.beginPath()
  x.arc(0, 0, 18, 0, 7)
  x.fillStyle = XANH
  x.fill()
  x.lineWidth = 3
  x.strokeStyle = '#fff'
  x.stroke()
  x.beginPath()
  x.moveTo(-8, 0.5)
  x.lineTo(-2, 7)
  x.lineTo(9, -6.5)
  x.lineWidth = 4.6
  x.lineCap = 'round'
  x.lineJoin = 'round'
  x.stroke()
  x.restore()
}
export function vongDo(x, [a, b, rx, ry], u, p) {
  if (p <= 0) return
  vien(
    x,
    () => {
      x.beginPath()
      x.ellipse(a, b, rx, ry, 0, -PI / 2, -PI / 2 + 2 * PI * p)
    },
    u,
    4.5,
    DO,
  )
}
function thanhZoom(x, P, chon, u, s, khoanh) {
  const muc = [
      ['0,5', '0.5x'],
      ['1', '1x'],
      ['2', '2x'],
      ['3', '3x'],
    ],
    b = 46 * u,
    y = P.y + P.h - 32 * u,
    x0 = P.x + P.w / 2 - 1.5 * b
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  muc.forEach(([t, k], i) => {
    const on = k === chon
    x.beginPath()
    x.arc(x0 + i * b, y, (on ? 19 : 15) * u, 0, 7)
    x.fillStyle = 'rgba(20,20,24,.66)'
    x.fill()
    x.fillStyle = on ? M.khung : '#fff'
    x.font = `600 ${(on ? 15 : 13.5) * u}px ${CHU}`
    x.fillText(on ? t + 'x' : t, x0 + i * b, y + 0.5 * u)
  })
  const a = x0 + muc.findIndex((m) => m[1] === khoanh) * b,
    nhun = s < 1.1 ? abs(sin(s * 6)) * 8 * u : 0,
    t = y - 36 * u - nhun
  vien(
    x,
    () => {
      x.beginPath()
      x.roundRect(a - 25 * u, y - 25 * u, 50 * u, 50 * u, 13 * u)
    },
    u,
    4,
    DO,
  )
  x.fillStyle = DO
  x.strokeStyle = '#fff'
  x.lineWidth = 4 * u
  x.lineJoin = 'round'
  x.beginPath()
  x.moveTo(a, t)
  for (const [i, j] of [
    [-15, 17],
    [-6.5, 17],
    [-6.5, 38],
    [6.5, 38],
    [6.5, 17],
    [15, 17],
  ])
    x.lineTo(a + i * u, t - j * u)
  x.closePath()
  x.stroke()
  x.fill()
}

/* ---------- Dấu của bước chiều sâu và bước lấy sáng ---------- */
// Khoanh vật tạo chiều sâu bằng viền vàng, khác với vòng đỏ là chỗ sai
/** Cổng, vòm cây thì khoanh theo vòm. Cửa thì khoanh vuông. hop: [trái, trên, phải, dưới] */
export const laVom = (ten, [a, b, c, d]) => d - b > (c - a) * 0.8 && !/cửa/i.test(ten)
export function khoanhVat(x, [a, b, c, d], u, p, { vom = false, mo = 1 } = {}) {
  if (p <= 0 || mo <= 0) return
  const w = c - a,
    h = d - b,
    r = vom ? min(w / 2, h * 0.6) : min(14 * u, w / 3, h / 3)
  x.save()
  x.globalAlpha = mo
  x.lineCap = 'round'
  x.lineJoin = 'round'
  const dai = 2 * (w + h)
  x.setLineDash([dai * p, dai])
  for (const [day, m] of [
    [8, 'rgba(16,32,47,.6)'],
    [4.5, M.khung],
  ]) {
    x.lineWidth = day * u
    x.strokeStyle = m
    x.beginPath()
    x.roundRect(a, b, w, h, vom ? [r, r, 4 * u, 4 * u] : r)
    x.stroke()
  }
  x.restore()
}
function mui(x, a, b, u, p, mau = M.khung) {
  if (p <= 0) return
  const c = [pha(a[0], b[0], p), pha(a[1], b[1], p)],
    g = Math.atan2(b[1] - a[1], b[0] - a[0])
  x.save()
  x.lineCap = 'round'
  x.lineJoin = 'round'
  for (const [day, m] of [
    [11, 'rgba(16,32,47,.6)'],
    [6, mau],
  ]) {
    x.lineWidth = day * u
    x.strokeStyle = m
    x.beginPath()
    x.moveTo(...a)
    x.lineTo(...c)
    for (const l of [-1, 1]) {
      x.moveTo(...c)
      x.lineTo(c[0] - cos(g + l * 0.6) * 17 * u, c[1] - sin(g + l * 0.6) * 17 * u)
    }
    x.stroke()
  }
  x.restore()
}
const Hoa = (t) => t.charAt(0).toUpperCase() + t.slice(1)
function dauSau(x, bai, b, P, pt, V, E, { u, s, chu, dat, mau, bi }) {
  const { Q, anh } = bai,
    S = Q.sau,
    h = S.hop,
    kv = P.w / (V[2] - V[0]),
    p = doan(s, 0.1, 0.8),
    // Vật ở xa thì to lên quanh điểm ngang tầm máy ngay sau người, và dời theo đường chân trời
    N = nenMoi([Q.mat.x, (anh.chanTroi ?? 0.5) * anh.h, bai.c.y * anh.h], S.loai === 'nen_xa' ? pha(1, S.phong, E.sau) : 1, Q.ha),
    o = h && [...pt(...N.xa(h[0], h[1])), ...pt(...N.xa(h[2], h[3]))],
    ten = (a, d, mo = 1) => {
      if (!chu || mo <= 0) return
      x.globalAlpha = mo
      nhan(x, Hoa(S.ten), a, d, u, { nen: M.khung, mau: M.muc, bien: bi, co: 13.5 })
      x.globalAlpha = 1
    },
    chan = pt(Q.mat.x, Q.bao[3])
  if (S.loai === 'khung_trong_khung') {
    khoanhVat(x, o, u, p, { vom: laVom(S.ten, h) })
    if (dat) ten((o[0] + o[2]) / 2, o[1] + 22 * u)
  } else if (S.loai === 'nen_xa') {
    khoanhVat(x, o, u, p)
    if (dat) ten((max(o[0], P.x) + min(o[2], P.x + P.w)) / 2, max(o[1], P.y) + 22 * u)
  } else if (S.loai === 'tien_canh') {
    khoanhVat(x, o, u, p, { mo: 1 - E.sau })
    const den = [P.x + P.w * (S.trai ? 0.2 : 0.8), P.y + P.h * (S.tren ? 0.14 : 0.86)],
      tu = [kep((o[0] + o[2]) / 2, P.x + 20 * u, P.x + P.w - 20 * u), kep((o[1] + o[3]) / 2, P.y + 20 * u, P.y + P.h - 60 * u)]
    if (Math.hypot(den[0] - tu[0], den[1] - tu[1]) > 60 * u && !dat) mui(x, tu, den, u, doan(s, 0.7, 1.3))
    if (dat) ten(den[0], P.y + P.h * (S.tren ? 0.3 : 0.72))
  } else if (S.loai === 'duong_dan') {
    // Hai mép đường chụm về chân người, mũi tên nối nhau chạy dọc đường
    const day = P.y + P.h,
      tu = pt(diemTu(h, anh.w), N.ch),
      // Mép đường là hai đường từ góc dưới của vật chạy tới điểm tụ, vẽ từ mép dưới khung tới ngang chân
      mep = (l, y) => {
        const g = pt(...N.san(l < 0 ? h[0] : h[2], h[3]))
        return tu[0] + ((g[0] - tu[0]) * (y - tu[1])) / max(1, g[1] - tu[1])
      },
      gx = tu[0]
    x.save()
    x.lineCap = 'round'
    for (const [r, m] of [
      [9, 'rgba(16,32,47,.55)'],
      [5, M.khung],
    ])
      for (const l of [-1, 1]) {
        x.lineWidth = r * u
        x.strokeStyle = m
        x.beginPath()
        x.moveTo(mep(l, day), day)
        x.lineTo(mep(l, pha(day, chan[1], p)), pha(day, chan[1], p))
        x.stroke()
      }
    x.restore()
    for (let i = 0; i < 3; i++) {
      const t = ((s < 4 ? s * 0.9 : 0) + i / 3) % 1,
        q = 1 - (1 - t) ** 1.6,
        c = [pha(gx, chan[0], q), pha(day - 8 * u, chan[1] + 14 * u, q)],
        r = pha(17, 6, q) * u
      x.globalAlpha = p * min(1, t * 5, (1 - t) * 5 + (s >= 4 ? 1 : 0))
      x.lineWidth = pha(6, 3, q) * u
      x.strokeStyle = '#fff'
      x.lineJoin = 'round'
      x.beginPath()
      x.moveTo(c[0] - r, c[1] + r * 0.6)
      x.lineTo(c[0], c[1])
      x.lineTo(c[0] + r, c[1] + r * 0.6)
      x.stroke()
    }
    x.globalAlpha = 1
    if (dat) ten(chan[0] + 0.26 * P.w, pha(day, chan[1], 0.45))
  } else if (S.loai === 'phan_chieu') {
    const y = P.y + P.h / 2,
      my = pt(0, mepNuoc(S, Q))[1]
    vien(
      x,
      () => {
        x.beginPath()
        x.moveTo(P.x + 10 * u, y)
        x.lineTo(P.x + P.w - 10 * u, y)
      },
      u,
      5.5,
      mau,
    )
    if (!dat) {
      x.setLineDash([6 * u, 6 * u])
      x.lineWidth = 3.4 * u
      x.strokeStyle = '#fff'
      x.beginPath()
      x.moveTo(P.x, my)
      x.lineTo(P.x + P.w, my)
      x.stroke()
      x.setLineDash([])
      if (abs(my - y) > 16 * u) ten(P.x + 60 * u, my)
    }
    banTay(x, P.x + P.w * 0.84, y + 5 * u + (dat ? 0 : sin(s * 7) * 3 * u), u)
  } else if (S.loai === 'tach_nen') {
    // Dấu chân từ sát nền bước ra
    const c0 = satNen(bai, 1),
      a = pt(c0.x * anh.w, c0.y * anh.h),
      d = pt(bai.c.x * anh.w, bai.c.y * anh.h)
    if (d[1] - a[1] > 14 * u && s < 2.6) {
      const q = 1 - doan(s, 2.1, 2.6)
      x.globalAlpha = q
      mui(x, [a[0] + 0.17 * P.w, a[1]], [d[0] + 0.17 * P.w, d[1]], u, doan(s, 0.4, 1.4))
      x.globalAlpha = 1
    }
    if (dat && chu) nhan(x, 'Cách ba bước', d[0], min(d[1] + 20 * u, P.y + P.h - 20 * u), u, { nen: M.khung, mau: M.muc, bien: bi, co: 13.5 })
  }
}
// Ô lấy nét vàng quanh mặt và hình mặt trời kéo lên, kéo xuống, giống app Camera của iPhone
function dauSang(x, bai, b, P, pt, { u, s, chu, bi }) {
  const { Q } = bai,
    [a, d] = pt(Q.mat.x, Q.mat.y),
    r = kep((0.17 * Q.mat.km * P.w) / Q.khung.w, 24 * u, 70 * u),
    p = doan(s, 0.15, 0.5),
    t = doan(s, 1.1, 2.1),
    co = pha(1.35, 1, p)
  if (b.kieu === 'toi') {
    // Chế độ ban đêm: vòng đếm quanh nút chụp
    const [cx, cy] = [P.x + P.w / 2, P.y + P.h - 40 * u]
    x.save()
    x.lineWidth = 4 * u
    x.strokeStyle = 'rgba(255,255,255,.35)'
    x.beginPath()
    x.arc(cx, cy, 22 * u, 0, 7)
    x.stroke()
    x.strokeStyle = M.khung
    x.beginPath()
    x.arc(cx, cy, 22 * u, -PI / 2, -PI / 2 + 2 * PI * (s > 4 ? 1 : (s / 3) % 1.0001))
    x.stroke()
    x.fillStyle = '#fff'
    x.font = `700 ${15 * u}px ${CHU}`
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillText(s > 4 ? '3s' : `${max(1, 3 - Math.floor(s))}s`, cx, cy + 0.5 * u)
    x.restore()
    if (chu) nhan(x, 'Đợi vòng này chạy hết', cx, cy - 42 * u, u, { nen: M.khung, mau: M.muc, bien: bi, co: 13.5 })
    return
  }
  const sx = a + r + 17 * u,
    phai = sx + 14 * u < P.x + P.w,
    X = phai ? sx : a - r - 17 * u,
    sy = d + pha(0, -r * 0.72, t)
  x.save()
  x.globalAlpha = p
  x.lineWidth = 2.4 * u
  x.strokeStyle = M.khung
  x.strokeRect(a - r * co, d - r * co, 2 * r * co, 2 * r * co)
  for (const [i, j] of [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ]) {
    x.beginPath()
    x.moveTo(a + i * r * co, d + j * r * co)
    x.lineTo(a + i * r * co * 0.86, d + j * r * co * 0.86)
    x.stroke()
  }
  x.globalAlpha = p * 0.75
  x.lineWidth = 1.6 * u
  x.beginPath()
  x.moveTo(X, d - r * 1.1)
  x.lineTo(X, sy - 13 * u)
  x.moveTo(X, sy + 13 * u)
  x.lineTo(X, d + r * 1.1)
  x.stroke()
  x.globalAlpha = p
  x.fillStyle = M.khung
  x.beginPath()
  x.arc(X, sy, 4.6 * u, 0, 7)
  x.fill()
  x.lineWidth = 2 * u
  x.lineCap = 'round'
  for (let i = 0; i < 8; i++) {
    const g = (i * PI) / 4
    x.beginPath()
    x.moveTo(X + cos(g) * 7.4 * u, sy + sin(g) * 7.4 * u)
    x.lineTo(X + cos(g) * 10.4 * u, sy + sin(g) * 10.4 * u)
    x.stroke()
  }
  x.restore()
  if (chu && p > 0.9) nhan(x, 'Khóa AE/AF', a, max(d - r - 24 * u, P.y + 20 * u), u, { nen: M.khung, mau: M.muc, bien: bi, co: 13 })
  if (s < 2.6) banTay(x, X + 2 * u, sy + 8 * u, u * 0.9)
}

/* ---------- Vẽ một bước ---------- */
// Khung ngắm và nút chụp, xếp giống màn hình Camera
export function manHinh(cw, ch, ti, u, gon = false, tren = 10) {
  if (gon) {
    const h = min(ch, cw / ti),
      w = h * ti
    return { x: (cw - w) / 2, y: (ch - h) / 2, w, h }
  }
  const duoi = 62 * u,
    H = ch - duoi - tren * u,
    W = cw - 16 * u,
    h = min(H, W / ti),
    w = h * ti
  return { x: (cw - w) / 2, y: tren * u + (H - h) / 2, w, h, nut: [cw / 2, ch - duoi / 2] }
}
// s: đã chạy bước này mấy giây, bỏ trống thì vẽ lúc đã chạy xong. gon: chỉ vẽ khung ngắm, cho hình nhỏ. dau: có vẽ vạch canh và dấu tích không
export function veBuoc(
  x,
  cw,
  ch,
  bai,
  { i, s = 99, kieu = 'mau', luoi = true, chu = true, goc = 34, nhap = false, gon = false, dau = true, u = cw / 390 },
) {
  const b = bai.buoc[i],
    { Q, anh, c } = bai,
    l = b.loai,
    zoom = Q.d.photo.zoom
  if (l === 'may') {
    veChoDung(x, cw, ch, {
      anh,
      chup: c,
      goc,
      kieu,
      chu: chu && s > 1.4,
      di: kep((s - 0.15) / 1, 0, 1),
      ngang: doan(s, 1.1, 1.6),
      nhanMay: b.nhan,
      net2: nhap ? 1 : 1.5,
      u,
      le: [46, 26],
    })
    return
  }
  x.setTransform(1, 0, 0, 1, 0, 0)
  x.globalAlpha = 1
  x.fillStyle = gon ? M.nhat : '#0B1119'
  x.fillRect(0, 0, cw, ch)
  const P = manHinh(cw, ch, tiLe(Q.d.photo), u, gon),
    V1 = bai.dich,
    k = Q.khung,
    X3 = (f) => P.x + P.w * f,
    Y3 = (f) => P.y + P.h * f,
    bi = [P.x, P.y, P.x + P.w, P.y + P.h],
    r0 = gon ? 0 : 12 * u
  if (!gon) {
    const nut = l === 'bam' ? doan(s, 0.3, 0.45) - doan(s, 0.5, 0.7) : 0
    x.lineWidth = 3.4 * u
    x.strokeStyle = '#fff'
    x.beginPath()
    x.arc(...P.nut, 24 * u, 0, 7)
    x.stroke()
    x.fillStyle = '#fff'
    x.beginPath()
    x.arc(...P.nut, (19.5 - 3.5 * nut) * u, 0, 7)
    x.fill()
  }
  if (P.w > P.h && !gon) {
    const chat = P.y < 38 * u // hình thấp thì phía trên ảnh không còn chỗ: để nhãn cạnh nút chụp
    const [a, b, w, d] = nhan(x, '\u2003\u2003Cầm máy ngang', cw - (chat ? 84 : 92) * u, chat ? P.nut[1] : P.y / 2 + 4 * u, u, { nen: 'rgba(255,255,255,.14)', co: 14 })
    x.lineWidth = 2.2 * u
    x.strokeStyle = M.khung
    x.beginPath()
    x.roundRect(a + 12 * u, b + d / 2 - 6.5 * u, 23 * u, 13 * u, 3 * u)
    x.stroke()
  }
  x.save()
  x.beginPath()
  x.roundRect(P.x, P.y, P.w, P.h, r0)
  x.clip()
  if (l === 'dung') {
    const p = doan(s, 1.7, 2.2),
      J = Q.D.nguoi[0].J,
      net = (a, d, e, f) => {
        if (p <= 0) return
        x.setLineDash([13 * u, 9 * u])
        x.lineCap = 'butt'
        for (const [w, m] of [
          [9, '#fff'],
          [5.5, DO],
        ]) {
          x.lineWidth = w * u
          x.strokeStyle = m
          x.globalAlpha = p
          x.beginPath()
          x.moveTo(a, d)
          x.lineTo(e, f)
          x.stroke()
        }
        x.globalAlpha = 1
        x.setLineDash([])
      }
    if (SAI[b.kieu] || ['thap', 'gan', 'cao'].includes(b.kieu)) {
      const S = anhSai(bai, b.kieu, round(P.w), round(P.h), kieu)
      x.drawImage(S.g, P.x, P.y, P.w, P.h)
      if (S.vong) vongDo(x, [S.vong[0] + P.x, S.vong[1] + P.y, S.vong[2], S.vong[3]], u, p)
      if (S.dinh) net(P.x + S.dinh[0][0] - 40 * u, P.y + S.dinh[0][1], P.x + S.dinh[2][0] + 40 * u, P.y + S.dinh[2][1])
    } else {
      let V
      const a = k.w / k.h,
        trai = Q.ben === 'trai'
      if (b.kieu === 'cat') {
        const gy = Q.C.may(0, (J.goiL[1] + J.goiR[1]) / 2, 0)[1],
          h = (gy - Q.mat.y) / 0.7
        V = [Q.mat.x - (h * a) / 2, gy - h, Q.mat.x + (h * a) / 2, gy]
      }
      if (b.kieu === 'mep') {
        const l0 = Q.mat.x - k.w * (trai ? 0.9 : 0.1)
        V = [l0, k.y, l0 + k.w, k.y + k.h]
      }
      if (b.kieu === 'mep2') {
        const w = k.w * 0.6,
          h = k.h * 0.6,
          l0 = k.x + k.w * 0.32
        V = [l0, Q.mat.y - h * 0.4, l0 + w, Q.mat.y + h * 0.6]
      }
      if (b.kieu === 'che') {
        const h = k.h * 0.4
        V = [Q.mat.x - (h * a) / 2, Q.mat.y - h * 0.3, Q.mat.x + (h * a) / 2, Q.mat.y + h * 0.7]
      }
      if (b.kieu === 'matdinh') {
        const h = k.h * 0.6
        V = [Q.mat.x - (h * a) / 2, Q.bao[3] - h * 0.94, Q.mat.x + (h * a) / 2, Q.bao[3] + h * 0.06]
      }
      if (b.kieu === 'satnen' || b.kieu === 'nennho') V = V1
      // Đứng gần mà để 1x thì nền nhỏ hơn cả lúc chụp tấm tổng quát. Thu nhỏ quá thì nhà hai bên cong, nên dừng ở ba phần tư
      const gan1 = b.kieu === 'nennho' ? kep((Q.khungM * ZOOM_MM['1x']) / caoCamBien(true, a) / Q.C.D, 0.74, 1) : null,
        pt = veAnhMay(x, bai, V, P, 'sai', P.w / (V[2] - V[0]), V, kieu, { tuong: b.kieu === 'satnen' ? 1 : 0, phong: gan1, sai: true })
      if (b.kieu === 'satnen') {
        // Khoanh cả người lẫn cái bóng in sát sau lưng
        const c1 = satNen(bai, 1),
          r = (c1.s * anh.h * P.w) / k.w,
          q = pt(c1.x * anh.w, c1.y * anh.h),
          l = (doBong({ ...c, nang: 'gat' }) ?? [0.4])[0] >= 0 ? 1 : -1
        vongDo(x, [q[0] + 0.12 * r * l, q[1] - 0.86 * r, 0.52 * r, 1.02 * r], u, p)
      }
      if (b.kieu === 'nennho') {
        const h = Q.sau.hop,
          ch = (anh.chanTroi ?? 0.5) * anh.h,
          q = pt(Q.mat.x + ((h[0] + h[2]) / 2 - Q.mat.x) * gan1, ch + ((h[1] + h[3]) / 2 - ch) * gan1),
          kv = (P.w / k.w) * gan1
        vongDo(x, [q[0], q[1], max(24 * u, (h[2] - h[0]) * kv * 0.7), max(24 * u, (h[3] - h[1]) * kv * 0.66)], u, p)
      }
      if (b.kieu === 'cat') net(P.x, P.y + P.h - 6 * u, P.x + P.w, P.y + P.h - 6 * u)
      if (b.kieu === 'matdinh') net(P.x, P.y + 6 * u, P.x + P.w, P.y + 6 * u)
      if (b.kieu === 'mep2') net(P.x + 6 * u, P.y, P.x + 6 * u, P.y + P.h)
      if (b.kieu === 'che') {
        const q = pt(Q.mat.x, Q.mat.y)
        vongDo(x, [q[0], P.y + P.h * 0.56, P.w * 0.3, P.h * 0.4], u, p)
      }
      if (b.kieu === 'mep') {
        const q = pt(Q.mat.x, Q.mat.y),
          e = trai ? P.x + P.w - 6 * u : P.x + 6 * u
        net(e, P.y, e, P.y + P.h)
        vongDo(x, [q[0], q[1] + 4 * u, 26 * u, 32 * u], u, p)
      }
    }
    dauSai(x, P, u, s)
    x.restore()
    return
  }
  const kv0 = P.w / (V1[2] - V1[0]),
    t = l === 'zoom' ? (zoom === '1x' ? 1 : doan(s, 1.1, 1.8)) : doan(s, 0.9, 1.8),
    V = gon ? V1 : b.di[0].map((v, j) => pha(v, b.di[1][j], t)),
    E = hieuUng(bai, i, s),
    xa = l === 'zoom' && zoom !== '1x' && Q.sau?.loai !== 'nen_xa' && t < 1,
    kvXa = P.w / (bai.rong[2] - bai.rong[0])
  const pt = xa
      ? veAnhMay(x, bai, V, P, 'xa', kvXa, bai.rong, kieu, E)
      : veAnhMay(x, bai, V, P, 'gan', l === 'ti' || (l === 'zoom' && bai.buoc.some((q) => q.loai === 'ti')) ? kv0 * 1.3 : kv0, bai.gop, kieu, E),
    dat = s > 1.8,
    mau = dat ? XANH : DO
  if (luoi && (gon || !(l === 'bam' && s > 0.7))) {
    x.beginPath()
    for (const f of [1 / 3, 2 / 3]) {
      x.moveTo(X3(f), P.y)
      x.lineTo(X3(f), P.y + P.h)
      x.moveTo(P.x, Y3(f))
      x.lineTo(P.x + P.w, Y3(f))
    }
    x.lineWidth = 1.3 * u
    x.strokeStyle = 'rgba(255,255,255,.72)'
    x.stroke()
  }
  const hien = doan(s, 0.1, 0.45) * (gon ? 0.6 : 1),
    vang = (a, d, w, h, m = 0.42) => {
      x.fillStyle = `rgba(255,226,61,${m * hien})`
      x.fillRect(a, d, w, h)
    },
    [ax, ay] = pt(Q.mat.x, Q.mat.y),
    dayC = pt(0, Q.bao[3])[1]
  const moc = !dau
    ? []
    : gon
      ? bai.buoc
          .map((q) => q.loai)
          .filter((q, _, L) => (L.includes('nhom') ? ['nhom'] : ['vach', 'chan', 'ti', 'cot', 'lech']).includes(q))
          .reverse()
      : [l]
  for (const l of moc) {
    if (l === 'cot') vang(X3(1 / 3), Y3(1 / 3), P.w / 3, (P.h * 2) / 3)
    if (l === 'lech') {
      const c0 = bai.buoc.find((q) => q.loai === 'lech').cot,
        tr = c0 ? c0 < 0.5 : Q.ben === 'trai',
        f = c0 ?? (tr ? 1 / 3 : 2 / 3),
        e = tr ? X3(0.5) : P.x
      vang(e, P.y, P.w / 2, P.h, 0.3)
      vien(
        x,
        () => {
          x.beginPath()
          x.moveTo(X3(f), P.y - 20)
          x.lineTo(X3(f), P.y + P.h + 20)
        },
        u,
        5,
        mau,
      )
    }
    if (l === 'nhom') {
      const bx = pt(Q.bao[0], 0)[0],
        ex = pt(Q.bao[2], 0)[0]
      vang(P.x, P.y, max(0, bx - P.x), P.h)
      vang(ex, P.y, max(0, P.x + P.w - ex), P.h)
      if (Q.D.nguoi.length > 2) {
        const h = Q.D.nguoi.map((n) => pt(...Q.C.may(n.J.dau[0], n.J.dau[1] + 0.01, n.J.dau[2])))
        vien(
          x,
          () => {
            x.beginPath()
            h.forEach((q, j) => (j ? x.lineTo(...q) : x.moveTo(...q)))
            x.closePath()
          },
          u,
          4.5,
          mau,
        )
        for (const q of h) {
          x.beginPath()
          x.arc(...q, 7 * u, 0, 7)
          x.fillStyle = mau
          x.fill()
          x.lineWidth = 2.5 * u
          x.strokeStyle = '#fff'
          x.stroke()
        }
      }
    }
    if (l === 'vach' || l === 'chan') {
      const vach = l === 'vach',
        bv = vach ? bai.buoc.find((q) => q.loai === 'vach') : null,
        y = vach ? Y3(bv.vach ?? 1 / 3) : Y3(0.94),
        by = vach ? (bv.moc != null ? pt(0, bv.moc)[1] : ay) : dayC,
        bx = vach ? ax : pt((Q.bao[0] + Q.bao[2]) / 2, 0)[0],
        r = P.w * 0.32
      vien(
        x,
        () => {
          x.beginPath()
          x.moveTo(max(bx - r, P.x + 8 * u), y)
          x.lineTo(min(bx + r, P.x + P.w - 8 * u), y)
        },
        u,
        5.5,
        mau,
      )
      if (!dat) {
        x.setLineDash([6 * u, 6 * u])
        x.lineWidth = 3.4 * u
        x.strokeStyle = '#fff'
        x.beginPath()
        x.moveTo(bx - r * 0.5, by)
        x.lineTo(bx + r * 0.5, by)
        x.stroke()
        x.setLineDash([])
        if (chu && abs(by - y) > 14 * u)
          nhan(x, vach ? (bv.ten ? bv.ten[0].toUpperCase() + bv.ten.slice(1) : 'Chân mày') : 'Bàn chân', bx - r * 0.5 - 7 * u, by, u, {
            neo: 'phai',
            nen: '#fff',
            mau: M.muc,
            bien: bi,
          })
      }
      if (!gon) banTay(x, min(bx + r * 0.78, P.x + P.w - 36 * u), y + (vach ? 5 : -2) * u + (dat ? 0 : sin(s * 7) * 3 * u), u)
    }
    if (l === 'cot' && !gon) banTay(x, X3(2 / 3) + 6 * u, Y3(0.62) + (dat ? 0 : sin(s * 7) * 3 * u), u)
    if (l === 'ti') {
      const tr = pt(0, Q.bao[1])[1],
        e = Q.ben === 'trai' ? pt(Q.bao[2], 0)[0] + 18 * u : pt(Q.bao[0], 0)[0] - 18 * u,
        h = 9 * u
      vien(
        x,
        () => {
          x.beginPath()
          x.moveTo(e - h, tr)
          x.lineTo(e + h, tr)
          x.moveTo(e, tr)
          x.lineTo(e, dayC)
          x.moveTo(e - h, dayC)
          x.lineTo(e + h, dayC)
        },
        u,
        5,
        mau,
      )
      if (chu && dat && dayC - tr < 0.45 * P.h)
        nhan(
          x,
          Q.tay ? phanKhung((dayC - tr) / P.h).replace(/^./, (k) => k.toUpperCase()) : 'Một phần ba khung',
          e + (Q.ben === 'trai' ? 12 : -12) * u,
          (tr + dayC) / 2,
          u,
          { neo: Q.ben === 'trai' ? 'trai' : 'phai', nen: '#fff', mau: M.muc, bien: bi },
        )
    }
    if (l === 'sau') dauSau(x, bai, b, P, pt, V, E, { u, s, chu, dat, mau, bi })
    if (l === 'sang') dauSang(x, bai, b, P, pt, { u, s, chu, bi })
    if (l === 'don')
      for (const q of b.vat) {
        const [a, d] = pt(q.o[0], q.o[1]),
          [e, f] = pt(q.o[2], q.o[3])
        vongDo(x, [(a + e) / 2, (d + f) / 2, (e - a) * 0.62, (f - d) * 0.6], u, doan(s, 0.2, 0.7))
        if (chu) nhan(x, 'Dọn ' + q.ten, (a + e) / 2, d - 24 * u, u, { nen: DO, bien: bi })
      }
  }
  if (l === 'zoom') thanhZoom(x, P, s < 1.1 && zoom !== '1x' ? '1x' : zoom, u, s, zoom)
  if (l === 'bam') {
    const n = 1 - doan(s, 0.6, 0.95)
    if (s > 0.5 && n > 0) {
      x.fillStyle = `rgba(255,255,255,${0.9 * n})`
      x.fillRect(P.x, P.y, P.w, P.h)
    }
  }
  x.restore()
  if (l === 'bam' && s > 0.6 && !gon) {
    x.lineWidth = 7 * u
    x.strokeStyle = '#fff'
    x.beginPath()
    x.roundRect(P.x + 1.5 * u, P.y + 1.5 * u, P.w - 3 * u, P.h - 3 * u, r0)
    x.stroke()
  }
  if (dau && l !== 'don') dauDung(x, P.x + P.w - 28 * u, P.y + 28 * u, u, (s - (l === 'bam' ? 1 : l === 'zoom' && zoom === '1x' ? 0.9 : 1.85)) / 0.25)
}
export const coDongTay = (bai, i) => bai.buoc[i].loai === 'may' // bước này kéo ngang để xoay
