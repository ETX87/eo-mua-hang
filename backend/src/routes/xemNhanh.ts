import { layGiaiDoan } from "../lib/giaiDoan";
import { Hono } from "hono";
import { layBangMaLoi, ganMaLoi, benLoi } from "../lib/maLoi";
import { LOI_TINH_TU } from "./loiPo";
import type { Env, AppVariables } from "../types";
import { cachedReport } from "../lib/reportCache";
import { computeTienDo01, TRANG_THAI_DONG } from "./reports";
import { layDongTheoDoi } from "../lib/theoDoi";
import { nowVN } from "../lib/vnTime";
import { dongCacheTheo } from "../lib/dongCache";
import { CHO_DUYET_SAU_BH_SQL } from "../lib/choDuyetSauBh";

/**
 * /api/xem - du lieu cho 2 popup xem nhanh (FE components/quickview):
 *   GET /eo/:id/bo-sung  - phan BO SUNG cho popup EO (phan goc lay tu GET /api/eo/:id): theo doi tung dong, loi,
 *                          giai trinh, push, mail theodoimuahang, phieu nhap AMIS (khop + co ma EO nhung khong khop dong),
 *                          canh bao tong hop.
 *   GET /linh-kien?ma=   - moi thong tin theo MA LINH KIEN: cac dong EO (ca ma goc khi da thay ma), phieu nhap AMIS,
 *                          log sua / ke hoach / thay ma / loi giai trinh, chi so tong hop.
 */
const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

type CanhBao = { muc: "danger" | "warn" | "info"; text: string; /** v0.147: "CEO" = canh bao dong cap CEO (FE bam = loc dong CEO) */ loai?: "CEO" };
const ngayGiua = (a: string, b: string) => Math.floor((Date.parse(b.replace(" ", "T") + "Z") - Date.parse(a.replace(" ", "T") + "Z")) / 86400_000);

