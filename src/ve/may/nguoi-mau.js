// Người mẫu 3D dựng từ khung xương, vẽ thẳng lên canvas 2D. Không cần thư viện, không cần WebGL.
// Đơn vị mét. x sang phải màn hình, y đi lên, z hướng về phía máy ảnh.
// L và R là tay chân ở bên trái, bên phải MÀN HÌNH khi người mẫu quay mặt về máy.

/* ---------- 1. Phép tính véc tơ ---------- */
const { sin, cos, sqrt, abs, min, max, PI, hypot } = Math
const rad = (d) => (d * PI) / 180
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = (a) => hypot(a[0], a[1], a[2])
const unit = (a) => {
  const l = len(a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const rx = (v, d) => {
  const c = cos(rad(d)),
    s = sin(rad(d))
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]
} // dương: ngả đầu về phía máy
const ry = (v, d) => {
  const c = cos(rad(d)),
    s = sin(rad(d))
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]
} // dương: quay mặt sang phải màn hình
const rz = (v, d) => {
  const c = cos(rad(d)),
    s = sin(rad(d))
  return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2]]
} // dương: nghiêng sang phải màn hình
// Khung toạ độ của một bộ phận: ba cột [phải, lên, trước]
const khung = (len_, xien = 0, xoay = 0, nghieng = 0) => {
  const f = (v) => ry(rx(rz(v, nghieng), xien), xoay)
  return { s: f([1, 0, 0]), u: f([0, 1, 0]), f: f([0, 0, 1]) }
}
const trong = (K, v) => [
  K.s[0] * v[0] + K.u[0] * v[1] + K.f[0] * v[2],
  K.s[1] * v[0] + K.u[1] * v[1] + K.f[1] * v[2],
  K.s[2] * v[0] + K.u[2] * v[1] + K.f[2] * v[2],
]

/* ---------- 2. Khung xương ---------- */
export const XUONG = { hong: 0.082, dui: 0.39, ong: 0.385, coChan: 0.075, lung: [0.15, 0.17, 0.165], vai: 0.152, bap: 0.262, cang: 0.232, co: 0.15 }
// Hai đốt nối nhau với tới một điểm: trả về khớp giữa (gối, khuỷu) và điểm chạm thật
export function vuon(a, b, l1, l2, cuc) {
  let d = sub(b, a),
    D = len(d)
  const M = (l1 + l2) * 0.998,
    m = abs(l1 - l2) + 0.02
  if (D > M) {
    b = add(a, d, M / D)
    D = M
  } else if (D < m) {
    b = add(a, unit(D < 1e-4 ? [0, -1, 0] : d), m)
    D = m
  }
  const u = unit(sub(b, a)),
    c = (l1 * l1 - l2 * l2 + D * D) / (2 * D),
    h = sqrt(max(0, l1 * l1 - c * c))
  let p = sub(cuc, [u[0] * dot(cuc, u), u[1] * dot(cuc, u), u[2] * dot(cuc, u)])
  if (len(p) < 1e-3) p = [0, 0, 1]
  return [add(add(a, u, c), unit(p), h), b]
}
const HAI = [
  ['L', -1],
  ['R', 1],
]
export const VT = { rad, add, sub, dot, cross, len, unit, mix, rx, ry, rz, trong }

export function dungKhop(p, bodyM = 1.6) {
  const [nga, nghieng, xoay] = p.than ?? [0, 0, 0],
    hx = p.hong ?? [0, 0, 0] // hông: xiên trước sau, chúi một bên, xoay
  const KH = khung(0, hx[0], hx[2], hx[1]),
    J = { K: {} },
    Y = XUONG
  // Chân đặt ở đâu thì tính hông cao bao nhiêu
  const chan = (s, k) => {
    const c = p[s].chan,
      g = p[s].got ?? 0
    return { c: [c[0], Y.coChan + (c[2] ?? 0) + g, c[1]], mui: p[s].mui ?? 14 * k, got: g }
  }
  let py
  if (p.ghe != null) py = p.ghe + 0.098
  else {
    py = 9
    for (const [s, k] of HAI) {
      if (!p[s].chan || p[s].nhac) continue
      const f = chan(s, k),
        h = trong(KH, [Y.hong * k, -0.012, 0]),
        dx = f.c[0] - h[0],
        dz = f.c[2] - h[2]
      py = min(py, f.c[1] - h[1] + sqrt(max(0.05, ((Y.dui + Y.ong) * 0.996) ** 2 - dx * dx - dz * dz)))
    }
  }
  py -= p.chung ?? 0
  J.hongG = [0, py, 0]
  const n = [nga * 0.3, nga * 0.65, nga],
    q = [nghieng * 0.3, nghieng * 0.65, nghieng],
    t = [xoay * 0.25, xoay * 0.6, xoay],
    cg = p.cong ?? 0
  const K1 = khung(0, n[0] - cg * 0.4, hx[2] + t[0], q[0]),
    K2 = khung(0, n[1] + cg * 0.3, hx[2] + t[1], q[1]),
    K3 = khung(0, n[2] + cg, hx[2] + t[2], q[2])
  J.eo = add(J.hongG, K1.u, Y.lung[0])
  J.nguc = add(J.eo, K2.u, Y.lung[1])
  J.goc = add(J.nguc, K3.u, Y.lung[2]) // goc: chân cổ
  J.K.hong = KH
  J.K.eo = K1
  J.K.nguc = K2
  J.K.vai = K3
  const [ly, lp, lr] = p.nhin ?? [0, 0, 0],
    KD = khung(0, -lp, ly - (p.xoay ?? 0), lr) // hướng mặt tính theo máy, chưa xoay cả người
  J.K.dau = KD
  const huongCo = unit(add(add(K3.u, KD.u, 0.9), add([0, 0, 0], KD.f, 0.16 + (p.cam ?? 0))))
  J.dau = add(J.goc, huongCo, Y.co)
  for (const [s, k] of HAI) {
    const b = p[s],
      v = b.vai ?? [0, 0, 0] // vai: nhấc lên, đưa ra trước
    J['hong' + s] = add(J.hongG, trong(KH, [Y.hong * k, -0.012, 0]))
    J['vai' + s] = add(J.goc, trong(K3, [Y.vai * k, -0.042 + v[0], v[1]]))
    const f = chan(s, k),
      cuc = b.goi ?? [sin(rad(f.mui)) * 0.6 + 0.08 * k, 0.15, 1]
    const [goi, co] = vuon(J['hong' + s], f.c, Y.dui, Y.ong, cuc)
    J['goi' + s] = goi
    J['co' + s] = co
    const mui = b.huongMui
      ? unit(b.huongMui)
      : (() => {
          const xuong = f.got > 0 ? -min(0.92, f.got / 0.135) : 0,
            w = sqrt(1 - xuong * xuong)
          return [sin(rad(f.mui)) * w, xuong, cos(rad(f.mui)) * w]
        })()
    J['mui' + s] = add(co, mui, 0.13)
    const len2 = unit(sub(goi, co))
    let up = unit(sub(len2, [mui[0] * dot(len2, mui), mui[1] * dot(len2, mui), mui[2] * dot(len2, mui)]))
    J.K['ban' + s] = { f: mui, u: up, s: cross(up, mui) }
  }
  const moc = { goi: 'goi', hong: 'hong', vai: 'vai', khuyu: 'khuyu', tay: 'tay' }
  const diem = (at) => {
    if (at === 'cam') return add(J.dau, trong(KD, [0, -0.105, 0.05]))
    if (at === 'ma') return add(J.dau, trong(KD, [0, -0.05, 0.075]))
    if (at === 'toc') return add(J.dau, trong(KD, [0, 0.03, 0]))
    if (at === 'nguc') return add(J.nguc, trong(K2, [0, 0, 0.1]))
    if (at === 'goc') return J.goc
    if (at === 'eo') return J.eo
    return J[at] ?? J.hongG
  }
  const thuTu = p.R?.tay?.at === 'khuyuL' || p.R?.tay?.at === 'tayL' ? HAI : [HAI[1], HAI[0]]
  for (const [s, k] of thuTu) {
    const b = p[s].tay ?? {},
      vai = J['vai' + s],
      F = b.theo && J.K[b.theo],
      hg = (v) => (F && v ? trong(F, v) : v)
    let khuyu, tay // theo: mọi hướng của bàn tay tính trong khung của phần thân đó
    if (b.huong) {
      khuyu = add(vai, unit(b.huong[0]), Y.bap)
      tay = add(khuyu, unit(b.huong[1]), Y.cang)
    } else {
      const g = b.at
        ? add(
            diem(b.at),
            F ? trong(F, b.off ?? [0, 0, 0]) : ['cam', 'ma', 'toc'].includes(b.at) ? trong(KD, b.off ?? [0, 0, 0]) : (b.off ?? [0, 0, 0]),
          )
        : add([0, b.den?.[1] ?? py - 0.02, 0], [b.den?.[0] ?? 0.24 * k, 0, b.den?.[2] ?? 0.03])
      const r = vuon(vai, g, Y.bap, Y.cang, (b.khuyuVai ? trong(K3, b.khuyuVai) : hg(b.khuyu)) ?? [0.55 * k, -0.25, -1])
      khuyu = r[0]
      tay = r[1]
    }
    J['khuyu' + s] = khuyu
    J['tay' + s] = tay
    const h = unit(hg(b.ngon) ?? sub(tay, khuyu)),
      ngua = hg(b.long) ?? [-k, 0, 0.12] // long: hướng lòng bàn tay
    let pn = sub(ngua, [h[0] * dot(ngua, h), h[1] * dot(ngua, h), h[2] * dot(ngua, h)])
    if (len(pn) < 0.05) pn = cross(h, [0, 0, 1])
    pn = unit(pn)
    J.K['tay' + s] = { u: h, f: pn, s: cross(h, pn) }
    J.K['tay' + s].k = k
    J['cong' + s] = b.nam ?? 0.35
  }
  // Xoay cả người rồi đặt vào chỗ
  const S = bodyM / 1.6,
    dat = (v) => {
      const w = ry(v, p.xoay ?? 0)
      return [(w[0] + (p.x ?? 0)) * S, w[1] * S + (p.dat ?? 0), (w[2] + (p.z ?? 0)) * S]
    }
  for (const n2 in J) if (Array.isArray(J[n2])) J[n2] = dat(J[n2])
  for (const n2 in J.K) for (const a of ['s', 'u', 'f']) J.K[n2][a] = ry(J.K[n2][a], p.xoay ?? 0)
  J.S = S
  return J
}

