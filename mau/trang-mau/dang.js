// Khung xương từng dáng, khớp id với bo-dang-goc.json. Viết khi người mẫu quay mặt về máy, sau đó `xoay` cả người.
// than: [ngả trước, nghiêng sang phải màn hình, xoay vai sang phải màn hình] độ. nhin: [quay, ngước, nghiêng] của mặt so với máy.
// chan: [ngang, trước, nhấc] mét, tính từ hông. got: nhón gót. mui: hướng mũi chân. tay.den: [ngang, cao từ đất, trước].
const THONG = (k, z = 0.04) => ({ den: [0.235 * k, 0.8, z] }),
  TUI = (k) => ({ at: k < 0 ? 'hongL' : 'hongR', off: [0.065 * k, 0.0, 0.055], tui: 1, khuyu: [1.2 * k, 0, -0.9] })
const KHOANH = {
  L: { den: [0.05, 1.135, 0.185], ngon: [0.75, 0.5, -0.25], long: [-0.3, -0.2, -1], khuyu: [-0.55, -1, 0.3], nam: 0.5 },
  R: { den: [-0.045, 1.075, 0.135], ngon: [-1, 0.05, -0.75], long: [0, 0, -1], khuyu: [0.55, -1, 0.3] },
}
const nguoi = (...ds) => ({ nguoi: ds })
export const DANG = {
  'ngoi-ghe-bat-cheo': {
    do: 'ghe',
    ...nguoi({
      ghe: 0.45,
      xoay: 38,
      than: [-9, 0, -12],
      nhin: [6, -4, 5],
      L: { chan: [-0.05, 0.42], tay: { den: [-0.27, 0.47, -0.27], ngon: [-0.4, -0.2, -0.6], long: [0, -1, 0], khuyu: [-0.6, 0, -0.6] } },
      R: {
        chan: [-0.2, 0.6, 0.2],
        goi: [-0.1, 1, 0.7],
        huongMui: [-0.25, -0.35, 0.9],
        tay: { at: 'goiR', off: [0.03, 0.085, -0.13], ngon: [-0.35, -0.2, 0.9], long: [0, -1, 0], khuyu: [1, -0.3, -0.5] },
      },
    }),
  },
  'tua-tuong-co-chan': {
    do: 'tuong',
    ...nguoi({
      xoay: 12,
      than: [-9, 0, 0],
      hong: [-4, 0, 0],
      nhin: [62, 0, 0],
      L: { chan: [-0.09, -0.02, 0.3], nhac: 1, goi: [-0.1, 0.1, 1], huongMui: [0, -0.72, 0.69], tay: TUI(-1) },
      R: { chan: [0.07, 0.2], tay: { den: [0.25, 0.8, 0.06] } },
    }),
  },
  'ngoi-bac-thang-duoi-chan': {
    do: 'bac',
    ...nguoi({
      ghe: 0.45,
      xoay: 30,
      than: [-13, 0, 0],
      nhin: [50, -14, 0],
      L: { chan: [-0.1, 0.33, 0.3], tay: { den: [-0.25, 0.5, -0.24], ngon: [-0.3, -0.1, -0.9], long: [0, -1, 0], khuyu: [-0.6, 0, -0.6] } },
      R: {
        chan: [0.1, 0.66, 0.15],
        huongMui: [0.15, 0.4, 0.9],
        tay: { at: 'goiR', off: [0.0, 0.08, -0.04], ngon: [-0.1, -0.35, 0.9], long: [0, -1, 0], khuyu: [1, -0.2, -0.5] },
      },
    }),
  },
  'buoc-di-nhin-sang-ben': {
    do: 'khong',
    ...nguoi({
      xoay: -10,
      than: [3, 0, 6],
      nhin: [48, 1, 0],
      L: { chan: [-0.05, 0.3], huongMui: [-0.05, 0.3, 0.95], tay: { den: [-0.24, 0.84, -0.2] } },
      R: { chan: [0.05, -0.3], got: 0.11, tay: { den: [0.235, 0.84, 0.25], khuyu: [0.1, -0.3, -1] } },
    }),
  },
  'dung-canh-cua-so': {
    do: 'cuaso',
    ...nguoi({
      xoay: -42,
      than: [0, -2, 0],
      hong: [0, 4, 0],
      nhin: [-62, -4, 0],
      L: { chan: [-0.1, 0.16], got: 0.05, tay: { den: [-0.12, 1.36, 0.42], ngon: [0, 0.75, 0.6], long: [-0.2, 0, 1], khuyu: [-0.5, -1, 0] } },
      R: { chan: [0.09, -0.04], mui: 24, tay: THONG(1) },
    }),
  },
  'vin-lan-can-nhin-xa': {
    do: 'lancan',
    ...nguoi({
      xoay: 148,
      than: [6, 0, 0],
      nhin: [118, 4, 0],
      L: { chan: [-0.1, 0.12], got: 0.05, tay: { den: [-0.2, 1.05, 0.36], ngon: [0.2, -0.1, 1], long: [0, -1, 0], khuyu: [-1, -0.6, -0.4] } },
      R: { chan: [0.1, -0.12], tay: { den: [0.2, 1.05, 0.36], ngon: [-0.2, -0.1, 1], long: [0, -1, 0], khuyu: [1, -0.6, -0.4] } },
    }),
  },
  'dung-tay-dut-tui': {
    do: 'khong',
    ...nguoi({
      xoay: -34,
      than: [-2, 3, 8],
      hong: [0, -5, 0],
      nhin: [2, -3, 4],
      L: { chan: [-0.12, 0.17], mui: -26, tay: TUI(-1) },
      R: { chan: [0.06, -0.04], mui: 22, tay: { den: [0.25, 0.8, 0.05] } },
    }),
  },
  'ngoi-bet-om-goi': {
    do: 'khong',
    ...nguoi({
      ghe: 0,
      xoay: 36,
      than: [16, 0, 0],
      cong: 12,
      nhin: [6, -3, 7],
      L: {
        chan: [-0.09, 0.44],
        goi: [-0.12, 1, 0.5],
        tay: { den: [-0.075, 0.33, 0.475], ngon: [1, -0.15, 0.1], long: [0, 0, -1], khuyu: [-1, -0.2, 0] },
      },
      R: { chan: [0.09, 0.36], goi: [0.12, 1, 0.5], tay: { den: [0.075, 0.3, 0.485], ngon: [-1, 0.05, 0.1], long: [0, 0, -1], khuyu: [1, -0.2, 0] } },
    }),
  },
  'tua-khung-cua-so': {
    do: 'cuasotua',
    ...nguoi({
      xoay: -28,
      than: [0, -8, -6],
      hong: [0, 3, 0],
      nhin: [-72, -2, -4],
      L: { chan: [0.0, 0.02], tay: KHOANH.L },
      R: { chan: [0.16, 0.14], mui: 24, tay: KHOANH.R },
    }),
  },
  'khoanh-tay-tua-tuong': {
    do: 'tuongben',
    ...nguoi({
      xoay: -18,
      than: [0, 9, 0],
      hong: [0, 3, 0],
      nhin: [0, -2, 11],
      L: { chan: [0.02, 0.12], got: 0.02, mui: 10, tay: KHOANH.L },
      R: { chan: [-0.06, 0], mui: 10, tay: KHOANH.R },
    }),
  },
  'ngoi-ban-om-ly': {
    do: 'ban',
    moDuoi: 0.72,
    ...nguoi({
      ghe: 0.45,
      xoay: 14,
      than: [12, 0, 0],
      cong: 4,
      nhin: [2, -7, 3],
      ly: [0, 0.8, 0.41],
      L: { chan: [-0.08, 0.36], tay: { den: [-0.055, 0.815, 0.345], ngon: [0.3, 0.1, 1], long: [1, 0, 0], khuyu: [-0.8, -1, 0], nam: 0.7 } },
      R: { chan: [0.08, 0.36], tay: { den: [0.055, 0.815, 0.345], ngon: [-0.3, 0.1, 1], long: [-1, 0, 0], khuyu: [0.8, -1, 0], nam: 0.7 } },
    }),
  },
  'di-roi-ngoai-lai': {
    do: 'khong',
    ...nguoi({
      xoay: 158,
      than: [2, 0, -34],
      nhin: [40, -2, 0],
      L: { chan: [-0.05, 0.26], tay: { den: [-0.24, 0.86, -0.15] } },
      R: { chan: [0.05, -0.28], got: 0.1, tay: { den: [0.25, 0.88, 0.17] } },
    }),
  },
  'gac-tay-lan-can': {
    do: 'lancanben',
    ...nguoi({
      xoay: -38,
      than: [-3, 6, 10],
      hong: [0, -3, 0],
      nhin: [6, -3, 6],
      L: { chan: [-0.1, 0.15], got: 0.03, mui: -20, tay: { den: [-0.25, 0.82, 0.08] } },
      R: {
        chan: [0.06, 0],
        tay: {
          huong: [
            [0.62, -0.62, -0.42],
            [-0.55, 0.06, 0.8],
          ],
          ngon: [-0.6, -0.35, 0.7],
          long: [0, -1, 0],
        },
      },
    }),
  },
  'ngoi-bac-thang-chong-cam': {
    do: 'bac',
    ...nguoi({
      ghe: 0.45,
      xoay: 36,
      than: [26, 0, 0],
      cong: 10,
      nhin: [2, 2, 8],
      L: { chan: [-0.1, 0.53, 0.15], tay: { at: 'khuyuR', off: [-0.075, -0.035, 0.03], ngon: [1, 0, 0.2], long: [0, 1, 0], khuyu: [-1, -0.6, 0] } },
      R: {
        chan: [0.03, 0.56, 0.15],
        tay: { at: 'cam', off: [0.028, -0.06, 0.0], ngon: [-0.35, 1, 0.1], long: [0, 0.2, -1], khuyu: [0.35, -1, 0.75], nam: 0.9 },
      },
    }),
  },
  'chong-cam-ben-ban': {
    do: 'ban',
    moDuoi: 0.72,
    ...nguoi({
      ghe: 0.45,
      xoay: -14,
      than: [17, 0, 0],
      cong: 5,
      nhin: [0, 0, 7],
      L: { chan: [-0.09, 0.34], tay: { den: [0.1, 0.785, 0.4], ngon: [1, 0, 0.15], long: [0, -1, 0], khuyu: [-1, -0.7, 0.2] } },
      R: {
        chan: [0.09, 0.34],
        tay: { at: 'cam', off: [0.032, -0.062, 0.0], ngon: [-0.4, 1, 0.1], long: [0, 0.2, -1], khuyu: [0.5, -1, 0.55], nam: 0.9 },
      },
    }),
  },
  'nghieng-mat-phia-sang': {
    do: 'khong',
    ...nguoi({
      xoay: 36,
      than: [0, 0, 0],
      nhin: [-24, 0, -4],
      L: { chan: [-0.08, 0.1], tay: THONG(-1) },
      R: { chan: [0.09, -0.03], tay: { at: 'goc', off: [0.05, -0.03, 0.12], ngon: [-0.7, 0.6, 0], long: [0, 0, -1], khuyu: [0.7, -1, 0.3] } },
    }),
  },
  'gio-thoi-toc': {
    do: 'khong',
    ...nguoi({
      xoay: 28,
      than: [-3, 0, 0],
      nhin: [-16, 7, -5],
      L: { chan: [-0.08, 0.12], tay: THONG(-1) },
      R: { chan: [0.09, -0.04], tay: { at: 'toc', off: [0.1, -0.015, 0.0], ngon: [-0.35, 0.85, -0.5], long: [-1, 0, 0], khuyu: [1, -0.5, 0.3] } },
    }),
  },
  'nhin-qua-vai': {
    do: 'khong',
    ...nguoi({
      xoay: 140,
      than: [0, 0, -16],
      nhin: [38, -4, 0],
      L: { chan: [-0.09, 0.02], tay: THONG(-1) },
      R: { chan: [0.09, 0.02], tay: { at: 'vaiL', off: [0.06, 0.06, 0.07], ngon: [-0.9, 0.35, -0.3], long: [0, -0.5, -1], khuyu: [0.4, -1, 0.7] } },
    }),
  },
  'ngoi-xom-nghieng-nguoi': {
    do: 'khong',
    ...nguoi({
      ghe: 0.1,
      xoay: 50,
      than: [20, 0, -16],
      cong: 8,
      nhin: [8, -2, 8],
      L: {
        chan: [-0.1, 0.2],
        goi: [-0.28, 1, 0.8],
        tay: { den: [-0.15, 0.22, 0.36], ngon: [0.1, -1, 0.35], long: [1, 0, 0.2], khuyu: [-0.7, 0.2, 0.2] },
      },
      R: {
        chan: [0.09, 0.14],
        got: 0.06,
        goi: [0.2, 1, 0.8],
        tay: { at: 'cam', off: [0.035, -0.062, 0.0], ngon: [-0.4, 1, 0.1], long: [0, 0.2, -1], khuyu: [0.35, -1, 0.7], nam: 0.9 },
      },
    }),
  },
  'dung-xoay-tay-dua-len': {
    do: 'khong',
    ...nguoi({
      xoay: -32,
      than: [-2, 3, 8],
      hong: [0, -4, 0],
      nhin: [4, 0, 7],
      L: {
        chan: [-0.11, 0.14],
        mui: -24,
        tay: { den: [-0.34, 1.2, 0.2], ngon: [-0.35, 0.75, 0.45], long: [0.5, 0.3, 1], khuyu: [-0.35, -1, 0.1], nam: 0.75 },
      },
      R: { chan: [0.07, -0.03], mui: 22, tay: THONG(1) },
    }),
  },
  'dung-ngua-mat-don-nang': {
    do: 'khong',
    ...nguoi({
      xoay: 14,
      than: [-6, 0, 0],
      nhin: [-8, 20, -4],
      L: { chan: [-0.07, 0.16], got: 0.02, tay: { den: [-0.34, 0.86, 0.02], ngon: [-0.35, -0.85, 0.3], long: [0.3, 0, 1] } },
      R: { chan: [0.09, -0.02], mui: 20, tay: { den: [0.34, 0.86, 0.02], ngon: [0.35, -0.85, 0.3], long: [-0.3, 0, 1] } },
    }),
  },
  'hai-nguoi-di-canh-nhau': {
    do: 'khong',
    ...nguoi(
      {
        x: -0.25,
        xoay: 8,
        than: [3, 0, 0],
        nhin: [46, 0, 2],
        L: { chan: [-0.05, -0.28], got: 0.1, tay: { den: [-0.245, 0.85, 0.25], khuyu: [-0.1, -0.3, -1] } },
        R: { chan: [0.05, 0.28], huongMui: [0, 0.3, 0.95], tay: { den: [0.225, 0.8, 0.05], ngon: [0.2, -1, 0.2], long: [1, 0, 0] } },
      },
      {
        x: 0.25,
        xoay: -8,
        than: [3, 0, 0],
        nhin: [-46, 0, -2],
        L: { chan: [-0.05, 0.28], huongMui: [0, 0.3, 0.95], tay: { den: [-0.225, 0.8, 0.05], ngon: [-0.2, -1, 0.2], long: [-1, 0, 0] } },
        R: { chan: [0.05, -0.28], got: 0.1, tay: { den: [0.245, 0.85, 0.25], khuyu: [0.1, -0.3, -1] } },
      },
    ),
  },
  'hai-nguoi-tua-lung': {
    do: 'khong',
    ...nguoi(
      {
        x: -0.13,
        xoay: -78,
        than: [-7, 0, 0],
        nhin: [-14, -2, 4],
        L: { chan: [-0.08, 0.24], tay: KHOANH.L },
        R: { chan: [0.08, 0.1], tay: KHOANH.R },
      },
      { x: 0.13, xoay: 78, than: [-7, 0, 0], nhin: [66, 4, 0], L: { chan: [-0.08, 0.1], tay: TUI(-1) }, R: { chan: [0.08, 0.24], tay: TUI(1) } },
    ),
  },
  'hai-nguoi-ngoi-lech': {
    do: 'ghelung',
    rong: 1.9,
    ...nguoi(
      {
        x: -0.56,
        ghe: 0.45,
        xoay: 38,
        than: [-8, 0, 0],
        nhin: [56, 0, 2],
        L: {
          chan: [-0.05, 0.42],
          tay: { at: 'goiR', off: [-0.05, 0.085, -0.14], ngon: [0.45, -0.25, 0.8], long: [0, -1, 0], khuyu: [-1, -0.4, -0.3] },
        },
        R: {
          chan: [-0.16, 0.6, 0.2],
          goi: [-0.1, 1, 0.7],
          huongMui: [-0.1, -0.35, 0.9],
          tay: { den: [0.38, 0.91, -0.07], ngon: [0.7, -0.3, -0.35], long: [0, -1, 0], khuyu: [0.5, 0.1, -0.9] },
        },
      },
      {
        x: 0.56,
        ghe: 0.45,
        xoay: -36,
        than: [16, 0, 0],
        cong: 5,
        nhin: [-4, -2, -4],
        L: { chan: [-0.09, 0.4], tay: { den: [0.02, 0.6, 0.4], ngon: [0.9, -0.3, 0.3], long: [0, -1, 0], khuyu: [-1, -0.5, -0.2] } },
        R: { chan: [0.0, 0.4], tay: { den: [-0.01, 0.62, 0.37], ngon: [-0.9, -0.3, 0.3], long: [0, -1, 0], khuyu: [1, -0.5, -0.2] } },
      },
    ),
  },
  'hai-nguoi-nghieng-dau': {
    do: 'ghe',
    rong: 1.15,
    ...nguoi(
      {
        x: -0.215,
        ghe: 0.45,
        xoay: 10,
        than: [10, 5, 0],
        nhin: [6, 0, 13],
        L: { chan: [-0.12, 0.4], tay: { at: 'goiL', off: [0.03, 0.08, -0.1], ngon: [0.4, -0.2, 0.9], long: [0, -1, 0] } },
        R: { chan: [0.03, 0.38], tay: { den: [0.2, 0.66, 0.28], ngon: [0.5, -0.2, 0.8], long: [0, -1, 0] } },
      },
      {
        x: 0.215,
        ghe: 0.45,
        xoay: -10,
        than: [10, -5, 0],
        nhin: [-6, 0, -13],
        L: { chan: [-0.03, 0.38], tay: { den: [-0.2, 0.66, 0.28], ngon: [-0.5, -0.2, 0.8], long: [0, -1, 0] } },
        R: { chan: [0.12, 0.4], tay: { at: 'goiR', off: [-0.03, 0.08, -0.1], ngon: [-0.4, -0.2, 0.9], long: [0, -1, 0] } },
      },
    ),
  },
  'hai-nguoi-khoac-vai': {
    do: 'khong',
    ...nguoi(
      {
        x: -0.2,
        xoay: 16,
        than: [0, 3, 0],
        nhin: [34, 2, 6],
        L: { chan: [-0.09, 0.02], tay: THONG(-1) },
        R: { chan: [0.08, 0.12], got: 0.03, tay: { den: [0.46, 1.36, 0.16], ngon: [0.8, -0.6, 0.2], long: [0, -0.4, -1], khuyu: [0.2, -0.4, -1] } },
      },
      {
        x: 0.2,
        z: 0.04,
        cao: 1.66,
        xoay: -16,
        than: [0, -3, 0],
        nhin: [-34, -2, -6],
        L: { chan: [-0.08, 0.12], got: 0.03, tay: { den: [-0.42, 1.3, -0.2], ngon: [-0.8, -0.4, 0.3], long: [0, -0.4, 1], khuyu: [-0.2, -0.6, -1] } },
        R: { chan: [0.09, 0.02], tay: TUI(1) },
      },
    ),
  },
  'hai-nguoi-cham-dau': {
    do: 'khong',
    ...nguoi(
      {
        x: -0.165,
        xoay: 18,
        than: [2, 5, 0],
        nhin: [8, 0, 15],
        L: { chan: [-0.09, 0.02], tay: THONG(-1) },
        R: { chan: [0.08, 0.1], tay: { den: [0.4, 1.33, 0.18], ngon: [0.8, -0.6, 0.2], long: [0, -0.4, -1], khuyu: [0.2, -0.4, -1] } },
      },
      {
        x: 0.165,
        xoay: -18,
        than: [2, -5, 0],
        nhin: [-8, 0, -15],
        L: { chan: [-0.08, 0.1], tay: { den: [-0.38, 1.28, -0.18], ngon: [-0.8, -0.4, 0.3], long: [0, -0.4, 1], khuyu: [-0.2, -0.6, -1] } },
        R: { chan: [0.09, 0.02], tay: THONG(1) },
      },
    ),
  },
  'ba-nguoi-buoc-toi': {
    do: 'khong',
    ...nguoi(
      {
        x: -0.56,
        xoay: 6,
        than: [3, 0, 0],
        nhin: [36, 0, 3],
        L: { chan: [-0.05, -0.28], got: 0.1, tay: { den: [-0.245, 0.86, 0.25], khuyu: [-0.1, -0.3, -1] } },
        R: { chan: [0.05, 0.28], huongMui: [0, 0.3, 0.95], tay: { den: [0.24, 0.84, -0.16] } },
      },
      {
        z: 0.22,
        than: [3, 0, 0],
        nhin: [-18, 3, -3],
        L: { chan: [-0.05, -0.28], got: 0.1, tay: { den: [-0.25, 0.86, 0.25], khuyu: [-0.1, -0.3, -1] } },
        R: { chan: [0.05, 0.28], huongMui: [0, 0.3, 0.95], tay: { den: [0.25, 0.84, -0.16] } },
      },
      {
        x: 0.56,
        xoay: -6,
        than: [3, 0, 0],
        nhin: [-38, 0, -3],
        L: { chan: [-0.05, -0.28], got: 0.1, tay: { den: [-0.245, 0.86, 0.25], khuyu: [-0.1, -0.3, -1] } },
        R: { chan: [0.05, 0.28], huongMui: [0, 0.3, 0.95], tay: { den: [0.24, 0.84, -0.16] } },
      },
    ),
  },
  'ba-nguoi-ngoi-so-le': {
    do: 'bac',
    rong: 1.35,
    ...nguoi(
      {
        x: -0.5,
        z: 0.52,
        ghe: 0.15,
        xoay: 24,
        than: [-12, 0, 0],
        nhin: [2, 2, 3],
        L: {
          chan: [-0.12, 0.34],
          goi: [-0.2, 1, 0.6],
          tay: { den: [-0.27, 0.32, -0.22], ngon: [-0.3, -0.1, -0.9], long: [0, -1, 0], khuyu: [-0.6, 0, -0.6] },
        },
        R: {
          chan: [0.08, 0.66],
          huongMui: [0.1, 0.45, 0.9],
          tay: { at: 'goiL', off: [0.05, 0.07, -0.02], ngon: [-0.6, -0.3, 0.6], long: [0, -1, 0], khuyu: [1, -0.2, -0.3] },
        },
      },
      {
        x: 0.02,
        ghe: 0.45,
        xoay: -14,
        than: [10, -4, 0],
        nhin: [-22, -8, -5],
        L: { chan: [-0.04, 0.52, 0.15], tay: { den: [-0.34, 0.76, 0.3], ngon: [-0.6, -0.5, 0.5], long: [0, -1, 0], khuyu: [-0.6, -1, -0.2] } },
        R: { chan: [0.1, 0.52, 0.15], tay: { at: 'goiR', off: [0, 0.08, -0.08], ngon: [-0.2, -0.3, 0.9], long: [0, -1, 0], khuyu: [1, -0.3, -0.5] } },
      },
      {
        x: 0.52,
        z: -0.24,
        dat: 0.45,
        xoay: -20,
        than: [4, -4, 0],
        hong: [0, 4, 0],
        nhin: [-4, -3, -5],
        L: { chan: [-0.12, 0.12], got: 0.03, tay: TUI(-1) },
        R: { chan: [0.05, 0], mui: 24, tay: { den: [0.25, 0.8, 0.05] } },
      },
    ),
  },
  'ba-nguoi-tua-so-le': {
    do: 'tuong',
    rong: 1.5,
    ...nguoi(
      {
        x: -0.6,
        xoay: 26,
        than: [-8, 0, 0],
        hong: [-4, 0, 0],
        nhin: [54, 2, 0],
        L: { chan: [-0.09, 0.02, 0.3], nhac: 1, goi: [-0.1, 0.1, 1], huongMui: [0, -0.72, 0.69], tay: TUI(-1) },
        R: { chan: [0.07, 0.2], tay: { den: [0.25, 0.8, 0.05] } },
      },
      {
        than: [-8, 0, 0],
        hong: [-4, 0, 0],
        nhin: [0, -2, 3],
        L: { chan: [-0.06, 0.2], tay: KHOANH.L },
        R: { chan: [0.02, 0.3], got: 0.03, mui: 0, tay: KHOANH.R },
      },
      {
        x: 0.6,
        xoay: -26,
        than: [-8, 0, 0],
        hong: [-4, 0, 0],
        nhin: [-52, 2, 0],
        L: { chan: [-0.07, 0.2], tay: THONG(-1) },
        R: { chan: [0.09, 0.02, 0.3], nhac: 1, goi: [0.1, 0.1, 1], huongMui: [0, -0.72, 0.69], tay: TUI(1) },
      },
    ),
  },
  'ba-nguoi-vai-chong-vai': {
    do: 'khong',
    ...nguoi(
      {
        x: -0.3,
        z: -0.16,
        cao: 1.64,
        xoay: 14,
        than: [0, 3, 0],
        nhin: [6, -2, 8],
        L: { chan: [-0.09, 0], tay: THONG(-1) },
        R: { chan: [0.08, 0.08], tay: { den: [0.36, 1.3, 0.24], ngon: [0.7, -0.6, 0.3], long: [0, -0.5, -1], khuyu: [0.3, -0.6, -1] } },
      },
      { x: 0, z: 0.16, cao: 1.54, nhin: [0, 1, 3], L: { chan: [-0.09, 0], tay: THONG(-1) }, R: { chan: [0.09, 0.05], tay: TUI(1) } },
      {
        x: 0.3,
        z: -0.16,
        cao: 1.68,
        xoay: -14,
        than: [0, -3, 0],
        nhin: [-6, -3, -8],
        L: { chan: [-0.08, 0.08], tay: { den: [-0.34, 1.26, 0.24], ngon: [-0.7, -0.6, 0.3], long: [0, -0.5, -1], khuyu: [-0.3, -0.6, -1] } },
        R: { chan: [0.09, 0], tay: THONG(1) },
      },
    ),
  },
  'ba-nguoi-chum-dau': {
    do: 'khong',
    ...nguoi(
      {
        x: -0.27,
        xoay: 20,
        than: [6, 8, 0],
        nhin: [10, 0, 16],
        L: { chan: [-0.09, 0], tay: THONG(-1) },
        R: { chan: [0.08, 0.08], tay: { den: [0.42, 1.28, -0.12], ngon: [0.8, -0.4, 0.2], long: [0, -0.4, 1], khuyu: [0.2, -0.5, -1] } },
      },
      {
        x: 0,
        z: -0.1,
        than: [8, 0, 0],
        nhin: [0, -2, 0],
        L: { chan: [-0.09, 0], tay: { den: [-0.33, 1.26, 0.14], ngon: [-0.8, -0.5, 0.2], long: [0, -0.5, -1], khuyu: [-0.4, -0.5, -1] } },
        R: { chan: [0.09, 0], tay: { den: [0.33, 1.26, 0.14], ngon: [0.8, -0.5, 0.2], long: [0, -0.5, -1], khuyu: [0.4, -0.5, -1] } },
      },
      {
        x: 0.27,
        xoay: -20,
        than: [6, -8, 0],
        nhin: [-10, 0, -16],
        L: { chan: [-0.08, 0.08], tay: { den: [-0.42, 1.28, -0.12], ngon: [-0.8, -0.4, 0.2], long: [0, -0.4, 1], khuyu: [-0.2, -0.5, -1] } },
        R: { chan: [0.09, 0], tay: THONG(1) },
      },
    ),
  },
}

