import { veTrenAnh, veDang, doChup, vungCaCanh, layDang, daCo, mayCuaAnh, theoId, CHU } from './hinh.js'
import { soanChup, veBuoc, coDongTay } from './chi-dan.js'
import { soanDang } from './chi-dang.js'
import { BO_CUC, benHop } from './bo-cuc.js'
import { THU_VIEN } from './du-lieu.js'
import { CANH, datSan, o as choDung } from './canh.js'
import { DANG } from './dang.js'

const $ = (id) => document.getElementById(id),
  san = $('san'),
  cv = $('ve'),
  nghi = (ms = 0) => new Promise((r) => setTimeout(r, ms)),
  kep = (v, a, b) => Math.max(a, Math.min(b, v))
const S = { canh: 'quan', n: 1, i: 0, h: 'canh', gDang: 0, gDung: 34, kieu: 'mau', luoi: true, chu: true, tuChay: true, ds: {}, anh: {}, biet: {} }
const TEN = { canh_rong: 'Cảnh rộng', toan_than: 'Toàn thân', nua_nguoi: 'Nửa người', can_mat: 'Cận mặt' },
  MAUAO = ['#E27A9C', '#4FA3B8', '#F0B740']
const SANG = {
  trai: 'Nguồn sáng bên trái màn hình',
  phai: 'Nguồn sáng bên phải màn hình',
  truoc: 'Nguồn sáng sau lưng người chụp',
  sau: 'Nguồn sáng sau lưng người mẫu, chạm vào mặt trên màn hình để lấy sáng',
  deu: 'Sáng đều, đứng hướng nào cũng được',
}

/* ---------- Dữ liệu đang mở ---------- */
const anh = () => S.anh[S.canh]
function ds(k = S.canh, n = S.n) {
  const key = k + '|' + n
  if (!S.ds[key]) S.ds[key] = (CANH[k]?.[n] ?? datSan(n, anh().w < anh().h)).map((c, o) => ({ ...c, o }))
  return S.ds[key]
}
const chup = () => ds()[S.i]
async function docAnh(blob) {
  if (window.createImageBitmap)
    try {
      return await createImageBitmap(blob)
    } catch {}
  const m = new Image()
  m.src = URL.createObjectURL(blob)
  await m.decode()
  return m
}
async function taiCanh(k) {
  if (S.anh[k]) return
  let b
  try {
    const r = await fetch(CANH[k].tep)
    if (!r.ok) throw r.status
    b = await docAnh(await r.blob())
  } catch {
    b = new Image()
    b.src = CANH[k].tep
    await b.decode()
  }
  S.anh[k] = { id: k, hinh: b, w: b.naturalWidth ?? b.width, h: b.naturalHeight ?? b.height, focal35: CANH[k].focal35 }
}

/* ---------- Vẽ ---------- */
let cw = 0,
  ch = 0,
  luot = 0,
  tam = null
const ti = () => cw / ch
function doCo() {
  const r = san.getBoundingClientRect(),
    k = Math.min(devicePixelRatio || 1, 3, 1300 / r.width),
    w = Math.round(r.width * k),
    h = Math.round(r.height * k)
  if (w === cw && h === ch) return false
  cw = cv.width = w
  ch = cv.height = h
  return true
}
const chung = () => ({ anh: anh(), kieu: S.kieu })
function ve(nhap = false) {
  if (!anh() || !cw) return
  const x = cv.getContext('2d')
  if (S.h === 'canh') {
    const co = ds().filter((c, i) => i === S.i || S.n > 1 || daCo(c.id, c.lat))
    veTrenAnh(x, cw, ch, { ...chung(), ds: co, chon: co.indexOf(chup()), V: vungCaCanh(anh(), ti()), nhap })
  } else if (T.bai) veBai(nhap)
  cv.setAttribute('aria-label', `${{ canh: 'Chọn chỗ', dang: 'Tạo dáng', chup: 'Cách chụp' }[S.h]}: ${theoId[chup().id].title}`)
}
let henVe = 0
const veSau = () => {
  if (!henVe)
    henVe = requestAnimationFrame(() => {
      henVe = 0
      ve(true)
    })
}
// Dựng dáng còn thiếu, dáng đang chọn trước, vẽ dần từng dáng
async function veDu() {
  const m = ++luot
  $('mach').hidden = true
  ngung()
  const can = [chup(), ...(S.h === 'canh' && S.n === 1 ? ds().filter((c) => c !== chup()) : [])]
  for (const c of can) {
    if (!daCo(c.id, c.lat)) {
      if (c === chup() && $('cho').hidden) ghiMach('Đang vẽ')
      await nghi(16)
      if (m !== luot) return
      layDang(c.id, c.lat)
      if (S.h === 'canh') {
        ve()
        $('cho').hidden = true
        datNam()
      }
    }
  }
  if (m !== luot) return
  if (S.h === 'canh') ve()
  else {
    soanBai()
    T.chay = S.tuChay && !itDong.matches
    chayTu(0)
  }
  $('cho').hidden = true
  datNam()
  mach()
}
const MACH = { canh: 'Kéo người để đổi chỗ', dang: 'Kéo ngang để xoay' },
  ghiMach = (chu) => {
    const o = $('mach')
    o.hidden = !chu
    o.style.opacity = chu ? 1 : 0
    if (chu) o.textContent = chu
  }
