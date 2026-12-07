import { Hono } from "hono";
import type { Env, AppVariables, AppUser } from "../types";
import { nowVN } from "../lib/vnTime";
import { bumpVersions } from "../lib/dataVersions";
import { eventStmt } from "../lib/audit";
import { notifyStmt } from "../lib/notify";
import { recomputeMatch } from "../lib/amisMatch";
import { canManageEo, canSuaThongTinDong } from "../lib/eoAccess";
import { sendPushToUser } from "../lib/webPush";
import { apDoiMa, apGiamSl, apHuyDong, apHuyEo, type ApDung } from "../lib/thayDoiDon";

/**
 * v0.174 PHIEU YEU CAU THAY DOI DON (/api/yeu-cau) - chu he thong 01/12/2026, chot "theo de xuat" (../PHUONG_AN_GIAO_DIEN_3_COT.md muc 7.3 / 7.6):
 *  - Tu khi EO GUI TRINH: huy PO (HUY_PO), huy dong (HUY_DONG), doi ma tuong duong (DOI_MA), giam SL (DOI_SL) phai gui phieu; nguoi duyet mua
 *    cua PO duyet. v0.203 (chu he thong 07/12): nguoi gui CHINH LA nguoi duyet PO -> TU DUYET + ap dung ngay luc gui (truoc day day Admin);
 *    chi PO chua co nguoi duyet mua moi roi ve Admin. Ly do chon san + mo ta bat buoc; anh minh hoa tuy chon (<= 5).
 *  - Duyet -> he thong tu ap dung (lib/thayDoiDon - cung ham voi duong Admin xu ly khan). Tu choi bat buoc y kien. Nguoi gui rut duoc khi con cho.
 *  - Cho duyet: dong cua phieu tam dung tinh loi R1/R3/R4; qua 8h LV -> loi R5 (lib/theoDoi). Viec can lam / Cong nhiem vu / thong bao day.
 *  - Moi action "giu cho" bang 1 UPDATE co dieu kien trang_thai = 'CHO_DUYET' (meta.changes = 0 -> 409, chong bam dup).
 */
const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

const LOAI = ["HUY_PO", "HUY_DONG", "DOI_MA", "DOI_SL"] as const;
type Loai = (typeof LOAI)[number];
const TEN_LOAI: Record<Loai, string> = { HUY_PO: "Hủy PO", HUY_DONG: "Hủy dòng LK", DOI_MA: "Đổi mã tương đương", DOI_SL: "Giảm SL" };
const laAdmin = (u: AppUser) => u.vai_tro === "Admin";
/** nguoi duoc duyet phieu: dung nguoi_duyet (= nguoi duyet mua cua PO, ke ca khi trung nguoi gui - v0.203); PO khong co nguoi duyet -> Admin. Admin luon duyet duoc. */
const duocDuyet = (u: AppUser, y: { nguoi_duyet: string | null }) =>
  laAdmin(u) || (!!y.nguoi_duyet && y.nguoi_duyet.toLowerCase() === u.email.toLowerCase());

const SELECT = `SELECT y.*, e.eo_code, e.approval_code, e.tieu_de, e.trang_thai eo_status, e.final_approver_email FROM eo_yeu_cau y JOIN eo e ON e.id = y.eo_id`;

