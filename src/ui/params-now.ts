/**
 * Phần sau dấu hỏi của đường dẫn, đúng ở lúc gọi. React Router đợi máy rảnh mới vẽ lại theo đường dẫn mới, nên chạm một thẻ
 * rồi bấm nút ngay thì useSearchParams trong nút đó còn là thẻ cũ
 */
export const paramsNow = (): URLSearchParams => new URLSearchParams(location.hash.split('?')[1])
