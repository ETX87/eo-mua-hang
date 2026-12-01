/**
 * CHE DO DU LIEU MAU (?mau=1) - dot 0 ke hoach "giong 100% demo" (../KE_HOACH_GIONG_DEMO_100.md):
 * app dung DUNG du lieu gia cua demo (demoData.ts, hat giong co dinh) de chup anh so tung diem anh voi demo.
 * - Bat: them ?mau=1 vao duong dan (nho trong sessionStorage), tat: ?mau=0.
 * - CHI chay o may phat trien (localhost) va ban xem thu (*.workers.dev khac ban that) - ban that muahang.dichvu3t.workers.dev luon tat.
 * - API co du lieu mau -> tra du lieu mau; API chua co -> goi API that nhu thuong (man chua chuyen thi khong so anh).
 */
import * as D from "./demoData";

const BAN_THAT = "muahang.dichvu3t.workers.dev";
/** hom nay (che do mau = ngay cua du lieu demo) */
export const homNayMau = () => D.iso(D.TODAY) as string;
export function laMau(): boolean {
  if (typeof window === "undefined") return false;
  const h = window.location.hostname;
  const choPhep = h === "localhost" || h === "127.0.0.1" || (h.endsWith(".workers.dev") && h !== BAN_THAT);
  if (!choPhep) return false;
  const q = new URLSearchParams(window.location.search).get("mau");
  if (q === "1") sessionStorage.setItem("mau", "1");
  if (q === "0") sessionStorage.removeItem("mau");
  return sessionStorage.getItem("mau") === "1";
}

const VIEC = D.VIEC as { k: string; c: number; loi: number }[];
const v = (k: string) => VIEC.find((x) => x.k === k)!;
const PO = D.PO as any[];
const LOI = D.LOI as any[];

// ---------- chi tiet PO (dot 2): tai tao dung du lieu demo ve luc ve man po-detail (hat giong ngau nhien = 7, xem chup_demo.py) ----------
const ME_EMAIL = "nguyen.lan@3t.vn";
function rng(seed = 7) {
  let S = seed;
  const R = () => (S = (S * 16807) % 2147483647) / 2147483647;
  return { pick: <T,>(a: T[]) => a[Math.floor(R() * a.length)], rint: (a: number, b: number) => a + Math.floor(R() * (b - a + 1)) };
}
const GD_K = ["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8"];
const idxPo = (p: any) => (p.gd === "XONG" ? 8 : GD_K.indexOf(p.gd));
/** demo ve the Tien trinh truoc: moi giai doan da toi pick(NGUOI) 1 lan (danh sach Xem chi tiet) -> bo qua cung so lan rut */
function sauTienTrinh(p: any) { const g = rng(); for (let i = 0; i < 8; i++) if (i <= idxPo(p)) g.pick(D.NGUOI as string[]); return g; }
const dongPo = (p: any) => (D.DONG as any[]).filter((x) => x.poId === p.id);
const ttEo = (gd: string) => (gd === "G1" ? "DRAFT" : gd === "G2" ? "IN_REVIEW" : gd === "G3" ? "WAITING_FINAL_APPROVAL" : "ISSUED");

