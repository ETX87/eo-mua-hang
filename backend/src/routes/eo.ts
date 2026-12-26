import { dsThamSo } from "../lib/thamSo";
import { KH_BAO_CAO_SQL, KH_NGAY_SQL, TONG_KH_SQL, tongKeHoach } from "../lib/loaiKeHoach";
import { Hono } from "hono";
import type { Env, AppVariables } from "../types";
import { nowVN } from "../lib/vnTime";
import { bumpVersions } from "../lib/dataVersions";
import { eventStmt } from "../lib/audit";
import { canCreateEo, canManageEo, canSuaThongTinDong } from "../lib/eoAccess";
import { uploadPublicFile } from "../lib/googleDrive";
import { notifyStmt } from "../lib/notify";
import { recomputeMatch } from "../lib/amisMatch";
import { cachedReport } from "../lib/reportCache";
import { layBoChuan, chuanHoaDong } from "../lib/chuanHoa";
import { tomTatTheoPo, IM_LANG_DO, VP_TT_TEN, type DhPo, type GdPo, type VpPo } from "../lib/dieuHanh";
import { CHO_DUYET_SAU_BH_SQL } from "../lib/choDuyetSauBh";
import { dsCaCeoXuLy, gomCaCeo } from "../lib/caCeo";
import { apDoiMa, apHuyDong, apHuyEo, catKeHoach } from "../lib/thayDoiDon";
import { kiemTraPhanQuyen, docVaiTroDuyet } from "../lib/phanQuyenDuyet";
import { layTenNguoiDung } from "../lib/tenNguoiDung";

/** Doi tac / ly do PS khong nam trong danh muc chuan (migration 0020) -> 400 kem gia tri sai de FE bao ro. */
const loiChuan = (loi: { loai: string; gia_tri: string }[]) => ({ error: "GIA_TRI_KHONG_CHUAN", loi });

const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();
const round3 = (n: number) => Math.round(n * 1000) / 1000;
/** So luong hop le: so huu han, >= 0. */
const validQty = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
/** Chi sua dong khi EO dang DRAFT (soan / bi yeu cau cap nhat) hoac ISSUED (sua SL sau ban hanh) - WORKFLOW_SPEC §6, §8. */
const ITEM_EDITABLE_STATES = ["DRAFT", "ISSUED"];

// ------------------------------------------------------------------ Danh sach EO (man Quan ly EO)
// v0.062 (2026-11-07): bang kieu Excel - loc tung cot + sap xep phia SERVER. Toan bo EO (it cot, gom san ma LK / kho / NCC / ly do)
// dung 1 lan vao cache theo version eo/amis; moi request loc / sap / phan trang trong JS (tim KHONG DAU duoc - SQLite LIKE khong bo dau).
// Phan rieng tung nguoi (phieu cho toi duyet) doc truc tiep (chi muc idx_approval_user_pending).
interface DongEo {
  id: number; eo_code: string; approval_code: string | null; tieu_de: string | null; loai_hinh: string | null; phong_ban: string | null;
  trang_thai: string; final_approver_email: string | null; created_by: string; created_at: string; issued_at: string | null;
  so_dong: number; tong_sl: number; so_dong_sau_bh: number; so_dong_cho_duyet: number; sl_ve: number; so_dong_chua_du: number;
  /** DONE (2026-11-08): da ban hanh, co dong song va moi dong song ve >= SL dat (ket thuc som = SL dat ve SL da ve) */
  xong: boolean;
  ma_lk: string | null; lk: string; kho: string[]; ncc: string[]; ly_do: string[];
  /** v0.095 doi tac CUA PO: moi dong hieu luc cung 1 doi tac -> ten; nhieu doi tac -> "Nhiều đối tác"; khong co dong -> null */
  doi_tac_po: string | null;
  /** v0.179 (dot 3 danh sach PO theo demo): tien du kien (dong song) + ngay du kien som nhat cua cac dong con thieu */
  tien_dk: number; ndk_som: string | null;
  /** v0.217: ndk_som dang la ngay tam theo tuan nao (null = ngay thuc te) + so dong con thieu dung ngay tam */
  ndk_som_tam: string | null; so_dong_tam: number;
  /** v0.184 (Excel Don PO - chu he thong 02/12): ID CRM, ID dat hang, ghi chu dong (dong song, khong trung), ghi chu PO, ngay ve gan nhat (AMIS khop) */
  crm: string[]; id_dat: string[]; ghi_chu_dong: string[]; ghi_chu: string | null; ngay_ve_cuoi: string | null;
  /** v0.197 (chu he thong 04/12 "PO chung hien sl da len ke hoach, sl chua len ke hoach, ty le ve theo ke hoach"): SL ke hoach (dong song) + SL ke hoach den han (ngay DK <= hom nay) */
  sl_kh: number; sl_kh_den_han: number;
  /** v0.201 so canh bao "co the sai phan quyen" luc gui trinh (null = PO gui truoc v0.201 / chua gui) */
  so_cb_pq: number | null;
  /** canh bao dieu hanh (lib/dieuHanh, v0.084) - gan luc request, KHONG nam trong cache eo:ds */
  dh?: DhPo | null;
  /** so dong dang o tung giai doan (v0.086, cot Tien trinh) */
  gd?: GdPo | null;
  /** trang thai vi pham theo PO (v0.104, cot "Vi phạm") - null = PO ngoai pham vi theo doi */
  vp?: VpPo | null;
}
const boDau = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[đĐ]/g, "d").toLowerCase();
const tachDs = (s: string | null) => [...new Set(String(s ?? "").split("\u001f").map((x) => x.trim()).filter(Boolean))];

async function dsEo(env: Env): Promise<DongEo[]> {
  const rs = await env.DB.prepare(
    `WITH ve AS (SELECT matched_eo_item_id id, SUM(qty_in) q, MAX(doc_date) d FROM amis_receipt WHERE match_status = 'MATCHED_EO' AND matched_eo_item_id IS NOT NULL GROUP BY matched_eo_item_id),
     kh0 AS (SELECT p.eo_item_id id, p.planned_date d, p.planned_qty q, CASE WHEN p.loai = 'TUAN' THEN COALESCE(p.tuan, '') END tuan, ${KH_NGAY_SQL("p")} la_ngay, ${KH_BAO_CAO_SQL("p")} la_bc FROM item_plan p WHERE p.deleted_at IS NULL),
     kh AS (SELECT id, MAX(CASE WHEN la_ngay THEN d END) d, MAX(CASE WHEN la_ngay AND tuan IS NOT NULL THEN substr(d, 1, 10) || tuan END) tam, SUM(CASE WHEN la_bc THEN q ELSE 0 END) q,
                   SUM(CASE WHEN la_bc AND substr(d, 1, 10) <= date('now', '+7 hours') THEN q ELSE 0 END) qh FROM kh0 GROUP BY id),
     it AS (
       SELECT i.eo_id, COUNT(*) so_dong, COALESCE(SUM(i.current_qty), 0) tong_sl,
              SUM(i.created_after_issue = 1) so_dong_sau_bh, SUM(${CHO_DUYET_SAU_BH_SQL("i")}) so_dong_cho_duyet,
              SUM(CASE WHEN i.line_status = 'ACTIVE' THEN MIN(i.current_qty, COALESCE(ve.q, 0)) ELSE 0 END) sl_ve,
              SUM(CASE WHEN i.line_status = 'ACTIVE' AND i.current_qty > COALESCE(ve.q, 0) THEN 1 ELSE 0 END) so_dong_chua_du,
              SUM(i.line_status = 'ACTIVE') so_dong_song,
              GROUP_CONCAT(CASE WHEN i.line_status = 'ACTIVE' THEN i.part_code END, char(31)) lk_song,
              GROUP_CONCAT(i.part_code || ' ' || COALESCE(i.part_code_goc, '') || ' ' || COALESCE(i.part_name, ''), char(31)) lk,
              GROUP_CONCAT(i.warehouse, char(31)) kho, GROUP_CONCAT(i.supplier, char(31)) ncc, GROUP_CONCAT(i.reason, char(31)) ly_do,
              GROUP_CONCAT(CASE WHEN i.line_status = 'ACTIVE' THEN i.supplier END, char(31)) ncc_song,
              SUM(CASE WHEN i.line_status = 'ACTIVE' THEN COALESCE(i.don_gia_du_kien, 0) * i.current_qty ELSE 0 END) tien_dk,
              MIN(CASE WHEN i.line_status = 'ACTIVE' AND i.current_qty > COALESCE(ve.q, 0) THEN substr(kh.d, 1, 10) || COALESCE(substr(kh.tam, 11), '') END) ndk_som,
              SUM(CASE WHEN i.line_status = 'ACTIVE' AND i.current_qty > COALESCE(ve.q, 0) AND kh.tam IS NOT NULL THEN 1 ELSE 0 END) so_dong_tam,
              GROUP_CONCAT(CASE WHEN i.line_status = 'ACTIVE' THEN i.crm_id END, char(31)) crm,
              GROUP_CONCAT(CASE WHEN i.line_status = 'ACTIVE' THEN i.order_id END, char(31)) id_dat,
              GROUP_CONCAT(CASE WHEN i.line_status = 'ACTIVE' THEN i.ghi_chu END, char(31)) gc_dong,
              MAX(ve.d) ve_cuoi,
              SUM(CASE WHEN i.line_status = 'ACTIVE' THEN COALESCE(kh.q, 0) ELSE 0 END) sl_kh,
              SUM(CASE WHEN i.line_status = 'ACTIVE' THEN COALESCE(kh.qh, 0) ELSE 0 END) sl_kh_den_han
       FROM eo_item i LEFT JOIN ve ON ve.id = i.id LEFT JOIN kh ON kh.id = i.id GROUP BY i.eo_id)
     SELECT e.id, e.eo_code, e.approval_code, e.tieu_de, e.loai_hinh, e.phong_ban, e.trang_thai, e.final_approver_email,
            e.created_by, e.created_at, e.issued_at, e.ghi_chu e_ghi_chu, e.canh_bao_pq, it.*
     FROM eo e LEFT JOIN it ON it.eo_id = e.id ORDER BY e.created_at DESC, e.id DESC`,
  ).all<any>();
  return rs.results.map((r) => {
    const song = tachDs(r.lk_song);
    return {
      id: r.id, eo_code: r.eo_code, approval_code: r.approval_code, tieu_de: r.tieu_de, loai_hinh: r.loai_hinh, phong_ban: r.phong_ban,
      trang_thai: r.trang_thai, final_approver_email: r.final_approver_email, created_by: r.created_by, created_at: r.created_at, issued_at: r.issued_at,
      so_dong: r.so_dong ?? 0, tong_sl: r.tong_sl ?? 0, so_dong_sau_bh: r.so_dong_sau_bh ?? 0, so_dong_cho_duyet: r.so_dong_cho_duyet ?? 0,
      sl_ve: r.sl_ve ?? 0, so_dong_chua_du: r.so_dong_chua_du ?? 0,
      xong: r.trang_thai === "ISSUED" && (r.so_dong_song ?? 0) > 0 && (r.so_dong_chua_du ?? 0) === 0,
      ma_lk: song.length ? song.slice(0, 4).join(", ") : null, lk: tachDs(r.lk).join(" "),
      kho: tachDs(r.kho), ncc: tachDs(r.ncc), ly_do: tachDs(r.ly_do),
      doi_tac_po: ((ds) => (ds.length === 1 ? ds[0] : ds.length > 1 ? "Nhiều đối tác" : null))(tachDs(r.ncc_song).length ? tachDs(r.ncc_song) : tachDs(r.ncc)),
      tien_dk: r.tien_dk ?? 0, ndk_som: r.ndk_som ? String(r.ndk_som).slice(0, 10) : null, ndk_som_tam: String(r.ndk_som ?? "").slice(10) || null, so_dong_tam: r.trang_thai === "ISSUED" ? r.so_dong_tam ?? 0 : 0,
      crm: tachDs(r.crm), id_dat: tachDs(r.id_dat), ghi_chu_dong: tachDs(r.gc_dong), ghi_chu: r.e_ghi_chu ?? null, ngay_ve_cuoi: r.ve_cuoi ?? null,
      sl_kh: r.sl_kh ?? 0, sl_kh_den_han: r.sl_kh_den_han ?? 0,
      so_cb_pq: r.canh_bao_pq ? (() => { try { return (JSON.parse(r.canh_bao_pq) as unknown[]).length; } catch { return null; } })() : null,
    };
  });
}

