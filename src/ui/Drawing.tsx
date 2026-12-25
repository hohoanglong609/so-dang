// Hình nhỏ app tự vẽ: vẽ dần từng tấm, ô đang nhìn thấy vẽ trước. Vẽ rồi thì giữ lại trong máy, lần sau mở là có ngay.
import { useEffect, useRef, useState } from 'react'
import { nearest } from '../core/nearest'
import { drawingShelf } from '../data/drawings'
import { drawPoseThumb, type Pose } from '../ve'
import { quiet } from './quiet'

type Draw = (ctx: CanvasRenderingContext2D, width: number, height: number) => void | Promise<void>
interface Props {
  /** Hình nào trong máy. Vẽ khác đi thì phải là tên khác */
  name: string
  width: number
  height: number
  /** Thứ phải có rồi mới vẽ được. Chưa có thì chưa xếp hàng, để hình khác vẽ trước */
  ready?: () => Promise<unknown>
  draw: Draw
}
interface Waiting extends Props {
  cell: HTMLElement
  show: (url: string) => void
}
// Đóng gói xong thì tên file mã này đổi theo bộ máy vẽ, nên app lên bản mới là hình cũ tự bỏ. Lúc đang viết mã thì tên không đổi
const shelf = drawingShelf(import.meta.env.DEV ? null : import.meta.url.split('/').pop()!),
  waiting = new Set<Waiting>()
let drawing = false

async function drawAll(): Promise<void> {
  if (drawing) return
  drawing = true
  const canvas = document.createElement('canvas')
  for (;;) {
    await quiet()
    const next = nearest(waiting, (w) => w.cell.getBoundingClientRect(), innerHeight)
    if (!next) break
    waiting.delete(next)
    canvas.width = next.width
    canvas.height = next.height
    try {
      await next.draw(canvas.getContext('2d')!, next.width, next.height)
      const image = await new Promise<Blob | null>((done) => canvas.toBlob(done))
      if (!image) continue
      void shelf.keep(next.name, image)
      next.show(shelf.at(next.name)!)
    } catch (e) {
      // Hỏng một hình thì ô đó để trống, các ô khác vẫn phải có hình. Mở lại màn là vẽ lại
      reportError(e)
    }
  }
  // Trả bộ nhớ ngay, iPhone giữ canvas cũ rất lâu
  canvas.width = canvas.height = 0
  drawing = false
}

export function Drawing(props: Props) {
  const { name } = props,
    cell = useRef<HTMLCanvasElement>(null),
    latest = useRef(props),
    healed = useRef(false),
    [url, show] = useState(() => shelf.at(name))
  latest.current = props
  // Kho đứt lúc app nằm nền thì đường dẫn tạm của hình chết theo. Tìm lại hoặc vẽ lại, chỉ một lần: hình hỏng sẵn trong máy thì thôi
  const heal = () => {
    if (healed.current) return
    healed.current = true
    shelf.drop(name)
    show(undefined)
  }
  useEffect(() => {
    if (url) return
    let mine: Waiting | null = null,
      on = true
    const line = async () => {
      const found = await shelf.find(name)
      if (found) return on && show(found)
      await latest.current.ready?.()
      // Vừa rời màn thì ô đã gỡ mà hàm dọn bên dưới có khi chưa tới lượt. Xếp ô đã gỡ vào hàng là vòng vẽ hỏng giữa chừng, từ đó không hình nào được vẽ nữa
      if (!on || !cell.current) return
      mine = { ...latest.current, cell: cell.current, show }
      waiting.add(mine)
      void drawAll()
    }
    // Không có thứ cần để vẽ thì ô để trống, mở lại màn là hỏi lại. Bài học của hình đó mới nói rõ phải làm gì
    line().catch(() => undefined)
    return () => {
      on = false
      if (mine) waiting.delete(mine)
    }
  }, [name, url])
  // Không nhận cú chạm: hình về đúng lúc ngón tay đang đặt lên khung trống thì khung bị thay, trình duyệt bỏ luôn cú chạm. Để cả thẻ nhận
  const style = { aspectRatio: `${props.width}/${props.height}`, pointerEvents: 'none' } as const
  return url ? <img src={url} alt="" style={style} onError={heal} /> : <canvas ref={cell} width={1} height={1} style={style} />
}

// Ô rộng nhất là 193 điểm trên máy rộng 430, nhân 3 cho nét
const WIDTH = 580,
  HEIGHT = 696
/** Hình nhỏ của một dáng, nền trong */
export const PosePicture = ({ pose }: { pose: Pose }) => (
  <Drawing key={pose.id} name={`dang/${pose.id}`} width={WIDTH} height={HEIGHT} draw={(ctx, w, h) => drawPoseThumb(ctx, w, h, pose.id)} />
)
