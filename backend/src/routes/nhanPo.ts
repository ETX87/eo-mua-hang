import { Hono } from "hono";
import type { Env } from "../types";
import { nowVN } from "../lib/vnTime";
import { bumpVersions } from "../lib/dataVersions";
import { eventStmt } from "../lib/audit";
import { notifyStmt } from "../lib/notify";
import { recomputeMatch } from "../lib/amisMatch";
import { layBoChuan, chuanHoaDong } from "../lib/chuanHoa";
import { kiemTraPhanQuyen, docVaiTroDuyet } from "../lib/phanQuyenDuyet";
import { layTenNguoiDung } from "../lib/tenNguoiDung";

/**
 * v0.206 (Giam doc 13/12/2026): API NHAN DON HANG tu he ngoai (eOffice...) -> tao PO moi / them dong vao PO co san.
 * Mount o /api/partner/po (TRUOC session). Xac thuc: header X-API-Key = secret TAO_PO_API_KEY (chua dat -> 503).
 *
 *  POST /api/partner/po      nhan don (xem NhanBody)
 *    - khong gui `po`  -> TAO_PO : MOI_TAO = PO Nhap (nguoi tao kiem + gui trinh nhu thuong);
 *                                  DA_DUYET = ban hanh luon (cap ma 3TDO, phieu duyet ghi "duyet ngoai").
 *    - gui `po` (MH-/3TDO-) -> THEM_DONG: PO Nhap -> them dong; PO da ban hanh -> dong "them sau BH"
 *                                  (MOI_TAO = cho nguoi duyet mua duyet; DA_DUYET = da duyet luon). Trang thai khac -> 409.
 *    - (nguon, ma_ngoai) duy nhat: gui lai cung ma -> tra ket qua cu + `trung: true`, khong tao them.
 *  GET  /api/partner/po?nguon=&ma_ngoai=   tra cuu ket qua + trang thai PO hien tai.
 */
const app = new Hono<{ Bindings: Env; Variables: { chiNguon?: string } }>();