/** EO con ton = chua ket thuc: khong huy / tu choi, va (chua ban hanh hoac con dong chua ve du). Nhom mac dinh khi vao man. */
const conTon = (r: DongEo) => !["CANCELLED", "REJECTED"].includes(r.trang_thai) && (r.trang_thai !== "ISSUED" || r.so_dong_chua_du > 0);
type NguCanh = { email: string; phieu: Map<number, { id: number; buoc: string }> };
const CHIP_EO: Record<string, (r: DongEo, n: NguCanh) => boolean> = {
  con_ton: (r) => conTon(r),
  cho_toi_duyet: (r, n) => n.phieu.has(r.id) || (r.trang_thai === "ISSUED" && r.final_approver_email === n.email && r.so_dong_cho_duyet > 0),
  nhap_cua_toi: (r, n) => r.trang_thai === "DRAFT" && r.created_by === n.email,
  dang_tham_dinh: (r) => r.trang_thai === "IN_REVIEW",
  cho_duyet_cuoi: (r) => r.trang_thai === "WAITING_FINAL_APPROVAL",
  da_ban_hanh: (r) => r.trang_thai === "ISSUED" && !r.xong,
  done: (r) => r.xong,
  sau_bh_cho: (r) => r.trang_thai === "ISSUED" && r.so_dong_cho_duyet > 0,
  // v0.195 menu Viec toi "Cho duyet them LK": dong them sau ban hanh dang cho CHINH toi (nguoi duyet mua cua PO)
  sau_bh_cho_toi: (r, n) => r.trang_thai === "ISSUED" && r.final_approver_email === n.email && r.so_dong_cho_duyet > 0,
  tu_choi_huy: (r) => ["REJECTED", "CANCELLED"].includes(r.trang_thai),
  // v0.084 (bang dieu hanh): PO co dong DO / im lang >= 7 ngay / co loi cho giai trinh - chi dong trong pham vi theo doi
  po_do: (r) => (r.dh?.do ?? 0) > 0,
  po_im_lang: (r) => (r.dh?.im_lang ?? 0) >= IM_LANG_DO,
  po_loi_cho: (r) => (r.dh?.loi_cho ?? 0) > 0,
  po_ceo: (r) => r.vp?.tt === "CEO",
  // v0.129 menu Don PO: PO co loi CHUA xu ly (can giai trinh / vi pham het han) theo ben chiu - lib/maLoi benLoi
  loi_doi_tac: (r) => (r.vp?.ncc_mo ?? 0) > 0,
  loi_noi_bo: (r) => (r.vp?.nb_mo ?? 0) > 0,
  // v0.169 (chu he thong 30/11 "3 mau"): PO co loi CON HAN giai trinh (cam) / QUA HAN chua chot (do) / DA CHOT tinh vi pham (tim)
  po_cho_gt: (r) => (r.vp?.cho ?? 0) - (r.vp?.qua_han ?? 0) > 0, // v0.170: con han, chua toi moc do
  po_qua_han: (r) => (r.vp?.qua_han ?? 0) > 0, // v0.170: co loi SAP HET HAN (do)
  po_tinh_vp: (r) => (r.vp?.chot ?? 0) > 0,
};
/**
 * Cac MOC TIEN TRINH cua 1 PO (v0.088, loc cot "Tien trinh" - khop FE components/TienTrinhPo): PO chua ban hanh theo trang thai duyet;
 * da ban hanh = MOI moc dang co dong o (G4 gop G5, G7 gop G8) -> loc "Chờ hàng" ra moi PO con dong o G6. Thu tu = MOC_PO (sap theo moc som nhat).
 */
export const MOC_PO = ["G1", "G2", "G3", "G5", "G6", "G8", "XONG", "TU_CHOI", "DA_HUY"];
function mocPo(r: DongEo): string[] {
  if (r.trang_thai === "REJECTED") return ["TU_CHOI"];
  if (r.trang_thai === "CANCELLED") return ["DA_HUY"];
  if (r.trang_thai === "DRAFT") return ["G1"];
  if (r.trang_thai === "IN_REVIEW") return ["G2"];
  if (r.trang_thai === "WAITING_FINAL_APPROVAL") return ["G3"];
  if (r.xong) return ["XONG"];
  const ds = new Set<string>();
  for (const [k, n] of Object.entries(r.gd?.dem ?? {})) {
    if (!n || k === "HUY" || k === "XONG") continue;
    ds.add(k === "G4" ? "G5" : k === "G7" ? "G8" : k);
  }
  return ds.size ? MOC_PO.filter((k) => ds.has(k)) : ["XONG"];
}
const pct = (r: DongEo) => (r.trang_thai === "ISSUED" && r.tong_sl ? Math.round((r.sl_ve / r.tong_sl) * 100) : null);
const tonTt = (r: DongEo) => r.trang_thai === "ISSUED" ? (r.so_dong_chua_du > 0 ? "Còn dòng chưa về đủ" : "Đã về đủ")
  : ["IN_REVIEW", "WAITING_FINAL_APPROVAL"].includes(r.trang_thai) ? "Chờ duyệt" : "";
/** Cot loc / sap cua bang (key khop FE pages/eo/EoListInner): kieu + gia tri tho. */
const COT_EO: Record<string, { kieu: "chu" | "chon" | "ngay" | "so"; gt: (r: DongEo) => unknown; sap?: (r: DongEo) => unknown }> = {
  eo_code: { kieu: "chu", gt: (r) => `${r.eo_code} ${r.approval_code ?? ""}`, sap: (r) => r.eo_code },
  tieu_de: { kieu: "chu", gt: (r) => r.tieu_de },
  loai_hinh: { kieu: "chon", gt: (r) => r.loai_hinh },
  phong_ban: { kieu: "chon", gt: (r) => r.phong_ban },
  ma_lk: { kieu: "chu", gt: (r) => r.lk, sap: (r) => r.ma_lk },
  // v0.132 (chu he thong 27/11/2026): loc theo giai doan o cap PO = giai doan TON LAU NHAT (moc som nhat trong quy trinh, vd 1 don giao bu + 1 don cho duyet
  // -> "cho duyet"); luong Tien trinh van ve moi moc. Loc theo tung dong LK (giai doan rieng tung dong): man Theo LK.
  trang_thai: { kieu: "chon", gt: (r) => mocPo(r)[0], sap: (r) => MOC_PO.indexOf(mocPo(r)[0]) },
  ton: { kieu: "chon", gt: tonTt, sap: (r) => (tonTt(r) === "Còn dòng chưa về đủ" ? r.issued_at : tonTt(r) === "Chờ duyệt" ? r.created_at : null) },
  created_by: { kieu: "chon", gt: (r) => r.created_by },
  created_at: { kieu: "ngay", gt: (r) => r.created_at },
  so_dong: { kieu: "so", gt: (r) => r.so_dong },
  issued: { kieu: "ngay", gt: (r) => r.issued_at },
  pct: { kieu: "so", gt: pct },
  final: { kieu: "chon", gt: (r) => r.final_approver_email },
  doi_tac_po: { kieu: "chon", gt: (r) => r.doi_tac_po },
  // v0.201: phan quyen tham dinh / duyet luc gui trinh
  pq: { kieu: "chon", gt: (r) => (r.so_cb_pq == null ? "Chưa kiểm" : r.so_cb_pq > 0 ? "Có thể sai phân quyền" : "Đúng phân quyền"), sap: (r) => r.so_cb_pq },
  canh_bao: { kieu: "so", gt: (r) => r.dh?.do ?? null, sap: (r) => (r.dh ? r.dh.do * 10000 + r.dh.vang : null) },
  loi_cho: { kieu: "so", gt: (r) => r.dh?.loi_cho ?? null },
  // v0.104: loc theo trang thai vi pham; sap: CEO > cho GT > da xu ly > khong, cung muc thi nhieu vi pham cho / tong truoc
  vi_pham: { kieu: "chon", gt: (r) => (r.vp ? VP_TT_TEN[r.vp.tt] : ""),
    sap: (r) => (r.vp ? ({ CEO: 4, CHO: 3, VI_PHAM: 2, DA_XL: 1, KHONG: 0 }[r.vp.tt] * 1e8 + r.vp.ceo * 1e6 + r.vp.cho * 1e3 + r.vp.vi_pham) : null) },
  thuc: { kieu: "so", gt: (r) => r.dh?.thuc7 ?? null, sap: (r) => (r.dh ? r.dh.thuc7 * 100000 + r.dh.thuc : null) },
  im_lang: { kieu: "so", gt: (r) => r.dh?.im_lang ?? null },
  // v0.129: cot "Lỗi đối tác / nội bộ" - loc theo ben co loi (moi trang thai); sap: so loi chua xu ly roi tong
  ben_loi: { kieu: "chon", gt: (r) => (!r.vp ? [] : [r.vp.ncc ? "Lỗi đối tác" : "", r.vp.nb ? "Lỗi nội bộ" : ""].filter(Boolean).concat(r.vp.ncc || r.vp.nb ? [] : ["Không có lỗi"])),
    sap: (r) => (r.vp ? (r.vp.ncc_mo + r.vp.nb_mo) * 1e4 + r.vp.ncc + r.vp.nb : null) },
};
interface GtLoc { q?: string; chon?: string[]; tu?: string; den?: string; rong?: "trong" | "co" }
function khop(kieu: string, v: unknown, g: GtLoc): boolean {
  // cot ngay / so: "trong" = chi o trong (vd chua co ngay), "co" = chi o co gia tri (+ tu - den neu co) - khop DataTable FE
  if ((kieu === "ngay" || kieu === "so") && g.rong) { const trong = v == null || String(v).trim() === ""; if (g.rong === "trong") return trong; if (trong) return false; }
  if (kieu === "chu") { const h = boDau(v); return boDau(g.q).split(/\s+/).filter(Boolean).every((t) => h.includes(t)); }
  // gia tri mang (vd moc tien trinh: PO co dong o nhieu moc) -> khop khi CO 1 gia tri duoc chon
  if (kieu === "chon") return !g.chon?.length || (Array.isArray(v) ? v : [v]).some((x) => g.chon!.includes(String(x ?? "")));
  if (kieu === "ngay") { const d = String(v ?? "").slice(0, 10); return !!d && (!g.tu || d >= g.tu) && (!g.den || d <= g.den); }
  const n = v == null ? NaN : Number(v);
  return !Number.isNaN(n) && (!g.tu || n >= Number(g.tu)) && (!g.den || n <= Number(g.den));
}
const coLoc = (g?: GtLoc) => !!g && (!!g.q?.trim() || (g.chon?.length ?? 0) > 0 || !!g.tu || !!g.den || !!g.rong);

async function nguCanh(c: any): Promise<NguCanh> {
  const email = c.get("user").email as string;
  const rs = await c.env.DB.prepare(
    `SELECT s.eo_id, a.id, a.step_type FROM eo_approval a JOIN eo_submission s ON s.id = a.submission_id
     WHERE a.approver_email = ? AND a.status = 'PENDING' AND s.status = 'PENDING'`,
  ).bind(email).all();
  return { email, phieu: new Map(rs.results.map((r: any) => [r.eo_id, { id: r.id, buoc: r.step_type }])) };
}

// ------------------------------------------------------------------ GET /dem (so dem tren tung chip)
/** Danh sach EO (cache) + canh bao dieu hanh theo PO (lib/dieuHanh - loi thi bo qua, khong lam hong danh sach). */
async function dsEoDh(env: Env): Promise<DongEo[]> {
  const [ds, dh] = await Promise.all([
    cachedReport(env.DB, "eo:ds-v9", ["eo", "amis"], () => dsEo(env), { dateSensitive: true }), // v7 (v0.201): so_cb_pq · v3 (v0.095): doi_tac_po · v4 (v0.179): tien_dk, ndk_som · v5 (v0.184): crm, id_dat, ghi chu, ngay_ve_cuoi · v6 (v0.197): sl_kh, sl_kh_den_han (doi theo ngay)
    tomTatTheoPo(env).catch((e) => { console.error("dieuHanh", e); return { dh: new Map<number, DhPo>(), gd: new Map<number, GdPo>(), vp: new Map<number, VpPo>() }; }),
  ]);
  return ds.map((r) => ({ ...r, dh: dh.dh.get(r.id) ?? null, gd: dh.gd.get(r.id) ?? null, vp: dh.vp.get(r.id) ?? null }));
}

