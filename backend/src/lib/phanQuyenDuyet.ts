/**
 * MA TRAN PHAN QUYEN THAM DINH / DUYET theo loai hinh PO (v0.201, chu he thong 07/12/2026: "khi tao PO khoa cung cac phan quyen nay.
 * neu nguoi tao chon sai phan quyen, PO do se hien canh bao co the sai phan quyen").
 * NOI DINH NGHIA DUY NHAT - FE khong chep ma tran, chi goi POST /api/eo/kiem-tra-phan-quyen.
 *
 * Cach doc bang goc: moi O "Tham dinh" gom cac NHOM (moi dong / dau phay = 1 nhom BAT BUOC, PHAI co it nhat 1 nguoi);
 * dau "/" trong 1 nhom = HOAC (vd "TP/TN van hanh"). O "Duyet" = 1 nhom (nguoi duyet mua phai co 1 trong cac vai tro).
 * Khong chan gui trinh - chi tra ve danh sach canh bao, luu vao eo.canh_bao_pq.
 */

export const VAI_TRO_DUYET = {
  TP: "Trưởng phòng (TP)",
  GD_KHOI: "GĐ Khối",
  TRO_LY_VH: "Trợ lý vận hành",
  KT_KHO: "Kế toán kho",
  KHO: "Kho",
  TP_TN_VH: "TP/TN vận hành",
  KTT: "Kế toán trưởng (KTT)",
  GD_CTY: "GĐ Công ty",
} as const;
export type VaiTroDuyet = keyof typeof VAI_TRO_DUYET;
export const MA_VAI_TRO_DUYET = Object.keys(VAI_TRO_DUYET) as VaiTroDuyet[];

type Nhom = VaiTroDuyet[];
export interface QuyTacPq { ma: string; ten: string; thamDinh: Nhom[]; duyet: Nhom; canThamChieuD401?: boolean }

export const MA_TRAN_PQ: QuyTacPq[] = [
  { ma: "D2_D3", ten: "D2, D3", thamDinh: [["TP"], ["GD_KHOI"]], duyet: ["GD_CTY"] },
  { ma: "D101_103", ten: "D101, 102, 103", thamDinh: [["KT_KHO"]], duyet: ["TP_TN_VH", "TRO_LY_VH"] },
  { ma: "D401", ten: "D401 - Hạn mức tồn kho", thamDinh: [["TP"], ["GD_KHOI"], ["TRO_LY_VH"]], duyet: ["GD_CTY"] },
  { ma: "D6", ten: "D6 - Trả hàng", thamDinh: [["KHO"], ["KT_KHO"]], duyet: ["GD_CTY"] },
  { ma: "D402", ten: "D402 - Đơn bổ sung theo hạn mức D401", thamDinh: [["KT_KHO"], ["TP_TN_VH"]], duyet: ["KTT"], canThamChieuD401: true },
  { ma: "D501_502", ten: "D501, 502", thamDinh: [["KT_KHO"], ["TP_TN_VH"], ["KHO"]], duyet: ["KTT"] },
  { ma: "XXX_C", ten: "Mã đơn XXX/C", thamDinh: [["KT_KHO"], ["KTT"], ["KHO"]], duyet: ["GD_CTY"] },
  { ma: "D7", ten: "D7", thamDinh: [["TP"], ["GD_KHOI"]], duyet: ["GD_CTY"] },
];

/** Loai hinh (vd "PO.D101.KRF", "PO.D302.Khác", "PO.PS.D701.") -> quy tac. Ma co "/C" (don XXX/C) uu tien truoc so D. null = khong xep duoc. */
export function quyTacCuaLoaiHinh(loaiHinh: string | null | undefined): QuyTacPq | null {
  const s = String(loaiHinh ?? "").trim().toUpperCase();
  if (!s) return null;
  const tim = (ma: string) => MA_TRAN_PQ.find((q) => q.ma === ma) ?? null;
  if (/\/C\b/.test(s)) return tim("XXX_C");
  const m = s.match(/(?:^|[.\s_-])D(\d+)/);
  if (!m) return null;
  const n = Number(m[1]);
  if (n >= 101 && n <= 103) return tim("D101_103");
  if (n === 401) return tim("D401");
  if (n === 402) return tim("D402");
  if (n === 501 || n === 502) return tim("D501_502");
  const dau = Number(m[1][0]);
  if (dau === 2 || dau === 3) return tim("D2_D3");
  if (dau === 6) return tim("D6");
  if (dau === 7) return tim("D7");
  return null;
}

export const tachVaiTroDuyet = (csv: string | null | undefined): VaiTroDuyet[] =>
  String(csv ?? "").split(",").map((x) => x.trim()).filter((x): x is VaiTroDuyet => x in VAI_TRO_DUYET);
export const tenNhom = (nhom: Nhom) => nhom.map((k) => VAI_TRO_DUYET[k]).join(" hoặc ");
/** Ma phe duyet D401 duoc nhac trong noi dung / tieu de PO D402 (3TDO-NNNNNN). */
const MA_PD_RE = /3TDO-?\d{3,}/i;

