/**
 * Cong "hang ve so voi ke hoach theo nhan" cho App Muc tieu (v0.200, 2026-12-06) - yeu cau "Viec nho anh Thai" viec 4
 * (muctieu.web.app/thiet-ke/viec-nho-anh-thai.html, muc tieu BS-12 "Tien do cap hang don ke hoach nhan hang").
 *   GET /api/partner/ke-hoach-ve?tu=YYYY-MM-DD&den=YYYY-MM-DD (routes/partner.ts, khoa DOC_API_KEY)
 *
 * Pham vi: dong ACTIVE cua PO da ban hanh (eo ISSUED), nhan = doi tac (supplier, da chuan hoa) cua dong: Karofi / Livotec / Korihome.
 * Moi dong LK: cac dot ke hoach song (item_plan, ca NGAY + TUAN) xep theo ngay du kien; hang ve = phieu AMIS khop dong (MATCHED_EO, khong huy)
 * phan bo cho dot SOM NHAT truoc (FIFO).
 *  - sl_kh_den_han = tong SL cac dot co ngay du kien trong [tu, min(den, hom nay)] (giong v0.197: "KH den han" = ngay du kien <= hom nay).
 *  - sl_da_ve      = phan hang ve (phieu co ngay chung tu <= den) phan bo vao cac dot do -> so thang cu KHONG doi ve sau.
 *    Ty le ve theo KH = sl_da_ve / sl_kh_den_han (<= 100%, cung y "min(da ve, KH den han) / KH den han" cua v0.197).
 *  - dot_qua_ngay  = so dot trong khoang co ngay du kien < hom nay ma TOI HIEN TAI (moi phieu) van chua ve du.
 *  - dot_tre       = cac dot do (toi da 50, tre lau nhat len dau); so_lan_lui = so lan lui ngay du kien cua DONG LK (lib/theoDoi.ts demLui).
 */
import { khoa } from "./chuanHoa";
import { KH_BAO_CAO_SQL } from "./loaiKeHoach";
import { demLui, type SuKienKh } from "./theoDoi";
import { nowVN } from "./vnTime";

export const NHAN_KE_HOACH = ["Karofi", "Livotec", "Korihome"] as const;
type Nhan = (typeof NHAN_KE_HOACH)[number];

/** Nhan tu doi tac cua dong ("Karofi", "KRF", "Hút mùi Livotec"...) - khong thuoc 3 nhan -> null. */
export function nhanCua(doiTac: string | null | undefined): Nhan | null {
  const k = khoa(doiTac ?? "");
  if (!k) return null;
  if (k === "krf" || k.includes("karofi")) return "Karofi";
  if (k === "lvt" || k.includes("livotec")) return "Livotec";
  if (k === "krh" || k.includes("korihome")) return "Korihome";
  return null;
}

