/**
 * TDH-063 Chon KY dung chung cho 2 bao cao "Dap ung theo doi tac" va "Tien do ve hang": Tuan / Thang / Quy (chon nhieu) hoac Khoang ngay.
 * Lua chon nam tren duong link (kieu, ky, tu, den, dt, kho) de gui nguoi khac. Danh sach ky lay tu API (ds_ky) - FE khong tu tinh tuan.
 */
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { api } from "../../api/client";
import { ChonNhieu, noiDs, tachDs } from "../../components/ChonNhieu";
import { useToast } from "../../gd/ThanhTren";
import { ngayVN } from "../../gd/Bang";

export type KieuKy = "tuan" | "thang" | "quy" | "khoang";
export interface SoDapUng { so_po: number; so_dong: number; sl_kh: number; sl_ve: number; sl_ve_nay: number; con_thieu: number; ty_le: number | null; so_lan_lui: number; sl_chua_kh: number; dong_chua_kh: number }
export interface DoiTacDU extends SoDapUng { doi_tac: string; theo_ky: Record<string, SoDapUng> }
export interface KyDU { ma: string; tu: string; den: string; so_tuan: number }
export interface DongThieu { item: number; eo_id: number; po: string; ma_lk: string; ten_lk: string | null; kho: string | null; doi_tac: string; ngay: string; sl: number; lui: number; ky: string; sl_ve: number; sl_ve_nay: number; thieu: number; so_ngay_tre: number }
export interface DongChua { item: number; eo_id: number; po: string; ma_lk: string; ten_lk: string | null; kho: string | null; doi_tac: string; nguoi_dat: string | null; ngay: string; sl_dat: number; sl_kh: number; sl_ve: number; sl_chua: number; so_ngay: number; da_hoi: boolean; hen_lai: string | null; trong_ky: boolean }
export interface NguoiChua { nguoi_dat: string | null; so_po: number; so_dong: number; sl_chua: number; qua_7_ngay: number; da_hoi: number; chua_lam: number }
export interface KqDapUng {
  kieu: KieuKy; ky: string[]; tu?: string; den?: string; hom_nay: string; tong: SoDapUng; theo_ky: Record<string, SoDapUng>; doi_tac: DoiTacDU[]; theo_nguoi: NguoiChua[];
  thieu: DongThieu[]; chua: DongChua[]; ds_ky: Record<"tuan" | "thang" | "quy", KyDU[]>; ds_doi_tac: string[]; ds_kho: string[];
}

const ngan = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
export const khoangTxt = (k: { tu: string; den: string }) => `${ngan(k.tu)} – ${ngan(k.den)}${k.tu.slice(0, 4) !== k.den.slice(0, 4) ? `/${k.den.slice(0, 4)}` : ""}`;
/** ten ky: Tuần 50 / Tháng 12/2026 / Quý 4/2026 (tuan khac nam nay kem nam) */
export function tenKy(ma: string, namNay?: string): string {
  let m = /^Y(\d{2})-W(\d{2})$/.exec(ma);
  if (m) return `Tuần ${Number(m[2])}${namNay && namNay.slice(2, 4) === m[1] ? "" : `/20${m[1]}`}`;
  if ((m = /^(\d{4})-Q(\d)$/.exec(ma))) return `Quý ${m[2]}/${m[1]}`;
  if ((m = /^(\d{4})-(\d{2})$/.exec(ma))) return `Tháng ${Number(m[2])}/${m[1]}`;
  return "Khoảng ngày";
}
export const phanTram = (x: number | null) => (x == null ? "—" : `${(Math.floor(x * 1000 + 1e-6) / 10).toLocaleString("vi-VN", { minimumFractionDigits: 1 })}%`);
/** 1 muc canh bao (chu he thong chot cau 3): duoi 80% do, tu 80% xanh */
export const mauTyLe = (x: number | null) => (x == null ? "var(--ink-400)" : x < 0.8 ? "var(--coral-600)" : "var(--teal-600)");
export const TyLe = ({ x }: { x: number | null }) => <b style={{ color: mauTyLe(x) }}>{phanTram(x)}</b>;
/** gia tri sap xep: ky khong co ke hoach xep CUOI khi xep thap -> cao */
export const vTyLe = (x: number | null) => (x == null ? Infinity : Math.floor(x * 1000 + 1e-6) / 10);

export function useKyBaoCao(kieuCho: KieuKy[], macDinh: KieuKy, gan?: number) {
  const [sp, setSp] = useSearchParams();
  const kieu = (kieuCho.includes(sp.get("kieu") as KieuKy) ? sp.get("kieu") : macDinh) as KieuKy;
  const ky = tachDs(sp.get("ky")), dt = tachDs(sp.get("dt")), kho = tachDs(sp.get("kho"));
  const tu = sp.get("tu") ?? "", den = sp.get("den") ?? "";
  const loiNgay = kieu !== "khoang" ? "" : !tu || !den ? "Chọn từ ngày và đến ngày" : tu > den ? "Từ ngày phải trước hoặc bằng đến ngày" : "";
  const dat = (p: Record<string, string | null>) => setSp((s) => { const n = new URLSearchParams(s); for (const [k, v] of Object.entries(p)) if (v) n.set(k, v); else n.delete(k); return n; }, { replace: true });
  const ts = new URLSearchParams({ kieu, thieu: "1" });
  if (kieu === "khoang") { ts.set("tu", tu); ts.set("den", den); } else if (ky.length) ts.set("ky", noiDs(ky)); else if (gan) ts.set("gan", String(gan));
  if (dt.length) ts.set("doi_tac", noiDs(dt));
  if (kho.length) ts.set("kho", noiDs(kho));
  const q = useQuery({ queryKey: ["dap-ung", ts.toString()], queryFn: () => api.get<KqDapUng>(`/reports/dap-ung-doi-tac?${ts}`), enabled: !loiNgay, placeholderData: keepPreviousData });
  return { kieu, ky, dt, kho, tu, den, loiNgay, dat, q };
}
export type TtKy = ReturnType<typeof useKyBaoCao>;

