/**
 * v0.217 (TDH-067, chu he thong 25-26/12) NOI DUY NHAT quyet dinh dong LK dung LOAI ke hoach nao. item_plan co 2 loai TACH HAN:
 *  - NGAY  = ngay du kien: ngay hang ve chung cua don -> nhac viec, bat loi qua ngay, so lan lui.
 *  - TUAN  = ke hoach tuan: tuan dang ky phai ve du -> bao cao ke hoach / thuc ve.
 * Moi loai tu <= SL dat, KHONG cong chung. Dong co ca hai:
 *  - xem NGAY DU KIEN  -> lay NGAY; chua co NGAY thi tam lay thu Bay cua tuan (KH_NGAY_SQL, nhan "Tam theo tuan" = ndk_tam_tuan).
 *  - bao cao KE HOACH  -> lay TUAN; khong co TUAN thi lay NGAY (KH_BAO_CAO_SQL) -> moi dong chi tinh 1 lan.
 * Dong chi co 1 loai: ca hai bo loc deu tra du moi dot (giong het truoc v0.217).
 * Tham so p = bi danh (alias) cua item_plan trong cau SQL; van phai tu loc p.deleted_at IS NULL.
 */
const conSong = (p: string, dk: string) =>
  `EXISTS (SELECT 1 FROM item_plan kx WHERE kx.eo_item_id = ${p}.eo_item_id AND kx.deleted_at IS NULL AND ${dk})`;
export const KH_NGAY_SQL = (p: string) => `(${p}.loai <> 'TUAN' OR NOT ${conSong(p, "kx.loai <> 'TUAN'")})`;
export const KH_BAO_CAO_SQL = (p: string) => `(${p}.loai = 'TUAN' OR NOT ${conSong(p, "kx.loai = 'TUAN'")})`;

/** Tong SL ke hoach lon nhat trong 2 loai cua 1 dong (de so voi SL dat) - bieu thuc tong hop tren item_plan alias p. */
export const TONG_KH_SQL = (p: string) =>
  `MAX(COALESCE(SUM(CASE WHEN ${p}.loai = 'TUAN' THEN ${p}.planned_qty END), 0), COALESCE(SUM(CASE WHEN ${p}.loai <> 'TUAN' THEN ${p}.planned_qty END), 0))`;

export async function tongKeHoach(db: D1Database, itemId: number): Promise<number> {
  const r = await db.prepare(`SELECT ${TONG_KH_SQL("p")} s FROM item_plan p WHERE p.eo_item_id = ? AND p.deleted_at IS NULL`).bind(itemId).first<{ s: number }>();
  return r?.s ?? 0;
}