app.get("/eo/:id/bo-sung", async (c) => {
  const id = Number(c.req.param("id"));
  const db = c.env.DB;
  const eo = await db.prepare("SELECT id, trang_thai, approval_code, current_submission_id FROM eo WHERE id = ?").bind(id)
    .first<{ id: number; trang_thai: string; approval_code: string | null; current_submission_id: number | null }>();
  if (!eo) return c.json({ error: "NOT_FOUND" }, 404);

  const [loi, gt, push, mail, nhap, khongKhop, choDuyet, postIssue, traVe] = await Promise.all([
    db.prepare("SELECT l.*, i.supplier doi_tac, i.part_code, e.created_by nguoi_dat FROM tl_loi l JOIN eo_item i ON i.id = l.eo_item_id JOIN eo e ON e.id = l.eo_id WHERE l.eo_id = ? ORDER BY COALESCE(l.han, l.created_at) DESC").bind(id).all<any>(),
    db.prepare("SELECT * FROM tl_giai_trinh WHERE eo_id = ? ORDER BY id DESC").bind(id).all<any>(),
    db.prepare(
      `SELECT p.*, GROUP_CONCAT(pi.eo_item_id) item_ids FROM tl_push p JOIN tl_push_item pi ON pi.push_id = p.id
       JOIN eo_item i ON i.id = pi.eo_item_id WHERE i.eo_id = ? GROUP BY p.id ORDER BY p.id DESC`,
    ).bind(id).all<any>(),
    // 1 THU = 1 dong ket qua (app doc mail luu 1 ban ghi / dong linh kien): gom trong SQL, item_ids = cac dong CUA EO NAY nhan thu.
    // UNION thay OR (de dung chi muc eo_item_id / ma_push), khong lay payload (nang, popup EO khong dung).
    db.prepare(
      `WITH dong AS (SELECT id FROM eo_item WHERE eo_id = ?1),
       m AS (
         SELECT id, ma_push, eo_item_id, huong, doi_tac, tu, den, tieu_de, tom_tat, thoi_gian, synced_at FROM tl_mail WHERE eo_item_id IN (SELECT id FROM dong)
         UNION
         SELECT id, ma_push, eo_item_id, huong, doi_tac, tu, den, tieu_de, tom_tat, thoi_gian, synced_at FROM tl_mail
         WHERE ma_push IN (SELECT p.ma_push FROM tl_push p JOIN tl_push_item pi ON pi.push_id = p.id WHERE pi.eo_item_id IN (SELECT id FROM dong)))
       SELECT MIN(id) id, huong, MAX(ma_push) ma_push, MAX(doi_tac) doi_tac, MAX(tu) tu, MAX(den) den, tieu_de, MAX(tom_tat) tom_tat,
              thoi_gian, MAX(synced_at) synced_at, COUNT(*) so_ban,
              GROUP_CONCAT(CASE WHEN eo_item_id IN (SELECT id FROM dong) THEN eo_item_id END) item_ids
       FROM m GROUP BY huong, tieu_de, thoi_gian ORDER BY thoi_gian DESC LIMIT 200`,
    ).bind(id).all<any>(),
    db.prepare(
      `SELECT r.id, r.matched_eo_item_id, r.doc_no, r.doc_date, r.warehouse_name, r.part_code, r.qty_in
       FROM amis_receipt r WHERE r.match_status = 'MATCHED_EO' AND r.matched_eo_item_id IN (SELECT id FROM eo_item WHERE eo_id = ?)
       ORDER BY r.doc_date DESC, r.id DESC`,
    ).bind(id).all<any>(),
    eo.approval_code
      ? db.prepare(
          `SELECT id, doc_no, doc_date, warehouse_name, part_code, part_name, qty_in FROM amis_receipt
           WHERE approval_code_raw = ? AND match_status = 'CODE_ONLY_NO_LINE' AND voided_at IS NULL ORDER BY doc_date DESC`,
        ).bind(eo.approval_code).all<any>()
      : Promise.resolve({ results: [] as any[] }),
    db.prepare(
      `SELECT a.approver_email, a.step_type, a.assigned_at FROM eo_approval a
       WHERE a.submission_id = ? AND a.status = 'PENDING'`,
    ).bind(eo.current_submission_id ?? -1).all<any>(),
    db.prepare(`SELECT COUNT(*) n FROM eo_item i WHERE i.eo_id = ? AND ${CHO_DUYET_SAU_BH_SQL("i")}`).bind(id).first<{ n: number }>(),
    db.prepare("SELECT status, note FROM eo_submission WHERE eo_id = ? ORDER BY version DESC LIMIT 1").bind(id).first<{ status: string; note: string | null }>(),
  ]);
  // v0.165 (chu he thong 30/11 "tach ke hoach va hang ve"): tab Hang ve = MOI phieu AMIS lien quan PO (khop dong + mang ma PO nhung khong khop
  // + da huy dong bo), dropdown ke hoach o tab Linh kien can ca dot ke hoach DA HUY (xoa mem) -> 2 truy van rieng
  const [amisAll, khHuy] = await Promise.all([
    db.prepare(
      `SELECT r.id, r.matched_eo_item_id, r.match_status, r.doc_no, r.doc_date, r.posting_date, r.warehouse_name, r.part_code, r.part_name, r.qty_in,
              r.description, r.approval_code_raw, r.created_at, r.voided_at, r.void_reason
       FROM amis_receipt r WHERE r.matched_eo_item_id IN (SELECT id FROM eo_item WHERE eo_id = ?1)
       UNION
       SELECT r.id, r.matched_eo_item_id, r.match_status, r.doc_no, r.doc_date, r.posting_date, r.warehouse_name, r.part_code, r.part_name, r.qty_in,
              r.description, r.approval_code_raw, r.created_at, r.voided_at, r.void_reason
       FROM amis_receipt r WHERE ?2 IS NOT NULL AND r.approval_code_raw = ?2
       ORDER BY doc_date DESC, id DESC LIMIT 2000`,
    ).bind(id, eo.approval_code).all<any>(),
    db.prepare(
      `SELECT p.* FROM item_plan p JOIN eo_item i ON i.id = p.eo_item_id WHERE i.eo_id = ? AND p.deleted_at IS NOT NULL ORDER BY p.eo_item_id, p.planned_date`,
    ).bind(id).all<any>(),
  ]);

  // theo doi tung dong (chi EO da ban hanh; dong dat truoc moc bo qua se khong co)
  // 2026-11-08 (#25/#27): doc cache theo dong (lib/dongCache) cua dung PO nay thay vi giai nen blob theo doi toan he thong
  const td: any[] = eo.trang_thai === "ISSUED" ? (await dongCacheTheo(c.env, "eo_id = ?1", id, (r) => r.eo_id === id)).filter((r) => r.theo_doi)
    .map((r) => ({ ...r, co_ngay_du_kien: !!r.ngay_du_kien_gan_nhat })) : [];

  const cb: CanhBao[] = [];
  const now = nowVN();
  if (eo.trang_thai === "DRAFT" && traVe && ["REQUEST_UPDATE", "SUPERSEDED", "REJECTED"].includes(traVe.status)) {
    cb.push({ muc: "warn", text: traVe.status === "REQUEST_UPDATE" ? "EO bị yêu cầu cập nhật — sửa và gửi trình lại" : "EO đã rút về nháp — cần gửi trình lại" });
  }
  for (const a of choDuyet.results) {
    const d = ngayGiua(a.assigned_at, now);
    cb.push({ muc: d >= 2 ? "warn" : "info", text: `Chờ ${a.step_type === "FINAL" ? "duyệt mua" : "thẩm định"}: ${a.approver_email} (${d > 0 ? `${d} ngày` : "hôm nay"})` });
  }
  if (postIssue?.n) cb.push({ muc: "warn", text: `${postIssue.n} dòng thêm sau ban hành đang chờ người duyệt mua duyệt` });
  const dem = (f: (r: any) => boolean) => td.filter(f).length;
  const tre = dem((r) => r.ap_dung && r.tinh_trang === "TRE_NDK");
  const cho = dem((r) => r.ap_dung && r.tinh_trang === "CHO_NDK");
  const qua = dem((r) => r.ap_dung && r.tinh_trang === "QUA_HAN_NDK");
  const loiCho = loi.results.filter((l) => l.trang_thai === "CHO_GIAI_TRINH").length;
  const ceo = td.filter((r) => r.ceo_ly_do.length > 0);
  if (tre) cb.push({ muc: "danger", text: `${tre} dòng quá hạn (8h/16h LV) chưa có ngày dự kiến` });
  if (cho) cb.push({ muc: "warn", text: `${cho} dòng cần nhập ngày dự kiến (trong 8h/16h làm việc)` });
  if (qua) cb.push({ muc: "danger", text: `${qua} dòng đã quá ngày dự kiến — phải nhập ngày mới` });
  if (loiCho) cb.push({ muc: "danger", text: `${loiCho} lỗi cần giải trình (còn hạn — quá hạn sẽ thành vi phạm)` });
  // v0.111 (chu he thong 2026-11-23 "dien giai nay dang qua roi"): TOM TAT theo 3 tieu chi CEO (so dong + muc te nhat), khong liet ke ly do tung dong.
  if (ceo.length) {
    const theo = (ma: string) => ceo.filter((r) => (r.ceo_chi_tiet ?? []).some((c: any) => c.ma === ma));
    const so = (s: string) => Number(String(s).match(/\d+/)?.[0] ?? 0);
    const xa = theo("XA"), lui = theo("LUI"), nhieuLoi = theo("LOI");
    const phan = [
      xa.length ? `${xa.length} dòng ngày dự kiến cách ngày đặt ≥ 30 ngày (xa nhất ${Math.max(...xa.map((r) => so(r.ceo_chi_tiet.find((c: any) => c.ma === "XA")!.gia_tri)))} ngày)` : "",
      lui.length ? `${lui.length} dòng lùi ngày dự kiến ≥ 3 lần (nhiều nhất ${Math.max(...lui.map((r) => r.so_lan_lui))} lần)` : "",
      nhieuLoi.length ? `${nhieuLoi.length} dòng có ≥ 3 lỗi (nhiều nhất ${Math.max(...nhieuLoi.map((r) => r.so_loi))} lỗi)` : "",
    ].filter(Boolean);
    cb.push({ muc: "danger", text: `${ceo.length} dòng cấp CEO (hệ thống tự tính): ${phan.join(" · ")}. Bấm để lọc các dòng cấp CEO (cột "CEO" ghi lý do từng dòng).`, loai: "CEO" });
  }
  if (khongKhop.results.length) cb.push({ muc: "warn", text: `${khongKhop.results.length} phiếu nhập AMIS mang mã ${eo.approval_code} nhưng không khớp dòng nào (kho / mã hàng lệch)` });
  const chuaKh = dem((r) => !r.ap_dung && r.tinh_trang !== "DONG" && !r.co_ngay_du_kien);
  if (chuaKh) cb.push({ muc: "info", text: `${chuaKh} dòng đang mở chưa có kế hoạch hàng về` });

  const bang = await layBangMaLoi(db);
  const gtBy = new Map((gt.results as any[]).map((g) => [g.id, g]));
  return c.json({
    // v0.143 (gop popup PO cua man Loi theo PO vao popup PO cu): moi loi kem ben chiu (benLoi - cung luat moi man), nguoi loi (ai_email, mac dinh nguoi dat)
    // va "tinh" = co tinh o thong ke loi (moc >= LOI_TINH_TU 20/11/2026, khong phai vi pham cu AUTO:CU) - o so / cot "Loi gi" / "Ai loi" popup dung co nay
    theo_doi: td, loi: ganMaLoi(bang, loi.results, (l: any) => l.doi_tac).map((l: any) => {
      const g = l.giai_trinh_id ? gtBy.get(l.giai_trinh_id) : null;
      return { ...l, ben: benLoi({ quy_tac: l.quy_tac, ai_ma: l.ai_ma, giai_trinh_id: l.giai_trinh_id, gt_pham_vi: g?.pham_vi ?? null }), nguoi_vp: l.ai_email || l.nguoi_dat || null,
        tinh: g?.nhom !== "AUTO:CU" && String(l.han ?? l.created_at) >= LOI_TINH_TU };
    }), giai_trinh: gt.results, push: push.results, mail: mail.results,
    phieu_nhap: nhap.results, phieu_khong_khop: khongKhop.results, cho_duyet: choDuyet.results, canh_bao: cb,
    phieu_amis: amisAll.results, ke_hoach_huy: khHuy.results,
  });
});

