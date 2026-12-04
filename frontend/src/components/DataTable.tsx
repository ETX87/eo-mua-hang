import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { I } from "../lib/icons";
import { createPortal } from "react-dom";
import { Clip } from "./Clip";
import { boDau } from "../lib/tonDong";
import { exportRowsToXlsx } from "../lib/exportXlsx";

/** v0.199: chu hien thi cua 1 o (ReactNode) - lay chu trong cay phan tu (span / b / div...), bo qua ham / doi tuong khac. Dung xuat Excel khi cot khong co `gt`. */
const chuText = (n: unknown): string => {
  if (n == null || typeof n === "boolean") return "";
  if (typeof n === "string" || typeof n === "number") return String(n);
  if (Array.isArray(n)) return n.map(chuText).join("");
  if (typeof n === "object" && n !== null && "props" in (n as Record<string, unknown>)) {
    const pr = (n as { props?: Record<string, unknown> }).props ?? {};
    const c = chuText(pr.children);
    // phan tu thanh phan (vd <Kho t="..." />, <Clip text="..." />) khong co children: lay gia tri chu trong props hay dung
    if (c) return c;
    for (const k of ["t", "text", "ma", "v", "value", "title"]) if (typeof pr[k] === "string" || typeof pr[k] === "number") return String(pr[k]);
    return "";
  }
  return "";
};

/** Chuoi tim kiem cua 1 dong: moi gia tri nguyen thuy (1 cap long nhau), bo dau. */
const chuoiTim = (row: unknown): string => {
  if (row == null || typeof row !== "object") return boDau(String(row ?? ""));
  return boDau(Object.values(row as Record<string, unknown>).map((v) => (v != null && typeof v === "object" ? Object.values(v as object).join(" ") : String(v ?? ""))).join(" "));
};

/** Kieu bo loc cot (kieu bang Excel): chu = tim theo tu (khong dau) · chon = tick gia tri · ngay = tu ngay - den ngay · so = tu - den. */
export type KieuLoc = "chu" | "chon" | "ngay" | "so";
/** Gia tri loc 1 cot. chon: [] = khong chon gi (khong loc); "" trong danh sach = o trong. */
/** rong (cot ngay / so): "trong" = chi o trong (vd thieu ngay DK), "co" = chi o co gia tri (+ tu - den). Backend routes/eo.ts khop cung quy uoc. */
export interface GiaTriLoc { q?: string; chon?: string[]; tu?: string; den?: string; rong?: "trong" | "co" }
export type LocCot = Record<string, GiaTriLoc>;
export type SapCot = { k: string; tang: boolean } | null;
export const TRONG = "(Trống)";

export interface Col<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  width?: number | string;
  sticky?: boolean;
  /** Rong toi da cua o chu (mac dinh = width hoac 240px); qua dai hien "…" + tooltip. Cot so / can giua khong cat. */
  maxW?: number | string;
  /** true = khong cat chu (cho o can xuong dong, vd o nhap lieu). */
  wrap?: boolean;
  /** Bo loc tren tieu de cot (kieu Excel). Can kem `gt` (tru khi bang loc phia server - `ngoai`). */
  loc?: KieuLoc;
  /** Gia tri tho de loc / sap xep (ngay: chuoi ISO; so: number; chon: chuoi). */
  gt?: (row: T) => unknown;
  /** Nhan hien thi cua 1 gia tri trong bo loc "chon" (vd email -> ho ten, ma trang thai -> nhan). */
  nhanChon?: (v: string) => string;
  /** false = khong cho sap xep cot nay (mac dinh: sap duoc khi co `gt` hoac `loc`). */
  sapXep?: boolean;
  /** Gia tri sap xep rieng (mac dinh = gt), vd cot Ton loc theo moc nhung sap theo so ngay. */
  gtSap?: (row: T) => unknown;
}

export const PAGE_SIZE = 10; // quy uoc: moi bang 10 dong / trang

const dangLoc = (g?: GiaTriLoc) => !!g && (!!g.q?.trim() || (g.chon?.length ?? 0) > 0 || !!g.tu || !!g.den || !!g.rong);
export const soCotLoc = (loc?: LocCot) => Object.values(loc ?? {}).filter(dangLoc).length;

