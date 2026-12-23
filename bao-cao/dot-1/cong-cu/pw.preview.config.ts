// Chạy công cụ đo trên bản đã đóng gói. Chép file này ra thư mục gốc rồi mới dùng.
import base from './playwright.config'
export default { ...base, use: { ...base.use, baseURL: 'http://localhost:4179' }, webServer: { command: 'npx vite preview --port 4179 --strictPort', url: 'http://localhost:4179', reuseExistingServer: false } }