/* ---------- 2b. Đi từ dáng này sang dáng kia: xoay khung xương, giải lại gối và khuỷu nên tay chân không co giãn ---------- */
const quaBon = (F) => {
  const [a, b, c] = F.s,
    [d, e, f] = F.u,
    [g, h, i] = F.f,
    t = a + e + i
  let q
  if (t > 0) {
    const k = sqrt(t + 1) * 2
    q = [k / 4, (f - h) / k, (g - c) / k, (b - d) / k]
  } else if (a > e && a > i) {
    const k = sqrt(1 + a - e - i) * 2
    q = [(f - h) / k, k / 4, (d + b) / k, (g + c) / k]
  } else if (e > i) {
    const k = sqrt(1 + e - a - i) * 2
    q = [(g - c) / k, (d + b) / k, k / 4, (h + f) / k]
  } else {
    const k = sqrt(1 + i - a - e) * 2
    q = [(b - d) / k, (g + c) / k, (h + f) / k, k / 4]
  }
  return q
}
const quaKhung = ([w, x, y, z]) => ({
  s: [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)],
  u: [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)],
  f: [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)],
})
const giuaKhung = (A, B, t) => {
  const a = quaBon(A)
  let b = quaBon(B),
    c = a.reduce((r, v, i) => r + v * b[i], 0)
  if (c < 0) {
    b = b.map((v) => -v)
    c = -c
  }
  let p = 1 - t,
    q = t
  if (c < 0.9995) {
    const g = Math.acos(min(1, c)),
      n = sin(g)
    p = sin((1 - t) * g) / n
    q = sin(t * g) / n
  }
  const r = a.map((v, i) => v * p + b[i] * q),
    l = hypot(...r)
  return { ...quaKhung(r.map((v) => v / l)), k: A.k }
}
export function tronKhop(A, B, t) {
  const S = A.S,
    Y = XUONG,
    J = { K: {}, S }
  for (const n in A.K) J.K[n] = giuaKhung(A.K[n], B.K[n], t)
  J.hongG = mix(A.hongG, B.hongG, t)
  J.eo = add(J.hongG, J.K.eo.u, Y.lung[0] * S)
  J.nguc = add(J.eo, J.K.nguc.u, Y.lung[1] * S)
  J.goc = add(J.nguc, J.K.vai.u, Y.lung[2] * S)
  J.dau = add(J.goc, unit(mix(unit(sub(A.dau, A.goc)), unit(sub(B.dau, B.goc)), t)), Y.co * S)
  const cung = sin(PI * t),
    xa = (n) => min(1, len(sub(A[n], B[n])) / (0.3 * S)),
    cuc = (Q, a, g, c) => sub(Q[g], mix(Q[a], Q[c], 0.5)),
    huong = (a, g, c) => {
      const p = cuc(A, a, g, c),
        q = cuc(B, a, g, c)
      return len(p) < 0.012 ? q : len(q) < 0.012 ? p : mix(unit(p), unit(q), t)
    }
  for (const [s, k] of HAI) {
    const h = 'hong' + s,
      g = 'goi' + s,
      c = 'co' + s,
      v = 'vai' + s,
      e = 'khuyu' + s,
      m = 'tay' + s
    J[h] = add(J.hongG, trong(J.K.hong, [Y.hong * k * S, -0.012 * S, 0]))
    const lech = (Q) => {
      const d = sub(Q[v], Q.goc),
        F = Q.K.vai
      return [dot(d, F.s), dot(d, F.u), dot(d, F.f)]
    }
    J[v] = add(J.goc, trong(J.K.vai, mix(lech(A), lech(B), t)))
    const ch = vuon(J[h], add(mix(A[c], B[c], t), [0, 1, 0], cung * 0.05 * xa(c) * S), Y.dui * S, Y.ong * S, huong(h, g, c))
    J[g] = ch[0]
    J[c] = ch[1]
    J['mui' + s] = add(J[c], J.K['ban' + s].f, 0.13)
    const ta = vuon(
      J[v],
      add(add(mix(A[m], B[m], t), J.K.nguc.f, cung * 0.12 * xa(m) * S), J.K.nguc.s, k * cung * 0.06 * xa(m) * S),
      Y.bap * S,
      Y.cang * S,
      huong(v, e, m),
    )
    J[e] = ta[0]
    J[m] = ta[1]
    J['cong' + s] = A['cong' + s] + (B['cong' + s] - A['cong' + s]) * t
  }
  return J
}