// Người chụp trong sa bàn, theo bốn độ cao máy. may: tâm điện thoại [ngang, cao, trước] khi chưa xoay.
const CAM = (y, z) => ({
  L: { den: [-0.052, y - 0.05, z - 0.03], ngon: [0.15, 0.9, 0.45], long: [1, 0, 0.1], khuyu: [-0.7, -1, 0], nam: 0.8 },
  R: { den: [0.052, y - 0.05, z - 0.03], ngon: [-0.15, 0.9, 0.45], long: [-1, 0, 0.1], khuyu: [0.7, -1, 0], nam: 0.8 },
})
const chup = (y, z, than, nhin, L, R, o = {}) => ({
  may: [0, y, z],
  than,
  nhin: [180 + nhin[0], nhin[1], 0],
  xoay: 180,
  L: { ...L, tay: CAM(y, z).L },
  R: { ...R, tay: CAM(y, z).R },
  ...o,
})
export const CHUP = {
  ngang_mat: chup(1.46, 0.36, [0, 0, 0], [0, 0], { chan: [-0.1, 0.08] }, { chan: [0.1, -0.06] }),
  ngang_nguc: chup(1.2, 0.36, [2, 0, 0], [0, -16], { chan: [-0.1, 0.08] }, { chan: [0.1, -0.06] }),
  ngang_hong: chup(
    0.92,
    0.36,
    [6, 0, 0],
    [0, -12],
    { chan: [-0.1, 0.36], goi: [-0.1, 1, 0.4] },
    { chan: [0.1, -0.33, 0.02], got: 0.03, goi: [0.05, -1, 0.7], huongMui: [0, -0.8, 0.45] },
    { ghe: 0.37 },
  ),
  ngang_goi: chup(
    0.58,
    0.46,
    [22, 0, 0],
    [0, -14],
    { chan: [-0.15, 0.2], goi: [-0.35, 1, 0.8] },
    { chan: [0.15, 0.1], got: 0.06, goi: [0.35, 1, 0.8] },
    { ghe: 0.17 },
  ),
}
export const CAO_MAY = { ngang_goi: 0.58, ngang_hong: 0.92, ngang_nguc: 1.2, ngang_mat: 1.46 }

