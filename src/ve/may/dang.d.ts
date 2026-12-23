export interface KhungDang {
  nguoi: unknown[]
  do: string
  rong?: number
  moDuoi?: number
  latDo?: boolean
  caoDo?: number
  /** Dáng đã chỉnh: chỉnh từ dáng gốc nào, lúc chỉnh có đang lật không */
  tu?: string
  latGoc?: boolean
}
export const DANG: Record<string, KhungDang>
