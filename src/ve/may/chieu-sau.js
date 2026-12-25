// Chiều sâu và ánh nắng. Mỗi chỗ chụp dùng nhiều nhất một cách tạo chiều sâu, do AI chọn khi thấy đúng vật đó trong ảnh.
// chup.sau: { loai, ten, hop }. ten: tên vật, ví dụ "cổng vòm". hop: [ymin, xmin, ymax, xmax], 0..1000 theo ảnh.
// chup.nang: 'gat' nắng gắt chiếu xiên, 'dinh' nắng trên đỉnh đầu, 'mem' sáng mềm, 'toi' chỗ tối. Bỏ trống: chưa biết.
// Các hình ở đây vẽ trên chính ảnh cảnh của người dùng, nên nền phóng to, nền mờ, bóng nước là vẽ gần đúng để biết đích đến.
import { tiLe, ZOOM_MM, caoCamBien } from './tinh-khung.js'
const { max, min, abs, round, ceil, hypot } = Math
const kep = (v, a, b) => max(a, min(b, v)),
  Hoa = (t) => t.charAt(0).toUpperCase() + t.slice(1),
  giay = (w, h) => {
    const c = document.createElement('canvas')
    c.width = max(1, ceil(w))
    c.height = max(1, ceil(h))
    return c
  }

/* ---------- Lời chỉ ---------- */
// dung: điều đừng làm, thay cho điều đừng làm của bố cục. may: cách cầm máy. rieng: khung ngắm do cách này quyết, bỏ bước canh chân mày.
// ha: hình trong máy vẽ đúng theo độ cao đặt máy, đường chân trời hạ theo. tam: máy cao mấy mét, khi khác với tên độ cao
export const CACH = {
  tach_nen: {
    nhan: 'Tách khỏi nền',
    dung: (t) => ['satnen', `Đừng đứng dính vào ${t}`, 'Bóng in ngay sau lưng, người với nền thành một mặt phẳng.'],
    sau: () => ['Đưa người mẫu ra trước ba bước', 'Rồi chuyển qua Chân dung. Nền có lùi xa thì mới mờ đẹp như hình này.'],
  },
  tien_canh: {
    nhan: 'Tiền cảnh che góc',
    sau: (t, g) => [`Đưa máy sát ${t}`, `Cho ${t} che góc ${g}, chừng một phần tư khung. Chạm vào mặt để lấy nét.`],
  },
  duong_dan: {
    nhan: 'Đường dẫn vào người',
    rieng: true,
    cao: 'ngang_hong',
    ha: true,
    dung: (t) => ['che', `Đừng chụp sát, mất ${t}`, 'Không còn đường thì mắt không được dẫn tới người.'],
    may: ['hạ máy ngang hông', 'Máy thấp thì thấy nhiều mặt đường hơn.', 'Ngang hông'],
    sau: (t) => [`Để ${t} chạy tới chân người`, 'Chừa mặt đường phía trước chừng một phần năm khung.'],
  },
  khung_trong_khung: {
    nhan: 'Khung trong khung',
    rieng: true,
    cao: 'ngang_nguc',
    dung: (t) => ['che', `Đừng đứng sát, mất ${t}`, 'Cắt mất viền thì không còn cái khung nào.'],
    may: ['cầm máy ngang ngực', 'Giữ máy thẳng cho hai bên khỏi nghiêng.', 'Ngang ngực'],
    sau: (t) => [`Canh cho thấy trọn ${t}`, 'Thiếu mép nào thì lùi thêm nửa bước. Người đứng ngay giữa, qua khỏi nó một hai bước.'],
  },
  nen_xa: {
    nhan: 'Kéo nền lại gần',
    ha: true,
    dung: (t) => ['nennho', 'Đừng đứng gần rồi để 1x', `${Hoa(t)} phía sau nhỏ xíu, không ai để ý.`],
    zoom: (t) => `Lùi xa rồi mới zoom thì ${t} to lên, người vẫn vậy.`,
    sau: (t, g) => [
      g ? `Canh ${t} vào khoảng trống bên ${g}` : `Canh ${t} ngay sau lưng người`,
      g ? 'Nhích sang ngang tới khi đầu người không che nó.' : 'Nhích sang ngang tới khi hai bên đều nhau.',
    ],
  },
  phan_chieu: {
    nhan: 'Soi bóng nước',
    rieng: true,
    cao: 'ngang_goi',
    ha: true,
    tam: 0.3,
    dung: () => ['cao', 'Đừng đứng thẳng chụp xuống', 'Từ trên cao chỉ thấy mặt nước, không thấy bóng.'],
    may: ['ngồi xuống, đưa máy sát mặt nước', 'Lật ngược máy cho ống kính nằm dưới thì càng sát.', 'Sát mặt nước'],
    sau: (t) => [`Để mép ${t} nằm giữa khung`, 'Nửa trên là cảnh, nửa dưới là bóng. Nước động thì đợi cho lặng.'],
  },
}
/**
 * Vật ở xa mà cao: nhà thờ, tòa nhà, ngọn tháp đứng gần. Lùi xa rồi zoom thì đỉnh của nó ra khỏi khung, nên dạy cách khác:
 * để 1x, ngồi xuống, ngửa máy cho thấy trọn nó phía trên người
 */