/* ---------- 3. Hình khối: hàm khoảng cách, hòa các khối vào nhau cho mềm ---------- */
// [0] ống: a, b, r1, r2, phình    [1] bầu dục: tâm, khung, bán kính ba chiều
const ong = (a, b, r1, r2, k = 0.02, phinh = 0, cat = null) => ({
  t: 0,
  a,
  d: sub(b, a),
  l2: dot(sub(b, a), sub(b, a)) || 1e-6,
  r1,
  r2,
  k,
  phinh,
  cat,
})
const bau = (c, K, r, k = 0.02) => ({ t: 1, c, K, r, k })
function kc(P, x, y, z) {
  if (P.t === 0) {
    const px = x - P.a[0],
      py = y - P.a[1],
      pz = z - P.a[2],
      d = P.d
    let t = (px * d[0] + py * d[1] + pz * d[2]) / P.l2
    const u = t < 0 ? 0 : t > 1 ? 1 : t
    const qx = px - d[0] * u,
      qy = py - d[1] * u,
      qz = pz - d[2] * u
    let v = sqrt(qx * qx + qy * qy + qz * qz) - (P.r1 + (P.r2 - P.r1) * u + (P.phinh ? P.phinh * sin(PI * sqrt(u)) : 0))
    if (P.cat != null) v = max(v, (t - P.cat) * sqrt(P.l2))
    return v
  }
  const px = x - P.c[0],
    py = y - P.c[1],
    pz = z - P.c[2],
    K = P.K,
    r = P.r,
    a = (px * K.s[0] + py * K.s[1] + pz * K.s[2]) / r[0],
    b = (px * K.u[0] + py * K.u[1] + pz * K.u[2]) / r[1],
    c = (px * K.f[0] + py * K.f[1] + pz * K.f[2]) / r[2]
  const k0 = sqrt(a * a + b * b + c * c),
    k1 = sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (c / r[2]) ** 2)
  return k0 < 1e-6 ? -min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1
}
const khoi = (G, x, y, z, ds = G.p) => {
  let d = 9
  for (const P of ds) {
    const e = kc(P, x, y, z),
      k = P.k,
      h = k - abs(d - e)
    d = min(d, e) - (h > 0 ? (h * h) / (4 * k) : 0)
  }
  if (G.tru)
    for (const P of G.tru) {
      const e = -kc(P, x, y, z),
        k = P.k,
        h = k - abs(d - e)
      d = max(d, e) + (h > 0 ? (h * h) / (4 * k) : 0)
    }
  if (G.phang) {
    const F = G.phang,
      qx = x - F.o[0],
      qy = y - F.o[1],
      qz = z - F.o[2]
    if (!F.gan || qx * qx + qy * qy + qz * qz < F.gan * F.gan) {
      const e = qx * F.n[0] + qy * F.n[1] + qz * F.n[2],
        h = F.k - abs(d - e)
      d = max(d, e) + (F.k && h > 0 ? (h * h) / (4 * F.k) : 0)
    }
  }
  return d
}