async function kemDong(db: D1Database, rows: any[]) {
  const ids = [...new Set(rows.flatMap((r) => { try { return JSON.parse(r.item_ids || "[]") as number[]; } catch { return []; } }))];
  const it = ids.length
    ? (await db.prepare(`SELECT i.id, i.part_code, i.part_name, i.warehouse, i.current_qty, i.line_status,
        (SELECT COALESCE(SUM(r.qty_in), 0) FROM amis_receipt r WHERE r.matched_eo_item_id = i.id AND r.match_status = 'MATCHED_EO') da_ve
        FROM eo_item i WHERE i.id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)).all<any>()).results
    : [];
  const by = new Map(it.map((x) => [x.id, x]));
  return rows.map((r) => {
    let ds: number[] = [];
    try { ds = JSON.parse(r.item_ids || "[]"); } catch { /* bo */ }
    let dl: any = {};
    try { dl = JSON.parse(r.du_lieu || "{}"); } catch { /* bo */ }
    return { ...r, item_ids: ds, du_lieu: dl, dong: ds.map((i) => by.get(i)).filter(Boolean) };
  });
}

// ------------------------------------------------------------------ GET /?eo_id=&xem=toi|cho_toi|tat_ca
app.get("/", async (c) => {
  const u = c.get("user");
  const eoId = Number(c.req.query("eo_id") || 0);
  const xem = c.req.query("xem") || (eoId ? "tat_ca" : "toi");
  const where: string[] = [], vals: unknown[] = [];
  if (eoId) { where.push("y.eo_id = ?"); vals.push(eoId); }
  if (xem === "cho_toi") {
    where.push("y.trang_thai = 'CHO_DUYET'");
    if (!laAdmin(u)) { where.push("LOWER(y.nguoi_duyet) = LOWER(?)"); vals.push(u.email); }
  } else if (xem === "toi") {
    where.push("(LOWER(y.nguoi_tao) = LOWER(?) OR LOWER(y.nguoi_duyet) = LOWER(?)" + (laAdmin(u) ? " OR y.nguoi_duyet IS NULL" : "") + ")");
    vals.push(u.email, u.email);
  }
  const rs = await c.env.DB.prepare(`${SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY y.id DESC LIMIT 500`).bind(...vals).all<any>();
  const rows = (await kemDong(c.env.DB, rs.results)).map((r) => ({ ...r, co_the_duyet: r.trang_thai === "CHO_DUYET" && duocDuyet(u, r),
    co_the_rut: r.trang_thai === "CHO_DUYET" && r.nguoi_tao.toLowerCase() === u.email.toLowerCase() }));
  return c.json({ rows, ten_loai: TEN_LOAI });
});

// ------------------------------------------------------------------ GET /dem - so phieu CHO toi duyet (menu, viec can lam)
app.get("/dem", async (c) => {
  const u = c.get("user");
  const r = laAdmin(u)
    ? await c.env.DB.prepare("SELECT COUNT(*) n FROM eo_yeu_cau WHERE trang_thai = 'CHO_DUYET' AND (nguoi_duyet IS NULL OR LOWER(nguoi_duyet) = LOWER(?))").bind(u.email).first<{ n: number }>()
    : await c.env.DB.prepare("SELECT COUNT(*) n FROM eo_yeu_cau WHERE trang_thai = 'CHO_DUYET' AND LOWER(nguoi_duyet) = LOWER(?)").bind(u.email).first<{ n: number }>();
  return c.json({ cho_toi: r?.n ?? 0 });
});

// ------------------------------------------------------------------ POST / - gui phieu
// { eo_id, loai, item_ids?, ly_do_ma, ly_do, ma_moi?, ten_moi?, sl_moi?, hinh_anh?: [{name, drive_file_id, url}] }
app.post("/", async (c) => {
  const db = c.env.DB;
  const u = c.get("user");
  const b = (await c.req.json().catch(() => ({}))) as { eo_id?: number; loai?: string; item_ids?: number[]; ly_do_ma?: string; ly_do?: string; ma_moi?: string; ten_moi?: string; sl_moi?: number; hinh_anh?: unknown[] };
  const loai = b.loai as Loai;
  if (!LOAI.includes(loai)) return c.json({ error: "BAD_LOAI" }, 400);
  const lyDoMa = String(b.ly_do_ma ?? "").trim(), lyDo = String(b.ly_do ?? "").trim();
  if (!lyDoMa || !lyDo) return c.json({ error: "REASON_REQUIRED" }, 400);
  const eo = await db.prepare("SELECT * FROM eo WHERE id = ?").bind(Number(b.eo_id)).first<any>();
  if (!eo) return c.json({ error: "NOT_FOUND" }, 404);
  if (!canManageEo(u, eo) && !canSuaThongTinDong(u, eo)) return c.json({ error: "FORBIDDEN" }, 403);
  // EO nhap: nguoi tao tu sua / huy truc tiep. Huy PO tu khi gui trinh; doi dong (huy / doi ma / giam SL) chi khi da ban hanh (truoc BH: rut ve sua)
  if (eo.trang_thai === "DRAFT") return c.json({ error: "DUNG_TRUC_TIEP" }, 409);
  const hopLe = loai === "HUY_PO" ? ["IN_REVIEW", "WAITING_FINAL_APPROVAL", "ISSUED"] : ["ISSUED"];
  if (!hopLe.includes(eo.trang_thai)) return c.json({ error: "BAD_STATE", trang_thai: eo.trang_thai }, 409);

  const dongs = (await db.prepare(
    "SELECT id, part_code, part_name, warehouse, current_qty, line_status, post_issue_status FROM eo_item WHERE eo_id = ? AND line_status = 'ACTIVE'",
  ).bind(eo.id).all<any>()).results;
  let itemIds: number[];
  if (loai === "HUY_PO") itemIds = dongs.map((d) => d.id);
  else {
    itemIds = [...new Set((b.item_ids ?? []).map(Number).filter(Boolean))];
    if (!itemIds.length) return c.json({ error: "ITEM_REQUIRED" }, 400);
    if ((loai === "DOI_MA" || loai === "DOI_SL") && itemIds.length !== 1) return c.json({ error: "ONE_ITEM_ONLY" }, 400);
    const by = new Map(dongs.map((d) => [d.id, d]));
    for (const id of itemIds) {
      const d = by.get(id);
      if (!d) return c.json({ error: "DONG_KHONG_HOP_LE", item_id: id }, 409);
      if (d.post_issue_status === "PENDING") return c.json({ error: "USE_REJECT", item_id: id }, 409);
    }
  }
  const duLieu: Record<string, unknown> = { truoc: dongs.filter((d) => itemIds.includes(d.id)).map((d) => ({ id: d.id, part_code: d.part_code, part_name: d.part_name, qty: d.current_qty })) };
  if (loai === "DOI_MA") {
    const ma = String(b.ma_moi ?? "").trim();
    const d = dongs.find((x) => x.id === itemIds[0]);
    if (!ma) return c.json({ error: "PART_REQUIRED" }, 400);
    if (ma === d.part_code) return c.json({ error: "SAME_PART" }, 400);
    if (dongs.some((x) => x.id !== d.id && x.warehouse === d.warehouse && x.part_code === ma)) return c.json({ error: "DUPLICATE_LINE" }, 409);
    duLieu.ma_moi = ma; duLieu.ten_moi = String(b.ten_moi ?? "").trim() || null;
  }
  if (loai === "DOI_SL") {
    const sl = Number(b.sl_moi);
    const d = dongs.find((x) => x.id === itemIds[0]);
    if (!Number.isFinite(sl) || sl < 0 || sl >= d.current_qty) return c.json({ error: "BAD_QTY", hien_tai: d.current_qty }, 400);
    duLieu.sl_moi = sl;
  }
  // 1 dong chi 1 phieu dang cho (tranh 2 thay doi chong nhau)
  const trung = await db.prepare(
    `SELECT y.ma FROM eo_yeu_cau y, json_each(y.item_ids) j WHERE y.trang_thai = 'CHO_DUYET' AND (y.eo_id = ? AND (y.loai = 'HUY_PO' OR ? = 'HUY_PO' OR j.value IN (SELECT value FROM json_each(?)))) LIMIT 1`,
  ).bind(eo.id, loai, JSON.stringify(itemIds)).first<{ ma: string }>();
  if (trung) return c.json({ error: "DANG_CO_PHIEU", ma: trung.ma }, 409);
  const anh = (Array.isArray(b.hinh_anh) ? b.hinh_anh : []).filter((x: any) => x && typeof x.url === "string").slice(0, 5);
  const nguoiDuyet: string | null = eo.final_approver_email || null;
  const tuDuyet = !!nguoiDuyet && nguoiDuyet.toLowerCase() === u.email.toLowerCase(); // v0.203: nguoi gui = nguoi duyet PO -> tu duyet luon
  const now = nowVN();
  const ins = await db.prepare(
    `INSERT INTO eo_yeu_cau (eo_id, loai, item_ids, du_lieu, ly_do_ma, ly_do, hinh_anh, nguoi_tao, tao_luc, nguoi_duyet)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
  ).bind(eo.id, loai, JSON.stringify(itemIds), JSON.stringify(duLieu), lyDoMa, lyDo, anh.length ? JSON.stringify(anh) : null, u.email, now, nguoiDuyet).first<{ id: number }>();
  const id = ins!.id, ma = `YC-${String(id).padStart(5, "0")}`;
  const ten = eo.approval_code || eo.eo_code;
  const noiDung = `${ma} · ${TEN_LOAI[loai]} · ${ten} chờ bạn duyệt — ${lyDoMa}`;
  const stmts = [
    db.prepare("UPDATE eo_yeu_cau SET ma = ? WHERE id = ?").bind(ma, id),
    eventStmt(db, { entity_type: "eo", entity_id: eo.id, eo_id: eo.id, event_type: "YEU_CAU_TAO", user_email: u.email, at: now,
      after: { ma, loai, item_ids: itemIds, ...duLieu }, metadata: { ly_do_ma: lyDoMa, ly_do: lyDo, so_anh: anh.length, nguoi_duyet: nguoiDuyet, tu_duyet: tuDuyet } }),
  ];
  if (nguoiDuyet && !tuDuyet) stmts.push(notifyStmt(db, { email: nguoiDuyet, loai: "YEU_CAU", noi_dung: noiDung, eo_id: eo.id, at: now }));
  await db.batch(stmts);
  if (tuDuyet) {
    const kq = await duyetVaApDung(c, (await layPhieu(db, id))!, u, "Tự duyệt — người gửi là người duyệt mua của PO");
    return c.json({ ok: true, id, ma, nguoi_duyet: nguoiDuyet, tu_duyet: true, ...(kq.ok ? {} : { loi_ap_dung: kq.loi ?? kq.error }) });
  }
  if (nguoiDuyet) c.executionCtx.waitUntil(sendPushToUser(c.env, nguoiDuyet, { title: `Phiếu ${TEN_LOAI[loai].toLowerCase()} chờ bạn duyệt`, body: noiDung, url: `/eo/${eo.id}` }).catch(() => {}));
  await bumpVersions(db, ["eo"]);
  return c.json({ ok: true, id, ma, nguoi_duyet: nguoiDuyet });
});

async function layPhieu(db: D1Database, id: number) {
  return db.prepare(`${SELECT} WHERE y.id = ?`).bind(id).first<any>();
}

// ------------------------------------------------------------------ POST /:id/duyet { y_kien? } - duyet + tu ap dung
app.post("/:id/duyet", async (c) => {
  const u = c.get("user");
  const y = await layPhieu(c.env.DB, Number(c.req.param("id")));
  if (!y) return c.json({ error: "NOT_FOUND" }, 404);
  if (!duocDuyet(u, y)) return c.json({ error: "ONLY_APPROVER" }, 403);
  const b = (await c.req.json().catch(() => ({}))) as { y_kien?: string };
  const kq = await duyetVaApDung(c, y, u, String(b.y_kien ?? "").trim() || null);
  return kq.ok ? c.json({ ok: true }) : c.json(kq, 409);
});

/** Duyet phieu + ap dung thay doi (dung chung: nut Duyet va tu duyet luc gui khi nguoi gui = nguoi duyet PO). */
async function duyetVaApDung(c: any, y: any, u: AppUser, yKien: string | null): Promise<{ ok: boolean; error?: string; loi?: string }> {
  const db: D1Database = c.env.DB;
  const id: number = y.id;
  const tu = y.nguoi_tao.toLowerCase() === u.email.toLowerCase();
  const now = nowVN();
  // giu cho: chi 1 lan duyet thang (chong bam dup / 2 nguoi cung duyet)
  const claim = await db.prepare("UPDATE eo_yeu_cau SET trang_thai = 'DA_DUYET', xu_ly_boi = ?, xu_ly_luc = ?, y_kien = ? WHERE id = ? AND trang_thai = 'CHO_DUYET'")
    .bind(u.email, now, yKien, id).run();
  if (!claim.meta.changes) return { ok: false, error: "DA_XU_LY" };
  const ids: number[] = JSON.parse(y.item_ids || "[]");
  const dl = JSON.parse(y.du_lieu || "{}");
  const meta = { yeu_cau: y.ma, duyet_boi: u.email };
  const lyDo = `${y.ly_do_ma} — ${y.ly_do} (phiếu ${y.ma})`;
  let ap: ApDung = { stmts: [], recompute: false };
  const dongRow = async (itemId: number) => db.prepare(
    "SELECT i.*, e.trang_thai eo_status FROM eo_item i JOIN eo e ON e.id = i.eo_id WHERE i.id = ? AND i.eo_id = ?",
  ).bind(itemId, y.eo_id).first<any>();
  if (y.loai === "HUY_PO") {
    const eo = await db.prepare("SELECT id, trang_thai, approval_code FROM eo WHERE id = ?").bind(y.eo_id).first<any>();
    ap = apHuyEo(db, eo, u.email, lyDo, now, meta);
  } else if (y.loai === "HUY_DONG") {
    for (const itemId of ids) {
      const r = await dongRow(itemId);
      if (!r) { ap = { stmts: [], recompute: false, loi: "DONG_KHONG_HOP_LE" }; break; }
      const x = apHuyDong(db, r, u.email, lyDo, now, meta);
      if (x.loi === "ALREADY_CANCELLED") continue; // dong da huy trong luc cho -> bo qua dong do
      if (x.loi) { ap = x; break; }
      ap.stmts.push(...x.stmts); ap.recompute = ap.recompute || x.recompute;
    }
  } else if (y.loai === "DOI_MA") {
    const r = await dongRow(ids[0]);
    ap = r ? await apDoiMa(db, r, String(dl.ma_moi ?? ""), dl.ten_moi ?? undefined, lyDo, u.email, now, meta) : { stmts: [], recompute: false, loi: "DONG_KHONG_HOP_LE" };
  } else if (y.loai === "DOI_SL") {
    const r = await dongRow(ids[0]);
    ap = r ? await apGiamSl(db, r, Number(dl.sl_moi), lyDo, u.email, now, meta) : { stmts: [], recompute: false, loi: "DONG_KHONG_HOP_LE" };
  }
  const ten = y.approval_code || y.eo_code;
  if (ap.loi) {
    // khong ap dung duoc (dong da doi trong luc cho...) -> phieu LOI_AP_DUNG, bao nguoi gui gui lai
    await db.batch([
      db.prepare("UPDATE eo_yeu_cau SET trang_thai = 'LOI_AP_DUNG', loi_ap_dung = ? WHERE id = ?").bind(ap.loi, id),
      eventStmt(db, { entity_type: "eo", entity_id: y.eo_id, eo_id: y.eo_id, event_type: "YEU_CAU_LOI_AP_DUNG", user_email: u.email, at: now, metadata: { ma: y.ma, loi: ap.loi } }),
      notifyStmt(db, { email: y.nguoi_tao, loai: "YEU_CAU", noi_dung: `${y.ma} · ${ten}: đã duyệt nhưng không áp dụng được (${ap.loi}) — kiểm tra lại dòng và gửi phiếu mới`, eo_id: y.eo_id, at: now }),
    ]);
    await bumpVersions(db, ["eo"]);
    return { ok: false, error: "KHONG_AP_DUNG_DUOC", loi: ap.loi };
  }
  await db.batch([
    ...ap.stmts,
    eventStmt(db, { entity_type: "eo", entity_id: y.eo_id, eo_id: y.eo_id, event_type: "YEU_CAU_DUYET", user_email: u.email, at: now, metadata: { ma: y.ma, loai: y.loai, y_kien: yKien } }),
    ...(tu ? [] : [notifyStmt(db, { email: y.nguoi_tao, loai: "YEU_CAU", noi_dung: `${y.ma} · ${TEN_LOAI[y.loai as Loai]} · ${ten} đã được duyệt và áp dụng`, eo_id: y.eo_id, at: now })]),
  ]);
  if (ap.recompute && y.approval_code) await recomputeMatch(db, [y.approval_code]);
  await bumpVersions(db, ap.recompute ? ["eo", "amis"] : ["eo"]);
  if (!tu) c.executionCtx.waitUntil(sendPushToUser(c.env, y.nguoi_tao, { title: `${y.ma} đã được duyệt`, body: `${TEN_LOAI[y.loai as Loai]} · ${ten} — đã áp dụng`, url: `/eo/${y.eo_id}` }).catch(() => {}));
  return { ok: true };
}


// ------------------------------------------------------------------ POST /:id/tu-choi { y_kien } (bat buoc)
app.post("/:id/tu-choi", async (c) => {
  const db = c.env.DB;
  const u = c.get("user");
  const id = Number(c.req.param("id"));
  const y = await layPhieu(db, id);
  if (!y) return c.json({ error: "NOT_FOUND" }, 404);
  if (!duocDuyet(u, y)) return c.json({ error: "ONLY_APPROVER" }, 403);
  const b = (await c.req.json().catch(() => ({}))) as { y_kien?: string };
  const yKien = String(b.y_kien ?? "").trim();
  if (!yKien) return c.json({ error: "Y_KIEN_REQUIRED" }, 400);
  const now = nowVN();
  const claim = await db.prepare("UPDATE eo_yeu_cau SET trang_thai = 'TU_CHOI', xu_ly_boi = ?, xu_ly_luc = ?, y_kien = ? WHERE id = ? AND trang_thai = 'CHO_DUYET'")
    .bind(u.email, now, yKien, id).run();
  if (!claim.meta.changes) return c.json({ error: "DA_XU_LY" }, 409);
  const ten = y.approval_code || y.eo_code;
  await db.batch([
    eventStmt(db, { entity_type: "eo", entity_id: y.eo_id, eo_id: y.eo_id, event_type: "YEU_CAU_TU_CHOI", user_email: u.email, at: now, metadata: { ma: y.ma, loai: y.loai, y_kien: yKien } }),
    notifyStmt(db, { email: y.nguoi_tao, loai: "YEU_CAU", noi_dung: `${y.ma} · ${TEN_LOAI[y.loai as Loai]} · ${ten} bị từ chối: ${yKien}`, eo_id: y.eo_id, at: now }),
  ]);
  await bumpVersions(db, ["eo"]);
  c.executionCtx.waitUntil(sendPushToUser(c.env, y.nguoi_tao, { title: `${y.ma} bị từ chối`, body: yKien, url: `/eo/${y.eo_id}` }).catch(() => {}));
  return c.json({ ok: true });
});

// ------------------------------------------------------------------ POST /:id/rut - nguoi gui rut khi con cho
app.post("/:id/rut", async (c) => {
  const db = c.env.DB;
  const u = c.get("user");
  const id = Number(c.req.param("id"));
  const y = await layPhieu(db, id);
  if (!y) return c.json({ error: "NOT_FOUND" }, 404);
  if (y.nguoi_tao.toLowerCase() !== u.email.toLowerCase() && !laAdmin(u)) return c.json({ error: "FORBIDDEN" }, 403);
  const now = nowVN();
  const claim = await db.prepare("UPDATE eo_yeu_cau SET trang_thai = 'DA_RUT', xu_ly_boi = ?, xu_ly_luc = ? WHERE id = ? AND trang_thai = 'CHO_DUYET'").bind(u.email, now, id).run();
  if (!claim.meta.changes) return c.json({ error: "DA_XU_LY" }, 409);
  await db.batch([eventStmt(db, { entity_type: "eo", entity_id: y.eo_id, eo_id: y.eo_id, event_type: "YEU_CAU_RUT", user_email: u.email, at: now, metadata: { ma: y.ma, loai: y.loai } })]);
  await bumpVersions(db, ["eo"]);
  return c.json({ ok: true });
});

export default app;