app.get("/linh-kien", async (c) => {
  const ma = (c.req.query("ma") ?? "").trim();
  if (!ma) return c.json({ error: "MISSING_MA" }, 400);
  const db = c.env.DB;
  const up = ma.toUpperCase();
  // 2026-11-08 (#27): dong cua MA nay tu cache theo dong (da gop bao cao 0.1 + theo doi + giai doan) - khong giai nen blob 0.1 / theo doi / giai doan
  const dong: any[] = (await dongCacheTheo(c.env, "ma_lk = ?1 OR ma_goc = ?1", up, (r) => String(r.part_code ?? "").toUpperCase() === up || String(r.part_code_goc ?? "").toUpperCase() === up)).sort((a, b) => String(b.ngay_tao).localeCompare(String(a.ngay_tao)));
  const ids = JSON.stringify(dong.map((r) => r.item_id));
  const [nhap, log, loi, gia] = await Promise.all([
    db.prepare(
      `SELECT r.id, r.doc_no, r.doc_date, r.warehouse_name, r.part_name, r.qty_in, r.approval_code_raw, r.match_status, r.voided_at,
              e.id eo_id, e.eo_code, e.approval_code
       FROM amis_receipt r LEFT JOIN eo_item i ON i.id = r.matched_eo_item_id LEFT JOIN eo e ON e.id = i.eo_id
       WHERE UPPER(r.part_code) = ? ORDER BY r.doc_date DESC, r.id DESC LIMIT 500`,
    ).bind(up).all<any>(),
    db.prepare(
      `SELECT l.id, l.entity_id, l.eo_id, l.event_type, l.before_json, l.after_json, l.metadata_json, l.user_email, l.created_at, e.eo_code, e.approval_code
       FROM event_log l LEFT JOIN eo e ON e.id = l.eo_id
       WHERE (l.entity_type = 'eo_item' AND l.entity_id IN (SELECT value FROM json_each(?)))
          OR (l.event_type IN ('ADD_PLAN','UPDATE_PLAN','DELETE_PLAN') AND CAST(json_extract(l.metadata_json,'$.eo_item_id') AS INTEGER) IN (SELECT value FROM json_each(?)))
       ORDER BY l.created_at DESC, l.id DESC LIMIT 400`,
    ).bind(ids, ids).all<any>(),
    db.prepare("SELECT l.*, e.eo_code, e.approval_code FROM tl_loi l JOIN eo e ON e.id = l.eo_id WHERE l.eo_item_id IN (SELECT value FROM json_each(?)) ORDER BY l.id DESC").bind(ids).all<any>(),
    db.prepare("SELECT don_gia_du_kien g, created_at FROM eo_item WHERE id IN (SELECT value FROM json_each(?)) AND don_gia_du_kien IS NOT NULL ORDER BY created_at DESC LIMIT 1").bind(ids).first<any>(),
  ]);
  const td = dong.filter((r) => r.theo_doi).map((r) => ({ ...r, co_ngay_du_kien: !!r.ngay_du_kien_gan_nhat }));
  // giai doan tung dong (da gop trong cache theo dong) -> tien trinh thu gon o tab lich su dat hang
  const giaiDoan = Object.fromEntries(dong.map((r) => [r.item_id, r.gd_hien_tai ? { item_id: r.item_id, gd_hien_tai: r.gd_hien_tai,
    gd_hien_tai_ten: r.gd_hien_tai_ten, gd_gio: r.gd_gio, gd_tre: r.gd_tre, gd_moc: r.gd_moc, gd_gio_tung: r.gd_gio_tung, gd_tre_tung: r.gd_tre_tung } : null]));
  const mo = dong.filter((r) => !TRANG_THAI_DONG.includes(r.trang_thai_don_hang) && r.trang_thai_eo === "ISSUED");
  const xong = dong.filter((r) => ["Kết thúc", "Kết thúc sớm"].includes(r.trang_thai_don_hang) && r.thoi_gian_xu_ly_ngay != null);
  const tenMoiNhat = dong.find((r) => r.part_name)?.part_name ?? nhap.results.find((r) => r.part_name)?.part_name ?? "";
  const thayMa = [...new Set(dong.filter((r) => r.part_code_goc).map((r) => `${r.part_code_goc} → ${r.part_code}`))];
  return c.json({
    ma, ten: tenMoiNhat, thay_ma: thayMa, giai_doan: giaiDoan,
    tong: {
      so_eo: new Set(dong.map((r) => r.eo_id)).size, so_dong: dong.length,
      sl_dat: dong.filter((r) => r.trang_thai_eo === "ISSUED").reduce((s, r) => s + (r.so_luong_dat || 0), 0),
      sl_ve: dong.reduce((s, r) => s + (r.sl_nhap_amis_dung_eo || 0), 0),
      sl_thieu: mo.reduce((s, r) => s + (r.so_luong_con_thieu || 0), 0),
      dong_mo: mo.length,
      lead_time_tb: xong.length ? Math.round((xong.reduce((s, r) => s + (r.thoi_gian_xu_ly_ngay ?? 0), 0) / xong.length) * 10) / 10 : null,
      ve_gan_nhat: nhap.results.find((r) => !r.voided_at)?.doc_date ?? null,
      doi_tac: [...new Set(dong.map((r) => r.doi_tac).filter(Boolean))],
      don_gia_gan_nhat: gia?.g ?? null,
    },
    dong, theo_doi: td, phieu_nhap: nhap.results, log: log.results, loi: loi.results,
  });
});