// Khung riêng của một cánh tay hay cái chân: chỉ phụ thuộc góc gập, nên tay đưa đi đâu cũng dùng lại được lưới
const khungGap = (a, b, c) => {
  const u = unit(sub(b, a))
  let n = cross(u, sub(c, b))
  if (len(n) < 0.004) n = cross(u, abs(u[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1])
  n = unit(n)
  return { o: b, s: cross(u, n), u, f: n }
}

// nhap: đang kéo, tóc và khuỷu, gối làm tròn vài độ để dùng lại lưới đã có
export function thanhKhoi(J, toc = 'dai', p = {}, nhap = false) {
  const S = J.S,
    r = (v) => v * S,
    K = J.K,
    G = [],
    D = (o, F, v) => add(J[o], trong(F, v.map(r))),
    nu = toc !== 'ngan'
  let bo = 'nguoi',
    kh = null,
    ben = null
  const them = (mau, ds, h, o = {}) => G.push({ mau, bo, ben, kh, p: ds, h: h * S, ...o }),
    tai = (o, F) => ({ o, s: F.s, u: F.u, f: F.f }) // kh: khung riêng của phần thân, ben: tay chân phía nào
  // Áo: thân áo, rồi từng tay áo riêng để tay sát người vẫn tách nét
  const ao = [
    bau(D('nguc', K.nguc, [0, 0.055, -0.004]), K.nguc, [nu ? 0.13 : 0.141, 0.15, nu ? 0.09 : 0.098].map(r)),
    bau(D('eo', K.eo, [0, 0.015, 0]), K.eo, [nu ? 0.108 : 0.122, 0.15, 0.084].map(r), r(0.08)),
    bau(D('hongG', K.eo, [0, 0.022, -0.002]), K.eo, [nu ? 0.153 : 0.147, 0.125, 0.116].map(r), r(0.075)),
  ]
  for (const [s, k] of HAI)
    ao.push(
      ong(D('goc', K.vai, [0.032 * k, -0.034, -0.006]), J['vai' + s], r(0.05), r(0.044), r(0.05)),
      ...(nu ? [bau(D('nguc', K.nguc, [0.056 * k, 0.045, 0.056]), K.nguc, [0.05, 0.052, 0.036].map(r), r(0.055))] : []),
    )
  kh = tai(J.hongG, K.eo)
  them('ao', ao, 0.0135, { phang: { o: D('hongG', K.eo, [0, p.ghe != null ? 0.012 : -0.03, 0]), n: K.eo.u.map((v) => -v), k: r(0.02) } })
  bo = 'tay'
  for (const [s] of HAI) {
    const e = unit(sub(J['tay' + s], J['khuyu' + s]))
    ben = s
    kh = khungGap(J['vai' + s], J['khuyu' + s], J['tay' + s])
    them(
      'ao',
      [ong(J['vai' + s], J['khuyu' + s], r(0.0515), r(0.0405), r(0.03)), ong(J['khuyu' + s], J['tay' + s], r(0.0405), r(0.0335), r(0.03), r(0.002))],
      0.0105,
      { phang: { o: add(J['tay' + s], e, r(-0.006)), n: e, k: r(0.012), gan: r(0.075) }, gap: nhap },
    )
  }
  // Quần: hông riêng, từng ống quần riêng
  bo = 'nguoi'
  ben = null
  kh = tai(J.hongG, K.hong)
  const quan = [bau(D('hongG', K.hong, [0, -0.008, -0.01]), K.hong, [nu ? 0.143 : 0.135, 0.1, 0.103].map(r))]
  for (const [s] of HAI) quan.push(ong(J['hong' + s], mix(J['hong' + s], J['goi' + s], 0.42), r(0.078), r(0.062), r(0.055)))
  them('quan', quan, 0.0135)
  bo = 'chan'
  for (const [s] of HAI) {
    const e = unit(sub(J['co' + s], J['goi' + s]))
    ben = s
    kh = khungGap(J['hong' + s], J['goi' + s], J['co' + s])
    them(
      'quan',
      [
        ong(J['hong' + s], J['goi' + s], r(0.078), r(0.0535), r(0.03), r(0.004)),
        ong(J['goi' + s], J['co' + s], r(0.0535), r(0.041), r(0.035), r(0.005)),
      ],
      0.0115,
      { phang: { o: add(J['co' + s], e, r(-0.012)), n: e, k: r(0.014), gan: r(0.09) }, gap: nhap },
    )
  }
  // Giày: cắt phẳng dưới đế
  for (const [s] of HAI) {
    const B = K['ban' + s],
      c = J['co' + s],
      q = (v) => add(c, trong(B, v.map(r)))
    ben = s
    kh = tai(c, B)
    them(
      'giay',
      [
        bau(q([0, -0.034, 0.05]), B, [0.036, 0.037, 0.105].map(r)),
        bau(q([0, -0.034, 0.108]), B, [0.039, 0.03, 0.052].map(r), r(0.03)),
        ong(q([0, -0.024, -0.008]), q([0, 0.016, -0.004]), r(0.037), r(0.036), r(0.03)),
      ],
      0.0085,
      { phang: { o: q([0, -0.06, 0]), n: B.u.map((v) => -v), k: 0 } },
    )
    them('de', [bau(q([0, -0.061, 0.053]), B, [0.041, 0.02, 0.112].map(r))], 0.0085, { phang: { o: q([0, -0.075, 0]), n: B.u.map((v) => -v), k: 0 } })
  }
  // Cổ, đầu, tai, mũi
  const H = K.dau,
    h = (v) => add(J.dau, trong(H, v.map(r)))
  bo = 'mat'
  ben = null
  kh = tai(J.dau, H)
  them('da', matNguoi(J, H, r, h), 0.0072)
  // Bàn tay; tay đút túi thì không vẽ
  bo = 'tay'
  for (const [s] of HAI) {
    if (p[s]?.tay?.tui) continue
    const T = K['tay' + s],
      c = J['tay' + s],
      q = (v) => add(c, trong(T, v.map(r))),
      g = J['cong' + s],
      k = T.k,
      ng = khungCong(T, g)
    ben = s
    kh = tai(c, T)
    const goc = q([0, 0.076, 0.003]),
      gg = (v) => add(goc, trong(ng, v.map(r)))
    them(
      'da',
      [
        ong(add(c, T.u, r(-0.02)), q([0, 0.02, 0]), r(0.0235), r(0.0225), r(0.012)),
        bau(q([0, 0.045, 0]), T, [0.032, 0.041, 0.0155].map(r), r(0.02)),
        bau(gg([0, 0.028, 0.002]), ng, [0.0295, 0.044, 0.0112].map(r), r(0.018)),
        ong(q([-0.024 * k, 0.022, 0.006]), q([-0.042 * k, 0.062, 0.017]), r(0.0112), r(0.0082), r(0.014)),
      ],
      0.0066,
    )
  }
  // Tóc
  const mu = [
      bau(h([0, 0.034, -0.02]), H, [0.083, 0.086, 0.089].map(r)),
      toc === 'ngan'
        ? bau(h([0, 0.0, -0.036]), H, [0.0765, 0.07, 0.066].map(r), r(0.04))
        : bau(h([0, -0.02, -0.032]), H, [0.079, 0.088, 0.073].map(r), r(0.05)),
    ],
    tru =
      toc === 'ngan'
        ? [bau(h([0, -0.058, 0.074]), H, [0.09, 0.094, 0.08].map(r), r(0.012))]
        : [bau(h([0, -0.054, 0.094]), H, [0.065, 0.098, 0.062].map(r), r(0.012))]
  if (toc === 'dai') {
    let L = add(J.goc, trong(K.vai, [0, -0.085, -0.088].map(r))),
      N = K.vai.s
    const w = r(0.034)
    if (nhap) {
      const tron = (v, b) => Math.round(v / b) * b,
        F = { o: J.dau, ...H },
        a = vaoKhung(F, L),
        n = huongKhung(F, N)
      L = add(
        J.dau,
        trong(
          H,
          a.map((v) => tron(v, 0.024)),
        ),
      )
      N = unit(
        trong(
          H,
          n.map((v) => tron(v, 0.16)),
        ),
      )
    }
    for (const k of [-1, 0, 1]) mu.push(ong(add(h([0.03 * k, -0.03, -0.052]), N, 0), add(L, N, w * k), r(0.05), r(0.03), r(0.055), r(0.008)))
    for (const k of [-1, 1]) mu.push(ong(h([0.066 * k, -0.005, -0.014]), h([0.064 * k, -0.115, -0.018]), r(0.02), r(0.012), r(0.03)))
  }
  if (toc === 'bui') mu.push(bau(h([0, 0.112, -0.066]), H, [0.041, 0.039, 0.041].map(r), r(0.012)))
  if (toc === 'ngan') mu.push(bau(h([0.014, 0.094, 0.03]), H, [0.064, 0.027, 0.052].map(r), r(0.045)))
  bo = 'mat'
  ben = null
  kh = tai(J.dau, H)
  them('toc', mu, 0.0068, { tru })
  bo = 'tay'
  if (p.ly) {
    const w = ry(p.ly, p.xoay ?? 0),
      c = [(w[0] + (p.x ?? 0)) * S, w[1] * S, (w[2] + (p.z ?? 0)) * S]
    kh = tai(c, khung(0))
    them('giay', [ong(add(c, [0, 1, 0], r(-0.03)), add(c, [0, 1, 0], r(0.035)), r(0.03), r(0.036), 0.01)], 0.008, {
      phang: { o: add(c, [0, 1, 0], r(0.05)), n: [0, 1, 0], k: 0 },
    })
  }
  return G
}
const matNguoi = (J, H, r, h) => [
  ong(add(J.goc, J.K.vai.u, r(-0.03)), h([0, -0.045, -0.018]), r(0.047), r(0.041), r(0.02)),
  bau(h([0, 0.022, -0.008]), H, [0.073, 0.086, 0.084].map(r), r(0.025)),
  bau(h([0, -0.032, 0.014]), H, [0.061, 0.071, 0.064].map(r), r(0.04)),
  bau(h([0, -0.083, 0.04]), H, [0.028, 0.021, 0.024].map(r), r(0.035)),
  bau(h([0, -0.024, 0.081]), H, [0.0095, 0.012, 0.0125].map(r), r(0.014)),
  bau(h([-0.071, -0.008, -0.004]), H, [0.01, 0.022, 0.014].map(r), r(0.008)),
  bau(h([0.071, -0.008, -0.004]), H, [0.01, 0.022, 0.014].map(r), r(0.008)),
]
const khungCong = (T, g) => {
  const c = cos(g),
    s = sin(g)
  return {
    s: T.s,
    u: add(
      T.u.map((v) => v * c),
      T.f,
      s,
    ),
    f: add(
      T.f.map((v) => v * c),
      T.u,
      -s,
    ),
  }
}

/* ---------- 4. Bọc lưới tam giác quanh khối ---------- */
function bien(G) {
  const lo = [9, 9, 9],
    hi = [-9, -9, -9],
    nới = (p, r) => {
      for (let i = 0; i < 3; i++) {
        lo[i] = min(lo[i], p[i] - r)
        hi[i] = max(hi[i], p[i] + r)
      }
    }
  for (const P of G.p) {
    if (P.t === 0) {
      const r = max(P.r1, P.r2) + P.phinh
      nới(P.a, r)
      nới(add(P.a, P.d), r)
    } else nới(P.c, max(...P.r))
  }
  const e = G.h * 2.5
  return [lo.map((v) => v - e), hi.map((v) => v + e)]
}
// Khoảng cách từ một điểm tới bề mặt gần nhất trong các phần thân đã chọn, âm là nằm bên trong
export function doKhoang(Gs) {
  const B = Gs.map(bien)
  return (v) => {
    let d = 9
    for (let i = 0; i < Gs.length; i++) {
      const [l, u] = B[i],
        a = hypot(max(l[0] - v[0], 0, v[0] - u[0]), max(l[1] - v[1], 0, v[1] - u[1]), max(l[2] - v[2], 0, v[2] - u[2]))
      if (a < d) d = min(d, khoi(Gs[i], v[0], v[1], v[2]))
    }
    return d
  }
}
export function bocLuoi(G) {
  const [lo, hi] = bien(G),
    h = G.h,
    nx = Math.ceil((hi[0] - lo[0]) / h) + 1,
    ny = Math.ceil((hi[1] - lo[1]) / h) + 1,
    nz = Math.ceil((hi[2] - lo[2]) / h) + 1,
    sx = 1,
    sy = nx,
    sz = nx * ny,
    V = new Float32Array(nx * ny * nz).fill(9)
  const B = 4,
    xa = B * h * 0.87 * 1.6,
    km = max(...G.p.map((P) => P.k)),
    E0 = new Float64Array(G.p.length),
    gan = [] // bỏ qua các ô nằm xa bề mặt; trong mỗi ô chỉ tính những khối ở gần
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const mx = lo[0] + (i + 1.5) * h,
          my = lo[1] + (j + 1.5) * h,
          mz = lo[2] + (k + 1.5) * h,
          d = khoi(G, mx, my, mz),
          far = abs(d) > xa
        if (!far) {
          let e = 9
          for (let g = 0; g < E0.length; g++) {
            E0[g] = kc(G.p[g], mx, my, mz)
            if (E0[g] < e) e = E0[g]
          }
          gan.length = 0
          for (let g = 0; g < E0.length; g++) if (E0[g] < e + km + xa * 1.8) gan.push(G.p[g])
        }
        for (let c = k; c < min(nz, k + B); c++)
          for (let b = j; b < min(ny, j + B); b++)
            for (let a = i; a < min(nx, i + B); a++) V[a + b * sy + c * sz] = far ? d : khoi(G, lo[0] + a * h, lo[1] + b * h, lo[2] + c * h, gan)
      }
  const id = new Int32Array(nx * ny * nz).fill(-1),
    P = [],
    N = [],
    T = [],
    O = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz],
    E = [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
      [0, 2],
      [1, 3],
      [4, 6],
      [5, 7],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ]
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const o = i + j * sy + k * sz
        let m = 0
        for (let c = 0; c < 8; c++) if (V[o + O[c]] < 0) m++
        if (!m || m === 8) continue
        let x = 0,
          y = 0,
          z = 0,
          n = 0
        for (const [a, b] of E) {
          const u = V[o + O[a]],
            v = V[o + O[b]]
          if (u < 0 === v < 0) continue
          const t = u / (u - v),
            ax = a & 1,
            ay = (a >> 1) & 1,
            az = a >> 2
          x += ax + ((b & 1) - ax) * t
          y += ay + (((b >> 1) & 1) - ay) * t
          z += az + ((b >> 2) - az) * t
          n++
        }
        id[o] = P.length / 3
        P.push(lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h)
      }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = i + j * sy + k * sz,
          a = V[o] < 0
        for (const [s, p, q] of [
          [sx, sy, sz],
          [sy, sz, sx],
          [sz, sx, sy],
        ]) {
          if (a === V[o + s] < 0) continue
          const A = id[o],
            Bb = id[o - p],
            C = id[o - p - q],
            Dd = id[o - q]
          if (A < 0 || Bb < 0 || C < 0 || Dd < 0) continue
          a ? T.push(A, Bb, C, A, C, Dd) : T.push(A, C, Bb, A, Dd, C)
        }
      }
  const e = h * 0.35
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i],
      y = P[i + 1],
      z = P[i + 2],
      a = khoi(G, x + e, y - e, z - e),
      b = khoi(G, x - e, y - e, z + e),
      c = khoi(G, x - e, y + e, z - e),
      d = khoi(G, x + e, y + e, z + e),
      n = unit([a - b - c + d, -a - b + c + d, -a + b - c + d])
    N.push(...n)
  }
  return { mau: G.mau, bo: G.bo, P: new Float32Array(P), N: new Float32Array(N), T: new Uint32Array(T), A: new Float32Array(P.length / 3).fill(1) }
}
// Lưới bọc trong khung riêng của từng phần thân rồi giữ lại. Dáng đổi mà phần đó không gập khác đi thì chỉ dời và xoay lưới cũ
const TAM = [0.022, 0.05, 0.1],
  NANG = [1, 0.7, 0.45],
  khoLuoi = new Map()