const mach = () => ghiMach(!S.biet[S.h] && MACH[S.h]),
  biet = () => {
    S.biet[S.h] = 1
    mach()
  },
  itDong = matchMedia('(prefers-reduced-motion:reduce)')

/* ---------- Trình chạy từng bước, dùng chung cho Tạo dáng và Cách chụp ---------- */
// s: đã chạy bước này mấy giây. chay: hết bước thì tự sang bước sau. giu: đang giữ tay trên hình nên đứng lại
const T = { bai: null, i: 0, s: 0, chay: false, giu: false, raf: 0, moc: 0, yen: false }
const goc = () => (S.h === 'dang' ? S.gDang : S.gDung),
  ngung = () => {
    cancelAnimationFrame(T.raf)
    T.raf = 0
  },
  boBai = () => {
    ngung()
    T.bai = null
    T.chay = false
  },
  buocNay = () => T.bai.buoc[T.i],
  xongBuoc = () => T.s >= buocNay().dai
function soanBai(giuGoc) {
  if (!giuGoc) {
    S.gDang = 0
    S.gDung = 34
  }
  const c = chup()
  T.bai = S.h === 'dang' ? soanDang(c) : soanChup(anh(), c)
  T.i = 0
  T.s = 0
  bangBai()
}
function veBai(nhap) {
  const o = { i: T.i, s: T.s, goc: goc(), kieu: S.kieu, luoi: S.luoi, chu: S.chu, nhap },
    x = cv.getContext('2d')
  if (S.h === 'dang') T.bai.ve(x, cw, ch, o)
  else veBuoc(x, cw, ch, T.bai, o)
}
function chayTu(i) {
  ngung()
  T.i = i
  T.yen = false
  T.moc = performance.now()
  T.s = itDong.matches && !T.chay ? 99 : 0
  ghiBuoc()
  ve()
  if (T.s < 99) nhip()
  else thanh()
}
function nhip() {
  T.raf = requestAnimationFrame(() => {
    const b = buocNay(),
      luc = performance.now()
    if (T.giu || T.khuat || document.hidden) {
      T.moc = luc - T.s * 1000
      return nhip()
    }
    T.s = (luc - T.moc) / 1000
    const yen = xongBuoc()
    let viec = false
    if (!T.yen) ve()
    else if (S.h === 'dang') viec = T.bai.chuan(T.i, { w: cw, h: ch, goc: S.gDang, kieu: S.kieu, u: cw / 390 })
    T.yen = yen
    thanh()
    if (T.chay && T.s * 1000 >= b.ms) {
      if (T.i < T.bai.buoc.length - 1) return chayTu(T.i + 1)
      T.chay = false
      thanh()
      return
    }
    if (T.chay || !yen || viec) nhip()
  })
}
function thanh() {
  const n = T.bai.buoc.length,
    o = $('phat'),
    het = T.i === n - 1 && xongBuoc() && !T.chay,
    kieu = T.chay ? 'dung' : het ? 'lai' : 'chay'
  document
    .querySelectorAll('#tien i')
    .forEach((e, i) => (e.style.transform = `scaleX(${i < T.i ? 1 : i > T.i ? 0 : T.chay ? Math.min(1, (T.s * 1000) / buocNay().ms) : 1})`))
  if (o.dataset.k !== kieu) {
    o.dataset.k = kieu
    o.setAttribute('aria-label', { dung: 'Tạm dừng', lai: 'Xem lại từ đầu', chay: 'Chạy tiếp' }[kieu])
  }
}
const sang = (i) => {
    if (i >= 0 && i < T.bai.buoc.length) chayTu(i)
  },
  dungLai = () => {
    T.chay = false
    if (T.bai) thanh()
  }
function bamPhat() {
  if (!T.bai) return
  if (T.chay) return dungLai()
  const het = T.i === T.bai.buoc.length - 1
  T.chay = true
  chayTu(xongBuoc() ? (het ? 0 : T.i + 1) : T.i)
}

