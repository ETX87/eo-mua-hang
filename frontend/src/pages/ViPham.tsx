import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { PageHeader, Card, Spinner, Modal, Popover } from "../components/ui";
import { DataTable, FilterBar, RefreshFiltersBtn, locVaSap, soCotLoc, type Col, type LocCot } from "../components/DataTable";
import { EoLink, DongLink, useQuickView, QvHeader, useAnPhu, KhuTieuDe, CotPhu } from "../components/quickview/QuickView";
import { useLop, laTrenCung } from "../lib/lop";
import { I } from "../lib/icons";
import { soLuong, ngay, ngayGio, ten } from "../lib/format";
import { exportRowsToXlsx } from "../lib/exportXlsx";
import { gopTrung, lietKe } from "../lib/gopTrung";
import { boDau } from "../lib/tonDong";
import { GiaiTrinhModal, LichSuDong, NgayHangVeModal, QUY_TAC, TINH_TRANG, useDanhMuc, type Dong } from "./theodoi/shared";
import { GiaiTrinhNhieuModal, GiaiTrinhPoModal } from "./theodoi/GiaiTrinhPo";
import { khoGon } from "../lib/kho";
import { gomCa, useCaCeo } from "../lib/caCeo";
import { AnhGt } from "../components/AnhGt";
import { NutMoGiaiTrinh } from "../components/SoGiaiTrinh";
import { BangDemo } from "../gd/Bang";
import { cotLoi, type DongLoi } from "../gd/CotLoi";
import { useThanhTren, useToast } from "../gd/ThanhTren";
import { NganBoLoc, BO_LOC_TRONG, type GtBoLoc } from "../gd/BoLoc";
import { ThanhViec } from "../components/ThanhViec";
import { GiaiTrinhChiTiet } from "../components/SoGiaiTrinh";
import { GiaiTrinhDongModal } from "./theodoi/GiaiTrinhPo";
import { TamDongPo } from "./eo/TamDongPo";


/**
 * "Vi phạm & giải trình" (/vi-pham) - theo doi rieng mang loi (backend routes/viPham.ts, migrations/0016).
 * Muc tieu 3-5 giay: dai bao "viec cua ban" theo vai tro -> the so (bam = loc) -> bang. 3 cach xem: theo loi (gom loi lap
 * cung loai tren 1 dong thanh 1 dong "x n lan"), theo PO (giai trinh chung ca PO), theo nguoi (xep hang nguoi vi pham).
 * Bam 1 dong -> chi tiet: vi sao muc nay, phai lam gi, cac lan vi pham, giai trinh, nhac nho, lich su day du.
 */
type L = Record<string, any>;
interface Data { rows: L[]; tat_ca: boolean; quan_ly: boolean; co_the_gt: boolean; me: string; vai_tro: string | null; qua_lau_gio: number; rat_lau_gio: number; danh_gia_luc: string | null }
type Nhom = { x: L; ds: L[] };

