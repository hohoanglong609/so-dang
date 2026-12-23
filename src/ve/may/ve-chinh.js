// Sân chỉnh dáng: người mẫu đứng ngay trong tấm ảnh, hoặc xoay 3D mọi phía, có điểm nắm để kéo tay, chân, đầu, thân.
// File này giữ trạng thái đang chỉnh, đổi chỗ ngón tay thành phép kéo trong chinh-dang.js, và vẽ. Không biết gì về nút bấm.
import { dungNguoi, thanhKhoi, VT } from './nguoi-mau.js'
import { DANG } from './dang.js'
import {
  BO,
  M,
  MO_DO,
  TOC,
  bongChan,
  doCua,
  doMoCua,
  giay,
  kep,
  mayCuaAnh,
  nhan,
  pha,
  tem,
  theoId,
  veBong,
  veCanh,
  vienTrang,
  vungCaCanh,
} from './hinh.js'
import {
  batDau,
  chamVao,
  coDoi,
  datKieu,
  diemNam,
  keoToi,
  khopCua,
  khopKeo,
  kieuHop,
  latDang,
  lechTrongTam,
  loiMoi,
  namGan,
  saoDang,
  TEN_PHAN,
  TEN_XOAY,
  xoayNguoi,
  xoayPhan,
} from './chinh-dang.js'

const { add, sub, unit, ry, rx } = VT
const { abs, max, min, sin, cos, PI, hypot } = Math
const DAY = 0.42 // bán kính vòng xoay dưới chân, mét
const itDong = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
// Tên của hướng đứng, và hít vào các góc hay dùng
const GOC_HAY = [0, 45, -45, 90, -90, 135, -135, 180, -180]
const hitGoc = (a) => GOC_HAY.find((g) => abs(g - a) < 3.2) ?? a
const tenGoc = (a) =>
  abs(a) < 1 ? 'Quay thẳng vào máy' : abs(a) > 179 ? 'Quay lưng vào máy' : abs(a) === 90 ? 'Đứng nghiêng 90 độ' : `Chéo ${Math.round(abs(a))} độ`