export const NEN_CAO = {
  nhan: 'Lấy trọn phía sau',
  ha: true,
  cao: 'ngang_goi',
  dung: (t) => ['matdinh', `Đừng cắt mất đỉnh ${t}`, 'Thiếu đỉnh thì không ai nhận ra đó là đâu.'],
  may: ['ngồi xuống, để máy ngang gối', 'Máy thấp thì vừa lấy được đỉnh, vừa thấy chân dài.', 'Ngang gối'],
  sau: (t, g) => [`Canh cho thấy trọn ${t}`, `Chừa một chút trời trên đỉnh. ${g ? `Nhích sang ngang cho nó nằm ở khoảng trống bên ${g}.` : 'Thiếu thì lùi thêm nửa bước.'}`],
}
/** Bước lấy sáng, chỉ có khi nắng ở chỗ khó */
export const buocSang = (c) =>
  c.nang === 'toi'
    ? { loai: 'sang', kieu: 'toi', chu: 'Tì khuỷu tay vào người, giữ máy thật yên', phu: 'Chỗ tối máy chụp lâu hơn. Đợi vòng đếm chạy hết rồi mới hạ máy.' }
    : c.sang === 'sau'
      ? { loai: 'sang', kieu: 'nguoc', chu: 'Chạm giữ vào mặt, kéo mặt trời lên', phu: 'Đang ngược sáng nên mặt tối. Kéo tới khi thấy rõ mắt thì dừng.' }
      : null
/** Câu nói thêm với người mẫu về nắng */
export const loiNang = (c) =>
  c.nang === 'dinh'
    ? 'Lùi vào bóng râm, hoặc ngửa mặt lên đón nắng'
    : c.nang !== 'gat'
      ? null
      : c.sang === 'trai' || c.sang === 'phai'
        ? 'Xoay mặt về phía nắng tới khi hai má đều sáng'
        : c.sang === 'truoc'
          ? 'Nắng chói thì nhắm mắt, nghe đếm tới ba rồi mở'
          : null

/* ---------- Đo ---------- */
// Vật có còn nằm đúng phía so với người không, vì người dùng kéo người đi được, kéo về thì dùng lại được. Càng xuống dưới ảnh càng gần máy
const trongVat = ([, trai, , phai], x, le) => x > trai + (phai - trai) * le && x < phai - (phai - trai) * le,
  conDung = {
    tien_canh: ([tren, , duoi], chan) => tren < 20 || duoi > chan, // vật ở gần máy hơn người, hoặc treo từ trên xuống
    duong_dan: (h, chan, x) => h[2] > chan + 10 && trongVat(h, x, -0.05), // đứng trên đường, còn thấy đường trước chân
    khung_trong_khung: (h, chan, x) => h[2] > chan - 15 && trongVat(h, x, 0.12), // ở phía sau khung, trong lòng khung
    nen_xa: ([, , duoi], chan) => duoi < chan, // vật ở xa hơn người
    phan_chieu: (h, chan, x) => h[2] > chan + 30 && trongVat(h, x, -0.05), // nước nằm trước chân
  }