app.get("/dem", async (c) => {
  const [ds, n] = await Promise.all([dsEoDh(c.env), nguCanh(c)]);
  const out: Record<string, number | Record<string, Record<string, number>>> = { tat_ca: ds.length };
  // v0.129: so PO theo moc tien trinh trong tung nhom (menu cap 2 o sidebar: Don PO > nhom > giai doan)
  const theoMoc: Record<string, Record<string, number>> = { tat_ca: {} };
  // moi PO dem 1 lan, o giai doan ton lau nhat (khop loc cot trang_thai)
  const cong = (k: string, r: DongEo) => { const m = (theoMoc[k] ??= {}); const g = mocPo(r)[0]; m[g] = (m[g] ?? 0) + 1; };
  for (const r of ds) cong("tat_ca", r);
  for (const [k, f] of Object.entries(CHIP_EO)) {
    const ok = ds.filter((r) => f(r, n));
    out[k] = ok.length;
    theoMoc[k] = {};
    for (const r of ok) cong(k, r);
  }
  out.theo_moc = theoMoc;
  // v0.163 (chu he thong 30/11 "Theo LK => LK tồn (x24)"): so dong LK con ton (chua ve du) cua cac PO con ton
  out.lk_ton = ds.filter(conTon).reduce((s, r) => s + (r.so_dong_chua_du ?? 0), 0);
  // v0.174: so phieu yeu cau thay doi don CHO TOI duyet (menu Don PO › Yeu cau thay doi) - khop GET /yeu-cau/dem
  {
    const u = c.get("user");
    const r = await c.env.DB.prepare(
      `SELECT COUNT(*) n FROM eo_yeu_cau WHERE trang_thai = 'CHO_DUYET' AND (${u.vai_tro === "Admin" ? "nguoi_duyet IS NULL OR " : ""}LOWER(nguoi_duyet) = LOWER(?1))`,
    ).bind(u.email).first<{ n: number }>();
    out.yc_cho_toi = r?.n ?? 0;
  }
  // v0.159 (chu he thong 30/11 "hien thi thieu so phieu sau" - menu PO tồn CEO › 201/202/203): so CA dang mo (chua DA_XONG) theo ma CEO,
  // khop tab "Đang xử lý" + loc ?ma= cua man Ca ton CEO (lib/caCeo gomCaCeo). Khoa "ceo_ma:ER.MH-201".
  try {
    const caCeo = gomCaCeo(await dsCaCeoXuLy(c.env)).filter((x) => x.muc !== "DA_XONG");
    const theoMa: Record<string, number> = {};
    for (const x of caCeo) theoMa[x.ma] = (theoMa[x.ma] ?? 0) + 1;
    theoMoc.ceo_ma = theoMa;
    // v0.163 (chu he thong "PO tồn CEO đếm theo PO"): so PO co ca CEO dang mo - khop man PO tồn CEO (truoc: vp.tt === "CEO")
    out.po_ceo = new Set(caCeo.map((x) => x.eo_id)).size;
  } catch (e) { console.error("dem ceo_ma", e); }
  return c.json(out);
});

// ------------------------------------------------------------------ GET / (list)
// ?chip= &q= (tim khong dau: ma EO / 3TDO / tieu de / ma - ten LK) &kho= &doi_tac= &ly_do= (bo loc it dung)
// &loc={"cot":{q|chon|tu|den}} (loc tung cot) &sap=cot:asc|desc &limit &offset
app.get("/", async (c) => {
  const url = new URL(c.req.url);
  const g = (k: string) => (url.searchParams.get(k) ?? "").trim();
  // v0.179: man danh sach PO kieu demo tai DU danh sach 1 lan (loc / sap xep tren may, nhu bang Excel) -> cho toi 5000
  const limit = Math.min(Math.max(1, Number(g("limit") || 50) || 50), 5000);
  const offset = Math.max(0, Number(g("offset") || 0) || 0);
  let loc: Record<string, GtLoc> = {};
  try { loc = JSON.parse(g("loc") || "{}"); } catch { /* bo qua */ }
  const [ds, n] = await Promise.all([dsEoDh(c.env), nguCanh(c)]);

  const chip = CHIP_EO[g("chip")];
  const tu = boDau(g("q")).split(/\s+/).filter(Boolean);
  // nhieu gia tri noi "|" (ChonNhieu FE) - EO co IT NHAT 1 dong khop 1 gia tri duoc chon
  const kho = dsThamSo(g("kho")), doiTac = dsThamSo(g("doi_tac")).map(boDau), lyDo = dsThamSo(g("ly_do")).map(boDau);
  // tap truoc loc cot (dem "x / y", gia tri cho bo loc "chon")
  const goc = ds.filter((r) => (!chip || chip(r, n))
    && (!tu.length || ((h) => tu.every((t) => h.includes(t)))(boDau(`${r.eo_code} ${r.approval_code ?? ""} ${r.tieu_de ?? ""} ${r.lk}`)))
    && (!kho.length || r.kho.some((x) => kho.includes(x)))
    && (!doiTac.length || r.ncc.some((x) => doiTac.includes(boDau(x))))
    && (!lyDo.length || r.ly_do.some((x) => lyDo.includes(boDau(x)))));
  const cotLoc = Object.entries(loc).filter(([k, v]) => COT_EO[k] && coLoc(v));
  let rows = cotLoc.length ? goc.filter((r) => cotLoc.every(([k, v]) => khop(COT_EO[k].kieu, COT_EO[k].gt(r), v))) : goc;
  const [sk, sh] = g("sap").split(":");
  const cs = COT_EO[sk];
  if (cs) {
    const f = cs.sap ?? cs.gt;
    rows = [...rows].sort((a, b) => {
      const x = f(a), y = f(b);
      if (x == null || x === "" || y == null || y === "") return (x == null || x === "" ? 1 : 0) - (y == null || y === "" ? 1 : 0);
      const d = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "vi", { numeric: true });
      return sh === "desc" ? -d : d;
    });
  }
  // gia tri cho bo loc "chon" (tu tap truoc loc cot)
  const tuyChon: Record<string, string[]> = {};
  for (const [k, cot] of Object.entries(COT_EO)) {
    if (cot.kieu !== "chon") continue;
    if (k === "trang_thai") { tuyChon[k] = MOC_PO; continue; } // luon du moi moc, dung thu tu quy trinh
    tuyChon[k] = [...new Set(goc.flatMap((r) => { const v = cot.gt(r); return Array.isArray(v) ? v.map(String) : [String(v ?? "")]; }))].sort((a, b) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b, "vi")));
  }
  // v0.179: ma CEO cua PO (ca dang mo, ma nho nhat) + moc tien trinh cua PO (= cot Tien trinh) cho man danh sach kieu demo
  const ceoMa = new Map<number, string>();
  if (g("ceo") === "1") try {
    for (const x of gomCaCeo(await dsCaCeoXuLy(c.env)).filter((x) => x.muc !== "DA_XONG").sort((a, b) => a.ma.localeCompare(b.ma)))
      if (!ceoMa.has(x.eo_id)) ceoMa.set(x.eo_id, x.ma);
  } catch (e) { console.error("ceo_ma", e); }
  const trang = rows.slice(offset, offset + limit).map(({ lk, ncc: _n, ly_do: _l, ...r }) => {
    const p = n.phieu.get(r.id);
    return { ...r, phieu_cho_toi_id: p?.id ?? null, phieu_cho_toi_buoc: p?.buoc ?? null, moc_po: mocPo(r as DongEo)[0], ceo_ma: ceoMa.get(r.id) ?? null };
  });
  return c.json({ rows: trang, total: rows.length, tong_truoc_loc: goc.length, tuy_chon: tuyChon, limit, offset });
});

// ------------------------------------------------------------------ GET /:id (detail)
app.get("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const eo = await c.env.DB.prepare("SELECT * FROM eo WHERE id = ?").bind(id).first();
  if (!eo) return c.json({ error: "NOT_FOUND" }, 404);

  const [items, subs, apprs, plans, files, comments, events] = await Promise.all([
    c.env.DB.prepare(
      `SELECT i.*,
              CASE WHEN i.line_status = 'CANCELLED_LINE' THEN 0 ELSE
                COALESCE((SELECT SUM(qty_in) FROM amis_receipt r WHERE r.match_status='MATCHED_EO' AND r.matched_eo_item_id = i.id), 0) END da_dat,
              COALESCE(i.don_gia_du_kien, 0) * i.current_qty thanh_tien_du_kien
       FROM eo_item i WHERE i.eo_id = ? ORDER BY i.id`,
    ).bind(id).all(),
    c.env.DB.prepare("SELECT * FROM eo_submission WHERE eo_id = ? ORDER BY version").bind(id).all(),
    c.env.DB.prepare(
      `SELECT a.* FROM eo_approval a JOIN eo_submission s ON s.id = a.submission_id
       WHERE s.eo_id = ? ORDER BY a.submission_id, a.step_no, a.id`,
    ).bind(id).all(),
    c.env.DB.prepare(
      `SELECT p.* FROM item_plan p JOIN eo_item i ON i.id = p.eo_item_id
       WHERE i.eo_id = ? AND p.deleted_at IS NULL ORDER BY p.eo_item_id, p.planned_date`,
    ).bind(id).all(),
    c.env.DB.prepare("SELECT * FROM eo_file WHERE eo_id = ? AND deleted_at IS NULL ORDER BY id").bind(id).all(),
    c.env.DB.prepare("SELECT * FROM eo_comment WHERE eo_id = ? ORDER BY created_at").bind(id).all(),
    c.env.DB.prepare("SELECT * FROM event_log WHERE eo_id = ? ORDER BY created_at, id").bind(id).all(),
  ]);

  const it = items.results as any[];
  const tong = {
    so_dong: it.length,
    tong_sl_dat: round3(it.reduce((s, r) => s + (r.current_qty || 0), 0)),
    sl_da_dat: round3(it.reduce((s, r) => s + (r.da_dat || 0), 0)),
    sl_chua_dat: round3(it.reduce((s, r) => s + Math.max(0, (r.current_qty || 0) - (r.da_dat || 0)), 0)),
    tong_tien_du_kien: round3(it.reduce((s, r) => s + (r.thanh_tien_du_kien || 0), 0)),
  };
  return c.json({
    eo,
    items: it.map((r) => ({ ...r, chua_dat: Math.max(0, (r.current_qty || 0) - (r.da_dat || 0)) })),
    tong,
    submissions: subs.results,
    approvals: apprs.results,
    plans: plans.results,
    files: files.results,
    comments: comments.results,
    events: events.results,
  });
});

// ------------------------------------------------------------------ POST / (create draft)
interface CreateBody {
  tieu_de?: string;
  noi_dung?: string;
  loai_hinh?: string;
  phong_ban?: string;
  final_approver_email: string;
  reviewers?: string[];
  skip_review?: boolean;
  /** 'excel' khi dong linh kien duoc import tu file mau (ghi vao lich su). */
  nguon_dong?: string;
  /** id EO nguon khi tao bang nut "Copy EO" (chi chep thong tin phieu, khong chep dong) - ghi vao lich su. */
  copy_tu_eo_id?: number;
  items: Array<{
    part_code: string; part_name?: string; warehouse: string; supplier?: string;
    current_qty: number; reason?: string; crm_id?: string; order_id?: string; ghi_chu?: string;
    don_gia_du_kien?: number;
  }>;
}