export function moChinh({ anh, cho }) {
  const d = theoId[cho.id],
    G0 = DANG[cho.id],
    // Dáng đã chỉnh từ trước thì so với dáng gốc của nó, để lời gốc của phần chưa đổi còn nguyên
    maGoc = G0.tu ?? cho.id,
    lat0 = G0.tu ? !!G0.latGoc !== !!cho.lat : !!cho.lat,
    dGoc = theoId[maGoc],
    goc = DANG[maGoc].nguoi.map((p) => (lat0 ? latDang(p) : saoDang(p))),
    doDac = { do: G0.do, rong: G0.rong, moDuoi: G0.moDuoi, latDo: !!G0.latDo !== !!cho.lat },
    // Kéo hông của người đang ngồi thì ghế cao thấp theo
    caoGhe = () => (['ghe', 'ghelung'].includes(doDac.do) && S.nguoi[0].ghe != null ? S.nguoi[0].ghe / 0.45 : 1),
    C = mayCuaAnh(anh, cho)
  const S = {
    nguoi: G0.nguoi.map((p) => (cho.lat ? latDang(p) : saoDang(p))),
    ai: 0, // người đang chỉnh
    chon: null, // { phan, ben }
    kieu: 'anh', // 'anh': trong ảnh; '3d': xoay mọi phía
    lui: [],
    toi: [],
    nhan: null,
    w: 0,
    h: 0,
  }
  const hien = { ngang: 0, doc: 0, mo: 0, V: null }, // đang thấy
    dich = { ngang: 0, doc: 0, mo: 0, V: null } // đang tiến tới
  let N = null, // phép kéo đang chạy
    keo = null,
    tho = 1.9, // lưới thưa bao nhiêu lúc đang kéo
    cham = false, // máy không kịp tay thì vẽ nháp thưa điểm ảnh hơn
    tre = 0, // mỗi hình đang tốn bao nhiêu mili giây
    luoiDo = [],
    caoDo = 0
  const layDo = () => {
    const k = caoGhe()
    if (k !== caoDo) {
      caoDo = k
      luoiDo = doCua({ ...doDac, caoDo: k })
    }
    return luoiDo
  }

  /* ---------- Máy nhìn ---------- */
  const y0 = cho.y * anh.h - C.cao * C.k0,
    X0 = (cho.x * anh.w - anh.w / 2) / C.k0,
    truc = () => {
      const n = S.nguoi.length
      return [S.nguoi.reduce((a, p) => a + (p.x ?? 0), 0) / n, 0.78, S.nguoi.reduce((a, p) => a + (p.z ?? 0), 0) / n]
    }
  let P0 = truc()
  const xoayVao = (v) => (hien.ngang || hien.doc ? add(rx(ry(sub(v, P0), -hien.ngang), hien.doc), P0) : v),
    xoayRa = (v) => (hien.ngang || hien.doc ? ry(rx(v, -hien.doc), hien.ngang) : v)
  // điểm trong cảnh ra điểm trên sân, tính bằng điểm ảnh CSS
  function may(X, Y, Z) {
    const v = xoayVao([X, Y, Z]),
      q = C.may(v[0], v[1], v[2]),
      k = S.w / (hien.V[2] - hien.V[0])
    return [(q[0] - hien.V[0]) * k, (q[1] - hien.V[1]) * k, q[2]]
  }
  // Cùng phép nhìn đó, góc xoay tính sẵn một lần cho cả hình. Hàng chục nghìn đỉnh đi qua đây mỗi lần vẽ
  function mayNhanh(u) {
    const a = (-hien.ngang * PI) / 180,
      b = (hien.doc * PI) / 180,
      [ca, sa, cb, sb] = [cos(a), sin(a), cos(b), sin(b)],
      [px, py, pz] = P0,
      k = (S.w / (hien.V[2] - hien.V[0])) * u,
      x0 = (anh.w / 2 - hien.V[0]) * k,
      y1 = (y0 - hien.V[1]) * k,
      f = C.f * k
    return (X, Y, Z) => {
      const dx = X - px,
        dy = Y - py,
        dz = Z - pz,
        z1 = dz * ca - dx * sa,
        d = max(0.25, C.D - (dy * sb + z1 * cb + pz)),
        t = f / d
      return [x0 + (X0 + dx * ca + dz * sa + px) * t, y1 + (C.cao - (dy * cb - z1 * sb + py)) * t, d]
    }
  }
  const ra = (v) => may(v[0], v[1], v[2])
  function tia(px, py) {
    const k = (hien.V[2] - hien.V[0]) / S.w,
      u = px * k + hien.V[0],
      v = py * k + hien.V[1],
      o = xoayRa(sub([-X0, C.cao, C.D], P0)),
      h = xoayRa([(u - anh.w / 2) / C.f, -(v - y0) / C.f, -1])
    return { o: add(o, P0), h: unit(h), truoc: xoayRa([0, 0, -1]) }
  }
  const pxMet = (v) => {
    const q = ra(v),
      k = S.w / (hien.V[2] - hien.V[0])
    return (C.f / max(0.3, q[2])) * k
  }

  /* ---------- Khung nhìn: người chiếm vừa sân, chừa chỗ cho nút trên và dưới ---------- */
  function vuaKhung() {
    const b = [1e9, 1e9, -1e9, -1e9],
      them = (v, r) => {
        const w = xoayVao(v),
          q = C.may(w[0], w[1], w[2]),
          e = (r * C.f) / max(0.3, q[2])
        b[0] = min(b[0], q[0] - e)
        b[1] = min(b[1], q[1] - e)
        b[2] = max(b[2], q[0] + e)
        b[3] = max(b[3], q[1] + e)
      }
    S.nguoi.forEach((p) => {
      const J = khopCua(p)
      them(add(J.dau, [0, 0.05, 0]), 0.13)
      for (const s of ['L', 'R']) {
        them(J['tay' + s], 0.12)
        them(J['khuyu' + s], 0.07)
        them(J['goi' + s], 0.08)
        them(J['co' + s], 0.09)
      }
      them([(p.x ?? 0) + DAY * 0.8, 0, (p.z ?? 0) + DAY], 0.02)
      them([(p.x ?? 0) - DAY * 0.8, 0, (p.z ?? 0) + DAY], 0.02)
    })
    const tren = 58,
      duoi = S.kieu === '3d' ? 92 : 64,
      cao = max(b[3] - b[1], 1.25 * C.k0),
      k = min((S.h - tren - duoi) / cao, (S.w - 36) / (b[2] - b[0])),
      cx = (b[0] + b[2]) / 2,
      cy = (b[1] + b[3]) / 2,
      my = tren + (S.h - tren - duoi) / 2
    return [cx - S.w / 2 / k, cy - my / k, cx + S.w / 2 / k, cy + (S.h - my) / k]
  }
  function doCo(w, h) {
    if (w === S.w && h === S.h) return
    const moi = !S.w
    S.w = w
    S.h = h
    dich.V = vuaKhung()
    // Mới mở thì đi từ cả tấm ảnh vào gần người, cho biết mình đang chỉnh ai
    hien.V = moi && !itDong() ? vungCaCanh(anh, w / h) : [...dich.V]
  }
  // Có điểm nào ra khỏi sân thì lùi khung nhìn cho thấy đủ
  function canThay() {
    const V = vuaKhung(),
      ti = (dich.V[2] - dich.V[0]) / (V[2] - V[0]),
      ngoai = diemNam(S.nguoi[S.ai]).some((n) => {
        const q = ra(n.diem)
        return q[0] < 14 || q[0] > S.w - 14 || q[1] < 30 || q[1] > S.h - 40
      })
    if (ngoai || ti > 1.35) dich.V = V
  }
  // Một nhịp chuyển động. Trả về true khi còn đang chuyển
  function nhip(ms) {
    const t = 1 - Math.exp(-ms / 90)
    let con = false
    // ngón tay đứng yên mà cánh tay chưa tới nơi thì đi tiếp
    if (keo?.con && N) con = toi(...keo.cuoi)
    for (const n of ['ngang', 'doc', 'mo']) {
      const e = dich[n] - hien[n]
      if (abs(e) < (n === 'mo' ? 0.004 : 0.06)) hien[n] = dich[n]
      else {
        hien[n] += e * t
        con = true
      }
    }
    if (thieu) con = true
    const r = hien.V[2] - hien.V[0]
    for (let i = 0; i < 4; i++) {
      const e = dich.V[i] - hien.V[i]
      if (abs(e) < r * 0.0008) hien.V[i] = dich.V[i]
      else {
        hien.V[i] += e * t
        con = true
      }
    }
    return con
  }
  const nhayToi = () => {
    Object.assign(hien, { ngang: dich.ngang, doc: dich.doc, mo: dich.mo, V: [...dich.V] })
  }

  /* ---------- Dựng người: phần nào không đổi thì lấy lại ---------- */
  const kho = new Map()
  let thieu = false // hình vừa vẽ còn phần thân mượn lưới cũ, phải vẽ thêm
  const luoiCu = []
  function dung(i, nhap) {
    const p = S.nguoi[i],
      khoa = i + JSON.stringify(p),
      ky = kho.get(khoa + '|1')
    if (ky) return ky
    const t = nhap ? tho : 1,
      ma = khoa + '|' + t
    if (kho.has(ma)) return kho.get(ma)
    const suat = { con: nhap ? 1 : 99, thieu: false, cu: (luoiCu[i] ??= new Map()) },
      kq = { ...dungNguoi(p, { bodyM: p.cao ?? 1.6, toc: TOC[i], min_: t, nhap, suat }), mau: BO[i] }
    if (suat.thieu) {
      thieu = true
      return kq
    }
    kq.hop = null
    if (kho.size > 14) kho.delete(kho.keys().next().value)
    kho.set(ma, kq)
    return kq
  }
  const daKy = () => S.nguoi.every((p, i) => kho.has(i + JSON.stringify(p) + '|1'))

  /* ---------- Vẽ ---------- */
  let nen = null,
    bongCu = null
  function veNen(x, cw, ch) {
    const V = hien.V,
      khoa = [cw, ch, ...V.map((v) => v.toFixed(2))].join()
    if (nen?.khoa !== khoa) {
      const dangYen = !keo && dich.V.every((v, i) => abs(v - V[i]) < 0.01)
      if (!dangYen) {
        veCanh(x, anh, V, cw / (V[2] - V[0]))
        return
      }
      const g = nen?.g ?? giay(cw, ch)
      g.width = cw
      g.height = ch
      const y = g.getContext('2d')
      y.imageSmoothingQuality = 'high'
      veCanh(y, anh, V, cw / (V[2] - V[0]))
      nen = { khoa, g }
    }
    x.drawImage(nen.g, 0, 0)
  }
  // nhap: đang kéo, vẽ nhanh. chiHinh: bỏ điểm nắm và vòng xoay
  function ve(x, cw, ch, { nhap = false, kieuAo = 'mau', chiHinh = false } = {}) {
    if (!hien.V) return
    const t0 = performance.now(),
      u = cw / S.w,
      m = mayNhanh(u)
    x.setTransform(1, 0, 0, 1, 0, 0)
    x.globalAlpha = 1
    x.imageSmoothingEnabled = true
    x.imageSmoothingQuality = nhap ? 'low' : 'high'
    if (hien.mo < 0.999) veNen(x, cw, ch)
    if (hien.mo > 0.001) {
      x.globalAlpha = hien.mo
      veSan(x, cw, ch, u, m)
      x.globalAlpha = 1
    }
    thieu = false
    const D = { nguoi: S.nguoi.map((_, i) => dung(i, nhap)), do: layDo() },
      bien = [-6, -6, cw + 6, ch + 6]
    // Đồ để ngồi, để tựa: trong 3D thì vẽ rõ, trong ảnh thì mờ, để biết chỗ thật cần có gì
    const khoaBong = nhap && keo && !['chan', 'goi', 'hong', 'vong'].includes(keo.loai) ? 'giu' : null
    if (!(khoaBong && bongCu && bongCu.V === hien.V.join() + hien.ngang + hien.doc)) {
      bongCu = { V: hien.V.join() + hien.ngang + hien.doc, ds: D.nguoi.flatMap((n) => bongChan(n, m)) }
    }
    if (luoiDo.length && !chiHinh && (cho.mo || hien.mo > 0.01)) {
      const o = { gioiHan: nhap ? 2e5 : 2.6e6, nhe: nhap },
        t = hien.mo > 0.99 ? tem({ nguoi: [], do: luoiDo }, m, bien, { do_: true, net2: 1, ...o }) : doMoCua(luoiDo, m, bien, 2.4 * u, o)
      if (t) {
        x.globalAlpha = pha(cho.mo ? MO_DO : 0, 1, hien.mo)
        x.drawImage(t.c, t.x, t.y, t.w, t.h)
        x.globalAlpha = 1
      }
    }
    for (const b of bongCu.ds) veBong(x, b, 0.52)
    if (!chiHinh && !keo) datNut()
    if (!chiHinh) veVong(x, u, m, false)
    const mauVien = kieuAo === 'tuong' ? '#4A4250' : '#fff'
    let t = tem({ nguoi: D.nguoi, do: [] }, m, bien, {
      kieu: kieuAo,
      net2: 1.5,
      gioiHan: nhap ? (cham ? 1.1e5 : 1.7e5) : 2.6e6,
      nhe: nhap,
      vien: nhap ? { r: max(1.6, 1.7 * u), mau: mauVien } : null,
    })
    if (t) {
      if (!nhap) t = vienTrang(t, max(1.6, 1.7 * u), mauVien)
      x.drawImage(t.c, t.x, t.y, t.w, t.h)
    }
    if (!chiHinh) {
      veVong(x, u, m, true)
      veDiem(x, u, m)
    }
    if (nhap && keo) {
      tre = tre ? tre * 0.8 + (performance.now() - t0) * 0.2 : performance.now() - t0
      if (tre > 20) cham = true
    }
  }
  // Sàn trong lúc xoay 3D: mỗi ô một bước chân, có mũi tên chỉ về phía máy ảnh
  function veSan(x, cw, ch, u, m) {
    x.fillStyle = M.nhat
    x.fillRect(0, 0, cw, ch)
    const r = 0.8,
      o = [P0[0], 0, P0[2]],
      da = (ds, mau) => {
        x.beginPath()
        ds.forEach((v, i) => {
          const q = m(...v)
          i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])
        })
        x.closePath()
        x.fillStyle = mau
        x.fill()
      },
      vong = (b, y) => Array.from({ length: 48 }, (_, i) => [o[0] + cos((i * PI) / 24) * b, y, o[2] + sin((i * PI) / 24) * b])
    da(vong(r * 1.02, -0.05), '#D9A9B8')
    da(vong(r, 0), '#FFF8F5')
    x.lineWidth = 1.3 * u
    x.strokeStyle = '#EBD3DA'
    x.beginPath()
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.35,
        l = Math.sqrt(r * r - a * a)
      for (const [p, q] of [
        [
          [o[0] + a, 0, o[2] - l],
          [o[0] + a, 0, o[2] + l],
        ],
        [
          [o[0] - l, 0, o[2] + a],
          [o[0] + l, 0, o[2] + a],
        ],
      ]) {
        const e = m(...p),
          f = m(...q)
        x.moveTo(e[0], e[1])
        x.lineTo(f[0], f[1])
      }
    }
    x.stroke()
    // máy ảnh ở phía nào
    const z = o[2] + 0.56
    da(
      [
        [o[0] - 0.05, 0.002, z - 0.07],
        [o[0] + 0.05, 0.002, z - 0.07],
        [o[0] + 0.05, 0.002, z + 0.02],
        [o[0] + 0.11, 0.002, z + 0.02],
        [o[0], 0.002, z + 0.13],
        [o[0] - 0.11, 0.002, z + 0.02],
        [o[0] - 0.05, 0.002, z + 0.02],
      ],
      M.khung,
    )
    const q = m(o[0], 0, o[2] + r * 1.04)
    nhan(x, 'Máy ảnh', q[0], q[1], u, { nen: 'rgba(16,32,47,.82)', co: 12.5, bien: [0, 0, cw, ch - 60 * u] })
  }
  // Nút xoay nằm trên vòng, ở phía trước, chỗ nào ít vướng bàn chân nhất
  let gocNut = 0
  const diemVong = (p, a) => [(p.x ?? 0) + sin((a * PI) / 180) * DAY, 0.004, (p.z ?? 0) + cos((a * PI) / 180) * DAY]
  function datNut() {
    const p = S.nguoi[S.ai],
      ds = diemNam(p)
        .filter((n) => ['chan', 'goi'].includes(n.phan))
        .map((n) => ra(n.diem))
    let tot = -1
    for (const a of [38, -38, 58, -58, 20, -20, 78, -78, 0]) {
      const g = a + hien.ngang,
        q = ra(diemVong(p, g)),
        d = min(60, ...ds.map((v) => hypot(v[0] - q[0], v[1] - q[1])))
      if (d > tot + 3) {
        tot = d
        gocNut = g
      }
    }
  }
  const nutVong = (p) => diemVong(p, gocNut)
  function veVong(x, u, m, tren) {
    if (keo && keo.loai !== 'vong' && keo.loai !== 'xoay') return
    const p = S.nguoi[S.ai]
    if (!tren) {
      x.beginPath()
      for (let i = 0; i <= 60; i++) {
        const q = m((p.x ?? 0) + sin((i * PI) / 30) * DAY, 0.004, (p.z ?? 0) + cos((i * PI) / 30) * DAY)
        i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])
      }
      x.lineWidth = 6 * u
      x.strokeStyle = 'rgba(16,32,47,.35)'
      x.stroke()
      x.lineWidth = 3 * u
      x.strokeStyle = '#fff'
      x.stroke()
      return
    }
    // Nút trên vòng nằm về phía người mẫu đang quay mặt
    const q = m(...nutVong(p)),
      r = 15 * u
    x.beginPath()
    x.arc(q[0], q[1], r, 0, 7)
    x.fillStyle = M.nhan
    x.fill()
    x.lineWidth = 2.5 * u
    x.strokeStyle = '#fff'
    x.stroke()
    x.lineWidth = 2.4 * u
    x.lineCap = 'round'
    x.lineJoin = 'round'
    x.beginPath()
    for (const k of [-1, 1]) {
      x.moveTo(q[0] + 2 * k * u, q[1])
      x.lineTo(q[0] + 8.5 * k * u, q[1])
      x.moveTo(q[0] + 5 * k * u, q[1] - 3.6 * u)
      x.lineTo(q[0] + 8.7 * k * u, q[1])
      x.lineTo(q[0] + 5 * k * u, q[1] + 3.6 * u)
    }
    x.stroke()
  }
  const XUONG = { tay: ['vai', 'khuyu', 'tay'], khuyu: ['vai', 'khuyu', 'tay'], chan: ['hong', 'goi', 'co'], goi: ['hong', 'goi', 'co'] }
  function veDiem(x, u, m) {
    if (keo?.loai === 'nhin') return
    const p = S.nguoi[S.ai],
      J = khopCua(p),
      ds = diemNam(p, J),
      c = S.chon
    if (c && XUONG[c.phan]) {
      const q = XUONG[c.phan].map((n) => m(...J[n + c.ben]))
      for (const [w, mau] of [
        [8, 'rgba(255,255,255,.95)'],
        [4, M.nhan],
      ]) {
        x.lineWidth = w * u
        x.strokeStyle = mau
        x.lineCap = 'round'
        x.lineJoin = 'round'
        x.beginPath()
        q.forEach((v, i) => (i ? x.lineTo(v[0], v[1]) : x.moveTo(v[0], v[1])))
        x.stroke()
      }
    }
    for (const n of ds) {
      const chon = c && c.phan === n.phan && c.ben === n.ben,
        q = m(...n.diem)
      if (keo && keo.loai !== 'vong' && !chon) continue
      x.globalAlpha = keo?.loai === 'vong' ? 0.4 : 1
      x.beginPath()
      x.arc(q[0], q[1], (chon ? 11 : 7) * u, 0, 7)
      x.fillStyle = chon ? M.nhan : '#fff'
      x.fill()
      x.lineWidth = (chon ? 3 : 2.6) * u
      x.strokeStyle = chon ? '#fff' : M.nhan
      x.stroke()
      x.globalAlpha = 1
    }
  }

  /* ---------- Chạm và kéo ---------- */
  // Hướng từ chân người tới chỗ ngón tay chỉ trên sàn, tính bằng độ
  function gocSan(px, py, p) {
    const t = tia(px, py),
      k = t.h[1] < -0.03 ? -t.o[1] / t.h[1] : null
    if (!k || k > 30) return null
    const v = add(t.o, t.h, k)
    return (Math.atan2(v[0] - (p.x ?? 0), v[2] - (p.z ?? 0)) * 180) / PI
  }
  // Chỗ chạm trúng gì: nút xoay, điểm nắm gần nhất, hay phần thân nào
  function timCham(px, py, tam = 30) {
    const p = S.nguoi[S.ai],
      J = khopCua(p)
    let kq = null
    for (const n of diemNam(p, J)) {
      const q = ra(n.diem),
        d = hypot(q[0] - px, q[1] - py)
      if (d < tam && (!kq || d < kq.d)) kq = { loai: n.phan, phan: n.phan, ben: n.ben, ai: S.ai, d }
    }
    const v = ra(nutVong(p)),
      dv = hypot(v[0] - px, v[1] - py)
    if (dv < 30 && (!kq || dv < kq.d)) return { loai: 'vong', ai: S.ai }
    if (kq) return kq
    // chạm sát đường vòng cũng xoay được
    for (let a = 0; a < 360; a += 12) {
      const q = ra(diemVong(p, a))
      if (hypot(q[0] - px, q[1] - py) < 15) return { loai: 'vong', ai: S.ai }
    }
    const ds = S.nguoi.map((p2) => {
        const J2 = khopCua(p2)
        return { J: J2, G: thanhKhoi(J2, 'ngan', p2) }
      }),
      c = chamVao(ds, tia(px, py))
    if (!c) return { loai: 'trong' }
    const n = namGan(S.nguoi[c.i], ds[c.i].J, c)
    return n ? { loai: n.phan, ...n, ai: c.i } : { loai: 'trong' }
  }
  const nho = () => {
    S.lui.push(JSON.stringify(S.nguoi))
    if (S.lui.length > 60) S.lui.shift()
    S.toi = []
  }
  function bat(px, py) {
    if (tre > 24) tho = min(3, tho + 0.35)
    else if (tre && tre < 10) {
      tho = max(1.5, tho - 0.2)
      cham = false
    }
    tre = 0
    const c = timCham(px, py)
    keo = { ...c, x0: px, y0: py, di: 0, truoc: JSON.stringify(S.nguoi), goc: S.nguoi.map(saoDang) }
    if (c.loai !== 'trong' && c.ai !== S.ai) {
      S.ai = c.ai
      S.chon = null
    }
    if (c.phan) {
      S.chon = { phan: c.phan, ben: c.ben }
      S.nhan = TEN_PHAN[c.phan]
    }
    if (c.loai === 'trong') keo.loai = S.kieu === '3d' ? 'nhin' : 'xoay'
    keo.g0 = [dich.ngang, dich.doc]
    keo.nut0 = gocNut
    if (keo.loai === 'vong') keo.a0 = gocSan(px, py, S.nguoi[S.ai]) ?? 0
    return c.loai
  }
  // Xoay cả người thêm da độ, gần góc hay dùng thì dừng đúng góc đó
  function xoayToi(p, da) {
    const a = hitGoc((((((p.xoay ?? 0) + da + 180) % 360) + 360) % 360) - 180)
    S.nguoi[S.ai] = xoayNguoi(p, a - (p.xoay ?? 0))
    S.nhan = tenGoc(a)
  }
  // Ngón tay tới (px, py). Trả về true khi có gì phải vẽ lại
  function toi(px, py) {
    if (!keo) return false
    const dx = px - keo.x0,
      dy = py - keo.y0
    keo.di = max(keo.di, hypot(dx, dy))
    if (keo.di < 5) return false
    keo.cuoi = [px, py]
    const p = keo.goc[S.ai]
    if (keo.loai === 'nhin') {
      dich.ngang = hien.ngang = keo.g0[0] - dx * 0.55
      dich.doc = hien.doc = kep(keo.g0[1] + dy * 0.45, -12, 80)
    } else if (keo.loai === 'xoay') xoayToi(p, dx * 0.6)
    else if (keo.loai === 'vong') {
      // nút đi theo ngón tay quanh vòng dưới sàn
      const a = gocSan(px, py, p)
      if (a != null) {
        const da = ((((a - keo.a0 + 180) % 360) + 360) % 360) - 180
        gocNut = keo.nut0 + da
        xoayToi(p, da)
      }
    } else {
      N ??= { ...batDau(p, keo.phan, keo.ben, TOC[S.ai]), tua: doDac.do !== 'khong' }
      const k0 = khopKeo(N.J, keo.phan, keo.ben),
        q0 = (keo.q0 ??= ra(k0)),
        tx = q0[0] + dx,
        ty = q0[1] + dy,
        k = pxMet(k0),
        tam = kep(0.062 * k, 15, 30),
        phai = xoayRa([1, 0, 0]),
        kq = keoToi(
          N,
          tia(tx, ty),
          (v) => {
            const q = ra(v)
            return hypot(q[0] - tx, q[1] - ty) / tam
          },
          { dx: dx / k, dy: -dy / k, px: dx, py: dy, phai, lai: xoayRa([0, 0, 1]) },
        )
      S.nguoi[S.ai] = kq.p
      S.nhan = kq.ten ?? null
      keo.hit = kq.ten
      keo.con = !!kq.con
    }
    return true
  }
  // Nhả tay. Trả về 'cham' khi chỉ chạm chứ không kéo
  function tha() {
    if (!keo) return null
    // tay còn đang trên đường tới chỗ thì cho tới hẳn
    for (let i = 0; i < 24 && N && keo.con; i++) toi(...keo.cuoi)
    const k = keo
    keo = null
    N = null
    if (k.di < 5) {
      if (k.loai === 'nhin' || k.loai === 'xoay') S.chon = null
      S.nhan = null
      return 'cham'
    }
    S.nhan = null
    if (k.loai !== 'nhin' && JSON.stringify(S.nguoi) !== k.truoc) {
      S.nguoi = S.nguoi.map(saoDang)
      S.lui.push(k.truoc)
      if (S.lui.length > 60) S.lui.shift()
      S.toi = []
      canThay()
    }
    return 'keo'
  }
  const bo = () => {
    if (keo) S.nguoi = JSON.parse(keo.truoc)
    keo = null
    N = null
    S.nhan = null
  }
  // Chụm hai ngón để nhìn gần hơn. (cx, cy): giữa hai ngón lúc mới đặt; k: tỉ lệ, (dx, dy): quãng dời, đều tính từ lúc đó
  let chum0 = null
  const batChum = (cx, cy) => (chum0 = { V: [...hien.V], cx, cy })
  function chum(k, dx = 0, dy = 0) {
    if (!chum0) return
    const { V, cx, cy } = chum0,
      r0 = V[2] - V[0],
      F = vuaKhung(),
      rong = kep(r0 / k, (F[2] - F[0]) / 3.4, (F[2] - F[0]) * 1.5),
      e = rong / r0,
      px = V[0] + (cx / S.w) * r0,
      py = V[1] + (cy / S.h) * (V[3] - V[1]),
      x0 = px - (px - V[0]) * e - (dx / S.w) * rong,
      y1 = py - (py - V[1]) * e - (dy / S.w) * rong
    hien.V = [x0, y1, x0 + rong, y1 + (rong * S.h) / S.w]
    dich.V = [...hien.V]
  }

  /* ---------- Lệnh từ nút bấm ---------- */
  const chonPhan = (phan) => {
    const nhom = { dau: ['dau'], nguoi: ['nguc', 'hong'], tay: ['tay', 'khuyu'], chan: ['chan', 'goi'] }[phan],
      c = S.chon
    if (c && nhom.includes(c.phan)) {
      if (c.ben) S.chon = { ...c, ben: c.ben === 'L' ? 'R' : 'L' }
      return
    }
    S.chon = { phan: nhom[0], ben: phan === 'tay' || phan === 'chan' ? 'R' : null }
  }
  const nhomPhan = () =>
    !S.chon ? null : { dau: 'dau', nguc: 'nguoi', hong: 'nguoi', tay: 'tay', khuyu: 'tay', chan: 'chan', goi: 'chan' }[S.chon.phan]
  function kieuDang() {
    const n = nhomPhan()
    if (!n) return []
    const p = S.nguoi[S.ai],
      s = S.chon.ben ?? 'R',
      dang = n === 'tay' ? p[s].tay?.kieu : n === 'chan' ? p[s].kieuChan : null
    return kieuHop(p, n, s).map((v) => ({ id: v.id, ten: v.ten, dang: v.id === dang, haiTay: !!v.haiTay }))
  }
  function apKieu(id) {
    const n = nhomPhan()
    if (!n) return
    nho()
    S.nguoi[S.ai] = datKieu(S.nguoi[S.ai], n, id, S.chon.ben ?? 'R')
    canThay()
  }
  let mocXoay = null
  const batXoay = () => (mocXoay = JSON.stringify(S.nguoi))
  function xoay(dd) {
    // dd: số độ tính từ lúc bắt đầu
    const p = JSON.parse(mocXoay)[S.ai]
    S.nguoi[S.ai] = S.chon ? xoayPhan(p, S.chon.phan, S.chon.ben, dd) : xoayNguoi(p, dd)
  }
  function thaXoay() {
    if (mocXoay && mocXoay !== JSON.stringify(S.nguoi)) {
      S.lui.push(mocXoay)
      S.toi = []
    }
    mocXoay = null
  }
  const doi = (tu, den) => {
    if (!tu.length) return false
    den.push(JSON.stringify(S.nguoi))
    S.nguoi = JSON.parse(tu.pop())
    canThay()
    return true
  }
  function doiKieu(k) {
    S.kieu = k
    dich.mo = k === '3d' ? 1 : 0
    P0 = truc()
    dich.ngang = k === '3d' ? 38 : 0
    dich.doc = k === '3d' ? 14 : 0
    if (k !== '3d') hien.ngang = ((((hien.ngang + 180) % 360) + 360) % 360) - 180
    const giu = [hien.ngang, hien.doc]
    hien.ngang = dich.ngang
    hien.doc = dich.doc
    dich.V = vuaKhung()
    ;[hien.ngang, hien.doc] = giu
  }
  // Trong 3D: lấy đúng hướng đang nhìn làm hướng người đứng trong ảnh
  function layHuong() {
    nho()
    const a = ((((-hien.ngang + 180) % 360) + 360) % 360) - 180
    S.nguoi = S.nguoi.map((p) => {
      const v = ry([(p.x ?? 0) - P0[0], 0, (p.z ?? 0) - P0[2]], a)
      return { ...xoayNguoi(p, a), x: P0[0] + v[0], z: P0[2] + v[2] }
    })
    doiKieu('anh')
  }
  // Nhóm: người đang chọn đứng sát hơn hoặc xa hơn cả nhóm
  function sat(m) {
    const p = S.nguoi[S.ai],
      k = S.nguoi.reduce((a, q) => a + (q.x ?? 0), 0) / S.nguoi.length,
      e = (p.x ?? 0) - k
    nho()
    S.nguoi[S.ai] = { ...p, x: k + Math.sign(e || 1) * kep(abs(e) + m, 0.1, 0.9) }
    canThay()
  }
  const lat = () => {
    nho()
    S.nguoi = S.nguoi.map(latDang)
    if (S.chon?.ben) S.chon = { ...S.chon, ben: S.chon.ben === 'L' ? 'R' : 'L' }
  }
  const veGoc = () => {
    nho()
    S.nguoi = goc.map(saoDang)
    canThay()
  }

  /* ---------- Kết quả ---------- */
  const loi = () => loiMoi(S.nguoi, goc, dGoc.model, doDac.do),
    daChinh = () => coDoi(S.nguoi, goc)
  function cauDangNoi() {
    const n = nhomPhan(),
      ds = loi(),
      m = ds[min(S.ai, ds.length - 1)]
    // hông hạ xuống thì lời đổi ở phần chân, không phải ở phần thân
    const p = S.nguoi[S.ai],
      g = goc[S.ai],
      ha = S.chon?.phan === 'hong' && (abs((p.chung ?? 0) - (g.chung ?? 0)) > 0.04 || abs((p.ghe ?? 0) - (g.ghe ?? 0)) > 0.03)
    return ha ? m.legs : n ? m[{ dau: 'face', nguoi: 'body', tay: 'hands', chan: 'legs' }[n]] : m.body
  }
  // Mọi thứ cần để lưu dáng này thành một dáng riêng
  const ketQua = () => ({
    tu: maGoc,
    lat: lat0,
    do: doDac.do,
    rong: doDac.rong,
    moDuoi: doDac.moDuoi,
    latDo: doDac.latDo,
    caoDo: caoGhe(),
    nguoi: S.nguoi.map(saoDang),
    model: loi(),
  })

  return {
    S,
    d,
    doCo,
    nhip,
    nhayToi,
    ve,
    timCham,
    bat,
    toi,
    tha,
    bo,
    batChum,
    chum,
    thaChum: () => (chum0 = null),
    chonPhan,
    nhomPhan,
    kieuDang,
    apKieu,
    batXoay,
    xoay,
    thaXoay,
    lui: () => doi(S.lui, S.toi),
    tien: () => doi(S.toi, S.lui),
    doiKieu,
    layHuong,
    sat,
    lat,
    veGoc,
    daChinh,
    cauDangNoi,
    ketQua,
    daKy,
    latGoc: lat0,
    tenXoay: () => (S.chon ? TEN_XOAY[S.chon.phan] : 'Xoay cả người'),
    deNga: () => doDac.do === 'khong' && lechTrongTam(S.nguoi[S.ai]) > 0.045,
    dangKeo: () => keo?.loai ?? null,
    // cho phần thử tự động: chỗ của từng điểm nắm trên sân
    cho: () => [...diemNam(S.nguoi[S.ai]).map((n) => ({ ...n, px: ra(n.diem) })), { phan: 'vong', px: ra(nutVong(S.nguoi[S.ai])) }],
    nhin: hien,
  }
}
