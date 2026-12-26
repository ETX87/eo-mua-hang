/**
 * v0.179 DANH SACH PO = DUNG man poScr cua demo (dot 3 "giong 100% demo"): PO ton / PO cho toi / PO cho giai trinh / sap het han GT / tinh vi pham /
 * can chu y (+ moi nhom cu qua ?chip=). Khoi: (ghi chu) · the "Tien trinh PO" (bam moc = loc) · bang Excel dung chung (tai DU danh sach 1 lan, loc / sap
 * xep tren may). ≡ BO LOC = kho / doi tac / ly do PS (gui server) + khoang ngay + chi don cua toi. Bam dong = trang PO (luu thu tu cho ‹ ›).
 * PO cho toi: tick nhieu -> thanh viec "Duyet n PO"; nut App Nhiem vu. PO cho / sap het han GT: nut Giai trinh hang loat.
 */
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Spinner } from "../../components/ui";
import { ThanhViec } from "../../components/ThanhViec";
import { BangDemo, type CotBang, soVN, ngayVN } from "../../gd/Bang";
import { BadgeGd, DaiLuong } from "../../gd/Khoi";
import { useThanhTren, useToast, TamTruot } from "../../gd/ThanhTren";
import { NganBoLoc, BO_LOC_TRONG, soBoLoc, type GtBoLoc } from "../../gd/BoLoc";
import { ten } from "../../lib/format";
import { useGoiYDong } from "../../lib/goiY";
import { ApprovalActionModal, BulkPlanModal } from "./eoActions";
import { DaiNgayTam, NhanTam, nguonNgayDk } from "../../lib/loaiKeHoach";
import { KeHoachExcelModal } from "../donhang/KeHoachExcelModal";
import { ImportNgayDkModal, coImportNgayDk } from "../donhang/ImportNgayDk";
import { GiaiTrinhHangLoatModal } from "./GiaiTrinhHangLoat";
import { NutCongNhiemVu } from "./NutCongNhiemVu";
import { homNay, tenGd } from "./TamDongPo";

const MAN: Record<string, { l: string; ghiChu?: [string, string]; chon?: boolean; gt?: boolean }> = {
  con_ton: { l: "PO tồn" },
  cho_toi_duyet: { l: "PO chờ tôi", chon: true, ghiChu: ["blue", "Các PO đang ở bước bạn phải duyệt. Tick nhiều PO để duyệt hàng loạt, hoặc bấm 1 PO để xem chi tiết rồi duyệt."] },
  po_cho_gt: { l: "PO chờ giải trình", gt: true }, po_qua_han: { l: "PO sắp hết hạn GT", gt: true }, po_tinh_vp: { l: "PO tính vi phạm" },
  po_do: { l: "PO cần chú ý", ghiChu: ["", "Cảnh báo — chưa chắc có lỗi: cấp CEO, quá ngày DK, trễ nhập ngày DK, im lặng ≥ 7 ngày."] },
  // nhom cu (link tu man khac) - van mo duoc
  tat_ca: { l: "Tất cả PO" }, sau_bh_cho_toi: { l: "Chờ duyệt thêm LK", ghiChu: ["blue", "Dòng linh kiện thêm sau ban hành đang chờ bạn (người duyệt mua của PO) duyệt — bấm PO, mở dòng có nhãn \"Thêm sau BH · chờ duyệt\" để duyệt / từ chối."] }, nhap_cua_toi: { l: "Nháp / bị trả về của tôi" }, dang_tham_dinh: { l: "Đang thẩm định" }, cho_duyet_cuoi: { l: "Chờ duyệt mua" },
  da_ban_hanh: { l: "Đã ban hành (còn chờ hàng)" }, done: { l: "Đủ hàng" }, sau_bh_cho: { l: "Có dòng thêm sau BH chờ duyệt" }, po_im_lang: { l: "PO im lặng ≥ 7 ngày" },
  po_loi_cho: { l: "PO có lỗi chờ giải trình", gt: true }, po_ceo: { l: "PO cấp CEO" }, loi_doi_tac: { l: "Lỗi đối tác (chưa xử lý)" }, loi_noi_bo: { l: "Lỗi nội bộ (chưa xử lý)" },
  tu_choi_huy: { l: "Từ chối / Đã hủy" },
};
const MOC: { k: string; l: string }[] = [["G1", "Lập EO"], ["G2", "Thẩm định"], ["G3", "Duyệt mua"], ["G4", "Gửi đơn NCC"], ["G5", "Chờ ngày DK"], ["G6", "Chờ hàng"], ["G8", "Giao bù"], ["XONG", "Đủ hàng"]]
  .map(([k, l]) => ({ k, l }));