export default app;

/**
 * v0.184 TIM NHANH TOAN HE THONG (chu he thong 02/12: "nut tim kiem o goc tren ben phai se ho tro tim kiem nhanh toan he thong va tra ve ket qua
 * nhu ma linh kien, ma PO, ma id.... theo danh sach de nguoi dung chon"). GET /tim-nhanh?q= (>= 2 ky tu) -> nhom ket qua, moi nhom <= 6:
 *   po (ma EO / 3TDO / tieu de / id PO) · lk (ma LK / ma goc / ten) · crm (ID CRM) · dat (ID dat hang / id dong "EOI-n") · ncc (doi tac) · amis (so chung tu).
 * LIKE cua SQLite khong phan biet hoa thuong voi chu ASCII (ma), chua bo dau tieng Viet (ten / tieu de go co dau moi khop).
 */
// v0.207: link ngoai dang /EOI-<id> (hoac ID DAT LK cu, legacy_id dong) -> tim dong + PO de FE mo /eo/<eo_id>?dong=<item_id>
app.get("/dong-po", async (c) => {
  const ma = String(c.req.query("ma") ?? "").trim();
  if (!ma) return c.json({ error: "THIEU_MA" }, 400);
  const so = /^EOI-(\d+)$/i.exec(ma)?.[1];
  const r = so
    ? await c.env.DB.prepare("SELECT id, eo_id FROM eo_item WHERE id = ?").bind(Number(so)).first<{ id: number; eo_id: number }>()
    : await c.env.DB.prepare("SELECT id, eo_id FROM eo_item WHERE legacy_id = ? ORDER BY id DESC LIMIT 1").bind(ma).first<{ id: number; eo_id: number }>();
  if (!r) return c.json({ error: "NOT_FOUND" }, 404);
  return c.json({ item_id: r.id, eo_id: r.eo_id });
});

