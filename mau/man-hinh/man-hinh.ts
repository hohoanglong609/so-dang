// Các màn mẫu của app, vẽ bằng đúng bộ máy và đúng CSS của app, số liệu giả. Mở bằng npm run dev rồi vào /mau/man-hinh/
// Thêm ?m=chon-cho để xem riêng một màn ở cỡ 390 x 844.
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import '../../src/ui/app.css'
import { drawPoseThumb, drawResult, drawSpots, moveSpot, poseById, poseLesson, shootLesson, type Lesson, type OverviewPhoto } from '../../src/ve'
import { sampleScene } from '../../src/data/sample-scene'

const ICON = {
  back: '<path d="m15 5-7 7 7 7"/>',
  scene: '<path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3"/><circle cx="12" cy="12" r="3.2"/>',
  pose: '<circle cx="12.4" cy="4.4" r="2.2"/><path d="M12 9.2 9.4 14l2.6 2-1 5M12 9.2l3.6 2.6 2.4-2.4M12 9.2 8.4 10.6 7 14M12 16l3.4 1.6.8 3.6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M5.6 18.4l1.7-1.7M16.7 7.3l1.7-1.7"/>',
  add: '<path d="M12 5v14M5 12h14"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
}
const icon = (k: keyof typeof ICON) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`
const TEN = { canh_rong: 'Cảnh rộng', toan_than: 'Toàn thân', nua_nguoi: 'Nửa người', can_mat: 'Cận mặt' }
const url = (n: string) => `/canh-mau/${n}.jpg`

/* ---------- Ba tấm tổng quát và năm chỗ đứng ---------- */
const load = async (n: string, number: number): Promise<OverviewPhoto> => {
  const image = new Image()
  image.src = url(n)
  await image.decode()
  return { id: n, image, width: image.naturalWidth, height: image.naturalHeight, focal35: 26, horizon: 0.5, number }
}
const photos = await Promise.all([load('pho-1', 1), load('pho-2', 2), load('pho-3', 3)])
const picks = sampleScene.shots
const pose = (i: number) => poseById(picks[i]!.spot.poseId)!
const framing = (i: number) => TEN[pose(i).photo.framing]

/* ---------- Mảnh dùng lại ---------- */
const bar = (on: number) =>
  `<nav class="tabs">${(
    [
      ['scene', 'Cảnh'],
      ['pose', 'Dáng'],
      ['gear', 'Cài đặt'],
    ] as const
  )
    .map(([k, t], i) => `<a href="#"${i === on ? ' aria-current="page"' : ''}>${icon(k)}${t}</a>`)
    .join('')}</nav>`
const tabs = (on: number) => `<div class="pick" role="group">${['Chọn chỗ', 'Tạo dáng', 'Cách chụp'].map((t, i) => `<button aria-pressed="${i === on}">${t}</button>`).join('')}</div>`
const leave = `<button class="leave" aria-label="Về trang Cảnh">${icon('back')}</button>`
const play = `<button class="play" aria-label="Tạm dừng"><svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg></button>`
const strip = (on: number, shot: number[] = []) =>
  `<div class="results">${picks
    .map((p, i) => `<button aria-pressed="${i === on}"${shot.includes(i) ? ' class="shot"' : ''}><canvas data-result="${i}" width="288" height="384" style="width:96px"></canvas><i class="num" style="font-style:normal">${i + 1}</i><b>${framing(i)}</b><span>Tấm ${p.photo + 1}</span></button>`)
    .join('')}</div>`
const lessonPanel = (l: Lesson, on: number) =>
  `<div class="bars">${l.steps.map((_, i) => `<button aria-label="Bước ${i + 1}"><i style="transform:scaleX(${i < on ? 1 : i === on ? 0.7 : 0})"></i></button>`).join('')}</div>
  <div class="say" style="margin-top:6px"><p>${l.steps[on]!.lines[0]}</p>${l.steps[on]!.note ? `<p class="note">${l.steps[on]!.note}</p>` : `<p class="note">${l.steps[on]!.part}</p>`}</div>
  <div class="head" style="margin-top:2px"><h3>${l.kind === 'pose' ? l.title : `Bố cục: ${l.title.toLowerCase()}`}</h3><button class="link">${l.kind === 'pose' ? 'Chỉnh dáng' : 'Chỉnh cách chụp'}</button></div>
  <ol class="steps">${l.steps.map((s, i) => `<li><button${i === 0 ? ' class="dont"' : ''}${i === on ? ' aria-current="step"' : ''}><b>${i || ''}</b><span>${s.part ? `<strong>${s.part}</strong> ` : ''}${s.lines[0]}</span></button></li>`).join('')}</ol>`

/* ---------- Các màn ---------- */
const dangBai = poseLesson(picks[2]!.spot),
  chupBai = shootLesson(photos[1]!, picks[2]!.spot)
const cam = (inside: string, shots: string) => `<div class="cam"><div class="ngam" style="${inside.startsWith('url') ? `background-image:${inside}` : ''}">${inside.startsWith('url') ? '' : inside}<div class="luoi"></div><div class="zoom">${['0,5', '1', '2', '3'].map((z, i) => `<b${(inside.startsWith('url') ? 1 : 2) === i ? ' class="on"' : ''}>${z}${(inside.startsWith('url') ? 1 : 2) === i ? 'x' : ''}</b>`).join('')}</div></div><div class="che">ẢNH</div><div class="cuon">${shots}</div><div class="bam"></div></div>`
const img = (n: string) => `<img src="${url(n)}" alt="">`
const SCREENS: [string, string, string, boolean?][] = [
  ['camera-dau', 'Camera iPhone: chụp 3 đến 5 tấm tổng quát', cam(`url(${url('pho-1')})`, img('pho-2') + img('pho-3')), true],
  [
    'canh',
    'Trang Cảnh',
    `<div class="screen"><h1>Cảnh</h1>
    <section class="finder" style="background-image:url(${url('pho-3')});background-position:42% center"><h2>Thấy chỗ đẹp?</h2><p>Chụp 3 đến 5 tấm tổng quát, app chỉ chỗ đứng, dáng và cách chụp.</p><button class="btn main big">Chụp cảnh mới</button></section>
    <h2 style="margin-top:20px">Cảnh gần đây</h2>
    <ul class="list" style="margin-top:4px">${(
      [
        ['pho-1', 'Phố tường vàng', 'Đã chụp 2 trong 5 chỗ', 5, 2],
        ['quan-1', 'Quán ghế xanh', 'Đã chụp 3 trong 4 chỗ', 4, 3],
      ] as const
    )
      .map(([n, t, s, all, ok]) => `<li><a href="#"><img src="${url(n)}" alt=""><span><b>${t}</b><span class="small">${s}</span></span><span class="done">${Array.from({ length: all }, (_, i) => `<i${i < ok ? ' class="on"' : ''}></i>`).join('')}</span></a></li>`)
      .join('')}</ul>
    <button class="link">Không có mạng? Chọn nhanh một dáng</button><div class="grow"></div>${bar(0)}</div>`,
  ],
  [
    'canh-moi',
    'Cảnh mới',
    `<div class="screen"><button class="back">${icon('back')}Cảnh</button><h1>Thêm 3 đến 5 tấm</h1>
    <p style="margin-top:8px">Để 1x, cầm máy thẳng ngang mắt, thấy cả mặt sàn.</p>
    <ul class="shots" style="margin-top:14px">${['Chính diện', 'Chếch một bên', 'Lùi ra xa'].map((t, i) => `<li><div class="cell" style="background-image:url(${url(`pho-${i + 1}`)})"><i class="num" style="font-style:normal">${i + 1}</i></div><span>${t}</span></li>`).join('')}${['Góc khác', 'Góc khác'].map((t) => `<li><button class="cell empty" aria-label="Thêm ảnh">${icon('add')}</button><span>${t}</span></li>`).join('')}</ul>
    <h3 style="margin-top:18px">Mấy người mẫu?</h3><div class="pick" style="margin-top:6px"><button aria-pressed="true">1 người</button><button aria-pressed="false">2 người</button><button aria-pressed="false">3 người</button></div>
    <h3 style="margin-top:16px">Muốn chụp kiểu gì? <span class="small" style="font-weight:400">Không ghi cũng được</span></h3><input class="field" style="margin-top:6px" value="Áo trắng, muốn thấy cả giàn hoa">
    <div class="grow"></div><div class="dock"><button class="btn main big">Gợi ý cho tôi</button><p class="small">Ảnh được gửi cho Google để phân tích. Chỉ gửi ảnh không có mặt người.</p></div></div>`,
  ],
  [
    'dang-xem',
    'Trong lúc chờ AI',
    `<div class="screen"><button class="back">${icon('back')}Dừng</button><h1>AI đang xem 3 tấm</h1><p style="margin-top:8px">Thường mất 15 đến 40 giây.</p>
    <div style="display:flex;gap:8px;margin-top:18px">${[1, 2, 3].map((n) => `<div style="flex:1;border-radius:12px;aspect-ratio:3/4;background:url(${url(`pho-${n}`)}) center/cover;opacity:${n === 2 ? 1 : 0.45};${n === 2 ? 'outline:3px solid var(--accent);outline-offset:3px' : ''}"></div>`).join('')}</div>
    <div class="bars" style="margin-top:14px"><button aria-hidden="true" tabindex="-1"><i style="transform:scaleX(.46)"></i></button></div>
    <h2 style="margin-top:22px">Trong lúc chờ, bật lưới cho máy</h2><p style="margin-top:6px">Mở Cài đặt, vào Camera, bật Lưới và Thước cân bằng. Bài cách chụp canh theo hai thứ này. Chỉ cần bật một lần.</p>
    <div class="grow"></div><div class="dock"><button class="btn">Không chờ, gợi ý không cần AI</button></div></div>`,
  ],
  [
    'chon-cho',
    'Chọn chỗ',
    `<div class="screen full"><div class="stage"><canvas data-spots="2"></canvas>${leave}<div class="hint">Kéo người để đổi chỗ, chạm người để chỉnh dáng</div></div>${tabs(0)}${strip(2, [0])}
    <div class="row" style="margin-top:4px"><button class="btn main">Chỉnh dáng</button><button class="btn main">Chỉnh cách chụp</button></div><h2 style="margin-top:10px">${pose(2).title}</h2><p>${picks[2]!.spot.why}</p><div class="row" style="margin-top:12px"><button class="btn">Đổi dáng</button><button class="btn">Lật người</button></div><div style="min-height:44px"></div></div>`,
  ],
  ['tao-dang', 'Tạo dáng, cho người mẫu', `<div class="screen full"><div class="stage"><canvas data-pose="4"></canvas>${leave}${play}</div>${tabs(1)}${lessonPanel(dangBai, 4)}<div style="min-height:40px"></div></div>`],
  ['cach-chup', 'Cách chụp, cho người chụp: đứng đâu', `<div class="screen full"><div class="stage"><canvas data-shoot="1"></canvas>${leave}${play}</div>${tabs(2)}${lessonPanel(chupBai, 1)}<div style="min-height:40px"></div></div>`],
  ['canh-khung', 'Cách chụp: canh khung', `<div class="screen full"><div class="stage"><canvas data-shoot="3"></canvas>${leave}${play}</div>${tabs(2)}${lessonPanel(chupBai, 3)}<div style="min-height:40px"></div></div>`],
  ['camera-cuoi', 'Camera iPhone: canh giống khung mẫu, bấm liền 5 tấm', cam('<canvas data-result="2" width="1170" height="1560" ></canvas>', img('pho-2')), true],
  [
    'so-anh',
    'So với mẫu',
    `<div class="screen"><button class="back">${icon('back')}Chỗ 3</button><h1>So với mẫu</h1><p class="small" style="margin-top:4px">Kéo vạch giữa để xem hai hình chồng lên nhau.</p>
    <div class="compare" style="--cut:52%;margin-top:12px"><canvas data-result="2" width="1074" height="1432"></canvas><canvas class="top" data-off="2" width="1074" height="1432"></canvas><div class="bar"></div><div class="tag">Mẫu</div><div class="tag right">Vừa chụp</div></div>
    <p style="margin-top:12px">Lệch chỗ nào thì mở lại bước đó: <button class="link" style="min-height:0">canh vạch trên</button>, <button class="link" style="min-height:0">đưa vào cột giữa</button>.</p>
    <div class="grow"></div><div class="dock"><div class="row"><button class="btn">Chụp lại</button><button class="btn main">Đạt rồi</button></div></div></div>`,
  ],
  [
    'dang',
    'Thư viện dáng',
    `<div class="screen"><div style="display:flex;justify-content:space-between;align-items:center"><h1>Dáng</h1><button class="link">Thêm dáng</button></div>
    <div class="pick" style="margin-top:10px"><button aria-pressed="true">32 dáng</button><button aria-pressed="false">9 bố cục</button></div>
    <div class="chips" style="margin-top:12px">${['1 người', 'Ghế', 'Tường', 'Cửa sổ', 'Bậc thềm', 'Lan can', 'Yêu thích'].map((t, i) => `<button aria-pressed="${i === 0}">${t}</button>`).join('')}</div>
    <ul class="poses" style="margin-top:14px">${['ngoi-ghe-bat-cheo', 'dung-tay-dut-tui', 'tua-tuong-co-chan', 'ngoi-xom-nghieng-nguoi', 'buoc-di-nhin-sang-ben', 'vin-lan-can-nhin-xa']
      .map((id, i) => `<li><a href="#"><canvas data-thumb="${id}" width="513" height="616"></canvas><b>${poseById(id)!.title}</b><span class="small">${TEN[poseById(id)!.photo.framing]}</span></a></li>`.replace('</a>', `<button class="heart" aria-pressed="${i === 1}" aria-label="Yêu thích">${icon('heart')}</button></a>`))
      .join('')}</ul><div class="grow"></div>${bar(1)}</div>`,
  ],
]
const one = new URLSearchParams(location.search).get('m')
if (one) document.body.classList.add('mot')
document.getElementById('ban')!.innerHTML = SCREENS.map(([id, ten, html, toi]) => `<figure id="${id}"${id === one ? ' class="hien"' : ''}><figcaption>${ten}</figcaption><div class="may${toi ? ' toi' : ''}"><div class="tt"><span>9:41</span><i></i></div>${html}<div class="vach" style="${id.startsWith('camera') ? 'color:#fff' : ''}"></div></div></figure>`).join('')

/* ---------- Vẽ các canvas ---------- */
await document.fonts.ready
await Promise.all(['400', '600', '700'].map((w) => document.fonts.load(`${w} 16px 'Be Vietnam Pro'`, 'Đứng ngồi')))
for (const c of document.querySelectorAll('canvas')) {
  if (one && !c.closest('.hien')) continue
  const d = c.dataset
  if (c.parentElement!.classList.contains('stage')) {
    c.width = c.clientWidth * 3
    c.height = c.clientHeight * 3
  }
  const x = c.getContext('2d')!
  if (d.spots) {
    const i = +d.spots,
      k = picks[i]!.photo,
      same = picks.map((p, j) => ({ ...p, j })).filter((p) => p.photo === k)
    drawSpots(x, c.width, c.height, { photo: photos[k]!, spots: same.map((p) => p.spot), selected: same.findIndex((p) => p.j === i), firstNumber: same[0]!.j + 1 })
  }
  if (d.pose) dangBai.draw(x, c.width, c.height, { step: +d.pose })
  if (d.shoot) chupBai.draw(x, c.width, c.height, { step: +d.shoot })
  if (d.result) drawResult(x, c.width, c.height, photos[picks[+d.result]!.photo]!, picks[+d.result]!.spot, { grid: c.closest('#so-anh') != null })
  if (d.off) {
    const p = picks[+d.off]!
    drawResult(x, c.width, c.height, photos[p.photo]!, { ...moveSpot(photos[p.photo]!, p.spot, 0.012, 0.006), side: 'trai' })
  }
  if (d.thumb) drawPoseThumb(x, c.width, c.height, d.thumb)
  await new Promise((r) => setTimeout(r))
}
document.body.dataset.xong = '1'