/** 1 gia tri co khop bo loc khong (dung chung client: locVaSap, va bang tu loc). */
export function khopLoc(kieu: KieuLoc, v: unknown, g: GiaTriLoc): boolean {
  if (!dangLoc(g)) return true;
  if (kieu === "chu") {
    const h = boDau(Array.isArray(v) ? v.join(" ") : String(v ?? ""));
    return boDau(g.q ?? "").split(/\s+/).filter(Boolean).every((t) => h.includes(t));
  }
  if (kieu === "chon") {
    const vs = Array.isArray(v) ? (v.length ? v.map((x) => String(x ?? "")) : [""]) : [String(v ?? "")];
    return vs.some((x) => g.chon!.includes(x));
  }
  if ((kieu === "ngay" || kieu === "so") && g.rong) {
    const trong = v == null || String(v).trim() === "";
    if (g.rong === "trong") return trong;
    if (trong) return false;
  }
  if (kieu === "ngay") {
    const d = String(v ?? "").slice(0, 10);
    if (!d) return false;
    return (!g.tu || d >= g.tu) && (!g.den || d <= g.den);
  }
  const n = v == null || v === "" ? NaN : Number(v);
  if (Number.isNaN(n)) return false;
  return (!g.tu || n >= Number(g.tu)) && (!g.den || n <= Number(g.den));
}

const soSanh = (a: unknown, b: unknown) => {
  const rongA = a == null || a === "", rongB = b == null || b === "";
  if (rongA || rongB) return rongA === rongB ? 0 : rongA ? 1 : -1; // o trong luon cuoi
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "vi", { numeric: true });
};

/** Loc + sap xep phia client theo bo loc cot (trang tu giu state, can danh sach da loc - vd xuat Excel, chon tat ca). */
export function locVaSap<T>(rows: T[], cols: Col<T>[], loc?: LocCot, sap?: SapCot): T[] {
  const ds = cols.filter((c) => c.loc && c.gt && dangLoc(loc?.[c.key]));
  let out = ds.length ? rows.filter((r) => ds.every((c) => khopLoc(c.loc!, c.gt!(r), loc![c.key]))) : rows;
  const cs = sap ? cols.find((c) => c.key === sap.k && (c.gtSap || c.gt)) : null;
  if (cs) { const f = (cs.gtSap ?? cs.gt)!; out = [...out].sort((a, b) => { const x = soSanh(f(a), f(b)); return sap!.tang ? x : -x; }); }
  return out;
}

/**
 * Cot thao tac (key "act") luon dung DAU bang va ghim trai - bang nhieu cot khong bi day nut ra khoi man hinh.
 * totalRow (theo vi tri cot khai bao) duoc doi cho theo.
 *
 * Loc / sap xep kieu Excel (yeu cau 2026-11-07): cot co `loc` + `gt` -> icon loc tren tieu de, bam tieu de = sap xep.
 *  - Tu quan ly (mac dinh): bang tu loc + sap rows.
 *  - Dieu khien ngoai: truyen `loc/onLoc`, `sap/onSap`. Kem `ngoai` = rows DA loc/sap san (server, hoac trang dung locVaSap) ->
 *    bang khong loc lai; gia tri cho bo loc "chon" lay tu `tuyChon` (server) hoac `rowsGoc`.
 */
