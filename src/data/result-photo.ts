// Ảnh vừa chụp, để so với mẫu. Ảnh có mặt người: chỉ nằm trong máy, không đi vào lượt hỏi AI nào.
import { shrink } from './images'

export interface ResultPhoto {
  blob: Blob
  thumb: Blob
  width: number
  height: number
}
/** Vẽ lại thành JPEG đứng đúng chiều, cạnh dài 1600, không còn EXIF, kèm ảnh thu nhỏ 400 */
export async function readResult(file: Blob): Promise<ResultPhoto> {
  const photo = await shrink(file, 1600, 0.85)
  return { ...photo, thumb: (await shrink(photo.blob, 400, 0.8)).blob }
}