/* ---------- Kéo người trên hình cả cảnh ---------- */
function xoaNam() {
  san.querySelectorAll('.nam').forEach((e) => e.remove())
}
function datNam() {
  if (S.h !== 'canh' || !anh()) return xoaNam()
  const V = vungCaCanh(anh(), ti()),
    k = san.clientWidth / (V[2] - V[0])
  ds().forEach((c, i) => {
    let e = san.querySelector(`.nam[data-i="${i}"]`)
    if (!daCo(c.id, c.lat) && (S.n === 1 || i === S.i)) return e?.remove()
    if (!e) {
      e = document.createElement('button')
      e.className = 'nam'
      e.dataset.i = i
      e.setAttribute('aria-label', `Chỗ ${i + 1}, kéo để đổi chỗ`)
      san.append(e)
      ganKeo(e)
    }
    const nhomKhac = i !== S.i && S.n > 1,
      C = nhomKhac && mayCuaAnh(anh(), c),
      e0 = C && C.may(0, 0, 0),
      w0 = C && C.k0 * 0.3,
      b = C ? [e0[0] - w0, e0[1] - w0 * 0.5, e0[0] + w0, e0[1] + w0 * 0.5] : doChup(anh(), c).bao,
      l = (b[0] - V[0]) * k,
      t = (b[1] - V[1]) * k - (C ? 8 : 34),
      w = Math.max(56, (b[2] - b[0]) * k),
      h = (b[3] - b[1]) * k + (C ? 16 : 40)
    Object.assign(e.style, { left: l + 'px', top: t + 'px', width: w + 'px', height: h + 'px', zIndex: i === S.i ? 5 : 2 + Math.round(c.y * 2) })
  })
}
function ganKeo(e) {
  const tay = new Map()
  let c, goc, di, chonSan
  e.onpointerdown = (v) => {
    const i = +e.dataset.i
    tay.set(v.pointerId, [v.clientX, v.clientY])
    e.setPointerCapture(v.pointerId)
    chonSan = i === S.i
    if (!chonSan) {
      S.i = i
      bang()
      if (daCo(chup().id, chup().lat)) {
        luot++
        ve()
      } else {
        tay.clear()
        veDu()
        return
      }
    }
    c = chup()
    di = 0
    goc = { x: c.x, y: c.y, s: c.s, p: [...tay.values()] }
  }
  e.onpointermove = (v) => {
    if (!tay.has(v.pointerId)) return
    tay.set(v.pointerId, [v.clientX, v.clientY])
    const A = anh(),
      V = vungCaCanh(A, ti()),
      k = (V[2] - V[0]) / san.clientWidth,
      p = [...tay.values()],
      yh = A.chanTroi ?? 0.5
    if (p.length > 1 && goc.p.length > 1) {
      const d = (q) => Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1])
      c.s = kep((goc.s * d(p)) / Math.max(20, d(goc.p)), 0.05, 0.9)
      di = 99
    } else {
      const dx = p[0][0] - goc.p[0][0],
        dy = p[0][1] - goc.p[0][1]
      di = Math.max(di, Math.hypot(dx, dy))
      if (di < 6) return
      c.x = kep(goc.x + (dx * k) / A.w, 0.02, 0.98)
      c.y = kep(goc.y + (dy * k) / A.h, yh + 0.08, 1.12)
      c.s = kep((goc.s * (c.y - yh)) / (goc.y - yh), 0.05, 0.9)
    }
    veSau()
  }
  const tha = (v) => {
    if (!tay.delete(v.pointerId)) return
    if (tay.size) {
      goc = { x: c.x, y: c.y, s: c.s, p: [...tay.values()] }
      return
    }
    if (di >= 6) {
      biet()
      ve()
      datNam()
      bang()
    } else if (chonSan) doiHinh('chup')
    else datNam()
  }
  e.onpointerup = tha
  e.onpointercancel = tha
  e.onkeydown = (v) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[v.key]
    if (!d) return
    v.preventDefault()
    S.i = +e.dataset.i
    const q = chup(),
      yh = anh().chanTroi ?? 0.5,
      y = kep(q.y + d[1] * 0.012, yh + 0.08, 1.12)
    q.s *= (y - yh) / (q.y - yh)
    q.y = y
    q.x = kep(q.x + d[0] * 0.02, 0.02, 0.98)
    ve()
    datNam()
    bang()
  }
}
// Trên hai bài chỉ: kéo ngang để xoay, chạm nửa phải qua bước sau, chạm mép trái về bước trước, giữ tay thì đứng lại
{
  let x0 = null,
    g0 = 0,
    di = 0,
    luc = 0
  const xoay = () => S.h === 'dang' || (S.h === 'chup' && coDongTay(T.bai, T.i)),
    dat = (v) => {
      if (S.h === 'dang') S.gDang = v
      else S.gDung = kep(v, -70, 70)
    }
  san.onpointerdown = (v) => {
    if (S.h === 'canh' || !T.bai || v.target.closest('button')) return
    x0 = v.clientX
    g0 = goc()
    di = 0
    luc = performance.now()
    T.giu = true
    san.setPointerCapture(v.pointerId)
  }
  san.onpointermove = (v) => {
    if (x0 === null) return
    di = Math.max(di, Math.abs(v.clientX - x0))
    if (di < 6 || !xoay()) return
    if (T.chay) dungLai()
    ngung()
    T.s = 99
    dat(g0 + (S.h === 'dang' ? -0.6 : -0.35) * (v.clientX - x0))
    veSau()
  }
  const tha = (v, huy) => {
    if (x0 === null) return
    const dx = v.clientX - x0
    x0 = null
    T.giu = false
    if (di >= 6 && xoay()) {
      biet()
      cancelAnimationFrame(henVe)
      henVe = 0
      ve()
      thanh()
      return
    }
    if (huy) return
    if (di >= 40) return sang(T.i - Math.sign(dx))
    if (di < 10 && performance.now() - luc < 350) {
      const r = san.getBoundingClientRect()
      sang(T.i + (v.clientX - r.left < r.width * 0.33 ? -1 : 1))
    }
  }
  san.onpointerup = (v) => tha(v, false)
  san.onpointercancel = (v) => tha(v, true)
  cv.tabIndex = 0
  cv.onkeydown = (v) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[v.key]
    if (S.h === 'canh' || !T.bai) return
    if (v.key === ' ') {
      v.preventDefault()
      return bamPhat()
    }
    if (!d) return
    v.preventDefault()
    if (v.shiftKey && xoay()) {
      dungLai()
      ngung()
      T.s = 99
      dat(goc() + d * 15)
      ve()
    } else sang(T.i + d)
  }
  $('phat').onclick = bamPhat
}

