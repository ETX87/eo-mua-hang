import { STATUS_META } from "../lib/nav";
import { useThanhTren, useToast } from "../gd/ThanhTren";
import { BangDemo, type CotBang, soVN, ngayVN } from "../gd/Bang";
import { BadgeGd, DaiLuong, MaLoi } from "../gd/Khoi";
import { NganBoLoc, BO_LOC_TRONG, type GtBoLoc } from "../gd/BoLoc";
import { ThanhViec } from "../components/ThanhViec";
import { TamDongPo, homNay, tenGd } from "./eo/TamDongPo";
import { useGoiYDong } from "../lib/goiY";
import BaoCaoDemo from "./reports/BaoCaoDemo";
import { YeuCauTuEo } from "../components/YeuCau";

import { useMemo, useState, type ReactNode } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { PageHeader, Card, Spinner, Modal, StatusBadge, Popover, MenuItem } from "../components/ui";
import { DataTable, locVaSap, soCotLoc, type Col, type KieuLoc, type LocCot, type SapCot } from "../components/DataTable";
import { EoLink, PartLink, DongLink, useQuickView } from "../components/quickview/QuickView";
import { I } from "../lib/icons";
import { soLuong, ngay, ngayGio, ten } from "../lib/format";
import { exportRowsToXlsx } from "../lib/exportXlsx";
import { MocTon, MOC_TON, mocCua, soNgayTon, khopTim } from "../lib/tonDong";
import { GdBadge, gioTxt } from "../lib/giaiDoan";
import { TienTrinhGon, ceoTxt } from "../components/TienTrinh";
import { BaNgay, ChuGiaiNgay } from "../lib/ngay";
import { DaiNgayTam, NhanTam, nguonNgayDk } from "../lib/loaiKeHoach";
import { TINH_TRANG, NgayHangVeModal, GiaiTrinhModal, LichSuModal, taoPushDoiTac, PushKetQua, BAT_TAO_MAIL_NHAC, type MailNhac, LienHeDoiTacModal, type Dong } from "./theodoi/shared";
import { KrfGoiYModal, useGoiYKrf } from "./theodoi/KrfGoiY";
import { BangLoiModal } from "./theodoi/BangLoi";
import { GiaiTrinhDongModal } from "./theodoi/GiaiTrinhPo";
import { KeHoachExcelModal } from "./donhang/KeHoachExcelModal";
import { ImportNgayDkModal, coImportNgayDk } from "./donhang/ImportNgayDk";
import BaoCaoGiaiDoan from "./reports/BaoCaoGiaiDoan";
import ReportTuan from "./reports/ReportTuan";
import ReportLuyKe from "./reports/ReportLuyKe";
import { Kho, khoGon } from "../lib/kho";
import { taiSoDonHang } from "../lib/sdhCache";
import { ChonNhieu, noiDs, tachDs } from "../components/ChonNhieu";

/**
 * "LK đặt" (/don-hang, truoc la "Quan ly don hang"): MOI dong linh kien tren EO (moi trang thai) - 1 man cho ca xem lan thao tac.
 * v0.062: mac dinh nhom "Còn chờ hàng"; loc + sap xep kieu Excel tren tieu de MOI cot (LOC_COT); o tren chi con bo loc thuong dung
 * (o tim + nhom nhanh), bo loc it dung an sau "Bộ lọc khác". Bo loc cu trung voi loc cot da bo - van nhan tu link (?gd=, ?ton=...).
 * Gop (v0.050, ../UI_GOP_2_MAN_HINH.md): So don hang + Theo doi linh kien dat + Canh bao CEO + Ke hoach hang ve
 * + Ke hoach tuan (trang con /don-hang/ke-hoach-tuan) + 3 bao cao (tab Bao cao).
 * Chon cot (bo cot mau), bo loc + nhom nhanh co so dem, luu bo loc, 8 giai doan; thao tac dong: ngay NM/DK, giai trinh,
 * lich su, tick -> push doi tac, ngay KRF tu mail, nhap KH Excel. Du lieu: GET /api/so-don-hang (bao cao 0.1 + theo doi, cache).
 */
type Row = Record<string, any>;
interface CotDef { k: string; l: string; nhom: string; get: (r: Row) => string | number | null | undefined; render?: (r: Row) => ReactNode; align?: "right" | "center"; maxW?: number }

