import { I } from "./icons";

/** Menu cap 2 (v0.129): giai doan / nhom con cua 1 menu phu. dem = khoa so dem (xem AppShell demCua); anRong = an khi dem = 0. */
export interface NavCap2 { to: string; label: string; dem?: string; anRong?: boolean }
/** Menu phu cap 1. to co ?query: active khi moi tham so trong to khop URL. con = menu cap 2 (chi hien duoi menu cap 1 dang chon). */
/** v0.169: mau so dem - cam = cho giai trinh (con han), do = qua han giai trinh, tim = tinh vi pham (da chot) */
export type MauDem = "cam" | "do" | "tim" | "red";
/** v0.173 (khung 3 cot): nhom = tieu de nhom o cot 2 (chu nho viet hoa) - muc lien tiep cung nhom dung chung 1 tieu de */
export interface NavCon { to: string; label: string; icon: keyof typeof I; dem?: string; mau?: MauDem; con?: NavCap2[]; nhom?: string;
  /** tieu de thanh tren khi muc nay dang chon (mac dinh "<tienTo menu goc> · <label>") */
  tieuDe?: string }
export interface NavItem {
  to: string;
  label: string;
  /** v0.177: tien to tieu de thanh tren (vd "Don PO" -> "Don PO · LK ton"); khong co = chi ten muc */
  tienTo?: string;
  /** v0.177: nam cuoi thanh icon (sau Thong bao / Huong dan) */
  day?: boolean;
  icon: keyof typeof I;
  section?: string;
  /** backend chan bang requireAdmin -> an voi vai tro khac */
  adminOnly?: boolean;
  /** v0.163: so dem xam cua menu goc (hien khi nhom thu gon), khoa nhu NavCon.dem */
  dem?: string;
  /** menu phu cap 1 (menu goc = nhom; bam ten menu goc = mo trang dau + xo / thu nhom) */
  children?: NavCon[];
}

/**
 * Cap 2 cua cac nhom PO = MOC TIEN TRINH PO (backend routes/eo.ts MOC_PO / mocPo): bam = /eo?chip=..&moc=G.. -> danh sach Don PO
 * tu loc cot "Tiến trình". So dem: GET /api/eo/dem theo_moc[chip][moc]. Nhom "Theo PO" dung chip tat_ca (gom ca PO da xong / huy).
 */
export const MOC_PO_MENU: { k: string; l: string }[] = [
  { k: "G1", l: "G1 · Lập (nháp / trả về)" }, { k: "G2", l: "G2 · Thẩm định" }, { k: "G3", l: "G3 · Duyệt mua" },
  { k: "G5", l: "G5 · Chờ ngày DK" }, { k: "G6", l: "G6 · Chờ hàng" }, { k: "G8", l: "G8 · Giao bù đến đủ" },
  { k: "XONG", l: "✓ Đủ hàng" }, { k: "TU_CHOI", l: "Từ chối" }, { k: "DA_HUY", l: "Đã hủy" },
];
const mocCua = (chip: string, anRong: boolean, chi?: string[]): NavCap2[] =>
  MOC_PO_MENU.filter((m) => !chi || chi.includes(m.k)).map((m) => ({ to: `/eo?chip=${chip}&moc=${m.k}`, label: m.l, dem: `${chip}:${m.k}`, anRong }));
/** Cap 2 "Theo LK" = 8 giai doan cua dong linh kien (backend lib/giaiDoan) - /don-hang?gd=G.. */
const GD_LK: NavCap2[] = [
  ["G1", "Lập & trình EO"], ["G2", "Thẩm định"], ["G3", "Duyệt mua & ban hành"], ["G4", "Gửi đơn NCC"], ["G5", "Chờ ngày DK"],
  ["G6", "Chờ giao hàng"], ["G7", "Nhập kho"], ["G8", "Giao bù đến đủ"],
].map(([k, l]) => ({ to: `/don-hang?gd=${k}`, label: `${k} · ${l}` }));
/** Cap 2 cua menu Vi pham = BUOC / loai loi (quy tac) - /vi-pham?..&qt=R.. */
const QT_VP: [string, string][] = [["R5", "G2–G3 · Chậm duyệt"], ["R3", "G4 · Không thúc NCC"], ["R1", "G5 · Chưa có ngày DK"], ["R4", "G6 · Quá ngày DK"], ["TAY", "Lỗi ghi tay"]];
const qtCua = (base: string, chi?: string[]): NavCap2[] =>
  QT_VP.filter(([k]) => !chi || chi.includes(k)).map(([k, l]) => ({ to: `${base}${base.includes("?") ? "&" : "?"}qt=${k}`, label: l }));