export const MUC: Record<string, { l: string; c: string; mau: string; thu: number; gt: string }> = {
  CEO: { l: "Cấp CEO", c: "reject", mau: "#8a0010", thu: 4, gt: "Dòng đang ở cấp CEO: lùi ngày dự kiến ≥ 3 lần, hoặc ngày dự kiến cách ngày đặt ≥ 30 ngày, hoặc ≥ 3 lỗi." },
  CAO: { l: "Cao", c: "reject", mau: "#d70015", thu: 3, gt: "Cùng loại lỗi lặp ≥ 3 lần trên dòng mà chưa xử lý / thành vi phạm (lần giải trình, khắc phục đúng hạn không tính), hoặc chờ giải trình ≥ 12 giờ làm việc (sắp hết hạn 16h)." },
  TB: { l: "Trung bình", c: "final", mau: "#ff6b00", thu: 2, gt: "Cùng loại lỗi lặp 2 lần chưa xử lý / thành vi phạm, hoặc chờ giải trình ≥ 8 giờ làm việc (quá lâu)." },
  THAP: { l: "Thấp", c: "review", mau: "#CA8A04", thu: 1, gt: "Lỗi lần đầu, mới phát sinh." },
};
/** Lam gi de het loi / khong bi lap lai - theo quy tac. */
const CACH_XU_LY: Record<string, string> = {
  R1: "Nhập ngày dự kiến cho dòng (nút “Ngày DK”), rồi giải trình (Do ai mặc định Nhà cung cấp; ảnh / thư bằng chứng tuỳ chọn).",
  R3: "Thứ 2 / thứ 4: tạo push đối tác cho dòng chưa có ngày dự kiến (LK đặt › tick › Push), hoặc nhắc bằng gọi điện / Zalo rồi bấm “📞 Đã nhắc đối tác” (ghi muộn trong 7 ngày vẫn tự bỏ lỗi). Có ngày dự kiến là hết lỗi lặp lại.",
  R4: "Đã quá ngày dự kiến mà chưa đủ hàng: nhập ngày dự kiến MỚI (nút “Ngày DK”), rồi giải trình (Do ai mặc định Nhà cung cấp). Không nhập → mỗi mốc quá hạn ghi thêm 1 lỗi.",
  R5: "Người duyệt: vào PO duyệt / từ chối ngay (lỗi tự đóng khi đã xử lý), rồi giải trình vì sao chậm. Chỉ chính người duyệt giải trình lỗi này.",
  TAY: "Lỗi ghi tay lúc giải trình (NCC trễ, hết hàng…) — đã có giải trình, chỉ để thống kê.",
};
const QT_DAI: Record<string, string> = {
  R1: "Sau khi EO ban hành (hoặc dòng thêm sau ban hành được duyệt) phải có ngày dự kiến trong 8 giờ làm việc với đối tác Karofi / Livotec / Korihome (dòng bắt đầu từ 08/11/2026), 16 giờ làm việc với hãng khác (T2–T6 8h, T7 4h, CN nghỉ).",
  R3: "Mỗi thứ 2 / thứ 4, dòng chưa từng có ngày dự kiến phải được push đối tác trong ngày (có mail với đối tác qua theodoimuahang@gmail.com, hoặc ghi nhận “Đã nhắc đối tác” bằng gọi điện / Zalo / tin nhắn trong kỳ cũng tính là đã push).",
  R4: "Quá ngày dự kiến mà hàng chưa về đủ → phải nhập ngày dự kiến mới trong 8 giờ làm việc.",
  R5: "Bước thẩm định / duyệt mua của PO, hoặc dòng thêm sau ban hành, chờ người duyệt quá 8 giờ làm việc từ lúc được giao (áp dụng từ 27/11/2026 08:00). Mỗi lượt chờ = 1 lỗi cho đúng người duyệt.",
  TAY: "Lỗi do người giải trình tự xác định.",
};
const MucBadge = ({ m }: { m: string }) => <span className={`badge ${MUC[m]?.c ?? "nhap"}`} title={MUC[m]?.gt} style={m === "CEO" ? { background: "#8a0010", color: "#fff" } : undefined}>{MUC[m]?.l ?? m}</span>;
/** v0.092: loi he thong tu dong (da khac phuc sau do / qua han giai trinh) - khong phai giai trinh that */
const tuDong = (l: L) => !!l.tu_dong;
/** v0.110 (chu he thong 2026-11-23): CHI loi het han giai trinh ma khong giai trinh moi la VI PHAM (backend baoCaoLoi vi_pham). */
const vp = (l: L) => !!l.vi_pham;
// v0.169 (chu he thong 30/11 "3 mau: cho giai trinh cam, qua han giai trinh do, tinh vi pham tim"): vi_pham tach 2 -
// qua han nhung chua chot (van CHO_GIAI_TRINH, giai trinh duoc) = DO · da chot (AUTO:QUA_HAN) = TIM
// v0.170: DO = con cho, sap het han (con <= min(nua han, 8h LV) - backend sap_het) · TIM = moi loi da qua han (vi_pham)
const quaHan = (l: L) => !!(l as any).sap_het && !l.vi_pham;
const daChot = (l: L) => !!l.vi_pham;
const TrangThai = ({ l }: { l: L }) => quaHan(l)
  ? <span className="badge reject" style={{ background: "#ff3b30", color: "#fff" }} title={`Sắp hết hạn giải trình ${ngayGio(l.han_gt)} — còn ${(l as any).con_gio_gt ?? "?"} giờ làm việc. Giải trình ngay, quá hạn sẽ tính vi phạm`}>Sắp hết hạn GT</span>
  : daChot(l)
  ? <span className="badge tim" style={{ background: "#af52de", color: "#fff" }} title={`Hết hạn giải trình ${ngayGio(l.han_gt)} mà không giải trình → đã chốt tính vi phạm`}>Tính vi phạm</span>
  : l.trang_thai === "CHO_GIAI_TRINH"
  ? <span className="badge final" title={`Chưa phải vi phạm. Hạn giải trình ${ngayGio(l.han_gt)} — giải trình trước hạn thì không bị ghi vi phạm`}>Cần giải trình</span>
  : l.tu_dong === "CU" ? <span className="badge nhap" title={l.gt_noi_dung ?? ""}>Bỏ qua · lỗi cũ</span>
  : l.tu_dong ? <span className="badge nhap" title={l.gt_noi_dung ?? ""}>Đã khắc phục</span>
  : <span className="badge issued" title={l.gt_pham_vi === "PO" ? "Giải trình chung cả PO" : l.gt_pham_vi === "NHIEU" ? "Giải trình chung nhiều lỗi cùng loại" : undefined}>Đã giải trình{l.gt_pham_vi === "PO" ? " (PO)" : l.gt_pham_vi === "NHIEU" ? " (chung)" : ""}</span>;
const maPo = (l: L) => l.approval_code || l.eo_code;
const mucCao = (ds: L[]) => ds.reduce((m, l) => (MUC[l.muc]?.thu ?? 0) > (MUC[m]?.thu ?? 0) ? l.muc : m, "THAP");
const cho = (l: L) => l.trang_thai === "CHO_GIAI_TRINH" && !l.vi_pham;

/**
 * Gom theo VI PHAM GOP (v0.093, backend lib/maLoi khoaViPham): cung PO + cung loai + cung ky (R1 = ca PO; R3 = ngay kiem tra; R4 = ngay DK bi qua)
 * -> 1 dong bang, ds = moi dong linh kien cua vi pham. Dai dien = dong CON CHO (neu co) moi nhat.
 */