const MO = ["Hàng chưa về", "Chưa đủ hàng"];
const ngayDatCua = (r: Row) => (r.sau_ban_hanh ? r.ngay_tao : r.ngay_ban_hanh ?? r.ngay_tao);
const TT = (r: Row) => TINH_TRANG[r.tinh_trang as Dong["tinh_trang"]];
const TT_MAU: Record<string, string> = { "Kết thúc": "issued", "Kết thúc sớm": "issued", "Đơn trên EO bị hủy": "nhap", "Chưa đủ hàng": "final", "Hàng chưa về": "reject", "Chưa ban hành": "nhap" };
function cotDefs(giaiDoan: { k: string; l: string; vai_tro: string }[], sla: Record<string, number>): CotDef[] {
  const gdCols: CotDef[] = giaiDoan.map((g) => ({
    k: `gd_${g.k}`, l: `${g.k} ${g.l} (giờ LV)`, nhom: "Giai đoạn", align: "right",
    get: (r) => r.gd_gio_tung?.[g.k] ?? "",
    render: (r) => {
      const v = r.gd_gio_tung?.[g.k];
      if (v == null) return <span className="muted">—</span>;
      const dang = r.gd_moc?.[g.k] && !r.gd_moc[g.k].kt;
      return <span title={`${g.l} — ${g.vai_tro}${sla[g.k] != null ? ` · hạn ${sla[g.k]} giờ làm việc` : g.k === "G6" ? " · hạn = ngày dự kiến lần đầu" : ""}${dang ? " · đang chạy" : ""}`}
        style={{ color: r.gd_tre_tung?.[g.k] ? "var(--danger-ink)" : undefined, fontWeight: r.gd_tre_tung?.[g.k] ? 700 : 400, fontStyle: dang ? "italic" : undefined }}>{gioTxt(v)}{dang ? "…" : ""}</span>;
    },
  }));
  return [
    // ---- EO
    { k: "ma_phe_duyet", l: "Mã phê duyệt / EO", nhom: "EO", get: (r) => r.ma_phe_duyet || r.eo_code, render: (r) => <><EoLink id={r.eo_id}>{r.ma_phe_duyet || r.eo_code}</EoLink>{r.ma_phe_duyet && <div className="muted" style={{ fontSize: 11 }}>{r.eo_code}</div>}</> },
    { k: "tieu_de", l: "Tiêu đề EO", nhom: "EO", get: (r) => r.tieu_de, maxW: 180 },
    { k: "trang_thai_eo", l: "Trạng thái EO", nhom: "EO", get: (r) => r.trang_thai_eo, render: (r) => <StatusBadge status={r.trang_thai_eo} /> },
    { k: "loai_hinh", l: "Loại hình", nhom: "EO", get: (r) => r.loai_hinh, maxW: 130 },
    { k: "phong_ban", l: "Phòng ban", nhom: "EO", get: (r) => r.phong_ban, maxW: 120 },
    { k: "nguoi_tao", l: "Người tạo EO", nhom: "EO", get: (r) => r.nguoi_tao, render: (r) => ten(r.nguoi_tao) },
    { k: "nguoi_duyet_cuoi", l: "Người duyệt mua", nhom: "EO", get: (r) => r.nguoi_duyet_cuoi, render: (r) => ten(r.nguoi_duyet_cuoi) },
    { k: "ngay_ban_hanh", l: "Ngày ban hành", nhom: "EO", get: (r) => ngay(r.ngay_ban_hanh) },
    // v0.094: ngay dat hang = ngay PO duoc duyet mua (ban hanh) / ngay dong them sau BH duoc duyet (backend xayDongSdh ngay_dat_hang)
    { k: "ngay_dat", l: "Ngày đặt hàng", nhom: "EO", get: (r) => ngay(r.ngay_dat_hang) },
    // ---- dong linh kien
    { k: "part_code", l: "Mã linh kiện", nhom: "Linh kiện", get: (r) => r.part_code, render: (r) => <><DongLink id={r.item_id} ma={r.part_code} />{r.part_code_goc && <div className="muted" style={{ fontSize: 10.5 }}>thay từ {r.part_code_goc}</div>}</> },
    { k: "part_name", l: "Tên linh kiện", nhom: "Linh kiện", get: (r) => r.part_name, maxW: 200 },
    { k: "kho", l: "Kho", nhom: "Linh kiện", get: (r) => r.kho, render: (r) => <Kho t={r.kho} />, maxW: 150 },
    { k: "doi_tac", l: "Đối tác (NCC)", nhom: "Linh kiện", get: (r) => r.doi_tac, maxW: 120 },
    { k: "so_luong_dat", l: "SL đặt", nhom: "Linh kiện", get: (r) => r.so_luong_dat, render: (r) => soLuong(r.so_luong_dat), align: "right" },
    { k: "don_gia", l: "Đơn giá dự kiến", nhom: "Linh kiện", get: (r) => r.don_gia_du_kien, render: (r) => r.don_gia_du_kien != null ? soLuong(r.don_gia_du_kien) : "", align: "right" },
    { k: "ly_do_ps", l: "Lý do PS", nhom: "Linh kiện", get: (r) => r.ly_do_ps, maxW: 140 },
    { k: "ghi_chu", l: "Ghi chú", nhom: "Linh kiện", get: (r) => r.ghi_chu, maxW: 160 },
    { k: "id_crm", l: "ID CRM", nhom: "Linh kiện", get: (r) => r.id_crm },
    { k: "id_dat_hang", l: "ID đặt hàng", nhom: "Linh kiện", get: (r) => r.id_dat_hang },
    { k: "id_dat_lk", l: "ID dòng", nhom: "Linh kiện", get: (r) => r.id_dat_lk },
    { k: "phan_loai", l: "Thời điểm thêm", nhom: "Linh kiện", get: (r) => r.phan_loai_thoi_diem_dat, maxW: 150 },
    { k: "ngay_tao", l: "Ngày tạo dòng", nhom: "Linh kiện", get: (r) => ngay(r.ngay_tao) },
    // ---- tien do
    { k: "trang_thai_don_hang", l: "Tình trạng đơn", nhom: "Tiến độ", get: (r) => r.trang_thai_don_hang, render: (r) => <span className={`badge ${TT_MAU[r.trang_thai_don_hang] ?? "nhap"}`} title={r.gd_hien_tai_ten ? `Đang ở bước ${r.gd_hien_tai} ${r.gd_hien_tai_ten}` : undefined}>
      {/* v0.091: tinh trang gan voi buoc dang xu ly */}{r.gd_hien_tai && !["XONG", "HUY"].includes(r.gd_hien_tai) ? `${r.gd_hien_tai} · ` : ""}{r.trang_thai_don_hang}</span> },
    { k: "canh_bao", l: "Cảnh báo", nhom: "Tiến độ", get: (r) => r.canh_bao, render: (r) => r.canh_bao ? <span style={{ color: r.canh_bao === "Quá dự kiến" ? "var(--danger-ink)" : undefined, fontSize: 12 }}>{r.canh_bao}</span> : "" },
    { k: "ton", l: "Tồn (từ ngày đặt)", nhom: "Tiến độ", get: (r) => MO.includes(r.trang_thai_don_hang) ? Math.floor(soNgayTon(ngayDatCua(r)) ?? 0) : "", render: (r) => MO.includes(r.trang_thai_don_hang) ? <MocTon tu={ngayDatCua(r)} nho /> : <span className="muted">—</span> },
    { k: "ngay_nm", l: "Ngày NM cam kết", nhom: "Tiến độ", get: (r) => ngay(r.ngay_nm_cam_ket) },
    { k: "dk_dau", l: "Ngày dự kiến lần đầu", nhom: "Tiến độ", get: (r) => ngay(r.ngay_du_kien_lan_dau) },
    { k: "dk_gan_nhat", l: "Ngày dự kiến gần nhất", nhom: "Tiến độ", get: (r) => ngay(r.ngay_du_kien_gan_nhat) },
    { k: "so_lan_doi", l: "Số lần đổi ngày DK", nhom: "Tiến độ", get: (r) => r.so_lan_doi_ngay_du_kien, align: "right" },
    { k: "sl_ve", l: "Đã về (AMIS đúng EO)", nhom: "Tiến độ", get: (r) => r.sl_nhap_amis_dung_eo, render: (r) => soLuong(r.sl_nhap_amis_dung_eo), align: "right" },
    { k: "con_thieu", l: "Còn thiếu", nhom: "Tiến độ", get: (r) => r.so_luong_con_thieu, render: (r) => r.so_luong_con_thieu ? <b>{soLuong(r.so_luong_con_thieu)}</b> : "0", align: "right" },
    { k: "sai_thua", l: "Đối chiếu sai/thừa", nhom: "Tiến độ", get: (r) => r.doi_chieu_sai_thua, align: "right" },
    { k: "ngay_ve_eo", l: "Ngày hàng về (theo EO)", nhom: "Tiến độ", get: (r) => ngay(r.ngay_nhap_kho_amis_theo_eo) },
    { k: "ngay_ve_kho", l: "Ngày hàng về (theo kho + mã)", nhom: "Tiến độ", get: (r) => ngay(r.ngay_nhap_kho_amis) },
    { k: "ngay_ve_tq", l: "Ngày hàng về (toàn quốc)", nhom: "Tiến độ", get: (r) => ngay(r.ngay_nhap_toan_quoc_amis) },
    { k: "toc_do", l: "Tốc độ hàng về", nhom: "Tiến độ", get: (r) => r.toc_do_hang_ve },
    { k: "tg_xu_ly", l: "Thời gian xử lý (ngày)", nhom: "Tiến độ", get: (r) => r.thoi_gian_xu_ly_ngay, align: "right" },
    { k: "dat_ve_thieu", l: "Đặt / Về / Thiếu", nhom: "Tiến độ", align: "right", get: (r) => `${r.so_luong_dat} / ${r.sl_nhap_amis_dung_eo} / ${r.so_luong_con_thieu}`, render: (r) => <span style={{ whiteSpace: "nowrap" }}>{soLuong(r.so_luong_dat)} / {soLuong(r.sl_nhap_amis_dung_eo)} / <b>{soLuong(r.so_luong_con_thieu)}</b></span> },
    { k: "so_loi", l: "Lỗi theo dõi", nhom: "Tiến độ", get: (r) => r.so_loi, render: (r) => r.so_loi ? <span className={`badge ${r.so_loi_cho_gt ? "reject" : "nhap"}`}>{r.so_loi}{r.so_loi_cho_gt ? ` (${r.so_loi_cho_gt} chờ)` : ""}</span> : "", align: "center" },
    // ---- theo doi (quy tac ngay du kien - lib/theoDoi; chi dong EO da ban hanh trong pham vi theo doi)
    { k: "td_tinh_trang", l: "Tình trạng theo dõi", nhom: "Theo dõi", get: (r) => r.tinh_trang ? `${TT(r)?.l ?? r.tinh_trang}${r.ceo_ly_do?.length ? " · Cấp CEO" : ""}` : "",
      render: (r) => r.tinh_trang ? <><span className={`badge ${TT(r)?.c ?? "nhap"}`}>{TT(r)?.l ?? r.tinh_trang}</span>{r.ceo_ly_do?.length > 0 && <span className="badge reject" title={ceoTxt(r.ceo_chi_tiet, r.ceo_ly_do)} style={{ marginLeft: 4 }}>Cấp CEO</span>}</> : <span className="muted">—</span> },
    { k: "ba_ngay", l: "Ngày NM / dự kiến / hàng về", nhom: "Theo dõi", get: (r) => [ngay(r.ngay_nm_cam_ket), ngay(r.ngay_du_kien_gan_nhat), ngay(r.ngay_hang_ve ?? r.ngay_nhap_kho_amis_theo_eo)].join(" | "),
      render: (r) => <span style={{ whiteSpace: "nowrap" }}><BaNgay nm={r.ngay_nm_cam_ket} dk={r.ngay_du_kien_gan_nhat} tam={r.ndk_tam_tuan} ve={r.ngay_hang_ve ?? r.ngay_nhap_kho_amis_theo_eo} veDu={!!r.ngay_ve_du} />{r.han_cap_nhat_lai && <div style={{ fontSize: 11, color: "var(--danger)" }}>cập nhật trước {ngayGio(r.han_cap_nhat_lai)}</div>}</span> },
    { k: "han_ndk", l: "Hạn có ngày dự kiến", nhom: "Theo dõi", get: (r) => r.theo_doi ? (r.ap_dung ? ngayGio(r.han_ngay_du_kien) : "không áp dụng quy tắc") : "" },
    { k: "so_lan_lui", l: "Số lần lùi ngày DK", nhom: "Theo dõi", align: "center", get: (r) => r.so_lan_lui || "" },
    { k: "ceo", l: "Lý do cấp CEO (diễn giải)", nhom: "Theo dõi", get: (r) => ceoTxt(r.ceo_chi_tiet, r.ceo_ly_do),
      render: (r) => r.ceo_ly_do?.length ? <div title={ceoTxt(r.ceo_chi_tiet, r.ceo_ly_do)} style={{ color: "var(--danger)", fontSize: 12, minWidth: 200, whiteSpace: "normal" }}>
        {(r.ceo_chi_tiet?.length ? r.ceo_chi_tiet : r.ceo_ly_do.map((x: string) => ({ tieu_de: x, gia_tri: "", nguong: "" }))).map((c: any, i: number) =>
          <div key={i}>• {c.tieu_de}{c.gia_tri ? <>: <b>{c.gia_tri}</b> <span className="muted">({c.nguong})</span></> : null}</div>)}</div> : "" },
    { k: "tien_trinh", l: "Tiến trình 8 giai đoạn", nhom: "Giai đoạn", get: (r) => r.gd_hien_tai_ten ? `${r.gd_hien_tai} ${r.gd_hien_tai_ten}` : "", render: (r) => <TienTrinhGon r={r} soLoi={r.so_loi} loiCho={r.so_loi_cho_gt} /> },
    // ---- giai doan
    { k: "gd_hien_tai", l: "Giai đoạn hiện tại", nhom: "Giai đoạn", get: (r) => r.gd_hien_tai_ten ? `${r.gd_hien_tai} ${r.gd_hien_tai_ten}${r.gd_tre ? " (trễ)" : ""}` : "", render: (r) => <GdBadge r={r} /> },
    { k: "g4_tt", l: "G4 Gửi đơn NCC (mail)", nhom: "Giai đoạn", get: (r) => ({ DA_GUI: "Đã gửi", CHUA_GHI_NHAN: "Chưa ghi nhận mail", TRE: "Trễ" } as any)[r.g4_trang_thai] ?? "", render: (r) => r.g4_trang_thai === "DA_GUI" ? <span className="badge issued">Đã gửi</span> : r.g4_trang_thai === "TRE" ? <span className="badge reject">Chưa thấy mail · trễ</span> : r.g4_trang_thai ? <span className="badge nhap">Chưa ghi nhận</span> : <span className="muted">—</span> },
    ...gdCols,
    { k: "so_lan_tra_ve", l: "Số lần EO bị trả về", nhom: "Giai đoạn", get: (r) => r.so_lan_tra_ve, align: "right" },
  ];
}

