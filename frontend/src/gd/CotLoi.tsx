/**
 * v0.180 COT BANG LOI dung chung (demo loiCols): PO · Ma LK · Linh kien · Ma loi · Ben · Giai doan · Ai loi · Trang thai · Phat sinh · Han GT.
 * Moi man loi (Loi theo PO, Giai trinh & nhac, Da xu ly) chuan hoa du lieu ve `DongLoi` roi dung chung bo cot nay.
 */
import { BadgeTT, MaLoi } from "./Khoi";
import type { CotBang } from "./Bang";

export interface DongLoi {
  id: number; e: number; i: number; po: string; lk: string; lkTen: string; ma: string; ten: string; ben: "NCC" | "NOI_BO" | string;
  gd: string; ai: string; tt: "CHO" | "QUA_HAN" | "VI_PHAM" | "DA_GT" | "TU" | string; luc: string; han: string | null; gtId: number | null; nd?: string | null; nhac?: number; kho?: string;
}
export const TEN_TT: Record<string, string> = { CHO: "Chờ giải trình", QUA_HAN: "Sắp hết hạn GT", VI_PHAM: "Tính vi phạm", DA_GT: "Đã giải trình", TU: "Tự khắc phục" };
const ddmm = (s?: string | null) => { if (!s) return ""; const [, m, d] = String(s).slice(0, 10).split("-"); return `${d}/${m}`; };

export function cotLoi(moGt: (id: number) => void, them: CotBang<DongLoi>[] = []): CotBang<DongLoi>[] {
  return [
    { k: "po", l: "PO", t: "text", r: (r) => <span className="lk mono">{r.po}</span>, m: "title" },
    { k: "lk", l: "Mã LK", t: "text", m: "sub" },
    { k: "lkTen", l: "Linh kiện", t: "text", m: "sub" },
    /* v0.187 cot Kho sau Ten LK (chu he thong 02/12) */ { k: "kho", l: "Kho", t: "set", v: (r) => r.kho ?? "", m: "meta" },
    { k: "ma", l: "Mã lỗi", t: "set", r: (r) => <><MaLoi ma={r.ma} ncc={r.ben === "NCC"} ten={r.ten} /> {r.ten}</>, m: "badge" },
    { k: "ben", l: "Bên", t: "set", v: (r) => (r.ben === "NCC" ? "Đối tác" : "Nội bộ"), m: "meta" },
    { k: "gd", l: "Giai đoạn", t: "set", m: "meta" },
    { k: "ai", l: "Ai lỗi", t: "set", m: "sub" },
    { k: "tt", l: "Trạng thái", t: "set", v: (r) => TEN_TT[r.tt] ?? r.tt, m: "badge",
      r: (r) => (r.gtId && r.tt === "DA_GT" ? <button className="badge b-ok" title="Mở giải trình" onClick={(e) => { e.stopPropagation(); moGt(r.gtId!); }}>Đã giải trình ›</button> : <BadgeTT t={r.tt} />) },
    { k: "luc", l: "Phát sinh", t: "date", m: "meta" },
    { k: "han", l: "Hạn GT", t: "date", v: (r) => String(r.han ?? "").slice(0, 10), m: "amt",
      r: (r) => (["CHO", "QUA_HAN"].includes(r.tt) && r.han ? <b style={{ color: r.tt === "QUA_HAN" ? "var(--coral-600)" : "inherit" }}>{ddmm(r.han)}</b> : "—") },
    ...them,
  ];
}