/** Đổi khung vật từ 0..1000 sang điểm ảnh, bỏ cách không hợp với dáng, với chỗ đang đứng */
export function laySau(anh, chup, d) {
  const s = chup.sau
  if (!s || !CACH[s.loai] || d.photo.orientation === 'ngang') return null
  if (s.loai === 'tach_nen' && d.posture === 'tua') return null
  if (CACH[s.loai].rieng && (d.posture === 'ngoi_thap' || d.people > 2)) return null
  if (!s.hop && s.loai !== 'tach_nen') return null
  if (s.hop && conDung[s.loai] && !conDung[s.loai](s.hop, chup.y * 1000, chup.x * 1000)) return null
  const h = s.hop
  return { loai: s.loai, ten: s.ten, K: CACH[s.loai], hop: h ? [(h[1] * anh.w) / 1000, (h[0] * anh.h) / 1000, (h[3] * anh.w) / 1000, (h[2] * anh.h) / 1000] : null }
}
// Che góc bằng vật ở gần thì máy phải đứng phía sau vật đó: cách người ít nhất bao nhiêu mét. C: máy của tấm tổng quát
export function cachTienCanh(S, anh, C) {
  const yh = (anh.chanTroi ?? 0.5) * anh.h,
    y = S.hop[3] - yh,
    chan = y > 0.04 * anh.h ? min(C.D, (C.cao0 * C.f) / y) : C.D / 2, // cành lá treo trên cao, không biết cách bao xa: coi như ở giữa máy và người
    vat = S.hop[3] > anh.h * 0.985 ? min(chan, 2.1) : chan // gốc vật nằm ngoài ảnh thì nó còn gần máy hơn mép dưới của ảnh
  return max(0.6, C.D - vat + 0.35)
}
// Zoom hợp với cách này. Phải lùi quá xa chỗ đã chụp tấm tổng quát thì bớt một nấc, vì sau lưng có khi không còn chỗ
export function zoomSau(S, d, khungM, cachCu, tuChon, itNhat = 0) {
  if (tuChon) return tuChon
  if (S.K.rieng) return '1x'
  const xa = (z) => (khungM * ZOOM_MM[z]) / caoCamBien(true, tiLe(d.photo)),
    muon = S.loai === 'nen_xa' ? ['3x', '2x'] : ['2x']
  if (itNhat && xa('2x') < itNhat * 0.8) return '3x'
  for (const z of muon) if (xa(z) <= cachCu + (z === '3x' ? 5.5 : 2.6)) return z
  return S.loai === 'nen_xa' ? '2x' : d.photo.zoom
}
// Khung ngắm của ba cách tự quyết khung. b: hộp bao người, m: chân mày, a: rộng / cao
export function khungSau(S, { b, m, a, ha }) {
  const cao = b[3] - b[1]
  let w, h, y
  if (S.loai === 'khung_trong_khung') {
    const [x0, y0, x1, y1] = S.hop,
      hv = y1 - y0,
      tren = min(y0 - 0.035 * hv, b[1] - 0.1 * cao),
      duoi = max(y1 + 0.03 * hv, b[3] + 0.04 * hv)
    w = 2.1 * max(m.x - x0, x1 - m.x, (b[2] - b[0]) / 2)
    h = w / a
    if (h < duoi - tren) {
      h = duoi - tren
      w = h * a
    }
    y = tren - (h - (duoi - tren)) * 0.4
  } else if (S.loai === 'duong_dan') {
    h = max(cao / 0.47, (b[2] - b[0]) / 0.8 / a)
    y = b[3] - 0.79 * h
  } else {
    const nuoc = mepNuoc(S, { bao: b, ha })
    h = 2 * max((nuoc - b[1]) * 1.2, ((b[2] - b[0]) / 0.84 / a) * 0.5)
    y = nuoc - h / 2
  }
  return { x: m.x - (h * a) / 2, y, w: h * a, h }
}
/** Đường chạy về phía xa thì chụm lại ở giữa ảnh, trừ khi cả con đường nằm hẳn một bên. hop: [trái, trên, phải, dưới] */
export const diemTu = ([x0, , x1], rong) => kep(rong / 2, x0 + 0.1 * (x1 - x0), x1 - 0.1 * (x1 - x0))
/** Mép nước: dưới đường này là bóng. Máy hạ xuống sát nước thì khoảng sàn từ chân người tới mép nước ngắn lại */
export const mepNuoc = (S, { bao: b, ha }) => b[3] + max(0, S.hop[1] - b[3]) * ha
/** Người chụp lùi xa thì vật ở rất xa to lên bao nhiêu lần so với người */
export const phongNen = (cachCu, cachMoi, it = 1) => kep(cachMoi / cachCu, it, 3.6)
/** Thu nền nhỏ lại thì tấm ảnh phải còn phủ kín khung V. lat: được nối thêm mấy phần tấm ảnh ở hai bên và ở phía trên cho liền */
export const thuDuoc = (m, V, anh, [nx, ch], ch2, lat) =>
  m >= 1 ? m : min(1, max(m, (nx - V[0]) / (nx + lat[0] * anh.w), (V[2] - nx) / (anh.w * (1 + lat[0]) - nx), (ch2 - V[1]) / (ch + anh.h * lat[1])))
export const LAT_NEN_CAO = [0.25, 0.7]
/** Đỉnh của vật ở xa có nằm ngoài mép trên của khung không */
export function matDinh({ sau: S, khung: k, mat, ha }, anh, chup) {
  const N = nenMoi([mat.x, (anh.chanTroi ?? 0.5) * anh.h, chup.y * anh.h], S.phong, ha)
  return N.xa(0, S.hop[1])[1] < k.y + 0.015 * k.h
}
/** Khung phải cao bao nhiêu điểm ảnh mới lấy trọn vật cao phía sau, khi chân người sát mép dưới. nay: vật ở xa cao thêm mấy điểm ảnh khi khung cao thêm một điểm */
export function khungLayDinh(S, { chan, ch, ha, nay }) {
  const con = 0.9 - (ch - S.hop[1]) * nay
  return con < 0.1 ? Infinity : ((chan - ch) * ha) / con
}
// Kéo nền lại gần thì đặt người ở cột nào cho thấy vật nhiều nhất mà không bị người che.
// rongAnh: có thì tránh cả cột làm khung thò ra ngoài tấm ảnh, và nghiêng về cột chừa chỗ cho vật ở phía bên kia người
export function cotNen(S, { b, m, rong, phong, rongAnh = 0 }) {
  if (!S.hop) return null
  const o = [m.x + (S.hop[0] - m.x) * phong, m.x + (S.hop[2] - m.x) * phong],
    chung = (p, q) => max(0, min(p[1], q[1]) - max(p[0], q[0]))
  let tot = null
  for (const [ben, f] of [
    ['giua', 1 / 2],
    ['trai', 1 / 3],
    ['phai', 2 / 3],
  ]) {
    const k = [m.x - rong * f, m.x + rong * (1 - f)],
      thay =
        (chung(o, k) - 0.9 * chung(o, [max(b[0], k[0]), min(b[2], k[1])])) / (o[1] - o[0]) -
        (rongAnh ? (1.4 * (max(0, m.x - m.x * phong - k[0]) + max(0, k[1] - m.x - (rongAnh - m.x) * phong))) / rong + 0.5 * abs((o[0] + o[1]) / 2 - (k[0] + k[1]) / 2) / rong : 0)
    if (!tot || thay > tot.thay + 0.06) tot = { ben, thay }
  }
  return tot.ben
}

