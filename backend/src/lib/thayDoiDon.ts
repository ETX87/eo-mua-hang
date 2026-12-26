import type { D1Database, D1PreparedStatement } from "@cloudflare/workers-types";
import { eventStmt } from "./audit";

/**
 * v0.174 THAY DOI DON - noi DUY NHAT thuc hien huy PO / huy dong / doi ma tuong duong / giam SL.
 * Goi tu: route cu (Admin xu ly khan: POST /eo/:id/cancel, /eo/items/:id/cancel-line, /eo/items/:id/replace-part)
 * va route phieu yeu cau (routes/yeuCau.ts, khi nguoi duyet mua DUYET phieu). Moi ham chi kiem du lieu + tra ve cac statement
 * chay chung 1 batch (kem event_log); QUYEN kiem o route. `meta` (vd { yeu_cau: "YC-00012" }) ghi vao metadata event.
 * recompute = can recomputeMatch(approval_code) sau batch (dong / ma doi -> khop AMIS lai).
 */
export interface ApDung { stmts: D1PreparedStatement[]; recompute: boolean; loi?: string }
const round3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Cat ke hoach song cua 1 dong ve toi da `slMoi`, TUNG LOAI rieng (v0.217: ngay du kien va ke hoach tuan khong cong chung):
 * giam / xoa mem cac dot tu dot XA NHAT (co log). Tra ve cac statement de chay chung batch.
 * Dung khi giam SL dat (PATCH cat_ke_hoach, phieu DOI_SL) va ket thuc som.
 */
export async function catKeHoach(db: D1Database, itemId: number, eoId: number, slMoi: number, u: string, now: string, lyDo: string) {
  const stmts: D1PreparedStatement[] = [];
  const pls = await db.prepare(
    "SELECT id, planned_date, planned_qty, tuan, loai FROM item_plan WHERE eo_item_id = ? AND deleted_at IS NULL ORDER BY planned_date DESC, id DESC",
  ).bind(itemId).all<any>();
  for (const tuan of [false, true]) {
   const ds = pls.results.filter((p) => (p.loai === "TUAN") === tuan);
   let du = ds.reduce((s, p) => s + (Number(p.planned_qty) || 0), 0) - slMoi;
   for (const p of ds) {
    if (du <= 1e-9) break;
    const meta = { eo_item_id: itemId, plan_id: p.id, loai: p.loai, ly_do: lyDo };
    if (p.planned_qty <= du + 1e-9) {
      du -= p.planned_qty;
      stmts.push(
        db.prepare("UPDATE item_plan SET deleted_at = ?, deleted_by = ? WHERE id = ?").bind(now, u, p.id),
        eventStmt(db, { entity_type: "eo_item", entity_id: itemId, eo_id: eoId, event_type: "DELETE_PLAN", user_email: u, at: now, before: { planned_date: p.planned_date, planned_qty: p.planned_qty, tuan: p.tuan }, metadata: meta }),
      );
    } else {
      const q = round3(p.planned_qty - du);
      stmts.push(
        db.prepare("UPDATE item_plan SET planned_qty = ?, updated_by = ?, updated_at = ? WHERE id = ?").bind(q, u, now, p.id),
        eventStmt(db, { entity_type: "eo_item", entity_id: itemId, eo_id: eoId, event_type: "UPDATE_PLAN", user_email: u, at: now, before: { planned_date: p.planned_date, planned_qty: p.planned_qty }, after: { planned_date: p.planned_date, planned_qty: q }, metadata: meta }),
      );
      du = 0;
    }
   }
  }
  return stmts;
}

/** Huy ca EO / PO. Truoc ban hanh: dong lan trinh dang cho. Sau ban hanh: dong AMIS chi khop ma cua EO khong tinh nua (recompute). */
export function apHuyEo(db: D1Database, eo: { id: number; trang_thai: string; approval_code: string | null }, u: string, reason: string, now: string, meta: Record<string, unknown> = {}): ApDung {
  if (!["DRAFT", "IN_REVIEW", "WAITING_FINAL_APPROVAL", "REJECTED", "ISSUED"].includes(eo.trang_thai)) return { stmts: [], recompute: false, loi: "BAD_STATE" };
  const sauBh = eo.trang_thai === "ISSUED";
  return {
    recompute: sauBh && !!eo.approval_code,
    stmts: [
      db.prepare("UPDATE eo SET trang_thai = 'CANCELLED', cancelled_by = ?, cancelled_at = ?, cancel_reason = ? WHERE id = ?").bind(u, now, reason, eo.id),
      db.prepare("UPDATE eo_submission SET status = 'CANCELLED', closed_at = ? WHERE eo_id = ? AND status IN ('PENDING','REQUEST_UPDATE')").bind(now, eo.id),
      eventStmt(db, { entity_type: "eo", entity_id: eo.id, eo_id: eo.id, event_type: "CANCEL_EO", user_email: u, at: now, before: { trang_thai: eo.trang_thai }, metadata: { reason, after_issue: sauBh, ...meta } }),
    ],
  };
}

