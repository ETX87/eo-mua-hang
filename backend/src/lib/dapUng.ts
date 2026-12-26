/**
 * TDH-063 (BRD thiet-ke/dap-ung-doi-tac.html ban 6): ty le dap ung theo doi tac = SL ve trong ky / SL ke hoach den han trong ky, khong qua 100%.
 *  - Pham vi: dong ACTIVE cua PO da ban hanh; dot ke hoach theo KH_BAO_CAO_SQL (dong co ke hoach tuan lay theo tuan, khong co lay theo ngay).
 *  - Den han: dot co ngay du kien <= hom nay. Ky dang chay: dot chua toi ngay chua tinh la thieu.
 *  - Ve: phieu AMIS khop dong, tru dan cho dot hen SOM NHAT truoc (cung cach voi lib/keHoachVe.ts gui App Muc tieu).
 *  - Ky TUAN chot SL ve o Thu Bay cua tuan -> hang ve muon KHONG lam dep so tuan cu. THANG / QUY = CONG cac tuan (tuan thuoc thang nao theo Thu Bay cuoi tuan),
 *    khong tinh lai rieng. KHOANG ngay: chot o ngay cuoi khoang -> khop so gui App Muc tieu.
 *  - CHUA LEN KE HOACH = SL dat - max(SL da len KH, SL da ve), tinh THEO HIEN TAI, xep vao ky cua ngay ban hanh PO (dong them sau BH: ngay duyet).
 *    Dung rieng, KHONG vao ty le. Dong them sau BH con cho duyet: chua tinh (nguoi dat chua duoc dat).
 */
import { KH_BAO_CAO_SQL, TONG_KH_SQL } from "./loaiKeHoach";
import { demLui, type SuKienKh } from "./theoDoi";
import { todayVN } from "./vnTime";
import { weekEnd, weekLabel, weekSaturday, weekStart } from "./week";

export const CHUA_GHI_DOI_TAC = "(Chưa ghi đối tác)";
export type KieuKy = "tuan" | "thang" | "quy" | "khoang";

/** 1 dot ke hoach da den han. `truoc` = tong SL cac dot hen som hon cung dong (de tru dan). */
export interface DotKh {
  item: number; eo_id: number; po: string; ma_lk: string; ten_lk: string | null; kho: string | null; doi_tac: string;
  ngay: string; sl: number; truoc: number; lui: number;
}
/** 1 dong LK con SL chua len ke hoach (theo hien tai). `da_hoi` = co ghi nhan doi tac chua bao ngay, con trong han hen hoi lai. */
export interface DongChuaKh {
  item: number; eo_id: number; po: string; ma_lk: string; ten_lk: string | null; kho: string | null; doi_tac: string; nguoi_dat: string | null;
  ngay: string; sl_dat: number; sl_kh: number; sl_ve: number; sl_chua: number; so_ngay: number; da_hoi: boolean; hen_lai: string | null;
}
export interface GocDapUng { chua: DongChuaKh[];  hom_nay: string; dot: DotKh[]; /** item -> [ngay CT, SL] xep theo ngay */ ve: Record<string, [string, number][]> }

const soNgay = (tu: string, den: string) => Math.round((Date.parse(den) - Date.parse(tu)) / 86_400_000);
const tron = (x: number) => Math.round(x * 1000) / 1000;

