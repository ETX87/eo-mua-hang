/**
 * v0.165 (chu he thong 30/11 "tach ke hoach va hang ve"): doi chieu DOT KE HOACH <-> PHIEU NHAP AMIS (MISA) cua tung dong linh kien.
 * Nguon duy nhat cho: dropdown ke hoach o tab Linh kien (popup PO) + tab Hang ve.
 *
 * Phan bo FIFO: phieu nhap khop dong (MATCHED_EO, chua huy) xep theo ngay CT tang dan, do lan luot vao cac dot ke hoach con hieu luc
 * xep theo ngay du kien tang dan (1 phieu co the chia cho nhieu dot). Phan vuot tong SL ke hoach = "ngoai ke hoach".
 * Dot ke hoach da huy (xoa mem) khong nhan hang, chi hien de tra cuu.
 */
import { dotBaoCao } from "./loaiKeHoach";

export const homNayVN = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);

export type TtKh = "DU" | "MOT_PHAN" | "QUA_NGAY" | "CHUA_TOI" | "HUY";
export const TT_KH: Record<TtKh, { l: string; c: string; mau: string; giai: string }> = {
  DU: { l: "Về đủ", c: "issued", mau: "var(--ok-ink)", giai: "Phiếu MISA đã về đủ SL đợt này" },
  MOT_PHAN: { l: "Về 1 phần", c: "final", mau: "#c26400", giai: "Phiếu MISA mới về một phần SL đợt này" },
  QUA_NGAY: { l: "Quá ngày · chưa có MISA", c: "reject", mau: "var(--danger-ink)", giai: "Đã qua ngày dự kiến nhưng chưa thấy phiếu nhập MISA" },
  CHUA_TOI: { l: "Chưa tới ngày", c: "nhap", mau: "var(--text-muted)", giai: "Chưa tới ngày dự kiến, chưa thấy phiếu MISA" },
  HUY: { l: "Đã hủy", c: "nhap", mau: "var(--text-muted)", giai: "Đợt kế hoạch đã bị xoá / thay" },
};

export type PhanPhieu = { phieu: any; sl: number };
export type DotKh = { p: any; ve: number; thieu: number; tt: TtKh; phieu: PhanPhieu[] };
export type KqDong = { dot: DotKh[]; ngoaiKh: PhanPhieu[]; slNgoaiKh: number; tongKh: number; tongVe: number };

const phieuSong = (r: any) => !r.voided_at && r.match_status === "MATCHED_EO" && r.matched_eo_item_id != null;

/** Doi chieu 1 dong: plans = dot con hieu luc, huy = dot da huy, phieu = phieu AMIS (bat ky) - chi lay phieu khop dong nay. */
export function doiChieuDong(itemId: number, plans: any[], huy: any[], phieu: any[], homNay = homNayVN()): KqDong {
  // v0.217: 2 loai ke hoach tach rieng -> moi loai tru dan hang ve rieng; "ngoai ke hoach" + tong KH tinh theo loai bao cao (tuan neu co, khong thi ngay)
  const cua = plans.filter((p) => p.eo_item_id === itemId);
  const bc = dotBaoCao<any>(cua);
  const khac = cua.filter((p) => !bc.includes(p));
  if (khac.length) {
    const a = doiChieuDong(itemId, bc, huy, phieu, homNay), b = doiChieuDong(itemId, khac, [], phieu, homNay);
    const cheo = (x: DotKh, y: DotKh) => String(x.p.planned_date).localeCompare(String(y.p.planned_date)) || x.p.id - y.p.id;
    return { ...a, dot: [...[...a.dot.filter((d) => d.tt !== "HUY"), ...b.dot].sort(cheo), ...a.dot.filter((d) => d.tt === "HUY")] };
  }
  const ps = plans.filter((p) => p.eo_item_id === itemId)
    .sort((a, b) => String(a.planned_date).localeCompare(String(b.planned_date)) || a.id - b.id);
  const rs = phieu.filter((r) => phieuSong(r) && r.matched_eo_item_id === itemId)
    .sort((a, b) => String(a.doc_date).localeCompare(String(b.doc_date)) || a.id - b.id);
  const dot: DotKh[] = ps.map((p) => ({ p, ve: 0, thieu: 0, tt: "CHUA_TOI" as TtKh, phieu: [] }));
  const ngoaiKh: PhanPhieu[] = [];
  let i = 0;
  for (const r of rs) {
    let con = Number(r.qty_in) || 0;
    while (con > 0 && i < dot.length) {
      const d = dot[i];
      const can = (Number(d.p.planned_qty) || 0) - d.ve;
      if (can <= 0) { i++; continue; }
      const sl = Math.min(can, con);
      d.ve += sl; con -= sl; d.phieu.push({ phieu: r, sl });
      if (d.ve >= (Number(d.p.planned_qty) || 0)) i++;
    }
    if (con > 0) ngoaiKh.push({ phieu: r, sl: con });
  }
  for (const d of dot) {
    const q = Number(d.p.planned_qty) || 0;
    d.thieu = Math.max(0, q - d.ve);
    d.tt = d.ve >= q ? "DU" : d.ve > 0 ? "MOT_PHAN" : String(d.p.planned_date) < homNay ? "QUA_NGAY" : "CHUA_TOI";
  }
  const dotHuy: DotKh[] = huy.filter((p) => p.eo_item_id === itemId)
    .map((p) => ({ p, ve: 0, thieu: 0, tt: "HUY" as TtKh, phieu: [] }));
  return {
    dot: [...dot, ...dotHuy], ngoaiKh, slNgoaiKh: ngoaiKh.reduce((s, x) => s + x.sl, 0),
    tongKh: ps.reduce((s, p) => s + (Number(p.planned_qty) || 0), 0), tongVe: rs.reduce((s, r) => s + (Number(r.qty_in) || 0), 0),
  };
}