/* ---------- Bảng chữ theo từng hình ---------- */
const the = (t, o = {}, ...con) => {
  const e = document.createElement(t)
  for (const k in o) k in e && k !== 'list' ? (e[k] = o[k]) : e.setAttribute(k, o[k])
  e.append(...con.filter((c) => c != null))
  return e
}
const nhom = (ten, ds2, dang, doi) => {
  const g = the('div', { className: 'chon', role: 'group', ariaLabel: ten })
  for (const [v, chu] of ds2) {
    const b = the('button', { textContent: chu, onclick: () => doi(v) })
    b.setAttribute('aria-pressed', v === dang)
    g.append(b)
  }
  return g
}
const met = (m) => m.toFixed(1).replace('.', ',')
function bang() {
  const c = chup(),
    d = theoId[c.id],
    o = $('bang'),
    canh = S.h === 'canh'
  $('tenDang').textContent = d.title
  $('tenDang').hidden = !canh
  $('tenDoi').textContent = `Đổi dáng cho chỗ ${S.i + 1}`
  $('phat').hidden = $('tien').hidden = canh
  $('so').hidden = canh && S.n === 1
  $('so').classList.toggle('ngang', S.h === 'chup' && d.photo.orientation === 'ngang')
  const an = (cho, dung) => document.querySelectorAll(cho).forEach((b) => b.setAttribute('aria-pressed', dung(b)))
  an('#so button', (b) => +b.dataset.i === S.i)
  an('#hinh button', (b) => b.dataset.h === S.h)
  an('#soNguoi button', (b) => +b.dataset.n === S.n)
  an('#dai button', (b) => b.dataset.id === c.id)
  an('#canhs [data-c]', (b) => b.dataset.c === S.canh)
  $('nhanAnh').setAttribute('aria-pressed', S.canh === 'rieng')
  $('rieng').hidden = S.canh !== 'rieng'
  if (canh)
    o.replaceChildren(
      the('p', {}, `${TEN[d.photo.framing]}, ${d.photo.orientation === 'doc' ? 'cầm dọc' : 'cầm ngang'}. ${c.vi ?? ''}`),
      the(
        'div',
        { className: 'hang' },
        the('button', {
          className: 'nut',
          textContent: 'Lật người',
          onclick: () => {
            c.lat = !c.lat
            if (c.ben) c.ben = { trai: 'phai', phai: 'trai', giua: 'giua' }[c.ben]
            bang()
            veDu()
          },
        }),
        the('button', { className: 'nut', textContent: 'Nhỏ lại', onclick: () => co(1 / 1.07) }),
        the('button', { className: 'nut', textContent: 'To ra', onclick: () => co(1.07) }),
      ),
    )
}
// Bảng của hai bài chỉ: câu đang nói ở trên, cả bài liệt kê bên dưới, chạm dòng nào thì xem bước đó
const dongNguoi = (b) =>
  (b.dong ?? [b.chu]).map((t, i, L) => {
    const e = the('p', { className: 'to' }, t)
    if (L.length === 1) return e
    const r = the('div', { className: 'ai' }, e)
    r.style.setProperty('--m', S.kieu === 'mau' ? MAUAO[i] : '#B9AEB4')
    return r
  })