export async function gocDapUng(db: D1Database): Promise<GocDapUng> {
  const homNay = todayVN();
  const [kh, ve, ev, ch] = await db.batch([
    db.prepare(
      `SELECT i.id item, i.eo_id, COALESCE(e.approval_code, e.eo_code) po, i.part_code ma_lk, i.part_name ten_lk, i.warehouse kho, TRIM(COALESCE(i.supplier, '')) doi_tac,
              substr(p.planned_date, 1, 10) ngay, p.planned_qty sl
       FROM item_plan p JOIN eo_item i ON i.id = p.eo_item_id JOIN eo e ON e.id = i.eo_id
       WHERE p.deleted_at IS NULL AND e.trang_thai = 'ISSUED' AND i.line_status = 'ACTIVE' AND substr(p.planned_date, 1, 10) <= ? AND ${KH_BAO_CAO_SQL("p")}
       ORDER BY i.id, p.planned_date, p.id`,
    ).bind(homNay),
    db.prepare(
      `SELECT matched_eo_item_id item, substr(doc_date, 1, 10) d, SUM(qty_in) q FROM amis_receipt
       WHERE match_status = 'MATCHED_EO' AND voided_at IS NULL AND matched_eo_item_id IS NOT NULL GROUP BY 1, 2 ORDER BY 1, 2`,
    ),
    db.prepare(
      `SELECT entity_id, event_type, before_json, after_json, metadata_json, created_at, user_email FROM event_log
       WHERE entity_type = 'eo_item' AND event_type IN ('ADD_PLAN','UPDATE_PLAN','DELETE_PLAN','BULK_PLAN') ORDER BY created_at, id`,
    ),
    db.prepare(
      `SELECT i.id item, i.eo_id, COALESCE(e.approval_code, e.eo_code) po, i.part_code ma_lk, i.part_name ten_lk, i.warehouse kho, TRIM(COALESCE(i.supplier, '')) doi_tac, e.created_by nguoi_dat,
              substr(CASE WHEN i.created_after_issue = 1 THEN COALESCE(i.post_issue_approved_at, i.created_at) ELSE e.issued_at END, 1, 10) ngay, i.current_qty sl_dat,
              COALESCE((SELECT ${TONG_KH_SQL("p")} FROM item_plan p WHERE p.eo_item_id = i.id AND p.deleted_at IS NULL), 0) sl_kh,
              (SELECT MAX(l.hen_lai) FROM tl_lien_he l WHERE l.eo_item_id = i.id AND l.hen_lai >= ?) hen_lai
       FROM eo_item i JOIN eo e ON e.id = i.eo_id
       WHERE e.trang_thai = 'ISSUED' AND i.line_status = 'ACTIVE' AND NOT (i.created_after_issue = 1 AND COALESCE(i.post_issue_status, '') = 'PENDING')
         AND i.current_qty > COALESCE((SELECT ${TONG_KH_SQL("p")} FROM item_plan p WHERE p.eo_item_id = i.id AND p.deleted_at IS NULL), 0)`,
    ).bind(homNay),
  ]);
  const lui = demLui(ev.results as unknown as SuKienKh[]);
  const dot: DotKh[] = [];
  let cu = -1, truoc = 0;
  for (const r of kh.results as any[]) {
    if (r.item !== cu) { cu = r.item; truoc = 0; }
    const sl = Number(r.sl) || 0;
    dot.push({ ...r, doi_tac: r.doi_tac || CHUA_GHI_DOI_TAC, sl, truoc, lui: lui.get(r.item)?.length ?? 0 });
    truoc += sl;
  }
  const can = new Set(dot.map((x) => x.item));
  const veBy: GocDapUng["ve"] = {}, tongVe = new Map<number, number>();
  for (const r of ve.results as { item: number; d: string; q: number }[]) {
    tongVe.set(r.item, (tongVe.get(r.item) ?? 0) + (Number(r.q) || 0));
    if (can.has(r.item)) (veBy[r.item] ??= []).push([r.d, Number(r.q) || 0]);
  }
  const chua: DongChuaKh[] = [];
  for (const r of ch.results as any[]) {
    const slVe = tron(tongVe.get(r.item) ?? 0), sl = tron(r.sl_dat - Math.max(r.sl_kh, slVe));
    if (sl > 0 && r.ngay) chua.push({ ...r, doi_tac: r.doi_tac || CHUA_GHI_DOI_TAC, sl_ve: slVe, sl_chua: sl, so_ngay: soNgay(r.ngay, homNay), da_hoi: !!r.hen_lai });
  }
  chua.sort((a, b) => a.ngay.localeCompare(b.ngay) || b.sl_chua - a.sl_chua);
  return { hom_nay: homNay, dot, ve: veBy, chua };
}