export interface KetQuaPq {
  nhom: string | null; ten_nhom: string | null;
  yeu_cau: { tham_dinh: string[]; duyet: string } | null;
  /** vai tro hop le (FE danh dau ✓ nguoi phu hop trong o chon) */
  hop_le_tham_dinh: VaiTroDuyet[]; hop_le_duyet: VaiTroDuyet[];
  canh_bao: string[];
}

/**
 * Kiem tra 1 bo chon nguoi tham dinh / duyet mua theo ma tran. vaiTroCua: email(thuong) -> vai tro duyet; ten: email -> ten hien thi.
 * Thuan tuy (khong doc DB) de dung chung cho route gui trinh + kiem tra truc tiep o form.
 */
export function kiemTraPhanQuyen(
  p: { loai_hinh: string | null | undefined; tieu_de?: string | null; noi_dung?: string | null; reviewers: string[]; final: string | null | undefined },
  vaiTroCua: Record<string, VaiTroDuyet[]>,
  ten: (email: string) => string,
): KetQuaPq {
  const q = quyTacCuaLoaiHinh(p.loai_hinh);
  if (!q) {
    return {
      nhom: null, ten_nhom: null, yeu_cau: null, hop_le_tham_dinh: [], hop_le_duyet: [],
      canh_bao: p.loai_hinh ? [`Loại hình "${p.loai_hinh}" không thuộc nhóm nào trong bảng phân quyền (D2–D7, XXX/C) — không kiểm tra được người thẩm định / duyệt.`] : [],
    };
  }
  const cb: string[] = [];
  const rv = [...new Set(p.reviewers.map((x) => x.trim().toLowerCase()).filter(Boolean))];
  const vt = (e: string) => vaiTroCua[e] ?? [];
  const hopLeTD = [...new Set(q.thamDinh.flat())];
  // 1) moi nhom tham dinh bat buoc phai co it nhat 1 nguoi
  for (const nhom of q.thamDinh) {
    if (!rv.some((e) => vt(e).some((k) => nhom.includes(k)))) cb.push(`Thiếu người thẩm định vai trò ${tenNhom(nhom)} (nhóm ${q.ten}).`);
  }
  // 2) nguoi tham dinh khong co vai tro nao hop le cho nhom nay
  for (const e of rv) {
    if (!vt(e).some((k) => hopLeTD.includes(k))) {
      cb.push(`${ten(e)} không có vai trò thẩm định cho nhóm ${q.ten}${vt(e).length ? "" : " (chưa được gán vai trò duyệt)"}.`);
    }
  }
  // 3) nguoi duyet mua
  const fin = String(p.final ?? "").trim().toLowerCase();
  if (fin && !vt(fin).some((k) => q.duyet.includes(k))) {
    cb.push(`Người duyệt mua ${ten(fin)} không phải ${tenNhom(q.duyet)} (nhóm ${q.ten})${vt(fin).length ? "" : " — chưa được gán vai trò duyệt"}.`);
  }
  if (fin && rv.includes(fin)) cb.push(`${ten(fin)} vừa thẩm định vừa duyệt mua.`);
  // 4) D402 phai neu ro ma phe duyet D401 tham chieu
  if (q.canThamChieuD401 && !MA_PD_RE.test(`${p.tieu_de ?? ""} ${p.noi_dung ?? ""}`)) {
    cb.push("PO D402 chưa ghi mã phê duyệt D401 tham chiếu (3TDO-…) trong tiêu đề / nội dung.");
  }
  return {
    nhom: q.ma, ten_nhom: q.ten,
    yeu_cau: { tham_dinh: q.thamDinh.map(tenNhom), duyet: tenNhom(q.duyet) },
    hop_le_tham_dinh: hopLeTD, hop_le_duyet: q.duyet, canh_bao: cb,
  };
}

/** Doc vai tro duyet cua cac email (users + Gmail phu tro ve tai khoan chinh). */
export async function docVaiTroDuyet(db: D1Database, emails: string[]): Promise<Record<string, VaiTroDuyet[]>> {
  const ds = [...new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean))];
  if (!ds.length) return {};
  const ph = ds.map(() => "?").join(",");
  const rs = await db.prepare(
    `SELECT LOWER(u.email) email, u.vai_tro_duyet FROM users u WHERE LOWER(u.email) IN (${ph})
     UNION ALL
     SELECT LOWER(a.email), u.vai_tro_duyet FROM user_alias a JOIN users u ON u.email = a.user_email WHERE LOWER(a.email) IN (${ph})`,
  ).bind(...ds, ...ds).all<{ email: string; vai_tro_duyet: string | null }>();
  const out: Record<string, VaiTroDuyet[]> = {};
  for (const r of rs.results) out[r.email] = [...new Set([...(out[r.email] ?? []), ...tachVaiTroDuyet(r.vai_tro_duyet)])];
  return out;
}