function bangBai() {
  const { buoc } = T.bai,
    c = chup(),
    d = theoId[c.id],
    g = d.photo,
    o = $('bang')
  $('tien').replaceChildren(
    ...buoc.map((b, i) => {
      const e = the('button', { onclick: () => sang(i) }, the('i'))
      e.setAttribute('aria-label', `Bước ${i + 1}: ${b.chu ?? b.ten}`)
      return e
    }),
  )
  const cau = the('div', { id: 'cau' })
  cau.setAttribute('aria-live', 'polite')
  o.replaceChildren(cau)
  if (d.safety && DANG[c.id].do.startsWith('lancan')) o.append(the('p', { className: 'bao', textContent: d.safety }))
  if (S.h === 'chup' && T.bai.Q.can.gan) o.append(the('p', { className: 'bao', textContent: 'Đứng quá gần, mặt dễ méo, tăng zoom lên.' }))
  if (S.h === 'chup' && T.bai.Q.thieu)
    o.append(the('p', { className: 'bao', textContent: 'Ảnh cảnh chưa đủ rộng, lùi lại chụp thêm một tấm sẽ canh chuẩn hơn.' }))
  o.append(
    the('h3', { textContent: S.h === 'dang' ? d.title : `Bố cục: ${T.bai.ten.toLowerCase()}` }),
    the(
      'ol',
      { className: 'buoc' },
      ...buoc.map((b, i) => {
        const e = the(
          'button',
          {
            onclick: () => {
              sang(i)
              $('san').scrollIntoView({ block: 'nearest' })
            },
          },
          the('b', { textContent: i ? i : '' }),
          the('span', {}, b.ten ? the('strong', { textContent: b.ten + ' ' }) : null, (b.dong ?? [b.chu]).join('. ')),
        )
        if (!i) e.className = 'sai'
        return the('li', {}, e)
      }),
    ),
  )
  if (S.h === 'chup') {
    const dl = the('dl', {}),
      muc = (a, b) => b && dl.append(the('dt', { textContent: a }), the('dd', { textContent: b }))
    muc('Đứng', c.chup && c.chup.replace(/^Đứng /, '').replace(/^./, (k) => k.toUpperCase()))
    muc('Sáng', c.sang ? SANG[c.sang] : g.light)
    muc('Dọn', T.bai.buoc.some((b) => b.loai === 'don') ? null : g.clean.replace(/^Dọn (.)/, (_, k) => k.toUpperCase()))
    o.append(dl)
    if (S.n === 1)
      o.append(
        the(
          'div',
          { className: 'doi' },
          the('span', { textContent: 'Đặt người ở' }),
          nhom(
            'Vị trí người trong khung',
            [
              ['trai', 'Trái'],
              ['giua', 'Giữa'],
              ['phai', 'Phải'],
            ],
            c.ben ?? benHop(d, c),
            (v) => {
              c.ben = v
              soanBai(true)
              T.chay = false
              chayTu(T.bai.buoc.findIndex((b) => b.loai === 'cot' || b.loai === 'lech'))
            },
          ),
        ),
      )
    o.append(the('p', { className: 'nho', textContent: 'Máy chưa hiện lưới? Vào Cài đặt, mục Camera, bật Lưới và thước cân bằng.' }))
  }
}
function ghiBuoc() {
  const b = buocNay()
  $('cau').replaceChildren(
    ...dongNguoi(b),
    ...(b.phu ? [the('p', { className: 'phu', textContent: b.phu })] : b.ten ? [the('p', { className: 'phu', textContent: b.ten })] : []),
  )
  document
    .querySelectorAll('.buoc button')
    .forEach((e, i) => (i === T.i ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current')))
  document
    .querySelectorAll('#tien button')
    .forEach((e, i) => (i === T.i ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current')))
}
function co(k) {
  const c = chup()
  c.s = kep(c.s * k, 0.05, 0.9)
  ve()
  datNam()
}
async function doiHinh(h) {
  if (h === S.h) return
  boBai()
  S.h = h
  if (h !== 'canh') $('bang').replaceChildren()
  bang()
  xoaNam()
  await veDu()
}
async function mo() {
  boBai()
  bang()
  xoaNam()
  await veDu()
}

/* ---------- Dải đổi dáng ---------- */
let luotDai = 0
async function dai() {
  const m = ++luotDai,
    o = $('dai')
  o.replaceChildren()
  const L = THU_VIEN.filter((d) => d.people === S.n),
    nut = L.map((d) => {
      const b = the(
        'button',
        {
          onclick: () => {
            const c = chup()
            if (c.id === d.id) return
            Object.assign(c, { id: d.id, ben: null, cho: null, vi: null, chup: null })
            mo()
          },
        },
        the('canvas', { width: 184, height: 244 }),
      )
      b.dataset.id = d.id
      b.setAttribute('aria-label', d.title)
      b.title = d.title
      return b
    })
  o.append(...nut)
  bang()
  for (let i = 0; i < L.length; i++) {
    await nghi(30)
    while (!$('cho').hidden) await nghi(80)
    if (m !== luotDai) return
    veDang(nut[i].firstChild.getContext('2d'), 184, 244, { id: L[i].id, tho: 1.8, nen: false, net2: 2, le: [0.07, 0.06], u: 0.8 })
  }
}

// Dải bố cục: mỗi thẻ một cặp sai và đúng, chạm vào thì xem bài chỉ của bố cục đó
const TT = Object.keys(BO_CUC)
function daiBoCuc() {
  const nut = TT.map((k) =>
    the(
      'button',
      { onclick: () => moBoCuc(k) },
      the('span', { className: 'cap' }, the('canvas', { width: 234, height: 312 }), the('canvas', { width: 234, height: 312 })),
      the('b', { textContent: BO_CUC[k].ten }),
    ),
  )
  $('boCuc').append(...nut)
  let dang = false
  const xem = new IntersectionObserver(
    async (e) => {
      if (dang || !e.some((q) => q.isIntersecting)) return
      dang = true
      xem.disconnect()
      for (let i = 0; i < TT.length; i++) {
        await nghi(40)
        const [id, k, X, D] = BO_CUC[TT[i]].mau
        await taiCanh(k)
        while (T.chay && innerWidth >= 900) await nghi(300)
        const bai = soanChup(S.anh[k], choDung(X, D, id)),
          [a, b] = nut[i].querySelectorAll('canvas')
        veThe(a, bai, 0)
        await nghi(20)
        veThe(b, bai, bai.buoc.length - 1)
      }
    },
    { rootMargin: '120px' },
  )
  xem.observe($('boCuc'))
}
const veThe = (o, bai, i) => veBuoc(o.getContext('2d'), o.width, o.height, bai, { i, chu: false, gon: true })
async function moBoCuc(k) {
  const [id, canh, X, D] = BO_CUC[k].mau,
    n = theoId[id].people,
    doiNguoi = n !== S.n
  S.n = n
  S.i = 0
  S.h = 'chup'
  scrollTo({ top: 0, behavior: itDong.matches ? 'auto' : 'smooth' })
  if (S.canh === 'rieng') Object.assign(chup(), { id, ben: null, cho: null, vi: null, chup: null })
  else {
    S.canh = canh
    if (!anh()) {
      cho('Đang mở cảnh')
      await taiCanh(canh)
    }
    S.ds[canh + '|' + n] = [{ ...choDung(X, D, id), o: 0 }, ...ds().slice(1)]
  }
  $('bang').replaceChildren()
  mo()
  if (doiNguoi) dai()
}

/* ---------- Ảnh của mình ---------- */
// Tiêu cự quy đổi nằm trong EXIF của ảnh JPEG
function tieuCu(b) {
  try {
    const v = new DataView(b)
    if (v.getUint16(0) !== 0xffd8) return null
    let o = 2
    while (o + 12 < v.byteLength) {
      const m = v.getUint16(o),
        n = v.getUint16(o + 2)
      if (m === 0xffe1 && v.getUint32(o + 4) === 0x45786966) {
        const t = o + 10,
          le = v.getUint16(t) === 0x4949,
          u = (p) => v.getUint16(t + p, le),
          U = (p) => v.getUint32(t + p, le),
          tim = (d, tag) => {
            for (let i = 0, k = u(d); i < k; i++) if (u(d + 2 + i * 12) === tag) return d + 2 + i * 12
            return 0
          },
          e = tim(U(4), 0x8769),
          f = e && tim(U(e + 8), 0xa405)
        return f ? u(f + 8) : null
      }
      if (m >> 8 !== 0xff) return null
      o += 2 + n
    }
  } catch {}
  return null
}
let dem = 0
$('tep').onchange = async (e) => {
  const f = e.target.files[0]
  e.target.value = ''
  if (!f) return
  cho('Đang mở ảnh')
  try {
    const f35 = tieuCu(await f.slice(0, 262144).arrayBuffer()),
      b = await docAnh(f),
      k = Math.min(1, 2400 / Math.max(b.width, b.height)),
      c = the('canvas', { width: Math.round(b.width * k), height: Math.round(b.height * k) })
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height)
    b.close?.()
    S.anh.rieng = { id: 'rieng' + ++dem, hinh: c, w: c.width, h: c.height, focal35: f35 >= 10 && f35 <= 200 ? f35 : 26 }
    for (const n of [1, 2, 3]) delete S.ds['rieng|' + n]
    const nho = the('canvas', { width: 320, height: 320 }),
      q = Math.max(320 / c.width, 320 / c.height)
    nho.getContext('2d').drawImage(c, (320 - c.width * q) / 2, (320 - c.height * q) / 2, c.width * q, c.height * q)
    $('nhanAnh').style.backgroundImage = `url(${nho.toDataURL('image/jpeg', 0.8)})`
    $('nhanAnh').classList.add('co')
    $('chuAnh').removeAttribute('style')
    $('chuAnh').textContent = 'Đổi ảnh khác'
    S.canh = 'rieng'
    S.i = 0
    S.h = 'canh'
    ghiAI()
    scrollTo({ top: 0, behavior: itDong.matches ? 'auto' : 'smooth' })
    await mo()
  } catch (err) {
    console.error(err)
    $('cho').hidden = true
    S.canh = S.anh.rieng ? S.canh : 'quan'
    $('mach').textContent = 'Không mở được ảnh này, thử ảnh JPEG hoặc PNG'
    $('mach').hidden = false
    $('mach').style.opacity = 1
  }
}
function cho(chu, dung) {
  $('choChu').textContent = chu
  $('cho').hidden = false
  $('dung').hidden = !dung
}

/* ---------- Nhờ AI chọn chỗ (bản mẫu dùng Claude, app thật dùng Gemini) ---------- */
let hoi = null,
  dangHoi = null
const ghiAI = (t) => {
  $('ghiAI').textContent =
    t ??
    (hoi
      ? 'Hoặc tự kéo người tới chỗ muốn đứng. Bấm nhờ AI thì ảnh được gửi cho Claude, nên dùng ảnh không có mặt người.'
      : 'Kéo người trên hình tới chỗ muốn đứng, cỡ người tự đổi theo xa gần.')
}
;(async () => {
  try {
    const s = await window.claude?.use?.('sample')
    if (s && (await s.limits())?.images) hoi = s
  } catch {}
  $('nhoAI').hidden = !hoi
  ghiAI()
})()
const cauLenh = (
  n,
) => `Bạn là nhiếp ảnh gia chân dung, đang chỉ cho người không chuyên chụp ảnh bằng điện thoại. Ảnh kèm theo là ảnh tổng quát của một chỗ. Chọn 3 chỗ chụp đẹp nhất trong đó cho ${n} người mẫu. Chỉ nói về thứ nhìn thấy được trong ảnh, viết tiếng Việt tự nhiên.

Danh sách dáng, chỉ được chọn trong danh sách này:
${JSON.stringify(THU_VIEN.filter((d) => d.people === n).map((d) => ({ id: d.id, ten: d.title, tu_the: d.posture, khung: d.photo.framing, can_do: d.props, noi: d.scenes })))}

Trả về đúng một đối tượng JSON:
{"shots":[{"pose_id":"...","box_2d":[ymin,xmin,ymax,xmax],"light":"trai|phai|truoc|sau|deu","stand":"...","camera":"...","why":"...","clean":[{"label":"...","box_2d":[ymin,xmin,ymax,xmax]}]}],"warning":""}

- shots có đúng 3 phần tử, ba dáng có ba khung khác nhau: toan_than, nua_nguoi, can_mat. Đồ vật trong cảnh phải khớp với can_do của dáng. Ba chỗ cách xa nhau, không đè lên nhau.
- box_2d dùng số nguyên từ 0 đến 1000 theo ảnh, là khung bao cả người từ đỉnh đầu tới bàn chân như thể người mẫu đang ở đó, kể cả khi khung là nửa người hay cận mặt. Nhiều người thì bao cả nhóm.
- Cỡ người phải đúng với cảnh. Đo theo đồ vật ở gần: mặt ghế cao khoảng 45 cm, mặt bàn 75 cm, cửa ra vào 2 m. Người đứng cao 1,6 m, người ngồi ghế tính từ sàn tới đỉnh đầu 1,25 m, người ngồi bệt 0,9 m. Bàn chân chạm mặt sàn đúng chỗ đứng.
- light: nguồn sáng chính ở phía nào theo ảnh; truoc là sau lưng người chụp, sau là sau lưng người mẫu.
- stand: chỉ chỗ cho người mẫu, tối đa 60 ký tự, lấy đồ vật làm mốc, không dùng chữ trái, phải.
- camera: người chụp đứng đâu, tối đa 60 ký tự, lấy đồ vật làm mốc.
- why: vì sao chỗ này đẹp, tối đa 90 ký tự.
- clean: tối đa 2 đồ vật gần người mẫu nên dọn, không có thì [].
- Không đặt người ở lòng đường, mép nước, mép mái, đường ray, trên lan can. Không đặt người xuyên qua đồ vật.
- warning: để trống, hoặc ghi lý do nếu ảnh quá tối, quá mờ hay không có chỗ chụp hợp lý.`
// Đổi khung bao AI trả về thành chỗ đứng và cỡ người, dò tới khi hình 3D vừa khít khung bao
function tuHop(A, c, b) {
  const D = layDang(c.id),
    L = D.nguoi.flatMap((n) => n.L)
  c.s = kep((b[2] - b[0]) / 1000 / D.hop[4], 0.05, 0.9)
  c.y = b[2] / 1000
  c.x = (b[1] + b[3]) / 2000
  for (let k = 0; k < 5; k++) {
    const { may } = mayCuaAnh(A, c)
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
    c.s = kep((c.s * ((b[2] - b[0]) / 1000) * A.h) / (y1 - y0), 0.05, 0.9)
    c.y += b[2] / 1000 - y1 / A.h
    c.x += (b[1] + b[3]) / 2000 - (x0 + x1) / 2 / A.w
  }
  return c
}
const hopDung = (b) => Array.isArray(b) && b.length === 4 && b.every((v) => Number.isFinite(+v)) && +b[2] - +b[0] > 40 && +b[3] > +b[1],
  chuNgan = (t, n) => (typeof t === 'string' && t.trim() ? t.trim().slice(0, n) : null)
$('nhoAI').onclick = async () => {
  const A = anh(),
    n = S.n
  dangHoi = new AbortController()
  S.h = 'canh'
  boBai()
  bang()
  xoaNam()
  cho('AI đang xem cảnh, có thể mất một hai phút', true)
  $('nhoAI').disabled = true
  scrollTo({ top: 0, behavior: itDong.matches ? 'auto' : 'smooth' })
  try {
    const k = Math.min(1, 1280 / Math.max(A.w, A.h)),
      c = the('canvas', { width: Math.round(A.w * k), height: Math.round(A.h * k) })
    c.getContext('2d').drawImage(A.hinh, 0, 0, c.width, c.height)
    const tep = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88)),
      kq = await hoi.json(cauLenh(n), { images: [tep], cache: false, signal: dangHoi.signal })
    const du = datSan(n, A.w < A.h),
      ra = (Array.isArray(kq?.shots) ? kq.shots : []).slice(0, 3).map((s, i) => {
        const d = theoId[s?.pose_id],
          b = hopDung(s?.box_2d) ? s.box_2d.map((v) => kep(+v, -200, 1300)) : null
        if (!b) return null
        return tuHop(
          A,
          {
            ...du[i],
            id: d?.people === n ? d.id : du[i].id,
            ben: null,
            lat: false,
            sang: SANG[s.light] ? s.light : 'deu',
            cho: chuNgan(s.stand, 80),
            chup: chuNgan(s.camera, 80),
            vi: chuNgan(s.why, 120),
            don: (Array.isArray(s.clean) ? s.clean : [])
              .filter((q) => hopDung(q?.box_2d) || (Array.isArray(q?.box_2d) && q.box_2d.length === 4))
              .slice(0, 2)
              .map((q) => ({ ten: chuNgan(q.label, 24) ?? 'đồ này', hop: q.box_2d.map(Number) })),
          },
          b,
        )
      })
    if (ra.filter(Boolean).length < 3) throw { code: 'invalid_json' }
    S.ds['rieng|' + n] = ra.map((q, o) => ({ ...q, o }))
    S.i = 0
    ghiAI(chuNgan(kq.warning, 160) ?? 'AI đã đặt 3 chỗ. Chỗ nào chưa đúng thì kéo lại, mọi số tính theo chỗ mới.')
    S.biet.canh = 0
    await mo()
  } catch (e) {
    $('cho').hidden = true
    if (e?.code !== 'cancelled') {
      if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'images_unavailable'].includes(e?.code)) {
        hoi = null
        $('nhoAI').hidden = true
        ghiAI('Chưa được phép dùng AI ở đây. Kéo người trên hình tới chỗ muốn đứng.')
      } else {
        console.error(e)
        ghiAI(
          e?.code === 'rate_limited'
            ? 'Đang hết lượt hỏi AI, lát nữa bấm lại. Trong lúc chờ, tự kéo người cũng được.'
            : 'AI trả lời chưa dùng được, bấm lại lần nữa.',
        )
      }
    }
    datNam()
  } finally {
    $('nhoAI').disabled = false
    $('dung').hidden = true
    dangHoi = null
  }
}
$('dung').onclick = () => dangHoi?.abort()