/** Tiền cảnh nằm bên nào thì che góc bên đó, nên người đứng ở giữa hoặc ở bên kia. ben: cột mà dáng này hay đứng */
export const cotTienCanh = (S, mx, ben) => (ben === ((S.hop[0] + S.hop[2]) / 2 < mx ? 'trai' : 'phai') ? 'giua' : ben)

/* ---------- Nắng ---------- */
const HUONG = { trai: [-0.55, 0.72, 0.62], phai: [0.55, 0.72, 0.62], truoc: [-0.16, 0.7, 0.8], sau: [0.42, 0.66, -0.62], deu: [-0.3, 0.86, 0.6] }
/** Hướng và độ gắt của nắng chiếu lên người mẫu */
export function denCua(c) {
  if (c.nang === 'dinh') return { sang: [0.06, 1, 0.16], gat: 0.85 }
  return { sang: HUONG[c.sang] ?? HUONG.trai, gat: c.nang === 'gat' ? 0.9 : c.nang ? 0 : c.sang === 'sau' ? 0.6 : 0 }
}
/** Bóng nắng đổ trên sàn: đi sang ngang và ra sau bao nhiêu trên mỗi mét chiều cao. null: sáng mềm, không có bóng rõ */
export function doBong(c) {
  if (c.nang === 'dinh') return [-0.1, -0.12]
  if (c.nang !== 'gat') return null
  const h = HUONG[c.sang]
  return h && c.sang !== 'deu' ? [(-h[0] / h[1]) * 0.62, (-h[2] / h[1]) * 0.62] : null
}
// Màu của cảnh quanh chỗ người đứng, để người mẫu ăn màu với cảnh. Trả về ba hệ số nhân
export function hoaCanh(anh, chup) {
  if (!anh.luoi) {
    const n = giay(24, 24),
      z = n.getContext('2d', { willReadFrequently: true })
    z.imageSmoothingQuality = 'high'
    z.drawImage(anh.hinh, 0, 0, 24, 24)
    anh.luoi = z.getImageData(0, 0, 24, 24).data
  }
  const s = [0, 0, 0],
    x = chup.x * 24,
    y = chup.y * 24,
    r = max(2, chup.s * 24 * 1.1)
  let n = 0
  for (let j = 0; j < 24; j++)
    for (let i = 0; i < 24; i++) {
      if (abs(i + 0.5 - x) > r * 1.1 || j + 0.5 > y + r * 0.35 || j + 0.5 < y - 2 * r) continue
      for (let k = 0; k < 3; k++) s[k] += anh.luoi[(j * 24 + i) * 4 + k]
      n++
    }
  if (!n) return null
  const m = s.map((v) => v / n),
    l = 0.3 * m[0] + 0.59 * m[1] + 0.11 * m[2],
    sang = kep(0.8 + (l - 60) / 420, 0.72, 1.04)
  return m.map((v) => sang * (1 + 0.16 * kep((v - l) / (l + 30), -0.8, 0.8)))
}