const vaoKhung = (F, v) => {
    const d = sub(v, F.o)
    return [dot(d, F.s), dot(d, F.u), dot(d, F.f)]
  },
  huongKhung = (F, v) => [dot(v, F.s), dot(v, F.u), dot(v, F.f)]
const GAP = PI / 60
function rieng(G) {
  const F = G.kh,
    K2 = (K) => ({ s: huongKhung(F, K.s), u: huongKhung(F, K.u), f: huongKhung(F, K.f) }),
    khoi2 = (P) => (P.t === 0 ? { ...P, a: vaoKhung(F, P.a), d: huongKhung(F, P.d) } : { ...P, c: vaoKhung(F, P.c), K: K2(P.K) })
  const kq = {
    mau: G.mau,
    bo: G.bo,
    h: G.h,
    p: G.p.map(khoi2),
    tru: G.tru?.map(khoi2),
    phang: G.phang && { ...G.phang, o: vaoKhung(F, G.phang.o), n: huongKhung(F, G.phang.n) },
  }
  if (G.gap) {
    const d = kq.p[1].d,
      l = hypot(d[0], d[1]),
      g = Math.atan2(d[0], d[1]),
      t = Math.round(g / GAP) * GAP,
      quay = (v) => {
        const c = cos(t - g),
          e = sin(t - g)
        return [v[0] * c + v[1] * e, v[1] * c - v[0] * e, 0]
      }
    kq.p[1].a = [0, 0, 0]
    kq.p[0].d = [0, len(kq.p[0].d), 0]
    kq.p[0].a = [0, -kq.p[0].d[1], 0]
    kq.p[1].d = [sin(t) * l, cos(t) * l, 0]
    kq.phang.o = quay(kq.phang.o)
    kq.phang.n = quay(kq.phang.n)
  }
  return kq
}
// suat: { con, thieu, cu }. Đang kéo mà phần này chưa có lưới đúng, lại đã hết suất của hình này, thì mượn lưới gần nhất của chính nó
function bocNho(G, suat = null, cho = 0) {
  const L0 = rieng(G),
    khoa = JSON.stringify(L0, (_, v) => (typeof v === 'number' ? Math.round(v * 5e3) : v))
  let L = khoLuoi.get(khoa)
  if (suat && !L) {
    const cu = suat.cu.get(cho)
    if (cu && suat.con <= 0) {
      suat.thieu = true
      return dat3(G, cu)
    }
    if (cu) suat.con--
  }
  if (!L) {
    L = bocLuoi(L0)
    const n = L.P.length / 3,
      D = new Float32Array(n * 3)
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        const e = TAM[k]
        D[i * 3 + k] = min(e, khoi(L0, L.P[i * 3] + L.N[i * 3] * e, L.P[i * 3 + 1] + L.N[i * 3 + 1] * e, L.P[i * 3 + 2] + L.N[i * 3 + 2] * e))
      }
    L.D = D
    if (khoLuoi.size > 240) khoLuoi.delete(khoLuoi.keys().next().value)
  } else khoLuoi.delete(khoa)
  khoLuoi.set(khoa, L)
  suat?.cu.set(cho, L)
  return dat3(G, L)
}
function dat3(G, L) {
  const { o, s, u, f } = G.kh,
    m = L.P.length,
    P = new Float32Array(m),
    N = new Float32Array(m)
  for (let i = 0; i < m; i += 3) {
    const a = L.P[i],
      b = L.P[i + 1],
      c = L.P[i + 2],
      d = L.N[i],
      e = L.N[i + 1],
      g = L.N[i + 2]
    for (let k = 0; k < 3; k++) {
      P[i + k] = o[k] + s[k] * a + u[k] * b + f[k] * c
      N[i + k] = s[k] * d + u[k] * e + f[k] * g
    }
  }
  return { mau: G.mau, bo: G.bo, ben: G.ben, P, N, T: L.T, D: L.D, A: new Float32Array(m / 3) }
}
// Bóng khuất ở chỗ hai khối áp vào nhau (nách, kẽ chân, dưới cằm)
function khuat(L, Gs, nhap) {
  const B = Gs.map(bien)
  L.forEach((M, m) => {
    const P = M.P,
      N = M.N,
      n = M.A.length
    let x0 = 9,
      y0 = 9,
      z0 = 9,
      x1 = -9,
      y1 = -9,
      z1 = -9
    for (let i = 0; i < P.length; i += 3) {
      x0 = min(x0, P[i])
      x1 = max(x1, P[i])
      y0 = min(y0, P[i + 1])
      y1 = max(y1, P[i + 1])
      z0 = min(z0, P[i + 2])
      z1 = max(z1, P[i + 2])
    }
    const e = 0.1,
      gan = []
    Gs.forEach((G, g) => {
      const [l, u] = B[g]
      if (g !== m && l[0] < x1 + e && u[0] > x0 - e && l[1] < y1 + e && u[1] > y0 - e && l[2] < z1 + e && u[2] > z0 - e) gan.push([G, l, u])
    })
    for (let i = 0; i < n; i++) {
      if (
        nhap &&
        i & 1 &&
        abs(P[i * 3] - P[i * 3 - 3]) + abs(P[i * 3 + 1] - P[i * 3 - 2]) + abs(P[i * 3 + 2] - P[i * 3 - 1]) < 0.022 &&
        N[i * 3] * N[i * 3 - 3] + N[i * 3 + 1] * N[i * 3 - 2] + N[i * 3 + 2] * N[i * 3 - 1] > 0.9
      ) {
        M.A[i] = M.A[i - 1]
        continue
      }
      let o = 0
      for (let k = 0; k < 3; k++) {
        const s = TAM[k]
        if (nhap && k !== 1) {
          o += ((s - M.D[i * 3 + k]) / s) * NANG[k]
          continue
        }
        const a = P[i * 3] + N[i * 3] * s,
          b = P[i * 3 + 1] + N[i * 3 + 1] * s,
          c = P[i * 3 + 2] + N[i * 3 + 2] * s,
          d0 = M.D[i * 3 + k]
        let d = d0
        for (const [G, l, u] of gan) {
          if (a < l[0] || b < l[1] || c < l[2] || a > u[0] || b > u[1] || c > u[2]) continue
          d = min(d, khoi(G, a, b, c))
        }
        o += ((s - d) / s) * NANG[k] + (nhap ? ((d0 - d) / s) * 1.45 : 0)
      }
      M.A[i] = max(0, 1 - o * 0.52)
    }
  })
}
export function dungNguoi(p, { bodyM = 1.6, toc = 'dai', min_: tho = 1, khop = null, nhap = false, suat = null } = {}) {
  const J = khop ?? dungKhop(p, bodyM),
    Gs = thanhKhoi(J, toc, p, nhap)
  if (tho !== 1) for (const g of Gs) g.h *= tho
  const L = Gs.map((G) => bocNho(G, suat, G.mau + G.bo + (G.ben ?? '')))
  khuat(L, Gs, nhap)
  return { J, L, M: netMat(J) }
}
function netMat(J) {
  const r = (v) => v * J.S,
    H = J.K.dau,
    h = (v) => add(J.dau, trong(H, v.map(r))),
    G = { p: matNguoi(J, H, r, h) }
  const cham = (x, y) => {
    let z = 0.14
    for (let i = 0; i < 24; i++) {
      const q = h([x, y, z]),
        d = khoi(G, ...q) / J.S
      if (d < 0.0004) break
      z -= d * 0.9
    }
    return h([x, y, z + 0.0012])
  }
  const tron = (cx, cy, a, b, n = 14) => Array.from({ length: n }, (_, i) => cham(cx + a * cos((2 * PI * i) / n), cy + b * sin((2 * PI * i) / n))),
    net = (ds) => ds.map(([x, y]) => cham(x, y)),
    hai = (f) => [f(-1), f(1)]
  return {
    mat: hai((k) => ({ tam: cham(0.0265 * k, 0.003), vien: tron(0.0265 * k, 0.003, 0.0062, 0.0092) })),
    sang: hai((k) => ({ tam: cham(0.0265 * k, 0.003), vien: tron(0.0265 * k + 0.0022, 0.0068, 0.0019, 0.0024, 8) })),
    may: hai((k) =>
      net([
        [0.0165 * k, 0.0235],
        [0.026 * k, 0.0275],
        [0.0365 * k, 0.0235],
      ]),
    ),
    mieng: net([
      [-0.0165, -0.0515],
      [-0.009, -0.0565],
      [0, -0.058],
      [0.009, -0.0565],
      [0.0165, -0.0515],
    ]),
    ma: hai((k) => ({ tam: cham(0.04 * k, -0.027), vien: tron(0.04 * k, -0.027, 0.0125, 0.0085) })),
    huong: H.f,
  }
}
export function hopKhoi(c, s, mau = 'do') {
  const [x, y, z] = s.map((v) => v / 2),
    P = [],
    N = [],
    T = []
  for (const [n, u, v, a, b, d] of [
    [[0, 0, 1], [1, 0, 0], [0, 1, 0], x, y, z],
    [[0, 0, -1], [-1, 0, 0], [0, 1, 0], x, y, z],
    [[1, 0, 0], [0, 0, -1], [0, 1, 0], z, y, x],
    [[-1, 0, 0], [0, 0, 1], [0, 1, 0], z, y, x],
    [[0, 1, 0], [1, 0, 0], [0, 0, -1], x, z, y],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1], x, z, y],
  ]) {
    const o = P.length / 3
    for (const [p, q] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      P.push(
        c[0] + n[0] * d + u[0] * a * p + v[0] * b * q,
        c[1] + n[1] * d + u[1] * a * p + v[1] * b * q,
        c[2] + n[2] * d + u[2] * a * p + v[2] * b * q,
      )
      N.push(...n)
    }
    T.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  return { mau, P: new Float32Array(P), N: new Float32Array(N), T: new Uint32Array(T), A: new Float32Array(P.length / 3).fill(1) }
}

