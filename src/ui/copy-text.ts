/** Chép chữ vào bộ nhớ tạm. Gọi ngay trong cú chạm: iPhone chỉ cho chép lúc người dùng vừa bấm. false: máy không cho */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Mở qua http trong nhà thì không có navigator.clipboard, dùng lối cũ
  }
  const area = document.createElement('textarea')
  area.value = text
  area.readOnly = true
  // Cỡ chữ 16 px trở lên thì iPhone không phóng to trang khi chạm vào ô
  area.style.cssText = 'position:fixed;inset:0 auto auto 0;font-size:16px;opacity:0'
  document.body.append(area)
  area.focus()
  area.setSelectionRange(0, text.length)
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    area.remove()
  }
}