// Dáng chưa tạo dáng: đứng hoặc ngồi thẳng, hai tay buông. Hình "Tạo dáng" đi từ đây tới dáng hoàn chỉnh.
const kep = (v, a, b) => Math.max(a, Math.min(b, v))
function thuong(p, loai) {
  const cung = {
    than: [0, 0, 0],
    hong: [0, 0, 0],
    cong: 0,
    xoay: Math.abs(p.xoay ?? 0) > 100 ? p.xoay : 0,
    x: p.x,
    z: p.z,
    dat: p.dat,
    cao: p.cao,
    ghe: p.ghe,
    ly: p.ly,
    nhin: [0, 0, 0],
  }
  if (p.ghe == null) return { ...cung, L: { chan: [-0.1, 0], tay: THONG(-1) }, R: { chan: [0.1, 0], tay: THONG(1) } }
  const cao = p.ghe > 0.3,
    bac = loai === 'bac' && cao,
    xom = p.ghe > 0.02 && !cao && loai === 'khong',
    chan = bac ? [Math.max(0.52, p.L.chan[1]), 0.15] : xom ? [0.24, 0] : [cao ? 0.4 : 0.42, 0],
    tay = (s, k) => ({ at: 'goi' + s, off: [0, 0.08, cao ? -0.12 : -0.05], ngon: [0, -0.3, 1], long: [0, -1, 0], khuyu: [0.45 * k, -0.7, -0.6] })
  return { ...cung, L: { chan: [-0.1, ...chan], tay: tay('L', -1) }, R: { chan: [0.1, ...chan], tay: tay('R', 1) } }
}
// Mặt quay về máy hết mức cổ cho phép
const matVe = (q) => {
  const b = (q.xoay ?? 0) + (q.than?.[2] ?? 0) + (q.hong?.[2] ?? 0)
  return { ...q, nhin: [kep(0, b - 58, b + 58), 0, 0] }
}
// Sáu chặng của một dáng: chưa tạo dáng, vào chỗ, chân, người, tay, mặt
export const TEN_CHANG = ['sai', 'cho', 'chan', 'nguoi', 'tay', 'mat']
export function chang(id) {
  const D = DANG[id],
    n = D.nguoi.length,
    dau = (x) => Math.sign(x ?? 0)
  // Nhiều người: lúc đầu đứng tách ra, vào chỗ thì sát lại nhưng chưa chồng vai, tới lúc đặt chân mới vào đúng chỗ của dáng
  const tach = (p) => {
      const x = Math.abs(p.x ?? 0)
      if (n < 2 || !x || D.do === 'bac') return p.x
      return dau(p.x) * (p.ghe != null ? Math.max(x, Math.min(x * 1.75, 0.475 * (D.rong ?? 1) - 0.2)) : Math.max(x * 1.4, n === 2 ? 0.4 : 0.52))
    },
    cachZ = n === 3 ? Math.abs((D.nguoi[0].z ?? 0) - (D.nguoi[1].z ?? 0)) : 0
  const sat = (p) => {
    const x = Math.abs(p.x ?? 0)
    return n < 2 || !x || p.ghe != null || D.do === 'bac' ? p.x : dau(p.x) * Math.max(x, n === 2 ? 0.215 : cachZ > 0.2 ? 0.3 : 0.4)
  }
  return D.nguoi.map((p) => {
    const t = { ...thuong(p, D.do), x: sat(p) },
      chi = (s) => {
        const { tay, vai, ...c } = p[s]
        return c
      },
      quay = Math.abs(p.xoay ?? 0) > 100,
      s1 = {
        ...t,
        x: p.x,
        xoay: p.xoay ?? 0,
        than: [0, 0, quay ? 0 : -kep(p.xoay ?? 0, -32, 32)],
        L: { ...chi('L'), tay: t.L.tay },
        R: { ...chi('R'), tay: t.R.tay },
      },
      s2 = { ...s1, than: p.than, hong: p.hong, cong: p.cong, cam: p.cam, chung: p.chung },
      s3 = { ...s2, L: p.L, R: p.R }
    return [matVe({ ...t, x: tach(p), z: n > 1 && p.ghe == null && D.do === 'khong' ? 0 : p.z }), matVe(t), matVe(s1), matVe(s2), matVe(s3), p]
  })
}
export const SAI = {
  goi: {
    do: 'ghe',
    nguoi: [
      {
        ghe: 0.45,
        than: [4, 0, 0],
        nhin: [0, 0, 0],
        L: { chan: [-0.1, 0.4], tay: { at: 'goiL', off: [0, 0.08, -0.1], ngon: [0, -0.3, 1], long: [0, -1, 0] } },
        R: { chan: [0.1, 0.4], tay: { at: 'goiR', off: [0, 0.08, -0.1], ngon: [0, -0.3, 1], long: [0, -1, 0] } },
      },
    ],
  },
  hang: {
    do: 'khong',
    nguoi: [-0.78, 0, 0.78].map((x) => ({
      x,
      than: [0, 0, 0],
      nhin: [0, 0, 0],
      L: { chan: [-0.1, 0], tay: THONG(-1) },
      R: { chan: [0.1, 0], tay: THONG(1) },
    })),
  },
}