/* ---------- 5. Tô màu ---------- */
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const dai = (toi, vua, sang) => {
  const a = hex(toi),
    b = hex(vua),
    c = hex(sang),
    L = new Uint8ClampedArray(256 * 3)
  for (let i = 0; i < 256; i++) {
    const t = i / 255,
      [p, q, u] = t < 0.62 ? [a, b, t / 0.62] : [b, c, (t - 0.62) / 0.38],
      e = t < 0.62 ? u * u * (3 - 2 * u) * 0.5 + u * 0.5 : u
    for (let k = 0; k < 3; k++) L[i * 3 + k] = p[k] + (q[k] - p[k]) * e
  }
  return L
}
const DA = dai('#B9745C', '#F0BFA0', '#FFE3CF'),
  GIAY = dai('#9C949C', '#EDE8E6', '#FFFFFF'),
  DE = dai('#A79FA4', '#F4F0EE', '#FFFFFF')
export const MAU = {
  hong: {
    ao: dai('#8E2F55', '#E27A9C', '#FFC2D3'),
    quan: dai('#2E3C5C', '#5F7BA6', '#A9C0DF'),
    toc: dai('#22120F', '#4A2E27', '#8A6152'),
    da: DA,
    giay: GIAY,
    de: DE,
    net: '#3A1626',
  },
  xanh: {
    ao: dai('#1F5266', '#4FA3B8', '#B2E2EC'),
    quan: dai('#77654F', '#D9C6A8', '#FBF0DC'),
    toc: dai('#14100F', '#2F2724', '#6B5D55'),
    da: DA,
    giay: GIAY,
    de: DE,
    net: '#12303B',
  },
  vang: {
    ao: dai('#9A5E12', '#F0B740', '#FFE9A8'),
    quan: dai('#2B2A33', '#565564', '#9694A6'),
    toc: dai('#3A1D12', '#7A4327', '#BD8360'),
    da: DA,
    giay: GIAY,
    de: DE,
    net: '#3B2408',
  },
}
const TT = dai('#8B8790', '#E9E5E4', '#FFFFFF'),
  TT2 = dai('#7E7A84', '#D9D4D5', '#FBF9F8')
