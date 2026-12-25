/**
 * Xin máy giữ dữ liệu của app lâu dài. Không xin thì lúc máy đầy Safari được dọn cả kho.
 * App mở từ màn hình chính thì iPhone thường cho, không hiện câu hỏi nào (https://webkit.org/blog/14403/updates-to-storage-policy/).
 * null: máy không có API này, hoặc có mà báo lỗi
 */
export async function askToKeep(): Promise<boolean | null> {
  try {
    return (await navigator.storage.persisted()) || (await navigator.storage.persist())
  } catch {
    return null
  }
}