app.post("/", async (c) => {
  const u = c.get("user");
  if (!canCreateEo(u)) return c.json({ error: "FORBIDDEN" }, 403);
  const b = (await c.req.json()) as CreateBody;
  if (!b.items?.length) return c.json({ error: "EO_MUST_HAVE_ITEM" }, 400);
  if (!b.final_approver_email) return c.json({ error: "FINAL_APPROVER_REQUIRED" }, 400);
  if (b.items.some((it) => !it.part_code?.trim() || !it.warehouse || !validQty(it.current_qty))) {
    return c.json({ error: "BAD_ITEM" }, 400);
  }
  { const loi = chuanHoaDong(await layBoChuan(c.env.DB), b.items); if (loi.length) return c.json(loiChuan(loi), 400); }

  const thieuMa = b.items.find((it) => it.reason === "Phát sinh" &&
    !(typeof it.crm_id === "string" && it.crm_id.trim()) &&
    !(typeof it.order_id === "string" && it.order_id.trim()));
  if (thieuMa) return c.json({ error: "PHAT_SINH_MISSING_REFERENCE", part_code: thieuMa.part_code.trim() }, 400);

  const copyTu = Number(b.copy_tu_eo_id) > 0
    ? await c.env.DB.prepare("SELECT id, eo_code, approval_code FROM eo WHERE id = ?").bind(Number(b.copy_tu_eo_id))
        .first<{ id: number; eo_code: string; approval_code: string | null }>()
    : null;

  const now = nowVN();
  const seq = await c.env.DB.prepare(
    "UPDATE id_counters SET gia_tri_hien_tai = gia_tri_hien_tai + 1 WHERE ten_bang = 'eo_code' RETURNING gia_tri_hien_tai",
  ).first<{ gia_tri_hien_tai: number }>();
  // tien to 'MH-' tu 2026-11-04 (truoc do 'EO-' - ma da cap giu nguyen, cung bo dem eo_code)
  const eoCode = `MH-${String(seq?.gia_tri_hien_tai ?? 1).padStart(6, "0")}`;

  const ins = await c.env.DB.prepare(
    `INSERT INTO eo (eo_code, tieu_de, noi_dung, loai_hinh, phong_ban, trang_thai, final_approver_email, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?) RETURNING id`,
  ).bind(eoCode, b.tieu_de ?? "", b.noi_dung ?? "", b.loai_hinh ?? null, b.phong_ban ?? null, b.final_approver_email.trim().toLowerCase(), u.email, now).first<{ id: number }>();
  const eoId = ins!.id;

  const batch = b.items.map((it) =>
    c.env.DB.prepare(
      `INSERT INTO eo_item (eo_id, part_code, part_name, warehouse, supplier, original_qty, current_qty,
        reason, crm_id, order_id, ghi_chu, line_status, don_gia_du_kien, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(eoId, it.part_code.trim(), it.part_name ?? "", it.warehouse, it.supplier ?? null,
      it.current_qty, it.current_qty, it.reason ?? null, it.crm_id ?? null, it.order_id ?? null,
      it.ghi_chu ?? null, it.current_qty === 0 ? "CANCELLED_LINE" : "ACTIVE",
      it.don_gia_du_kien ?? null, u.email, now),
  );
  batch.push(eventStmt(c.env.DB, { entity_type: "eo", entity_id: eoId, eo_id: eoId, event_type: "CREATE_EO", user_email: u.email, at: now, metadata: { eo_code: eoCode, reviewers: b.reviewers ?? [], skip_review: !!b.skip_review, so_dong: b.items.length, nguon_dong: b.nguon_dong ?? null, copy_tu: copyTu ?? null } }));
  await c.env.DB.batch(batch);
  await bumpVersions(c.env.DB, ["eo"]);

  // luu tam reviewer/skip_review vao app_settings-like? -> giu trong 1 dong draft submission chua tao.
  // Reviewer/skip_review truyen lai luc /submit. Tra ve id.
  return c.json({ id: eoId, eo_code: eoCode });
});

// ------------------------------------------------------------------ PATCH /:id (edit draft)
app.patch("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const eo = await c.env.DB.prepare("SELECT * FROM eo WHERE id = ?").bind(id).first<{ id: number; trang_thai: string; created_by: string }>();
  if (!eo) return c.json({ error: "NOT_FOUND" }, 404);
  if (!canManageEo(c.get("user"), eo)) return c.json({ error: "FORBIDDEN" }, 403);
  if (eo.trang_thai !== "DRAFT") return c.json({ error: "ONLY_DRAFT_EDITABLE" }, 409);

  const b = (await c.req.json()) as Record<string, unknown>;
  const fields = ["tieu_de", "noi_dung", "loai_hinh", "phong_ban", "final_approver_email"] as const;
  const sets: string[] = [];
  const vals: unknown[] = [];
  for (const f of fields) if (f in b) { sets.push(`${f} = ?`); vals.push(b[f]); }
  if (!sets.length) return c.json({ error: "NO_FIELDS" }, 400);
  const now = nowVN();
  sets.push("updated_by = ?", "updated_at = ?");
  vals.push(c.get("user").email, now, id);
  await c.env.DB.batch([
    c.env.DB.prepare(`UPDATE eo SET ${sets.join(", ")} WHERE id = ?`).bind(...vals),
    eventStmt(c.env.DB, { entity_type: "eo", entity_id: id, eo_id: id, event_type: "UPDATE_EO", user_email: c.get("user").email, at: now, after: b }),
  ]);
  await bumpVersions(c.env.DB, ["eo"]);
  return c.json({ ok: true });
});

// ------------------------------------------------------------------ POST /:id/items (add item)
app.post("/:id/items", async (c) => {
  const id = Number(c.req.param("id"));
  const eo = await c.env.DB.prepare("SELECT * FROM eo WHERE id = ?").bind(id).first<{ id: number; eo_code: string; approval_code: string | null; trang_thai: string; created_by: string; final_approver_email: string | null }>();
  if (!eo) return c.json({ error: "NOT_FOUND" }, 404);
  if (!canManageEo(c.get("user"), eo)) return c.json({ error: "FORBIDDEN" }, 403);
  if (!["DRAFT", "ISSUED"].includes(eo.trang_thai)) return c.json({ error: "BAD_STATE" }, 409);

  const body = (await c.req.json()) as any;

  // Them nhieu dong 1 lan (import Excel o form Sua EO) - chi khi DRAFT, 1 batch.
  if (Array.isArray(body?.items)) {
    if (eo.trang_thai !== "DRAFT") return c.json({ error: "BULK_ONLY_DRAFT" }, 409);
    const list = body.items as CreateBody["items"];
    if (!list.length || list.length > 2000) return c.json({ error: "BAD_ITEMS" }, 400);
    if (list.some((x) => !x.part_code?.trim() || !x.warehouse || !validQty(x.current_qty))) return c.json({ error: "BAD_ITEM" }, 400);
    { const loi = chuanHoaDong(await layBoChuan(c.env.DB), list); if (loi.length) return c.json(loiChuan(loi), 400); }
    const now = nowVN();
    const email = c.get("user").email;
    const stmts = list.map((x) =>
      c.env.DB.prepare(
        `INSERT INTO eo_item (eo_id, part_code, part_name, warehouse, supplier, original_qty, current_qty,
          reason, crm_id, order_id, ghi_chu, line_status, don_gia_du_kien, created_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(id, x.part_code.trim(), x.part_name ?? "", x.warehouse, x.supplier ?? null, x.current_qty, x.current_qty,
        x.reason ?? null, x.crm_id ?? null, x.order_id ?? null, x.ghi_chu ?? null,
        x.current_qty === 0 ? "CANCELLED_LINE" : "ACTIVE", x.don_gia_du_kien ?? null, email, now),
    );
    stmts.push(eventStmt(c.env.DB, { entity_type: "eo", entity_id: id, eo_id: id, event_type: "IMPORT_ITEMS", user_email: email, at: now,
      after: list.map((x) => ({ part_code: x.part_code.trim(), warehouse: x.warehouse, qty: x.current_qty })), metadata: { so_dong: list.length } }));
    await c.env.DB.batch(stmts);
    await bumpVersions(c.env.DB, ["eo"]);
    return c.json({ ok: true, so_dong: list.length });
  }

  const it = body as {
    part_code: string; part_name?: string; warehouse: string; supplier?: string;
    current_qty: number; reason?: string; crm_id?: string; order_id?: string; ghi_chu?: string;
  };
  if (!it.part_code?.trim() || !it.warehouse) return c.json({ error: "PART_AND_WAREHOUSE_REQUIRED" }, 400);
  if (!validQty(it.current_qty)) return c.json({ error: "BAD_QTY" }, 400);
  { const loi = chuanHoaDong(await layBoChuan(c.env.DB), [it]); if (loi.length) return c.json(loiChuan(loi), 400); }
  const now = nowVN();
  const afterIssue = eo.trang_thai === "ISSUED";
  // nguoi them chinh la nguoi duyet cuoi cua EO -> tu duyet luon (khong can cho chinh minh duyet)
  const tuDuyet = afterIssue && !!eo.final_approver_email && eo.final_approver_email === c.get("user").email;
  const ins = await c.env.DB.prepare(
    `INSERT INTO eo_item (eo_id, part_code, part_name, warehouse, supplier, original_qty, current_qty,
      reason, crm_id, order_id, ghi_chu, line_status, post_issue_status, post_issue_approved_by, post_issue_approved_at,
      created_by, created_at, created_after_issue)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
  ).bind(id, it.part_code.trim(), it.part_name ?? "", it.warehouse, it.supplier ?? null, it.current_qty, it.current_qty,
    it.reason ?? null, it.crm_id ?? null, it.order_id ?? null, it.ghi_chu ?? null,
    it.current_qty === 0 ? "CANCELLED_LINE" : "ACTIVE", afterIssue ? (tuDuyet ? "APPROVED" : "PENDING") : null,
    tuDuyet ? c.get("user").email : null, tuDuyet ? now : null,
    c.get("user").email, now, afterIssue ? 1 : 0).first<{ id: number }>();

  const stmts = [
    eventStmt(c.env.DB, { entity_type: "eo_item", entity_id: ins!.id, eo_id: id, event_type: "ADD_ITEM", user_email: c.get("user").email, at: now, after: it, metadata: { after_issue: afterIssue } }),
  ];
  if (tuDuyet) {
    stmts.push(eventStmt(c.env.DB, { entity_type: "eo_item", entity_id: ins!.id, eo_id: id, event_type: "APPROVE_POST_ISSUE_ITEM", user_email: c.get("user").email, at: now, metadata: { ly_do: "Tự duyệt — người thêm là người duyệt mua của EO" } }));
  }
  if (afterIssue && eo.final_approver_email && eo.final_approver_email !== c.get("user").email) {
    stmts.push(notifyStmt(c.env.DB, { email: eo.final_approver_email, loai: "post_issue_pending", noi_dung: `EO ${eo.eo_code}: dòng ${it.part_code} thêm sau ban hành đang chờ bạn duyệt`, eo_id: id, at: now }));
  }
  await c.env.DB.batch(stmts);
  // dong moi sau ban hanh: AMIS da ve cho (kho; ma hang; 3TDO) nay dang CODE_ONLY_NO_LINE -> khop lai
  if (afterIssue && eo.approval_code) await recomputeMatch(c.env.DB, [eo.approval_code]);
  await bumpVersions(c.env.DB, afterIssue ? ["eo", "amis"] : ["eo"]);
  return c.json({ id: ins!.id, post_issue_status: afterIssue ? (tuDuyet ? "APPROVED" : "PENDING") : null });
});

// catKeHoach: chuyen sang lib/thayDoiDon.ts (v0.174, dung chung voi phieu yeu cau giam SL)

// ------------------------------------------------------------------ PATCH /items/:itemId (qty / fields)
app.patch("/items/:itemId", async (c) => {
  const itemId = Number(c.req.param("itemId"));
  const row = await c.env.DB.prepare(
    `SELECT i.*, e.trang_thai eo_status, e.created_by eo_created_by FROM eo_item i JOIN eo e ON e.id = i.eo_id WHERE i.id = ?`,
  ).bind(itemId).first<any>();
  if (!row) return c.json({ error: "NOT_FOUND" }, 404);
  if (!canManageEo(c.get("user"), { created_by: row.eo_created_by })) return c.json({ error: "FORBIDDEN" }, 403);
  if (!ITEM_EDITABLE_STATES.includes(row.eo_status)) return c.json({ error: "BAD_STATE", trang_thai: row.eo_status }, 409);

  // cat_ke_hoach: SL moi < tong ke hoach -> tu giam / xoa cac dot ke hoach tu dot XA NHAT cho vua SL moi (cung batch, co log)
  const b = (await c.req.json()) as { current_qty?: number; reason?: string; part_name?: string; supplier?: string; ghi_chu?: string; crm_id?: string; order_id?: string; don_gia_du_kien?: number; cat_ke_hoach?: boolean };
  const now = nowVN();
  const stmts: any[] = [];

  if (b.current_qty !== undefined && !validQty(b.current_qty)) return c.json({ error: "BAD_QTY" }, 400);
  if (typeof b.current_qty === "number" && b.current_qty !== row.current_qty) {
    // ly do bat buoc khi EO da ban hanh (EO nhap: form sua EO xoa dong = SL 0 khong kem ly do; hop sua SL o FE tu bat buoc khi SL = 0)
    b.reason = String(b.reason ?? "").trim() || undefined;
    if (row.eo_status === "ISSUED" && !b.reason) return c.json({ error: "REASON_REQUIRED" }, 400);
    // v0.174: GIAM SL dong cua EO da ban hanh -> phieu yeu cau DOI_SL (nguoi duyet mua duyet); Admin van sua truc tiep. Tang SL giu nhu cu.
    if (row.eo_status === "ISSUED" && b.current_qty < row.current_qty && c.get("user").vai_tro !== "Admin") return c.json({ error: "CAN_PHIEU", loai: "DOI_SL" }, 409);
    // rang buoc: current_qty moi >= tong planned_qty song
    const tongKh = await tongKeHoach(c.env.DB, itemId);
    const du = tongKh - b.current_qty;
    if (du > 1e-9 && !b.cat_ke_hoach) return c.json({ error: "QTY_BELOW_PLANNED_SUM", planned_sum: tongKh }, 409);
    if (du > 1e-9) stmts.push(...(await catKeHoach(c.env.DB, itemId, row.eo_id, b.current_qty, c.get("user").email, now, "Giảm SL đặt — tự giảm kế hoạch")));
    const newLine = b.current_qty === 0 ? "CANCELLED_LINE" : "ACTIVE";
    stmts.push(
      c.env.DB.prepare("UPDATE eo_item SET current_qty = ?, line_status = ?, updated_by = ?, updated_at = ? WHERE id = ?")
        .bind(b.current_qty, newLine, c.get("user").email, now, itemId),
      eventStmt(c.env.DB, { entity_type: "eo_item", entity_id: itemId, eo_id: row.eo_id, event_type: b.current_qty === 0 ? "CANCEL_LINE" : "UPDATE_QUANTITY", user_email: c.get("user").email, at: now, before: { qty: row.current_qty }, after: { qty: b.current_qty }, metadata: { reason: b.reason ?? null } }),
    );
  }

  // chi chuan hoa supplier - b.reason o day la ly do doi SL, khong phai ly do PS
  if ("supplier" in b) {
    const x: { supplier?: string | null } = { supplier: b.supplier ?? null };
    const loi = chuanHoaDong(await layBoChuan(c.env.DB), [x]);
    if (loi.length) return c.json(loiChuan(loi), 400);
    (b as any).supplier = x.supplier ?? null;
  }
  const misc = ["part_name", "supplier", "ghi_chu", "crm_id", "order_id", "don_gia_du_kien"] as const;
  const sets: string[] = [];
  const vals: unknown[] = [];
  for (const f of misc) if (f in b) { sets.push(`${f} = ?`); vals.push((b as any)[f]); }
  if (sets.length) {
    sets.push("updated_by = ?", "updated_at = ?");
    vals.push(c.get("user").email, now, itemId);
    stmts.push(
      c.env.DB.prepare(`UPDATE eo_item SET ${sets.join(", ")} WHERE id = ?`).bind(...vals),
      eventStmt(c.env.DB, { entity_type: "eo_item", entity_id: itemId, eo_id: row.eo_id, event_type: "UPDATE_ITEM", user_email: c.get("user").email, at: now, after: b }),
    );
  }
  if (!stmts.length) return c.json({ error: "NO_CHANGE" }, 400);
  await c.env.DB.batch(stmts);
  await bumpVersions(c.env.DB, ["eo"]);
  return c.json({ ok: true });
});

// ------------------------------------------------------------------ POST /kiem-tra-phan-quyen (v0.201)
// Form tao / sua PO goi truc tiep: { loai_hinh, tieu_de, noi_dung, reviewers, final_approver_email } -> yeu cau theo ma tran + canh bao (KHONG chan).
app.post("/kiem-tra-phan-quyen", async (c) => {
  const b = (await c.req.json().catch(() => ({}))) as { loai_hinh?: string; tieu_de?: string; noi_dung?: string; reviewers?: string[]; final_approver_email?: string };
  return c.json(await kiemTraPq(c.env.DB, { loai_hinh: b.loai_hinh, tieu_de: b.tieu_de, noi_dung: b.noi_dung, reviewers: b.reviewers ?? [], final: b.final_approver_email }));
});
async function kiemTraPq(db: D1Database, p: Parameters<typeof kiemTraPhanQuyen>[0]) {
  const [vt, tenMap] = await Promise.all([docVaiTroDuyet(db, [...p.reviewers, p.final ?? ""]), layTenNguoiDung(db)]);
  return kiemTraPhanQuyen(p, vt, (e) => tenMap[e] ?? e);
}

// ------------------------------------------------------------------ POST /:id/submit
app.post("/:id/submit", async (c) => {
  const id = Number(c.req.param("id"));
  const eo = await c.env.DB.prepare("SELECT * FROM eo WHERE id = ?").bind(id).first<any>();
  if (!eo) return c.json({ error: "NOT_FOUND" }, 404);
  if (!canManageEo(c.get("user"), eo)) return c.json({ error: "FORBIDDEN" }, 403);
  if (eo.trang_thai !== "DRAFT") return c.json({ error: "ONLY_DRAFT_SUBMITTABLE" }, 409);

  const nItems = await c.env.DB.prepare("SELECT COUNT(*) n FROM eo_item WHERE eo_id = ?").bind(id).first<{ n: number }>();
  if (!nItems?.n) return c.json({ error: "EO_MUST_HAVE_ITEM" }, 400);
  if (!eo.loai_hinh || !eo.phong_ban || !String(eo.noi_dung ?? "").trim()) {
    return c.json({ error: "MISSING_REQUIRED_FIELDS" }, 400);
  }

  const b = (await c.req.json().catch(() => ({}))) as { reviewers?: string[]; final_approver_email?: string };
  const reviewers = [...new Set((b.reviewers ?? []).map((x) => x.toLowerCase()).filter(Boolean))];
  const finalApprover = (b.final_approver_email ?? eo.final_approver_email)?.toLowerCase();
  if (!finalApprover) return c.json({ error: "FINAL_APPROVER_REQUIRED" }, 400);

  const now = nowVN();
  const prevSub = await c.env.DB.prepare(
    "SELECT * FROM eo_submission WHERE eo_id = ? ORDER BY version DESC LIMIT 1",
  ).bind(id).first<any>();
  const version = (prevSub?.version ?? 0) + 1;
  const skipReview = reviewers.length === 0;
  // v0.201: doi chieu ma tran phan quyen (lib/phanQuyenDuyet) - khong chan, luu canh bao vao PO
  const pq = await kiemTraPq(c.env.DB, { loai_hinh: eo.loai_hinh, tieu_de: eo.tieu_de, noi_dung: eo.noi_dung, reviewers, final: finalApprover });

  const subIns = await c.env.DB.prepare(
    `INSERT INTO eo_submission (eo_id, version, skip_review, status, submitted_by, submitted_at)
     VALUES (?, ?, ?, 'PENDING', ?, ?) RETURNING id`,
  ).bind(id, version, skipReview ? 1 : 0, c.get("user").email, now).first<{ id: number }>();
  const subId = subIns!.id;

  // carry-forward: reviewer da APPROVED o submission truoc va van con trong danh sach
  const carried = new Set<string>();
  if (prevSub) {
    const prevApproved = await c.env.DB.prepare(
      "SELECT approver_email FROM eo_approval WHERE submission_id = ? AND step_type = 'REVIEW' AND status = 'APPROVED'",
    ).bind(prevSub.id).all<{ approver_email: string }>();
    for (const r of prevApproved.results) if (reviewers.includes(r.approver_email)) carried.add(r.approver_email);
  }

  const stmts: any[] = [];
  for (const rv of reviewers) {
    const isCarried = carried.has(rv);
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO eo_approval (submission_id, step_type, step_no, approver_email, status, assigned_at, action_at, carried_from_submission_id)
         VALUES (?, 'REVIEW', 1, ?, ?, ?, ?, ?)`,
      ).bind(subId, rv, isCarried ? "APPROVED" : "PENDING", now, isCarried ? now : null, isCarried ? prevSub.id : null),
    );
  }
  // neu skip review -> tao FINAL luon
  let newStatus = "IN_REVIEW";
  if (skipReview) {
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO eo_approval (submission_id, step_type, step_no, approver_email, status, assigned_at)
         VALUES (?, 'FINAL', 2, ?, 'PENDING', ?)`,
      ).bind(subId, finalApprover, now),
    );
    newStatus = "WAITING_FINAL_APPROVAL";
  } else if (reviewers.length > 0 && carried.size === reviewers.length) {
    // tat ca carry-forward -> mo FINAL ngay
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO eo_approval (submission_id, step_type, step_no, approver_email, status, assigned_at)
         VALUES (?, 'FINAL', 2, ?, 'PENDING', ?)`,
      ).bind(subId, finalApprover, now),
    );
    newStatus = "WAITING_FINAL_APPROVAL";
  }

  if (prevSub && prevSub.status !== "APPROVED") {
    stmts.push(c.env.DB.prepare("UPDATE eo_submission SET status = 'SUPERSEDED', closed_at = ? WHERE id = ?").bind(now, prevSub.id));
  }
  stmts.push(
    c.env.DB.prepare("UPDATE eo SET trang_thai = ?, current_submission_id = ?, final_approver_email = ?, canh_bao_pq = ?, updated_by = ?, updated_at = ? WHERE id = ?")
      .bind(newStatus, subId, finalApprover, JSON.stringify(pq.canh_bao), c.get("user").email, now, id),
    eventStmt(c.env.DB, { entity_type: "eo_submission", entity_id: subId, eo_id: id, event_type: version === 1 ? "SUBMIT_EO" : "RESUBMIT_EO", user_email: c.get("user").email, at: now, metadata: { version, reviewers, skip_review: skipReview, carried: [...carried], nhom_pq: pq.nhom, canh_bao_pq: pq.canh_bao } }),
  );
  await c.env.DB.batch(stmts);
  await bumpVersions(c.env.DB, ["eo"]);
  return c.json({ ok: true, submission_id: subId, version, trang_thai: newStatus, canh_bao_pq: pq.canh_bao });
});