/** Cap 2 "Lỗi theo PO": giai doan phat sinh loi (gd = buoc cua ma loi) + ma loi theo ben chiu (an khi = 0 lan). */
const GD_TEN_LOI: [string, string][] = [["G1", "Lập EO"], ["G2", "Thẩm định"], ["G3", "Duyệt mua"], ["G4", "Gửi / thúc NCC"], ["G5", "Chờ ngày DK"], ["G6", "Chờ giao hàng"], ["G7", "Nhập kho"], ["G8", "Giao bù"]];
const GD_LOI: NavCap2[] = GD_TEN_LOI.map(([k, l]) => ({ to: `/loi-po?xem=gd&gd=${k}`, label: `${k} · ${l}`, dem: `loi:gd|${k}`, anRong: true }));
/** v0.156 (chu he thong 28/11 "duoi menu phu can giai trinh => menu phu cap 2: theo giai doan"): G1..G8 chi dem loi CHO giai trinh (khoa "loi:CHO|gd|Gx"). */
const GD_LOI_CHO: NavCap2[] = GD_TEN_LOI.map(([k, l]) => ({ to: `/loi-po?tt=CHO&gd=${k}`, label: `${k} · ${l}`, dem: `loi:CHO|gd|${k}`, anRong: true }));
const MA_LOI_MENU: [string, string][] = [
  ["ER.MH-001", "001 · Chưa có ngày DK (8h)"], ["ER.MH-002", "002 · Chưa có ngày DK (16h)"], ["ER.MH-003", "003 · Không thúc NCC"],
  ["ER.MH-004", "004 · Quá ngày DK"], ["ER.MH-005", "005 · Chậm duyệt"], ["ER.MH-101", "101 · NCC không phản hồi"], ["ER.MH-102", "102 · NCC báo trễ"],
  ["ER.MH-103", "103 · NCC hết hàng"], ["ER.MH-104", "104 · Đặt sai"], ["ER.MH-105", "105 · Chậm duyệt (ghi tay)"], ["ER.MH-199", "199 · Lỗi khác"],
];
const maLoiCua = (ben: "NCC" | "NOI_BO"): NavCap2[] =>
  MA_LOI_MENU.map(([ma, l]) => ({ to: `/loi-po?ben=${ben}&ma=${ma}`, label: l, dem: `loi:${ben}|${ma}`, anRong: true }));

/**
 * v0.177 (dot 1 "giong 100% demo" - ../KE_HOACH_GIONG_DEMO_100.md): menu = DUNG menu cua demo duoc duyet (NAV trong demo-full-eo-mua-hang.html):
 * label = chu o thanh icon + tieu de cot 2; tienTo = tien to tieu de thanh tren ("Don PO · LK ton"); nhom = tieu de nhom cot 2; day = nam cuoi thanh icon.
 * So dem (dem): khoa /eo/dem, "loi:.." = /loi-po/dem, "viec:.." = /viec-can-lam (AppShell demCua). mau = mau so (cam / do / tim / red).
 */
