/**
 * TDH-063 (BRD thiet-ke/dap-ung-doi-tac.html ban 6): ty le dap ung theo doi tac = SL ve trong ky / SL ke hoach den han trong ky, khong qua 100%.
 *  - Pham vi: dong ACTIVE cua PO da ban hanh; dot ke hoach theo KH_BAO_CAO_SQL (dong co ke hoach tuan lay theo tuan, khong co lay theo ngay).
 *  - Den han: dot co ngay du kien <= hom nay. Ky dang chay: dot chua toi ngay chua tinh la thieu.
 *  - Ve: phieu AMIS khop dong, tru dan cho dot hen SOM NHAT truoc (cung cach voi lib/keHoachVe.ts gui App Muc tieu).
 *  - Ky TUAN chot SL ve o Thu Bay cua tuan -> hang ve muon KHONG lam dep so tuan cu. THANG / QUY = CONG cac tuan (tuan thuoc thang nao theo Thu Bay cuoi tuan),
 *    khong tinh lai rieng. KHOANG ngay: chot o ngay cuoi khoang -> khop so gui App Muc tieu.
 */
import { KH_BAO_CAO_SQL } from "./loaiKeHoach";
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
export interface GocDapUng { hom_nay: string; dot: DotKh[]; /** item -> [ngay CT, SL] xep theo ngay */ ve: Record<string, [string, number][]> }

const tron = (x: number) => Math.round(x * 1000) / 1000;

export async function gocDapUng(db: D1Database): Promise<GocDapUng> {
  const homNay = todayVN();
  const [kh, ve, ev] = await db.batch([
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
  const veBy: GocDapUng["ve"] = {};
  for (const r of ve.results as { item: number; d: string; q: number }[]) if (can.has(r.item)) (veBy[r.item] ??= []).push([r.d, Number(r.q) || 0]);
  return { hom_nay: homNay, dot, ve: veBy };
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

export interface SoDapUng { so_po: number; so_dong: number; sl_kh: number; sl_ve: number; sl_ve_nay: number; con_thieu: number; ty_le: number | null; so_lan_lui: number }
export interface DongThieu extends Omit<DotKh, "truoc"> { ky: string; sl_ve: number; sl_ve_nay: number; thieu: number; so_ngay_tre: number }
export interface ThamSoDapUng { kieu: KieuKy; ky?: string[]; tu?: string; den?: string; doi_tac?: string[]; kho?: string[] }

export function tinhDapUng(g: GocDapUng, t: ThamSoDapUng) {
  const chon = new Set(t.ky ?? []), dt = new Set(t.doi_tac ?? []), kho = new Set(t.kho ?? []);
  const kyCua = (x: DotKh): string | null => {
    if (t.kieu === "khoang") return x.ngay >= t.tu! && x.ngay <= t.den! ? "khoang" : null;
    const e = weekEnd(x.ngay);
    const ma = t.kieu === "tuan" ? weekLabel(e).label : t.kieu === "thang" ? thangCua(e) : quyCua(e);
    return chon.has(ma) ? ma : null;
  };
  const veToi = (item: number, ngay: string | null) => (g.ve[item] ?? []).reduce((s, [d, q]) => s + (ngay === null || d <= ngay ? q : 0), 0);

  type O = { po: Set<number>; dong: Map<number, number>; kh: number; ve: number; nay: number };
  const moi = (): O => ({ po: new Set(), dong: new Map(), kh: 0, ve: 0, nay: 0 });
  const tong = moi(), theoDt = new Map<string, O>(), theoKy = new Map<string, O>(), o2 = new Map<string, Map<string, O>>();
  const thieu: DongThieu[] = [];
  const lay = <K,>(m: Map<K, O>, k: K) => m.get(k) ?? m.set(k, moi()).get(k)!;
  for (const x of g.dot) {
    if ((dt.size && !dt.has(x.doi_tac)) || (kho.size && !kho.has(x.kho ?? ""))) continue;
    const ky = kyCua(x);
    if (!ky) continue;
    const phan = (co: number) => Math.max(0, Math.min(x.sl, co - x.truoc)); // phan hang ve roi vao dung dot nay
    const ve = phan(veToi(x.item, t.kieu === "khoang" ? t.den! : weekEnd(x.ngay))), nay = phan(veToi(x.item, null));
    const hang = o2.get(x.doi_tac) ?? o2.set(x.doi_tac, new Map()).get(x.doi_tac)!;
    for (const o of [tong, lay(theoDt, x.doi_tac), lay(theoKy, ky), lay(hang, ky)]) {
      o.po.add(x.eo_id); o.dong.set(x.item, x.lui); o.kh += x.sl; o.ve += ve; o.nay += nay;
    }
    if (x.sl - nay > 1e-9) {
      const { truoc: _bo, ...r } = x;
      thieu.push({ ...r, ky, sl_ve: tron(ve), sl_ve_nay: tron(nay), thieu: tron(x.sl - nay), so_ngay_tre: Math.round((Date.parse(g.hom_nay) - Date.parse(x.ngay)) / 86_400_000) });
    }
  }
  const so = (o: O): SoDapUng => ({
    so_po: o.po.size, so_dong: o.dong.size, sl_kh: tron(o.kh), sl_ve: tron(o.ve), sl_ve_nay: tron(o.nay), con_thieu: tron(o.kh - o.nay),
    ty_le: o.kh > 0 ? o.ve / o.kh : null, so_lan_lui: [...o.dong.values()].reduce((s, n) => s + n, 0),
  });
  const gomKy = (m: Map<string, O>) => Object.fromEntries([...m].map(([k, o]) => [k, so(o)]));
  thieu.sort((a, b) => a.ngay.localeCompare(b.ngay) || b.thieu - a.thieu);
  return {
    hom_nay: g.hom_nay, tong: so(tong), theo_ky: gomKy(theoKy),
    doi_tac: [...theoDt].map(([ten, o]) => ({ doi_tac: ten, ...so(o), theo_ky: gomKy(o2.get(ten)!) })).sort((a, b) => b.sl_kh - a.sl_kh || a.doi_tac.localeCompare(b.doi_tac, "vi")),
    thieu,
  };
}
