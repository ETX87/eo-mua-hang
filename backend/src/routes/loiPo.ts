import { Hono } from "hono";
import type { Env, AppVariables } from "../types";
import { nowVN } from "../lib/vnTime";
import { weekLabel } from "../lib/week";
import { isViewOnly, xemToanBoTheoDoi } from "../lib/eoAccess";
import { danhGiaQuyTac, layDongTheoDoi, LOI_TINH_TU } from "../lib/theoDoi";
import { dsLoiDayDu } from "../lib/baoCaoLoi";
import { layGiaiDoan } from "../lib/giaiDoan";

/**
 * GET /api/loi-po - man "Lỗi theo PO" (v0.138, Giam doc 2026-11-27: "1s phai biet ngay mac loi gi ... loi doi tac / noi bo ... loc theo ma loi ...
 * PO dat hang - LK trong PO - cac giai doan - loi theo tung giai doan - ai loi - noi bo / doi tac - SL dat / ve / thieu / ty le dap ung -
 * ai vi pham, vi pham loi gi, bao nhieu lan"). 1 payload phang, FE tu loc + gom (theo PO / ma loi / ai loi):
 *   dong: moi dong LK trong pham vi theo doi (PO ban hanh tu theo_doi_bo_qua_truoc) + giai doan hien tai + SL dat / ve / thieu
 *   loi : moi LAN loi (ban ghi tl_loi, dsLoiDayDu) tru loi "vi pham cu" da bo (AUTO:CU): ma ER.MH, giai doan (buoc), ben NCC / NOI_BO,
 *         ai loi (ben NCC = ten NCC, noi bo = nguoi phai giai trinh), trang thai CHO / VI_PHAM / DA_GT / KHAC_PHUC.
 * Pham vi xem giong man Vi pham: xem toan bo / chi xem -> tat ca; con lai: dong minh dat, loi cua minh, kho minh phu trach.
 */
const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