function eqConst(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
// v0.208 (15/12/2026): them khoa RIENG cho App Dat linh kien (secret TAO_PO_KEY_LINHKIEN) - khoa nay CHI gui duoc nguon "linhkien"
// (khoa chung TAO_PO_API_KEY van dung cho moi nguon nhu cu). Doi / thu hoi khoa 1 ben khong anh huong ben kia.
const NGUON_KHOA_RIENG = "linhkien";
app.use("*", async (c, next) => {
  const chung = c.env.TAO_PO_API_KEY, rieng = c.env.TAO_PO_KEY_LINHKIEN;
  if (!chung && !rieng) return c.json({ error: "NOT_CONFIGURED" }, 503);
  const gui = c.req.header("X-API-Key") ?? "";
  if (chung && eqConst(gui, chung)) return next();
  if (rieng && eqConst(gui, rieng)) {
    c.set("chiNguon", NGUON_KHOA_RIENG);
    return next();
  }
  return c.json({ error: "INVALID_API_KEY" }, 401);
});
const nguonBiKhoa = (chi: string | undefined, nguon: string) => !!chi && chi !== nguon;

interface DongVao {
  part_code: string; part_name?: string; warehouse: string; supplier?: string | null;
  current_qty?: number; so_luong?: number; reason?: string | null; crm_id?: string; order_id?: string; ghi_chu?: string; don_gia_du_kien?: number;
}
interface NhanBody {
  nguon: string; ma_ngoai: string; trang_thai: "MOI_TAO" | "DA_DUYET";
  po?: string;
  /** v0.208: true = chi them dong khi PO `po` con NHAP (DRAFT); PO da gui trinh / ban hanh -> 409 PO_KHONG_CON_NHAP (ben gui tu tao PO moi). */
  chi_them_neu_nhap?: boolean;
  nguoi_tao?: string; nguoi_duyet?: string; nguoi_tham_dinh?: string[];
  duyet_luc?: string; ghi_chu_duyet?: string;
  tieu_de?: string; noi_dung?: string; loai_hinh?: string; phong_ban?: string;
  items: DongVao[];
}

const validQty = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const email = (s: unknown) => String(s ?? "").trim().toLowerCase();
const RE_NGUON = /^[a-z0-9_-]{1,40}$/;
const RE_TG = /^\d{4}-\d{2}-\d{2}( \d{2}:\d{2}(:\d{2})?)?$/;

async function nguoiHopLe(db: D1Database, ds: string[]): Promise<string[]> {
  const can = [...new Set(ds.filter(Boolean))];
  if (!can.length) return [];
  const r = await db.prepare(`SELECT email FROM users WHERE active = 1 AND email IN (${can.map(() => "?").join(",")})`).bind(...can).all<{ email: string }>();
  const co = new Set(r.results.map((x) => x.email));
  return can.filter((e) => !co.has(e));
}

const INS_DONG = `INSERT INTO eo_item (eo_id, part_code, part_name, warehouse, supplier, original_qty, current_qty,
  reason, crm_id, order_id, ghi_chu, line_status, don_gia_du_kien, post_issue_status, post_issue_approved_by, post_issue_approved_at,
  created_by, created_at, created_after_issue)
 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`;

app.get("/", async (c) => {
  const nguon = String(c.req.query("nguon") ?? "").trim().toLowerCase();
  const ma = String(c.req.query("ma_ngoai") ?? "").trim();
  if (!nguon || !ma) return c.json({ error: "THIEU_NGUON_HOAC_MA" }, 400);
  if (nguonBiKhoa(c.get("chiNguon"), nguon)) return c.json({ error: "NGUON_KHONG_DUNG_KHOA" }, 403);
  const r = await c.env.DB.prepare(
    `SELECT n.*, e.eo_code, e.approval_code, e.trang_thai FROM po_nhan_ngoai n LEFT JOIN eo e ON e.id = n.eo_id WHERE n.nguon = ? AND n.ma_ngoai = ?`,
  ).bind(nguon, ma).first<any>();
  if (!r || !r.eo_id) return c.json({ error: "NOT_FOUND" }, 404);
  return c.json({ ...JSON.parse(r.ket_qua ?? "{}"), trang_thai_po_hien_tai: r.trang_thai, approval_code: r.approval_code, nhan_luc: r.created_at });
});

app.post("/", async (c) => {
  const db = c.env.DB;
  const b = (await c.req.json().catch(() => null)) as NhanBody | null;
  if (!b || typeof b !== "object") return c.json({ error: "BAD_JSON" }, 400);
  const nguon = String(b.nguon ?? "").trim().toLowerCase();
  const maNgoai = String(b.ma_ngoai ?? "").trim();
  if (!RE_NGUON.test(nguon)) return c.json({ error: "BAD_NGUON", goi_y: "chu thuong / so / - _, toi da 40 ky tu" }, 400);
  if (nguonBiKhoa(c.get("chiNguon"), nguon)) return c.json({ error: "NGUON_KHONG_DUNG_KHOA", goi_y: "khoa nay chi gui duoc nguon linhkien" }, 403);
  if (!maNgoai || maNgoai.length > 100) return c.json({ error: "BAD_MA_NGOAI" }, 400);
  if (b.trang_thai !== "MOI_TAO" && b.trang_thai !== "DA_DUYET") return c.json({ error: "BAD_TRANG_THAI", hop_le: ["MOI_TAO", "DA_DUYET"] }, 400);
  const daDuyet = b.trang_thai === "DA_DUYET";

  // gui lai cung ma -> tra ket qua cu
  const cu = await db.prepare("SELECT eo_id, ket_qua FROM po_nhan_ngoai WHERE nguon = ? AND ma_ngoai = ?").bind(nguon, maNgoai).first<{ eo_id: number | null; ket_qua: string | null }>();
  if (cu) {
    if (!cu.eo_id) return c.json({ error: "DANG_XU_LY", goi_y: "lan gui truoc cung ma dang chay - thu lai sau vai giay" }, 409);
    return c.json({ ...JSON.parse(cu.ket_qua ?? "{}"), trung: true });
  }

  // ---- kiem dong
  const items = Array.isArray(b.items) ? b.items : [];
  if (!items.length || items.length > 2000) return c.json({ error: "BAD_ITEMS", goi_y: "1-2000 dong" }, 400);
  for (const it of items) if (it.current_qty === undefined && it.so_luong !== undefined) it.current_qty = it.so_luong;
  const sai = items.findIndex((it) => !String(it.part_code ?? "").trim() || !String(it.warehouse ?? "").trim() || !validQty(it.current_qty));
  if (sai >= 0) return c.json({ error: "BAD_ITEM", dong: sai + 1, goi_y: "can part_code, warehouse, current_qty >= 0" }, 400);
  const dong = items.map((it) => ({
    part_code: it.part_code.trim(), part_name: it.part_name ?? "", warehouse: it.warehouse.trim(), supplier: it.supplier ?? null,
    current_qty: it.current_qty as number, reason: it.reason ?? null, crm_id: it.crm_id ?? null, order_id: it.order_id ?? null,
    ghi_chu: it.ghi_chu ?? null, don_gia_du_kien: typeof it.don_gia_du_kien === "number" ? it.don_gia_du_kien : null,
  }));
  { const loi = chuanHoaDong(await layBoChuan(db), dong); if (loi.length) return c.json({ error: "GIA_TRI_KHONG_CHUAN", loi }, 400); }
  const thieuMa = dong.find((it) => it.reason === "Phát sinh" && !String(it.crm_id ?? "").trim() && !String(it.order_id ?? "").trim());
  if (thieuMa) return c.json({ error: "PHAT_SINH_MISSING_REFERENCE", part_code: thieuMa.part_code }, 400);

  const duyetLuc = b.duyet_luc ? String(b.duyet_luc).trim() : "";
  if (duyetLuc && !RE_TG.test(duyetLuc)) return c.json({ error: "BAD_DUYET_LUC", goi_y: "YYYY-MM-DD HH:MM:SS gio Viet Nam" }, 400);
  const now = nowVN();
  const tgDuyet = duyetLuc ? (duyetLuc.length === 10 ? `${duyetLuc} 00:00:00` : duyetLuc.length === 16 ? `${duyetLuc}:00` : duyetLuc) : now;
  const meta = { nguon, ma_ngoai: maNgoai, trang_thai_gui: b.trang_thai, qua_api: true };

  // ---- PO dich (them dong) hoac tao moi
  const maPo = String(b.po ?? "").trim();
  const poCu = maPo
    ? await db.prepare("SELECT id, eo_code, approval_code, trang_thai, created_by, final_approver_email FROM eo WHERE eo_code = ? OR approval_code = ?")
        .bind(maPo, maPo).first<{ id: number; eo_code: string; approval_code: string | null; trang_thai: string; created_by: string; final_approver_email: string | null }>()
    : null;
  if (maPo && !poCu) return c.json({ error: "PO_NOT_FOUND", po: maPo }, 404);
  if (poCu && b.chi_them_neu_nhap === true && poCu.trang_thai !== "DRAFT") {
    return c.json({ error: "PO_KHONG_CON_NHAP", po: maPo, trang_thai: poCu.trang_thai, goi_y: "PO da gui trinh / ban hanh - tao PO moi (bo `po`)" }, 409);
  }
  if (poCu && !["DRAFT", "ISSUED"].includes(poCu.trang_thai)) return c.json({ error: "PO_KHONG_THEM_DONG_DUOC", trang_thai: poCu.trang_thai, goi_y: "chi them vao PO Nhap hoac da ban hanh" }, 409);

  const nguoiTao = email(b.nguoi_tao) || poCu?.created_by || "";
  const nguoiDuyet = email(b.nguoi_duyet) || poCu?.final_approver_email || "";
  const thamDinh = [...new Set((b.nguoi_tham_dinh ?? []).map(email).filter(Boolean))];
  if (!nguoiTao) return c.json({ error: "NGUOI_TAO_REQUIRED" }, 400);
  if (!nguoiDuyet) return c.json({ error: "NGUOI_DUYET_REQUIRED" }, 400);
  if (!poCu && daDuyet && (!b.loai_hinh || !b.phong_ban || !String(b.noi_dung ?? "").trim())) {
    return c.json({ error: "MISSING_REQUIRED_FIELDS", goi_y: "don DA_DUYET tao PO moi can loai_hinh, phong_ban, noi_dung" }, 400);
  }
  const khongCo = await nguoiHopLe(db, [nguoiTao, nguoiDuyet, ...thamDinh]);
  if (khongCo.length) return c.json({ error: "NGUOI_DUNG_KHONG_TON_TAI", email: khongCo }, 400);

  // ---- giu cho (nguon, ma_ngoai): 2 request trung chay song song -> 1 cai bi UNIQUE chan
  try {
    await db.prepare("INSERT INTO po_nhan_ngoai (nguon, ma_ngoai, trang_thai_gui, payload, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(nguon, maNgoai, b.trang_thai, JSON.stringify(b), now).run();
  } catch {
    return c.json({ error: "DANG_XU_LY", goi_y: "ma_ngoai nay vua duoc gui - goi GET de xem ket qua" }, 409);
  }
  const boGiuCho = () => db.prepare("DELETE FROM po_nhan_ngoai WHERE nguon = ? AND ma_ngoai = ? AND eo_id IS NULL").bind(nguon, maNgoai).run().catch(() => {});

  let taoEoId: number | null = null;
  try {
    let ketQua: Record<string, unknown>;
    if (poCu) ketQua = await themDong(c.env, poCu, dong, daDuyet, nguoiTao, nguoiDuyet, now, tgDuyet, meta, b.ghi_chu_duyet);
    else {
      const r = await taoPo(c.env, b, dong, daDuyet, nguoiTao, nguoiDuyet, thamDinh, now, tgDuyet, meta, (id) => { taoEoId = id; });
      ketQua = r;
    }
    const full = { ok: true, nguon, ma_ngoai: maNgoai, ...ketQua };
    await db.prepare("UPDATE po_nhan_ngoai SET eo_id = ?, hanh_dong = ?, ket_qua = ? WHERE nguon = ? AND ma_ngoai = ?")
      .bind(ketQua.eo_id, ketQua.hanh_dong, JSON.stringify(full), nguon, maNgoai).run();
    return c.json(full, 201);
  } catch (e) {
    // PO vua tao (chua co dong / log vi batch da rollback) -> xoa de khong de PO rong
    if (taoEoId) await db.prepare("DELETE FROM eo WHERE id = ? AND NOT EXISTS (SELECT 1 FROM eo_item WHERE eo_id = ?)").bind(taoEoId, taoEoId).run().catch(() => {});
    await boGiuCho();
    console.error("nhan po", e);
    return c.json({ error: "LOI_GHI", chi_tiet: String((e as Error)?.message ?? e) }, 500);
  }
});

type Dong = { part_code: string; part_name: string; warehouse: string; supplier: string | null; current_qty: number; reason: string | null;
  crm_id: string | null; order_id: string | null; ghi_chu: string | null; don_gia_du_kien: number | null };

async function taoPo(env: Env, b: NhanBody, dong: Dong[], daDuyet: boolean, nguoiTao: string, nguoiDuyet: string, thamDinh: string[],
  now: string, tgDuyet: string, meta: Record<string, unknown>, ghiId: (id: number) => void) {
  const db = env.DB;
  const seq = await db.prepare("UPDATE id_counters SET gia_tri_hien_tai = gia_tri_hien_tai + 1 WHERE ten_bang = 'eo_code' RETURNING gia_tri_hien_tai").first<{ gia_tri_hien_tai: number }>();
  const eoCode = `MH-${String(seq?.gia_tri_hien_tai ?? 1).padStart(6, "0")}`;
  const ins = await db.prepare(
    `INSERT INTO eo (eo_code, tieu_de, noi_dung, loai_hinh, phong_ban, trang_thai, final_approver_email, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?) RETURNING id`,
  ).bind(eoCode, b.tieu_de ?? "", b.noi_dung ?? "", b.loai_hinh ?? null, b.phong_ban ?? null, nguoiDuyet, nguoiTao, now).first<{ id: number }>();
  const eoId = ins!.id;
  ghiId(eoId);

  const stmts: D1PreparedStatement[] = dong.map((it) => db.prepare(INS_DONG).bind(eoId, it.part_code, it.part_name, it.warehouse, it.supplier,
    it.current_qty, it.current_qty, it.reason, it.crm_id, it.order_id, it.ghi_chu, it.current_qty === 0 ? "CANCELLED_LINE" : "ACTIVE",
    it.don_gia_du_kien, null, null, null, nguoiTao, now, 0));
  const nDong = stmts.length;
  stmts.push(eventStmt(db, { entity_type: "eo", entity_id: eoId, eo_id: eoId, event_type: "CREATE_EO", user_email: nguoiTao, at: now,
    metadata: { eo_code: eoCode, reviewers: thamDinh, so_dong: dong.length, nguon_dong: "api", ...meta } }));

  let approvalCode: string | null = null;
  let canhBao: string[] = [];
  if (daDuyet) {
    const [vt, tenMap] = await Promise.all([docVaiTroDuyet(db, [...thamDinh, nguoiDuyet]), layTenNguoiDung(db)]);
    canhBao = kiemTraPhanQuyen({ loai_hinh: b.loai_hinh, tieu_de: b.tieu_de, noi_dung: b.noi_dung, reviewers: thamDinh, final: nguoiDuyet }, vt, (e) => tenMap[e] ?? e).canh_bao;
    const s2 = await db.prepare("UPDATE id_counters SET gia_tri_hien_tai = gia_tri_hien_tai + 1 WHERE ten_bang = 'approval_code' RETURNING gia_tri_hien_tai").first<{ gia_tri_hien_tai: number }>();
    approvalCode = `3TDO-${String(s2?.gia_tri_hien_tai ?? 1).padStart(6, "0")}`;
    const ghiChu = `Duyệt ngoài (${meta.nguon} · ${meta.ma_ngoai})${b.ghi_chu_duyet ? ": " + b.ghi_chu_duyet : ""}`;
    const sub = "(SELECT id FROM eo_submission WHERE eo_id = ? AND version = 1)";
    stmts.push(
      db.prepare(`INSERT INTO eo_submission (eo_id, version, skip_review, status, submitted_by, submitted_at, closed_at, note) VALUES (?, 1, ?, 'APPROVED', ?, ?, ?, ?)`)
        .bind(eoId, thamDinh.length ? 0 : 1, nguoiTao, tgDuyet, tgDuyet, ghiChu),
      ...thamDinh.map((rv) => db.prepare(`INSERT INTO eo_approval (submission_id, step_type, step_no, approver_email, status, assigned_at, action_at, comment)
        VALUES (${sub}, 'REVIEW', 1, ?, 'APPROVED', ?, ?, ?)`).bind(eoId, rv, tgDuyet, tgDuyet, ghiChu)),
      db.prepare(`INSERT INTO eo_approval (submission_id, step_type, step_no, approver_email, status, assigned_at, action_at, comment)
        VALUES (${sub}, 'FINAL', 2, ?, 'APPROVED', ?, ?, ?)`).bind(eoId, nguoiDuyet, tgDuyet, tgDuyet, ghiChu),
      db.prepare(`UPDATE eo SET trang_thai = 'ISSUED', approval_code = ?, current_submission_id = ${sub}, canh_bao_pq = ?, issued_by = ?, issued_at = ?, updated_by = ?, updated_at = ? WHERE id = ?`)
        .bind(approvalCode, eoId, JSON.stringify(canhBao), nguoiDuyet, tgDuyet, nguoiDuyet, now, eoId),
      eventStmt(db, { entity_type: "eo", entity_id: eoId, eo_id: eoId, event_type: "SUBMIT_EO", user_email: nguoiTao, at: now, metadata: { version: 1, reviewers: thamDinh, skip_review: !thamDinh.length, canh_bao_pq: canhBao, ...meta } }),
      eventStmt(db, { entity_type: "eo", entity_id: eoId, eo_id: eoId, event_type: "APPROVE_FINAL", user_email: nguoiDuyet, at: now, metadata: { duyet_ngoai: true, duyet_luc: tgDuyet, ...meta } }),
      eventStmt(db, { entity_type: "eo", entity_id: eoId, eo_id: eoId, event_type: "ISSUE_EO", user_email: nguoiDuyet, at: now, metadata: { approval_code: approvalCode, duyet_ngoai: true, ...meta } }),
      notifyStmt(db, { email: nguoiTao, loai: "issued", noi_dung: `PO ${eoCode} nhận từ ${meta.nguon} (${meta.ma_ngoai}) — đã duyệt ngoài, ban hành mã ${approvalCode}`, eo_id: eoId, at: now }),
    );
  } else {
    stmts.push(notifyStmt(db, { email: nguoiTao, loai: "api_draft", noi_dung: `PO ${eoCode} nhận từ ${meta.nguon} (${meta.ma_ngoai}) đang ở Nháp — kiểm tra và gửi trình`, eo_id: eoId, at: now }));
  }
  const res = await db.batch(stmts);
  if (approvalCode) await recomputeMatch(db, [approvalCode]).catch((e) => console.error("recomputeMatch nhan po", e));
  await bumpVersions(db, daDuyet ? ["eo", "amis"] : ["eo"]);
  const ids = res.slice(0, nDong).map((r) => (r.results?.[0] as { id: number } | undefined)?.id ?? null);
  return {
    hanh_dong: "TAO_PO", eo_id: eoId, eo_code: eoCode, approval_code: approvalCode, trang_thai: daDuyet ? "ISSUED" : "DRAFT",
    canh_bao_pq: canhBao, dong: dong.map((it, i) => ({ id: ids[i], part_code: it.part_code, warehouse: it.warehouse, current_qty: it.current_qty })),
  };
}

async function themDong(env: Env, po: { id: number; eo_code: string; approval_code: string | null; trang_thai: string; final_approver_email: string | null },
  dong: Dong[], daDuyet: boolean, nguoiTao: string, nguoiDuyet: string, now: string, tgDuyet: string, meta: Record<string, unknown>, ghiChuDuyet?: string) {
  const db = env.DB;
  const sauBh = po.trang_thai === "ISSUED";
  const piStatus = sauBh ? (daDuyet ? "APPROVED" : "PENDING") : null;
  const stmts: D1PreparedStatement[] = dong.map((it) => db.prepare(INS_DONG).bind(po.id, it.part_code, it.part_name, it.warehouse, it.supplier,
    it.current_qty, it.current_qty, it.reason, it.crm_id, it.order_id, it.ghi_chu, it.current_qty === 0 ? "CANCELLED_LINE" : "ACTIVE",
    it.don_gia_du_kien, piStatus, piStatus === "APPROVED" ? nguoiDuyet : null, piStatus === "APPROVED" ? tgDuyet : null, nguoiTao, now, sauBh ? 1 : 0));
  const nDong = stmts.length;
  stmts.push(eventStmt(db, { entity_type: "eo", entity_id: po.id, eo_id: po.id, event_type: "IMPORT_ITEMS", user_email: nguoiTao, at: now,
    after: dong.map((x) => ({ part_code: x.part_code, warehouse: x.warehouse, qty: x.current_qty })),
    metadata: { so_dong: dong.length, after_issue: sauBh, post_issue_status: piStatus, nguoi_duyet: daDuyet ? nguoiDuyet : null, ghi_chu_duyet: ghiChuDuyet ?? null, ...meta } }));
  if (piStatus === "PENDING" && po.final_approver_email) {
    stmts.push(notifyStmt(db, { email: po.final_approver_email, loai: "post_issue_pending", noi_dung: `PO ${po.eo_code}: ${dong.length} dòng nhận từ ${meta.nguon} (${meta.ma_ngoai}) thêm sau ban hành đang chờ bạn duyệt`, eo_id: po.id, at: now }));
  }
  const res = await db.batch(stmts);
  const ids = res.slice(0, nDong).map((r) => (r.results?.[0] as { id: number } | undefined)?.id ?? null);
  if (sauBh && po.approval_code) await recomputeMatch(db, [po.approval_code]).catch((e) => console.error("recomputeMatch nhan po", e));
  await bumpVersions(db, sauBh ? ["eo", "amis"] : ["eo"]);
  return {
    hanh_dong: "THEM_DONG", eo_id: po.id, eo_code: po.eo_code, approval_code: po.approval_code, trang_thai: po.trang_thai,
    dong: dong.map((it, i) => ({ id: ids[i], part_code: it.part_code, warehouse: it.warehouse, current_qty: it.current_qty, post_issue_status: piStatus })),
  };
}

export default app;