// ------------------------------------------------------------------ POST /:id/cancel
app.post("/:id/cancel", async (c) => {
  const id = Number(c.req.param("id"));
  const eo = await c.env.DB.prepare("SELECT * FROM eo WHERE id = ?").bind(id).first<any>();
  if (!eo) return c.json({ error: "NOT_FOUND" }, 404);
  const u = c.get("user");
  const preIssue = ["DRAFT", "IN_REVIEW", "WAITING_FINAL_APPROVAL", "REJECTED"].includes(eo.trang_thai);
  // v0.174 (chu he thong 01/12/2026 "huy PO / huy LK can them buoc duyet cua nguoi phe duyet", chot: tu khi GUI TRINH):
  // EO nhap -> nguoi tao huy ngay nhu cu; da gui trinh / da ban hanh -> gui PHIEU (POST /yeu-cau loai HUY_PO); Admin van huy truc tiep (xu ly khan).
  // v0.215 (chu he thong 25/12/2026 "Cho hủy PO từ chối"): PO bi tu choi chua tung ban hanh -> huy thang nhu EO nhap, khong can phieu
  if (["DRAFT", "REJECTED"].includes(eo.trang_thai)) {
    if (!canManageEo(u, eo)) return c.json({ error: "FORBIDDEN" }, 403);
  } else if (["IN_REVIEW", "WAITING_FINAL_APPROVAL", "ISSUED"].includes(eo.trang_thai)) {
    if (u.vai_tro !== "Admin") return c.json({ error: "CAN_PHIEU", loai: "HUY_PO" }, 409);
  } else {
    return c.json({ error: "BAD_STATE" }, 409);
  }
  const b = (await c.req.json().catch(() => ({}))) as { reason?: string };
  // 2026-11-09: huy EO bat buoc ly do (moi duong huy / ket thuc som deu bat buoc)
  const reason = String(b.reason ?? "").trim();
  if (!reason) return c.json({ error: "REASON_REQUIRED" }, 400);
  const now = nowVN();
  const ap = apHuyEo(c.env.DB, eo, u.email, reason, now, { truc_tiep: true });
  if (ap.loi) return c.json({ error: ap.loi }, 409);
  await c.env.DB.batch(ap.stmts);
  // huy sau ban hanh: dong AMIS chi khop ma (CODE_ONLY_NO_LINE) cua EO nay khong con tinh nua
  if (ap.recompute) await recomputeMatch(c.env.DB, [eo.approval_code]);
  await bumpVersions(c.env.DB, preIssue ? ["eo"] : ["eo", "amis"]);
  return c.json({ ok: true });
});

// ------------------------------------------------------------------ POST /:id/reopen (mo lai EO da huy - chi Admin)
// 2026-11-28: Admin mo lai EO/PO bi huy nham. Da ban hanh (co approval_code) -> ISSUED; huy truoc ban hanh -> DRAFT
// (lan trinh cu da dong, nguoi tao gui trinh lai). Bat buoc ly do. Lan huy cu van giu trong event_log (CANCEL_EO).
// "Giu cho" bang UPDATE co dieu kien trang_thai = 'CANCELLED' (chong bam dup).
app.post("/:id/reopen", async (c) => {
  const id = Number(c.req.param("id"));
  const u = c.get("user");
  if (u.vai_tro !== "Admin") return c.json({ error: "ADMIN_ONLY" }, 403);
  const eo = await c.env.DB.prepare("SELECT * FROM eo WHERE id = ?").bind(id).first<any>();
  if (!eo) return c.json({ error: "NOT_FOUND" }, 404);
  if (eo.trang_thai !== "CANCELLED") return c.json({ error: "BAD_STATE", trang_thai: eo.trang_thai }, 409);
  const b = (await c.req.json().catch(() => ({}))) as { reason?: string };
  const reason = String(b.reason ?? "").trim();
  if (!reason) return c.json({ error: "REASON_REQUIRED" }, 400);
  const now = nowVN();
  // v0.215: PO tung bi TU CHOI roi moi huy -> mo lai ve dung Tu choi (khong thanh Nhap, tranh vong qua ket qua duyet)
  const lanTrinh = eo.approval_code || !eo.current_submission_id ? null
    : await c.env.DB.prepare("SELECT status FROM eo_submission WHERE id = ?").bind(eo.current_submission_id).first<{ status: string }>();
  const target = eo.approval_code ? "ISSUED" : lanTrinh?.status === "REJECTED" ? "REJECTED" : "DRAFT";
  const claim = await c.env.DB.prepare(
    `UPDATE eo SET trang_thai = ?, cancelled_by = NULL, cancelled_at = NULL, cancel_reason = NULL, updated_by = ?, updated_at = ?
     WHERE id = ? AND trang_thai = 'CANCELLED'`,
  ).bind(target, u.email, now, id).run();
  if (!claim.meta.changes) return c.json({ error: "BAD_STATE" }, 409);
  await c.env.DB.batch([
    eventStmt(c.env.DB, {
      entity_type: "eo", entity_id: id, eo_id: id, event_type: "REOPEN_EO", user_email: u.email, at: now,
      before: { trang_thai: "CANCELLED", cancelled_by: eo.cancelled_by, cancelled_at: eo.cancelled_at, cancel_reason: eo.cancel_reason },
      after: { trang_thai: target }, metadata: { reason },
    }),
  ]);
  if (eo.approval_code) await recomputeMatch(c.env.DB, [eo.approval_code]);
  await bumpVersions(c.env.DB, eo.approval_code ? ["eo", "amis"] : ["eo"]);
  return c.json({ ok: true, trang_thai: target });
});

