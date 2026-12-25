// Hai cảnh mẫu dựng bằng Blender, ống kính 26 mm, máy cao 1,5 m, cầm ngang tầm. Đứng ở [ngang X mét, cách máy D mét].
export const o = (X, D, id, them = {}) => ({
  id,
  x: 0.5 + (X * 1.00164) / D,
  y: 0.5 + 1.12684 / D,
  s: 0.75123 / D,
  ben: null,
  lat: false,
  sang: 'trai',
  ...them,
})
const RAC = [{ ten: 'thùng rác', hop: [772, 215, 862, 299] }]
export const CANH = {
  quan: {
    ten: 'Quán',
    tep: 'quan.jpg',
    focal35: 26,
    1: [
      o(0.3, 3.4, 'ngoi-ghe-bat-cheo', {
        don: RAC,
        cho: 'Ngồi mép ghế dài, ngay trước hai bức tranh',
        chup: 'Đứng giữa phòng, quay về ghế dài',
        vi: 'Nắng cửa sổ chiếu một bên mặt, nền ghế xanh một màu.',
      }),
      o(-1.05, 3.22, 'tua-khung-cua-so', {
        don: RAC,
        cho: 'Đứng sát cửa sổ, vai chạm khung gỗ',
        chup: 'Đứng giữa phòng, quay về cửa sổ',
        vi: 'Sáng cửa sổ chiếu thẳng vào mặt, tường phía sau trống.',
      }),
      o(1.1, 3.44, 'chong-cam-ben-ban', {
        cho: 'Ngồi cuối ghế dài, ngay sau bàn tròn',
        chup: 'Đứng trước bàn tròn, đưa máy qua mặt bàn',
        vi: 'Có mặt bàn để tựa tay, nền gọn.',
      }),
    ],
    2: [
      o(0.18, 3.42, 'hai-nguoi-ngoi-lech', {
        don: RAC,
        cho: 'Ngồi hai đầu ghế dài, trước hai bức tranh',
        chup: 'Đứng giữa phòng, quay về ghế dài',
        vi: 'Ghế đủ dài cho hai người, sáng đều từ cửa sổ.',
      }),
      o(-0.55, 2.75, 'hai-nguoi-khoac-vai', { cho: 'Đứng giữa phòng, chếch về phía cửa sổ', vi: 'Hai mặt cùng nhận sáng cửa sổ.' }),
      o(0.72, 2.7, 'hai-nguoi-cham-dau', { cho: 'Đứng trước bàn tròn', vi: 'Nền ghế xanh một màu, không vướng đồ.' }),
    ],
    3: [
      o(0.05, 2.95, 'ba-nguoi-buoc-toi', { cho: 'Đi từ ghế dài về phía máy', vi: 'Sàn trống, đủ chỗ cho ba người đi cạnh nhau.' }),
      o(-0.5, 2.8, 'ba-nguoi-vai-chong-vai', { cho: 'Đứng gần cửa sổ, quay lưng về ghế dài', vi: 'Ba mặt cùng hướng về cửa sổ.' }),
      o(0.62, 2.7, 'ba-nguoi-chum-dau', { cho: 'Đứng trước bàn tròn', vi: 'Nền ghế xanh một màu.' }),
    ],
  },
  pho: {
    ten: 'Phố',
    tep: 'pho.jpg',
    focal35: 26,
    1: [
      o(-0.42, 2.95, 'dung-tay-dut-tui', {
        cho: 'Đứng trước tường vàng, cách tường hai bước',
        chup: 'Đứng giữa đường lát đá, quay về tường',
        vi: 'Tường vàng trống làm nền, nắng xiên một bên.',
      }),
      o(0.92, 3.94, 'ngoi-bac-thang-chong-cam', {
        cho: 'Ngồi bậc trên cùng, trước cửa gỗ',
        chup: 'Đứng thẳng cửa, cách bậc thềm vài bước',
        vi: 'Cửa gỗ tạo khung viền quanh người.',
      }),
      o(-1.27, 3.72, 'nhin-qua-vai', {
        cho: 'Đứng trước cửa sổ xanh, cách tường nửa bước',
        chup: 'Đứng đối diện cửa sổ xanh',
        vi: 'Cửa xanh trên tường vàng, nền chỉ có hai màu.',
      }),
    ],
    2: [
      o(-0.55, 2.95, 'hai-nguoi-di-canh-nhau', { cho: 'Đi dọc tường vàng về phía máy', vi: 'Tường vàng trống, nắng xiên một bên.' }),
      o(0.92, 3.94, 'hai-nguoi-nghieng-dau', { cho: 'Ngồi bậc trên cùng, trước cửa gỗ', vi: 'Cửa gỗ tạo khung viền quanh hai người.' }),
      o(-1.05, 3.6, 'hai-nguoi-cham-dau', { cho: 'Đứng trước cửa sổ xanh', vi: 'Nền chỉ có xanh và vàng.' }),
    ],
    3: [
      o(0.88, 3.95, 'ba-nguoi-ngoi-so-le', { cho: 'Chia nhau ba bậc thềm, trước cửa gỗ', vi: 'Bậc thềm cho ba độ cao khác nhau.' }),
      o(-0.05, 2.8, 'ba-nguoi-vai-chong-vai', { cho: 'Đứng trước tường vàng', vi: 'Tường trống, nắng xiên một bên.' }),
      o(-1.15, 3.5, 'ba-nguoi-chum-dau', { cho: 'Đứng trước cửa sổ xanh', vi: 'Nền chỉ có xanh và vàng.' }),
    ],
  },
}
// Ảnh riêng chưa có AI: ba dáng hợp mọi nơi, đặt theo đường chân trời ở giữa ảnh
const macDinh = {
  1: ['dung-tay-dut-tui', 'di-roi-ngoai-lai', 'gio-thoi-toc'],
  2: ['hai-nguoi-di-canh-nhau', 'hai-nguoi-khoac-vai', 'hai-nguoi-cham-dau'],
  3: ['ba-nguoi-buoc-toi', 'ba-nguoi-vai-chong-vai', 'ba-nguoi-chum-dau'],
}
export const datSan = (n, doc) =>
  macDinh[n].map((id, i) => {
    const y = (doc ? [0.84, 0.8, 0.8] : [0.95, 0.91, 0.91])[i]
    return { id, x: [0.5, 0.22, 0.78][i], y, s: (y - 0.5) / 1.5, ben: null, lat: false, sang: 'deu' }
  })