/* ---------- Vẽ nền ---------- */
// Nền nhìn từ chỗ đặt máy mới, tính từ một tấm ảnh chụp ở chỗ cũ. Người giữ nguyên cỡ và chỗ đứng trong khung.
// neo: [x người, đường chân trời, chân người] theo điểm ảnh của ảnh. m: lùi xa rồi zoom thì vật ở xa to lên mấy lần.
// ha: độ cao máy mới chia cho độ cao lúc chụp tấm tổng quát. Máy hạ xuống thì đường chân trời hạ theo, cắt ngang người đúng tầm máy.
/** Đường chân trời mới, chỗ mới của một điểm ở xa và của một điểm trên mặt sàn */
export function nenMoi([nx, ch, chan], m = 1, ha = 1) {
  const F = max(1, chan - ch),
    ch2 = chan - F * ha
  return {
    ch: ch2,
    xa: (x, y) => [nx + (x - nx) * m, ch2 + (y - ch) * m],
    san: (x, y) => {
      const r = F / max(1, y - ch),
        q = m / max(0.05, r + m - 1)
      return [nx + (x - nx) * q * r, ch2 + F * ha * q]
    },
  }
}
// tron: { lat, hop } khi phải lấy trọn vật cao phía sau. hop là khung của vật, theo điểm ảnh
export function vePhong(x, anh, V, kv, m, neo, ha = 1, tron = null) {
  const [nx, ch, chan] = neo,
    ti = anh.ti ?? 1 // tờ hình nhỏ hơn ảnh thật mấy lần, chỉ tờ đã làm mờ mới có
  const F = max(1, chan - ch),
    ch2 = chan - F * ha
  // Thu nhỏ quá thì hết ảnh ở hai bên: dừng ở mức ảnh còn phủ kín khung
  m = tron ? thuDuoc(m, V, anh, neo, ch2, tron.lat) : thuDuoc(m, V, anh, neo, ch, [0, 0])
  const W = V[2] - V[0]
  // một dải ngang: hàng y1 của ảnh nằm vào hàng y2 của khung, phóng k lần quanh nx. Thò ra ngoài hai mép ảnh thì lật gương cho liền
  const ve = (y1, h1, y2, h2, k, hinh = anh.hinh, co = ti) => {
    const a = nx + (V[0] - nx) / k,
      b = a + W / k,
      dat = (p, q, lat) => {
        if (q - p < 0.5) return
        const u = (nx + (p - nx) * k - V[0]) * kv,
          w = (q - p) * k * kv
        if (!lat) return x.drawImage(hinh, p * co, y1 * co, (q - p) * co, h1 * co, u, (y2 - V[1]) * kv, w, h2 * kv + 0.7)
        x.save()
        x.translate(u + w, 0)
        x.scale(-1, 1)
        x.drawImage(hinh, (lat < 0 ? -q : 2 * anh.w - q) * co, y1 * co, (q - p) * co, h1 * co, 0, (y2 - V[1]) * kv, w, h2 * kv + 0.7)
        x.restore()
      }
    if (h1 <= 0) return
    dat(max(0, a), min(anh.w, b))
    if (a < -0.5) dat(max(a, -anh.w), 0, -1)
    if (b > anh.w + 0.5) dat(anh.w, min(b, 2 * anh.w), 1)
  }
  const goc = anh.goc ?? anh // tấm ảnh thật, khi đang vẽ bằng tờ đã làm mờ
  // Từ mép trên khung tới hàng y2 là trời: tô bằng màu trời ngay trên nóc vật, tan dần vào trời thật ở quãng them phía dưới
  const keoTroi = (y2, them) => {
    const day = (y2 + them - V[1]) * kv,
      G = x.createLinearGradient(0, 0, 0, day),
      [r, g, b] = mauTroi(goc, tron.hop),
      mau = (k, a) => `rgba(${round(r * k)},${round(g * k)},${round(b * k)},${a})`,
      het = kep(((y2 - V[1]) * kv) / day, 0, 1)
    G.addColorStop(0, mau(0.95, 1))
    G.addColorStop(het, mau(1, 1))
    G.addColorStop(1, mau(1, 0))
    x.fillStyle = G
    x.fillRect(0, 0, W * kv, day)
  }
  // Trên đường chân trời: vật ở xa, dời theo đường chân trời và to lên m lần
  if (V[1] < ch2) {
    const tren = ch + (V[1] - ch2) / m,
      duoi = min(ch, ch + (min(V[3], ch2) - ch2) / m),
      t0 = max(0, tren)
    if (duoi > t0) ve(t0, duoi - t0, ch2 + (t0 - ch) * m, (duoi - t0) * m, m)
    if (tren < 0 && tron)
      // vật cao có khi nằm sát mép trên ảnh, lật lên là thấy nó lộn ngược: kéo dài hàng trời trên cùng
      keoTroi(ch2 - ch * m, kep(tron.hop[1] * 0.7, anh.h * 0.02, anh.h * 0.09) * m)
    else if (tren < 0) {
      // hết ảnh ở phía trên: lật phần trời lên cho liền
      const h = min(-tren, anh.h * 0.5)
      x.save()
      x.translate(0, 2 * (ch2 - ch * m - V[1]) * kv)
      x.scale(1, -1)
      ve(0, h, ch2 - ch * m, h * m, m)
      x.restore()
    }
    // Hai bên hết ảnh, lật gương thì ngọn tháp thành hai ngọn: cho phần lật mờ dần đi
    if (tron)
      for (const ben of [-1, 1]) {
        const w = anh.w / 2,
          p = ben < 0 ? -w : anh.w,
          u = (nx + (p - nx) * m - V[0]) * kv
        if (ben < 0 ? u + w * m * kv > 1 : u < W * kv - 1) {
          const B = bangMep(goc, ben)
          x.drawImage(B, 0, 0, B.width, (ch / anh.h) * B.height, u, (ch2 - ch * m - V[1]) * kv, w * m * kv, ch * m * kv)
        }
      }
  }
  // Mặt sàn: r là khoảng cách cũ từ máy tới hàng sàn này, chia cho khoảng cách cũ tới người
  const dai = max(1.5 / kv, (V[3] - V[1]) / 260),
    day = anh.h - ch - 1,
    // Từ hàng này trở xuống là chỗ sát chân máy, tấm ảnh không chụp tới: lật mặt sàn lại, giữ nguyên nhịp ở mép ảnh nên đường gạch vẫn thẳng
    het = F / day + m - 1 > 0 ? (F * ha * m) / (F / day + m - 1) : 1e6,
    nhip = (day * day * ha * m) / (het * het),
    M = tron ? anhMo(goc, anh.w, 0.03) : null
  for (let y = max(V[1], ch2); y < V[3]; y += dai) {
    const o = y + dai / 2 - ch2
    let cu = o < het ? F / ((F * ha * m) / o + 1 - m) : (o - het) * nhip
    if (o >= het) cu = day - abs(((cu + day * 0.5) % day) - day * 0.5)
    cu = max(cu, 0.5)
    const k = kep(o / (cu * ha), min(m, 0.4), max(m, 4)),
      h1 = max(0.6, min(dai / (k * ha), 12 * dai))
    ve(kep(ch + cu - h1 / 2, 0, anh.h - h1), h1, y, dai, k)
    // Vài hàng của ảnh bị phóng ra cả một vạt sàn thì thành vệt như tia: phóng càng nhiều thì phủ tờ mờ càng dày
    if (M) {
      const a = kep((k / m - 1.7) / 2, 0, 1)
      if (a > 0.03) {
        x.globalAlpha = a
        ve(kep(ch + cu - 2, 0, anh.h - 4), 4, y, dai, k, M.hinh, M.ti)
        x.globalAlpha = 1
      }
    }
  }
}
/** Màu trời ngay trên nóc vật. hop: khung của vật, theo điểm ảnh */
function mauTroi(anh, hop) {
  return nho(`troi|${anh.id}|${soV(hop)}`, () => {
    const c = giay(12, 6),
      x = c.getContext('2d', { willReadFrequently: true }),
      w = hop[2] - hop[0],
      cao = max(3, hop[1] * 0.75)
    x.imageSmoothingQuality = 'high'
    x.drawImage(anh.hinh, max(0, hop[0] + w * 0.2), 0, min(anh.w - max(0, hop[0] + w * 0.2), w * 0.6), cao, 0, 0, 12, 6)
    const D = x.getImageData(0, 0, 12, 6).data,
      s = [0, 0, 0]
    for (let i = 0; i < D.length; i += 4) for (let j = 0; j < 3; j++) s[j] += D[i + j]
    return s.map((v) => (v * 4) / D.length)
  })
}
/** Nửa tấm ảnh lật gương, đã làm mờ, tan dần về phía mép ảnh. ben: -1 mép trái, 1 mép phải */
function bangMep(anh, ben) {
  return nho(`mep|${anh.id}|${ben}`, () => {
    const T = anhMo(anh, anh.w, 0.05).hinh,
      w = round(T.width / 2),
      c = giay(w, T.height),
      x = c.getContext('2d'),
      G = x.createLinearGradient(ben < 0 ? w : 0, 0, ben < 0 ? 0 : w, 0)
    x.translate(w, 0)
    x.scale(-1, 1)
    x.drawImage(T, ben < 0 ? 0 : T.width - w, 0, w, T.height, 0, 0, w, T.height)
    x.setTransform(1, 0, 0, 1, 0, 0)
    G.addColorStop(0, 'rgba(0,0,0,0)')
    G.addColorStop(0.16, '#000')
    x.globalCompositeOperation = 'destination-in'
    x.fillStyle = G
    x.fillRect(0, 0, w, T.height)
    return c
  })
}
const khoMo = new Map()
/** Làm mờ một vùng của hình đang có. Trả về một tờ nhỏ, phóng lên là mờ mịn. r: bán kính mờ, phần của chiều rộng */
function toMo(nguon, r, W = 150, co = null) {
  // co: cỡ thật của nguồn, khi nguồn là ảnh
  const H = max(2, round(co ? (W * co.h) / co.w : (W * nguon.height) / nguon.width)),
    c = giay(W, H),
    x = c.getContext('2d', { willReadFrequently: true })
  x.imageSmoothingQuality = 'high'
  x.drawImage(nguon, 0, 0, W, H)
  const im = x.getImageData(0, 0, W, H),
    n = max(1, round(r * W))
  for (let k = 0; k < 3; k++) {
    quet(im.data, W, H, n, 4, W * 4)
    quet(im.data, H, W, n, W * 4, 4)
  }
  x.putImageData(im, 0, 0)
  return c
}
// Trung bình trượt theo một chiều, có kể độ trong suốt
function quet(D, dai, so, r, buoc, hang) {
  const B = new Float32Array(dai * 4)
  for (let j = 0; j < so; j++) {
    const o = j * hang
    for (let i = 0; i < dai; i++) {
      const q = o + i * buoc,
        a = D[q + 3]
      B[i * 4] = D[q] * a
      B[i * 4 + 1] = D[q + 1] * a
      B[i * 4 + 2] = D[q + 2] * a
      B[i * 4 + 3] = a
    }
    let s0 = 0,
      s1 = 0,
      s2 = 0,
      s3 = 0
    const them = (i, d) => {
      const q = kep(i, 0, dai - 1) * 4
      s0 += d * B[q]
      s1 += d * B[q + 1]
      s2 += d * B[q + 2]
      s3 += d * B[q + 3]
    }
    for (let i = -r; i <= r; i++) them(i, 1)
    for (let i = 0; i < dai; i++) {
      const q = o + i * buoc,
        a = s3 || 1
      D[q] = s0 / a
      D[q + 1] = s1 / a
      D[q + 2] = s2 / a
      D[q + 3] = s3 / (2 * r + 1)
      them(i + r + 1, 1)
      them(i - r, -1)
    }
  }
}
const nho = (khoa, lam) => {
  if (khoMo.has(khoa)) return khoMo.get(khoa)
  if (khoMo.size > 9) khoMo.delete(khoMo.keys().next().value)
  const v = lam()
  khoMo.set(khoa, v)
  return v
}
const soV = (V) => V.map((v) => round(v)).join()
// Tờ giấy dùng đi dùng lại: iPhone giữ canvas cũ rất lâu, mỗi khung hình tạo một tờ mới là hết bộ nhớ
const khoNhap = new Map()
export function toNhap(ten, w, h) {
  let c = khoNhap.get(ten)
  w = max(1, ceil(w))
  h = max(1, ceil(h))
  if (!c || c.width !== w || c.height !== h) khoNhap.set(ten, (c = giay(w, h)))
  else {
    const x = c.getContext('2d')
    x.setTransform(1, 0, 0, 1, 0, 0)
    x.globalCompositeOperation = 'source-over'
    x.globalAlpha = 1
    x.clearRect(0, 0, w, h)
  }
  return c
}
/** Cả tấm ảnh cảnh đã làm mờ, làm một lần cho mỗi khung ngắm rồi giữ lại. rong: khung ngắm rộng bao nhiêu điểm ảnh của ảnh. r: bán kính mờ, phần của chiều rộng khung */
function anhMo(anh, rong, r) {
  const W = kep(round((kep(5 / r, 150, 330) * anh.w) / rong), 150, 640)
  return nho(`mo|${anh.id}|${W}|${round(rong / 20)}|${r}`, () => ({ hinh: toMo(anh.hinh, max((r * rong) / anh.w, 1 / W), W, anh), w: anh.w, h: anh.h, ti: W / anh.w, goc: anh }))
}
/**
 * Nền mờ dần theo khoảng cách: chỗ chân người vẫn nét, càng ra xa càng mờ. t: 0..1
 * nen(z, anh): vẽ nền lên tờ z, dùng tấm ảnh nào. chan và ch: hàng chân người và đường chân trời, tính theo khung (điểm ảnh của canvas)
 */