/* ---------- Nút chung và duyệt mẫu ---------- */
document.querySelectorAll('#hinh button').forEach((b) => (b.onclick = () => doiHinh(b.dataset.h)))
document.querySelectorAll('#so button').forEach((b) => {
  b.onpointerdown = (e) => e.stopPropagation()
  b.onclick = () => {
    S.i = +b.dataset.i
    mo()
  }
})
document.querySelectorAll('#soNguoi button').forEach(
  (b) =>
    (b.onclick = () => {
      if (S.n === +b.dataset.n) return
      S.n = +b.dataset.n
      S.i = 0
      mo()
      dai()
    }),
)
document.querySelectorAll('#canhs [data-c]').forEach(
  (b) =>
    (b.onclick = async () => {
      S.canh = b.dataset.c
      S.i = 0
      if (S.h !== 'canh') S.h = 'canh'
      bang()
      if (!anh()) cho('Đang mở cảnh')
      scrollTo({ top: 0, behavior: itDong.matches ? 'auto' : 'smooth' })
      await taiCanh(S.canh)
      mo()
    }),
)
$('nhanAnh').addEventListener('click', (e) => {
  if (S.anh.rieng && S.canh !== 'rieng') {
    e.preventDefault()
    S.canh = 'rieng'
    S.i = 0
    S.h = 'canh'
    scrollTo({ top: 0, behavior: itDong.matches ? 'auto' : 'smooth' })
    mo()
  }
})
const kieuNut = () =>
  document
    .querySelectorAll('[data-k]')
    .forEach((g) =>
      g
        .querySelectorAll('button')
        .forEach((b) => b.setAttribute('aria-pressed', g.dataset.k === 'kieu' ? S.kieu === b.dataset.v : S[g.dataset.k] === !!b.dataset.v)),
    )