/** Trang thai 1 phieu AMIS cua PO (tab Hang ve). "KHOP" = chuan; con lai = co van de (hien san). */
export type TtPhieu = "KHOP" | "NGOAI_KH" | "VUOT_SL" | "DONG_HUY" | "KHONG_KHOP" | "DA_HUY";
export const TT_PHIEU: Record<TtPhieu, { l: string; c: string; giai: string }> = {
  KHOP: { l: "Khớp chuẩn", c: "issued", giai: "Khớp dòng PO (kho + mã hàng + mã PO) và nằm trong kế hoạch" },
  NGOAI_KH: { l: "Về ngoài kế hoạch", c: "final", giai: "Khớp dòng nhưng SL vượt tổng các đợt kế hoạch (hoặc dòng chưa có kế hoạch) — cần bổ sung đợt kế hoạch" },
  VUOT_SL: { l: "Về vượt SL đặt", c: "reject", giai: "Tổng SL đã nhập của dòng vượt SL đặt — kiểm tra nhập trùng / sai PO" },
  DONG_HUY: { l: "Dòng đã hủy vẫn nhập", c: "reject", giai: "Phiếu khớp vào dòng PO đã hủy / từ chối" },
  KHONG_KHOP: { l: "Không khớp dòng", c: "reject", giai: "Phiếu mang mã PO nhưng kho / mã hàng không khớp dòng nào — kiểm tra lại phiếu MISA" },
  DA_HUY: { l: "Đã hủy đồng bộ", c: "nhap", giai: "Phiếu đã bị hủy khi đồng bộ lại AMIS (không tính về)" },
};

export type DongPhieu = { r: any; tt: TtPhieu; item: any | null; dotNgay: string[]; slNgoai: number };

export function phanLoaiPhieu(phieu: any[], items: any[], plans: any[]): DongPhieu[] {
  const itemBy = new Map(items.map((i) => [i.id, i]));
  const kqBy = new Map<number, KqDong>();
  const kq = (id: number) => { let k = kqBy.get(id); if (!k) { k = doiChieuDong(id, plans, [], phieu); kqBy.set(id, k); } return k; };
  // luy ke theo dong de biet phieu nao lam tong vuot SL dat
  const luyKe = new Map<number, number>();
  const vuot = new Set<number>();
  for (const r of [...phieu].filter(phieuSong).sort((a, b) => String(a.doc_date).localeCompare(String(b.doc_date)) || a.id - b.id)) {
    const it = itemBy.get(r.matched_eo_item_id);
    const s = (luyKe.get(r.matched_eo_item_id) ?? 0) + (Number(r.qty_in) || 0);
    luyKe.set(r.matched_eo_item_id, s);
    if (it && s > (Number(it.current_qty) || 0)) vuot.add(r.id);
  }
  return phieu.map((r) => {
    const item = r.matched_eo_item_id != null ? itemBy.get(r.matched_eo_item_id) ?? null : null;
    if (r.voided_at) return { r, tt: "DA_HUY" as TtPhieu, item, dotNgay: [], slNgoai: 0 };
    if (!phieuSong(r)) return { r, tt: "KHONG_KHOP" as TtPhieu, item, dotNgay: [], slNgoai: 0 };
    const k = kq(r.matched_eo_item_id);
    const dotNgay = k.dot.filter((d) => d.phieu.some((x) => x.phieu.id === r.id)).map((d) => String(d.p.planned_date));
    const slNgoai = k.ngoaiKh.filter((x) => x.phieu.id === r.id).reduce((s, x) => s + x.sl, 0);
    const tt: TtPhieu = item?.line_status === "CANCELLED_LINE" ? "DONG_HUY" : vuot.has(r.id) ? "VUOT_SL" : slNgoai > 0 ? "NGOAI_KH" : "KHOP";
    return { r, tt, item, dotNgay, slNgoai };
  });
}