export function veMo(x, anh, rong, w, h, nen, chan, ch, r, t) {
  if (t <= 0) return
  const g = toNhap('mo', w / 2, h / 2),
    z = g.getContext('2d')
  z.save()
  z.scale(0.5, 0.5)
  nen(z, anhMo(anh, rong, r))
  z.restore()
  const G = z.createLinearGradient(0, 0, 0, g.height),
    p = (y) => kep(y / h, 0, 1),
    xa = min(ch + (chan - ch) * 0.35, chan - 1)
  G.addColorStop(0, '#000')
  G.addColorStop(p(xa), '#000')
  G.addColorStop(kep(p(chan - (chan - ch) * 0.12), p(xa), 1), 'rgba(0,0,0,.15)')
  G.addColorStop(kep(p(chan + 0.02 * h), p(xa), 1), 'rgba(0,0,0,0)')
  G.addColorStop(1, `rgba(0,0,0,${kep(((h - chan) / h) * 3, 0, 0.7)})`)
  z.globalCompositeOperation = 'destination-in'
  z.fillStyle = G
  z.fillRect(0, 0, g.width, g.height)
  z.globalCompositeOperation = 'source-over'
  x.save()
  x.globalAlpha = t
  x.imageSmoothingEnabled = true
  x.imageSmoothingQuality = 'high'
  x.drawImage(g, 0, 0, w, h)
  x.restore()
}