/** Loc kieu Excel tung cot (DataTable): kieu + gia tri tho (ngay ISO, so) - mac dinh gia tri = get. Cot khong co o day: chi sap xep. */
type LocMot = { loc: KieuLoc; gt?: (r: Row) => unknown; gtSap?: (r: Row) => unknown; nhan?: (v: string) => string };
const ST = (v: string) => STATUS_META[v]?.label ?? v;
const LOC_COT: Record<string, LocMot> = {
  ma_phe_duyet: { loc: "chu", gt: (r) => `${r.ma_phe_duyet ?? ""} ${r.eo_code ?? ""}` }, tieu_de: { loc: "chu" },
  trang_thai_eo: { loc: "chon", nhan: ST }, loai_hinh: { loc: "chon" }, phong_ban: { loc: "chon" },
  nguoi_tao: { loc: "chon", nhan: (v) => ten(v) }, nguoi_duyet_cuoi: { loc: "chon", nhan: (v) => ten(v) },
  ngay_ban_hanh: { loc: "ngay", gt: (r) => r.ngay_ban_hanh },
  ngay_dat: { loc: "ngay", gt: (r) => r.ngay_dat_hang ?? null },
  part_code: { loc: "chu", gt: (r) => `${r.part_code ?? ""} ${r.part_code_goc ?? ""}` }, part_name: { loc: "chu" },
  kho: { loc: "chon", nhan: (v) => (khoGon(v) !== v ? `${khoGon(v)} — ${v}` : v) }, doi_tac: { loc: "chon" }, so_luong_dat: { loc: "so" }, don_gia: { loc: "so" },
  ly_do_ps: { loc: "chon" }, ghi_chu: { loc: "chu" }, id_crm: { loc: "chu" }, id_dat_hang: { loc: "chu" }, id_dat_lk: { loc: "chu" },
  phan_loai: { loc: "chon" }, ngay_tao: { loc: "ngay", gt: (r) => r.ngay_tao },
  trang_thai_don_hang: { loc: "chon" }, canh_bao: { loc: "chon" },
  ton: { loc: "chon", gt: (r) => (MO.includes(r.trang_thai_don_hang) ? mocCua(soNgayTon(ngayDatCua(r)))?.l ?? "" : ""),
    gtSap: (r) => (MO.includes(r.trang_thai_don_hang) ? soNgayTon(ngayDatCua(r)) : null) },
  ngay_nm: { loc: "ngay", gt: (r) => r.ngay_nm_cam_ket }, dk_dau: { loc: "ngay", gt: (r) => r.ngay_du_kien_lan_dau },
  dk_gan_nhat: { loc: "ngay", gt: (r) => r.ngay_du_kien_gan_nhat }, so_lan_doi: { loc: "so" }, sl_ve: { loc: "so" }, con_thieu: { loc: "so" },
  sai_thua: { loc: "so" }, ngay_ve_eo: { loc: "ngay", gt: (r) => r.ngay_nhap_kho_amis_theo_eo }, ngay_ve_kho: { loc: "ngay", gt: (r) => r.ngay_nhap_kho_amis },
  ngay_ve_tq: { loc: "ngay", gt: (r) => r.ngay_nhap_toan_quoc_amis }, toc_do: { loc: "chon" }, tg_xu_ly: { loc: "so" },
  dat_ve_thieu: { loc: "so", gt: (r) => r.so_luong_con_thieu }, so_loi: { loc: "so" },
  td_tinh_trang: { loc: "chon" }, ba_ngay: { loc: "ngay", gt: (r) => r.ngay_du_kien_gan_nhat }, han_ndk: { loc: "ngay", gt: (r) => r.han_ngay_du_kien },
  so_lan_lui: { loc: "so", gt: (r) => r.so_lan_lui ?? 0 }, ceo: { loc: "chu" },
  tien_trinh: { loc: "chon" }, gd_hien_tai: { loc: "chon" }, g4_tt: { loc: "chon" }, so_lan_tra_ve: { loc: "so" },
};
const locCua = (k: string): LocMot | undefined => (k.startsWith("gd_G") ? { loc: "so" as KieuLoc, gt: (r: Row) => r.gd_gio_tung?.[k.slice(3)] } : LOC_COT[k]);