const tien = (n: number) => soVN(n) + " đ";
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const NGAY: [string, string][] = [["created_at", "Ngày tạo"], ["issued_at", "Ngày ban hành"], ["ndk_som", "Ngày DK sớm nhất"]];

export default function DsPo() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [sp] = useSearchParams();
  const chip = sp.get("chip") || "con_ton";
  const man = MAN[chip] ?? { l: "Danh sách PO" };
  const [moc, setMoc] = useState<string | null>(sp.get("moc")?.split("|")[0] || null);
  // v0.184: ?ncc= (tim nhanh -> chon NCC) = san bo loc NCC (chon nhieu, sua tiep duoc trong ≡ BO LOC)
  const [bl, setBl] = useState<GtBoLoc>(() => (sp.get("ncc") ? { ...BO_LOC_TRONG, chon: { ...BO_LOC_TRONG.chon, ncc: sp.get("ncc")!.split("|") } } : BO_LOC_TRONG));
  const [moBl, setMoBl] = useState(false);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [duyet, setDuyet] = useState<{ row: any; action: string } | null>(null);
  const [gtLoat, setGtLoat] = useState(false);
  const [ndkLoat, setNdkLoat] = useState(false);
  const [khExcel, setKhExcel] = useState(false);
  const [ndkExcel, setNdkExcel] = useState(false);
  const [chiTam, setChiTam] = useState(false); // v0.217: chi PO co dong dang dung ngay tam theo tuan
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<any>("/users/me") });
  const goiY = useGoiYDong();
  const khoQ = useQuery({ queryKey: ["dm-kho"], queryFn: () => api.get<any[]>("/danh-muc/kho") });
  const p = new URLSearchParams({ limit: "5000", ceo: "1" });
  if (chip !== "tat_ca") p.set("chip", chip);
  if (sp.get("q")) p.set("q", sp.get("q")!);
  for (const [k, ts] of [["kho", "kho"], ["doi_tac", "ncc"], ["ly_do", "ly"]] as const) if (bl.chon[ts]?.length) p.set(k, bl.chon[ts].join("|"));
  const ds = useQuery({ queryKey: ["eo-list", p.toString()], queryFn: () => api.get<{ rows: any[] }>("/eo?" + p.toString()) });
  useThanhTren({ tieuDe: MAN[chip] ? undefined : "Đơn PO · Danh sách PO", boLoc: () => setMoBl(true) }, [chip]);

  const tatCa = ds.data?.rows ?? [];
  const locMay = useMemo(() => tatCa.filter((r) => {
    if (bl.co.cuaToi && r.created_by !== me.data?.email) return false;
    if ((bl.tu || bl.den) && bl.ngayTheo) { const v = String(r[bl.ngayTheo] ?? "").slice(0, 10); if (!v || (bl.tu && v < bl.tu) || (bl.den && v > bl.den)) return false; }
    return true;
  }), [tatCa, bl, me.data]);
  const dem: Record<string, number> = {}, loi: Record<string, number> = {};
  for (const r of locMay) { dem[r.moc_po] = (dem[r.moc_po] ?? 0) + 1; if (r.vp?.cho) loi[r.moc_po] = (loi[r.moc_po] ?? 0) + 1; }
  const dong0 = moc ? locMay.filter((r) => r.moc_po === moc) : locMay;
  const soTam = dong0.filter((r) => r.so_dong_tam > 0).length;
  const dong = chiTam ? dong0.filter((r) => r.so_dong_tam > 0) : dong0;
  const cot = cotDsPo();
  const moPo = (r: any, rs: any[]) => { sessionStorage.setItem("po-ds", JSON.stringify(rs.map((x) => x.id))); nav(`/eo/${r.id}`); };
  const choToi = chip === "cho_toi_duyet";
  const coPhieu = dong.filter((r) => r.phieu_cho_toi_id);
  const daChon = dong.filter((r) => chon.has(r.id) && r.phieu_cho_toi_id);
  const chonPo = dong.filter((r) => chon.has(r.id));
  const duyetLoat = async (action: "approve" | "reject") => {
    let comment: string | undefined;
    if (action === "reject") { comment = prompt(`Lý do từ chối ${daChon.length} PO:`) ?? undefined; if (!comment?.trim()) return; }
    else if (!confirm(`Đồng ý duyệt ${daChon.length} PO đã chọn?`)) return;
    let ok = 0;
    for (const r of daChon) { try { await api.post(`/approvals/${r.phieu_cho_toi_id}/act`, { action, comment }); ok++; } catch { /* bo qua PO loi */ } }
    toast(`Đã ${action === "approve" ? "duyệt" : "từ chối"} ${ok}/${daChon.length} PO`);
    setChon(new Set()); qc.invalidateQueries();
  };
  const khoDs = [...new Set(((khoQ.data ?? []) as any[]).map((k) => k.ten_kho).filter(Boolean))] as string[];

  if (ds.isLoading) return <Spinner />;
  return (
    <div className="gd-p">
      {man.ghiChu && <div className={`note${man.ghiChu[0] ? " " + man.ghiChu[0] : ""}`} style={{ marginBottom: 14 }}>{man.ghiChu[1]}</div>}
      <DaiLuong tieuDe="Tiến trình PO" defs={MOC} dem={dem} loi={loi} chon={moc} onChon={setMoc} />
      {!choToi && <DaiNgayTam n={soTam} donVi="PO có dòng" loc={chiTam} onLoc={() => setChiTam((x) => !x)} onImport={coImportNgayDk(me.data) ? () => setNdkExcel(true) : undefined} />}
      <BangDemo id={`po-${chip}`} tieuDe={man.l} cot={cot} dong={dong} bam={moPo} tenFile={`PO_${chip}`}
        anMacDinh={["loai", "pb", "malk", "vp", "ncc_loi", "nb_loi", "thuc", "im", "tao", "bh", "nguoiDuyet", "maEo", "ma3tdo", "crm", "idDat", "veCuoi", "nguonDk", "soTam"]}
        chon={chon} onChon={setChon}
        tongTxt={(rs) => tien(rs.reduce((s, r) => s + (r.tien_dk ?? 0), 0)) + (soBoLoc(bl) ? ` · ${soBoLoc(bl)} bộ lọc khác` : "")}
        congCu={choToi ? <NutCongNhiemVu /> : undefined} />
      {/* v0.195 (chu he thong 03/12 "o man hinh danh sach PO thieu cac button va chuc nang giai trinh hang loat, nhap ngay du kien hang loat... (dang co o ban cu)") */}
      {!choToi && (chonPo.length ? (
        <ThanhViec buoc={`Đã chọn ${chonPo.length} PO`} buocXanh vaiTro="PO" moTa="Giải trình / nhập ngày DK cho các PO đã tick"
          chinh={{ label: `✎ Giải trình hàng loạt (${chonPo.length} PO) ›`, onClick: () => setGtLoat(true) }}
          phu={[{ label: "📅 Nhập ngày DK hàng loạt", onClick: () => setNdkLoat(true) }, { label: "Bỏ chọn", onClick: () => setChon(new Set()) }]} />
      ) : (
        <ThanhViec buoc={man.l} vaiTro="KH cung ứng" moTa="Tick PO để làm hàng loạt — không tick = áp cho mọi PO đang lọc"
          chinh={dong.length ? { label: "✎ Giải trình hàng loạt ›", onClick: () => setGtLoat(true) } : null}
          phu={[{ label: "📅 Nhập ngày DK hàng loạt", onClick: () => setNdkLoat(true) }, ...(coImportNgayDk(me.data) ? [{ label: "⇪ Import ngày DK (Excel)", title: "File 4 cột: Mã PO, Mã linh kiện, Kho, Ngày dự kiến", onClick: () => setNdkExcel(true) }] : []),
            { label: "📅 Kế hoạch tuần KRF", onClick: () => nav("/don-hang/ke-hoach-tuan") }, { label: "⇪ Import kế hoạch có số lượng", title: "File đủ cột: số lượng, nhiều đợt, ngày nhà máy cam kết", onClick: () => setKhExcel(true) }]} />
      ))}
      {choToi && (daChon.length ? (
        <ThanhViec buoc={`Đã chọn ${daChon.length}`} buocXanh vaiTro="PO" moTa="Thao tác áp cho mọi mục đã chọn"
          chinh={{ label: `Duyệt ${daChon.length} PO ›`, onClick: () => duyetLoat("approve") }}
          phu={[{ label: "Từ chối", nguyHiem: true, onClick: () => duyetLoat("reject") }, { label: "Bỏ chọn", onClick: () => setChon(new Set()) }]} />
      ) : (
        <ThanhViec buoc="Bước G3 · Duyệt mua" vaiTro="Người duyệt mua" moTa={`${dong.length} PO đang chờ bạn — quá 8h làm việc sẽ thành lỗi chậm duyệt (005)`}
          chinh={dong.length ? { label: "Duyệt PO đầu tiên ›", onClick: () => moPo(dong[0], dong) } : null}
          phu={coPhieu.length ? [{ label: "Từ chối", nguyHiem: true, onClick: () => setDuyet({ row: { id: coPhieu[0].phieu_cho_toi_id, eo_code: coPhieu[0].eo_code }, action: "reject" }) }] : []} />
      ))}
      {moBl && <NganBoLoc gt={bl} onClose={() => setMoBl(false)} onApDung={(g) => { setBl(g); setMoBl(false); }}
        nhom={[["kho", "Kho", khoDs], ["ncc", "Đối tác", goiY.data?.doi_tac ?? []], ["ly", "Lý do phát sinh", goiY.data?.ly_do ?? []]]}
        ngay={NGAY} co={[["cuaToi", "Chỉ đơn của tôi"]]} />}
      {duyet && <ApprovalActionModal act={duyet} onClose={() => setDuyet(null)} onDone={() => { setDuyet(null); qc.invalidateQueries(); }} />}
      {gtLoat && <GiaiTrinhHangLoatModal params={p} ids={(chonPo.length ? chonPo : dong).map((r) => r.id)} moTa={`${man.l}: ${(chonPo.length ? chonPo : dong).length} PO${chonPo.length ? " đã tick" : " đang lọc"}`}
        onClose={() => { setGtLoat(false); qc.invalidateQueries(); }} />}
      {ndkLoat && <NgayDkHangLoatPo ids={(chonPo.length ? chonPo : dong).map((r) => r.id)} onClose={() => setNdkLoat(false)} onSaved={(n) => { setNdkLoat(false); setChon(new Set()); qc.invalidateQueries(); toast(`Đã lưu kế hoạch ${n} dòng`); }} />}
      {ndkExcel && <ImportNgayDkModal onClose={() => setNdkExcel(false)} />}
      {khExcel && <KeHoachExcelModal onClose={() => setKhExcel(false)} onDone={() => qc.invalidateQueries()} />}
    </div>
  );
}