function eoMau(id: number) {
  const p = PO[id - 1]; if (!p) return undefined;
  const ds = dongPo(p);
  // nhat ky demo NK(p): mang su kien (2 lan pick) roi moi muc rint gio + phut
  const g = sauTienTrinh(p);
  const ev: [string, string, string, number][] = [["duyet", "Tạo EO & gửi trình", p.nguoi, -20], ["duyet", "Thẩm định đồng ý", g.pick(D.NGUOI as string[]), -18], ["duyet", "Duyệt mua", p.duyet, -16],
    ["kehoach", "Ban hành PO " + (p.po || ""), "Hệ thống", -15], ["mail", "Gửi đơn NCC " + p.ncc, p.nguoi, -14], ["kehoach", "Cập nhật ngày DK 3 dòng", p.nguoi, -9],
    ["loi", "Ghi lỗi ER.MH-004 · Quá ngày DK", "Hệ thống", -3], ["mail", "Push NCC (thứ 4)", p.nguoi, -2], ["binhluan", '"NCC hẹn giao bù thứ 6"', g.pick(D.NGUOI as string[]), -1]];
  const events = ev.map(([n, h, ai, dd], i) => ({ id: i + 1, event_type: "MAU", mau_nhom: n, mau_h: h, user_email: ai,
    created_at: `${D.addD(dd)} ${String(g.rint(8, 17)).padStart(2, "0")}:${String(g.rint(0, 59)).padStart(2, "0")}:00` }));
  const items = ds.map((x) => ({ id: x.id, part_code: x.ma, part_name: x.ten, reason: x.sp, warehouse: x.kho, supplier: x.ncc, current_qty: x.dat, da_dat: x.ve,
    chua_dat: Math.max(0, x.dat - x.ve), don_gia_du_kien: x.gia, line_status: "ACTIVE", post_issue_status: x.sauBH ? "PENDING" : null, ghi_chu: null, created_at: p.tao }));
  return {
    eo: { id: p.id, eo_code: p.eo, approval_code: p.po || null, tieu_de: p.td, trang_thai: ttEo(p.gd), created_by: p.nguoi, final_approver_email: p.duyet,
      issued_at: p.ngBh || null, created_at: p.tao, phong_ban: p.pb, loai_hinh: p.lh, current_submission_id: 1 },
    items, tong: { so_dong: p.dong, tong_sl_dat: p.dat, sl_da_dat: p.ve, sl_chua_dat: p.dat - p.ve, tong_tien_du_kien: p.tien },
    submissions: [{ id: 1, status: p.choToi ? "PENDING" : "APPROVED" }],
    approvals: p.choToi ? [{ id: 1, submission_id: 1, status: "PENDING", approver_email: ME_EMAIL, step_type: "FINAL" }] : [],
    plans: [], comments: [], events,
    files: [`Bao_gia_${String(p.ncc).replace(/ /g, "_")}.pdf`, "Danh_sach_LK.xlsx", "Xac_nhan_NCC.png"].map((f, i) => ({ id: i + 1, file_name: f, uploaded_by: p.nguoi, uploaded_at: D.addD(-i - 3), drive_url: "#" })),
  };
}
function boSungMau(id: number) {
  const p = PO[id - 1]; if (!p) return undefined;
  const ds = dongPo(p);
  const g = sauTienTrinh(p);
  // tab Hang ve MISA demo: moi dong da ve 1 phieu (rint so CT, rint ngay, pick doi chieu)
  const phieu = ds.filter((x) => x.ve).map((x, i) => ({ id: i + 1, doc_no: "NK" + g.rint(10000, 99999), doc_date: D.addD(-g.rint(1, 12)), part_code: x.ma, qty_in: x.ve,
    matched_eo_item_id: x.id, match_status: "MATCHED_EO", mau_tt: g.pick(["Khớp", "Khớp", "Lệch SL", "Khớp"]) }));
  const ceoMa: Record<string, string> = { "ER.MH-201": "LUI", "ER.MH-202": "XA", "ER.MH-203": "LOI" };
  return {
    theo_doi: ds.map((x, i) => ({ item_id: x.id, ngay_du_kien_gan_nhat: x.dk || null, so_lan_lui: x.dkLan, ngay_nm_cam_ket: x.dk ? D.addD(-2) : null, han_ngay_du_kien: x.han,
      ap_dung: true, nguoi_dat: p.gd === "G5" ? ME_EMAIL : p.nguoi, tinh_trang: p.gd === "G5" ? "CHO_NDK" : "CHO_HANG",
      ceo_ly_do: p.ceo && i === 0 ? [(D.CEO_T as any)[p.ceo]] : [], ceo_chi_tiet: p.ceo && i === 0 ? [{ ma: ceoMa[p.ceo] }] : [] })),
    loi: ds.flatMap((x) => x.loi).map((l: any) => ({ id: l.id, eo_item_id: l.dongId, ma_loi: l.ma, ten_ma: l.ten, ben: l.ben, buoc: l.gd, doi_tac: x0(l, ds).ncc, nguoi_vp: l.ai, tinh: true,
      trang_thai: ["CHO", "QUA_HAN", "VI_PHAM"].includes(l.tt) ? "CHO_GIAI_TRINH" : "DA_GIAI_TRINH", han: l.luc, created_at: l.luc, mau_tt: l.tt, mau_han: l.han,
      giai_trinh_id: l.tt === "DA_GT" ? l.gt ?? null : null, quy_tac: "MAU" })),
    giai_trinh: [], push: [], mail: [], phieu_nhap: [], phieu_khong_khop: [], cho_duyet: [], canh_bao: [], phieu_amis: phieu, ke_hoach_huy: [],
  };
}
const x0 = (l: any, ds: any[]) => ds.find((x) => x.id === l.dongId) ?? {};
function sdhMau(id: number) {
  const p = PO[id - 1]; if (!p) return undefined;
  const idx = idxPo(p);
  const ngay = (i: number) => `${D.addD(-30 + i * 4 + (p.id % 5))} 17:00:00`;
  return { giai_doan: [], sla: {}, rows: dongPo(p).map((x) => ({ item_id: x.id, gd_hien_tai: x.gd,
    moc: Object.fromEntries(GD_K.map((k, i) => [k, { bd: ngay(Math.max(0, i - 1)), kt: i < idx ? ngay(i) : null, han: ngay(i) }])) })) };
}
function ycMau(id: number) {
  const p = PO[id - 1]; if (!p) return undefined;
  return { rows: (D.YC as any[]).filter((y) => y.poId === p.id).map((y) => { const ds = y.dongIds.map((i: number) => (D.DONG as any[])[i - 1]);
    return { id: y.id, ma: y.ma, loai: y.loai, item_ids: y.dongIds, du_lieu: { truoc: ds.map((x: any) => ({ part_code: x.ma, qty: x.dat })), ma_moi: y.maMoi, sl_moi: y.slMoi },
      ly_do_ma: y.lyMa, ly_do: y.lyDo, hinh_anh: Array.from({ length: y.anh }, () => ({ url: "#" })), nguoi_tao: y.nguoi, tao_luc: y.tao,
      nguoi_duyet: String(y.duyet).startsWith("Admin") ? null : y.duyet, trang_thai: y.tt, co_the_duyet: y.tt === "CHO_DUYET" && y.duyet === D.ME, mau_gio: y.gio,
      approval_code: p.po, eo_code: p.eo }; }) };
}