const BO_COT: Record<string, { l: string; cot: string[] }> = {
  co_ban: { l: "Cơ bản", cot: ["ma_phe_duyet", "part_code", "part_name", "kho", "doi_tac", "so_luong_dat", "sl_ve", "con_thieu", "trang_thai_don_hang", "gd_hien_tai", "ton", "dk_gan_nhat"] },
  tien_do: { l: "Tiến độ", cot: ["ma_phe_duyet", "part_code", "kho", "so_luong_dat", "sl_ve", "con_thieu", "trang_thai_don_hang", "canh_bao", "ton", "ngay_nm", "dk_dau", "dk_gan_nhat", "so_lan_doi", "ngay_ve_eo", "toc_do", "so_loi"] },
  theo_doi: { l: "Theo dõi (KH cung ứng)", cot: ["ma_phe_duyet", "part_code", "kho", "doi_tac", "dat_ve_thieu", "ton", "ba_ngay", "han_ndk", "so_lan_lui", "so_loi", "td_tinh_trang", "gd_hien_tai"] },
  ceo: { l: "Cấp CEO", cot: ["ma_phe_duyet", "nguoi_tao", "part_code", "kho", "doi_tac", "dat_ve_thieu", "ba_ngay", "ton", "so_lan_lui", "so_loi", "ceo", "td_tinh_trang"] },
  giai_doan: { l: "Giai đoạn", cot: ["ma_phe_duyet", "part_code", "kho", "gd_hien_tai", "g4_tt", "gd_G1", "gd_G2", "gd_G3", "gd_G4", "gd_G5", "gd_G6", "gd_G7", "gd_G8", "so_lan_tra_ve", "ton"] },
};

