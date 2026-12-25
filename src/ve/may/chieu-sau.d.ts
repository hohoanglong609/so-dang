type Diem = [number, number]
/** neo: [x người, đường chân trời, chân người] theo điểm ảnh của ảnh */
export function nenMoi(neo: [number, number, number], m?: number, ha?: number): { ch: number; xa(x: number, y: number): Diem; san(x: number, y: number): Diem }
/** Con đường chụm lại ở cột nào của ảnh. hop: [trái, trên, phải, dưới] theo điểm ảnh, rong: bề rộng ảnh */
export function diemTu(hop: [number, number, number, number], rong: number): number