/** v0.181: cot bang danh sach PO (demo poTable) - dung chung Don PO + Dieu hanh (Diem nong / Theo PO / Duyet dang treo) */
export function cotDsPo(): CotBang<any>[] {
  const today = homNay();
  const gdTen = (k: string) => (k === "TU_CHOI" ? "Từ chối" : k === "DA_HUY" ? "Đã hủy" : tenGd(k));
  return [
    { k: "po", l: "Mã PO", t: "text", v: (r) => r.approval_code || r.eo_code, m: "title",
      r: (r) => <><span className="lk mono">{r.approval_code || r.eo_code}</span>{r.approval_code ? <div className="muted" style={{ fontSize: 11 }}>{r.eo_code}</div> : <div><span className="badge">Chưa ban hành</span></div>}</> },
    { k: "td", l: "Tiêu đề", t: "text", v: (r) => r.tieu_de ?? "", m: "sub" },
    { k: "gd", l: "Tiến trình", t: "set", v: (r) => (r.moc_po === "XONG" ? "Đủ hàng" : `${r.moc_po} · ${gdTen(r.moc_po)}`), m: "badge",
      r: (r) => (["TU_CHOI", "DA_HUY"].includes(r.moc_po) ? <span className="badge b-err">{gdTen(r.moc_po)}</span> : <BadgeGd k={r.moc_po} l={gdTen(r.moc_po)} />) },
    { k: "ncc", l: "NCC", t: "set", v: (r) => r.doi_tac_po ?? "", m: "sub" },
    { k: "nguoi", l: "Người đặt", t: "set", v: (r) => ten(r.created_by), m: "sub" },
    { k: "dong", l: "Dòng", t: "num", al: "r", v: (r) => r.so_dong, m: "meta" },
    { k: "ve", l: "Về / đặt", t: "num", al: "r", v: (r) => pct(r.sl_ve, r.tong_sl), m: "meta",
      r: (r) => <><b>{pct(r.sl_ve, r.tong_sl)}%</b><div className="muted" style={{ fontSize: 11 }}>{soVN(r.sl_ve)}/{soVN(r.tong_sl)}</div></> },
    // v0.197 (chu he thong 04/12 "PO chung hien sl da len ke hoach, sl chua len ke hoach, ty le ve theo ke hoach")
    { k: "slKh", l: "Đã lên KH", t: "num", al: "r", v: (r) => r.sl_kh ?? 0 },
    { k: "chuaKh", l: "Chưa lên KH", t: "num", al: "r", v: (r) => Math.max(0, (r.tong_sl ?? 0) - (r.sl_kh ?? 0)),
      r: (r) => { const c = Math.max(0, (r.tong_sl ?? 0) - (r.sl_kh ?? 0)); return c > 0 ? <b style={{ color: "var(--amber-600)" }}>{soVN(c)}</b> : <span style={{ color: "var(--teal-600)" }}>0</span>; } },
    { k: "veKh", l: "Về / KH đến hạn", t: "num", al: "r", v: (r) => (r.sl_kh_den_han > 0 ? Math.round((Math.min(r.sl_ve ?? 0, r.sl_kh_den_han) / r.sl_kh_den_han) * 100) : -1),
      x: (r) => (r.sl_kh_den_han > 0 ? `${Math.round((Math.min(r.sl_ve ?? 0, r.sl_kh_den_han) / r.sl_kh_den_han) * 100)}%` : ""),
      r: (r) => { if (!(r.sl_kh_den_han > 0)) return <span className="muted">—</span>; const p = Math.round((Math.min(r.sl_ve ?? 0, r.sl_kh_den_han) / r.sl_kh_den_han) * 100);
        return <b title={`Đã về ${soVN(r.sl_ve)} / KH đến hạn ${soVN(r.sl_kh_den_han)}`} style={{ color: p >= 100 ? "var(--teal-600)" : p >= 70 ? "var(--amber-600)" : "var(--coral-600)" }}>{p}%</b>; } },
    { k: "ndk", l: "Ngày DK sớm nhất", t: "date", v: (r) => r.ndk_som ?? "", m: "meta", xls: true,
      r: (r) => (r.ndk_som ? <span style={{ color: r.ndk_som < today ? "var(--coral-600)" : "inherit", fontWeight: r.ndk_som < today ? 650 : 400 }}>{ngayVN(r.ndk_som)}{r.ndk_som_tam && <> <NhanTam tuan={r.ndk_som_tam} /></>}</span> : "—") },
    { k: "nguonDk", l: "Nguồn ngày dự kiến", t: "set", v: (r) => nguonNgayDk(r.ndk_som, r.ndk_som_tam) },
    { k: "soTam", l: "Số dòng ngày tạm", t: "num", al: "r", v: (r) => r.so_dong_tam ?? 0 },
    { k: "loiCho", l: "Lỗi chờ GT", t: "num", al: "r", v: (r) => r.vp?.cho ?? 0, m: "amt", r: (r) => (r.vp?.cho ? <b style={{ color: "var(--amber-600)" }}>{r.vp.cho}</b> : "—") },
    { k: "ceo", l: "Cảnh báo", t: "set", v: (r) => (r.ceo_ma ? "CEO " + r.ceo_ma.slice(6) : "—"), m: "badge", r: (r) => (r.ceo_ma ? <span className="cb r">🚩 CEO {r.ceo_ma.slice(6)}</span> : "—") },
    // v0.201: canh bao phan quyen tham dinh / duyet luc gui trinh (backend lib/phanQuyenDuyet; null = PO gui truoc v0.201)
    { k: "pq", l: "Phân quyền", t: "set", v: (r) => (r.so_cb_pq == null ? "Chưa kiểm" : r.so_cb_pq > 0 ? "Có thể sai phân quyền" : "Đúng phân quyền"), m: "badge",
      r: (r) => (r.so_cb_pq > 0 ? <span className="badge b-err" title="Mở PO để xem chi tiết cảnh báo">⛔ Có thể sai ({r.so_cb_pq})</span> : r.so_cb_pq === 0 ? <span className="badge b-ok">Đúng</span> : <span className="muted">—</span>) },
    { k: "tien", l: "Tiền DK", t: "num", al: "r", v: (r) => r.tien_dk ?? 0, r: (r) => tien(r.tien_dk ?? 0) },
    // cot them (an mac dinh)
    { k: "loai", l: "Loại hình", t: "set", v: (r) => r.loai_hinh ?? "" },
    { k: "pb", l: "Phòng ban", t: "set", v: (r) => r.phong_ban ?? "" },
    { k: "malk", l: "Mã linh kiện", t: "text", v: (r) => r.ma_lk ?? "" },
    { k: "vp", l: "Vi phạm (hết hạn GT)", t: "num", al: "r", v: (r) => r.vp?.vi_pham ?? 0 },
    { k: "ncc_loi", l: "Lỗi đối tác", t: "num", al: "r", v: (r) => r.vp?.ncc ?? 0 },
    { k: "nb_loi", l: "Lỗi nội bộ", t: "num", al: "r", v: (r) => r.vp?.nb ?? 0 },
    { k: "thuc", l: "Thúc NCC 7 ngày", t: "num", al: "r", v: (r) => r.dh?.thuc7 ?? 0 },
    { k: "im", l: "Im lặng (ngày)", t: "num", al: "r", v: (r) => r.dh?.im_lang ?? 0 },
    { k: "tao", l: "Ngày tạo", t: "date", v: (r) => String(r.created_at ?? "").slice(0, 10), xls: true },
    { k: "bh", l: "Ngày ban hành", t: "date", v: (r) => String(r.issued_at ?? "").slice(0, 10), xls: true },
    { k: "nguoiDuyet", l: "Người duyệt mua", t: "set", v: (r) => ten(r.final_approver_email) },
    // v0.184 (chu he thong 02/12 "file excel tai ve them cot ma PO, Kho, ID CRM, ID Dat hang, ghi chu, ngay tao, ngay..."): an tren bang, LUON co trong Excel
    { k: "maEo", l: "Mã EO", t: "text", v: (r) => r.eo_code ?? "", xls: true },
    { k: "ma3tdo", l: "Mã PO (3TDO)", t: "text", v: (r) => r.approval_code ?? "", xls: true },
    { k: "khoPo", l: "Kho", t: "set", v: (r) => r.kho ?? [], xls: true },
    { k: "crm", l: "ID CRM", t: "text", v: (r) => r.crm ?? [], xls: true },
    { k: "idDat", l: "ID đặt hàng", t: "text", v: (r) => r.id_dat ?? [], xls: true },
    // v0.191: Ghi chu (PO + dong) + Kho hien san tren bang (khoa moi)
    { k: "gcPo", l: "Ghi chú", t: "text", v: (r) => [r.ghi_chu, ...(r.ghi_chu_dong ?? [])].filter(Boolean).join(" | "), xls: true,
      r: (r) => { const v = [r.ghi_chu, ...(r.ghi_chu_dong ?? [])].filter(Boolean).join(" | "); return v ? <span className="o-gon" title={v}>{v}</span> : "—"; } },
    { k: "veCuoi", l: "Ngày về gần nhất (AMIS)", t: "date", v: (r) => r.ngay_ve_cuoi ?? "", xls: true },
  ];
}

