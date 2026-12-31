import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { Consent } from '../src/app/Consent'

it('Consent nói rõ người của Google có thể xem ảnh khi dùng khóa miễn phí', () => {
  const html = renderToStaticMarkup(<Consent onAnswer={() => {}} />)
  expect(html).toContain(
    '<p>Ảnh cảnh sẽ được gửi cho Google. Với khóa miễn phí, Google có thể dùng ảnh để cải thiện sản phẩm và người của họ có thể xem ảnh. Chỉ gửi ảnh không có mặt người.</p>',
  )
})