function gomLoi(rows: L[]): Nhom[] {
  return gopTrung(rows, (l) => l.vp_khoa ?? `${l.eo_item_id}|${l.quy_tac}|${l.id}`).map(({ ds }) => {
    const s = [...ds].sort((a, b) => Number(cho(b)) - Number(cho(a)) || String(b.han ?? b.created_at).localeCompare(String(a.han ?? a.created_at)));
    return { x: { ...s[0], muc: mucCao(s), tuoi_ngay: Math.max(...s.filter((y) => cho(y) === cho(s[0])).map((y) => y.tuoi_ngay)), tuoi_gio: Math.max(...s.filter((y) => cho(y) === cho(s[0])).map((y) => y.tuoi_gio ?? 0)), qua_lau: s.some((y) => y.qua_lau) }, ds: s };
  });
}
/** so VI PHAM (khoa khong trung) trong 1 tap loi */
const soVp = (ds: L[]) => new Set(ds.map((l) => l.vp_khoa ?? l.id)).size;
const soDong = (ds: L[]) => new Set(ds.map((l) => l.eo_item_id)).size;

const KPI_DEF: { k: string; l: string; sub: string; mau: string; loc: (l: L, d: Data) => boolean }[] = [
  { k: "cho", l: "Cần giải trình", sub: "còn hạn — chưa tới mốc đỏ", mau: "#c26400", loc: (l) => cho(l) && !quaHan(l) },
  { k: "qua_han", l: "Sắp hết hạn GT", sub: "còn ≤ 8 giờ LV — giải trình ngay", mau: "#d70015", loc: quaHan },
  { k: "vi_pham", l: "Tính vi phạm", sub: "đã chốt — hết hạn không giải trình", mau: "#8e2fb8", loc: daChot },
  { k: "qua_lau", l: "Quá lâu", sub: "chờ ≥ 8h làm việc (hạn 16h)", mau: "#c26400", loc: (l) => l.qua_lau },
  { k: "lap", l: "Lặp liên tiếp", sub: "cùng lỗi ≥ 2 lần, chưa xử lý", mau: "#ff6b00", loc: (l) => cho(l) && (l.so_lan_xau ?? l.so_lan) >= 2 },
  { k: "ceo", l: "Ca CEO đang theo dõi", sub: "ca (PO + mã CEO) — khớp màn PO tồn CEO", mau: "#8a0010", loc: (l) => l.ceo && l.tinh_trang !== "DONG" },
  { k: "cao", l: "Mức cao trở lên", sub: "Cao + CEO, chưa giải trình", mau: "#a3000f", loc: (l) => cho(l) && (l.muc === "CAO" || l.muc === "CEO") },
  { k: "da_7", l: "Đã giải trình 7 ngày", sub: "kết quả xử lý gần đây", mau: "#1d8a3c", loc: (l) => !cho(l) && !tuDong(l) && !!l.gt_luc && Date.now() - Date.parse(String(l.gt_luc).replace(" ", "T") + "+07:00") < 7 * 86400_000 },
];

/** v0.129: nhom trang thai (menu phu "Vi phạm & GT" + o chon tren thanh loc) - tt tren URL. mo = can GT + vi pham; xl = da GT + da khac phuc. */
const TT_DEF: { k: string; l: string; f: (l: L) => boolean }[] = [
  { k: "cho", l: "Cần giải trình (còn hạn)", f: cho },
  { k: "qua_han", l: "Sắp hết hạn GT (còn ≤ 8h LV)", f: quaHan },
  { k: "vi_pham", l: "Tính vi phạm (đã chốt)", f: daChot },
  { k: "mo", l: "Chưa xử lý (cần GT + vi phạm)", f: (l) => cho(l) || vp(l) },
  { k: "xl", l: "Đã xử lý (giải trình / khắc phục)", f: (l) => !cho(l) && !vp(l) },
  { k: "da", l: "Đã giải trình", f: (l) => !cho(l) && !vp(l) && !tuDong(l) },
  { k: "tu_dong", l: "Đã khắc phục (tự đóng)", f: (l) => tuDong(l) && !vp(l) },
];
const BEN: Record<string, { l: string; mau: string; nen: string }> = { NCC: { l: "Đối tác", mau: "#0062c4", nen: "#e8f1fc" }, NOI_BO: { l: "Nội bộ", mau: "#c26400", nen: "#fff1dc" } };
const BenBadge = ({ b }: { b?: string }) => b && BEN[b] ? <span style={{ background: BEN[b].nen, color: BEN[b].mau, fontWeight: 700, fontSize: 11.5, borderRadius: 8, padding: "1px 6px", whiteSpace: "nowrap" }}>{BEN[b].l}</span> : <span className="muted">—</span>;
const ttTen = (l: L) => (vp(l) ? "Vi phạm" : cho(l) ? "Cần giải trình" : l.tu_dong === "CU" ? "Bỏ qua · lỗi cũ" : tuDong(l) ? "Đã khắc phục" : "Đã giải trình");
const THU_MA = (m: string) => (m?.startsWith("ER.MH-") ? Number(m.slice(6)) : 999);

/**
 * GIAI TRINH & NHAC (/vi-pham) + DA XU LY (/vi-pham?tt=xl) - v0.180 DUNG man "gt" / "gt-xl" cua demo (dot 4 "giong 100% demo").
 * Giai trinh & nhac: "Loi cua toi / Tat ca" + quy tac + bang loi cho giai trinh (cot loi chung + Bi nhac), tick -> thanh viec giai trinh chung / nhac.
 * Da xu ly: bang loi da giai trinh / tu khac phuc / tinh vi pham + noi dung giai trinh. Bam dong = tam don dat. Link cu ?tt= ?qt= ?ma= ?nguoi= ?xem= van loc.
 * Du lieu GET /api/vi-pham (backend lib/baoCaoLoi dsLoiDayDu).
 */
