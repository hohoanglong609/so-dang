// Mở app cho iPhone xem qua Wi-Fi trong nhà: chạy máy chủ thử, tìm địa chỉ của laptop, in mã QR.
import { networkInterfaces } from 'node:os'
import { pathToFileURL } from 'node:url'
import { createServer } from 'vite'
import qr from 'qrcode-terminal'

/** Chọn địa chỉ iPhone vào được: bỏ mạng ảo (VMware, WSL, Hyper-V...), ưu tiên Wi-Fi, rồi tới mạng 192.168 */
export function pickAddress(nets) {
  const all = Object.entries(nets).flatMap(([name, list]) => (list ?? []).filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')).map((a) => ({ name, address: a.address })))
  const score = ({ name, address }) =>
    (/vethernet|vmware|virtualbox|vbox|hyper-v|wsl|docker|tailscale|zerotier|radmin|hamachi|vpn|tap|tun/i.test(name) ? -100 : 0) +
    (/wi-?fi|wlan|wireless/i.test(name) ? 10 : 0) +
    (address.startsWith('192.168.') ? 5 : address.startsWith('10.') ? 3 : 1)
  return all.sort((a, b) => score(b) - score(a)).map((a) => a.address)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // hmr tắt: Claude Code sửa file trong lúc Long đang xem thì iPhone không tự nạp lại giữa chừng
  const server = await createServer({ server: { host: true, port: 5173, hmr: false, ws: false }, clearScreen: false, logLevel: 'warn' })
  await server.listen()
  const { port } = server.httpServer.address()
  const [address, ...others] = pickAddress(networkInterfaces())
  if (!address) {
    console.log('\nLaptop chưa nối mạng nào. Nối Wi-Fi rồi chạy lại.\n')
    process.exit(1)
  }
  const url = `http://${address}:${port}/`
  qr.generate(url, { small: true }, (code) => console.log(`\n${code}`))
  console.log(`Trên iPhone: nối cùng Wi-Fi với laptop, mở Camera, quét mã trên, hoặc gõ vào Safari:\n\n   ${url}\n`)
  if (others.length) console.log(`Không vào được thì thử: ${others.map((a) => `http://${a}:${port}/`).join('  ')}`)
  console.log('Windows hỏi về tường lửa cho Node.js thì bấm Allow. Vẫn không vào được: Cài đặt Windows, Network, chọn mạng đang dùng, đổi sang Private.')
  console.log('Để cửa sổ này mở trong lúc xem. Xem xong thì đóng lại.\n')
}