/** Huy 1 dong dang hieu luc cua EO da ban hanh: SL 0, CANCELLED_LINE, xoa mem ke hoach. */
export function apHuyDong(db: D1Database, row: { id: number; eo_id: number; current_qty: number; line_status: string; post_issue_status: string | null; eo_status: string }, u: string, reason: string, now: string, meta: Record<string, unknown> = {}): ApDung {
  if (row.eo_status !== "ISSUED") return { stmts: [], recompute: false, loi: "ONLY_ISSUED" };
  if (row.line_status !== "ACTIVE") return { stmts: [], recompute: false, loi: "ALREADY_CANCELLED" };
  if (row.post_issue_status === "PENDING") return { stmts: [], recompute: false, loi: "USE_REJECT" };
  return {
    recompute: true,
    stmts: [
      db.prepare("UPDATE eo_item SET line_status = 'CANCELLED_LINE', current_qty = 0, updated_by = ?, updated_at = ? WHERE id = ?").bind(u, now, row.id),
      db.prepare("UPDATE item_plan SET deleted_at = ?, deleted_by = ? WHERE eo_item_id = ? AND deleted_at IS NULL").bind(now, u, row.id),
      eventStmt(db, { entity_type: "eo_item", entity_id: row.id, eo_id: row.eo_id, event_type: "CANCEL_LINE", user_email: u, at: now, before: { qty: row.current_qty }, after: { qty: 0 }, metadata: { reason, ...meta } }),
    ],
  };
}

/**
 * Thay ma tuong duong (giu ma goc part_code_goc - hang ve AMIS theo ca ma cu lan ma moi deu tinh cho dong). Doi ve dung ma goc = bo thay.
 * SL / kho / ke hoach giu nguyen.
 */
export async function apDoiMa(db: D1Database, row: { id: number; eo_id: number; part_code: string; part_name: string | null; part_code_goc: string | null; part_name_goc: string | null; warehouse: string; line_status: string; eo_status: string },
  maMoi: string, tenMoi: string | undefined, reason: string, u: string, now: string, meta: Record<string, unknown> = {}): Promise<ApDung> {
  if (row.eo_status !== "ISSUED") return { stmts: [], recompute: false, loi: "ONLY_ISSUED" };
  if (row.line_status !== "ACTIVE") return { stmts: [], recompute: false, loi: "DONG_DA_HUY" };
  if (!maMoi) return { stmts: [], recompute: false, loi: "PART_REQUIRED" };
  if (maMoi === row.part_code) return { stmts: [], recompute: false, loi: "SAME_PART" };
  const dup = await db.prepare("SELECT id FROM eo_item WHERE eo_id = ? AND id <> ? AND warehouse = ? AND part_code = ? AND line_status = 'ACTIVE'")
    .bind(row.eo_id, row.id, row.warehouse, maMoi).first();
  if (dup) return { stmts: [], recompute: false, loi: "DUPLICATE_LINE" };
  const goc = row.part_code_goc ?? row.part_code;
  const tenGoc = row.part_code_goc ? row.part_name_goc : row.part_name;
  const revert = maMoi === goc;
  const ten = tenMoi?.trim() || (revert ? tenGoc : row.part_name) || "";
  return {
    recompute: true,
    stmts: [
      db.prepare("UPDATE eo_item SET part_code = ?, part_name = ?, part_code_goc = ?, part_name_goc = ?, updated_by = ?, updated_at = ? WHERE id = ?")
        .bind(maMoi, ten, revert ? null : goc, revert ? null : tenGoc, u, now, row.id),
      eventStmt(db, { entity_type: "eo_item", entity_id: row.id, eo_id: row.eo_id, event_type: "REPLACE_PART", user_email: u, at: now,
        before: { part_code: row.part_code, part_name: row.part_name }, after: { part_code: maMoi, part_name: ten },
        metadata: { reason, part_code_goc: revert ? null : goc, warehouse: row.warehouse, ...meta } }),
    ],
  };
}

/** Giam SL dat cua 1 dong (sau ban hanh): SL moi < SL hien tai; ke hoach vuot SL moi tu cat tu dot xa nhat. SL moi = 0 -> nhu huy dong. */
export async function apGiamSl(db: D1Database, row: { id: number; eo_id: number; current_qty: number; line_status: string; eo_status: string }, slMoi: number, reason: string, u: string, now: string, meta: Record<string, unknown> = {}): Promise<ApDung> {
  if (row.eo_status !== "ISSUED") return { stmts: [], recompute: false, loi: "ONLY_ISSUED" };
  if (row.line_status !== "ACTIVE") return { stmts: [], recompute: false, loi: "DONG_DA_HUY" };
  if (!Number.isFinite(slMoi) || slMoi < 0 || slMoi >= row.current_qty) return { stmts: [], recompute: false, loi: "BAD_QTY" };
  const stmts: D1PreparedStatement[] = [];
  stmts.push(...(await catKeHoach(db, row.id, row.eo_id, slMoi, u, now, "Giảm SL đặt (phiếu yêu cầu) — tự giảm kế hoạch")));
  stmts.push(
    db.prepare("UPDATE eo_item SET current_qty = ?, line_status = ?, updated_by = ?, updated_at = ? WHERE id = ?").bind(slMoi, slMoi === 0 ? "CANCELLED_LINE" : "ACTIVE", u, now, row.id),
    eventStmt(db, { entity_type: "eo_item", entity_id: row.id, eo_id: row.eo_id, event_type: slMoi === 0 ? "CANCEL_LINE" : "UPDATE_QUANTITY", user_email: u, at: now,
      before: { qty: row.current_qty }, after: { qty: slMoi }, metadata: { reason, ...meta } }),
  );
  return { stmts, recompute: slMoi === 0 };
}
