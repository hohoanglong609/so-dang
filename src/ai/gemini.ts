// Gọi thẳng Gemini từ trình duyệt bằng khóa của người dùng. Chỗ duy nhất trong app đụng tới thư viện của Google.
import { apiVersion, thinkingLevel } from './models'

export interface AskInput {
  apiKey: string
  model: string
  system: string
  prompt: string
  schema: object
  /** JPEG, base64, không có phần "data:image/jpeg;base64," đứng trước. Thứ tự là số thứ tự tấm */
  images: { base64: string }[]
  signal: AbortSignal
}
/** Trả về nguyên văn câu trả lời. Lỗi thì ném ra như thư viện ném, analyze.ts lo phân loại */
export type Ask = (input: AskInput) => Promise<string>

export const askGemini: Ask = async ({ apiKey, model, system, prompt, schema, images, signal }) => {
  // Thư viện nặng, chỉ tải lúc hỏi, để màn cảnh mở nhanh
  const { GoogleGenAI } = await import('@google/genai'),
    ai = new GoogleGenAI({ apiKey, apiVersion: apiVersion(model) }),
    answer = await ai.interactions.create(
      {
        model,
        system_instruction: system,
        input: [{ type: 'text', text: prompt }, ...images.map(({ base64 }) => ({ type: 'image' as const, data: base64, mime_type: 'image/jpeg' as const }))],
        response_format: { type: 'text', mime_type: 'application/json', schema },
        generation_config: { thinking_level: thinkingLevel(model) },
        store: false,
      },
      // Để mặc định thì thư viện tự gọi lại 4 lần khi gặp 429, 5xx, rớt mạng: tốn thêm lượt miễn phí mà người dùng phải chờ
      { signal, retries: { strategy: 'none' } },
    )
  return answer.output_text ?? ''
}