export function DataTable<T>({
  cols: colsIn, rows: rowsIn, keyOf, totalRow: totalRowIn, empty = "Không có dữ liệu", onRowClick, minWidth, pageSize, timKiem = true,
  loc: locNgoai, onLoc, sap: sapNgoai, onSap, ngoai, tuyChon, rowsGoc, tongGoc, tongSauLoc, nhom, khungCao, q: qNgoai, luuSoDong, thanhTren, congCu, rowClass, coSo, moRong,
  tenFile, xuatExcel = true,
}: {
  cols: Col<T>[];
  rows: T[];
  /** v0.199 (chu he thong 04/12 "bo sung them chuc nang tai cho cac bang nay"): nut ↓ Excel tren thanh bang - ten file (mac dinh "bang_du_lieu"); xuatExcel=false de an */
  tenFile?: string; xuatExcel?: boolean;
  keyOf: (row: T, i: number) => string | number;
  totalRow?: ReactNode[];
  empty?: string;
  onRowClick?: (row: T) => void;
  minWidth?: number;
  /** Bat phan trang client-side (mac dinh 10). Truyen 0/undefined de tat. */
  pageSize?: number;
  /** O tim nhanh trong bang (khong dau, moi cot). Mac dinh bat; tat (false) khi trang da co o tim rieng / tim phia server. */
  timKiem?: boolean;
  loc?: LocCot; onLoc?: (l: LocCot) => void;
  sap?: SapCot; onSap?: (s: SapCot) => void;
  /** rows da loc / sap xep ben ngoai (server hoac trang) - bang chi hien. */
  ngoai?: boolean;
  /** Gia tri cho bo loc "chon" theo key cot (server tra). */
  tuyChon?: Record<string, string[]>;
  /** Danh sach day du truoc loc cot (lay gia tri "chon" + dem "x / y") khi `ngoai` phia client. */
  rowsGoc?: T[];
  /** Tong truoc / sau loc cot khi phan trang server (hien "x / y"). */
  tongGoc?: number; tongSauLoc?: number;
  /**
   * Xem theo nhom (vd theo PO / theo ma linh kien): dong tieu de nhom (bam = thu gon / mo) roi cac dong cua nhom. Thu tu nhom = thu tu
   * dong dau tien sau loc / sap. Phan trang theo NHOM: moi trang gom nhom tron ven toi ~pageSize dong (nhom thu gon = 1 dong).
   */
  nhom?: { khoa: (row: T) => string; dau: (khoa: string, rows: T[], mo: boolean) => ReactNode };
  /**
   * Bang cuon TRONG khung cao toi da nay (vd "calc(95vh - 400px)") - tieu de dinh tren, thanh cuon doc + ngang luon thay (khong phai
   * cuon het bang moi thay thanh ngang); them 1 thanh cuon ngang o TREN dau bang (yeu cau 2026-11-23 popup PO, bang linh kien).
   */
  khungCao?: string;
  /** O tim CHUNG ben ngoai (vd o tim tren thanh tab cua popup, 2026-11-23) - bang dung gia tri nay va AN o tim rieng. */
  q?: string;
  /** Khoa localStorage nho lua chon "so dong / trang" cua bang nay (v0.117). Khong truyen = chon duoc nhung khong nho. */
  luuSoDong?: string;
  /** v0.117: hien them thanh cuon ngang o TREN dau bang (khong can khungCao) - bang rong, khong phai cuon xuong cuoi moi keo ngang duoc. */
  thanhTren?: boolean;
  /** v0.135: nut / chu thich dat CUNG HANG o tim cua bang (ben trai) - khoi them 1 hang rieng tren bang */
  congCu?: ReactNode;
  /** v0.146: class CSS cho tung dong (vd to mau theo trang thai: "r-huy" / "r-xong" / "r-tre" - theme.css) */
  rowClass?: (row: T) => string | undefined;
  /** v0.157 (chu he thong 28/11 "chi han che cot qua dai, khong khoa chet do dai table, van phai co do dai toi thieu de doc"):
   *  be rong CO SO (px) cho bang `table-layout: fixed` (.qv-gon). Cot "x%" -> toi thieu x% * coSo px; bang toi thieu = tong px moi cot.
   *  Khung rong hon -> cot gian theo ty le; khung hep hon -> keo ngang (khong bop cot). */
  coSo?: number;
  /** v0.165: noi dung XO XUONG duoi dong (vd cac dot ke hoach cua dong LK) - tra null = dong dang dong. Hien 1 hang rong het bang. */
  moRong?: (row: T) => ReactNode | null;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const tren = useRef<HTMLDivElement>(null);
  const [rongBang, setRongBang] = useState(0);
  useEffect(() => {
    const w = wrapRef.current;
    if (!(khungCao || thanhTren) || !w) return;
    const do_ = () => setRongBang(w.scrollWidth > w.clientWidth + 1 ? w.scrollWidth : 0);
    do_();
    const ro = new ResizeObserver(do_);
    ro.observe(w);
    if (w.firstElementChild) ro.observe(w.firstElementChild);
    return () => ro.disconnect();
  }, [khungCao, thanhTren]);
  const dongBo = (tu: HTMLDivElement | null, den: HTMLDivElement | null) => { if (tu && den && den.scrollLeft !== tu.scrollLeft) den.scrollLeft = tu.scrollLeft; };
  const [qTrong, setQ] = useState("");
  const q = qNgoai ?? qTrong;
  const [locTrong, setLocTrong] = useState<LocCot>({});
  const [sapTrong, setSapTrong] = useState<SapCot>(null);
  const loc = locNgoai ?? locTrong;
  const sap = sapNgoai !== undefined ? sapNgoai : sapTrong;
  const datLoc = (l: LocCot) => { (onLoc ?? setLocTrong)(l); setPage(0); };
  const datSap = (s: SapCot) => { (onSap ?? setSapTrong)(s); setPage(0); };
  const [moLoc, setMoLoc] = useState<{ k: string; el: HTMLElement } | null>(null);

  const tu = boDau(q).split(/\s+/).filter(Boolean);
  const daTim = tu.length ? rowsIn.filter((r) => { const h = chuoiTim(r); return tu.every((x) => h.includes(x)); }) : rowsIn;
  const rows = ngoai ? daTim : locVaSap(daTim, colsIn, loc, sap);
  const coTim = timKiem && qNgoai === undefined && (rowsIn.length >= 6 || q !== "");
  const ai = colsIn.findIndex((c) => c.key === "act");
  const order = ai > 0 ? [ai, ...colsIn.map((_, i) => i).filter((i) => i !== ai)] : colsIn.map((_, i) => i);
  const pxCua = (w: unknown): number | null => {
    const s = String(w ?? "").trim();
    if (s.endsWith("%") && coSo) return Math.round((parseFloat(s) * coSo) / 100);
    if (s.endsWith("px")) return parseFloat(s);
    return typeof w === "number" ? w : null;
  };
  const colsCo = coSo ? colsIn.map((c) => { const px = pxCua(c.width); return px != null ? { ...c, width: `${px}px` } : c; }) : colsIn;
  const minTinh = coSo ? colsCo.reduce((s, c) => s + (pxCua(c.width) ?? 80), 0) : undefined;
  const cols = order.map((i) => (i === ai ? { ...colsCo[i], sticky: true, align: "left" as const, header: colsCo[i].header || "Thao tác", wrap: true } : colsCo[i]));
  const totalRow = totalRowIn && totalRowIn.length === colsIn.length ? order.map((i) => totalRowIn[i]) : totalRowIn;
  // v0.117 (yeu cau 2026-11-23 "them lua chon so dong hien thi, 4, 8, 16..."): o chon so dong / trang o thanh phan trang
  const [sizeChon, setSizeChon] = useState<number>(() => {
    const v = luuSoDong ? Number(localStorage.getItem(luuSoDong)) : 0;
    return v > 0 ? v : pageSize ?? 0;
  });
  const size = pageSize ? sizeChon : 0;
  const doiSize = (n: number) => { setSizeChon(n); setPage(0); if (luuSoDong) localStorage.setItem(luuSoDong, String(n)); };
  const [page, setPage] = useState(0);
  const total = rows.length;
  const start = size > 0 ? page * size : 0;
  const shown = size > 0 ? rows.slice(start, start + size) : rows;
  // xem theo nhom: gom nhom + chia trang theo nhom (nhom khong bi cat giua 2 trang)
  const [thuGon, setThuGon] = useState<Set<string>>(new Set());
  const [thuGonHet, setThuGonHet] = useState(false);
  const daThuGon = (k: string) => thuGonHet !== thuGon.has(k); // thuGon = cac nhom KHAC trang thai chung
  const nhomDs: [string, T[]][] = [];
  const trangNhom: [number, number][] = [];
  if (nhom) {
    const m = new Map<string, T[]>();
    for (const r of rows) { const k = nhom.khoa(r); const a = m.get(k); if (a) a.push(r); else { const b: T[] = [r]; m.set(k, b); nhomDs.push([k, b]); } }
    let s0 = 0, n = 0;
    nhomDs.forEach(([k, ds], i) => {
      const h = 1 + (daThuGon(k) ? 0 : ds.length);
      if (size > 0 && n > 0 && n + h > size) { trangNhom.push([s0, i]); s0 = i; n = 0; }
      n += h;
    });
    if (nhomDs.length) trangNhom.push([s0, nhomDs.length]);
  }
  // clamp khi rows doi (vd sau khi loc)
  if (page > 0 && (nhom ? page >= trangNhom.length : size > 0 && start >= total)) setPage(0);
  const nhomTrang = nhom ? nhomDs.slice(...(trangNhom[page] ?? [0, 0])) : [];
  const doiNhom = (k: string) => setThuGon((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  const soLoc = soCotLoc(loc);
  const goc = rowsGoc ?? rowsIn;
  const tongTruoc = tongGoc ?? (ngoai ? goc.length : rowsIn.length);
  const tongSau = ngoai && tongGoc != null ? tongSauLoc : total;
  const giaTriChon = (c: Col<T>): string[] => {
    if (tuyChon?.[c.key]) return tuyChon[c.key];
    if (!c.gt) return [];
    const s = new Set<string>();
    for (const r of goc) { const v = c.gt(r); (Array.isArray(v) ? (v.length ? v : [""]) : [v]).forEach((x) => s.add(String(x ?? ""))); }
    return [...s].sort((a, b) => soSanh(a || null, b || null));
  };
  const cotMo = moLoc ? colsIn.find((c) => c.key === moLoc.k) : null;
  const dongBang = (row: T, i: number, tienTo = "") => {
    const xo = moRong?.(row);
    const tr = (
    <tr key={tienTo + keyOf(row, i)} className={rowClass?.(row)} onClick={onRowClick ? () => onRowClick(row) : undefined} style={{ cursor: onRowClick ? "pointer" : undefined }}>
      {cols.map((c) => (
        <td key={c.key} style={{ textAlign: c.align ?? "left",
          position: c.sticky ? "sticky" : undefined, left: c.sticky ? 0 : undefined, background: c.sticky ? "#fff" : undefined, zIndex: c.sticky ? 1 : undefined,
          whiteSpace: c.key === "act" ? "nowrap" : undefined, boxShadow: c.key === "act" ? "6px 0 6px -6px rgba(0,0,0,.14)" : undefined,
          paddingLeft: nhom && c.sticky ? 28 : undefined }}>
          {c.wrap || c.align === "right" || c.align === "center" ? c.render(row) : <Clip w={c.maxW ?? c.width ?? 240}>{c.render(row)}</Clip>}
        </td>
      ))}
    </tr>
    );
    if (xo == null) return tr;
    return [tr, <tr key={`${tienTo}${keyOf(row, i)}:xo`} className="dong-xo"><td colSpan={cols.length} style={{ padding: 0, background: "#fafafc" }}>{xo}</td></tr>];
  };

  return (
    <>
      {(coTim || soLoc > 0 || nhom || congCu || (xuatExcel && rowsIn.length > 0)) && (
        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
          {congCu && <span style={{ display: "inline-flex", gap: 6, alignItems: "center", marginRight: soLoc > 0 || nhom ? undefined : "auto" }}>{congCu}</span>}
          {soLoc > 0 && (
            <span style={{ fontSize: 12, display: "inline-flex", gap: 6, alignItems: "center", marginRight: "auto" }}>
              <I.filter width={13} height={13} style={{ color: "var(--brand-yellow-btn)" }} />
              <span>Đang lọc {soLoc} cột{tongSau != null ? <> · <b>{tongSau.toLocaleString("vi-VN")}</b> / {tongTruoc.toLocaleString("vi-VN")} dòng</> : ""}</span>
              {cols.filter((c) => dangLoc(loc[c.key])).map((c) => (
                <span key={c.key} className="qv-chip on" style={{ display: "inline-flex", gap: 4 }}>{typeof c.header === "string" ? c.header : c.key}
                  <span role="button" title="Bỏ lọc cột này" style={{ cursor: "pointer" }} onClick={() => { const n = { ...loc }; delete n[c.key]; datLoc(n); }}>×</span></span>
              ))}
              <button className="btn ghost sm" onClick={() => datLoc({})}>Xóa lọc cột</button>
            </span>
          )}
          {nhom && (
            <span style={{ fontSize: 12, display: "inline-flex", gap: 6, alignItems: "center", marginRight: soLoc > 0 ? undefined : "auto" }}>
              <b>{nhomDs.length.toLocaleString("vi-VN")}</b> nhóm · {total.toLocaleString("vi-VN")} dòng
              <button className="btn ghost sm" onClick={() => { setThuGonHet((x) => !x); setThuGon(new Set()); setPage(0); }}>{thuGonHet ? "▾ Mở tất cả nhóm" : "▸ Thu gọn tất cả nhóm"}</button>
            </span>
          )}
          {coTim && <>
            {q && <span className="muted" style={{ fontSize: 12 }}>{rows.length} / {rowsIn.length} dòng</span>}
            <input className="input tb" style={{ width: 260 }} placeholder="🔍 Tìm nhanh trong bảng (không dấu)…" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
          </>}
          {xuatExcel && rowsIn.length > 0 && (
            <button className="btn sm" title={ngoai ? "Xuất Excel các dòng đang hiện (bảng phân trang phía máy chủ)" : "Xuất Excel mọi dòng sau lọc / tìm (tất cả các trang)"}
              onClick={() => {
                const cx = colsIn.filter((c) => c.key !== "act" && c.key !== "tick" && (chuText(c.header) || "").trim());
                exportRowsToXlsx(rows, cx.map((c) => ({ header: chuText(c.header).trim() || c.key,
                  get: (r: T) => {
                    if (c.gt) { const v = c.gt(r); return Array.isArray(v) ? v.join(", ") : (v as string | number | null | undefined); }
                    // so dang hien kieu VN co dau cham nghin ("31.331", "-1.200,5") -> so that de Excel cong / loc duoc; ma, ngay, chu giu nguyen
                    const t = chuText(c.render(r)).trim();
                    return /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t) ? Number(t.replace(/\./g, "").replace(",", ".")) : t;
                  } })),
                  `${tenFile ?? "bang_du_lieu"}.xlsx`);
              }}>↓ Excel</button>
          )}
        </div>
      )}
      {(khungCao || thanhTren) && rongBang > 0 && (
        <div ref={tren} onScroll={() => dongBo(tren.current, wrapRef.current)} title="Kéo trái / phải để xem các cột"
          style={{ overflowX: "auto", overflowY: "hidden", height: 14, marginBottom: 2 }}><div style={{ width: rongBang, height: 1 }} /></div>
      )}
      <div className="tbl-wrap" ref={wrapRef} onScroll={khungCao || thanhTren ? () => dongBo(wrapRef.current, tren.current) : undefined}
        style={khungCao ? { maxHeight: khungCao, overflow: "auto" } : undefined}>
        <table className="tbl" style={minWidth || minTinh ? { minWidth: Math.max(minWidth ?? 0, minTinh ?? 0) } : undefined}>
          <thead>
            <tr>
              {cols.map((c) => {
                const coSap = c.sapXep !== false && (!!c.gt || !!c.gtSap || (ngoai && !!c.loc)) && c.key !== "act";
                const dangSap = sap?.k === c.key;
                const coLoc = !!c.loc && (!!c.gt || ngoai);
                const loc1 = dangLoc(loc[c.key]);
                return (
                  <th key={c.key} style={{ textAlign: c.align ?? "left", width: c.width, whiteSpace: "nowrap",
                    position: c.sticky || khungCao ? "sticky" : undefined, left: c.sticky ? 0 : undefined, top: khungCao ? 0 : undefined,
                    zIndex: c.sticky ? (khungCao ? 3 : 2) : khungCao ? 2 : undefined,
                    background: loc1 ? "#fff6e8" : c.sticky || khungCao ? "#fafafc" : undefined }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                      <span onClick={coSap ? () => datSap(!dangSap ? { k: c.key, tang: true } : sap!.tang ? { k: c.key, tang: false } : null) : undefined}
                        style={{ cursor: coSap ? "pointer" : undefined, userSelect: "none" }} title={coSap ? "Bấm để sắp xếp tăng / giảm / bỏ" : undefined}>
                        {c.header}{dangSap && <span style={{ color: "var(--link-amber)", marginLeft: 2 }}>{sap!.tang ? "▲" : "▼"}</span>}
                      </span>
                      {coLoc && (
                        <button type="button" className={`th-loc${loc1 ? " on" : ""}`} title={loc1 ? "Đang lọc — bấm để sửa" : "Lọc cột này"}
                          onClick={(e) => { e.stopPropagation(); setMoLoc(moLoc?.k === c.key ? null : { k: c.key, el: e.currentTarget }); }}>
                          <I.filter width={11} height={11} />
                        </button>
                      )}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {totalRow && (
              <tr className="total-row">
                {totalRow.map((v, i) => (
                  <td key={i} style={{ textAlign: cols[i]?.align ?? "left" }}>{v}</td>
                ))}
              </tr>
            )}
            {(nhom ? nhomDs.length === 0 : shown.length === 0) && (
              <tr><td colSpan={cols.length} className="muted" style={{ textAlign: "center", padding: "40px 12px" }}>{empty}</td></tr>
            )}
            {!nhom && shown.map((row, i) => dongBang(row, start + i))}
            {nhom && nhomTrang.map(([k, ds]) => {
              const mo = !daThuGon(k);
              return [
                <tr key={`g:${k}`} className="grp-row" onClick={() => doiNhom(k)} title={mo ? "Bấm để thu gọn nhóm" : "Bấm để mở nhóm"}>
                  <td colSpan={cols.length}>
                    <div style={{ position: "sticky", left: 10, display: "inline-flex", alignItems: "center", gap: 8 }}>
                      <span style={{ width: 12, color: "var(--text-muted)" }}>{mo ? "▾" : "▸"}</span>{nhom.dau(k, ds, mo)}
                    </div>
                  </td>
                </tr>,
                ...(mo ? ds.map((row, i) => dongBang(row, i, `${k}:`)) : []),
              ];
            })}
          </tbody>
        </table>
      </div>
      {size > 0 && !nhom && total > SO_DONG[0] && (
        <SimplePager total={total} size={size} page={page} onPage={setPage} macDinh={pageSize} onSize={doiSize} />
      )}
      {nhom && size > 0 && rows.length > SO_DONG[0] && (
        <SimplePager total={nhomDs.length} size={size} page={page} onPage={setPage} soTrang={trangNhom.length} macDinh={pageSize} onSize={doiSize}
          nhan={`Nhóm ${(trangNhom[page]?.[0] ?? 0) + 1}–${trangNhom[page]?.[1] ?? 0} / ${nhomDs.length.toLocaleString("vi-VN")} nhóm`} />
      )}
      {moLoc && cotMo && (
        <HopLoc neo={moLoc.el} tieuDe={typeof cotMo.header === "string" ? cotMo.header : cotMo.key} kieu={cotMo.loc!}
          giaTri={loc[cotMo.key] ?? {}} chon={cotMo.loc === "chon" ? giaTriChon(cotMo) : []} nhan={cotMo.nhanChon}
          onApDung={(g) => { const n = { ...loc }; if (dangLoc(g)) n[cotMo.key] = g; else delete n[cotMo.key]; datLoc(n); setMoLoc(null); }}
          onDong={() => setMoLoc(null)} />
      )}
    </>
  );
}

/** Hop loc 1 cot (dinh vi fixed duoi nut loc - khong bi khung cuon cua bang cat). */
function HopLoc({ neo, tieuDe, kieu, giaTri, chon, nhan, onApDung, onDong }: {
  neo: HTMLElement; tieuDe: string; kieu: KieuLoc; giaTri: GiaTriLoc; chon: string[]; nhan?: (v: string) => string;
  onApDung: (g: GiaTriLoc) => void; onDong: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [g, setG] = useState<GiaTriLoc>(giaTri);
  const [tim, setTim] = useState("");
  const [vt, setVt] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  useLayoutEffect(() => {
    const r = neo.getBoundingClientRect();
    const w = 280;
    setVt({ top: Math.min(r.bottom + 4, window.innerHeight - 380), left: Math.max(8, Math.min(r.left - 8, window.innerWidth - w - 8)) });
  }, [neo]);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node) && !neo.contains(e.target as Node)) onDong(); };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onDong(); } };
    document.addEventListener("mousedown", h);
    window.addEventListener("keydown", k, true);
    return () => { document.removeEventListener("mousedown", h); window.removeEventListener("keydown", k, true); };
  }, [neo, onDong]);
  const nhanCua = (v: string) => (v === "" ? TRONG : nhan ? nhan(v) : v);
  const ds = useMemo(() => { const t = boDau(tim); return chon.filter((v) => !t || boDau(nhanCua(v)).includes(t)); }, [chon, tim]); // eslint-disable-line react-hooks/exhaustive-deps
  const daChon = new Set(g.chon ?? []);
  const apDung = () => onApDung(g);
  // v0.141: portal ra document.body - to tien co backdrop-filter / transform (tieu de kinh mo, popup PO) lam "khung chua" cua position fixed -> hop bi lech / bi cat
  return createPortal(
    <div ref={ref} data-modal className="hop-loc" style={{ top: vt.top, left: vt.left }} onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => { if (e.key === "Enter" && kieu !== "chon") apDung(); }}>
      <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 6 }}>Lọc: {tieuDe}</div>
      {kieu === "chu" && (
        <input autoFocus className="input tb" placeholder="Gõ từ cần tìm (không dấu)…" value={g.q ?? ""} onChange={(e) => setG({ q: e.target.value })} />
      )}
      {kieu === "chon" && <>
        <input autoFocus className="input tb" placeholder="🔍 Tìm giá trị…" value={tim} onChange={(e) => setTim(e.target.value)} />
        <div style={{ display: "flex", gap: 6, margin: "6px 0", fontSize: 12 }}>
          <button className="btn ghost sm" onClick={() => setG({ chon: [...new Set([...(g.chon ?? []), ...ds])] })}>Chọn tất cả{tim ? " (đang tìm)" : ""}</button>
          <button className="btn ghost sm" onClick={() => setG({ chon: tim ? (g.chon ?? []).filter((v) => !ds.includes(v)) : [] })}>Bỏ chọn</button>
        </div>
        <div style={{ maxHeight: 230, overflow: "auto", background: "var(--panel-2)", borderRadius: 10, padding: 4 }}>
          {ds.length === 0 && <div className="muted" style={{ fontSize: 12, padding: 6 }}>Không có giá trị.</div>}
          {ds.map((v) => (
            <label key={v} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12.5, padding: "2px 0", cursor: "pointer" }}>
              <input type="checkbox" checked={daChon.has(v)} onChange={() => { const n = new Set(daChon); if (n.has(v)) n.delete(v); else n.add(v); setG({ chon: [...n] }); }} />
              <span style={{ color: v === "" ? "var(--text-muted)" : undefined }}>{nhanCua(v)}</span>
            </label>
          ))}
        </div>
        <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>Không tick ô nào = không lọc cột này.</div>
      </>}
      {(kieu === "ngay" || kieu === "so") && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          <div style={{ gridColumn: "1 / -1", display: "flex", gap: 4, marginBottom: 2 }}>
            {([["", "Tất cả"], ["trong", kieu === "ngay" ? "Chưa có ngày" : "Ô trống"], ["co", kieu === "ngay" ? "Đã có ngày" : "Có giá trị"]] as const).map(([k, l]) => (
              <button key={k} type="button" className={`btn sm ${(g.rong ?? "") === k ? "primary" : "ghost"}`} style={{ flex: 1, padding: "2px 4px", fontSize: 11.5 }}
                onClick={() => setG(k === "trong" ? { rong: "trong" } : { ...g, rong: k || undefined })}>{l}</button>
            ))}
          </div>
          <label style={{ fontSize: 11.5 }}>{kieu === "ngay" ? "Từ ngày" : "Từ"}
            <input autoFocus className="input tb" type={kieu === "ngay" ? "date" : "number"} value={g.tu ?? ""} disabled={g.rong === "trong"} onChange={(e) => setG({ ...g, tu: e.target.value })} /></label>
          <label style={{ fontSize: 11.5 }}>{kieu === "ngay" ? "Đến ngày" : "Đến"}
            <input className="input tb" type={kieu === "ngay" ? "date" : "number"} value={g.den ?? ""} disabled={g.rong === "trong"} onChange={(e) => setG({ ...g, den: e.target.value })} /></label>
          {kieu === "ngay" && <div className="muted" style={{ gridColumn: "1 / -1", fontSize: 11 }}>1 ngày: chọn cùng ngày ở 2 ô.</div>}
        </div>
      )}
      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", marginTop: 8 }}>
        <button className="btn sm ghost" onClick={() => onApDung({})}>Xóa lọc</button>
        <button className="btn sm primary" onClick={apDung}>Áp dụng</button>
      </div>
    </div>,
    document.body,
  );
}