// ---------- danh sach (dot 3): PO, LK ton, loi, ca CEO ----------
const CHIP_MAU: Record<string, (p: any) => boolean> = {
  con_ton: (p) => p.gd !== "XONG", cho_toi_duyet: (p) => p.choToi,
  po_cho_gt: (p) => LOI.some((l) => l.poId === p.id && l.tt === "CHO"), po_qua_han: (p) => LOI.some((l) => l.poId === p.id && l.tt === "QUA_HAN"),
  po_tinh_vp: (p) => LOI.some((l) => l.poId === p.id && l.tt === "VI_PHAM"),
  po_do: (p) => p.gd !== "XONG" && (p.ceo || (p.ngayDK && p.ngayDK < D.iso(D.TODAY))),
};
function dsEoMau(qs: URLSearchParams) {
  const f = CHIP_MAU[qs.get("chip") ?? ""] ?? (() => true);
  return { rows: PO.filter(f).map((p) => ({ id: p.id, eo_code: p.eo, approval_code: p.po || null, tieu_de: p.td, trang_thai: ttEo(p.gd), created_by: p.nguoi,
    final_approver_email: p.duyet, created_at: p.tao, issued_at: p.ngBh || null, so_dong: p.dong, tong_sl: p.dat, sl_ve: p.ve, doi_tac_po: p.ncc, tien_dk: p.tien,
    ndk_som: p.ngayDK || null, moc_po: p.gd, ceo_ma: p.ceo, vp: { cho: p.loiCho }, phieu_cho_toi_id: p.choToi ? p.id : null, loai_hinh: p.lh, phong_ban: p.pb })), total: 0 };
}
function sdhTatCaMau() {
  const lkTon = new Set((D.lkTon as any[]).map((x) => x.id));
  const rows = (D.DONG as any[]).map((x) => { const p = PO[x.poId - 1];
    return { item_id: x.id, eo_id: x.poId, ma_phe_duyet: p.po || null, eo_code: p.eo, part_code: x.ma, part_name: x.ten, gd_hien_tai: x.gd, doi_tac: x.ncc, kho: x.kho,
      nguoi_tao: x.nguoi, so_luong_dat: x.dat, so_luong_con_thieu: x.dat - x.ve, ngay_du_kien_gan_nhat: x.dk || null, so_lan_lui: x.dkLan, so_loi: x.loi.length,
      cho_duyet_sau_bh: !!x.sauBH, trang_thai_don_hang: lkTon.has(x.id) ? (x.ve ? "Chưa đủ hàng" : "Hàng chưa về") : "Kết thúc", theo_doi: true, ap_dung: true }; });
  return { giai_doan: [], sla: {}, rows, seq: 0, epoch: "mau", reset: true, now: [] };
}
function caCeoMau() {
  const g = rng();
  return { quan_ly: true, rows: PO.filter((p) => p.ceo).map((p) => ({ item_id: p.id * 1000, eo_id: p.id, po: p.po || p.eo, ma_lk: "", ten_lk: "", kho: p.kho, doi_tac: p.ncc,
    nguoi_dat: p.nguoi, so_lan_lui: g.rint(1, 5), im_lang: g.rint(0, 12), thuc7: g.rint(0, 4), so_loi_cho_gt: p.loiCho, so_loi: p.loiCho, ton: 0, nhac: 0,
    ma_ceo: [{ ma: p.ceo, ten: "", nguong: "", gia_tri: "", chi_tiet: [] }], muc_xu_ly: "RAT_HOT", ly_do_xu_ly: [], phan_hoi_tt: null, gt_nd: null })) };
}
function ycTatCaMau() {
  return { rows: (D.YC as any[]).map((y) => ({ id: y.id, ma: y.ma, loai: y.loai, item_ids: y.dongIds, trang_thai: y.tt })) };
}