document.querySelectorAll('[data-k] button').forEach(
  (b) =>
    (b.onclick = () => {
      const k = b.parentNode.dataset.k
      S[k] = k === 'kieu' ? b.dataset.v : !!b.dataset.v
      kieuNut()
      if (k === 'tuChay') {
        if (!S.tuChay) dungLai()
      } else {
        ve()
        if (T.bai) ghiBuoc()
      }
    }),
)
$('chep').onclick = async () => {
  const t = `DUYỆT MẪU HÌNH GỢI Ý\nNgười mẫu: ${S.kieu === 'mau' ? 'có màu' : 'trắng'}\nLưới một phần ba: ${S.luoi ? 'có' : 'không'}\nChữ trên hình: ${S.chu ? 'có' : 'không'}\nTự chạy từng bước: ${S.tuChay ? 'có' : 'không'}\nCần sửa: ${$('gopY').value.trim() || 'không'}`
  $('banChep').value = t
  try {
    await navigator.clipboard.writeText(t)
    $('chep').textContent = 'Đã chép, dán vào khung chat'
  } catch {
    $('banChep').hidden = false
    $('banChep').focus()
    $('banChep').select()
    $('chep').textContent = 'Giữ vào khung dưới để chép'
  }
  setTimeout(() => ($('chep').textContent = 'Chép phần duyệt'), 4000)
}