export default function ViPham() {
  const [sp, setSp] = useSearchParams();
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ["vi-pham"], queryFn: () => api.get<Data>("/vi-pham") });
  const d = q.data;
  const tt = sp.get("tt") ?? "cho";
  const laXl = tt === "xl";
  const xem = sp.get("xem") || "cua_toi";
  const datXem = (v: string) => setSp((s) => { const n = new URLSearchParams(s); n.set("xem", v); return n; }, { replace: true });
  const qt = (sp.get("qt") ?? "").split("|").filter(Boolean);
  const maUrl = (sp.get("ma") ?? "").split("|").filter(Boolean), nguoiUrl = sp.get("nguoi") ?? "";
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [gtv, setGtv] = useState<number | null>(null);
  const [tam, setTam] = useState<{ e: number; i: number } | null>(null);
  const [gt, setGt] = useState<DongLoi[] | null>(null);
  const [nhac, setNhac] = useState<number[] | null>(null);
  const [moBl, setMoBl] = useState(false);
  const [bl, setBl] = useState<GtBoLoc>(BO_LOC_TRONG);
  useThanhTren({ boLoc: () => setMoBl(true) }, []);
  const ttCua = (l: L) => (l.vi_pham ? "VI_PHAM" : l.trang_thai === "CHO_GIAI_TRINH" ? (l.sap_het ? "QUA_HAN" : "CHO") : l.tu_dong ? "TU" : "DA_GT");
  const tatCa = useMemo(() => (d?.rows ?? []).map((l) => ({
    id: l.id, e: l.eo_id, i: l.eo_item_id, po: l.approval_code || l.eo_code, lk: l.part_code ?? "", lkTen: l.part_name ?? "", kho: l.kho ?? "", ma: l.ma_loi ?? l.quy_tac, ten: l.ten_ma ?? "",
    ben: l.ben, gd: l.buoc ?? "", ai: l.ben === "NCC" ? l.doi_tac || "NCC" : ten(l.nguoi_vp) || "—", tt: ttCua(l), luc: String(l.han ?? l.created_at ?? "").slice(0, 10),
    han: l.han_gt ?? null, gtId: l.gt_id ?? null, nd: l.gt_noi_dung ?? null, nhac: l.so_nhac ?? 0, _toi: !!l.cua_toi, _qt: l.quy_tac, _nguoi: l.nguoi_vp,
  } as DongLoi & { _toi: boolean; _qt: string; _nguoi: string })), [d]);
  const rows = tatCa.filter((l) => (laXl ? ["DA_GT", "TU", "VI_PHAM"].includes(l.tt) : tt === "cho" ? ["CHO", "QUA_HAN"].includes(l.tt) : tt === "mo" ? ["CHO", "QUA_HAN", "VI_PHAM"].includes(l.tt) : true)
    && (laXl || xem !== "cua_toi" || l._toi) && (!qt.length || qt.includes(l._qt)) && (!maUrl.length || maUrl.includes(l.ma)) && (!nguoiUrl || l._nguoi === nguoiUrl)
    && (!bl.chon.ben?.length || bl.chon.ben.includes(l.ben === "NCC" ? "Đối tác" : "Nội bộ")) && (!bl.chon.ma?.length || bl.chon.ma.includes(l.ma)));
  const daChon = rows.filter((l) => chon.has(l.id));
  const giaiTrinh = (ds: DongLoi[]) => { const c = ds.filter((l) => ["CHO", "QUA_HAN"].includes(l.tt)); if (!c.length) { toast("Không có lỗi chờ giải trình"); return; } setGt(c); };
  const dongGt = (ds: DongLoi[]) => [...new Map(ds.map((l) => [l.i, { item_id: l.i, eo_id: l.e, ma_po: l.po, part_code: l.lk, part_name: l.lkTen }])).values()];
  if (q.isLoading || !d) return <Spinner />;
  return (
    <div className="gd-p">
      {!laXl && <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <span className="seg"><button className={xem === "cua_toi" ? "on" : ""} onClick={() => datXem("cua_toi")}>Lỗi của tôi</button><button className={xem !== "cua_toi" ? "on" : ""} onClick={() => datXem("tat_ca")}>Tất cả</button></span>
        <span className="muted" style={{ fontSize: 13 }}>Quy tắc: R5 chậm duyệt · R3 không thúc NCC · R1 chưa có ngày DK · R4 quá ngày DK · ghi tay</span></div>}
      <BangDemo id={laXl ? "gtxl" : "gt"} tieuDe={laXl ? "Lỗi đã xử lý" : tt === "cho" ? "Lỗi chờ giải trình" : "Danh sách lỗi"} dong={rows} tenFile={laXl ? "loi_da_xu_ly" : "loi_cho_giai_trinh"}
        cot={cotLoi(setGtv, laXl ? [{ k: "nd", l: "Nội dung giải trình", t: "text", v: (r) => r.nd ?? "", m: "sub" }] : [{ k: "nhac", l: "Bị nhắc", t: "num", al: "r", m: "meta" }])}
        chon={laXl ? undefined : chon} onChon={laXl ? undefined : setChon} bam={(l) => setTam({ e: l.e, i: l.i })} />
      {!laXl && (daChon.length ? (
        <ThanhViec buoc={`Đã chọn ${daChon.length}`} buocXanh vaiTro="Lỗi / việc" moTa="Thao tác áp cho mọi mục đã chọn" chinh={{ label: "Giải trình ›", onClick: () => giaiTrinh(daChon) }}
          phu={[{ label: "🔔 Nhắc giải trình", onClick: () => setNhac(daChon.map((l) => l.id)) }, { label: "Bỏ chọn", onClick: () => setChon(new Set()) }]} />
      ) : (
        <ThanhViec buoc="Giải trình & nhắc" vaiTro="Theo dõi tiến độ" moTa="Chọn lỗi để giải trình chung, nhắc, hoặc chốt vi phạm khi hết hạn"
          chinh={{ label: "Giải trình ›", onClick: () => giaiTrinh(rows.filter((l) => l.tt === "QUA_HAN").length ? rows.filter((l) => l.tt === "QUA_HAN") : rows) }}
          phu={[{ label: "🔔 Nhắc giải trình", onClick: () => setNhac(rows.map((l) => l.id)) }]} />
      ))}
      {moBl && <NganBoLoc gt={bl} onClose={() => setMoBl(false)} onApDung={(g) => { setBl(g); setMoBl(false); }}
        nhom={[["ben", "Bên chịu", ["Đối tác", "Nội bộ"]], ["ma", "Mã lỗi", [...new Set(tatCa.map((l) => l.ma))].sort()]]} />}
      {gtv != null && <GiaiTrinhChiTiet id={gtv} onClose={() => setGtv(null)} />}
      {tam && <TamDongPo eoId={tam.e} itemId={tam.i} onClose={() => { setTam(null); qc.invalidateQueries({ queryKey: ["vi-pham"] }); }} />}
      {gt && <GiaiTrinhDongModal dongs={dongGt(gt)} onClose={() => setGt(null)} onSaved={() => { setGt(null); setChon(new Set()); qc.invalidateQueries(); }} />}
      {nhac && <NhacNhoModal ids={nhac} ten={`${nhac.length} lỗi`} onClose={() => setNhac(null)} onSaved={(m) => { setNhac(null); setChon(new Set()); toast(m); qc.invalidateQueries({ queryKey: ["vi-pham"] }); }} />}
    </div>
  );
}