export interface Ky { ma: string; tu: string; den: string }
const thangCua = (thuBay: string) => thuBay.slice(0, 7);
const quyCua = (thuBay: string) => `${thuBay.slice(0, 4)}-Q${Math.ceil(Number(thuBay.slice(5, 7)) / 3)}`;
const congNgay = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Moi tuan / thang / quy tu dot ke hoach dau tien toi tuan hien tai, moi nhat truoc (o chon ky). */
export function danhSachKy(tuNgay: string, homNay: string): Record<"tuan" | "thang" | "quy", (Ky & { so_tuan: number })[]> {
  const out = { tuan: [] as (Ky & { so_tuan: number })[], thang: [] as (Ky & { so_tuan: number })[], quy: [] as (Ky & { so_tuan: number })[] };
  const gop = (ds: (Ky & { so_tuan: number })[], ma: string, tu: string, den: string) => {
    const c = ds[ds.length - 1];
    if (c?.ma === ma) { c.den = den; c.so_tuan += 1; } else ds.push({ ma, tu, den, so_tuan: 1 });
  };
  // quy dau tien phai du tuan -> bat dau tu dau nam cua tuan dau tien
  const dau = weekStart(`${weekEnd(tuNgay).slice(0, 4)}-01-01`), hetNay = weekEnd(homNay);
  // thang / quy dang chay hien du ngay cuoi cua no (29/11 - 26/12), khong cat o tuan nay
  const quyNay = quyCua(hetNay);
  for (let s = dau; ; s = congNgay(s, 7)) {
    const e = congNgay(s, 6);
    if (e > hetNay && quyCua(e) !== quyNay) break;
    if (e <= hetNay && e >= tuNgay) out.tuan.push({ ma: weekLabel(e).label, tu: s, den: e, so_tuan: 1 });
    if (e <= hetNay || thangCua(e) === thangCua(hetNay)) gop(out.thang, thangCua(e), s, e);
    gop(out.quy, quyCua(e), s, e);
  }
  out.thang = out.thang.filter((k) => k.den >= tuNgay);
  out.quy = out.quy.filter((k) => k.den >= tuNgay);
  for (const k of ["tuan", "thang", "quy"] as const) out[k].reverse();
  return out;
}

const MAU: Record<"tuan" | "thang" | "quy", RegExp> = { tuan: /^Y\d{2}-W\d{2}$/, thang: /^\d{4}-(0[1-9]|1[0-2])$/, quy: /^\d{4}-Q[1-4]$/ };
export const kyHopLe = (kieu: "tuan" | "thang" | "quy", ma: string) => MAU[kieu].test(ma) && (kieu !== "tuan" || !!weekSaturday(ma));
export const kyHienTai = (kieu: "tuan" | "thang" | "quy", homNay: string) => {
  const e = weekEnd(homNay);
  return kieu === "tuan" ? weekLabel(e).label : kieu === "thang" ? thangCua(e) : quyCua(e);
};

export interface SoDapUng { so_po: number; so_dong: number; sl_kh: number; sl_ve: number; sl_ve_nay: number; con_thieu: number; ty_le: number | null; so_lan_lui: number; /** chua len ke hoach: SL, so dong */ sl_chua_kh: number; dong_chua_kh: number }
/** Khoi "Chua len ke hoach" theo nguoi dat: moi dong con treo den hom nay, khong theo ky. */
export interface NguoiChuaKh { nguoi_dat: string | null; so_po: number; so_dong: number; sl_chua: number; qua_7_ngay: number; da_hoi: number; chua_lam: number }
export interface DongThieu extends Omit<DotKh, "truoc"> { ky: string; sl_ve: number; sl_ve_nay: number; thieu: number; so_ngay_tre: number }
export interface ThamSoDapUng { kieu: KieuKy; ky?: string[]; tu?: string; den?: string; doi_tac?: string[]; kho?: string[] }