/* ---------- Tiền cảnh ---------- */
// Cắt vật ở gần ra khỏi ảnh: điểm nào khác màu với viền hộp thì giữ, giống viền thì bỏ. Rồi làm mờ như khi máy để sát nó.
// Trả về { c, ngoai, day }: ngoai là mép ngoài bị mép ảnh cắt sẵn, day là mép dưới (hoặc trên) bị cắt sẵn, đặt sát mép khung là vừa
export function tienCanh(anh, S) {
  return nho(`tien|${anh.id}|${soV(S.hop)}|${S.trai ? 1 : 0}${S.tren ? 1 : 0}`, () => {
    const [x0, y0, x1, y1] = S.hop,
      W = 150,
      H = max(30, min(260, round((W * (y1 - y0)) / (x1 - x0)))),
      cat = [x0 < anh.w * 0.02, y0 < anh.h * 0.02, x1 > anh.w * 0.98, y1 > anh.h * 0.98],
      le = cat.map((v) => (v ? 0 : 22)),
      c = giay(W + le[0] + le[2], H + le[1] + le[3]),
      x = c.getContext('2d', { willReadFrequently: true })
    x.imageSmoothingQuality = 'high'
    x.drawImage(anh.hinh, x0, y0, x1 - x0, y1 - y0, le[0], le[1], W, H)
    const im = x.getImageData(le[0], le[1], W, H),
      D = im.data,
      vien = []
    // Màu nền: các điểm sát những mép hộp không bị ảnh cắt
    for (let j = 0; j < H; j += 2) for (const i of [...(cat[0] ? [] : [0, 1]), ...(cat[2] ? [] : [W - 2, W - 1])]) vien.push((j * W + i) * 4)
    for (let i = 0; i < W; i += 2) for (const j of cat[1] ? [H - 1] : [0, 1]) vien.push((j * W + i) * 4)
    const mau = [0, 1, 2].map((k) => vien.map((q) => D[q + k]).sort((a, b) => a - b)[vien.length >> 1])
    let xanh = 0
    for (let q = 0; q < D.length; q += 4) if (D[q + 1] > D[q] * 1.08 && D[q + 1] > D[q + 2] * 1.12) xanh++
    const cay = xanh / (W * H) > 0.16, // lá cây: giữ màu xanh cho chắc
      // Vật khác thì màu nền lọt vào góc hộp thành một mảng vuông: giữ phần nằm trong hình bầu dục, tâm ở mép đã bị ảnh cắt
      lech = (t, a, b) => (a && !b ? t : b && !a ? 1 - t : abs(t - 0.5) * 2),
      bauDuc = (i, j) => kep((1.02 - hypot(lech(i / W, cat[0], cat[2]), lech(j / H, cat[1], cat[3]))) / 0.3, 0, 1),
      R = new Float32Array(W * H)
    let phu = 0
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const q = (j * W + i) * 4,
          khac = hypot(D[q] - mau[0], D[q + 1] - mau[1], D[q + 2] - mau[2]) / 90,
          la = (D[q + 1] - max(D[q] * 0.98, D[q + 2])) / 22
        phu += R[j * W + i] = kep(cay ? la : khac - 0.25, 0, 1) * (cay ? 1 : bauDuc(i, j))
      }
    // Vật lẫn màu với nền thì tách không ra: lấy cả vùng, mép tan dần. Đã nhòe thì mắt chỉ cần thấy một mảng màu ở góc
    const tron = phu / (W * H) < 0.24
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const q = (j * W + i) * 4,
          ra = tron ? bauDuc(i, j) : R[j * W + i],
          // mép hộp thì mờ dần cho khỏi thấy cạnh thẳng, trừ mép ảnh đã cắt sẵn
          e = min(1, cat[0] ? 1 : i / 14, cat[2] ? 1 : (W - 1 - i) / 14, cat[1] ? 1 : j / 12, cat[3] ? 1 : (H - 1 - j) / 12)
        D[q + 3] = 255 * ra * e
      }
    x.clearRect(0, 0, c.width, c.height)
    x.putImageData(im, le[0], le[1])
    const m = toMo(c, 0.02, c.width),
      y = m.getContext('2d', { willReadFrequently: true }),
      A = y.getImageData(0, 0, m.width, m.height)
    for (let q = 3; q < A.data.length; q += 4) A.data[q] = min(255, A.data[q] * 1.7)
    y.putImageData(A, 0, 0)
    // Vật bị ảnh cắt ở bên trái mà đem qua góc phải thì lật lại, cho chỗ cắt nằm ngoài mép khung
    const [ngoai, trong] = S.trai ? [cat[0], cat[2]] : [cat[2], cat[0]]
    if (ngoai || !trong) return { c: m, ngoai, day: S.tren ? cat[1] : cat[3] }
    const g = giay(m.width, m.height),
      z = g.getContext('2d')
    z.translate(m.width, 0)
    z.scale(-1, 1)
    z.drawImage(m, 0, 0)
    return { c: g, ngoai: true, day: S.tren ? cat[1] : cat[3] }
  })
}
/** Vẽ tiền cảnh mờ ở một góc. t: 0 còn nằm ở chỗ cũ, 1 đã che góc. tu: chỗ vật đang nằm trong khung, theo canvas */
export function veTienCanh(x, w, h, T, S, t, tu) {
  if (!T || t <= 0) return
  const k = min((w * 0.76) / T.c.width, (h * 0.5) / T.c.height),
    rong = T.c.width * k,
    cao = T.c.height * k,
    rx = T.ngoai ? 0.03 : 0.3,
    ry = T.day ? 0.04 : 0.36,
    den = [S.trai ? -rong * rx : w - rong * (1 - rx), S.tren ? -cao * ry : h - cao * (1 - ry), rong, cao],
    q = den.map((v, i) => tu[i] + (v - tu[i]) * t)
  x.save()
  x.imageSmoothingEnabled = true
  x.imageSmoothingQuality = 'high'
  x.globalAlpha = min(1, t * 2.2) * 0.97
  x.drawImage(T.c, ...q)
  x.restore()
}

