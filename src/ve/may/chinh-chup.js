// Chỉnh cách chụp ngay trên khung ngắm: kéo hình để dời khung, chụm để vào gần ra xa, đổi dọc ngang, zoom, độ cao máy, chỗ đứng.
// Mỗi thay đổi ghi vào chup.may (khuôn ở đầu khung-rieng.js). Bài chỉ người chụp đọc chỗ đó nên tự soạn lại theo.
import { CAO_MAY } from './dang.js'
import { BUOC, tiLe } from './tinh-khung.js'
import { M, datTem, doChup, kep, nhan, temAnh, veCanh, veChoDung, veDuoi } from './hinh.js'
import { manHinh, soanChup } from './chi-dan.js'
import { cachTheo, canhVach, catBen, catDuoi, chotKhung, kepKhung, khungTheo, mocNguoi, zoomHop } from './khung-rieng.js'
const { abs, max, min, round, hypot } = Math
const TREN = 60 // chừa chỗ cho hàng nút phía trên, không để nút che mép khung
export const MUC_CAO = ['ngang_mat', 'ngang_nguc', 'ngang_hong', 'ngang_goi']
const COT = { trai: 1 / 3, giua: 1 / 2, phai: 2 / 3 }
const cotGan = (u) => Object.keys(COT).find((k) => abs(u - COT[k]) < 0.035) ?? null
export const TEN_CAO = { ngang_mat: 'Mắt', ngang_nguc: 'Ngực', ngang_hong: 'Hông', ngang_goi: 'Gối' }