export async function tinhKeHoachVe(db: D1Database, tu: string, den: string) {
  const now = nowVN();
  const homNay = now.slice(0, 10);
  const denHl = den < homNay ? den : homNay;
  const [dongQ, khQ, veQ] = await db.batch([
    db.prepare(
      `SELECT i.id, i.eo_id, i.part_code, i.part_name, i.supplier, COALESCE(e.approval_code, e.eo_code) po
       FROM eo_item i JOIN eo e ON e.id = i.eo_id WHERE e.trang_thai = 'ISSUED' AND i.line_status = 'ACTIVE'`,
    ),
    db.prepare(
      `SELECT p.eo_item_id, substr(p.planned_date, 1, 10) d, p.planned_qty q FROM item_plan p
       JOIN eo_item i ON i.id = p.eo_item_id JOIN eo e ON e.id = i.eo_id
       WHERE p.deleted_at IS NULL AND e.trang_thai = 'ISSUED' AND i.line_status = 'ACTIVE' AND substr(p.planned_date, 1, 10) <= ? AND ${KH_BAO_CAO_SQL("p")}
       ORDER BY p.eo_item_id, p.planned_date, p.id`,
    ).bind(denHl),
    db.prepare(
      `SELECT r.matched_eo_item_id id, SUM(r.qty_in) q_tat_ca, SUM(CASE WHEN substr(r.doc_date, 1, 10) <= ? THEN r.qty_in ELSE 0 END) q_den
       FROM amis_receipt r WHERE r.match_status = 'MATCHED_EO' AND r.voided_at IS NULL AND r.matched_eo_item_id IS NOT NULL GROUP BY r.matched_eo_item_id`,
    ).bind(den),
  ]);
  type Dong = { id: number; eo_id: number; part_code: string; part_name: string; supplier: string | null; po: string };
  const dong = new Map<number, Dong & { nhan: Nhan }>();
  for (const r of dongQ.results as Dong[]) {
    const nhan = nhanCua(r.supplier);
    if (nhan) dong.set(r.id, { ...r, nhan });
  }
  const ve = new Map((veQ.results as { id: number; q_tat_ca: number; q_den: number }[]).map((r) => [r.id, r]));
  const khTheoDong = new Map<number, { d: string; q: number }[]>();
  for (const r of khQ.results as { eo_item_id: number; d: string; q: number }[]) {
    if (!dong.has(r.eo_item_id)) continue;
    khTheoDong.set(r.eo_item_id, [...(khTheoDong.get(r.eo_item_id) ?? []), { d: r.d, q: Number(r.q) || 0 }]);
  }

  const tong = new Map<Nhan, { nhan: Nhan; po: Set<number>; sl_kh_den_han: number; sl_da_ve: number; dot_qua_ngay: number }>(
    NHAN_KE_HOACH.map((n) => [n, { nhan: n, po: new Set(), sl_kh_den_han: 0, sl_da_ve: 0, dot_qua_ngay: 0 }]),
  );
  const tre: { item: number; po: string; ma_lk: string; ten_lk: string; nhan: Nhan; ngay_du_kien: string; sl_ke_hoach: number; sl_da_ve: number }[] = [];
  for (const [id, ds] of khTheoDong) {
    const l = dong.get(id)!;
    const t = tong.get(l.nhan)!;
    let conDen = Number(ve.get(id)?.q_den ?? 0); // phieu toi het ngay den - ty le ky
    let conNay = Number(ve.get(id)?.q_tat_ca ?? 0); // moi phieu toi hien tai - dot con tre
    for (const p of ds) {
      const veDen = Math.max(0, Math.min(conDen, p.q));
      const veNay = Math.max(0, Math.min(conNay, p.q));
      conDen -= veDen;
      conNay -= veNay;
      if (p.d < tu) continue;
      t.po.add(l.eo_id);
      t.sl_kh_den_han += p.q;
      t.sl_da_ve += veDen;
      if (p.d < homNay && veNay < p.q) {
        t.dot_qua_ngay += 1;
        tre.push({ item: id, po: l.po, ma_lk: l.part_code, ten_lk: l.part_name, nhan: l.nhan, ngay_du_kien: p.d, sl_ke_hoach: p.q, sl_da_ve: veNay });
      }
    }
  }
  tre.sort((a, b) => a.ngay_du_kien.localeCompare(b.ngay_du_kien) || b.sl_ke_hoach - b.sl_da_ve - (a.sl_ke_hoach - a.sl_da_ve));
  const top = tre.slice(0, 50);

  // So lan lui ngay du kien - chi cho cac dong trong top (lib/theoDoi.ts demLui, cung luat dem cap CEO "lui >= 3 lan").
  const ids = [...new Set(top.map((x) => x.item))];
  const lui = ids.length
    ? demLui(
        (
          await db
            .prepare(
              `SELECT entity_id, event_type, before_json, after_json, metadata_json, created_at, user_email FROM event_log
               WHERE entity_type = 'eo_item' AND entity_id IN (SELECT value FROM json_each(?))
                 AND event_type IN ('ADD_PLAN','UPDATE_PLAN','DELETE_PLAN','BULK_PLAN') ORDER BY created_at, id`,
            )
            .bind(JSON.stringify(ids))
            .all<SuKienKh>()
        ).results,
      )
    : new Map();

  return {
    tu,
    den,
    tinh_luc: `${now.replace(" ", "T")}+07:00`,
    kh_den_han_toi: denHl,
    nhan: [...tong.values()].map(({ po, ...x }) => ({ nhan: x.nhan, so_po: po.size, sl_kh_den_han: x.sl_kh_den_han, sl_da_ve: x.sl_da_ve, dot_qua_ngay: x.dot_qua_ngay })),
    dot_tre: top.map(({ item, ...x }) => ({
      ...x,
      so_ngay_tre: Math.round((Date.parse(`${homNay}T00:00:00Z`) - Date.parse(`${x.ngay_du_kien}T00:00:00Z`)) / 86_400_000),
      so_lan_lui: lui.get(item)?.length ?? 0,
    })),
    tong_dot_tre: tre.length,
  };
}
