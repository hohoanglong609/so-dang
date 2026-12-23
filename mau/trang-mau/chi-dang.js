// Bài chỉ người mẫu: từ dáng đứng ngồi thẳng đơ, từng phần tự chuyển vào dáng: chỗ, chân, người, tay, mặt.
import { dungKhop, dungNguoi, tronKhop, latNguoi } from './nguoi-mau.js'
import { DANG, chang } from './dang.js'
import { layDang, veNguoiMau, theoId, kep, giay, TOC, BO } from './hinh.js'
import { dauSai, dauDung, docLau } from './chi-dan.js'
import { loiNang } from './chieu-sau.js'
export const PHAN = [
  ['cho', 'Chỗ', 'place'],
  ['chan', 'Chân', 'legs'],
  ['nguoi', 'Người', 'body'],
  ['tay', 'Tay', 'hands'],
  ['mat', 'Mặt', 'face'],
]
// Điều đừng làm chính là lúc chưa tạo dáng
function saiDang(d) {
  const p = DANG[d.id].nguoi[0]
  if (Math.abs(p.xoay ?? 0) > 100) return ['Đừng quay hẳn lưng về máy', 'Không thấy mặt thì không biết là ai.']
  if (d.posture === 'ngoi') return ['Đừng ngồi thẳng đơ, gối chĩa vào máy', 'Đùi ngắn lại, người trông cứng.']
  if (d.posture === 'ngoi_thap') return ['Đừng ngồi quay thẳng vào máy', 'Hai gối dang ra che mất người.']
  if (d.people === 2 && /cách nhau/.test(d.model[0].place)) return ['Đừng đứng thẳng đơ, hai chân đều nhau', 'Người trông cứng và to ngang.']
  if (d.people === 2) return ['Đừng đứng tách nhau ra', 'Khoảng trống ở giữa làm hai người trông xa lạ.']
  if (d.people === 3) return ['Đừng đứng dàn hàng, tay buông thõng', 'Trông như ảnh điểm danh.']
  return ['Đừng đứng thẳng đơ, hai chân đều nhau', 'Người trông cứng và to ngang.']
}