const TEN_KIEU: Record<KieuKy, [string, string]> = { tuan: ["Tuần", "Tuần"], thang: ["Tháng", "Thg"], quy: ["Quý", "Quý"], khoang: ["Khoảng ngày", "Ngày"] };
/** o chon ky dat tren thanh tren (cung 1 dong, dung lai kieu .lkd-ct cua LK da dat) */
export function ChonKy({ t, cho }: { t: TtKy; cho: KieuKy[] }) {
  const d = t.q.data;
  const ds = t.kieu === "khoang" ? [] : (d?.ds_ky[t.kieu] ?? []);
  const doiKieu = (k: KieuKy) => {
    const n = d?.hom_nay ?? new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
    t.dat({ kieu: k, ky: null, tu: k === "khoang" ? `${n.slice(0, 7)}-01` : null, den: k === "khoang" ? n : null });
  };
  return (
    <div className="lkd-ct du-ky gd-p">
      <div className="seg" role="group" aria-label="Kiểu kỳ">
        {cho.map((k) => <button key={k} className={t.kieu === k ? "on" : ""} onClick={() => t.kieu !== k && doiKieu(k)}><span className="dai">{TEN_KIEU[k][0]}</span><span className="ngan">{TEN_KIEU[k][1]}</span></button>)}
      </div>
      {t.kieu === "khoang"
        ? <span className="du-ngay" title={t.loiNgay || undefined}>
          <input type="date" aria-label="Từ ngày" className={`inp${t.loiNgay ? " loi" : ""}`} value={t.tu} onChange={(e) => t.dat({ tu: e.target.value || null })} />–
          <input type="date" aria-label="Đến ngày" className={`inp${t.loiNgay ? " loi" : ""}`} value={t.den} onChange={(e) => t.dat({ den: e.target.value || null })} /></span>
        : <ChonNhieu width={t.kieu === "tuan" ? 150 : 178} title="Kỳ cần xem" placeholder={t.kieu === "tuan" ? "Chọn tuần" : t.kieu === "thang" ? "Chọn tháng" : "Chọn quý"} value={t.ky.length ? t.ky : (d?.kieu === t.kieu ? d.ky : [])}
            onChange={(v) => t.dat({ ky: v.length ? noiDs(v) : null })}
            options={ds.map((k) => ({ v: k.ma, l: `${tenKy(k.ma, d?.hom_nay)} · ${khoangTxt(k)}${t.kieu === "tuan" ? "" : ` · ${k.so_tuan} tuần`}` }))} nhanNgan={(v) => tenKy(v, d?.hom_nay)} />}
    </div>
  );
}

/** cau mo ta ky dang xem */
export function kyTxt(d: KqDapUng): string {
  if (d.kieu === "khoang") return `${ngayVN(d.tu)} – ${ngayVN(d.den)}`;
  if (d.ky.length > 2) return `${d.ky.length} ${d.kieu === "tuan" ? "tuần" : d.kieu === "thang" ? "tháng" : "quý"}`;
  return d.ky.map((k) => { const x = d.ds_ky[d.kieu as "tuan"].find((y) => y.ma === k); return tenKy(k, d.hom_nay) + (x ? ` (${khoangTxt(x)})` : ""); }).join(", ");
}

/** chip bo loc doi tac / kho dang bat */
export function ChipLoc({ t }: { t: TtKy }) {
  const ds = ([["dt", "Đối tác", t.dt], ["kho", "Kho", t.kho]] as const).filter(([, , v]) => v.length);
  if (!ds.length) return null;
  return <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "0 2px 8px" }}>
    {ds.map(([k, l, v]) => <span key={k} className="chip" title={v.join(", ")}>{l}: {v[0]}{v.length > 1 ? ` +${v.length - 1}` : ""}<button onClick={() => t.dat({ [k]: null })} aria-label={`Xoá lọc ${l}`}>×</button></span>)}
  </div>;
}

/** ma + nut sao chep ⧉ (khong mo dong khi bam) */
export function MaChep({ ma, children }: { ma: string; children?: React.ReactNode }) {
  const toast = useToast();
  const [ok, setOk] = useState(false);
  return <span style={{ whiteSpace: "nowrap" }}>{children ?? ma}<button className="ma-chep" title={`Sao chép ${ma}`} aria-label={`Sao chép ${ma}`}
    onClick={(e) => { e.stopPropagation(); navigator.clipboard?.writeText(ma).then(() => { setOk(true); setTimeout(() => setOk(false), 1200); }, () => toast("Trình duyệt không cho sao chép")); }}>{ok ? "✓" : "⧉"}</button></span>;
}