export function NhacNhoModal({ ids, ten: tenNhom, onClose, onSaved }: { ids: number[]; ten: string; onClose: () => void; onSaved: (msg: string) => void }) {
  const [noiDung, setNoiDung] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const gui = async () => {
    setBusy(true); setErr("");
    try {
      const r = await api.post<{ so_loi: number; so_nguoi: number }>("/vi-pham/nhac-nho", { loi_ids: ids, noi_dung: noiDung.trim() || undefined });
      onSaved(`Đã nhắc ${r.so_loi} lỗi (${r.so_nguoi} thông báo gửi tới người vi phạm).`);
    } catch (e: any) { setErr(e?.body?.error === "FORBIDDEN" ? "Chỉ quản lý (Admin / KH cung ứng / Theo dõi tiến độ) được nhắc nhở." : "Lỗi gửi nhắc nhở."); setBusy(false); }
  };
  return (
    <Modal title={`Nhắc giải trình — ${tenNhom}`} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn primary" disabled={busy} onClick={gui}>{busy ? "Đang gửi..." : `Gửi nhắc (${ids.length} lỗi)`}</button></>}>
      <div style={{ fontSize: 13 }}>
        <div className="muted" style={{ marginBottom: 8 }}>Người chịu lỗi nhận thông báo (chuông trên thanh trên cùng). Lần nhắc được lưu vào lịch sử từng lỗi.</div>
        <label className="field-label">Lời nhắn (tuỳ chọn)</label>
        <textarea className="textarea" value={noiDung} onChange={(e) => setNoiDung(e.target.value)} placeholder="vd: Giải trình trước 17h hôm nay" />
        {err && <div style={{ color: "var(--danger)", fontSize: 12.5, marginTop: 8 }}>{err}</div>}
      </div>
    </Modal>
  );
}

/**
 * Chi tiet 1 loi / vi pham gop (v0.132, chu he thong 27/11/2026 "giao dien nay kho nhin qua, tieu de dung to dam len, tim phuong an khac de nhin hon"):
 * cung bo cuc popup chi tiet (95%, 2 khu - v0.131). Dau: 1 dong nhan (muc · trang thai · ben chiu) + LUONG NGANG cua loi
 * (Phat sinh → Nhac nho → Han giai trinh → Ket qua; moc dang cho to noi). Khu CHINH: ket luan 1 cau, vi sao / phai lam gi, thong tin dong (nhan nhat, khong to dam),
 * "▾ Xem chi tiết" = cac lan loi + loi khac tren LK. Khu PHU: nhac nho + lich su linh kien (bo muc loi trung). Nut thao tac o chan.
 */