export function soanDang(c) {
  const d = theoId[c.id],
    G = DANG[c.id],
    cuoi = layDang(c.id, c.lat),
    ng = chang(c.id).map((S, i) => ({ S, J: S.map((q) => dungKhop(q, q.cao ?? 1.6)), bodyM: S[5].cao ?? 1.6, toc: TOC[i], mau: BO[i] })),
    doi = ng.some((n) => Math.hypot(n.J[0].hongG[0] - n.J[1].hongG[0], n.J[0].hongG[2] - n.J[1].hongG[2]) > 0.02)
  const [chu, phu] = saiDang(d),
    buoc = [
      { loai: 'sai', chu, phu, dong: [chu] },
      ...PHAN.map(([loai, ten, khoa]) => {
        const cau = loai === 'cho' && c.cho ? [c.cho] : d.model.map((m) => m[khoa]),
          dong = cau.every((t) => t === cau[0]) ? [cau[0]] : cau,
          nang = loai === 'mat' ? loiNang(c) : null
        return { loai, ten, dong, ...(nang ? { phu: nang } : {}) }
      }),
    ]
      .map((b, i) => ({ ...b, dai: i === 0 ? 2.3 : i === 1 && !doi ? 0.5 : i === 5 ? 1.9 : 1.2 }))
      .map((b) => ({ ...b, ms: docLau(b.dai, ...b.dong, b.phu ?? '') }))
  // Vùng nhìn giữ nguyên suốt bài: đủ chỗ cho cả lúc đứng thẳng lẫn lúc đã vào dáng
  const hop = [...cuoi.hop]
  for (const n of ng)
    for (const J of n.J.slice(0, 2)) {
      const s = c.lat ? -1 : 1,
        x = J.dau[0] * s
      hop[0] = Math.min(hop[0], x - 0.27)
      hop[3] = Math.max(hop[3], x + 0.27)
      hop[4] = Math.max(hop[4], J.dau[1] + 0.14)
    }
  const dung = (k, t, tho) => ({
    nguoi: ng.map((n) => {
      const J = t >= 1 ? n.J[k] : tronKhop(n.J[k - 1], n.J[k], t),
        q = dungNguoi(n.S[t >= 1 ? k : k - 1], { khop: J, bodyM: n.bodyM, toc: n.toc, min_: tho })
      return { ...(c.lat ? latNguoi(q) : q), mau: n.mau }
    }),
    do: cuoi.do,
    moDuoi: cuoi.moDuoi,
  })
  const dungYen = new Map(),
    layYen = (k) => {
      if (k === 5) return cuoi
      if (k === 1 && !doi) k = 0
      if (!dungYen.has(k)) dungYen.set(k, dung(k, 1, 1.25))
      return dungYen.get(k)
    }
  // Các hình ở giữa hai chặng: vẽ sẵn nửa cỡ rồi giữ lại, máy chậm thì ít hình hơn
  const giua = new Map()
  let SO = 8,
    khoa = ''
  const to = (loai) => (loai === 'sai' || (loai === 'cho' && !cuoi.do.length) ? null : loai),
    chuyen = (i) => i > 1 || (i === 1 && doi)
  function layGiua(i, n, o) {
    const k = i + '|' + n
    if (!giua.has(k)) {
      const t0 = performance.now(),
        g = giay(8, 8),
        D = dung(i, n / SO, 1.8),
        r = veNguoiMau(g.getContext('2d'), o.w >> 1, o.h >> 1, {
          D,
          hop,
          goc: o.goc,
          phan: to(buoc[i].loai),
          kieu: o.kieu,
          net2: 1.4,
          le: LE,
          u: o.u / 2,
        })
      giua.set(k, r)
      if (giua.size > 34) giua.delete(giua.keys().next().value)
      if (giua.size === 1) SO = kep(Math.round(620 / Math.max(1, performance.now() - t0)), 6, 14)
    }
    return giua.get(k)
  }
  let tam = null
  const yenCu = new Map()
  const xet = (o) => {
    const k = [o.w, o.h, o.goc, o.kieu].join('|')
    if (k !== khoa) {
      khoa = k
      giua.clear()
      yenCu.clear()
    }
  }
  function ve(x, w, h, { i, s = 99, goc = 0, kieu = 'mau', nhap = false, u = w / 390 }) {
    const b = buoc[i],
      o = { w, h, goc, kieu, u },
      P = { x: 0, y: 0, w, h }
    if (!nhap) xet(o)
    const t = chuyen(i) ? kep((s - 0.3) / 0.75, 0, 1) : 1,
      e = t * t * (3 - 2 * t),
      xong = i === 5 && s > 1.45
    if (nhap) {
      tam ??= giay(8, 8)
      tam.width = w >> 1
      tam.height = h >> 1
      veNguoiMau(tam.getContext('2d'), w >> 1, h >> 1, { D: layYen(i), hop, goc, phan: xong ? null : to(b.loai), kieu, net2: 1, le: LE, u: u / 2 })
      x.setTransform(1, 0, 0, 1, 0, 0)
      x.imageSmoothingQuality = 'high'
      x.drawImage(tam, 0, 0, w, h)
      return
    }
    if (t < 1) {
      const n = Math.min(SO - 1, Math.round(e * SO))
      if (n > 0) {
        const g = layGiua(i, n, o)
        tam ??= giay(8, 8)
        tam.width = w >> 1
        tam.height = h >> 1
        veNguoiMau(tam.getContext('2d'), w >> 1, h >> 1, { D: cuoi, hop, goc, kieu, le: LE, u: u / 2, san: g })
        x.setTransform(1, 0, 0, 1, 0, 0)
        x.imageSmoothingQuality = 'high'
        x.drawImage(tam, 0, 0, w, h)
      } else yen(x, o, i - 1, to(b.loai))
    } else yen(x, o, i, xong ? null : to(b.loai))
    if (i === 0) dauSai(x, P, u, s)
    if (i === 5) dauDung(x, w - 28 * u, 28 * u, u, (s - 1.5) / 0.25)
  }
  // Hình đứng yên của một chặng, giữ lại để khỏi vẽ mỗi khung hình
  function yen(x, o, k, phan) {
    const ma = (k === 1 && !doi ? 0 : k) + '|' + phan,
      cu = yenCu.get(ma),
      r = veNguoiMau(x, o.w, o.h, { D: layYen(k), hop, goc: o.goc, phan, kieu: o.kieu, net2: 1.5, le: LE, u: o.u, san: cu })
    if (!cu) {
      yenCu.set(ma, { t: r.t, bong: r.bong })
      if (yenCu.size > 4) yenCu.delete(yenCu.keys().next().value)
    }
  }
  // Làm trước một việc nhỏ cho bước sau, gọi lúc hình đang đứng yên. Trả về false khi hết việc
  function chuan(i, o) {
    xet(o)
    for (const j of [i + 1, i + 2]) {
      if (j > 5) break
      if (chuyen(j))
        for (let n = 1; n < SO; n++)
          if (!giua.has(j + '|' + n)) {
            layGiua(j, n, o)
            return true
          }
      if (j < 5 && !dungYen.has(j) && !(j === 1 && !doi)) {
        layYen(j)
        return true
      }
      if (j === i + 1) {
        const ma = (j === 1 && !doi ? 0 : j) + '|' + to(buoc[j].loai)
        if (!yenCu.has(ma)) {
          yen(giay(8, 8).getContext('2d'), o, j, to(buoc[j].loai))
          return true
        }
      }
    }
    return false
  }
  return { loai: 'dang', d, c, buoc, ve, chuan }
}
const LE = [0.07, 0.09]