interface Loc {
  q: string; ngayTheo: string; tu: string; den: string; trangThaiEo: string; tinhTrang: string; gd: string; tre: string; ton: string;
  kho: string; doiTac: string; lyDo: string; maLk: string; loaiHinh: string; phongBan: string; nguoiTao: string; sauBh: string; coLoi: string; canhBao: string;
  g4: string; // G4 song song (mail gui NCC): "da" | "chua" | "tre"
  nhom: string; // nhom nhanh (NHOM) - thay 7 nhom cua man Theo doi cu + Canh bao CEO + lich Ke hoach hang ve
  apDung: string; // "1" = chi dong EO ap dung quy tac theo doi
}
const LOC_TRONG: Loc = { q: "", ngayTheo: "ngay_ban_hanh", tu: "", den: "", trangThaiEo: "", tinhTrang: "", gd: "", tre: "", ton: "", kho: "", doiTac: "", lyDo: "", maLk: "", loaiHinh: "", phongBan: "", nguoiTao: "", sauBh: "", coLoi: "", canhBao: "", g4: "", nhom: "", apDung: "" };
/** Loc an (nhan tu link Tong quan / bao cao / Viec can xu ly: ?gd= ?ton= ?tinhTrang=...) - hien "Lọc từ liên kết: … ×". */
const LOC_LIEN_KET: Record<string, (v: string) => string> = {
  tinhTrang: (v) => `Tình trạng: ${v === "__mo" ? "đang mở" : v}`, gd: (v) => `Giai đoạn ${tachDs(v).join(", ")}`, ton: (v) => `Tồn ${MOC_TON.find((m) => m.k === v)?.l ?? v}`,
  g4: (v) => `G4 mail: ${({ da: "đã gửi", chua: "chưa ghi nhận", tre: "trễ" } as any)[v] ?? v}`, canhBao: (v) => v, kho: (v) => `Kho ${v}`,
  doiTac: (v) => `NCC ${v}`, lyDo: (v) => `Lý do ${v}`, maLk: (v) => `Mã LK ${v}`, loaiHinh: (v) => v, phongBan: (v) => v,
  nguoiTao: (v) => `Người tạo ${ten(v)}`, trangThaiEo: (v) => ST(v), sauBh: (v) => (v === "sau" ? "Thêm sau BH" : "Tạo trước BH"),
  coLoi: (v) => (v === "cho" ? "Lỗi chờ giải trình" : "Có lỗi theo dõi"),
};
/** Tuan Thu 2 - Chu nhat chua ngay hom nay (+lech tuan), gio VN: [tu, den] dang YYYY-MM-DD. */
function tuan(lech: number): [string, string] {
  const d = new Date(Date.now() + 7 * 3600_000);
  const t2 = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + lech * 7));
  const cn = new Date(t2.getTime() + 6 * 86400_000);
  return [t2.toISOString().slice(0, 10), cn.toISOString().slice(0, 10)];
}
const veTrongTuan = (r: Row, lech: number) => { const [a, b] = tuan(lech); const v = String(r.ngay_du_kien_gan_nhat ?? "").slice(0, 10); return MO.includes(r.trang_thai_don_hang) && !!v && v >= a && v <= b; };
/** Nhom nhanh co so dem (bam = loc). Nhom theo doi chi gom dong EO da ban hanh trong pham vi theo doi (r.tinh_trang != null). */
const NHOM: { k: string; l: string; f: (r: Row) => boolean; mau?: string; title?: string }[] = [
  // v0.179 (man LK ton theo demo): dong chua ve du cua moi PO con ton - ca PO chua ban hanh (khop so dem menu "LK tồn" = /eo/dem lk_ton)
  { k: "lk_ton", l: "LK tồn", title: "Dòng linh kiện chưa về đủ của các PO còn tồn (kể cả PO chưa ban hành)", f: (r) => MO.includes(r.trang_thai_don_hang) || r.trang_thai_don_hang === "Chưa ban hành" },
  { k: "con_cho", l: "Còn chờ hàng", title: "Đơn đã ban hành, hàng chưa về hoặc về chưa đủ (nhóm mặc định)", f: (r) => MO.includes(r.trang_thai_don_hang) },
  { k: "can_xl", l: "Cần xử lý", mau: "#d70015", title: "Dòng áp dụng quy tắc: cần nhập ngày dự kiến, quá ngày dự kiến hoặc có lỗi chờ giải trình (= Việc cần xử lý)",
    f: (r) => r.ap_dung && (["CHO_NDK", "TRE_NDK", "QUA_HAN_NDK"].includes(r.tinh_trang) || r.so_loi_cho_gt > 0) },
  { k: "TRE_NDK", l: "Trễ hạn chưa có ngày DK", title: "Quá 8h làm việc (Karofi / Livotec / Korihome) hoặc 16h làm việc (hãng khác) sau ban hành mà chưa có ngày dự kiến", f: (r) => r.tinh_trang === "TRE_NDK" },
  { k: "CHO_NDK", l: "Chờ ngày DK (8h/16h LV)", f: (r) => r.tinh_trang === "CHO_NDK" },
  { k: "QUA_HAN_NDK", l: "Quá ngày dự kiến", f: (r) => r.tinh_trang === "QUA_HAN_NDK" },
  { k: "CO_LOI", l: "Lỗi chờ giải trình", f: (r) => r.so_loi_cho_gt > 0 },
  { k: "CEO", l: "Cấp CEO", mau: "#d70015", title: "Lùi ngày dự kiến ≥ 3 lần / ngày DK cách ngày đặt ≥ 30 ngày / ≥ 3 lỗi", f: (r) => (r.ceo_ly_do ?? []).length > 0 },
  { k: "CHO_HANG", l: "Có ngày DK, chờ hàng", f: (r) => r.tinh_trang === "CHO_HANG" },
  { k: "VE_TUAN", l: "Dự kiến về tuần này", title: "Đơn còn thiếu có ngày dự kiến gần nhất trong tuần này (Thứ 2 – Chủ nhật)", f: (r) => veTrongTuan(r, 0) },
  { k: "VE_TUAN_SAU", l: "Dự kiến về tuần sau", f: (r) => veTrongTuan(r, 1) },
  // v0.089: loc nhanh don con cho hang THIEU thong tin (yeu cau 2026-11-18). Loc chi tiet hon: phieu loc cot ngay -> "Chưa có ngày".
  { k: "THIEU_NM", l: "Thiếu ngày NM cam kết", title: "Đơn còn chờ hàng chưa có ngày nhà máy cam kết", f: (r) => MO.includes(r.trang_thai_don_hang) && !r.ngay_nm_cam_ket },
  { k: "THIEU_DK", l: "Thiếu ngày dự kiến", title: "Đơn còn chờ hàng chưa có ngày dự kiến", f: (r) => MO.includes(r.trang_thai_don_hang) && !r.ngay_du_kien_gan_nhat },
  { k: "CHUA_VE", l: "Chưa về hàng nào", title: "Đơn còn chờ hàng chưa có phiếu nhập AMIS nào (về 0)", f: (r) => r.trang_thai_don_hang === "Hàng chưa về" },
  { k: "VE_THIEU", l: "Về thiếu (chờ giao bù)", title: "Đã về một phần, còn thiếu", f: (r) => r.trang_thai_don_hang === "Chưa đủ hàng" },
];
const KEY_COT = "sdh-cot", KEY_LOC = "sdh-loc-luu", KEY_XEM = "sdh-xem";
/** 3 che do xem (2026-11-08): tung dong · nhom theo PO (EO) · nhom theo ma linh kien. Luu localStorage. */
type CheDoXem = "" | "po" | "lk";
const COT_AN_KHI_NHOM: Record<string, string[]> = { po: ["ma_phe_duyet", "tieu_de"], lk: ["part_code", "part_name"] };
const maPo = (r: Row) => r.ma_phe_duyet || r.eo_code;
const TRANG = 8; // so dong / trang mac dinh (v0.117 yeu cau 2026-11-23 "mac dinh cho xem 8 dong"; nguoi dung doi o thanh phan trang, nho localStorage sdh-so-dong)
const NHOM_MAC_DINH = "lk_ton"; // v0.179 (truoc: "con_cho" - chi dong da ban hanh)

/** Remount theo query string: link noi bo (Tong quan, bao cao, Viec can xu ly) doi ?nhom= / ?gd= ... -> ap bo loc moi. */
export default function DonHang() {
  const loc = useLocation();
  // TDH-063: bao cao doi ky / bo loc ngay tren duong link -> KHONG dung lai trang (chi doi khi sang bao cao khac)
  const bc = new URLSearchParams(loc.search);
  return <DonHangTrang key={bc.get("tab") === "bao-cao" ? `bc:${bc.get("bc")}` : loc.search} />;
}

const BAO_CAO = [
  { k: "giai-doan", l: "Giai đoạn đơn hàng" },
  { k: "tien-do-tuan", l: "Tiến độ tuần (KH KRF)" },
  { k: "dap-ung", l: "Đáp ứng theo đối tác" },
  { k: "luy-ke-nam", l: "Lũy kế năm" },
];

function DonHangTrang() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const tab = sp.get("tab") === "bao-cao" ? "bao-cao" : "ds";
  const bc = BAO_CAO.some((b) => b.k === sp.get("bc")) ? sp.get("bc")! : "giai-doan";
  // v0.129: Danh sach = "Đơn PO › Theo LK", Bao cao = "Tổng quan › Báo cáo đặt LK" o sidebar (lib/nav.ts)
  return (
    <div>
      {tab === "ds" ? <DanhSach /> : <BaoCaoDemo bc={bc} />}
    </div>
  );
}