export const TUONG = { ao: TT, quan: TT2, toc: TT2, da: TT, giay: TT2, de: TT2, net: '#4A4550' }
const DO = dai('#8E8279', '#D8CCC1', '#F6EFE8')
for (const m of [...Object.values(MAU), TUONG]) {
  m.do = DO
  m.may = dai('#0C0C12', '#23232C', '#5A5A6A')
}

/* ---------- 6. Vẽ tam giác lên ảnh, có chiều sâu ---------- */
// may(x, y, z) trả [cột, hàng, khoảng cách tới máy, hệ số chia]; cột và hàng tính bằng điểm ảnh
// sang: hướng tới nguồn sáng. gat: 0 sáng mềm, 1 nắng gắt, bên khuất nắng sẫm hẳn và chỗ hứng nắng sáng rực
export function veLuoi(nhom, may, W, H, { sang = [-0.55, 0.72, 0.62], gat = 0, haiMat = false } = {}) {
  const Z = new Float32Array(W * H).fill(1e9),
    C = new Uint8ClampedArray(W * H * 4),
    I = new Uint8Array(W * H),
    l = unit(sang)
  let ma = 0
  for (const { L, mau, mauBo } of nhom)
    for (const M of L) {
      const lut = (mauBo?.(M.bo) ?? mau)[M.mau] ?? mau.ao,
        n = M.P.length / 3,
        X = new Float32Array(n),
        Y = new Float32Array(n),
        D = new Float32Array(n),
        S = new Float32Array(n)
      ma = (ma % 250) + 1
      for (let i = 0; i < n; i++) {
        const q = may(M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2])
        X[i] = q[0]
        Y[i] = q[1]
        D[i] = q[2]
        const a = M.N[i * 3],
          b = M.N[i * 3 + 1],
          c = M.N[i * 3 + 2],
          nl = a * l[0] + b * l[1] + c * l[2],
          df = nl * 0.5 + 0.5,
          k = M.A[i],
          mem = 0.1 + 0.72 * df * sqrt(df) + 0.2 * (b * 0.5 + 0.5),
          v = gat ? mem + (0.24 + 0.2 * (b * 0.5 + 0.5) + 0.62 * max(0, nl) ** 0.8 - mem) * gat : mem
        S[i] = max(0, min(1, v * (0.36 + 0.64 * k) + 0.02)) * 255
      }
      const T = M.T
      for (let t = 0; t < T.length; t += 3) {
        const a = T[t],
          b = T[t + 1],
          c = T[t + 2],
          x0 = X[a],
          y0 = Y[a],
          x1 = X[b],
          y1 = Y[b],
          x2 = X[c],
          y2 = Y[c],
          S2 = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if (S2 >= 0 && !(haiMat && S2 > 0)) continue // mặt sau
        const xa = max(0, Math.ceil(min(x0, x1, x2) - 0.5)),
          xb = min(W - 1, Math.floor(max(x0, x1, x2) - 0.5)),
          ya = max(0, Math.ceil(min(y0, y1, y2) - 0.5)),
          yb = min(H - 1, Math.floor(max(y0, y1, y2) - 0.5))
        if (xa > xb || ya > yb) continue
        const iS = 1 / S2,
          ax = (y2 - y0) * iS,
          ay = (x0 - x2) * iS,
          bx = (y0 - y1) * iS,
          by = (x1 - x0) * iS,
          da = D[a],
          db = D[b] - da,
          dc = D[c] - da,
          sa = S[a],
          sb = S[b] - sa,
          sc = S[c] - sa
        for (let y = ya; y <= yb; y++) {
          const py = y + 0.5 - y0,
            dx = xa + 0.5 - x0
          let w1 = dx * ax + py * ay,
            w2 = dx * bx + py * by,
            o = y * W + xa
          for (let x = xa; x <= xb; x++, o++, w1 += ax, w2 += bx) {
            if (w1 < -1e-5 || w2 < -1e-5 || w1 + w2 > 1.00001) continue
            const d = da + w1 * db + w2 * dc
            if (d >= Z[o]) continue
            Z[o] = d
            I[o] = ma
            const s = (sa + w1 * sb + w2 * sc) | 0,
              q = o * 4
            C[q] = lut[s * 3]
            C[q + 1] = lut[s * 3 + 1]
            C[q + 2] = lut[s * 3 + 2]
            C[q + 3] = 255
          }
        }
      }
    }
  return { Z, C, I, W, H }
}