// ------------------------------------------------------------------ POST /:id/recall (rut ve nhap de sua)
// Nguoi tao (canManageEo) sua EO khi CHUA duyet xong: dong lan trinh hien tai (SUPERSEDED) TRUOC moi ghi
// khac bang UPDATE co dieu kien - phieu duyet claim deu kiem tra submission con PENDING (routes/approvals.ts)
// nen nguoi duyet bam cung luc se nhan SUBMISSION_CLOSED. Phieu PENDING -> WITHDRAWN, EO -> DRAFT.
// Trinh lai: nguoi tham dinh da APPROVED o lan nay duoc carry-forward (POST /:id/submit).
app.post("/:id/recall", async (c) => {
  const id = Number(c.req.param("id"));
  const eo = await c.env.DB.prepare("SELECT * FROM eo WHERE id = ?").bind(id).first<any>();
  if (!eo) return c.json({ error: "NOT_FOUND" }, 404);
  const u = c.get("user");
  if (!canManageEo(u, eo)) return c.json({ error: "FORBIDDEN" }, 403);
  if (!["IN_REVIEW", "WAITING_FINAL_APPROVAL"].includes(eo.trang_thai) || !eo.current_submission_id) return c.json({ error: "BAD_STATE", trang_thai: eo.trang_thai }, 409);
  const b = (await c.req.json().catch(() => ({}))) as { reason?: string };
  const now = nowVN();
  const subId = eo.current_submission_id as number;

  const claim = await c.env.DB.prepare(
    "UPDATE eo_submission SET status = 'SUPERSEDED', closed_at = ?, note = ? WHERE id = ? AND status = 'PENDING'",
  ).bind(now, `Người tạo rút về để sửa${b.reason ? ": " + b.reason : ""}`, subId).run();
  if (!claim.meta.changes) return c.json({ error: "SUBMISSION_CLOSED" }, 409);

  const pending = await c.env.DB.prepare(
    "SELECT approver_email FROM eo_approval WHERE submission_id = ? AND status = 'PENDING'",
  ).bind(subId).all<{ approver_email: string }>();
  const stmts: any[] = [
    c.env.DB.prepare("UPDATE eo_approval SET status = 'WITHDRAWN', action_at = ?, comment = 'Người tạo rút EO về để sửa' WHERE submission_id = ? AND status = 'PENDING'").bind(now, subId),
    c.env.DB.prepare("UPDATE eo SET trang_thai = 'DRAFT', updated_by = ?, updated_at = ? WHERE id = ? AND trang_thai IN ('IN_REVIEW','WAITING_FINAL_APPROVAL')").bind(u.email, now, id),
    eventStmt(c.env.DB, { entity_type: "eo", entity_id: id, eo_id: id, event_type: "RECALL_EO", user_email: u.email, at: now, before: { trang_thai: eo.trang_thai }, after: { trang_thai: "DRAFT" }, metadata: { submission_id: subId, reason: b.reason ?? null } }),
  ];
  for (const p of pending.results) {
    if (p.approver_email !== u.email) {
      stmts.push(notifyStmt(c.env.DB, { email: p.approver_email, loai: "recalled", noi_dung: `EO ${eo.eo_code} đã được người tạo rút về để sửa — không cần duyệt lần trình này`, eo_id: id, at: now }));
    }
  }
  await c.env.DB.batch(stmts);
  await bumpVersions(c.env.DB, ["eo"]);
  return c.json({ ok: true, trang_thai: "DRAFT" });
});

// ------------------------------------------------------------------ POST /:id/comments
app.post("/:id/comments", async (c) => {
  const id = Number(c.req.param("id"));
  const b = (await c.req.json()) as { noi_dung: string; submission_id?: number };
  if (!b.noi_dung?.trim()) return c.json({ error: "EMPTY" }, 400);
  if (!(await c.env.DB.prepare("SELECT 1 FROM eo WHERE id = ?").bind(id).first())) return c.json({ error: "NOT_FOUND" }, 404);
  await c.env.DB.prepare(
    "INSERT INTO eo_comment (eo_id, submission_id, user_email, noi_dung, created_at) VALUES (?, ?, ?, ?, ?)",
  ).bind(id, b.submission_id ?? null, c.get("user").email, b.noi_dung.trim(), nowVN()).run();
  return c.json({ ok: true });
});