/**
 * v0.179 LK TON = DUNG man "lk-ton" cua demo (dot 3 "giong 100% demo"): the "Dong LK theo 8 giai doan" (bam moc = loc) + bang Excel dung chung
 * (dong chua ve du; moi cot cu van bat lai duoc o Cot ▾) + thanh viec (tick dong -> push NCC / da nhac doi tac / giai trinh chung / yeu cau huy dong).
 * Bo loc tu duong dan cu (?nhom= ?gd= ?ton= ?kho=...) giu nguyen (chip "Loc tu lien ket"). ≡ BO LOC: kho, doi tac, khoang ngay, han giai doan, cua toi, ap dung quy tac.
 * Bam dong = tam "don dat" (TamDongPo).
 */
function DanhSach() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<any>("/users/me") });
  const q = useQuery({ queryKey: ["so-don-hang"], queryFn: taiSoDonHang });
  const ycQ = useQuery({ queryKey: ["yeu-cau", 0, "tat_ca"], queryFn: () => api.get<{ rows: any[] }>("/yeu-cau?xem=tat_ca") });
  const ycDong = useMemo(() => { const m = new Map<number, any>(); for (const y of ycQ.data?.rows ?? []) if (y.trang_thai === "CHO_DUYET") for (const i of y.item_ids ?? []) m.set(Number(i), y); return m; }, [ycQ.data]);
  const loiQ = useQuery({ queryKey: ["loi-po"], queryFn: () => api.get<{ loi: { i: number; ma: string; ten: string; ben: string }[] }>("/loi-po") });
  const [loc, setLoc] = useState<Loc>(() => {
    const tuUrl: Record<string, string> = Object.fromEntries([...sp.entries()].filter(([k]) => k in LOC_TRONG));
    if (tuUrl.nhom === "tat_ca") tuUrl.nhom = "";
    return { ...LOC_TRONG, nhom: Object.keys(tuUrl).length ? "" : NHOM_MAC_DINH, ...tuUrl };
  });
  const [moc, setMoc] = useState<string | null>(() => tachDs(sp.get("gd") ?? "")[0] ?? null);
  const [chiTam, setChiTam] = useState(false); // v0.217: chi dong dang dung ngay tam theo tuan
  const [bl, setBl] = useState<GtBoLoc>(BO_LOC_TRONG);
  const [moBl, setMoBl] = useState(false);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [tam, setTam] = useState<{ eo: number; item: number } | null>(null);
  const [hop, setHop] = useState<"" | "krf" | "kh" | "gt" | "ndk" | "ndkx">("");
  const [ndk, setNdk] = useState<Dong | null>(null);
  const [lh, setLh] = useState<number[] | null>(null);
  const [pushKq, setPushKq] = useState<MailNhac | null>(null);
  const [yc, setYc] = useState<{ eo: number; ids: number[] } | null>(null);
  const goiY = useGoiYDong();
  const khoQ = useQuery({ queryKey: ["dm-kho"], queryFn: () => api.get<any[]>("/danh-muc/kho") });
  const refresh = () => ["so-don-hang", "theo-doi", "tl-dong", "inbox-count", "dash-quan-ly", "loi-po"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
  useThanhTren({ boLoc: () => setMoBl(true) }, []);

  const all = q.data?.rows ?? [];
  const defs = useMemo(() => cotDefs(q.data?.giai_doan ?? [], q.data?.sla ?? {}), [q.data]);
  const loiCua = useMemo(() => { const m = new Map<number, { ma: string; ten: string; ben: string }[]>(); for (const l of loiQ.data?.loi ?? []) { const a = m.get(l.i) ?? []; a.push(l); m.set(l.i, a); } return m; }, [loiQ.data]);
  // loc giu nguyen man cu (link ?nhom= ?ton= ...) + bo loc khac (≡)
  const base = useMemo(() => {
    const k = khopTim(loc.q);
    const nhomDang = NHOM.filter((n) => tachDs(loc.nhom).includes(n.k));
    const gdLink = tachDs(loc.gd);
    return all.filter((r) => {
      if (loc.tu || loc.den) { const v = String((loc.ngayTheo === "ngay_dat" ? ngayDatCua(r) : r[loc.ngayTheo]) ?? "").slice(0, 10); if (!v || (loc.tu && v < loc.tu) || (loc.den && v > loc.den)) return false; }
      if (loc.trangThaiEo && r.trang_thai_eo !== loc.trangThaiEo) return false;
      if (loc.tinhTrang && (loc.tinhTrang === "__mo" ? !MO.includes(r.trang_thai_don_hang) : r.trang_thai_don_hang !== loc.tinhTrang)) return false;
      if (loc.tre && (loc.tre === "tre" ? !r.gd_tre : r.gd_tre !== false)) return false;
      if (loc.ton && (!r.theo_doi || !MO.includes(r.trang_thai_don_hang) || mocCua(soNgayTon(r.bat_dau ?? ngayDatCua(r)))?.k !== loc.ton)) return false;
      if (loc.apDung && !r.ap_dung) return false;
      if (loc.kho && r.kho !== loc.kho) return false;
      if (loc.doiTac && r.doi_tac !== loc.doiTac) return false;
      if (loc.lyDo && r.ly_do_ps !== loc.lyDo) return false;
      if (loc.maLk) { const m = loc.maLk.trim().toUpperCase(); if (![r.part_code, r.part_code_goc].some((x) => String(x ?? "").toUpperCase().includes(m))) return false; }
      if (loc.loaiHinh && r.loai_hinh !== loc.loaiHinh) return false;
      if (loc.phongBan && r.phong_ban !== loc.phongBan) return false;
      if (loc.nguoiTao && r.nguoi_tao !== loc.nguoiTao) return false;
      if (loc.sauBh && (loc.sauBh === "sau") !== !!r.sau_ban_hanh) return false;
      if (loc.coLoi && (loc.coLoi === "cho" ? !r.so_loi_cho_gt : !r.so_loi)) return false;
      if (loc.canhBao && r.canh_bao !== loc.canhBao) return false;
      if (loc.g4 && (loc.g4 === "da" ? r.g4_trang_thai !== "DA_GUI" : loc.g4 === "tre" ? r.g4_trang_thai !== "TRE" : !["CHUA_GHI_NHAN", "TRE"].includes(r.g4_trang_thai) || ["XONG", "HUY"].includes(r.gd_hien_tai))) return false;
      if (gdLink.length > 1 && !gdLink.includes(r.gd_hien_tai)) return false;
      if (nhomDang.length && !nhomDang.some((n) => n.f(r))) return false;
      // bo loc khac (≡)
      if (bl.chon.kho?.length && !bl.chon.kho.includes(r.kho)) return false;
      if (bl.chon.ncc?.length && !bl.chon.ncc.includes(r.doi_tac)) return false;
      if (bl.chon.han?.length && !bl.chon.han.includes(r.gd_tre ? "Trễ hạn giai đoạn" : "Đúng hạn")) return false;
      if ((bl.tu || bl.den) && bl.ngayTheo) { const v = String((bl.ngayTheo === "ngay_dat" ? ngayDatCua(r) : r[bl.ngayTheo]) ?? "").slice(0, 10); if (!v || (bl.tu && v < bl.tu) || (bl.den && v > bl.den)) return false; }
      if (bl.co.cuaToi && r.nguoi_tao !== me.data?.email) return false;
      if (bl.co.apDung && !r.ap_dung) return false;
      return k({ ...r, gd_moc: undefined, gd_gio_tung: undefined, gd_tre_tung: undefined });
    });
  }, [all, loc, bl, me.data]);
  const dem: Record<string, number> = {}, coLoi: Record<string, number> = {};
  for (const r of base) { dem[r.gd_hien_tai] = (dem[r.gd_hien_tai] ?? 0) + 1; if (r.so_loi) coLoi[r.gd_hien_tai] = (coLoi[r.gd_hien_tai] ?? 0) + 1; }
  const rows0 = moc ? base.filter((r) => r.gd_hien_tai === moc) : base;
  const laTam = (r: Row) => !!r.ndk_tam_tuan && MO.includes(r.trang_thai_don_hang);
  const soTam = rows0.filter(laTam).length;
  const rows = chiTam ? rows0.filter(laTam) : rows0;
  const today = homNay();
  const lienKet = Object.entries(loc).filter(([k, v]) => v && LOC_LIEN_KET[k] && !(k === "gd" && tachDs(v).length <= 1)).map(([k, v]) => ({ k, l: LOC_LIEN_KET[k](v) }));
  const gon = (v: string) => (v ? <span className="o-gon" title={v}>{v}</span> : "—");
  const cotDl: CotBang<Row>[] = [
    { k: "po", l: "PO", t: "text", v: (r) => r.ma_phe_duyet || r.eo_code, r: (r) => <span className="lk mono">{r.ma_phe_duyet || r.eo_code}</span>, m: "title" },
    { k: "ma", l: "Mã LK", t: "text", v: (r) => r.part_code, r: (r) => <b>{r.part_code}</b>, m: "sub" },
    { k: "ten", l: "Tên LK", t: "text", v: (r) => r.part_name ?? "", m: "sub" },
    /* v0.187 cot Kho sau Ten LK (chu he thong 02/12) */ { k: "kho", l: "Kho", t: "set", v: (r) => r.kho ?? "", m: "meta" },
    { k: "gd", l: "Giai đoạn", t: "set", v: (r) => `${r.gd_hien_tai} · ${tenGd(r.gd_hien_tai)}`, m: "badge",
      r: (r) => <><BadgeGd k={r.gd_hien_tai} l={tenGd(r.gd_hien_tai)} />{ycDong.get(r.item_id) && <> <span className="badge b-warn" title={`${ycDong.get(r.item_id).ma} chờ người duyệt mua — dòng tạm dừng tính lỗi`}>⏳ Chờ {ycDong.get(r.item_id).loai === "DOI_MA" ? "đổi mã" : ycDong.get(r.item_id).loai === "DOI_SL" ? "giảm SL" : "hủy"}</span></>}{r.cho_duyet_sau_bh ? <> <span className="badge b-vio" title="Dòng thêm sau ban hành — chờ người duyệt mua">Thêm sau BH · chờ duyệt</span></> : null}</> },
    { k: "ncc", l: "NCC", t: "set", v: (r) => r.doi_tac ?? "", m: "sub" },
    { k: "nguoi", l: "Người đặt", t: "set", v: (r) => ten(r.nguoi_tao) },
    { k: "dat", l: "SL đặt", t: "num", al: "r", v: (r) => r.so_luong_dat ?? 0, m: "meta" },
    { k: "thieu", l: "Còn thiếu", t: "num", al: "r", v: (r) => r.so_luong_con_thieu ?? 0, m: "amt", r: (r) => <b style={{ color: "var(--amber-600)" }}>{soVN(r.so_luong_con_thieu)}</b> },
    { k: "dk", l: "Ngày DK", t: "date", v: (r) => String(r.ngay_du_kien_gan_nhat ?? "").slice(0, 10), m: "meta",
      r: (r) => (r.ngay_du_kien_gan_nhat ? <><span style={{ color: String(r.ngay_du_kien_gan_nhat).slice(0, 10) < today ? "var(--coral-600)" : "inherit" }}>{ngayVN(r.ngay_du_kien_gan_nhat)}</span>{r.ndk_tam_tuan && <> <NhanTam tuan={r.ndk_tam_tuan} /></>}
        {(r.so_lan_lui ?? 0) > 2 && <> <span className="cb r" title={`Lùi ngày DK ${r.so_lan_lui} lần`}>↻{r.so_lan_lui}</span></>}</> : <span className="badge b-warn">Chưa có</span>) },
    { k: "nguonDk", l: "Nguồn ngày dự kiến", t: "set", v: (r) => nguonNgayDk(r.ngay_du_kien_gan_nhat, r.ndk_tam_tuan) },
    { k: "loi", l: "Lỗi", t: "set", v: (r) => (loiCua.get(r.item_id)?.length ? loiCua.get(r.item_id)!.map((l) => l.ma.slice(6)) : "Không"), m: "badge",
      r: (r) => (loiCua.get(r.item_id)?.length ? loiCua.get(r.item_id)!.map((l, i) => <MaLoi key={i} ma={l.ma} ncc={l.ben === "NCC"} ten={l.ten} />) : "—") },
    // moi cot cua man cu (an mac dinh - bat o Cot ▾)
    // v0.191 (chu he thong 02/12 "thieu cac cot thong tin nhu ghi chu ..."): hien san Ghi chu, ID CRM, ID dat hang (khoa moi -> hien ca voi nguoi da luu Cot)
    { k: "gcDl", l: "Ghi chú", t: "text", v: (r) => r.ghi_chu ?? "", r: (r) => gon(r.ghi_chu ?? "") },
    { k: "crmDl", l: "ID CRM", t: "text", v: (r) => r.id_crm ?? "" },
    { k: "datDl", l: "ID đặt hàng", t: "text", v: (r) => r.id_dat_hang ?? "" },
    ...defs.filter((d) => !["ma_phe_duyet", "part_code", "part_name", "kho", "doi_tac", "so_luong_dat", "con_thieu", "nguoi_tao", "ghi_chu", "id_crm", "id_dat_hang"].includes(d.k))
      .map((d) => ({ k: `x_${d.k}`, l: d.l, t: "text" as const, v: (r: Row) => d.get(r) ?? "", r: d.render ? (r: Row) => d.render!(r) : undefined })),
  ];
  const anMacDinh = ["nguonDk", ...cotDl.filter((c) => c.k.startsWith("x_")).map((c) => c.k)];
  const daChon = all.filter((r) => chon.has(r.item_id));
  const idMo = daChon.filter((r) => r.theo_doi && r.tinh_trang !== "DONG").map((r) => r.item_id);
  const pushNcc = async () => {
    if (!daChon.length) { toast("Tick dòng cần push trước"); return; }
    if (!idMo.length) { toast("Các dòng đã chọn đều đã đóng — không còn gì để push"); return; }
    if (!BAT_TAO_MAIL_NHAC) { setLh(idMo); return; }
    if (!confirm(`Tạo mail nhắc cho ${idMo.length} dòng còn mở?`)) return;
    try { setPushKq(await taoPushDoiTac(idMo)); setChon(new Set()); refresh(); } catch (e: any) { toast(e?.body?.error === "READ_ONLY" ? "Bạn không có quyền push một số dòng đã chọn" : "Lỗi tạo push"); }
  };
  const khoDs = [...new Set(((khoQ.data ?? []) as any[]).map((k) => k.ten_kho).filter(Boolean))] as string[];
  if (q.isLoading) return <Spinner />;
  return (
    <div className="gd-p">
      {lienKet.length > 0 && <div className="note blue" style={{ marginBottom: 14, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>Lọc từ liên kết:
        {lienKet.map((x) => <span key={x.k} className="chip">{x.l}<button onClick={() => setLoc((l) => ({ ...l, [x.k]: "" }))} aria-label="Xoá lọc">×</button></span>)}</div>}
      <DaiLuong tieuDe="Dòng LK theo 8 giai đoạn" defs={GD8_LK} dem={dem} loi={coLoi} chon={moc} onChon={setMoc} />
      <DaiNgayTam n={soTam} donVi="dòng" loc={chiTam} onLoc={() => setChiTam((x) => !x)} onImport={coImportNgayDk(me.data) ? () => setHop("ndkx") : undefined} />
      <BangDemo id="lk-ton" tieuDe={loc.nhom === NHOM_MAC_DINH ? "Dòng linh kiện chưa về đủ" : "Dòng linh kiện"} cot={cotDl} dong={rows} khoa={(r) => r.item_id}
        anMacDinh={anMacDinh} chon={chon} onChon={setChon} bam={(r) => setTam({ eo: r.eo_id, item: r.item_id })} tenFile="LK_ton"
        tongTxt={(rs) => "thiếu " + soVN(rs.reduce((s, r) => s + (r.so_luong_con_thieu ?? 0), 0))} />
      {daChon.length ? (
        <ThanhViec buoc={`Đã chọn ${daChon.length}`} buocXanh vaiTro="Dòng LK" moTa="Thao tác áp cho mọi mục đã chọn" chinh={{ label: BAT_TAO_MAIL_NHAC ? "Push NCC ›" : "Đã nhắc đối tác ›", onClick: pushNcc }}
          phu={[{ label: "Giải trình chung", onClick: () => setHop("gt") },
            { label: "Yêu cầu hủy dòng", nguyHiem: true, onClick: () => { const eos = [...new Set(daChon.map((r) => r.eo_id))]; if (eos.length > 1) toast("Yêu cầu hủy dòng: chọn các dòng của cùng 1 PO"); else setYc({ eo: eos[0], ids: daChon.map((r) => r.item_id) }); } },
            { label: "Bỏ chọn", onClick: () => setChon(new Set()) }]} />
      ) : (
        <ThanhViec buoc="LK tồn" vaiTro="KH cung ứng" moTa="Tick dòng để push NCC, nhập ngày DK hoặc giải trình chung" chinh={{ label: "Push NCC ›", onClick: pushNcc }}
          phu={[...(coImportNgayDk(me.data) ? [{ label: "⇪ Import ngày DK (Excel)", title: "File 4 cột: Mã PO, Mã linh kiện, Kho, Ngày dự kiến", onClick: () => setHop("ndkx") }] : []),
            { label: "📅 Kế hoạch tuần KRF", onClick: () => nav("/don-hang/ke-hoach-tuan") }, { label: "✉ Ngày KRF từ mail", onClick: () => setHop("krf") },
            { label: "⇪ Import kế hoạch có số lượng", title: "File đủ cột: số lượng, nhiều đợt, ngày nhà máy cam kết", onClick: () => setHop("kh") }]} />
      )}
      {tam && <TamDongPo eoId={tam.eo} itemId={tam.item} onClose={() => { setTam(null); refresh(); }} />}
      {moBl && <NganBoLoc gt={bl} onClose={() => setMoBl(false)} onApDung={(g) => { setBl(g); setMoBl(false); }}
        nhom={[["kho", "Kho", khoDs], ["ncc", "Đối tác", goiY.data?.doi_tac ?? []], ["han", "Đúng / trễ hạn giai đoạn", ["Trễ hạn giai đoạn", "Đúng hạn"]]]}
        ngay={[["ngay_du_kien_gan_nhat", "Ngày dự kiến"], ["ngay_ban_hanh", "Ngày ban hành"], ["ngay_dat", "Ngày đặt"], ["ngay_tao", "Ngày tạo dòng"]]}
        co={[["cuaToi", "Chỉ đơn của tôi"], ["apDung", "Chỉ EO áp dụng quy tắc theo dõi"]]} />}
      {hop === "gt" && <GiaiTrinhDongModal dongs={daChon.map((r) => ({ item_id: r.item_id, eo_id: r.eo_id, ma_po: r.ma_phe_duyet || r.eo_code, part_code: r.part_code, part_name: r.part_name }))}
        onClose={() => setHop("")} onSaved={() => { setHop(""); setChon(new Set()); refresh(); }} />}
      {hop === "krf" && <KrfGoiYModal onClose={() => setHop("")} onSaved={refresh} onMoDong={(d) => { setHop(""); setNdk(d); }} />}
      {hop === "ndkx" && <ImportNgayDkModal onClose={() => setHop("")} />}
      {hop === "kh" && <KeHoachExcelModal onClose={() => setHop("")} onDone={refresh} />}
      {ndk && <NgayHangVeModal dong={ndk} onClose={() => setNdk(null)} onSaved={() => { setNdk(null); refresh(); }} />}
      {lh && <LienHeDoiTacModal ids={lh} nhan={`${lh.length} dòng đã chọn`} onClose={() => setLh(null)} onSaved={(kq) => { setLh(null); setChon(new Set()); refresh(); toast(`Đã ghi nhận nhắc đối tác cho ${kq.so_dong} dòng`); }} />}
      {pushKq && <PushKetQua dot={pushKq} onClose={() => setPushKq(null)} />}
      {yc && <YeuCauTuEo eoId={yc.eo} loai="HUY_DONG" chon={yc.ids} onClose={() => setYc(null)} onDone={() => { setYc(null); setChon(new Set()); refresh(); }} />}
    </div>
  );
}
const GD8_LK = [["G1", "Lập EO"], ["G2", "Thẩm định"], ["G3", "Duyệt mua"], ["G4", "Gửi đơn NCC"], ["G5", "Chờ ngày DK"], ["G6", "Chờ hàng"], ["G7", "Nhập kho"], ["G8", "Giao bù"]].map(([k, l]) => ({ k, l }));