export function tinhDapUng(g: GocDapUng, t: ThamSoDapUng) {
  const chon = new Set(t.ky ?? []), dt = new Set(t.doi_tac ?? []), kho = new Set(t.kho ?? []);
  const kyCua = (x: { ngay: string }): string | null => {
    if (t.kieu === "khoang") return x.ngay >= t.tu! && x.ngay <= t.den! ? "khoang" : null;
    const e = weekEnd(x.ngay);
    const ma = t.kieu === "tuan" ? weekLabel(e).label : t.kieu === "thang" ? thangCua(e) : quyCua(e);
    return chon.has(ma) ? ma : null;
  };
  const veToi = (item: number, ngay: string | null) => (g.ve[item] ?? []).reduce((s, [d, q]) => s + (ngay === null || d <= ngay ? q : 0), 0);

  type O = { po: Set<number>; dong: Map<number, number>; kh: number; ve: number; nay: number; ch: number; nch: number };
  const moi = (): O => ({ po: new Set(), dong: new Map(), kh: 0, ve: 0, nay: 0, ch: 0, nch: 0 });
  const tong = moi(), theoDt = new Map<string, O>(), theoKy = new Map<string, O>(), o2 = new Map<string, Map<string, O>>();
  const thieu: DongThieu[] = [];
  const lay = <K,>(m: Map<K, O>, k: K) => m.get(k) ?? m.set(k, moi()).get(k)!;
  const trongLoc = (x: { doi_tac: string; kho: string | null }) => (!dt.size || dt.has(x.doi_tac)) && (!kho.size || kho.has(x.kho ?? ""));
  const cacO = (doiTac: string, ky: string) => {
    const hang = o2.get(doiTac) ?? o2.set(doiTac, new Map()).get(doiTac)!;
    return [tong, lay(theoDt, doiTac), lay(theoKy, ky), lay(hang, ky)];
  };
  for (const x of g.dot) {
    if (!trongLoc(x)) continue;
    const ky = kyCua(x);
    if (!ky) continue;
    const phan = (co: number) => Math.max(0, Math.min(x.sl, co - x.truoc)); // phan hang ve roi vao dung dot nay
    const ve = phan(veToi(x.item, t.kieu === "khoang" ? t.den! : weekEnd(x.ngay))), nay = phan(veToi(x.item, null));
    for (const o of cacO(x.doi_tac, ky)) {
      o.po.add(x.eo_id); o.dong.set(x.item, x.lui); o.kh += x.sl; o.ve += ve; o.nay += nay;
    }
    if (x.sl - nay > 1e-9) {
      const { truoc: _bo, ...r } = x;
      thieu.push({ ...r, ky, sl_ve: tron(ve), sl_ve_nay: tron(nay), thieu: tron(x.sl - nay), so_ngay_tre: soNgay(x.ngay, g.hom_nay) });
    }
  }
  const chua: (DongChuaKh & { trong_ky: boolean })[] = [];
  const nguoi = new Map<string | null, NguoiChuaKh & { po: Set<number> }>();
  for (const x of g.chua) {
    if (!trongLoc(x)) continue;
    const ky = kyCua(x);
    if (ky) for (const o of cacO(x.doi_tac, ky)) { o.ch += x.sl_chua; o.nch += 1; }
    chua.push({ ...x, trong_ky: !!ky });
    const n = nguoi.get(x.nguoi_dat) ?? nguoi.set(x.nguoi_dat, { nguoi_dat: x.nguoi_dat, so_po: 0, so_dong: 0, sl_chua: 0, qua_7_ngay: 0, da_hoi: 0, chua_lam: 0, po: new Set() }).get(x.nguoi_dat)!;
    n.po.add(x.eo_id); n.so_dong += 1; n.sl_chua += x.sl_chua;
    if (x.so_ngay > 7) n.qua_7_ngay += 1;
    if (x.da_hoi) n.da_hoi += 1; else n.chua_lam += 1;
  }
  const so = (o: O): SoDapUng => ({
    so_po: o.po.size, so_dong: o.dong.size, sl_kh: tron(o.kh), sl_ve: tron(o.ve), sl_ve_nay: tron(o.nay), con_thieu: tron(o.kh - o.nay),
    ty_le: o.kh > 0 ? o.ve / o.kh : null, so_lan_lui: [...o.dong.values()].reduce((s, n) => s + n, 0),
    sl_chua_kh: tron(o.ch), dong_chua_kh: o.nch,
  });
  const gomKy = (m: Map<string, O>) => Object.fromEntries([...m].map(([k, o]) => [k, so(o)]));
  thieu.sort((a, b) => a.ngay.localeCompare(b.ngay) || b.thieu - a.thieu);
  return {
    hom_nay: g.hom_nay, tong: so(tong), theo_ky: gomKy(theoKy),
    doi_tac: [...theoDt].map(([ten, o]) => ({ doi_tac: ten, ...so(o), theo_ky: gomKy(o2.get(ten)!) })).sort((a, b) => b.sl_kh - a.sl_kh || a.doi_tac.localeCompare(b.doi_tac, "vi")),
    theo_nguoi: [...nguoi.values()].map(({ po, ...n }) => ({ ...n, so_po: po.size, sl_chua: tron(n.sl_chua) })).sort((a, b) => b.chua_lam - a.chua_lam || b.sl_chua - a.sl_chua),
    thieu, chua,
  };
}
