/** v0.181 COT BANG PHIEU YEU CAU THAY DOI dung chung (demo ycCols): trang PO (tab Yeu cau) + man Yeu cau thay doi. */
import { soVN, type CotBang } from "./Bang";
import { ten } from "../lib/format";
import { congGioLV, demGioLV, nowVN } from "../lib/giaiTrinh";
import { docAnh } from "../components/AnhGt";
import { TEN_YC, type LoaiYc } from "../components/YeuCau";

const YC_MAU: Record<string, string> = { HUY_PO: "b-err", HUY_DONG: "b-warn", DOI_MA: "b-info", DOI_SL: "b-vio" };
export const YC_TT: Record<string, [string, string]> = { CHO_DUYET: ["Chờ duyệt", "b-warn"], DA_DUYET: ["Đã duyệt · đã áp dụng", "b-ok"], TU_CHOI: ["Từ chối", "b-err"], DA_RUT: ["Người gửi đã rút", ""], LOI_AP_DUNG: ["Duyệt nhưng không áp dụng được", "b-err"] };
export const lkTxtYc = (y: any) => (y.loai === "HUY_PO" ? `Cả PO · ${(y.item_ids ?? []).length} dòng` : ((y.du_lieu?.truoc ?? []) as any[]).map((x) => x.part_code).join(", "));
/** gio con lai / tre (gio LV) cua phieu cho duyet: han = luc gui + 8 gio LV */
export const gioYc = (y: any): number | null => {
  if (y.mau_gio !== undefined) return y.mau_gio;
  if (y.trang_thai !== "CHO_DUYET" || !y.tao_luc) return null;
  const han = congGioLV(y.tao_luc, 8), now = nowVN();
  return han >= now ? Math.round(demGioLV(now, han)) : -Math.round(demGioLV(han, now));
};

export function cotYc(poCua: (y: any) => string): CotBang<any>[] {
  return [
    { k: "ma", l: "Mã phiếu", t: "text", r: (y) => <b>{y.ma}</b>, m: "title" },
    { k: "loai", l: "Loại", t: "set", v: (y) => TEN_YC[y.loai as LoaiYc], r: (y) => <span className={`badge ${YC_MAU[y.loai]}`}>{TEN_YC[y.loai as LoaiYc]}</span>, m: "badge" },
    { k: "po", l: "PO", t: "text", v: poCua, r: (y) => <span className="lk mono">{poCua(y)}</span>, m: "sub" },
    { k: "nd", l: "Nội dung", t: "text", v: (y) => lkTxtYc(y) + (y.du_lieu?.ma_moi ? " → " + y.du_lieu.ma_moi : ""), m: "sub",
      r: (y) => (y.loai === "DOI_MA" ? <>{lkTxtYc(y)} <b style={{ color: "var(--ocean-700)" }}>→ {y.du_lieu?.ma_moi}</b></> : y.loai === "DOI_SL" ? <>{lkTxtYc(y)} · SL → <b>{soVN(y.du_lieu?.sl_moi)}</b></> : lkTxtYc(y)) },
    { k: "ly", l: "Lý do", t: "set", v: (y) => y.ly_do_ma ?? "", m: "meta" },
    { k: "anh", l: "Ảnh", t: "num", al: "r", v: (y) => docAnh(y.hinh_anh).length, r: (y) => { const n = docAnh(y.hinh_anh).length; return n ? `📎 ${n}` : "—"; }, m: "meta" },
    { k: "nguoi", l: "Người gửi", t: "set", v: (y) => ten(y.nguoi_tao), m: "sub" },
    { k: "tao", l: "Gửi ngày", t: "date", v: (y) => String(y.tao_luc ?? "").slice(0, 10), m: "meta" },
    { k: "duyet", l: "Người duyệt", t: "set", v: (y) => (y.nguoi_duyet ? ten(y.nguoi_duyet) : "Admin") },
    { k: "tt", l: "Trạng thái", t: "set", v: (y) => YC_TT[y.trang_thai]?.[0] ?? y.trang_thai, r: (y) => <span className={`badge ${YC_TT[y.trang_thai]?.[1] ?? ""}`}>{YC_TT[y.trang_thai]?.[0] ?? y.trang_thai}</span>, m: "badge" },
    { k: "gio", l: "Hạn duyệt", t: "num", al: "r", v: (y) => gioYc(y) ?? "", m: "amt",
      r: (y) => { const g = gioYc(y); return g == null ? "—" : g < 0 ? <b style={{ color: "var(--coral-600)" }}>trễ {-g}h</b> : `còn ${g}h`; } },
  ];
}