export const NAV: NavItem[] = [
  { to: "/", label: "Tổng quan", icon: "home", children: [
    { to: "/", label: "Tổng quan", icon: "home", tieuDe: "Tổng quan" },
    { to: "/dieu-hanh", label: "Điều hành", icon: "trend", tieuDe: "Điều hành", con: [
      { to: "/dieu-hanh?tab=tong", label: "Kết luận & sức khoẻ" }, { to: "/dieu-hanh?tab=bang", label: "Trách nhiệm NCC / nội bộ" }, { to: "/dieu-hanh?tab=nong", label: "Điểm nóng" },
      { to: "/dieu-hanh?tab=po", label: "Theo PO" }, { to: "/dieu-hanh?tab=nguoi", label: "Theo người" }, { to: "/dieu-hanh?tab=ncc", label: "Theo NCC" },
      { to: "/dieu-hanh?tab=nn", label: "Nguyên nhân & xu hướng" }, { to: "/dieu-hanh?tab=duyet", label: "Duyệt đang treo" },
    ] },
    { to: "/don-hang?tab=bao-cao&bc=giai-doan", label: "Giai đoạn đơn hàng", icon: "trend", nhom: "Báo cáo đặt LK", tieuDe: "Báo cáo · Giai đoạn đơn hàng" },
    { to: "/don-hang?tab=bao-cao&bc=tien-do-tuan", label: "Tiến độ tuần (KH KRF)", icon: "calendar", nhom: "Báo cáo đặt LK", tieuDe: "Báo cáo · Tiến độ tuần (KH KRF)" },
    { to: "/don-hang?tab=bao-cao&bc=dap-ung", label: "Đáp ứng theo đối tác", icon: "trend", nhom: "Báo cáo đặt LK", tieuDe: "Báo cáo · Đáp ứng theo đối tác" },
    { to: "/don-hang?tab=bao-cao&bc=luy-ke-nam", label: "Lũy kế năm", icon: "trend", nhom: "Báo cáo đặt LK", tieuDe: "Báo cáo · Lũy kế năm" },
  ] },
  // Viec cua toi: cot 2 = tat ca viec + theo loai viec (demo VIEC) - so dem tu /viec-can-lam
  { to: "/viec-cua-toi", label: "Việc tôi", tienTo: "Việc của tôi", icon: "check", dem: "viec:tong", children: [
    { to: "/viec-cua-toi", label: "Tất cả việc", icon: "check", dem: "viec:tong", mau: "red", tieuDe: "Việc của tôi" },
    // v0.195 (chu he thong 03/12 "PO cho toi duyet uu tien len tren, them PO cho tham dinh, cho duyet them lk"): nhom Duyet dung dau
    { to: "/eo?chip=cho_toi_duyet&tu=viec", label: "PO chờ tôi duyệt", icon: "check", dem: "viec:duyet", mau: "red", nhom: "Chờ tôi duyệt" },
    { to: "/eo?chip=cho_toi_duyet&moc=G2&tu=viec", label: "PO chờ thẩm định", icon: "check", dem: "viec:td", mau: "red", nhom: "Chờ tôi duyệt" },
    { to: "/eo?chip=sau_bh_cho_toi&tu=viec", label: "Chờ duyệt thêm LK", icon: "check", dem: "viec:sbh", mau: "red", nhom: "Chờ tôi duyệt" },
    { to: "/yeu-cau?tu=viec", label: "Duyệt yêu cầu hủy / đổi mã", icon: "edit", dem: "viec:yc", mau: "red", nhom: "Chờ tôi duyệt" },
    { to: "/viec-cua-toi?loai=gt", label: "Giải trình lỗi", icon: "edit", dem: "viec:gt", mau: "red", nhom: "Theo loại việc" },
    { to: "/viec-cua-toi?loai=dk", label: "Nhập ngày dự kiến", icon: "edit", dem: "viec:dk", mau: "red", nhom: "Theo loại việc" },
    { to: "/viec-cua-toi?loai=push", label: "Push NCC hôm nay", icon: "edit", dem: "viec:push", nhom: "Theo loại việc" },
    { to: "/viec-cua-toi?loai=qdk", label: "Quá ngày DK — ngày mới", icon: "edit", dem: "viec:qdk", mau: "red", nhom: "Theo loại việc" },
  ] },
  { to: "/loi-po", label: "Lỗi PO", tienTo: "Lỗi theo PO", icon: "trend", dem: "loi:QUA_HAN", children: [
    { to: "/loi-po", label: "Theo PO", icon: "clipboard", dem: "loi:", nhom: "Cách xem" },
    { to: "/loi-po?xem=gd", label: "Theo giai đoạn", icon: "trend", dem: "loi:", con: GD_LOI, nhom: "Cách xem" },
    { to: "/loi-po?xem=lk", label: "Theo linh kiện", icon: "list", dem: "loi:#lk", nhom: "Cách xem" },
    { to: "/loi-po?xem=ma", label: "Theo mã lỗi", icon: "tag", dem: "loi:#ma", nhom: "Cách xem" },
    { to: "/loi-po?xem=ai", label: "Theo ai lỗi", icon: "users", dem: "loi:#ai", nhom: "Cách xem" },
    { to: "/loi-po?ben=NCC", label: "Lỗi đối tác", icon: "user", dem: "loi:NCC", con: maLoiCua("NCC"), nhom: "Theo bên" },
    { to: "/loi-po?ben=NOI_BO", label: "Lỗi nội bộ", icon: "home", dem: "loi:NOI_BO", con: maLoiCua("NOI_BO"), nhom: "Theo bên" },
    { to: "/loi-po?tt=CHO", label: "Cần giải trình", icon: "edit", dem: "loi:CHO", mau: "cam", con: GD_LOI_CHO, nhom: "Trạng thái" },
    { to: "/loi-po?tt=QUA_HAN", label: "Sắp hết hạn GT", icon: "clock", dem: "loi:QUA_HAN", mau: "do", nhom: "Trạng thái" },
    { to: "/loi-po?tt=VI_PHAM", label: "Tính vi phạm", icon: "x", dem: "loi:VI_PHAM", mau: "tim", nhom: "Trạng thái" },
    { to: "/vi-pham", label: "Giải trình & nhắc", icon: "bell", con: qtCua("/vi-pham?tt=cho"), nhom: "Xử lý" },
    { to: "/vi-pham?tt=xl", label: "Đã xử lý", icon: "check", con: qtCua("/vi-pham?tt=xl"), nhom: "Xử lý" },
    { to: "/so-giai-trinh", label: "Sổ giải trình", icon: "file", dem: "so_gt", nhom: "Xử lý" },
    { to: "/ma-loi", label: "Bảng mã lỗi", icon: "tag", nhom: "Xử lý" },
  ] },
  { to: "/eo", label: "Đơn PO", tienTo: "Đơn PO", icon: "clipboard", dem: "po:bd", children: [
    { to: "/eo", label: "PO tồn", icon: "clipboard", dem: "con_ton", con: mocCua("tat_ca", false), nhom: "Theo dõi" },
    { to: "/don-hang", label: "LK tồn", icon: "list", dem: "lk_ton", con: GD_LK, nhom: "Theo dõi" },
    // v0.216 (chu he thong 25/12): moi dong LK da dat theo thang / kho, ca dong da ve du
    { to: "/lk-da-dat", label: "LK đã đặt", icon: "list", nhom: "Theo dõi" },
    { to: "/eo?chip=cho_toi_duyet", label: "PO chờ tôi", icon: "check", dem: "cho_toi_duyet", mau: "red", con: mocCua("cho_toi_duyet", true), nhom: "Theo dõi" },
    { to: "/yeu-cau", label: "Yêu cầu thay đổi", icon: "edit", dem: "yc_cho_toi", mau: "red", nhom: "Theo dõi" },
    // v0.190 (chu he thong 02/12 "Menu don PO thieu the PO tong"); v0.192 "PO ton uu tien o tren, PO tong duoi cung ds" -> cuoi nhom Theo doi; v0.195 doi ten "Tat ca": moi PO (ca da du hang / tu choi / huy), cap 2 = moc tien trinh co PO
    { to: "/eo?chip=tat_ca", label: "Tất cả", icon: "file", tieuDe: "Đơn PO · Tất cả PO", dem: "tat_ca", con: mocCua("tat_ca", true), nhom: "Theo dõi" },
    { to: "/ca-ceo", label: "PO tồn CEO", icon: "shield", dem: "po_ceo", mau: "red", nhom: "Cảnh báo", con: [
      { to: "/ca-ceo?ma=ER.MH-201", label: "201 · Lùi ngày DK ≥ 3 lần", dem: "ceo_ma:ER.MH-201" }, { to: "/ca-ceo?ma=ER.MH-202", label: "202 · Ngày DK ≥ 30 ngày", dem: "ceo_ma:ER.MH-202" },
      { to: "/ca-ceo?ma=ER.MH-203", label: "203 · ≥ 3 lỗi", dem: "ceo_ma:ER.MH-203" },
    ] },
    { to: "/eo?chip=po_cho_gt", label: "PO chờ giải trình", icon: "edit", dem: "po_cho_gt", mau: "cam", con: mocCua("po_cho_gt", true), nhom: "Cảnh báo" },
    { to: "/eo?chip=po_qua_han", label: "PO sắp hết hạn GT", icon: "clock", dem: "po_qua_han", mau: "do", con: mocCua("po_qua_han", true), nhom: "Cảnh báo" },
    { to: "/eo?chip=po_tinh_vp", label: "PO tính vi phạm", icon: "x", dem: "po_tinh_vp", mau: "tim", con: mocCua("po_tinh_vp", true), nhom: "Cảnh báo" },
    { to: "/eo?chip=po_do", label: "PO cần chú ý", icon: "bell", dem: "po_do", con: mocCua("po_do", true), nhom: "Cảnh báo" },
    { to: "/don-hang/ke-hoach-tuan", label: "Kế hoạch tuần KRF", icon: "calendar", nhom: "Công cụ", tieuDe: "Kế hoạch tuần KRF" },
    { to: "/eo/new", label: "+ Tạo EO mới", icon: "plus", nhom: "Công cụ", tieuDe: "Tạo mới EO" },
  ] },
  { to: "/amis", label: "AMIS", tienTo: "Nhập AMIS", icon: "upload", children: [
    { to: "/amis", label: "Nhập & đối chiếu", icon: "upload" },
    { to: "/amis?tab=chua-khop", label: "Chứng từ chưa khớp", icon: "file", dem: "viec:amis_ck", mau: "cam", tieuDe: "Nhập AMIS · Chứng từ chưa khớp EO" },
    { to: "/amis?tab=lo", label: "Lô đã nhập", icon: "list", dem: "amis_lo" },
  ] },
  // Cai dat: chi Admin, nam cuoi thanh icon (demo bottom:1)
  { to: "/admin/users", label: "Cài đặt", tienTo: "Cài đặt", icon: "gear", adminOnly: true, day: true, children: [
    { to: "/admin/users", label: "Người dùng", icon: "user", nhom: "Chỉ Admin" },
    { to: "/admin/roles", label: "Phân quyền", icon: "shield", nhom: "Chỉ Admin" },
    { to: "/admin/danh-muc", label: "Danh mục", icon: "tag", nhom: "Chỉ Admin" },
    { to: "/admin/cau-hinh", label: "Cấu hình hệ thống", icon: "gear", nhom: "Chỉ Admin" },
    { to: "/admin/users?tab=etx", label: "ETX nhân sự", icon: "users", nhom: "Chỉ Admin" },
    { to: "/admin/xem-cho-duyet", label: "Màn chờ duyệt TK (xem)", icon: "clock", nhom: "Chỉ Admin", tieuDe: "Xem trước · Màn chờ duyệt tài khoản" },
  ] },
];