/** Pham vi xem (giong man Vi pham): xem toan bo / chi xem -> tat ca; con lai dong minh dat, loi cua minh, kho minh phu trach. */
function phamViXem(u: AppVariables["user"]) {
  const tatCa = xemToanBoTheoDoi(u) || isViewOnly(u);
  const khoCua = (u.khu_vuc_kho ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const thay = (nguoiDat: string | null, nguoiVp: string | null, kho: string) =>
    tatCa || nguoiDat === u.email || nguoiVp === u.email || (u.vai_tro === "Kho" && (khoCua.length === 0 || khoCua.includes(kho)));
  return { tatCa, thay };
}
/** v0.143 (chu he thong 2026-11-27 "Da chot bo loi tu truoc 20/11 roi ma? ... khong luu nguyen tac a?" - noi tiep v0.128 bo vi pham truoc dao tao 20/11):
 *  man Loi theo PO + so dem menu CHI tinh loi co MOC (han, khong co thi luc ghi) tu ngay dao tao 20/11/2026. Loi truoc moc (ke ca da giai trinh / tu khac phuc) khong hien. */
export { LOI_TINH_TU }; // v0.148: dinh nghia goc o lib/theoDoi
const tinhLoi = (l: any) => l.tu_dong !== "CU" && String(l.han ?? l.created_at) >= LOI_TINH_TU;
// v0.170 (chu he thong 30/11 "chia cam va do thanh 2 moc bang nhau theo gio LV, moc do khong qua 8h"): CHO = con han, con nhieu (cam) ·
// QUA_HAN = SAP HET HAN (con <= min(nua han, 8h LV), do) · VI_PHAM = da qua han / da chot (tim). Ten khoa QUA_HAN giu tu v0.169 de khong vo link.
const ttLoi = (l: any) => (l.vi_pham ? "VI_PHAM" : l.trang_thai === "CHO_GIAI_TRINH" ? (l.sap_het ? "QUA_HAN" : "CHO") : l.tu_dong ? "KHAC_PHUC" : "DA_GT");

/**
 * GET /dem (v0.142, chu he thong 2026-11-27 "loi theo PO cung chia theo cac menu phu"): SO PO co loi (v0.162, truoc la so lan) cho so dem menu phu / cap 2 (FE lib/nav.ts khoa "loi:...").
 * Khoa: "" tong · NCC / NOI_BO · CHO / VI_PHAM · "gd|G5" · "CHO|gd|G5" (v0.156, theo trang thai + giai doan) · "NCC|ER.MH-004" / "NOI_BO|ER.MH-003". Cung pham vi + cung bo "vi pham cu" (AUTO:CU) voi GET /.
 */
app.get("/dem", async (c) => {
  const { thay } = phamViXem(c.get("user"));
  const { rows } = await dsLoiDayDu(c.env);
  // v0.162 (chu he thong 30/11 "loi theo PO thi dem PO, khong dem don dat LK"): moi khoa = so PO (eo_id khac nhau), khong con so lan loi
  const po: Record<string, Set<number | string>> = {};
  for (const l of rows) {
    if (!tinhLoi(l) || !thay(l.nguoi_dat, l.nguoi_vp, l.kho)) continue;
    const tt = ttLoi(l);
    const keys = ["", l.ben, tt, `${l.ben}|${l.ma_loi}`, ...(l.buoc ? [`gd|${l.buoc}`, `${tt}|gd|${l.buoc}`] : [])];
    for (const k of keys) (po[k] ??= new Set()).add(l.eo_id as number);
    // v0.163 (chu he thong 30/11 "loi theo PO sao khong hien dem"): menu phu Theo linh kien / Theo ma loi / Theo ai loi = so LK / so ma / so nguoi-NCC
    (po["#lk"] ??= new Set()).add(l.eo_item_id as number);
    (po["#ma"] ??= new Set()).add(l.ma_loi);
    (po["#ai"] ??= new Set()).add(l.ben === "NCC" ? `NCC|${l.doi_tac ?? ""}` : String(l.nguoi_vp ?? ""));
  }
  return c.json(Object.fromEntries(Object.entries(po).map(([k, v]) => [k, v.size])));
});

// v0.181 (dot 5 - Dieu hanh › Nguyen nhan & xu huong): so loi tinh (tu 20/11/2026) theo tuan, 8 tuan gan nhat, tach noi bo / doi tac
app.get("/xu-huong", async (c) => {
  const { thay } = phamViXem(c.get("user"));
  const { rows } = await dsLoiDayDu(c.env);
  const homNay = nowVN().slice(0, 10);
  const ds: { l: string; k: string; nb: number; ncc: number }[] = [];
  for (let i = 7; i >= 0; i--) { const x = new Date(`${homNay}T00:00:00Z`); x.setUTCDate(x.getUTCDate() - 7 * i); const w = weekLabel(x.toISOString().slice(0, 10)); ds.push({ l: `T${w.wk}`, k: w.label, nb: 0, ncc: 0 }); }
  for (const l of rows) {
    if (!tinhLoi(l) || !thay(l.nguoi_dat, l.nguoi_vp, l.kho)) continue;
    const t = ds.find((x) => x.k === weekLabel(String(l.han ?? l.created_at).slice(0, 10)).label);
    if (t) { if (l.ben === "NCC") t.ncc++; else t.nb++; }
  }
  return c.json({ tuan: ds });
});

app.get("/", async (c) => {
  const u = c.get("user");
  await danhGiaQuyTac(c.env).catch((e) => console.error("danhGiaQuyTac", e));
  const [{ rows: loiAll }, dongAll, gd, users, lyDo] = await Promise.all([
    dsLoiDayDu(c.env), layDongTheoDoi(c.env, "tat_ca"), layGiaiDoan(c.env),
    c.env.DB.prepare("SELECT email, ho_ten FROM users").all<{ email: string; ho_ten: string }>(),
    // v0.159: ly do phat sinh cua dong (cot "Lý do PS" o cach xem Theo linh kien)
    c.env.DB.prepare("SELECT id, reason FROM eo_item WHERE reason IS NOT NULL AND reason <> ''").all<{ id: number; reason: string }>(),
  ]);
  const lyDoBy = new Map(lyDo.results.map((x) => [x.id, x.reason]));
  const { tatCa, thay } = phamViXem(u);
  const tenBy = new Map(users.results.map((x) => [x.email.toLowerCase(), x.ho_ten || x.email]));
  const ten = (e: string | null) => (e ? tenBy.get(e.toLowerCase()) ?? e : "");

  const loi = loiAll.filter((l) => tinhLoi(l) && thay(l.nguoi_dat, l.nguoi_vp, l.kho)).map((l) => {
    const tt = ttLoi(l);
    return {
      id: l.id as number, i: l.eo_item_id as number, e: l.eo_id as number, ma: l.ma_loi as string, ten: l.ten_ma as string, gd: (l.buoc as string | null) ?? "",
      ben: l.ben as "NCC" | "NOI_BO",
      ai: l.ben === "NCC" ? `NCC · ${l.doi_tac || "?"}` : ten(l.nguoi_vp),
      tt, ngay: String(l.han ?? l.created_at).slice(0, 10),
      // v0.180 (dot 4 man loi theo demo): han giai trinh + lan giai trinh (mo So giai trinh) + noi dung giai trinh
      han_gt: l.han_gt ? String(l.han_gt).slice(0, 16) : null, gt_id: l.gt_id ?? null, gt_nd: l.gt_noi_dung ?? null,
    };
  });
  const coLoi = new Set(loi.map((l) => l.i));
  const dong: Record<string, unknown>[] = dongAll.filter((d) => coLoi.has(d.item_id) || thay(d.nguoi_dat, null, d.kho)).map((d) => {
    const g = gd.map.get(d.item_id);
    return {
      i: d.item_id, e: d.eo_id, po: d.ma_phe_duyet || d.eo_code, lk: d.part_code, ten_lk: d.part_name, kho: d.kho, ncc: d.doi_tac ?? "", ly: lyDoBy.get(d.item_id) ?? "",
      nguoi_dat: ten(d.nguoi_dat), ngay_bh: (d.ngay_ban_hanh ?? "").slice(0, 10), gd: g?.gd_hien_tai ?? "", gd_ten: g?.gd_hien_tai_ten ?? "",
      dat: d.so_luong_dat ?? 0, ve: d.sl_nhap_amis ?? 0, thieu: d.so_luong_con_thieu ?? 0,
      // v0.146: dong dang ton QUA HAN (tre han giai doan hien tai / qua ngay DK / tre nhap ngay DK) -> to mau cam
      tre: !!g && !["XONG", "HUY"].includes(g.gd_hien_tai) && (!!g.gd_tre || ["QUA_HAN_NDK", "TRE_NDK"].includes(d.tinh_trang)),
    };
  });
  // dong co loi nhung ngoai pham vi theo doi (R5 cham duyet o PO chua ban hanh) -> dong toi thieu tu ban ghi loi
  const daCo = new Set(dong.map((d) => d.i as number));
  for (const l of loiAll) {
    if (!coLoi.has(l.eo_item_id) || daCo.has(l.eo_item_id)) continue;
    daCo.add(l.eo_item_id);
    dong.push({ i: l.eo_item_id, e: l.eo_id, po: l.approval_code || l.eo_code, lk: l.part_code, ten_lk: l.part_name, kho: l.kho, ncc: l.doi_tac ?? "",
      nguoi_dat: ten(l.nguoi_dat), ngay_bh: "", gd: "G3", gd_ten: "Duyệt mua & ban hành", dat: l.so_luong_dat ?? 0, ve: l.sl_ve ?? 0, thieu: l.so_luong_dat ?? 0 });
  }
  // v0.146 (chu he thong "PO da huy to mau ... PO da xong mau xanh la, dang ton qua han mau cam" + cot trang thai PO): trang thai EO cua moi PO
  const eoIds = [...new Set(dong.map((x) => x.e as number))];
  const eoRs = eoIds.length ? (await c.env.DB.prepare("SELECT id, trang_thai, tieu_de FROM eo WHERE id IN (SELECT value FROM json_each(?))")
    .bind(JSON.stringify(eoIds)).all<{ id: number; trang_thai: string; tieu_de: string | null }>()).results : [];
  const ttEo: Record<number, string> = Object.fromEntries(eoRs.map((x) => [x.id, x.trang_thai]));
  // v0.180: tieu de PO (cot "Tieu de" man Loi theo PO kieu demo)
  const tdEo: Record<number, string> = Object.fromEntries(eoRs.map((x) => [x.id, x.tieu_de ?? ""]));
  return c.json({ luc: nowVN(), tat_ca: tatCa, dong, loi, tinh_tu: LOI_TINH_TU, tt_eo: ttEo, td_eo: tdEo });
});

export default app;