/** Lua chon so dong / trang (v0.117). So mac dinh rieng cua bang (10, 15, 20…) tu chen vao danh sach. */
const SO_DONG = [4, 8, 16, 32, 64, 128];

function SimplePager({ total, size, page, onPage, soTrang, nhan, macDinh, onSize }: {
  total: number; size: number; page: number; onPage: (p: number) => void; soTrang?: number; nhan?: string;
  macDinh?: number; onSize?: (n: number) => void;
}) {
  const luaChon = [...new Set([...SO_DONG, ...(macDinh ? [macDinh] : []), size])].sort((a, b) => a - b);
  const pages = soTrang ?? Math.max(1, Math.ceil(total / size));
  const cur = page + 1;
  const nums: (number | "...")[] = [];
  for (let p = 1; p <= pages; p++) {
    if (p <= 2 || p > pages - 1 || Math.abs(p - cur) <= 1) nums.push(p);
    else if (nums[nums.length - 1] !== "...") nums.push("...");
  }
  return (
    <div className="dt-trang" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12, flexWrap: "wrap", gap: 10 }}>
      <div className="muted" style={{ fontSize: 12.5 }}>
        {nhan ?? <>Hiển thị {page * size + 1}–{Math.min((page + 1) * size, total)} / {total.toLocaleString("vi-VN")}</>}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        {onSize && (
          <label className="muted" style={{ fontSize: 12.5, display: "flex", alignItems: "center", gap: 6, marginRight: 8 }} title="Số dòng hiển thị mỗi trang (xem theo nhóm: nhóm không bị cắt giữa 2 trang)">
            <select className="select" style={{ height: 30, width: "auto", padding: "0 26px 0 8px", fontSize: 12.5 }} value={size} onChange={(e) => onSize(Number(e.target.value))}>
              {luaChon.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>dòng / trang
          </label>
        )}
        {pages > 1 && <>
        <button className="btn ghost sm" disabled={cur === 1} onClick={() => onPage(0)}>«</button>
        <button className="btn ghost sm" disabled={cur === 1} onClick={() => onPage(page - 1)}>‹</button>
        {nums.map((n, i) => n === "..." ? <span key={i} className="muted" style={{ padding: "0 4px" }}>…</span> : (
          <button key={i} className={`btn sm ${n === cur ? "primary" : "ghost"}`} onClick={() => onPage(n - 1)}>{n}</button>
        ))}
        <button className="btn ghost sm" disabled={cur === pages} onClick={() => onPage(page + 1)}>›</button>
        <button className="btn ghost sm" disabled={cur === pages} onClick={() => onPage(pages - 1)}>»</button>
        </>}
      </div>
    </div>
  );
}