export const PHONG_BAN = ["Phòng Tác Ngiệp KD", "Phòng kế hoạch cung ứng", "Kho vận Miền Bắc", "Kho vận Miền Nam", "Phòng tài chính kế toán"];

/** Phong ban kho van -> kho dat hang co dinh: chon phong ban la tu gan kho cho moi dong moi, khong phai chon tay. */
export const KHO_THEO_PHONG_BAN: Record<string, string> = {
  "Kho vận Miền Bắc": "Kho 6804 - Nguyễn Hữu Thọ",
  "Kho vận Miền Nam": "Kho 6803 - Q2 HCM",
};

export const STATUS_META: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: "Nháp", cls: "nhap" },
  IN_REVIEW: { label: "Đang thẩm định", cls: "review" },
  WAITING_FINAL_APPROVAL: { label: "Chờ duyệt mua", cls: "final" },
  ISSUED: { label: "Đã ban hành", cls: "issued" },
  // trang thai TINH (2026-11-08): da ban hanh + moi dong song ve >= SL dat -> du hang (backend routes/eo xong)
  DONE: { label: "Đủ hàng (DONE)", cls: "issued" },
  REJECTED: { label: "Từ chối", cls: "reject" },
  CANCELLED: { label: "Đã hủy", cls: "reject" },
};