// Phần nằm sau một phần khác thì sẫm lại sát mép, để tay chân cùng màu vẫn tách rõ
export function tachNet(R, rong, manh = 0.5, nhe = false) {
  const { Z, C, W, H } = R,
    v = []
  // Ô nào mà cả vùng quanh nó gần như phẳng thì không có mép để tô, bỏ qua cả ô
  const O = 8,
    ox = Math.ceil(W / O),
    oy = Math.ceil(H / O),
    gan = new Float32Array(ox * oy).fill(1e9),
    xa = new Float32Array(ox * oy).fill(-1),
    tam = Math.ceil((rong * 0.8 + 1) / O),
    bo = new Uint8Array(ox * oy)
  if (!nhe)
    for (let y = 0; y < H; y++) {
      const r = (y >> 3) * ox
      for (let x = 0; x < W; x++) {
        const z = Z[y * W + x]
        if (z > 1e8) continue
        const b = r + (x >> 3)
        if (z < gan[b]) gan[b] = z
        if (z > xa[b]) xa[b] = z
      }
    }
  if (!nhe)
    for (let j = 0; j < oy; j++)
      for (let i = 0; i < ox; i++) {
        const b = j * ox + i
        if (xa[b] < 0) {
          bo[b] = 1
          continue
        }
        let g = 1e9
        for (let q = max(0, j - tam); q <= min(oy - 1, j + tam); q++)
          for (let p = max(0, i - tam); p <= min(ox - 1, i + tam); p++) if (gan[q * ox + p] < g) g = gan[q * ox + p]
        if (xa[b] - g <= 0.018) bo[b] = 1
      }
  for (const [f, w] of nhe
    ? [[0.5, 1.7]]
    : [
        [0.35, 1],
        [0.8, 0.7],
      ])
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI + f
      v.push([Math.round(cos(a) * rong * f), Math.round(sin(a) * rong * f), w])
    }
  const g = max(1, Math.round(rong * 0.5))
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (bo[(y >> 3) * ox + (x >> 3)]) {
        x |= 7
        continue
      }
      const o = y * W + x,
        z = Z[o]
      if (z > 1e8) continue
      if (nhe) {
        const e = z - 0.018,
          l = x >= g ? Z[o - g] : 1e9,
          r = x < W - g ? Z[o + g] : 1e9,
          t = y >= g ? Z[o - g * W] : 1e9,
          d = y < H - g ? Z[o + g * W] : 1e9
        if (l > e && r > e && t > e && d > e) continue
      }
      let k = 0
      for (const [a, b, w] of v) {
        const i = x + a,
          j = y + b
        if (i < 0 || j < 0 || i >= W || j >= H) continue
        const e = z - Z[j * W + i]
        if (e > 0.018) k += w * min(1, (e - 0.018) / 0.05)
      }
      if (!k) continue
      const m = 1 - min(1, k / 7.5) * manh,
        q = o * 4
      C[q] *= m + (1 - m) * 0.16
      C[q + 1] *= m
      C[q + 2] *= m + (1 - m) * 0.08
    }
}
export function veMat(ctx, R, M, may, mau, ti = 1) {
  // ti: số điểm ảnh của ctx trên một điểm ảnh của R
  const thay = (v, e = 0.012) => {
      const q = may(...v),
        i = Math.round(q[0]),
        j = Math.round(q[1])
      return i >= 0 && j >= 0 && i < R.W && j < R.H && R.Z[j * R.W + i] > q[2] - e
    },
    P = (v) => {
      const q = may(...v)
      return [q[0] * ti, q[1] * ti]
    }
  const ve = (ds, kin) => {
      ctx.beginPath()
      ds.forEach((v, i) => {
        const [a, b] = P(v)
        i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)
      })
      if (kin) ctx.closePath()
    },
    thuan = (ds) => {
      let a = 0
      const q = ds.map(P)
      for (let i = 0; i < q.length; i++) {
        const [x0, y0] = q[i],
          [x1, y1] = q[(i + 1) % q.length]
        a += x0 * y1 - x1 * y0
      }
      return a < 0
    }
  const c = may(...M.mat[0].tam),
    day = abs(may(M.mat[0].tam[0], M.mat[0].tam[1] + 0.01, M.mat[0].tam[2])[1] - c[1]) * 100 * ti // điểm ảnh trên một mét tại mặt
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const m of M.ma)
    if (thay(m.tam) && thuan(m.vien)) {
      ve(m.vien, 1)
      ctx.fillStyle = 'rgba(232,98,110,.26)'
      ctx.fill()
    }
  ctx.fillStyle = mau.net
  M.mat.forEach((m, i) => {
    if (!thay(m.tam) || !thuan(m.vien)) return
    ve(m.vien, 1)
    ctx.fillStyle = mau.net
    ctx.fill()
    if (day > 330) {
      ve(M.sang[i].vien, 1)
      ctx.fillStyle = '#fff'
      ctx.fill()
    }
    if (thay(M.may[i][1])) {
      ve(M.may[i])
      ctx.lineWidth = max(0.7, 0.0046 * day)
      ctx.strokeStyle = mau.net
      ctx.globalAlpha = 0.62
      ctx.stroke()
      ctx.globalAlpha = 1
    }
  })
  const mieng = M.mieng.filter((v) => thay(v, 0.006))
  if (mieng.length > 2) {
    ve(mieng)
    ctx.lineWidth = max(0.8, 0.005 * day)
    ctx.strokeStyle = '#A8434E'
    ctx.stroke()
  }
}

/* ---------- 7. Đồ tựa đơn giản cho hình nhỏ và sa bàn ---------- */
export function doTua(loai, rong = 1) {
  const h = hopKhoi,
    w = rong
  if (loai === 'ghe')
    return [
      h([0, 0.415, -0.05], [0.95 * w, 0.07, 0.42]),
      h([-0.4 * w, 0.19, -0.05], [0.06, 0.38, 0.36]),
      h([0.4 * w, 0.19, -0.05], [0.06, 0.38, 0.36]),
    ]
  if (loai === 'ghelung')
    return [...doTua('ghe', rong), h([0, 0.7, -0.29], [0.95 * w, 0.34, 0.05]), ...[-0.4, 0.4].map((x) => h([x * w, 0.5, -0.3], [0.05, 0.2, 0.04]))]
  if (loai === 'bac')
    return [h([0, 0.075, 0.1], [1.3 * w, 0.15, 1.3]), h([0, 0.225, -0.05], [1.3 * w, 0.15, 1.0]), h([0, 0.375, -0.2], [1.3 * w, 0.15, 0.7])]
  if (loai === 'tuong') return [h([0, 1.05, -0.24], [1.35 * w, 2.1, 0.06])]
  if (loai === 'tuongben') return [h([0.36, 1.05, -0.05], [0.06, 2.1, 0.8])]
  if (loai === 'cuaso')
    return [
      h([-0.52, 1.05, 0.2], [0.07, 2.1, 0.07]),
      h([-0.52, 0.55, -0.18], [0.09, 0.05, 0.84]),
      h([-0.52, 2.08, -0.18], [0.07, 0.07, 0.84]),
      h([-0.52, 1.05, -0.57], [0.07, 2.1, 0.07]),
    ]
  if (loai === 'cuasotua')
    return [
      h([-0.37, 1.05, 0.02], [0.07, 2.1, 0.09]),
      h([-0.37, 0.55, 0.42], [0.09, 0.05, 0.8]),
      h([-0.37, 2.08, 0.42], [0.07, 0.07, 0.8]),
      h([-0.37, 1.05, 0.8], [0.07, 2.1, 0.07]),
    ]
  if (loai === 'lancan')
    return [
      h([0, 1.0, -0.4], [1.5, 0.06, 0.07]),
      h([0, 0.55, -0.4], [1.5, 0.035, 0.035]),
      h([0, 0.12, -0.4], [1.5, 0.035, 0.035]),
      ...[-0.7, 0, 0.7].map((x) => h([x, 0.5, -0.4], [0.05, 1.0, 0.05])),
    ]
  if (loai === 'lancanben')
    return [
      h([0.36, 1.0, -0.05], [0.07, 0.06, 1.2]),
      h([0.36, 0.55, -0.05], [0.035, 0.035, 1.2]),
      ...[-0.6, 0.5].map((z) => h([0.36, 0.5, z], [0.05, 1.0, 0.05])),
    ]
  if (loai === 'ban')
    return [
      h([0, 0.735, 0.52], [0.85, 0.035, 0.5]),
      h([0, 0.36, 0.52], [0.07, 0.72, 0.07]),
      h([0, 0.415, -0.12], [0.46, 0.05, 0.42]),
      ...[-0.19, 0.19].map((x) => h([x, 0.2, -0.28], [0.04, 0.4, 0.04])),
    ]
  return []
}

export function latNguoi(N) {
  const v = (a) => [-a[0], a[1], a[2]],
    P3 = (F) => {
      const R = F.slice()
      for (let i = 0; i < R.length; i += 3) R[i] = -R[i]
      return R
    },
    m = (o) => (Array.isArray(o) ? (typeof o[0] === 'number' ? v(o) : o.map(m)) : { tam: v(o.tam), vien: [...o.vien].reverse().map(v) })
  const J = {}
  for (const k in N.J) J[k] = Array.isArray(N.J[k]) ? v(N.J[k]) : N.J[k]
  return { J, M: N.M && Object.fromEntries(Object.entries(N.M).map(([k, o]) => [k, k === 'huong' ? v(o) : m(o)])), L: latLuoi(N.L, P3) }
}
export const latLuoi = (
  L,
  P3 = (F) => {
    const R = F.slice()
    for (let i = 0; i < R.length; i += 3) R[i] = -R[i]
    return R
  },
) =>
  L.map((M) => {
    const T = M.T.slice()
    for (let i = 0; i < T.length; i += 3) {
      const a = T[i + 1]
      T[i + 1] = T[i + 2]
      T[i + 2] = a
    }
    return { ...M, P: P3(M.P), N: P3(M.N), T }
  })