/** Phan trang SERVER-side (EoList) — giu API cu. */
export function Pagination({
  total, limit, offset, onPage,
}: {
  total: number; limit: number; offset: number;
  onPage: (offset: number) => void;
  pageSize?: number; onPageSize?: (n: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  const cur = Math.floor(offset / limit) + 1;
  const nums: (number | "...")[] = [];
  for (let p = 1; p <= pages; p++) {
    if (p <= 3 || p > pages - 1 || Math.abs(p - cur) <= 1) nums.push(p);
    else if (nums[nums.length - 1] !== "...") nums.push("...");
  }
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 14, flexWrap: "wrap", gap: 10 }}>
      <div className="muted" style={{ fontSize: 12.5 }}>
        Hiển thị {total === 0 ? 0 : offset + 1}–{Math.min(offset + limit, total)} / {total.toLocaleString("vi-VN")} kết quả
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <button className="btn ghost sm" disabled={cur === 1} onClick={() => onPage(0)}>«</button>
        <button className="btn ghost sm" disabled={cur === 1} onClick={() => onPage((cur - 2) * limit)}>‹</button>
        {nums.map((n, i) => n === "..." ? <span key={i} className="muted" style={{ padding: "0 4px" }}>…</span> : (
          <button key={i} className={`btn sm ${n === cur ? "primary" : "ghost"}`} onClick={() => onPage((n - 1) * limit)}>{n}</button>
        ))}
        <button className="btn ghost sm" disabled={cur === pages} onClick={() => onPage(cur * limit)}>›</button>
        <button className="btn ghost sm" disabled={cur === pages} onClick={() => onPage((pages - 1) * limit)}>»</button>
      </div>
    </div>
  );
}

export function FilterBar({ children }: { children: ReactNode }) {
  return <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>{children}</div>;
}

export const RefreshFiltersBtn = ({ onClick }: { onClick: () => void }) => (
  <button className="btn ghost sm" style={{ color: "var(--text-muted)" }} onClick={onClick}><I.refresh width={14} height={14} /> Xóa lọc</button>
);