/* ---------- Mở trang ---------- */
const hot = window.claude?.hot
hot?.snapshot?.(() => ({
  canh: S.canh === 'rieng' ? 'quan' : S.canh,
  n: S.n,
  i: S.i,
  h: S.h,
  kieu: S.kieu,
  luoi: S.luoi,
  chu: S.chu,
  tuChay: S.tuChay,
  gopY: $('gopY').value,
}))
async function batDau(d = {}) {
  d ??= {}
  for (const k of ['canh', 'n', 'i', 'h', 'kieu', 'luoi', 'chu', 'tuChay']) if (d[k] !== undefined) S[k] = d[k]
  if (!['canh', 'dang', 'chup'].includes(S.h)) S.h = 'canh'
  if (d.gopY) $('gopY').value = d.gopY
  kieuNut()
  bang()
  await Promise.race([Promise.all([document.fonts?.load(`600 14px ${CHU}`), document.fonts?.load(`700 16px ${CHU}`)]).catch(() => {}), nghi(1500)])
  await taiCanh(S.canh)
  doCo()
  await mo()
  dai()
  daiBoCuc()
  taiCanh(S.canh === 'quan' ? 'pho' : 'quan').catch(() => {})
  new ResizeObserver(() => {
    if (doCo()) {
      ve()
      datNam()
    }
  }).observe(san)
  document.fonts?.ready.then(() => ve())
  new IntersectionObserver(
    (e) => {
      T.khuat = !e[0].isIntersecting
    },
    { threshold: 0.15 },
  ).observe(san)
}
const moTrang = (d) =>
  batDau(d).catch((e) => {
    console.error(e)
    $('choChu').textContent = 'Không mở được cảnh mẫu, tải lại trang giúp nhé'
    $('cho').querySelector('i').hidden = true
  })
hot?.ready ? hot.ready(moTrang) : moTrang(hot?.data)