app.get("/tim-nhanh", async (c) => {
  const q = (c.req.query("q") ?? "").trim().slice(0, 60);
  if (q.length < 2) return c.json({ po: [], lk: [], crm: [], dat: [], ncc: [], amis: [] });
  const db = c.env.DB;
  const like = `%${q.replace(/[%_!]/g, (m) => "!" + m)}%`; // ky tu thoat LIKE = "!"
  const so = /^(?:EOI-|#)?(\d+)$/i.exec(q)?.[1] ?? "";
  const [po, lk, crm, dat, ncc, amis] = await db.batch([
    db.prepare(
      `SELECT id, eo_code, approval_code, tieu_de, trang_thai FROM eo
       WHERE eo_code LIKE ?1 ESCAPE '!' OR approval_code LIKE ?1 ESCAPE '!' OR tieu_de LIKE ?1 ESCAPE '!' OR CAST(id AS TEXT) = ?2
       ORDER BY (UPPER(eo_code) = UPPER(?3) OR UPPER(approval_code) = UPPER(?3) OR CAST(id AS TEXT) = ?2) DESC, created_at DESC LIMIT 6`,
    ).bind(like, so, q),
    db.prepare(
      `SELECT part_code ma, MAX(part_name) ten, COUNT(*) so_dong, COUNT(DISTINCT eo_id) so_po FROM eo_item
       WHERE part_code LIKE ?1 ESCAPE '!' OR part_code_goc LIKE ?1 ESCAPE '!' OR part_name LIKE ?1 ESCAPE '!'
       GROUP BY part_code ORDER BY (UPPER(part_code) = UPPER(?2)) DESC, so_dong DESC LIMIT 6`,
    ).bind(like, q),
    db.prepare(
      `SELECT i.id, i.crm_id ma, i.part_code, i.part_name, e.id eo_id, e.eo_code, e.approval_code FROM eo_item i JOIN eo e ON e.id = i.eo_id
       WHERE i.crm_id LIKE ?1 ESCAPE '!' ORDER BY (UPPER(i.crm_id) = UPPER(?2)) DESC, i.id DESC LIMIT 6`,
    ).bind(like, q),
    db.prepare(
      `SELECT i.id, i.order_id ma, i.part_code, i.part_name, e.id eo_id, e.eo_code, e.approval_code FROM eo_item i JOIN eo e ON e.id = i.eo_id
       WHERE i.order_id LIKE ?1 ESCAPE '!' OR CAST(i.id AS TEXT) = ?2 ORDER BY (UPPER(i.order_id) = UPPER(?3) OR CAST(i.id AS TEXT) = ?2) DESC, i.id DESC LIMIT 6`,
    ).bind(like, so, q),
    db.prepare(
      `SELECT supplier ten, COUNT(DISTINCT eo_id) so_po FROM eo_item WHERE supplier LIKE ?1 ESCAPE '!' AND line_status = 'ACTIVE'
       GROUP BY supplier ORDER BY so_po DESC LIMIT 5`,
    ).bind(like),
    db.prepare(
      `SELECT r.id, r.doc_no, r.doc_date, r.part_code, r.qty_in, r.matched_eo_item_id item_id, r.voided_at FROM amis_receipt r
       WHERE r.doc_no LIKE ?1 ESCAPE '!' ORDER BY (r.voided_at IS NULL) DESC, r.doc_date DESC, r.id DESC LIMIT 5`,
    ).bind(like),
  ]);
  return c.json({ po: po.results, lk: lk.results, crm: crm.results, dat: dat.results, ncc: ncc.results, amis: amis.results });
});
