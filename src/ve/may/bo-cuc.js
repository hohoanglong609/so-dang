// Chín bố cục cho người không chuyên. Mỗi bố cục: một điều đừng làm, cách cầm máy, các mốc canh theo lưới.
// Nguồn đối chiếu:
//   Video "4 bố cục chụp ảnh vạn năng" (@hadu.thichdichoi): nửa người, toàn thân, ngồi, ngồi xổm.
//   Joseph Mak, Portrait Photography Composition: mắt ở vạch trên, không cắt ngang khớp, chừa trống phía đang nhìn, nhóm so le đầu.
//   Zoner, Foundations of Portrait Composition: toàn thân thì hạ máy ngang hông. GudoCam: chọn khoảng cách trước rồi mới zoom.
//   Rosie Parsons: ngồi thì xoay gối sang bên, máy ngang mắt hoặc cao hơn một chút.
//   Ward và cộng sự, JAMA Facial Plastic Surgery 2018: chụp cách 30 cm làm mũi rộng thêm khoảng 30%.
import { DANG } from './dang.js'
import { canhVach, catDuoi, cotDung, MAY_CAO, mocNguoi, phanKhung } from './khung-rieng.js'
import { caoMay } from './tinh-khung.js'
import { buocSang } from './chieu-sau.js'
export const BO_CUC = {
  toan_than: {
    ten: 'Toàn thân cao hơn',
    mau: ['dung-tay-dut-tui', 'pho', -0.42, 2.95],
    dung: ['thap', 'Đừng để máy sát đất rồi chĩa ngược lên', 'Chân phình to, đầu nhỏ lại.'],
    may: ['hạ máy ngang hông', 'Quỳ một gối là vừa tầm, máy chỉ hơi ngửa.', 'Ngang hông'],
  },
  nua_nguoi: {
    ten: 'Nửa người',
    mau: ['dung-xoay-tay-dua-len', 'pho', -0.42, 2.95],
    dung: ['cat', 'Đừng cắt ngang đầu gối', 'Cắt ngay khớp nhìn như bị cụt chân.'],
    may: ['nâng máy ngang mắt', 'Đứng thẳng, giữ máy không nghiêng.', 'Ngang mắt'],
  },
  can_mat: {
    ten: 'Cận mặt',
    mau: ['nghieng-mat-phia-sang', 'pho', -0.42, 3.0],
    dung: ['gan', 'Đừng dí máy sát mặt', 'Cách mặt 30 cm, mũi trông rộng thêm khoảng 30%.'],
    may: ['nâng máy ngang mắt', 'Đứng xa hơn một sải tay rồi mới zoom.', 'Ngang mắt'],
  },
  ngoi: {
    ten: 'Ngồi ghế, bậc thềm',
    mau: ['ngoi-ghe-bat-cheo', 'quan', 0.3, 3.4],
    dung: ['goi', 'Đừng để gối chĩa thẳng vào máy', 'Đùi ngắn lại, gối to ra. Xoay người sang một bên.'],
    may: ['giơ máy ngang mắt mình', 'Cao hơn đầu người mẫu một chút, chúc xuống cho dáng thon.', 'Ngang mắt mình'],
  },
  ngoi_thap: {
    ten: 'Ngồi xổm, ngồi bệt',
    mau: ['ngoi-xom-nghieng-nguoi', 'pho', -0.35, 3.0],
    dung: ['cao', 'Đừng đứng chụp từ trên xuống', 'Đầu to ra, người lùn lại.'],
    may: ['ngồi xuống cùng người mẫu', 'Máy ngang ngực người mẫu, ngửa lên một chút.', 'Ngang ngực'],
  },
  nhin_ngang: {
    ten: 'Bước đi, nhìn sang bên',
    mau: ['buoc-di-nhin-sang-ben', 'pho', 0.2, 3.3],
    dung: ['mep', 'Đừng để mặt sát mép đang nhìn tới', 'Ánh mắt bị chặn ngay ở mép ảnh.'],
  },
  canh_rong: {
    ten: 'Cảnh rộng, người nhỏ',
    mau: ['dung-ngua-mat-don-nang', 'pho', -0.56, 3.4],
    dung: ['che', 'Đừng đứng giữa ảnh che mất cảnh', 'Người to quá thì không biết đang đứng ở đâu.'],
    may: ['cầm máy ngang ngực', 'Giữ máy thẳng đứng, đừng ngửa đừng cúi.', 'Ngang ngực'],
  },
  hai_nguoi: {
    ten: 'Hai người',
    mau: ['hai-nguoi-khoac-vai', 'pho', -0.35, 3.0],
    dung: ['mep2', 'Đừng để ai chạm mép khung', 'Mất một bên vai là hỏng tấm ảnh.'],
  },
  ba_nguoi: {
    ten: 'Ba người',
    mau: ['ba-nguoi-vai-chong-vai', 'pho', -0.1, 3.0],
    dung: ['hang', 'Đừng dàn hàng ngang, đầu bằng nhau', 'Đứng sát lại, đầu so le thành hình tam giác.'],
  },
}
const huongNhin = (c) => {
  const y = DANG[c.id].nguoi[0].nhin[0] * (c.lat ? -1 : 1)
  return Math.abs(y) < 35 ? 0 : Math.sign(y)
} // 1: nhìn sang phải màn hình
const goc = (d) =>
  d.photo.framing === 'can_mat' || d.photo.framing === 'canh_rong'
    ? d.photo.framing
    : d.posture === 'ngoi' || d.posture === 'ngoi_thap'
      ? d.posture
      : d.photo.framing