export function moChinhChup({ anh, cho }) {
  const goc = cho.may ? JSON.parse(JSON.stringify(cho.may)) : {},
    S = {
      may: JSON.parse(JSON.stringify(goc)),
      ben: cho.ben ?? null,
      kieu: 'khung',
      goc: 34,
      nghieng: 27,
      w: 0,
      h: 0,
      lui: [],
      toi: [],
      hit: null,
      nhac: null,
    }
  let nho = null,
    keo = null,
    hien = null // khung đang thấy trên hình, đi dần tới khung thật
  const chup = () => ({ ...cho, ben: S.ben, may: Object.keys(S.may).length ? S.may : undefined })
  // Đo lại khung, giữ kết quả tới khi có gì đổi
  function Q() {
    const khoa = JSON.stringify([S.may, S.ben])
    if (nho?.khoa !== khoa) nho = { khoa, Q: doChup(anh, chup()) }
    return nho.Q
  }
  // Khung đang có, viết lại thành khung tự kéo
  function khungNay() {
    const q = Q(),
      k = q.khung
    return { cao: k.h / q.mat.km, u: (q.mat.x - k.x) / k.w, v: (q.mat.y - k.y) / k.h }
  }
  // Một nhịp chuyển động: bấm nút thì khung và người chụp lướt tới chỗ mới. Đang kéo thì theo sát ngón tay
  function nhip(ms) {
    const k = khungNay(),
      huong = Q().d.photo.orientation
    if (!hien || keo || hien.huong !== huong || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      hien = { ...k, huong }
      return false
    }
    const t = 1 - Math.exp(-ms / 85)
    let con = false
    for (const n of ['cao', 'u', 'v']) {
      const e = k[n] - hien[n]
      if (abs(e) < 0.0015) hien[n] = k[n]
      else {
        hien[n] += e * t
        con = true
      }
    }
    return con
  }
  const dangDi = () => {
    const k = khungNay()
    return hien && !keo && ['cao', 'u', 'v'].some((n) => abs(hien[n] - k[n]) > 1e-6)
  }
  const chupHien = () =>
    dangDi()
      ? {
          ...chup(),
          may: { ...S.may, co: undefined, zoom: Q().d.photo.zoom, cao: Q().cao, huong: hien.huong, khung: { cao: hien.cao, u: hien.u, v: hien.v } },
        }
      : chup()
  const ghi = () => {
    S.lui.push(JSON.stringify([S.may, S.ben]))
    if (S.lui.length > 60) S.lui.shift()
    S.toi = []
  }
  const dat = (them) => {
    S.may = { ...S.may, ...them }
    for (const k in S.may) if (S.may[k] === undefined) delete S.may[k]
  }
  const gioiHan = () => {
    const q = Q(),
      met = max(anh.h, anh.w / tiLe(q.d.photo)) / q.mat.km
    return [0.36, min(9, met * 1.12)]
  }

  /* ---------- Khung ngắm ---------- */
  const P = (w = S.w, h = S.h) => manHinh(w, h, tiLe(Q().d.photo), w / 390, false, TREN)
  const trongKhung = () => {
    const p = P()
    return { left: p.x, top: p.y, width: p.w, height: p.h }
  }
  function bat(px, py) {
    keo = {
      x0: px,
      y0: py,
      di: 0,
      truoc: JSON.stringify([S.may, S.ben]),
      khung: khungNay(),
      zoom: Q().d.photo.zoom,
      cach: Q().can.m,
      caoIdx: MUC_CAO.indexOf(Q().cao),
    }
    if (S.kieu === 'dung') {
      const c = S.cho,
        gan = (v) => (v ? hypot(v[0] - px, v[1] - py) : 99)
      keo.loai = gan(c?.may) < 32 ? 'may' : gan(c?.nguoi) < 46 || (c && trongNguoi(c, px, py)) ? 'nguoi' : 'nhin'
      keo.g0 = [S.goc, S.nghieng]
      S.nam = keo.loai === 'nhin' ? 'san' : keo.loai
    } else keo.loai = 'khung'
    return keo.loai
  }
  // Chạm vào thân người chụp cũng là nắm người chụp
  const trongNguoi = (c, px, py) => abs(px - c.nguoi[0]) < 26 && py < c.nguoi[1] + 12 && py > c.nguoi[1] - abs(c.cao) * 1.6
  function toi(px, py) {
    if (!keo) return false
    const dx = px - keo.x0,
      dy = py - keo.y0
    keo.di = max(keo.di, hypot(dx, dy))
    if (keo.di < 4) return false
    if (keo.loai === 'khung') {
      const p = P(),
        k = kepKhung({ cao: keo.khung.cao, u: keo.khung.u + dx / p.w, v: keo.khung.v + dy / p.h }, ...gioiHan())
      dat({ khung: k, co: undefined })
      hut(0.02, 0.016)
    } else if (keo.loai === 'nguoi') {
      const [a, b] = keo.met ?? (keo.met = S.cho.met),
        l = a * a + b * b || 1
      datCach(kep(keo.cach + (dx * a + dy * b) / l, 0.7, 9), keo.khung, keo.zoom)
    } else if (keo.loai === 'may') {
      const muc = CAO_MAY[MUC_CAO[keo.caoIdx]] + dy / (keo.cao ??= S.cho.cao)
      const gan = MUC_CAO.reduce((a, c) => (abs(CAO_MAY[c] - muc) < abs(CAO_MAY[a] - muc) ? c : a))
      if (gan !== Q().cao) dat({ cao: gan })
    } else {
      S.goc = kep(keo.g0[0] - dx * 0.35, -70, 70)
      S.nghieng = kep(keo.g0[1] + dy * 0.3, 8, 62)
    }
    return true
  }
  // Hai ngón. (cx, cy): giữa hai ngón lúc mới đặt; k: tỉ lệ, (dx, dy): quãng dời, đều tính từ lúc đó
  let chum0 = null
  function batChum(cx, cy) {
    if (S.kieu !== 'khung') return
    if (!keo) bat(cx, cy)
    keo.di = 99
    chum0 = { cx, cy, khung: khungNay() }
  }
  function chum(k, dx = 0, dy = 0) {
    if (!keo || !chum0) return
    const p = P(),
      f = chum0.khung,
      a = (chum0.cx - p.x) / p.w,
      b = (chum0.cy - p.y) / p.h,
      g = gioiHan(),
      cao = kep(f.cao / k, ...g),
      t = f.cao / cao
    dat({ khung: kepKhung({ cao, u: a + (f.u - a) * t + dx / p.w, v: b + (f.v - b) * t + dy / p.h }, ...g), co: undefined })
    S.hit = null
  }
  // Gần vạch lưới thì hít vào cho dễ canh. eu, ev: tầm hít, phần của khung
  function hut(eu, ev) {
    const k = S.may.khung,
      hit = {}
    for (const f of [1 / 3, 1 / 2, 2 / 3])
      if (abs(k.u - f) < eu) {
        k.u = f
        hit.u = f
      }
    nho = null
    const q = Q(),
      c = canhVach(mocNguoi(q), q.khung)
    if (c && abs(c.lech) < ev) {
      k.v = kep(k.v - c.lech, 0.02, 0.96)
      hit.v = c.vach.f
      hit.ten = c.moc.ten
      hit.id = c.moc.id
    }
    nho = null
    S.hit = Object.keys(hit).length ? hit : null
  }
  function tha() {
    if (!keo) return null
    const k = keo
    keo = null
    S.hit = null
    S.nam = null
    if (k.di < 4) return 'cham'
    if (k.loai === 'khung') chot()
    if (k.loai === 'nguoi') chot(true)
    if (JSON.stringify([S.may, S.ben]) !== k.truoc) {
      S.lui.push(k.truoc)
      S.toi = []
    }
    return 'keo'
  }
  // Thả tay: khung nằm đúng một mốc dạy được bằng lời, và không cắt ngang khớp nào
  function chot(giuNhac) {
    if (!S.may.khung) return
    // Đang ở cột nào gần thì vào đúng cột đó
    const k = S.may.khung,
      cot = [1 / 3, 1 / 2, 2 / 3].find((f) => abs(k.u - f) < 0.034)
    if (cot) k.u = cot
    nho = null
    S.hit = null
    S.nhac = null
    const r = chotKhung(Q(), gioiHan())
    if (r) {
      S.may.khung = { ...k, cao: r.cao, v: r.v }
      if (r.tranh && !giuNhac)
        S.nhac = {
          goi: 'Đã nhích khung để không cắt ngang gối',
          co_chan: 'Đã nhích khung cho đủ bàn chân',
          co: 'Đã nhích khung để không cắt ngang cổ',
        }[r.tranh]
    }
    nho = null
  }
  const bo = () => {
    if (keo) [S.may, S.ben] = JSON.parse(keo.truoc)
    keo = null
    nho = null
    S.hit = null
    S.nam = null
  }

  /* ---------- Lệnh từ nút bấm ---------- */
  const lenh = (f) => {
    ghi()
    S.nhac = null
    f()
    nho = null
  }
  // Đổi cỡ thì giữ cột người dùng đã đặt. Kéo lệch khỏi cột thì lấy cột gần nhất, không quay về cột bấm hôm trước
  const datCo = (co) =>
    lenh(() => {
      if (S.may.khung) {
        const u = S.may.khung.u
        S.ben = u < 5 / 12 ? 'trai' : u > 7 / 12 ? 'phai' : 'giua'
      }
      dat({ co, khung: undefined, zoom: undefined })
    })
  const datBen = (ben) =>
    lenh(() => {
      if (S.may.khung) dat({ khung: { ...S.may.khung, u: COT[ben] } })
      else S.ben = ben
    })
  const datHuong = (huong) =>
    lenh(() => {
      const k = S.may.khung
      dat({ huong })
      if (k) dat({ khung: kepKhung(k, ...gioiHan()) })
    })
  const datZoom = (zoom) => lenh(() => dat({ zoom }))
  const datCao = (cao) => lenh(() => dat({ cao }))
  // Đứng xa gần khác đi mà giữ zoom thì khung to nhỏ theo, mặt vẫn nằm đúng chỗ cũ trong khung
  function datCach(m, k = khungNay(), zoom = Q().d.photo.zoom) {
    const huong = Q().d.photo.orientation
    dat({ khung: kepKhung({ ...k, cao: khungTheo(m, zoom, huong) }, ...gioiHan()), co: undefined, zoom })
  }
  const buoc = (n) => lenh(() => datCach(kep(round(Q().can.m / BUOC + n) * BUOC, 0.7, 9)))
  const veGoc = () =>
    lenh(() => {
      S.may = {}
      S.ben = null
    })
  const doi = (tu, den) => {
    if (!tu.length) return
    den.push(JSON.stringify([S.may, S.ben]))
    ;[S.may, S.ben] = JSON.parse(tu.pop())
    nho = null
    S.nhac = null
  }

  /* ---------- Vẽ ---------- */
  function ve(x, cw, ch, { nhap = false, kieuAo = 'mau' } = {}) {
    const u = cw / S.w
    if (S.kieu === 'dung') {
      const r = veChoDung(x, cw, ch, {
        anh,
        chup: chupHien(),
        goc: S.goc,
        nghieng: S.nghieng,
        kieu: kieuAo,
        chu: true,
        net2: nhap ? 1 : 1.5,
        nhe: nhap,
        u,
        le: [64, 66],
        nam: S.nam === 'san' ? null : (S.nam ?? 'ca_hai'),
      })
      const c = r.cho
      S.cho = { nguoi: c.nguoi.map((v) => v / u), may: c.may.map((v) => v / u), met: c.met.map((v) => v / u), cao: c.cao / u }
      return
    }
    const cho2 = chupHien(),
      q = dangDi() ? doChup(anh, cho2) : Q(),
      k = q.khung,
      p = manHinh(cw, ch, tiLe(q.d.photo), cw / 390, false, TREN),
      V = [k.x, k.y, k.x + k.w, k.y + k.h],
      kv = p.w / k.w,
      c = cho2,
      r = 12 * u
    x.setTransform(1, 0, 0, 1, 0, 0)
    x.globalAlpha = 1
    x.fillStyle = '#0B1119'
    x.fillRect(0, 0, cw, ch)
    x.save()
    x.beginPath()
    x.roundRect(p.x, p.y, p.w, p.h, r)
    x.clip()
    x.translate(p.x, p.y)
    x.imageSmoothingEnabled = true
    x.imageSmoothingQuality = nhap ? 'low' : 'high'
    veCanh(x, anh, V, kv)
    const T = temAnh(anh, { ...c, o: 'ngam' }, kv, [-anh.w * 0.1, -anh.h * 0.1, anh.w * 1.1, anh.h * 1.1], kieuAo, nhap)
    if (T) {
      veDuoi(x, anh, T, c, V, kv)
      const t = datTem(x, anh, T, c, V, kv, T.t)
      x.drawImage(T.t.c, t[0], t[1], t[2], t[3])
    }
    x.translate(-p.x, -p.y)
    // lưới một phần ba, vạch đang hít thì sáng vàng
    for (const f of [1 / 3, 2 / 3])
      for (const doc of [true, false]) {
        const sang = S.hit && (doc ? S.hit.u === f : S.hit.v === f)
        x.beginPath()
        if (doc) {
          x.moveTo(p.x + p.w * f, p.y)
          x.lineTo(p.x + p.w * f, p.y + p.h)
        } else {
          x.moveTo(p.x, p.y + p.h * f)
          x.lineTo(p.x + p.w, p.y + p.h * f)
        }
        x.lineWidth = (sang ? 4 : 1.3) * u
        x.strokeStyle = sang ? M.khung : 'rgba(255,255,255,.72)'
        x.stroke()
      }
    if (S.hit?.u === 0.5) {
      x.fillStyle = 'rgba(255,211,77,.28)'
      x.fillRect(p.x + p.w / 3, p.y, p.w / 3, p.h)
    }
    if (S.hit?.ten && S.hit.id !== 'chan')
      nhan(x, S.hit.ten[0].toUpperCase() + S.hit.ten.slice(1), p.x + 8 * u, p.y + p.h * S.hit.v, u, { neo: 'trai', nen: M.khung, mau: M.muc, co: 13 })
    // đang cắt ngang khớp thì báo ngay ở mép dưới
    const cat = keo && keo.loai === 'khung' ? catDuoi(q) : null
    if (cat?.khop) {
      const y = p.y + p.h - 3 * u
      x.setLineDash([12 * u, 8 * u])
      x.lineWidth = 6 * u
      x.strokeStyle = '#FF3B30'
      x.beginPath()
      x.moveTo(p.x, y)
      x.lineTo(p.x + p.w, y)
      x.stroke()
      x.setLineDash([])
      nhan(x, cat.chu.replace('.', ''), p.x + p.w / 2, y - 22 * u, u, { nen: '#FF3B30', co: 13.5 })
    }
    x.restore()
  }

  /* ---------- Đọc kết quả ---------- */
  // Mấy câu sẽ nói với người chụp, lấy thẳng từ bài chỉ
  function tomTat() {
    const q = Q(),
      b = soanChup(anh, chup()).buoc,
      tim = (l) => b.find((v) => v.loai === l)
    return {
      dung: tim('may').chu,
      xa: q.can.m,
      buoc: q.can.buoc,
      zoom: q.d.photo.zoom,
      canh: ['ti', 'vach', 'chan', 'lech', 'cot', 'nhom']
        .map(tim)
        .filter(Boolean)
        .map((v) => v.chu),
      gan: q.can.gan,
      thieu: q.thieu,
      cat: catBen(q),
      ten: soTen(q),
    }
  }
  const soTen = (q) => ({ canh_rong: 'Cảnh rộng', toan_than: 'Toàn thân', nua_nguoi: 'Nửa người', can_mat: 'Cận mặt' })[q.d.photo.framing]
  return {
    S,
    Q,
    chup,
    ve,
    doCo: (w, h) => {
      S.w = w
      S.h = h
    },
    nhip,
    trongKhung,
    bat,
    toi,
    tha,
    bo,
    batChum,
    chum,
    thaChum: () => (chum0 = null),
    datCo,
    datBen,
    datHuong,
    datZoom,
    datCao,
    buoc,
    veGoc,
    lui: () => doi(S.lui, S.toi),
    tien: () => doi(S.toi, S.lui),
    doiKieu: (k) => {
      S.kieu = k
      S.nhac = null
    },
    tomTat,
    dangKeo: () => keo?.loai ?? null,
    dangChon: () => {
      const q = Q(),
        u = khungNay().u
      return {
        co: q.d.photo.framing,
        huong: q.d.photo.orientation,
        zoom: q.d.photo.zoom,
        cao: q.cao,
        ben: S.may.khung ? cotGan(u) : abs(u - COT[q.ben]) < 0.1 ? q.ben : null,
      }
    },
    daChinh: () => JSON.stringify([S.may, S.ben]) !== JSON.stringify([goc, cho.ben ?? null]) || Object.keys(goc).length > 0,
    ketQua: () => ({ may: Object.keys(S.may).length ? JSON.parse(JSON.stringify(S.may)) : null, ben: S.ben }),
    zoomGoiY: () => zoomHop(khungNay().cao, Q().d.photo.orientation, null),
    cachVoi: (z) => cachTheo(khungNay().cao, z, Q().d.photo.orientation),
  }
}
