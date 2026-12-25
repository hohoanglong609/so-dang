// Máy nghiêng thế nào lúc chụp, đọc từ file ảnh gốc. Phải đọc trước khi thu nhỏ: ảnh thu nhỏ không còn EXIF.
import { gravityIn, type Gravity } from '../core/tilt'

/** null: không phải ảnh iPhone, hoặc ảnh qua Zalo, ảnh chụp màn hình đã mất phần này */
export async function readGravity(file: Blob): Promise<Gravity | null> {
  try {
    const { default: exifr } = await import('exifr'),
      tags = await exifr.parse(await file.arrayBuffer(), { pick: ['MakerNote'], makerNote: true })
    return gravityIn(tags?.makerNote)
  } catch {
    return null
  }
}