// Dáng nào dùng bố cục nào
export const chonBoCuc = (d, c) =>
  d.people === 3 ? 'ba_nguoi' : d.people === 2 ? 'hai_nguoi' : huongNhin(c) && ['toan_than', 'nua_nguoi'].includes(goc(d)) ? 'nhin_ngang' : goc(d)
// Nhìn sang phải thì đứng ở vạch trái để chừa chỗ, và ngược lại. Cảnh rộng thì đứng lệch về phía gần hơn.
export const benHop = (d, c) => {
  if (d.people > 1) return 'giua'
  if (d.photo.framing === 'canh_rong') return c.x <= 0.5 ? 'trai' : 'phai'
  const h = huongNhin(c)
  return h > 0 ? 'trai' : h < 0 ? 'phai' : 'giua'
}
const met = (m) => m.toFixed(1).replace('.', ',') + '\u00a0m'
// Q lấy từ doChup. trong: vật cần dọn đang lọt vào khung
// tam: số thứ tự tấm ảnh cảnh, có khi người dùng gửi nhiều tấm; bỏ trống thì hiểu là đang đứng ngay chỗ vừa chụp; 0 là không có ảnh của chỗ thật, nói thẳng khoảng cách
export function cacBuoc(Q, c, trong = [], tam = null) {
  const { d, ben } = Q,
    g = d.photo,
    ma = chonBoCuc(d, c),
    B = BO_CUC[ma],
    S = Q.sau ?? null, // cách tạo chiều sâu, nếu có
    rieng = !!S?.K.rieng,
    thap = !c.may?.cao && !S?.K.cao && Q.cao === 'ngang_goi' && caoMay(d) !== 'ngang_goi', // góc máy thấp do AI chọn
    sai = S?.K.dung?.(S.ten) ?? (thap ? ['thap', 'Đừng lại sát rồi chĩa máy lên', 'Chân phình to, đầu nhỏ lại. Máy để thấp thì phải đứng xa.'] : B.dung),
    may =
      c.may?.cao && c.may.cao !== caoMay(d)
        ? MAY_CAO[c.may.cao]
        : (S?.K.may ?? (thap ? MAY_CAO.ngang_goi : null) ?? B.may ?? BO_CUC[goc(d) === 'ngoi' && Q.D.hop[4] > 1.5 ? 'nua_nguoi' : goc(d)].may),
    toan = g.framing === 'toan_than',
    rong = g.framing === 'canh_rong',
    p = d.posture
  const di =
    tam === 0 ? `Đứng cách ${Q.can.buoc} bước` : { tien: `Tiến ${Q.di.buoc} bước`, lui: `Lùi ${Q.di.buoc} bước`, yen: 'Đứng yên' }[Q.di.huong]
  const cat = toan
    ? 'Hai bên chừa trống đều nhau.'
    : Q.them
      ? catDuoi(Q).chu
      : {
          can_mat: 'Mép dưới cắt ngang ngực, giữ trọn cằm.',
          nua_nguoi:
            p === 'ngoi'
              ? 'Mép dưới cắt dưới gối một chút.'
              : p === 'ngoi_thap'
                ? 'Mép dưới cắt ngang ống chân.'
                : 'Mép dưới cắt ngang giữa đùi, đừng cắt ở gối.',
        }[g.framing]
  const b = [
    { loai: 'dung', kieu: sai[0], chu: sai[1], phu: sai[2] },
    {
      loai: 'may',
      chu: `${di}, ${may[0]}`,
      phu: `${!tam ? '' : Q.di.huong === 'yen' ? `Đúng chỗ đã chụp tấm ${tam}. ` : `Đứng lại chỗ đã chụp tấm ${tam} rồi mới đi. `}${may[1]} ${tam === 0 ? 'Khoảng' : 'Còn cách khoảng'} ${met(Q.can.m)}.${g.orientation === 'ngang' ? ' Cầm máy ngang.' : ''}`,
      nhan: may[2],
    },
    {
      loai: 'zoom',
      chu: g.zoom === '1x' ? 'Để 1x' : `Bấm ${g.zoom}`,
      phu:
        g.zoom === '1x'
          ? 'Đừng dùng 0,5x, tay chân gần mép bị kéo dài ra.'
          : S?.K.zoom
            ? S.K.zoom(S.ten)
            : 'Để 1x thì phải đứng sát, mặt dễ méo.',
    },
  ]
  // Bước chiều sâu. Kéo nền lại gần thì bước này thay cho bước đặt người vào cột, nên nằm sau bước canh chân mày
  const kia = S?.loai === 'tien_canh' ? `${S.tren ? 'trên' : 'dưới'} bên ${S.trai ? 'trái' : 'phải'}` : ben === 'giua' ? null : ben === 'trai' ? 'phải' : 'trái',
    sau = S ? S.K.sau(S.ten, kia) : null,
    buocSau = sau && { loai: 'sau', kieu: S.loai, chu: sau[0], phu: sau[1] },
    nenXa = S?.loai === 'nen_xa' && d.people === 1 && !Q.tay
  if (buocSau && !nenXa) b.push(buocSau)
  if (rieng) void 0
  else if (Q.tay) b.push(...buocRieng(Q, c))
  else if (rong) b.push({ loai: 'ti', chu: 'Để người cao một phần ba khung', phu: 'Người to hơn thì lùi thêm. Phần còn lại dành cho cảnh.' })
  else if (toan && p !== 'ngoi')
    b.push({ loai: 'chan', chu: 'Ngửa máy tới khi chân sát mép dưới', phu: 'Chỉ chừa một dải sàn mỏng. Trống nhiều dưới chân thì người trông thấp.' })
  else
    b.push({
      loai: 'vach',
      chu: 'Đưa vạch trên ngang chân mày',
      phu: d.people > 1 ? 'Lấy khoảng giữa các cặp mắt, trên đầu ai cũng còn chỗ trống.' : 'Ngửa hoặc cúi máy tới khi hai chỗ chạm nhau.',
    })
  // Đã thấy trọn cái khung thì người đang ở giữa sẵn rồi, khỏi canh lần nữa
  if (rieng) {
    if (S.loai !== 'khung_trong_khung')
      b.push({ loai: 'cot', chu: d.people > 1 ? 'Để cả nhóm vào cột giữa' : 'Đưa người vào cột giữa', phu: 'Hai bên chừa trống đều nhau.' })
  } else if (nenXa) b.push(buocSau)
  else if (Q.tay) void 0
  else if (d.people > 1)
    b.push({ loai: 'nhom', chu: d.people === 3 ? 'Ba đầu so le thành tam giác' : 'Để cả hai nằm giữa khung', phu: 'Hai bên chừa trống bằng nhau.' })
  else if (ben !== 'giua')
    b.push({
      loai: 'lech',
      phu: rong
        ? 'Chân ở gần mép dưới, chừa trống phía bên kia cho cảnh.'
        : huongNhin(c)
          ? `Chừa trống phía mặt đang nhìn. ${toan ? '' : cat}`.trim()
          : cat.replace('Hai bên chừa trống đều nhau.', 'Bên kia chừa trống cho cảnh.'),
      ...cotThat(Q, ben),
    })
  else b.push({ loai: 'cot', chu: g.framing === 'can_mat' ? 'Đưa mặt vào cột giữa' : 'Đưa người vào cột giữa', phu: cat })
  const nang = buocSang(c)
  if (nang) b.push(nang)
  if (trong.length)
    b.push({ loai: 'don', chu: `Dọn ${trong.map((q) => q.ten).join(', ')}`, phu: 'Liếc một vòng bốn mép khung trước khi bấm.', vat: trong })
  b.push({ loai: 'bam', chu: `Nói "${g.say}"`, phu: g.move ? `${g.move}.` : 'Rồi bấm liền 5 tấm.' })
  return { ma, ten: S?.K.nhan ?? (thap ? 'Góc máy thấp' : B.ten), buoc: b }
}
// Thân dài hoặc sát mép cảnh thì người không nằm đúng vạch được: nói và vẽ đúng chỗ người thật sự nằm
function cotThat(Q, ben) {
  const u = (Q.mat.x - Q.khung.x) / Q.khung.w,
    f = ben === 'trai' ? 1 / 3 : 2 / 3
  if (Math.abs(u - f) < 0.05) return { chu: `Đặt người ở vạch dọc bên ${ben === 'trai' ? 'trái' : 'phải'}` }
  const c = cotDung(u)
  if (Q.them && c.loai !== 'cot') return { chu: c.chu, cot: c.u, phu: `Sang hẳn vạch dọc thì mất bàn tay. ${catDuoi(Q).chu}` }
  return c.loai === 'cot' ? { chu: 'Đưa người vào chính giữa', cot: 0.5 } : { chu: c.chu, cot: c.u }
}
// Khung do người dùng tự kéo: vẫn dạy bằng vạch lưới, nhưng canh vào đúng mốc của khung đó
function buocRieng(Q, c) {
  const { d, khung: k, tay } = Q,
    moc = mocNguoi(Q),
    v = canhVach(moc, k),
    cat = catDuoi(Q),
    cot = cotDung(tay.u),
    b = [],
    cao = (Q.bao[3] - Q.bao[1]) / k.h
  if (d.photo.framing === 'canh_rong')
    b.push({ loai: 'ti', chu: `Để người cao ${phanKhung(cao)}`, phu: 'Người to hơn thì lùi thêm. Phần còn lại dành cho cảnh.' })
  if (v.vach.id === 'day')
    b.push({ loai: 'chan', chu: 'Ngửa máy tới khi chân sát mép dưới', phu: 'Chỉ chừa một dải sàn mỏng. Trống nhiều dưới chân thì người trông thấp.' })
  else
    b.push({
      loai: 'vach',
      chu: `Đưa ${v.vach.ten} ngang ${v.moc.ten}`,
      phu: d.people > 1 && v.moc.id === 'may_' ? 'Lấy khoảng giữa các cặp mắt.' : 'Ngửa hoặc cúi máy tới khi hai chỗ chạm nhau.',
      vach: v.vach.f,
      moc: v.moc.y,
      ten: v.moc.ten,
    })
  const nhin = huongNhin(c),
    them = cot.loai === 'lech' && nhin && nhin > 0 === tay.u < 0.5 ? 'Chừa trống phía mặt đang nhìn. ' : ''
  if (d.people > 1)
    b.push({
      loai: 'nhom',
      chu: d.people === 3 ? 'Ba đầu so le thành tam giác' : 'Để cả hai nằm trong khung',
      phu: cot.loai === 'cot' ? 'Hai bên chừa trống bằng nhau.' : `Cả nhóm nằm lệch về bên ${tay.u < 0.5 ? 'trái' : 'phải'}.`,
    })
  else
    b.push(
      cot.loai === 'cot'
        ? { loai: 'cot', chu: d.photo.framing === 'can_mat' ? 'Đưa mặt vào cột giữa' : 'Đưa người vào cột giữa', phu: cat.khop ? '' : cat.chu }
        : { loai: 'lech', chu: cot.chu, phu: them + (cat.khop ? '' : cat.chu), cot: cot.u },
    )
  return b.map((q) => ({ ...q, phu: q.phu.trim() || 'Liếc một vòng bốn mép khung trước khi bấm.' }))
}