/**
 * v0.195 NHAP NGAY DK HANG LOAT nhieu PO (tu danh sach PO): lay cac dong dang hieu luc cua PO DA BAN HANH (toi da 40 PO) roi dung lai
 * BulkPlanModal (luu /plans/bulk theo tung eo_item_id - khong phu thuoc PO); ten dong ghi kem ma PO de phan biet.
 */
function NgayDkHangLoatPo({ ids, onClose, onSaved }: { ids: number[]; onClose: () => void; onSaved: (n: number) => void }) {
  const ds = ids.slice(0, 40);
  const q = useQuery({
    queryKey: ["ndk-hang-loat", ds.join(",")],
    queryFn: async () => {
      const rs = await Promise.all(ds.map((id) => api.get<any>(`/eo/${id}`).catch(() => null)));
      const items: any[] = [], plans: any[] = [];
      for (const d of rs) {
        if (!d?.eo || d.eo.trang_thai !== "ISSUED") continue;
        const ma = d.eo.approval_code || d.eo.eo_code;
        for (const i of d.items as any[]) if (i.line_status === "ACTIVE") items.push({ ...i, part_name: `${ma} · ${i.part_name ?? ""}` });
        plans.push(...(d.plans as any[]));
      }
      return { items, plans, boQua: ds.length - rs.filter((d) => d?.eo?.trang_thai === "ISSUED").length };
    },
  });
  if (q.isLoading) return <TamTruot tieuDe="Nhập ngày DK hàng loạt" onClose={onClose}><Spinner /></TamTruot>;
  if (!q.data?.items.length) return <TamTruot tieuDe="Nhập ngày DK hàng loạt" onClose={onClose}>
    <div className="note">Không có dòng nào để nhập: chỉ PO đã ban hành mới lập kế hoạch hàng về{ids.length > 40 ? " (tối đa 40 PO mỗi lần — tick bớt)" : ""}.</div></TamTruot>;
  return <BulkPlanModal po={`${ds.length - q.data.boQua} PO${q.data.boQua ? ` (bỏ qua ${q.data.boQua} PO chưa ban hành)` : ""}`} items={q.data.items} plans={q.data.plans}
    onClose={onClose} onSaved={onSaved} />;
}