// ------------------------------------------------------------------ POST /:id/files (upload tai lieu dinh kem qua Google Drive)
// Excel / anh / PDF / Word, toi da 20MB. Ghi event_log UPLOAD_FILE (gan lan trinh hien tai neu co) de
// lich su EO the hien tai lieu bo sung luc nao, o giai doan nao (nhap / dang duyet / sau ban hanh).
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_EXT = /\.(xlsx|xlsm|xls|csv|png|jpe?g|gif|webp|heic|bmp|pdf|docx?)$/i;
app.post("/:id/files", async (c) => {
  const id = Number(c.req.param("id"));
  const eo = await c.env.DB.prepare("SELECT id, trang_thai, current_submission_id FROM eo WHERE id = ?").bind(id).first<{ id: number; trang_thai: string; current_submission_id: number | null }>();
  if (!eo) return c.json({ error: "NOT_FOUND" }, 404);

  const filename = c.req.query("filename")?.trim();
  if (!filename) return c.json({ error: "MISSING_FILENAME" }, 400);
  if (!ALLOWED_EXT.test(filename)) return c.json({ error: "BAD_FILE_TYPE" }, 400);
  const ghiChu = c.req.query("ghi_chu")?.trim() || null;
  const contentType = c.req.header("Content-Type") || "application/octet-stream";
  const bytes = await c.req.arrayBuffer();
  if (bytes.byteLength === 0) return c.json({ error: "EMPTY_FILE" }, 400);
  if (bytes.byteLength > MAX_FILE_BYTES) return c.json({ error: "FILE_TOO_LARGE" }, 413);

  let uploaded: { id: string; url: string };
  try {
    uploaded = await uploadPublicFile(c.env, c.env.DB, bytes, contentType, filename);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.startsWith("GOOGLE_DRIVE_NOT_CONNECTED")) {
      return c.json({ error: "GOOGLE_DRIVE_NOT_CONNECTED", message: "Chưa kết nối tài khoản Google Drive - vào Cài đặt để kết nối." }, 400);
    }
    return c.json({ error: "UPLOAD_FAILED", message }, 502);
  }

  const now = nowVN();
  const u = c.get("user");
  const ins = await c.env.DB.prepare(
    `INSERT INTO eo_file (eo_id, submission_id, file_name, drive_file_id, drive_url, file_type, file_size, uploaded_by, uploaded_at, ghi_chu)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
  ).bind(id, eo.current_submission_id, filename, uploaded.id, uploaded.url, contentType, bytes.byteLength, u.email, now, ghiChu).first<{ id: number }>();
  await c.env.DB.batch([
    eventStmt(c.env.DB, { entity_type: "eo_file", entity_id: ins!.id, eo_id: id, event_type: "UPLOAD_FILE", user_email: u.email, at: now, after: { file_name: filename, file_size: bytes.byteLength, ghi_chu: ghiChu }, metadata: { trang_thai_eo: eo.trang_thai, submission_id: eo.current_submission_id } }),
  ]);
  await bumpVersions(c.env.DB, ["eo"]);
  return c.json(ins, 201);
});

// ------------------------------------------------------------------ DELETE /:id/files/:fileId (xoa file dinh kem)
// Xoa mem (giu file tren Drive de truy vet), ghi DELETE_FILE vao lich su. Truoc ban hanh: nguoi quan ly EO
// (canManageEo) hoac chinh nguoi tai len; sau ban hanh / huy: chi Admin.
app.delete("/:id/files/:fileId", async (c) => {
  const id = Number(c.req.param("id"));
  const fileId = Number(c.req.param("fileId"));
  const eo = await c.env.DB.prepare("SELECT id, trang_thai, created_by FROM eo WHERE id = ?").bind(id).first<{ id: number; trang_thai: string; created_by: string }>();
  if (!eo) return c.json({ error: "NOT_FOUND" }, 404);
  const f = await c.env.DB.prepare("SELECT * FROM eo_file WHERE id = ? AND eo_id = ? AND deleted_at IS NULL").bind(fileId, id).first<any>();
  if (!f) return c.json({ error: "FILE_NOT_FOUND" }, 404);
  const u = c.get("user");
  const preIssue = ["DRAFT", "IN_REVIEW", "WAITING_FINAL_APPROVAL", "REJECTED"].includes(eo.trang_thai);
  const allowed = u.vai_tro === "Admin" || (preIssue && (canManageEo(u, eo) || f.uploaded_by === u.email));
  if (!allowed) return c.json({ error: preIssue ? "FORBIDDEN" : "ADMIN_ONLY_AFTER_ISSUE" }, 403);
  const now = nowVN();
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE eo_file SET deleted_at = ?, deleted_by = ? WHERE id = ? AND deleted_at IS NULL").bind(now, u.email, fileId),
    eventStmt(c.env.DB, { entity_type: "eo_file", entity_id: fileId, eo_id: id, event_type: "DELETE_FILE", user_email: u.email, at: now,
      before: { file_name: f.file_name, file_size: f.file_size, drive_url: f.drive_url }, metadata: { trang_thai_eo: eo.trang_thai } }),
  ]);
  await bumpVersions(c.env.DB, ["eo"]);
  return c.json({ ok: true });
});

// ------------------------------------------------------------------ POST /items/:itemId/replace-part
// NCC/KRF giao ma tuong duong (B) thay cho ma da duyet (A): doi ma dang dung cua dong, giu ma goc o
// part_code_goc (chi ghi lan dau - thay tiep B->C van giu A). Doi ve dung ma goc = bo thay the.
// AMIS khop theo ca 2 ma (lib/amisMatch.ts) -> phieu nhap da ve theo ma A van tinh cho dong.
app.post("/items/:itemId/replace-part", async (c) => {
  const itemId = Number(c.req.param("itemId"));
  const row = await c.env.DB.prepare(
    `SELECT i.*, e.trang_thai eo_status, e.created_by eo_created_by, e.approval_code
     FROM eo_item i JOIN eo e ON e.id = i.eo_id WHERE i.id = ?`,
  ).bind(itemId).first<any>();
  if (!row) return c.json({ error: "NOT_FOUND" }, 404);
  const u = c.get("user");
  if (!canManageEo(u, { created_by: row.eo_created_by })) return c.json({ error: "FORBIDDEN" }, 403);
  if (row.eo_status !== "ISSUED") return c.json({ error: "ONLY_ISSUED" }, 409);
  // v0.174: doi ma tuong duong -> phieu yeu cau (nguoi duyet mua duyet, co ly do + anh); Admin van doi truc tiep (xu ly khan)
  if (u.vai_tro !== "Admin") return c.json({ error: "CAN_PHIEU", loai: "DOI_MA" }, 409);

  const b = (await c.req.json()) as { part_code?: string; part_name?: string; reason?: string };
  const newCode = b.part_code?.trim() ?? "";
  const reason = b.reason?.trim() ?? "";
  if (!newCode) return c.json({ error: "PART_REQUIRED" }, 400);
  if (!reason) return c.json({ error: "REASON_REQUIRED" }, 400);
  const now = nowVN();
  const ap = await apDoiMa(c.env.DB, { ...row, eo_status: row.eo_status }, newCode, b.part_name, reason, u.email, now, { truc_tiep: true });
  if (ap.loi) return c.json({ error: ap.loi }, ap.loi === "SAME_PART" ? 400 : 409);
  await c.env.DB.batch(ap.stmts);
  if (row.approval_code) await recomputeMatch(c.env.DB, [row.approval_code]);
  await bumpVersions(c.env.DB, ["eo", "amis"]);
  const goc = row.part_code_goc ?? row.part_code, revert = newCode === goc;
  return c.json({ ok: true, part_code: newCode, part_code_goc: revert ? null : goc });
});

// ------------------------------------------------------------------ POST /items/:itemId/sua-thong-tin
// Sua lai MA LINH KIEN / KHO / DOI TAC cua dong dat (nhap sai) - ke toan, mua hang, nguoi tao PO (2026-11-08, lib/eoAccess
// canSuaThongTinDong). Chi khi PO CHUA ket thuc hoan toan (con dong dang mo chua ve du) va EO DRAFT / ISSUED. Bat buoc ly do.
// Khac "thay ma tuong duong" (replace-part, giu ma goc): day la SUA SAI -> khong ghi part_code_goc. Log day du truoc / sau.
// Doi ma / kho cua EO da ban hanh -> khop lai AMIS (recomputeMatch theo ma phe duyet).
app.post("/items/:itemId/sua-thong-tin", async (c) => {
  const db = c.env.DB;
  const itemId = Number(c.req.param("itemId"));
  const row = await db.prepare(
    `SELECT i.*, e.trang_thai eo_status, e.created_by eo_created_by, e.approval_code FROM eo_item i JOIN eo e ON e.id = i.eo_id WHERE i.id = ?`,
  ).bind(itemId).first<any>();
  if (!row) return c.json({ error: "NOT_FOUND" }, 404);
  const u = c.get("user");
  if (!canSuaThongTinDong(u, { created_by: row.eo_created_by })) return c.json({ error: "FORBIDDEN" }, 403);
  if (!["DRAFT", "ISSUED"].includes(row.eo_status)) return c.json({ error: "BAD_STATE", trang_thai: row.eo_status }, 409);
  if (row.line_status !== "ACTIVE") return c.json({ error: "DONG_DA_HUY" }, 409);
  if (row.eo_status === "ISSUED") {
    const mo = await db.prepare(
      `SELECT 1 FROM eo_item i WHERE i.eo_id = ? AND i.line_status = 'ACTIVE' AND i.ket_thuc_som_at IS NULL AND i.current_qty >
         (SELECT COALESCE(SUM(r.qty_in), 0) FROM amis_receipt r WHERE r.matched_eo_item_id = i.id AND r.match_status = 'MATCHED_EO') LIMIT 1`,
    ).bind(row.eo_id).first();
    if (!mo) return c.json({ error: "PO_DA_KET_THUC" }, 409);
  }
  const b = (await c.req.json().catch(() => ({}))) as { part_code?: string; warehouse?: string; supplier?: string | null; part_name?: string; ly_do?: string };
  const lyDo = (b.ly_do ?? "").trim();
  if (!lyDo) return c.json({ error: "REASON_REQUIRED" }, 400);
  const truoc: Record<string, unknown> = {}, sau: Record<string, unknown> = {};
  const doi = (k: string, cu: unknown, moi: unknown) => { if (moi !== undefined && moi !== cu) { truoc[k] = cu; sau[k] = moi; } };
  if (b.part_code !== undefined) {
    const v = b.part_code.trim();
    if (!v) return c.json({ error: "PART_REQUIRED" }, 400);
    doi("part_code", row.part_code, v);
  }
  if (b.part_name !== undefined) doi("part_name", row.part_name, b.part_name.trim());
  if (b.warehouse !== undefined) {
    const v = b.warehouse.trim();
    if (!(await db.prepare("SELECT 1 FROM settings_warehouse WHERE ten_kho = ?").bind(v).first())) return c.json({ error: "KHO_KHONG_CO" }, 400);
    doi("warehouse", row.warehouse, v);
  }
  if (b.supplier !== undefined) {
    const x: { supplier?: string | null } = { supplier: b.supplier ?? null };
    const loi = chuanHoaDong(await layBoChuan(db), [x]);
    if (loi.length) return c.json(loiChuan(loi), 400);
    doi("supplier", row.supplier ?? null, x.supplier ?? null);
  }
  if (!Object.keys(sau).length) return c.json({ error: "NO_CHANGE" }, 400);
  const maMoi = (sau.part_code as string) ?? row.part_code, khoMoi = (sau.warehouse as string) ?? row.warehouse;
  if ("part_code" in sau || "warehouse" in sau) {
    const dup = await db.prepare("SELECT id FROM eo_item WHERE eo_id = ? AND id <> ? AND warehouse = ? AND part_code = ? AND line_status = 'ACTIVE'")
      .bind(row.eo_id, itemId, khoMoi, maMoi).first();
    if (dup) return c.json({ error: "DUPLICATE_LINE" }, 409);
  }
  const now = nowVN();
  const cols = Object.keys(sau);
  await db.batch([
    db.prepare(`UPDATE eo_item SET ${cols.map((k) => `${k} = ?`).join(", ")}, updated_by = ?, updated_at = ? WHERE id = ?`)
      .bind(...cols.map((k) => sau[k]), u.email, now, itemId),
    eventStmt(db, { entity_type: "eo_item", entity_id: itemId, eo_id: row.eo_id, event_type: "SUA_THONG_TIN_DONG", user_email: u.email, at: now,
      before: truoc, after: sau, metadata: { ly_do: lyDo, part_code: row.part_code, warehouse: row.warehouse } }),
  ]);
  if (row.approval_code && ("part_code" in sau || "warehouse" in sau)) await recomputeMatch(db, [row.approval_code]);
  await bumpVersions(db, ["eo", "amis"]);
  return c.json({ ok: true, doi: sau });
});

// ------------------------------------------------------------------ POST /items/:itemId/approve-post-issue
app.post("/items/:itemId/approve-post-issue", async (c) => {
  const itemId = Number(c.req.param("itemId"));
  const row = await c.env.DB.prepare(
    "SELECT i.*, e.final_approver_email, e.trang_thai eo_status FROM eo_item i JOIN eo e ON e.id = i.eo_id WHERE i.id = ?",
  ).bind(itemId).first<any>();
  if (!row) return c.json({ error: "NOT_FOUND" }, 404);
  const u = c.get("user");
  if (u.email !== row.final_approver_email && u.vai_tro !== "Admin") return c.json({ error: "ONLY_FINAL_APPROVER" }, 403);
  if (row.post_issue_status !== "PENDING") return c.json({ error: "NOT_PENDING" }, 409);
  const now = nowVN();
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE eo_item SET post_issue_status = 'APPROVED', post_issue_approved_by = ?, post_issue_approved_at = ? WHERE id = ?")
      .bind(u.email, now, itemId),
    eventStmt(c.env.DB, { entity_type: "eo_item", entity_id: itemId, eo_id: row.eo_id, event_type: "APPROVE_POST_ISSUE_ITEM", user_email: u.email, at: now }),
  ]);
  await bumpVersions(c.env.DB, ["eo"]);
  return c.json({ ok: true });
});

// ------------------------------------------------------------------ POST /items/:itemId/cancel-line
// Huy 1 dong dang hieu luc cua EO DA BAN HANH (ke ca dong them sau BH da duyet): nguoi quan ly EO (tao / KH cung ung / Admin)
// hoac nguoi duyet cuoi. Bat buoc ly do. Dong -> CANCELLED_LINE, SL 0, xoa mem ke hoach. Dong dang cho duyet -> dung Tu choi.
app.post("/items/:itemId/cancel-line", async (c) => {
  const itemId = Number(c.req.param("itemId"));
  const b = (await c.req.json().catch(() => ({}))) as { reason?: string };
  const reason = String(b.reason ?? "").trim();
  if (!reason) return c.json({ error: "REASON_REQUIRED" }, 400);
  const row = await c.env.DB.prepare(
    "SELECT i.*, e.final_approver_email, e.approval_code, e.created_by eo_created_by, e.trang_thai eo_status FROM eo_item i JOIN eo e ON e.id = i.eo_id WHERE i.id = ?",
  ).bind(itemId).first<any>();
  if (!row) return c.json({ error: "NOT_FOUND" }, 404);
  const u = c.get("user");
  if (!canManageEo(u, { created_by: row.eo_created_by }) && u.email !== row.final_approver_email) return c.json({ error: "FORBIDDEN" }, 403);
  // v0.174: huy dong -> phieu yeu cau (nguoi duyet mua duyet); Admin van huy truc tiep (xu ly khan)
  if (u.vai_tro !== "Admin" && row.eo_status === "ISSUED" && row.line_status === "ACTIVE" && row.post_issue_status !== "PENDING")
    return c.json({ error: "CAN_PHIEU", loai: "HUY_DONG" }, 409);
  const now = nowVN();
  const ap = apHuyDong(c.env.DB, row, u.email, reason, now, { truc_tiep: true });
  if (ap.loi) return c.json({ error: ap.loi }, 409);
  await c.env.DB.batch(ap.stmts);
  if (row.approval_code) await recomputeMatch(c.env.DB, [row.approval_code]);
  await bumpVersions(c.env.DB, ["eo", "amis"]);
  return c.json({ ok: true });
});

// ------------------------------------------------------------------ POST /items/:itemId/ket-thuc-som
// Ket thuc som 1 don dat (dong EO DA BAN HANH, da ve 1 phan theo AMIS): SL dat ve DUNG SL da ve, cat ke hoach con lai, danh dau
// ket_thuc_som_* (bao cao 0.1 trang thai "Kết thúc sớm" = dong). Quyen nhu huy dong; bat buoc ly do. Chua ve gi -> dung Huy don.
app.post("/items/:itemId/ket-thuc-som", async (c) => {
  const itemId = Number(c.req.param("itemId"));
  const b = (await c.req.json().catch(() => ({}))) as { reason?: string };
  const reason = String(b.reason ?? "").trim();
  if (!reason) return c.json({ error: "REASON_REQUIRED" }, 400);
  const row = await c.env.DB.prepare(
    `SELECT i.*, e.final_approver_email, e.created_by eo_created_by, e.trang_thai eo_status,
            COALESCE((SELECT SUM(r.qty_in) FROM amis_receipt r WHERE r.match_status = 'MATCHED_EO' AND r.matched_eo_item_id = i.id AND r.voided_at IS NULL), 0) da_ve
     FROM eo_item i JOIN eo e ON e.id = i.eo_id WHERE i.id = ?`,
  ).bind(itemId).first<any>();
  if (!row) return c.json({ error: "NOT_FOUND" }, 404);
  const u = c.get("user");
  if (!canManageEo(u, { created_by: row.eo_created_by }) && u.email !== row.final_approver_email) return c.json({ error: "FORBIDDEN" }, 403);
  if (row.eo_status !== "ISSUED") return c.json({ error: "ONLY_ISSUED" }, 409);
  if (row.line_status !== "ACTIVE" || row.post_issue_status === "PENDING") return c.json({ error: "NOT_ACTIVE" }, 409);
  const daVe = round3(row.da_ve);
  if (daVe <= 0) return c.json({ error: "CHUA_VE" }, 409);
  if (daVe >= row.current_qty) return c.json({ error: "DA_VE_DU" }, 409);
  const now = nowVN();
  const du = (await tongKeHoach(c.env.DB, itemId)) - daVe;
  await c.env.DB.batch([
    ...(du > 1e-9 ? await catKeHoach(c.env.DB, itemId, row.eo_id, daVe, u.email, now, "Kết thúc sớm — SL đặt về SL đã về") : []),
    c.env.DB.prepare(
      `UPDATE eo_item SET current_qty = ?, sl_dat_truoc_kts = ?, ket_thuc_som_at = ?, ket_thuc_som_by = ?, ket_thuc_som_ly_do = ?,
         updated_by = ?, updated_at = ? WHERE id = ?`,
    ).bind(daVe, row.current_qty, now, u.email, reason, u.email, now, itemId),
    eventStmt(c.env.DB, { entity_type: "eo_item", entity_id: itemId, eo_id: row.eo_id, event_type: "KET_THUC_SOM", user_email: u.email, at: now,
      before: { qty: row.current_qty }, after: { qty: daVe }, metadata: { reason } }),
  ]);
  await bumpVersions(c.env.DB, ["eo"]);
  return c.json({ ok: true, sl_dat: daVe, sl_dat_truoc: row.current_qty });
});

// ------------------------------------------------------------------ POST /ma-lk/ket-thuc-som (theo MA LINH KIEN, moi PO)
// 2026-11-09: doi tac bao 1 linh kien ngung san xuat -> ket thuc som MOI dong dang mo cua ma nay (ma hien tai hoac ma goc truoc khi thay)
// tren moi PO da ban hanh. Cung quy tac voi ket thuc som ca PO: ve 1 phan -> SL dat = SL da ve; chua ve -> SL 0 + CANCELLED_LINE.
// Quyen xet TUNG dong (nguoi quan ly EO / nguoi duyet cuoi) - dong khong co quyen bo qua. { xem: true } = xem truoc;
// item_ids (tuy chon) = chi lam cac dong da tick. Bat buoc ly do. PHAI dang ky TRUOC "/:id/ket-thuc-som" (cung dang 2 doan).
app.post("/ma-lk/ket-thuc-som", async (c) => {
  const db = c.env.DB;
  const b = (await c.req.json().catch(() => ({}))) as { ma?: string; reason?: string; xem?: boolean; item_ids?: number[] };
  const up = String(b.ma ?? "").trim().toUpperCase();
  if (!up) return c.json({ error: "MISSING_MA" }, 400);
  const u = c.get("user");
  const ds = (await db.prepare(
    `SELECT i.id, i.eo_id, i.part_code, i.part_code_goc, i.part_name, i.warehouse, i.current_qty, i.line_status, i.post_issue_status, i.ket_thuc_som_at,
            e.eo_code, e.approval_code, e.trang_thai eo_status, e.created_by eo_created_by, e.final_approver_email,
            COALESCE((SELECT SUM(r.qty_in) FROM amis_receipt r WHERE r.match_status = 'MATCHED_EO' AND r.matched_eo_item_id = i.id AND r.voided_at IS NULL), 0) da_ve,
            (SELECT ${TONG_KH_SQL("p")} FROM item_plan p WHERE p.eo_item_id = i.id AND p.deleted_at IS NULL) sl_kh
     FROM eo_item i JOIN eo e ON e.id = i.eo_id
     WHERE (UPPER(i.part_code) = ?1 OR UPPER(i.part_code_goc) = ?1)
       AND e.trang_thai IN ('ISSUED','DRAFT','IN_REVIEW','WAITING_FINAL_APPROVAL')
     ORDER BY e.id DESC, i.id`,
  ).bind(up).all<any>()).results.map((r) => {
    const daVe = round3(r.da_ve);
    const coQuyen = canManageEo(u, { created_by: r.eo_created_by }) || u.email === r.final_approver_email;
    // 2026-11-13: dong them sau BH dang cho duyet cung ket thuc som duoc (truoc bo qua -> ma chi co dong cho duyet thi khong lam gi duoc)
    const hd = r.eo_status !== "ISSUED" ? "BO_QUA_CHUA_BH" : r.line_status !== "ACTIVE" ? "BO_QUA_HUY"
      : r.ket_thuc_som_at ? "BO_QUA_DA_KTS" : daVe >= r.current_qty ? "BO_QUA_DU" : !coQuyen ? "BO_QUA_QUYEN" : daVe > 0 ? "VE_MOT_PHAN" : "CHUA_VE";
    const { eo_created_by: _c, final_approver_email: _f, ...rest } = r;
    return { ...rest, da_ve: daVe, hanh_dong: hd };
  });
  // dong da ve du / da dong / chua ban hanh khong can hien o xem truoc (chi gay roi) - tru dong DRAFT de nguoi dung biet con EO nhap
  const hien = ds.filter((r) => !["BO_QUA_HUY", "BO_QUA_DU", "BO_QUA_DA_KTS"].includes(r.hanh_dong));
  const chon = Array.isArray(b.item_ids) ? new Set(b.item_ids.map(Number)) : null;
  const doi = ds.filter((r) => (r.hanh_dong === "VE_MOT_PHAN" || r.hanh_dong === "CHUA_VE") && (!chon || chon.has(r.id)));
  if (b.xem) return c.json({ dong: hien, so_doi: doi.length });
  const reason = String(b.reason ?? "").trim();
  if (!reason) return c.json({ error: "REASON_REQUIRED" }, 400);
  if (!doi.length) return c.json({ error: "KHONG_CO_DONG_MO" }, 409);
  const now = nowVN();
  const stmts: D1PreparedStatement[] = [];
  for (const r of doi) {
    const du = (r.sl_kh ?? 0) - r.da_ve;
    if (du > 1e-9) stmts.push(...(await catKeHoach(db, r.id, r.eo_id, r.da_ve, u.email, now, `Kết thúc sớm theo mã LK ${up} — SL đặt về SL đã về`)));
    stmts.push(
      db.prepare(
        `UPDATE eo_item SET current_qty = ?, line_status = ?, sl_dat_truoc_kts = ?, ket_thuc_som_at = ?, ket_thuc_som_by = ?, ket_thuc_som_ly_do = ?,
           post_issue_status = CASE WHEN ? = 1 AND post_issue_status = 'PENDING' THEN NULL ELSE post_issue_status END,
           updated_by = ?, updated_at = ? WHERE id = ?`,
      ).bind(r.da_ve, r.da_ve > 0 ? "ACTIVE" : "CANCELLED_LINE", r.current_qty, now, u.email, reason, r.da_ve > 0 ? 0 : 1, u.email, now, r.id),
      eventStmt(db, { entity_type: "eo_item", entity_id: r.id, eo_id: r.eo_id, event_type: "KET_THUC_SOM", user_email: u.email, at: now,
        before: { qty: r.current_qty }, after: { qty: r.da_ve }, metadata: { reason, pham_vi: "MA_LK", ma: up, chua_ve: r.da_ve <= 0 } }),
    );
  }
  await db.batch(stmts);
  // dong chua ve bi huy -> doi khop AMIS cua PO do (giong huy dong)
  const codes = [...new Set(doi.filter((r) => r.da_ve <= 0 && r.approval_code).map((r) => String(r.approval_code)))];
  if (codes.length) await recomputeMatch(db, codes);
  await bumpVersions(db, codes.length ? ["eo", "amis"] : ["eo"]);
  return c.json({ ok: true, so_dong: doi.length, so_po: new Set(doi.map((r) => r.eo_id)).size });
});

// ------------------------------------------------------------------ POST /:id/ket-thuc-som (ca PO)
// Ket thuc som CA PO (2026-11-08): moi dong dang mo -> SL dat = SL da ve thuc te (AMIS). Dong ve 1 phan: nhu ket thuc som 1 dong;
// dong CHUA VE gi: SL 0 + huy dong (CANCELLED_LINE) + danh dau ket thuc som; dong da ve du / da ket thuc som / huy: giu nguyen;
// dong them sau BH dang cho duyet: cung ket thuc som (chua ve -> huy + go khoi hang cho duyet; ve 1 phan -> van cho duyet). { xem: true } = xem truoc tung dong (FE canh bao). Bat buoc ly do.
app.post("/:id/ket-thuc-som", async (c) => {
  const db = c.env.DB;
  const id = Number(c.req.param("id"));
  const b = (await c.req.json().catch(() => ({}))) as { reason?: string; xem?: boolean };
  const eo = await db.prepare("SELECT id, trang_thai, created_by, final_approver_email, approval_code FROM eo WHERE id = ?").bind(id).first<any>();
  if (!eo) return c.json({ error: "NOT_FOUND" }, 404);
  const u = c.get("user");
  if (!canManageEo(u, { created_by: eo.created_by }) && u.email !== eo.final_approver_email) return c.json({ error: "FORBIDDEN" }, 403);
  if (eo.trang_thai !== "ISSUED") return c.json({ error: "ONLY_ISSUED" }, 409);
  const ds = (await db.prepare(
    `SELECT i.id, i.part_code, i.part_name, i.warehouse, i.current_qty, i.line_status, i.post_issue_status, i.ket_thuc_som_at,
            COALESCE((SELECT SUM(r.qty_in) FROM amis_receipt r WHERE r.match_status = 'MATCHED_EO' AND r.matched_eo_item_id = i.id AND r.voided_at IS NULL), 0) da_ve,
            (SELECT ${TONG_KH_SQL("p")} FROM item_plan p WHERE p.eo_item_id = i.id AND p.deleted_at IS NULL) sl_kh
     FROM eo_item i WHERE i.eo_id = ? ORDER BY i.id`,
  ).bind(id).all<any>()).results.map((r) => {
    const daVe = round3(r.da_ve);
    const hd = r.line_status !== "ACTIVE" ? "BO_QUA_HUY"
      : r.ket_thuc_som_at ? "BO_QUA_DA_KTS" : daVe >= r.current_qty ? "BO_QUA_DU" : daVe > 0 ? "VE_MOT_PHAN" : "CHUA_VE";
    return { ...r, da_ve: daVe, hanh_dong: hd };
  });
  const doi = ds.filter((r) => r.hanh_dong === "VE_MOT_PHAN" || r.hanh_dong === "CHUA_VE");
  if (b.xem) return c.json({ dong: ds, so_doi: doi.length });
  const reason = String(b.reason ?? "").trim();
  if (!reason) return c.json({ error: "REASON_REQUIRED" }, 400);
  if (!doi.length) return c.json({ error: "KHONG_CO_DONG_MO" }, 409);
  const now = nowVN();
  const stmts: D1PreparedStatement[] = [];
  for (const r of doi) {
    const du = (r.sl_kh ?? 0) - r.da_ve;
    if (du > 1e-9) stmts.push(...(await catKeHoach(db, r.id, id, r.da_ve, u.email, now, "Kết thúc sớm cả PO — SL đặt về SL đã về")));
    stmts.push(
      db.prepare(
        `UPDATE eo_item SET current_qty = ?, line_status = ?, sl_dat_truoc_kts = ?, ket_thuc_som_at = ?, ket_thuc_som_by = ?, ket_thuc_som_ly_do = ?,
           post_issue_status = CASE WHEN ? = 1 AND post_issue_status = 'PENDING' THEN NULL ELSE post_issue_status END,
           updated_by = ?, updated_at = ? WHERE id = ?`,
      ).bind(r.da_ve, r.da_ve > 0 ? "ACTIVE" : "CANCELLED_LINE", r.current_qty, now, u.email, reason, r.da_ve > 0 ? 0 : 1, u.email, now, r.id),
      eventStmt(db, { entity_type: "eo_item", entity_id: r.id, eo_id: id, event_type: "KET_THUC_SOM", user_email: u.email, at: now,
        before: { qty: r.current_qty }, after: { qty: r.da_ve }, metadata: { reason, pham_vi: "PO", chua_ve: r.da_ve <= 0 } }),
    );
  }
  stmts.push(eventStmt(db, { entity_type: "eo", entity_id: id, eo_id: id, event_type: "KET_THUC_SOM_PO", user_email: u.email, at: now,
    metadata: { reason, so_dong: doi.length, dong: doi.map((r) => ({ id: r.id, part_code: r.part_code, truoc: r.current_qty, sau: r.da_ve })) } }));
  await db.batch(stmts);
  // dong chua ve bi huy -> doi khop AMIS cua PO (giong huy dong / ket thuc som theo ma)
  const coHuy = doi.some((r) => r.da_ve <= 0) && !!eo.approval_code;
  if (coHuy) await recomputeMatch(db, [String(eo.approval_code)]);
  await bumpVersions(db, coHuy ? ["eo", "amis"] : ["eo"]);
  return c.json({ ok: true, so_dong: doi.length });
});

// ------------------------------------------------------------------ POST /items/:itemId/reject-post-issue
// Tu choi dong them sau ban hanh: chi nguoi duyet cuoi cua EO / Admin, bat buoc ly do. Dong -> huy (SL 0), xoa mem ke hoach.
app.post("/items/:itemId/reject-post-issue", async (c) => {
  const itemId = Number(c.req.param("itemId"));
  const b = (await c.req.json().catch(() => ({}))) as { reason?: string };
  const reason = String(b.reason ?? "").trim();
  if (!reason) return c.json({ error: "REASON_REQUIRED" }, 400);
  const row = await c.env.DB.prepare(
    "SELECT i.*, e.final_approver_email, e.approval_code, e.trang_thai eo_status FROM eo_item i JOIN eo e ON e.id = i.eo_id WHERE i.id = ?",
  ).bind(itemId).first<any>();
  if (!row) return c.json({ error: "NOT_FOUND" }, 404);
  const u = c.get("user");
  if (u.email !== row.final_approver_email && u.vai_tro !== "Admin") return c.json({ error: "ONLY_FINAL_APPROVER" }, 403);
  if (row.post_issue_status !== "PENDING") return c.json({ error: "NOT_PENDING" }, 409);
  const now = nowVN();
  await c.env.DB.batch([
    c.env.DB.prepare(
      `UPDATE eo_item SET post_issue_status = NULL, line_status = 'CANCELLED_LINE', current_qty = 0,
         post_issue_rejected_by = ?, post_issue_rejected_at = ?, post_issue_reject_reason = ?, updated_by = ?, updated_at = ? WHERE id = ?`,
    ).bind(u.email, now, reason, u.email, now, itemId),
    c.env.DB.prepare("UPDATE item_plan SET deleted_at = ?, deleted_by = ? WHERE eo_item_id = ? AND deleted_at IS NULL").bind(now, u.email, itemId),
    eventStmt(c.env.DB, { entity_type: "eo_item", entity_id: itemId, eo_id: row.eo_id, event_type: "REJECT_POST_ISSUE_ITEM", user_email: u.email, at: now, before: { qty: row.current_qty }, after: { qty: 0 }, metadata: { reason } }),
  ]);
  if (row.approval_code) await recomputeMatch(c.env.DB, [row.approval_code]);
  await bumpVersions(c.env.DB, ["eo", "amis"]);
  return c.json({ ok: true });
});

export default app;