function ChiTietViPham({ n, d, tenDm, onClose, onGt, onPo, onNdk, onNhac, onDong }: {
  n: Nhom; d: Data; tenDm: (loai: string, ma: string | null) => string; onClose: () => void;
  onGt: () => void; onPo: () => void; onNdk: () => void; onNhac: () => void; onDong: () => void;
}) {
  const x = n.x;
  const { z, id } = useLop();
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape" && laTrenCung(id.current) && !document.querySelector(".hop-loc, [data-modal='']")) onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose, id]);
  const [anPhu, setAnPhu] = useAnPhu();
  const [moCt, setMoCt] = useState(false);
  const nn = useQuery({ queryKey: ["vi-pham-nhac", x.eo_item_id], queryFn: () => api.get<any[]>(`/vi-pham/dong/${x.eo_item_id}/nhac-nho`) });
  const cungDong = d.rows.filter((l) => l.eo_item_id === x.eo_item_id);
  const choN = n.ds.filter(cho).length;
  const lyDoMuc = x.muc === "CEO" ? `Dòng đang cấp CEO: ${x.ceo_ly_do.join("; ")}.`
    : x.muc === "CAO" ? (x.so_lan >= 3 ? `Lỗi này đã lặp ${x.so_lan} lần trên linh kiện.` : `Chờ giải trình ${x.tuoi_gio} giờ làm việc (≥ ${d.rat_lau_gio}).`)
    : x.muc === "TB" ? (x.so_lan >= 2 ? `Lỗi này đã lặp ${x.so_lan} lần.` : `Chờ giải trình ${x.tuoi_gio} giờ làm việc (≥ ${d.qua_lau_gio}).`)
    : "Lỗi lần đầu.";

  // ---- luong ngang cua loi: da qua (mau) / dang cho (to noi) / chua toi (xam) / bo qua (net dut)
  type Moc = { l: string; t: string; tt: "qua" | "dang" | "chua" | "bo" | "xau"; tip: string };
  const soNhac = nn.data?.length ?? x.so_nhac ?? 0;
  const ketQua: Moc = vp(x) ? { l: "Vi phạm", t: `hết hạn ${ngayGio(x.han_gt)}`, tt: "xau", tip: "Hết hạn giải trình mà không giải trình → ghi nhận vi phạm" }
    : cho(x) ? { l: "Giải trình", t: "chưa có", tt: "chua", tip: "Giải trình hoặc khắc phục trước hạn thì không bị ghi vi phạm" }
    : x.tu_dong === "CU" ? { l: "Bỏ qua", t: "lỗi cũ", tt: "bo", tip: x.gt_noi_dung ?? "" }
    : tuDong(x) ? { l: "Đã khắc phục", t: ngayGio(x.gt_luc), tt: "qua", tip: x.gt_noi_dung ?? "Hệ thống tự đóng vì đã khắc phục trong hạn" }
    : { l: "Đã giải trình", t: ngayGio(x.gt_luc), tt: "qua", tip: `${ten(x.gt_boi)} · ${x.gt_noi_dung ?? ""}` };
  const mocs: Moc[] = [
    { l: "Phát sinh lỗi", t: ngayGio(x.han), tt: "qua", tip: `${QUY_TAC[x.quy_tac] ?? x.quy_tac} — mốc lỗi ${ngayGio(x.han)}` },
    { l: soNhac ? `Nhắc nhở ×${soNhac}` : "Nhắc nhở", t: soNhac ? ngayGio((nn.data ?? [])[0]?.created_at ?? x.nhac_gan_nhat) : "chưa nhắc", tt: soNhac ? "qua" : "bo", tip: soNhac ? `${soNhac} lần nhắc · gần nhất ${ngayGio((nn.data ?? [])[0]?.created_at ?? x.nhac_gan_nhat)}` : "Chưa có lần nhắc nào" },
    ...(x.han_gt ? [{ l: "Hạn giải trình", t: cho(x) ? `${ngayGio(x.han_gt)} · còn ${x.con_gio_gt}h LV` : ngayGio(x.han_gt), tt: cho(x) ? "dang" : "qua", tip: `Hạn = mốc lỗi + ${16} giờ làm việc` } as Moc] : []),
    ketQua,
  ];
  const MAU_MOC = { qua: "#1d8a3c", dang: "#ff6b00", chua: "#d2d2d7", bo: "#86868b", xau: "#d70015" } as const;

  const L = ({ children }: { children: ReactNode }) => <div style={{ fontSize: 12, color: "var(--text-muted)", margin: "14px 0 6px" }}>{children}</div>;
  const Tt = ({ k, v }: { k: string; v: ReactNode }) => <div style={{ minWidth: 0 }}><div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{k}</div><div style={{ fontSize: 13, marginTop: 1 }}>{v || "—"}</div></div>;
  const ben = BEN[x.ben];

  return (
    <div className="qv-overlay" style={{ zIndex: z }} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="qv-panel">
        <div className="qv-head">
          <QvHeader coTruoc={false} onClose={onClose} onCloseAll={onClose} actions={<>
            {choN > 0 && d.co_the_gt && <button className="btn sm primary" onClick={onGt}><I.edit width={13} height={13} /> Giải trình{choN > 1 ? ` (${choN} lần)` : ""}</button>}
            {choN > 0 && d.co_the_gt && x.quy_tac !== "R5" && <button className="btn sm" onClick={onPo}>Giải trình cả PO</button>}
            {choN > 0 && (x.quy_tac === "R1" || x.quy_tac === "R4") && d.co_the_gt && <button className="btn sm" onClick={onNdk}><I.calendar width={13} height={13} /> Cập nhật ngày DK</button>}
            {choN > 0 && d.quan_ly && <button className="btn sm" onClick={onNhac}><I.bell width={13} height={13} /> Nhắc nhở</button>}
            <button className="btn sm" onClick={onDong}>Mở đơn hàng</button>
          </>}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span className="muted" style={{ fontSize: 13 }}>{vp(x) ? "Vi phạm" : "Lỗi"}</span>
              <span style={{ fontSize: 18, fontWeight: 600 }}>{QUY_TAC[x.quy_tac] ?? x.quy_tac}</span>
              <MucBadge m={x.muc} /><TrangThai l={x} />{ben && <BenBadge b={x.ben} />}
              {x.so_lan > 1 && <span className="badge final">lặp {x.so_lan} lần</span>}
            </div>
            <div className="muted qv-meta" style={{ fontSize: 12.5, marginTop: 3, display: "flex", gap: 14, flexWrap: "wrap" }}>
              <span>PO <EoLink id={x.eo_id}>{maPo(x)}</EoLink></span>
              <span>LK <DongLink id={x.eo_item_id} ma={x.part_code} /> {x.part_name}</span>
              <span>Mã lỗi {x.ma_loi}{x.buoc ? ` · bước ${x.buoc}` : ""}</span>
              <span>Người chịu <span style={{ color: "var(--text)" }}>{ten(x.nguoi_vp)}</span></span>
            </div>
          </QvHeader>
        </div>

        <div className={`qv-body${anPhu ? " an-phu" : ""}`}>
          <div className="qv-col">
            <KhuTieuDe loai="chinh">📌 Theo dõi chính</KhuTieuDe>
            {/* luong ngang cua loi */}
            <div className="qv-quytrinh" style={{ display: "flex", alignItems: "flex-start", padding: "14px 18px 10px" }}>
              {mocs.map((m, i) => (
                <div key={i} title={m.tip} style={{ flex: 1, minWidth: 0, position: "relative", textAlign: "center" }}>
                  {i > 0 && <div style={{ position: "absolute", top: 9, right: "50%", width: "100%", height: 3, background: m.tt === "chua" || m.tt === "bo" ? "#e8e8ed" : MAU_MOC[m.tt], zIndex: 0 }} />}
                  <div style={{ position: "relative", zIndex: 1, margin: "0 auto", width: m.tt === "dang" || m.tt === "xau" ? 22 : 18, height: m.tt === "dang" || m.tt === "xau" ? 22 : 18, marginTop: m.tt === "dang" || m.tt === "xau" ? -2 : 0,
                    borderRadius: "50%", background: m.tt === "bo" ? "#fff" : MAU_MOC[m.tt], border: m.tt === "bo" ? "2px dashed #86868b" : "3px solid #fff",
                    boxShadow: m.tt === "dang" ? "0 0 0 4px #ffd8a8" : m.tt === "xau" ? "0 0 0 4px #ffd0cc" : "0 0 0 1px #e8e8ed" }} />
                  <div style={{ fontSize: 12.5, marginTop: 6, color: m.tt === "dang" ? "#c26400" : m.tt === "xau" ? "#d70015" : m.tt === "chua" || m.tt === "bo" ? "var(--text-muted)" : "var(--text)", fontWeight: m.tt === "dang" || m.tt === "xau" ? 700 : 500 }}>{m.l}</div>
                  <div className="muted" style={{ fontSize: 11.5 }}>{m.t}</div>
                </div>
              ))}
            </div>
            <div className="qv-scroll" style={{ padding: "4px 18px 16px", fontSize: 13, lineHeight: 1.55 }}>
              {/* ket luan 1 cau - nen nhat, khong khung dam */}
              <div style={{ padding: "8px 12px", borderRadius: 10, marginTop: 8, background: vp(x) ? "#fff2f1" : cho(x) ? "#fff6e8" : "#effaf1", color: vp(x) ? "#a3000f" : cho(x) ? "#9A3412" : "#176e30" }}>
                {vp(x) ? <>Hết hạn giải trình {ngayGio(x.han_gt)} mà không có giải trình → ghi nhận vi phạm, không giải trình được nữa.</>
                  : cho(x) ? <>Cần giải trình — chưa phải vi phạm. Còn {x.con_gio_gt} giờ làm việc (hạn {ngayGio(x.han_gt)}). Giải trình hoặc khắc phục trước hạn thì không bị ghi vi phạm.</>
                  : x.tu_dong === "CU" ? <>Lỗi cũ / vi phạm chốt trước đào tạo 20/11/2026 — hệ thống tự bỏ, không tính vi phạm.</>
                  : tuDong(x) ? <>Hệ thống tự đóng vì đã khắc phục trong hạn — không tính vi phạm.</>
                  : x.quy_tac === "TAY" ? <>Lỗi do người giải trình tự ghi nhận — không tính vi phạm.</>
                  : <>Đã giải trình lúc {ngayGio(x.gt_luc)}, trước hạn — không tính vi phạm.</>}
              </div>
              {x.ceo && <div style={{ marginTop: 6, color: "#8a0010" }}>Cấp CEO vì: {x.ceo_ly_do.join(" · ")} <span className="muted">(hệ thống tự tính, không có hạn giải trình)</span></div>}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div><L>Vì sao có lỗi</L><div>{QT_DAI[x.quy_tac]}</div><div className="muted" style={{ marginTop: 4 }}>Mức {MUC[x.muc].l}: {lyDoMuc}</div></div>
                <div><L>Cần làm gì</L><div>{CACH_XU_LY[x.quy_tac]}</div></div>
              </div>

              <L>Thông tin dòng linh kiện</L>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: "10px 16px", padding: "12px 14px", background: "var(--panel-2)", borderRadius: 14 }}>
                <Tt k="Kho · đối tác" v={`${khoGon(x.kho)} · ${x.doi_tac || "—"}`} />
                <Tt k="Tình trạng dòng" v={x.tinh_trang ? TINH_TRANG[x.tinh_trang as Dong["tinh_trang"]]?.l : ""} />
                <Tt k="Ngày dự kiến · số lần lùi" v={`${ngay(x.ngay_du_kien) || "Chưa có"} · ${x.so_lan_lui} lần`} />
                <Tt k="Đã về / đặt" v={x.so_luong_dat != null ? `${soLuong(x.sl_ve)} / ${soLuong(x.so_luong_dat)}` : ""} />
                <Tt k="Người chịu lỗi" v={`${ten(x.nguoi_vp)}${x.ai_ma ? ` (${tenDm("AI", x.ai_ma)})` : ""}`} />
                <Tt k="Người đặt" v={ten(x.nguoi_dat)} />
                <Tt k="Bên chịu" v={ben?.l} />
                <Tt k="Giải trình" v={x.gt_noi_dung ? <>{x.gt_noi_dung} — {ten(x.gt_boi)}<AnhGt v={x.gt_hinh_anh} size={44} /><div><NutMoGiaiTrinh id={x.gt_id} /></div></> : ""} />
              </div>

              <div style={{ marginTop: 14 }}>
                <button type="button" className="btn ghost sm" onClick={() => setMoCt(!moCt)}>{moCt ? "▴ Thu gọn" : `▾ Xem chi tiết — các lần lỗi (${n.ds.length})${cungDong.length > n.ds.length ? " · lỗi khác trên linh kiện" : ""}`}</button>
              </div>
              {moCt && <>
                <L>Các lần lỗi ({n.ds.length}{x.so_lan > n.ds.length ? ` · tổng ${x.so_lan} lần gồm cả đã giải trình` : ""})</L>
                <div className="tbl-wrap"><table className="tbl tbl-dense">
                  <thead><tr><th>Lần</th><th>Ngày lỗi</th><th>Mốc lỗi</th><th>Hạn giải trình</th><th>Trạng thái</th><th>Chờ / phản hồi</th><th>Giải trình</th></tr></thead>
                  <tbody>{[...n.ds].reverse().map((l) => (
                    <tr key={l.id}><td>{l.lan_thu}/{l.so_lan}</td><td>{ngay(l.ngay_tham_chieu ?? l.han)}</td><td>{ngayGio(l.han)}</td><td>{l.han_gt ? ngayGio(l.han_gt) : "—"}</td><td><TrangThai l={l} /></td>
                      <td>{cho(l) ? `${l.tuoi_gio}h LV` : `sau ${l.tuoi_ngay} ngày`}</td>
                      <td style={{ fontSize: 12 }}>{l.gt_noi_dung ? <>{l.gt_noi_dung} <span className="muted">— {ten(l.gt_boi)} {ngayGio(l.gt_luc)}</span><AnhGt v={l.gt_hinh_anh} size={40} /></> : "—"}</td></tr>
                  ))}</tbody>
                </table></div>
                {cungDong.length > n.ds.length && <>
                  <L>Lỗi khác trên linh kiện này</L>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {gopTrung(cungDong.filter((l) => !n.ds.includes(l)), (l) => `${l.quy_tac}|${l.trang_thai}`).map(({ x: l, ds }) => (
                      <span key={l.id} className={`badge ${vp(l) ? "reject" : cho(l) ? "final" : "nhap"}`}>{QUY_TAC[l.quy_tac]}{ds.length > 1 ? ` × ${ds.length}` : ""} · {vp(l) ? "vi phạm" : cho(l) ? "cần GT" : "đã xử lý"}</span>
                    ))}
                  </div>
                </>}
              </>}
            </div>
          </div>

          <CotPhu an={anPhu} setAn={setAnPhu} tieuDe="Nhắc nhở · lịch sử">
            <div className="qv-phu-sec" style={{ fontSize: 12.5 }}>
              <div className="muted" style={{ marginBottom: 4 }}>Nhắc nhở ({nn.data?.length ?? 0})</div>
              {nn.isLoading ? <span className="muted">Đang tải…</span> : !(nn.data ?? []).length ? <div className="muted">Chưa có lần nhắc nào.</div> : (
                (nn.data ?? []).map((r) => (
                  <div key={r.id} style={{ padding: "3px 0" }}>
                    <span className="muted">{ngayGio(r.created_at)}</span> · {r.kenh === "TAY" ? `${ten(r.created_by)} nhắc` : "Hệ thống tự nhắc"} → {ten(r.den_email)}{r.noi_dung ? <span className="muted"> · {r.noi_dung}</span> : null}
                  </div>
                ))
              )}
            </div>
            <div className="qv-scroll" style={{ padding: "0 12px 12px" }}>
              <LichSuDong boLoi dong={{ item_id: x.eo_item_id, part_name: x.part_name, kho: x.kho, doi_tac: x.doi_tac, so_luong_dat: x.so_luong_dat ?? 0, sl_nhap_amis: x.sl_ve ?? 0, bat_dau: null, han_ngay_du_kien: null }} />
            </div>
          </CotPhu>
        </div>
      </div>
    </div>
  );
}