/* ---------- Bóng nước ---------- */
/**
 * Lật cảnh xuống nước. g: tờ đang vẽ, cao hơn khung du hàng ở phía trên. my: hàng mép nước, truc: hàng chân người, tính theo khung.
 * Bóng lật quanh chân người, nhưng chỉ thấy từ mép nước trở xuống
 */
export function veBongNuoc(x, g, w, h, du, my, truc) {
  if (my >= h) return
  x.save()
  x.beginPath()
  x.rect(0, my, w, h - my)
  x.clip()
  x.fillStyle = '#5d6a72'
  x.fillRect(0, my, w, h - my)
  const cao = min(h - truc, truc + du)
  if (cao > 1) {
    x.save()
    x.translate(0, 2 * truc)
    x.scale(1, -1)
    x.drawImage(g, 0, truc - cao + du, g.width, cao, 0, truc - cao, w, cao)
    x.restore()
  }
  // Bóng trong nước sẫm hơn cảnh thật, sát mép thì thêm một đường tối
  const G = x.createLinearGradient(0, my, 0, h)
  G.addColorStop(0, 'rgba(18,28,36,.34)')
  G.addColorStop(0.04, 'rgba(18,28,36,.14)')
  G.addColorStop(1, 'rgba(18,28,36,.30)')
  x.fillStyle = G
  x.fillRect(0, my, w, h - my)
  x.strokeStyle = 'rgba(255,255,255,.13)'
  x.lineWidth = max(1, h / 420)
  for (let i = 0; i < 7; i++) {
    const y = my + (h - my) * (0.1 + i * 0.125 + (i % 2) * 0.03),
      a = w * ((i * 0.37) % 0.6)
    x.beginPath()
    x.moveTo(a, y)
    x.quadraticCurveTo(a + w * 0.14, y - h * 0.004, a + w * (0.22 + 0.1 * (i % 3)), y)
    x.stroke()
  }
  x.restore()
}