/** du lieu mau theo duong dan API (khong co = undefined -> goi API that) */
export function traMau(method: string, path: string): unknown {
  if (method !== "GET") return undefined;
  const p = path.split("?")[0];
  const qs = new URLSearchParams(path.split("?")[1] ?? "");
  let m: RegExpMatchArray | null;
  if (p === "/eo") return dsEoMau(qs);
  if (p === "/so-don-hang" && !qs.get("eo_id")) return sdhTatCaMau();
  if (p === "/ca-ceo") return caCeoMau();
  if (p === "/yeu-cau" && !qs.get("eo_id")) return ycTatCaMau();
  if (p === "/loi-po") return { luc: "", tat_ca: true, dong: [], loi: LOI.map((l) => ({ id: l.id, i: l.dongId, e: l.poId, ma: l.ma, ten: l.ten, ben: l.ben, gd: l.gd, ai: l.ai, tt: l.tt, ngay: l.luc })) };
  if ((m = p.match(/^\/eo\/(\d+)$/))) return eoMau(Number(m[1]));
  if ((m = p.match(/^\/xem\/eo\/(\d+)\/bo-sung$/))) return boSungMau(Number(m[1]));
  if (p === "/so-don-hang" && qs.get("eo_id")) return sdhMau(Number(qs.get("eo_id")));
  if (p === "/yeu-cau" && qs.get("eo_id")) return ycMau(Number(qs.get("eo_id")));
  switch (p) {
    case "/users/me":
      return { email: ME_EMAIL, ho_ten: D.ME, vai_tro: "Admin", trang_thai_duyet: "Da duyet" };
    case "/users/ten":
      return { [ME_EMAIL]: D.ME };
    case "/notifications/count":
      return { count: 3 };
    case "/viec-can-lam": {
      const items = [
        { key: "vi_pham", to: "/vi-pham?xem=cua_toi&tt=cho", label: "Lỗi của bạn cần giải trình (còn hạn)", count: v("gt").c, loi: v("gt").loi },
        { key: "theo_doi", to: "/viec-cua-toi", label: "Linh kiện đặt cần xử lý", count: v("dk").c + v("push").c + v("qdk").c, loi: v("qdk").loi,
          chi_tiet: [{ label: "Cần nhập ngày dự kiến (8h/16h LV)", count: v("dk").c }, { label: "Quá ngày dự kiến — cần ngày mới", count: v("qdk").c },
            { label: "Cần push đối tác hôm nay", count: v("push").c }] },
        { key: "yeu_cau", to: "/yeu-cau", label: "Phiếu yêu cầu thay đổi chờ bạn duyệt", count: v("yc").c, loi: v("yc").loi },
        { key: "duyet", to: "/eo?chip=cho_toi_duyet", label: "Phiếu chờ bạn duyệt", count: v("duyet").c, loi: v("duyet").loi },
        { key: "amis_khong_eo", to: "/amis?tab=chua-khop", label: "Chứng từ AMIS có mã EO nhưng không khớp dòng", count: 7 },
      ];
      return { items, tong: D.VIEC_TONG };
    }
    case "/eo/dem": {
      const moc: Record<string, number> = {};
      (D.poTon as any[]).forEach((x) => { moc[x.gd] = (moc[x.gd] ?? 0) + 1; });
      return {
        tat_ca: PO.length, con_ton: (D.poTon as any[]).length, lk_ton: (D.lkTon as any[]).length,
        cho_toi_duyet: PO.filter((x) => x.choToi).length, yc_cho_toi: (D.ycChoToi as any[]).length, po_ceo: PO.filter((x) => x.ceo).length,
        po_cho_gt: D.poSet((l: any) => l.tt === "CHO").size, po_qua_han: D.poSet((l: any) => l.tt === "QUA_HAN").size,
        po_tinh_vp: D.poSet((l: any) => l.tt === "VI_PHAM").size,
        po_do: PO.filter((x) => x.gd !== "XONG" && (x.ceo || (x.ngayDK && x.ngayDK < D.iso(D.TODAY)))).length,
        theo_moc: { tat_ca: moc },
      };
    }
    case "/loi-po/dem":
      return {
        "": D.poSet(() => true).size, "#lk": new Set(LOI.map((l) => l.dongId)).size, "#ma": new Set(LOI.map((l) => l.ma)).size,
        "#ai": new Set(LOI.map((l) => l.ai)).size, NCC: D.cnt((l: any) => l.ben === "NCC"), NOI_BO: D.cnt((l: any) => l.ben === "NOI_BO"),
        CHO: D.cnt((l: any) => l.tt === "CHO"), QUA_HAN: D.cnt((l: any) => l.tt === "QUA_HAN"), VI_PHAM: D.cnt((l: any) => l.tt === "VI_PHAM"),
      };
    case "/vi-pham/so-giai-trinh":
      return { tu_ngay: "2026-11-20", rows: (D.GTS as any[]).map((g) => ({ id: g.id })) };
    case "/amis/batches":
      return Array.from({ length: 5 }, (_, i) => ({ id: i + 1 }));
  }
  return undefined;
}
