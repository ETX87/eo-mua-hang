/**
 * v0.178 TRANG CHI TIET PO = DUNG man "po-detail" cua demo duoc duyet (dot 2 ke hoach "giong 100% demo", ../KE_HOACH_GIONG_DEMO_100.md).
 *  Thanh tren: nut quay lai · ma PO · ‹ › PO truoc / sau · 6 tab chu (Linh kien, Hang ve MISA, Loi & giai trinh, Yeu cau thay doi, Tai lieu, Nhat ky & trao doi).
 *  Than: the "Tien trinh PO" (luong 8 moc + ▾ Xem chi tiet) · TONG HOP 3 the (So luong / Loi / Tien & moc) · noi dung tab · cot nhat ky ben phai (≥ 1500px).
 *  Bam 1 dong LK = tam truot "don dat" (3 loai ngay, loi cua dong, cong cu dong, nhap ngay DK moi). Thanh viec ghim day = viec gap nhat cua ban o PO;
 *  tick nhieu dong -> thanh viec doi sang thao tac hang loat. Moi thao tac / quyen / API giu nguyen ban truoc (EoQuickView, eoActions).
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Spinner } from "../../components/ui";
import { ThanhViec, type ViecPhu } from "../../components/ThanhViec";
import { BangDemo, type CotBang, soVN, ngayVN } from "../../gd/Bang";
import { BadgeGd, BadgeTT, Kpi, LuongMoc, MaLoi, TheHop, type MocLuong } from "../../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../../gd/ThanhTren";
import { laMau } from "../../gd/mau/mau";
import { ten } from "../../lib/format";
import { EVENT_LABEL, moTaSuKien } from "../../lib/eventLabels";
import { trangThaiGt, congGioLV, demGioLV, nowVN } from "../../lib/giaiTrinh";
import { phanLoaiPhieu, TT_PHIEU } from "../../lib/keHoachMisa";
import { FILE_ACCEPT, checkFile, uploadEoFiles } from "../../lib/files";
import { docAnh } from "../../components/AnhGt";
import { GiaiTrinhChiTiet } from "../../components/SoGiaiTrinh";
import { YeuCauChiTiet, YeuCauTuEo, TEN_YC, type LoaiYc } from "../../components/YeuCau";
import {
  quyenEo, CongCuKeHoach, PlanModal, QtyModal, CancelModal, ReopenModal, RecallModal, ReplacePartModal, AddItemModal, BulkPlanModal,
  actionsFor, ApprovalActionModal, TuChoiDongModal, HuyDongModal, KetThucSomModal, SuaThongTinDongModal, KetThucSomPoModal, xuatDongEo,
} from "./eoActions";
import { type Dong, NgayHangVeModal, GiaiTrinhModal, LichSuModal, taoPushDoiTac, PushKetQua, BAT_TAO_MAIL_NHAC, type MailNhac, LienHeDoiTacModal } from "../theodoi/shared";
import { GiaiTrinhPoModal } from "../theodoi/GiaiTrinhPo";
import { useQuickView } from "../../components/quickview/QuickView";

const GD8: [string, string][] = [["G1", "Lập EO"], ["G2", "Thẩm định"], ["G3", "Duyệt mua"], ["G4", "Gửi đơn NCC"], ["G5", "Chờ ngày DK"], ["G6", "Chờ hàng"], ["G7", "Nhập kho"], ["G8", "Giao bù"]];
const THU_TU = GD8.map((g) => g[0]);
const tenGd = (k: string) => (k === "XONG" ? "Đủ hàng" : k === "HUY" ? "Đã hủy" : GD8.find((g) => g[0] === k)?.[1] ?? k);
const ngayNgan = (s?: string | null) => { if (!s) return ""; const [, m, d] = String(s).slice(0, 10).split("-"); return `${d}/${m}`; };
const gioPhut = (s?: string | null) => String(s ?? "").slice(11, 16);
const tien = (n: number) => soVN(n) + " đ";
const pctTron = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const homNay = () => nowVN().slice(0, 10);
type Tab = "lk" | "hv" | "loi" | "yc" | "file" | "nk";
type Nhom = "duyet" | "capnhat" | "kehoach" | "loi" | "mail" | "binhluan";
const MAU_NK: Record<Nhom, string> = { duyet: "#ff9500", capnhat: "#0a84ff", kehoach: "#2fb350", loi: "#ff3b30", mail: "#af52de", binhluan: "#6e6e73" };
const NHOM_NK: [Nhom | "all", string][] = [["all", "Tất cả"], ["duyet", "Duyệt"], ["kehoach", "Kế hoạch"], ["loi", "Lỗi"], ["mail", "Mail & push"], ["binhluan", "Bình luận"]];
const nhomCua = (t: string): Nhom => /SUBMIT|APPROVE|REJECT|REVIEW|ISSUE|RECALL|REQUEST_UPDATE|CANCEL_EO|REOPEN_EO/.test(t) ? "duyet" : /PLAN/.test(t) ? "kehoach" : /GIAI_TRINH|LOI/.test(t) ? "loi" : /MAIL|PUSH/.test(t) ? "mail" : "capnhat";
const MA_CEO: Record<string, [string, string]> = { LUI: ["201", "Lùi ngày DK ≥ 3 lần"], XA: ["202", "Ngày DK ≥ 30 ngày"], LOI: ["203", "≥ 3 lỗi"] };
const YC_MAU: Record<string, string> = { HUY_PO: "b-err", HUY_DONG: "b-warn", DOI_MA: "b-info", DOI_SL: "b-vio" };
const YC_TT: Record<string, [string, string]> = { CHO_DUYET: ["Chờ duyệt", "b-warn"], DA_DUYET: ["Đã duyệt · đã áp dụng", "b-ok"], TU_CHOI: ["Từ chối", "b-err"], DA_RUT: ["Người gửi đã rút", ""], LOI_AP_DUNG: ["Duyệt nhưng không áp dụng được", "b-err"] };

/** trang thai loi theo 5 nhan cua demo (CHO / QUA_HAN / VI_PHAM / DA_GT / TU) - tinh tu lib/giaiTrinh nhu moi man loi */
function ttLoi(l: any, gtBy: Map<number, any>): { tt: string; han_gt: string | null } {
  if (l.mau_tt) return { tt: l.mau_tt, han_gt: l.mau_han ?? null };
  const k = trangThaiGt(l, gtBy);
  const tt = k.tt === "CAN_GT" ? "CHO" : k.tt === "QUA_HAN" ? "QUA_HAN" : k.tt === "VI_PHAM" ? "VI_PHAM" : k.tt === "DA_GT" ? "DA_GT"
    : k.tt === "TAY" ? (l.trang_thai === "CHO_GIAI_TRINH" ? "CHO" : "DA_GT") : "TU";
  return { tt, han_gt: k.hanGt };
}

/** danh sach PO de ‹ › (trang danh sach luu vao sessionStorage "po-ds"; che do mau = moi PO demo) */
function dsPo(): number[] {
  try { const v = JSON.parse(sessionStorage.getItem("po-ds") ?? "null"); if (Array.isArray(v) && v.length) return v; } catch { /* */ }
  return laMau() ? Array.from({ length: 46 }, (_, i) => i + 1) : [];
}

export default function TrangPo() {
  const { id: idS } = useParams();
  const id = Number(idS);
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const qv = useQuickView();
  const [sp, setSp] = useSearchParams();
  const tab = (["lk", "hv", "loi", "yc", "file", "nk"].includes(sp.get("tab") ?? "") ? sp.get("tab") : "lk") as Tab;
  const doiTab = (t: string) => setSp(t === "lk" ? {} : { tab: t }, { replace: true });
  const goc = useQuery({ queryKey: ["eo", String(id)], queryFn: () => api.get<any>(`/eo/${id}`), enabled: id > 0 });
  const bs = useQuery({ queryKey: ["eo-bo-sung", id], queryFn: () => api.get<any>(`/xem/eo/${id}/bo-sung`), enabled: id > 0 });
  const sdh = useQuery({ queryKey: ["so-don-hang", "eo", id], queryFn: () => api.get<{ rows: any[] }>(`/so-don-hang?eo_id=${id}`), enabled: id > 0 });
  const ycQ = useQuery({ queryKey: ["yeu-cau", id, ""], queryFn: () => api.get<{ rows: any[] }>(`/yeu-cau?eo_id=${id}&xem=tat_ca`), enabled: id > 0 });
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<any>("/users/me") });
  const [jr, setJr] = useState(() => localStorage.getItem("po-jr") !== "0");
  const datJr = (v: boolean) => { setJr(v); localStorage.setItem("po-jr", v ? "1" : "0"); };
  const [vd, setVd] = useState(false);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [md, setMd] = useState<{ k: string; x?: any } | null>(null);
  const [tamDong, setTamDong] = useState<number | null>(null);
  const [moYc, setMoYc] = useState<{ loai: LoaiYc; chon?: number[] } | null>(null);
  const [xemYc, setXemYc] = useState<any | null>(null);
  const [gtv, setGtv] = useState<number | null>(null);
  const [pushKq, setPushKq] = useState<MailNhac | null>(null);
  const [lh, setLh] = useState<number[] | null>(null);
  const [nhomNk, setNhomNk] = useState<Nhom | "all">("all");
  const [cmt, setCmt] = useState("");
  const [khExcel, setKhExcel] = useState(false);
  useEffect(() => { setChon(new Set()); setTamDong(null); setVd(false); }, [id]);
  // mo tu man loi (location.state.loi) -> mo san tab Loi & giai trinh
  const locSt = useLocation().state as { loi?: unknown } | null;
  useEffect(() => { if (locSt?.loi) doiTab("loi"); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const d = goc.data, b = bs.data;
  const eo = d?.eo;
  const items: any[] = d?.items ?? [];
  const rows: any[] = sdh.data?.rows ?? [];
  const rowBy = useMemo(() => new Map(rows.map((r) => [r.item_id, r])), [rows]);
  const tdBy = useMemo(() => new Map(((b?.theo_doi ?? []) as any[]).map((t) => [t.item_id, t])), [b]);
  const itemBy = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const gtBy = useMemo(() => new Map(((b?.giai_trinh ?? []) as any[]).map((g) => [g.id, g])), [b]);
  // loi TINH thong ke (moc tu 20/11/2026 - luat 15) kem trang thai 5 nhan
  const loi = useMemo(() => ((b?.loi ?? []) as any[]).filter((l) => l.tinh).map((l) => ({ ...l, ...ttLoi(l, gtBy) })), [b, gtBy]);
  const ycRows: any[] = ycQ.data?.rows ?? [];
  const phieu = useMemo(() => (b?.phieu_amis ? phanLoaiPhieu(b.phieu_amis, items, d?.plans ?? []) : []), [b, items, d]);

  // nhat ky hop nhat (su kien, binh luan, loi, push, mail) - nhu popup cu, ve kieu .ev cua demo
  const nk = useMemo(() => {
    if (!d) return [] as { at: string; nhom: Nhom; h: string; ai: string; text?: string | null }[];
    // du lieu mau (demo): nhat ky chi gom su kien mau, khong ghep them loi / push / mail tu dong
    const chiSuKien = (d.events as any[]).some((e) => e.mau_h);
    const out: { at: string; nhom: Nhom; h: string; ai: string; text?: string | null }[] = [];
    for (const e of d.events as any[]) {
      const it = itemBy.get(e.entity_id);
      out.push({ at: e.created_at, nhom: e.mau_nhom ?? nhomCua(e.event_type), h: e.mau_h ?? `${EVENT_LABEL[e.event_type] ?? e.event_type}${e.entity_type === "eo_item" && it ? ` · ${it.part_code}` : ""}`,
        ai: e.user_email ? ten(e.user_email) : "Hệ thống", text: e.mau_h ? null : moTaSuKien(e) });
    }
    for (const c of d.comments as any[]) out.push({ at: c.created_at, nhom: "binhluan", h: `"${c.noi_dung}"`, ai: ten(c.user_email) });
    if (!chiSuKien) for (const l of (b?.loi ?? []) as any[]) out.push({ at: String(l.han ?? l.created_at), nhom: "loi", h: `Ghi lỗi ${l.ma_loi ?? l.quy_tac}${l.ten_ma ? ` · ${l.ten_ma}` : ""}`, ai: "Hệ thống",
      text: itemBy.get(l.eo_item_id)?.part_code });
    if (!chiSuKien) for (const p of (b?.push ?? []) as any[]) out.push({ at: p.created_at, nhom: "mail", h: `Push NCC ${p.doi_tac ?? ""} · ${p.ma_push}`, ai: ten(p.created_by), text: `${p.so_dong} dòng` });
    if (!chiSuKien) for (const m of (b?.mail ?? []) as any[]) out.push({ at: m.thoi_gian || m.synced_at, nhom: "mail", h: `${m.huong === "GUI" ? "✉ Gửi" : "✉ Nhận"}: ${m.tieu_de ?? ""}`, ai: (m.huong === "GUI" ? m.den : m.tu) ?? "", text: m.tom_tat });
    return out.sort((x, y) => String(y.at).localeCompare(String(x.at))).slice(0, 800);
  }, [d, b, itemBy]);

  const tieuDe = eo ? eo.approval_code || eo.eo_code : "Chi tiết PO";
  const ds = dsPo();
  const vt = ds.indexOf(id);
  const tabs = d ? [
    { k: "lk", l: "Linh kiện", c: items.length },
    { k: "hv", l: "Hàng về MISA", c: phieu.length },
    { k: "loi", l: "Lỗi & giải trình", c: loi.length, red: loi.some((l) => ["CHO", "QUA_HAN"].includes(l.tt)) },
    { k: "yc", l: "Yêu cầu thay đổi", c: ycRows.length, red: ycRows.some((y) => y.trang_thai === "CHO_DUYET") },
    { k: "file", l: "Tài liệu", c: d.files.length },
    { k: "nk", l: "Nhật ký & trao đổi", c: nk.length },
  ] : undefined;
  useThanhTren({
    tieuDe, phu: eo?.tieu_de ?? undefined, thuC2: true,
    back: () => ((window.history.state?.idx ?? 0) > 0 ? nav(-1) : nav("/eo")),
    truoc: ds.length ? <span style={{ display: "flex", gap: 2 }}>
      <button className="icb" title="PO trước" disabled={vt <= 0} onClick={() => vt > 0 && nav(`/eo/${ds[vt - 1]}${tab !== "lk" ? `?tab=${tab}` : ""}`)}>‹</button>
      <button className="icb" title="PO sau" disabled={vt < 0 || vt >= ds.length - 1} onClick={() => vt >= 0 && vt < ds.length - 1 && nav(`/eo/${ds[vt + 1]}${tab !== "lk" ? `?tab=${tab}` : ""}`)}>›</button></span> : undefined,
    sau: !jr && tab !== "nk" ? <button className="rl" onClick={() => datJr(true)}>☰ Nhật ký</button> : undefined,
    tabs, tab, onTab: doiTab,
  }, [tieuDe, eo?.tieu_de, JSON.stringify(tabs), tab, jr, vt, ds.length]);

  if (!(id > 0)) return <div className="empty">Mã PO không hợp lệ.</div>;
  if (goc.isLoading) return <Spinner />;
  if (!d || !eo) return <div className="gd-p"><div className="card"><div className="empty">Không tải được PO.</div></div></div>;

  const P = quyenEo(eo, me.data);
  const xong = () => { setMd(null); qc.invalidateQueries(); };
  const huy = (r: any) => r.line_status === "CANCELLED_LINE";
  const song = items.filter((r) => !huy(r));
  const today = homNay();

  // ---------- giai doan PO + luong 8 moc ----------
  const gdPo = ["DRAFT", "REJECTED"].includes(eo.trang_thai) ? "G1" : eo.trang_thai === "IN_REVIEW" ? "G2" : eo.trang_thai === "WAITING_FINAL_APPROVAL" ? "G3"
    : eo.trang_thai === "CANCELLED" ? "HUY"
    : (() => { const g = song.map((r) => rowBy.get(r.id)?.gd_hien_tai).filter((k) => k && !["XONG", "HUY"].includes(k)) as string[];
      return g.length ? g.sort((a, c) => THU_TU.indexOf(a) - THU_TU.indexOf(c))[0] : "XONG"; })();
  const idx = gdPo === "XONG" ? 8 : gdPo === "HUY" ? -1 : THU_TU.indexOf(gdPo);
  const loiGd = (k: string) => loi.filter((l) => (l.buoc ?? l.gd) === k);
  const ngayXong = (k: string) => rows.map((r) => r.moc?.[k]?.kt).filter(Boolean).sort().pop() as string | undefined;
  const hanGd = (k: string) => rows.filter((r) => r.gd_hien_tai === k).map((r) => r.moc?.[k]?.han).filter(Boolean).sort()[0] as string | undefined;
  const nguoiTD = [...new Set((d.approvals as any[]).filter((a) => a.step_type === "REVIEW" && a.submission_id === eo.current_submission_id).map((a) => ten(a.approver_email)))].join(", ");
  const ncc = [...new Set(song.map((i) => i.supplier).filter(Boolean))].join(", ");
  const phuTrach: Record<string, string> = { G1: ten(eo.created_by), G2: nguoiTD || "Người thẩm định", G3: ten(eo.final_approver_email), G4: ten(eo.created_by), G5: ten(eo.created_by),
    G6: ncc || "NCC", G7: "Kho", G8: ncc || "NCC" };
  const luong: MocLuong[] = GD8.map(([k, l], i) => {
    const tt: MocLuong["tt"] = i < idx ? "done" : i === idx ? "cur" : "";
    const ngay = tt === "done" ? ngayNgan(ngayXong(k)) : tt === "cur" ? ngayNgan(hanGd(k)) : undefined;
    const e = loiGd(k).length;
    return { k, l, tt, ngay, loi: e, tip: `${k} · ${l} — ${tt === "done" ? `Xong ${ngay ?? ""}` : tt === "cur" ? `Đang xử lý${ngay ? ` · hạn ${ngay}` : ""}` : "Chưa tới"}${e ? ` · ${e} lỗi` : ""}` };
  });
  const loiChoN = loi.filter((l) => ["CHO", "QUA_HAN"].includes(l.tt)).length;
  const ceoDong = song.map((r) => tdBy.get(r.id) as any).filter((t) => t?.ceo_chi_tiet?.length);
  const ceoMa = ceoDong[0]?.ceo_chi_tiet?.[0]?.ma as string | undefined;

  // ---------- tong hop ----------
  const t = d.tong;
  const ndkCua = (r: any) => (tdBy.get(r.id) as any)?.ngay_du_kien_gan_nhat ?? (d.plans as any[]).filter((p) => p.eo_item_id === r.id).map((p) => p.planned_date).sort().pop() ?? null;
  const ndkSom = song.map(ndkCua).filter(Boolean).sort()[0] as string | undefined;
  const kho = [...new Set(song.map((r) => r.warehouse).filter(Boolean))].join(", ");

  // ---------- dong linh kien ----------
  const ycCho = ycRows.filter((y) => y.trang_thai === "CHO_DUYET");
  const ycDong = (rid: number) => ycCho.find((y) => (y.item_ids ?? []).map(Number).includes(rid));
  const lk = items.map((r) => ({ r, id: r.id, ma: r.part_code, ten: r.part_name, sp: r.reason ?? "", gd: huy(r) ? "HUY" : rowBy.get(r.id)?.gd_hien_tai ?? (gdPo === "XONG" ? "XONG" : gdPo),
    dat: r.current_qty ?? 0, ve: r.da_dat ?? 0, thieu: r.chua_dat ?? 0, dk: ndkCua(r), loi: loi.filter((l) => l.eo_item_id === r.id), gia: r.don_gia_du_kien ?? 0, t: tdBy.get(r.id) as any }));
  type Lk = (typeof lk)[number];
  const cotLk: CotBang<Lk>[] = [
    { k: "ma", l: "Mã LK", t: "text", r: (x) => <b>{x.ma}</b>, m: "title" },
    { k: "ten", l: "Tên LK", t: "text", m: "sub" },
    { k: "sp", l: "Lý do PS", t: "set", m: "sub" },
    { k: "gd", l: "Giai đoạn", t: "set", v: (x) => (x.gd === "XONG" ? "Đủ" : x.gd === "HUY" ? "Đã hủy" : x.gd), m: "badge",
      r: (x) => { const y = ycDong(x.id); return <>{x.gd === "HUY" ? <span className="badge">Đã hủy</span> : <BadgeGd k={x.gd} l={tenGd(x.gd)} />}
        {y && <> <span className="badge b-warn" title={`${y.ma} chờ người duyệt mua — dòng tạm dừng tính lỗi`}>⏳ Chờ {y.loai === "DOI_MA" ? "đổi mã" : y.loai === "DOI_SL" ? "giảm SL" : "hủy"}</span></>}
        {x.r.post_issue_status === "PENDING" && <> <span className="badge b-vio" title="Dòng thêm sau ban hành — chờ người duyệt mua">Thêm sau BH · chờ duyệt</span></>}</>; } },
    { k: "dat", l: "SL đặt", t: "num", al: "r", m: "meta" },
    { k: "ve", l: "Đã về", t: "num", al: "r", m: "meta" },
    { k: "thieu", l: "Thiếu", t: "num", al: "r", m: "amt", r: (x) => (x.thieu > 0 ? <b style={{ color: "var(--amber-600)" }}>{soVN(x.thieu)}</b> : "0") },
    { k: "dk", l: "Ngày DK", t: "date", m: "meta" },
    { k: "loi", l: "Lỗi", t: "set", v: (x) => (x.loi.length ? x.loi.map((l: any) => String(l.ma_loi).slice(6)) : "Không"), m: "badge",
      r: (x) => (x.loi.length ? x.loi.map((l: any, i: number) => <span key={l.id}>{i > 0 && " "}<MaLoi ma={l.ma_loi} ncc={l.ben === "NCC"} ten={l.ten_ma} /><BadgeTT t={l.tt} /></span>) : "—") },
    { k: "gia", l: "Đơn giá", t: "num", al: "r", r: (x) => tien(x.gia) },
    // cot them (an mac dinh - bat o Cot ▾)
    { k: "kho", l: "Kho", t: "set", v: (x) => x.r.warehouse },
    { k: "ncc", l: "Đối tác", t: "set", v: (x) => x.r.supplier ?? "" },
    { k: "nm", l: "Ngày NM cam kết", t: "date", v: (x) => x.t?.ngay_nm_cam_ket ?? "" },
    { k: "lui", l: "Lùi ngày DK", t: "num", al: "r", v: (x) => x.t?.so_lan_lui ?? 0 },
    { k: "ceo", l: "Cấp CEO", t: "set", v: (x) => (x.t?.ceo_ly_do?.length ? x.t.ceo_ly_do.join(" · ") : "—") },
    { k: "gc", l: "Ghi chú", t: "text", v: (x) => x.r.ghi_chu ?? "" },
  ];
  const chonDong = [...chon].map(Number).filter((k) => itemBy.has(k));

  // ---------- loi ----------
  type Ll = (typeof loi)[number];
  const cotLoi: CotBang<Ll>[] = [
    { k: "po", l: "PO", t: "text", v: () => tieuDe, r: () => <span className="lk mono">{tieuDe}</span>, m: "title" },
    { k: "lk", l: "Mã LK", t: "text", v: (l) => itemBy.get(l.eo_item_id)?.part_code ?? l.part_code, m: "sub" },
    { k: "lkTen", l: "Linh kiện", t: "text", v: (l) => itemBy.get(l.eo_item_id)?.part_name ?? "", m: "sub" },
    { k: "ma", l: "Mã lỗi", t: "set", v: (l) => l.ma_loi, r: (l) => <><MaLoi ma={l.ma_loi} ncc={l.ben === "NCC"} ten={l.ten_ma} /> {l.ten_ma}</>, m: "badge" },
    { k: "ben", l: "Bên", t: "set", v: (l) => (l.ben === "NCC" ? "Đối tác" : "Nội bộ"), m: "meta" },
    { k: "gd", l: "Giai đoạn", t: "set", v: (l) => l.buoc ?? l.gd ?? "", m: "meta" },
    { k: "ai", l: "Ai lỗi", t: "set", v: (l) => (l.ben === "NCC" ? l.doi_tac || "NCC" : ten(l.nguoi_vp) || "—"), m: "sub" },
    { k: "tt", l: "Trạng thái", t: "set", v: (l) => ({ CHO: "Chờ giải trình", QUA_HAN: "Sắp hết hạn GT", VI_PHAM: "Tính vi phạm", DA_GT: "Đã giải trình", TU: "Tự khắc phục" } as any)[l.tt],
      r: (l) => (l.tt === "DA_GT" && l.giai_trinh_id ? <button className="badge b-ok" title="Mở giải trình" onClick={() => setGtv(l.giai_trinh_id)}>Đã giải trình ›</button> : <BadgeTT t={l.tt} />), m: "badge" },
    { k: "luc", l: "Phát sinh", t: "date", v: (l) => String(l.han ?? l.created_at ?? "").slice(0, 10), m: "meta" },
    { k: "han", l: "Hạn GT", t: "date", v: (l) => String(l.han_gt ?? "").slice(0, 10), m: "amt",
      r: (l) => (["CHO", "QUA_HAN"].includes(l.tt) ? <b style={{ color: l.tt === "QUA_HAN" ? "var(--coral-600)" : "inherit" }}>{ngayNgan(l.han_gt)}</b> : "—") },
  ];

  // ---------- yeu cau ----------
  const lkTxt = (y: any) => (y.loai === "HUY_PO" ? `Cả PO · ${(y.item_ids ?? []).length} dòng` : ((y.du_lieu?.truoc ?? []) as any[]).map((x) => x.part_code).join(", "));
  const gioYc = (y: any): number | null => {
    if (y.mau_gio !== undefined) return y.mau_gio;
    if (y.trang_thai !== "CHO_DUYET" || !y.tao_luc) return null;
    const han = congGioLV(y.tao_luc, 8), now = nowVN();
    return han >= now ? Math.round(demGioLV(now, han)) : -Math.round(demGioLV(han, now));
  };
  const cotYc: CotBang<any>[] = [
    { k: "ma", l: "Mã phiếu", t: "text", r: (y) => <b>{y.ma}</b>, m: "title" },
    { k: "loai", l: "Loại", t: "set", v: (y) => TEN_YC[y.loai as LoaiYc], r: (y) => <span className={`badge ${YC_MAU[y.loai]}`}>{TEN_YC[y.loai as LoaiYc]}</span>, m: "badge" },
    { k: "po", l: "PO", t: "text", v: () => tieuDe, r: () => <span className="lk mono">{tieuDe}</span>, m: "sub" },
    { k: "nd", l: "Nội dung", t: "text", v: (y) => lkTxt(y) + (y.du_lieu?.ma_moi ? " → " + y.du_lieu.ma_moi : ""), m: "sub",
      r: (y) => (y.loai === "DOI_MA" ? <>{lkTxt(y)} <b style={{ color: "var(--ocean-700)" }}>→ {y.du_lieu?.ma_moi}</b></> : y.loai === "DOI_SL" ? <>{lkTxt(y)} · SL → <b>{soVN(y.du_lieu?.sl_moi)}</b></> : lkTxt(y)) },
    { k: "ly", l: "Lý do", t: "set", v: (y) => y.ly_do_ma ?? "", m: "meta" },
    { k: "anh", l: "Ảnh", t: "num", al: "r", v: (y) => docAnh(y.hinh_anh).length, r: (y) => { const n = docAnh(y.hinh_anh).length; return n ? `📎 ${n}` : "—"; }, m: "meta" },
    { k: "nguoi", l: "Người gửi", t: "set", v: (y) => ten(y.nguoi_tao), m: "sub" },
    { k: "tao", l: "Gửi ngày", t: "date", v: (y) => String(y.tao_luc ?? "").slice(0, 10), m: "meta" },
    { k: "duyet", l: "Người duyệt", t: "set", v: (y) => (y.nguoi_duyet ? ten(y.nguoi_duyet) : "Admin") },
    { k: "tt", l: "Trạng thái", t: "set", v: (y) => YC_TT[y.trang_thai]?.[0] ?? y.trang_thai, r: (y) => <span className={`badge ${YC_TT[y.trang_thai]?.[1] ?? ""}`}>{YC_TT[y.trang_thai]?.[0] ?? y.trang_thai}</span>, m: "badge" },
    { k: "gio", l: "Hạn duyệt", t: "num", al: "r", v: (y) => gioYc(y) ?? "", m: "amt",
      r: (y) => { const g = gioYc(y); return g == null ? "—" : g < 0 ? <b style={{ color: "var(--coral-600)" }}>trễ {-g}h</b> : `còn ${g}h`; } },
  ];

  // ---------- hang ve MISA ----------
  const cotHv: CotBang<any>[] = [
    { k: "ct", l: "Số chứng từ", t: "text", v: (x) => x.r.doc_no, m: "title" },
    { k: "ngay", l: "Ngày CT", t: "date", v: (x) => String(x.r.doc_date ?? "").slice(0, 10), m: "meta" },
    { k: "ma", l: "Mã LK", t: "text", v: (x) => x.r.part_code, m: "sub" },
    { k: "sl", l: "SL nhập", t: "num", al: "r", v: (x) => x.r.qty_in, m: "amt" },
    { k: "tt", l: "Đối chiếu EO", t: "set", v: (x) => x.r.mau_tt ?? (x.tt === "KHOP" ? "Khớp" : TT_PHIEU[x.tt as keyof typeof TT_PHIEU]?.l ?? x.tt),
      r: (x) => { const l = x.r.mau_tt ?? (x.tt === "KHOP" ? "Khớp" : TT_PHIEU[x.tt as keyof typeof TT_PHIEU]?.l ?? x.tt); return <span className={`badge ${l === "Khớp" ? "b-ok" : "b-warn"}`}>{l}</span>; }, m: "badge" },
  ];

  // ---------- thanh viec ghim day ----------
  const myApr = (d.approvals as any[]).find((a) => a.status === "PENDING" && a.approver_email === me.data?.email && (d.submissions as any[]).find((s) => s.id === a.submission_id)?.status === "PENDING");
  const ycToi = ycRows.filter((y) => y.co_the_duyet);
  const loiToi = loi.filter((l) => ["CHO", "QUA_HAN"].includes(l.tt) && (l.nguoi_vp === me.data?.email || (!l.nguoi_vp && l.nguoi_dat === me.data?.email)));
  const dongSap = song.filter((r) => { const x = tdBy.get(r.id) as any; return x?.ap_dung && x.nguoi_dat === me.data?.email && ["CHO_NDK", "QUA_HAN_NDK", "TRE_NDK"].includes(x.tinh_trang); });
  const buoc = gdPo === "XONG" ? "✓ Đủ hàng" : gdPo === "HUY" ? "Đã hủy" : `Bước ${gdPo} · ${tenGd(gdPo)}`;
  const nhacTatCa = () => setLh(song.filter((r) => (r.chua_dat ?? 0) > 0).map((r) => r.id));
  const pushNcc = async (ids: number[]) => {
    if (!ids.length) { toast("Không còn dòng thiếu hàng để nhắc"); return; }
    if (!BAT_TAO_MAIL_NHAC) { setLh(ids); return; }
    if (!confirm(`Tạo mail nhắc cho ${ids.length} dòng?`)) return;
    try { setPushKq(await taoPushDoiTac(ids)); setChon(new Set()); qc.invalidateQueries(); } catch { toast("Lỗi tạo push"); }
  };
  const them: ViecPhu[] = [];
  if (loiChoN) them.push({ label: "Giải trình cả PO", onClick: () => setMd({ k: "gt-po" }) });
  if (P.issued && P.canEditPlan) them.push({ label: "📅 Lập kế hoạch hàng loạt", onClick: () => setMd({ k: "bulk" }) }, { label: "⇪ Import kế hoạch Excel", onClick: () => setKhExcel(true) });
  if (P.issued && P.canEditPlan) them.push({ label: BAT_TAO_MAIL_NHAC ? "✉ Mail nhắc giao hàng" : "📞 Ghi nhận nhắc đối tác", onClick: nhacTatCa });
  if (P.issued && P.canManage) them.push({ label: "+ Thêm dòng (duyệt sau BH)", onClick: () => setMd({ k: "add" }) });
  if (P.canEditDraft) them.push({ label: "✏️ Sửa / gửi trình", onClick: () => nav(`/eo/${id}/edit`) });
  them.push({ label: "↓ Xuất PO ra Excel", onClick: () => xuatDongEo(eo, items, d.plans, b) });
  if (P.canReopen) them.push({ label: "↺ Mở lại EO đã hủy (Admin)", onClick: () => setMd({ k: "reopen" }) });
  if (P.canCopy) them.push({ label: "Copy EO", onClick: () => nav(`/eo/new?copy=${id}`) });
  if (P.canRecall) them.push({ label: "Rút về & sửa", onClick: () => setMd({ k: "recall" }) });
  if (eo.trang_thai === "ISSUED") them.push({ label: "Yêu cầu đổi mã / hủy dòng", onClick: () => setMoYc({ loai: "DOI_MA" }) });
  if (P.canKetThucSomPo && gdPo !== "XONG") them.push({ label: "Kết thúc sớm PO", onClick: () => setMd({ k: "kts-po" }) });
  if (P.canCancel) them.push({ label: eo.trang_thai === "DRAFT" || me.data?.vai_tro === "Admin" ? "Hủy EO" : "Yêu cầu hủy PO", onClick: () => setMd({ k: "cancel" }), nguyHiem: true });

  let dock: { buoc: ReactNode; vai: string; moTa: ReactNode; chinh?: { label: string; onClick: () => void } | null; phu: ViecPhu[]; xanh?: boolean };
  if (chonDong.length && tab === "lk") {
    dock = { buoc: `Đã chọn ${chonDong.length}`, xanh: true, vai: "Dòng LK", moTa: "Thao tác áp cho mọi mục đã chọn",
      chinh: { label: "Yêu cầu đổi mã ›", onClick: () => setMoYc({ loai: "DOI_MA", chon: chonDong }) },
      phu: [{ label: "Yêu cầu hủy dòng", nguyHiem: true, onClick: () => setMoYc({ loai: "HUY_DONG", chon: chonDong }) },
        ...(P.issued && P.canEditPlan ? [{ label: BAT_TAO_MAIL_NHAC ? "Push NCC" : "📞 Đã nhắc đối tác", onClick: () => pushNcc(chonDong) }] : []),
        { label: "Bỏ chọn", onClick: () => setChon(new Set()) }] };
  } else if (ycToi.length) {
    const y = ycToi[0];
    dock = { buoc: `Phiếu ${y.ma}`, vai: "Người duyệt mua — bạn", moTa: `${TEN_YC[y.loai as LoaiYc]}: ${lkTxt(y)} — chờ bạn duyệt`, chinh: { label: "Mở phiếu ›", onClick: () => setXemYc(y) }, phu: them };
  } else if (myApr) {
    const acts = actionsFor(myApr.step_type);
    const c = acts.find((a) => a.key === "approve") ?? acts[0];
    dock = { buoc, vai: myApr.step_type === "FINAL" ? "Người duyệt mua — bạn" : "Người thẩm định — bạn", moTa: "PO đang chờ bạn duyệt — quá 8h làm việc sẽ thành lỗi 005",
      chinh: { label: `${c.label} ›`, onClick: () => setMd({ k: "duyet", x: { row: { id: myApr.id, eo_code: eo.eo_code }, action: c.key } }) },
      phu: [...acts.filter((a) => a !== c).map((a) => ({ label: a.label, nguyHiem: a.key === "reject", onClick: () => setMd({ k: "duyet", x: { row: { id: myApr.id, eo_code: eo.eo_code }, action: a.key } }) })), ...them] };
  } else if (loiToi.length || (loiChoN && me.data?.vai_tro === "Admin")) {
    dock = { buoc, vai: "KH cung ứng", moTa: `${loiChoN} lỗi chờ giải trình — 1 nội dung cho mọi linh kiện có lỗi`, chinh: { label: "Giải trình ›", onClick: () => setMd({ k: "gt-po" }) }, phu: them };
  } else if (dongSap.length) {
    dock = { buoc, vai: "KH cung ứng", moTa: `Nhập ngày dự kiến cho ${dongSap.length} dòng — hạn 8h làm việc`, chinh: { label: "Nhập ngày DK ›", onClick: () => setTamDong(dongSap[0].id) }, phu: them };
  } else if (gdPo === "XONG") {
    dock = { buoc, vai: "Hoàn tất", moTa: "PO đã về đủ — không còn việc", chinh: { label: "Xuất PO ›", onClick: () => xuatDongEo(eo, items, d.plans, b) }, phu: them.filter((x) => !String(x.label).startsWith("↓")) };
  } else if (P.canEditDraft && eo.trang_thai === "DRAFT") {
    dock = { buoc, vai: "Người lập", moTa: "EO nháp / bị trả về — sửa rồi gửi trình", chinh: { label: "Sửa / gửi trình ›", onClick: () => nav(`/eo/${id}/edit`) }, phu: them.filter((x) => !String(x.label).includes("Sửa / gửi")) };
  } else {
    const g68 = gdPo === "G6" || gdPo === "G8";
    dock = { buoc, vai: idx >= 0 && idx < 3 ? "Người lập / thẩm định" : "KH cung ứng", moTa: g68 ? "Push NCC & cập nhật ngày hàng về khi NCC trả lời" : "Theo dõi bước hiện tại",
      chinh: g68 && P.issued && P.canEditPlan ? { label: "Push NCC ›", onClick: () => pushNcc(song.filter((r) => (r.chua_dat ?? 0) > 0).map((r) => r.id)) } : null, phu: them };
  }

  // ---------- nhat ky (.ev) ----------
  const NK = ({ nhom }: { nhom: Nhom | "all" }) => <>{nk.filter((x) => nhom === "all" || x.nhom === nhom).map((x, i) => (
    <div key={i} className="ev"><i style={{ background: MAU_NK[x.nhom] }} /><div><b style={{ fontWeight: 600 }}>{x.h}</b>
      <div className="w">{x.ai} · {ngayVN(x.at)} {gioPhut(x.at)}</div>{x.text && <div className="w">{x.text}</div>}</div></div>))}
    {!nk.length && <div className="empty" style={{ padding: 14 }}>Chưa có nhật ký.</div>}</>;
  const guiBl = async () => {
    if (!cmt.trim()) return;
    try { await api.post(`/eo/${id}/comments`, { noi_dung: cmt.trim() }); setCmt(""); qc.invalidateQueries({ queryKey: ["eo", String(id)] }); } catch { toast("Lỗi gửi bình luận"); }
  };

  // ---------- noi dung ----------
  const head = (
    <div className="card" style={{ padding: "16px 18px 12px" }}>
      <div className="fhead"><h3>Tiến trình PO</h3>
        {gdPo === "XONG" ? <span className="badge b-ok">✓ Đủ hàng</span> : gdPo === "HUY" ? <span className="badge b-err">Đã hủy</span> : <span className="badge b-warn">Đang ở {gdPo} · {tenGd(gdPo)}</span>}
        {ceoMa && MA_CEO[ceoMa] && <span className="badge b-err" title={ceoDong.map((x) => (x.ceo_ly_do ?? []).join(" · ")).join("\n")}>🚩 CEO {MA_CEO[ceoMa][0]} · {MA_CEO[ceoMa][1]}</span>}
        <div className="sp" /><button className="lnk" onClick={() => setVd((v) => !v)}>{vd ? "▴ Thu gọn" : "▾ Xem chi tiết"}</button></div>
      <LuongMoc ds={luong} />
      {gdPo !== "XONG" && gdPo !== "HUY" && <div className="fsum"><b>{gdPo} · {tenGd(gdPo)}</b>{hanGd(gdPo) && <span>Hạn {ngayNgan(hanGd(gdPo))}</span>}
        {loiChoN ? <span className="tg late">{loiChoN} lỗi chờ GT</span> : <span className="tg ok">Đúng hạn</span>}</div>}
      <div className={`vdetail${vd ? " open" : ""}`}><ul className="vlist">
        {GD8.map(([k, l], i) => <li key={k}><b>{k}</b><span>{l}</span><span className="tnum">{i < idx ? `Xong ${ngayVN(ngayXong(k))}` : i === idx ? "Đang xử lý" : "—"}</span>
          <span>{i <= idx ? phuTrach[k] : ""}</span><span>{loiGd(k).map((x) => <MaLoi key={x.id} ma={x.ma_loi} ncc={x.ben === "NCC"} ten={x.ten_ma} />)}</span></li>)}
      </ul></div>
    </div>
  );
  const tongHop = <>
    <div className="sec">Tổng hợp</div>
    <div className="g3">
      <TheHop tieuDe={`1. Số lượng (${t.so_dong} dòng)`} dong={[["SL đặt", soVN(t.tong_sl_dat)], ["Đã về (đúng EO)", soVN(t.sl_da_dat), "grn"],
        ["Còn thiếu", soVN(t.sl_chua_dat), t.sl_chua_dat > 0 ? "cam" : ""], ["Đáp ứng", `${pctTron(t.sl_da_dat, t.tong_sl_dat)}%`, "big", true]]} />
      <TheHop tieuDe="2. Lỗi (từ 20/11/2026)" dong={[["Lỗi đối tác (NCC)", loi.filter((l) => l.ben === "NCC").length], ["Lỗi nội bộ", loi.filter((l) => l.ben !== "NCC").length],
        ["Đã giải trình / tự khắc phục", loi.filter((l) => ["DA_GT", "TU"].includes(l.tt)).length, "grn"], ["Chờ giải trình", loiChoN, loiChoN ? "red" : "", true]]} />
      <TheHop tieuDe="3. Tiền & mốc" dong={[["Tiền dự kiến", tien(t.tong_tien_du_kien), "big"], ["Ngày ban hành", ngayVN(eo.issued_at)],
        ["Ngày DK sớm nhất", ngayVN(ndkSom), ndkSom && ndkSom < today ? "red" : ""], ["Duyệt mua", ten(eo.final_approver_email) || "—"],
        ["Người đặt · kho", `${ten(eo.created_by)} · ${kho || "—"}`, "", "dam"]]} />
    </div>
  </>;

  let tb: ReactNode = null;
  if (tab === "lk") tb = <BangDemo id="pd-lk" tieuDe="Dòng linh kiện" cot={cotLk} dong={lk} anMacDinh={["kho", "ncc", "nm", "lui", "ceo", "gc"]}
    chon={chon} onChon={setChon} bam={(x) => setTamDong(x.id)} tenFile={`PO_${tieuDe}`}
    chanCot={(rs) => ({ dat: soVN(rs.reduce((s, x) => s + x.dat, 0)), ve: soVN(rs.reduce((s, x) => s + x.ve, 0)), thieu: soVN(rs.reduce((s, x) => s + x.thieu, 0)) })} />;
  if (tab === "hv") tb = <BangDemo id="pd-hv" tieuDe="Phiếu nhập MISA của PO" cot={cotHv} dong={phieu} khoa={(x: any) => x.r.id} trong="Chưa có phiếu nhập MISA."
    bam={(x: any) => x.r.matched_eo_item_id && setTamDong(x.r.matched_eo_item_id)} />;
  if (tab === "loi") tb = <BangDemo id="pd-loi" tieuDe="Lỗi & giải trình của PO" cot={cotLoi} dong={loi} chon={chon} onChon={setChon} trong="PO chưa có lỗi."
    bam={(l) => setTamDong(l.eo_item_id)} />;
  if (tab === "yc") tb = <>
    <div className="note blue" style={{ marginTop: 2 }}>Đơn đã gửi trình trở đi: <b>hủy PO / hủy dòng / đổi mã tương đương / giảm SL</b> phải gửi phiếu cho người duyệt mua ({ten(eo.final_approver_email) || "—"}) — có lý do, ảnh minh họa nếu có. Trong lúc chờ, dòng tạm dừng tính lỗi.</div>
    <BangDemo id="pd-yc" tieuDe="Phiếu yêu cầu của PO" cot={cotYc} dong={ycRows} bam={setXemYc} trong="PO chưa có yêu cầu thay đổi."
      congCu={!["DRAFT", "CANCELLED"].includes(eo.trang_thai) ? <button className="btn sm pri" onClick={() => setMoYc({ loai: eo.trang_thai === "ISSUED" ? "DOI_MA" : "HUY_PO" })}>+ Tạo yêu cầu</button> : undefined} />
  </>;
  if (tab === "file") tb = <TaiLieu eoId={id} files={d.files} xoaDuoc={P.canDeleteFile} onDoi={() => qc.invalidateQueries({ queryKey: ["eo", String(id)] })} />;
  if (tab === "nk") tb = <>
    <div className="sec">Nhật ký & trao đổi</div>
    <div className="card" style={{ padding: "6px 18px 10px" }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", padding: "10px 0" }}><span className="seg">
        {NHOM_NK.map(([k, l]) => <button key={k} className={nhomNk === k ? "on" : ""} onClick={() => setNhomNk(k)}>{l}</button>)}</span></div>
      <NK nhom={nhomNk} />
      <div className="cmt" style={{ padding: "12px 0 4px", border: 0 }}><input className="inp" placeholder="Viết bình luận / trao đổi…" value={cmt} onChange={(e) => setCmt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && guiBl()} />
        <button className="btn pri" onClick={guiBl}>Gửi</button></div>
    </div>
  </>;
  const coJr = tab !== "nk" && jr;
  const dongTam = tamDong != null ? lk.find((x) => x.id === tamDong) : null;

  return (
    <div className="gd-p">
      <div className={`wrapd${coJr ? " jr-on" : ""}`}>
        <div style={{ minWidth: 0 }}>{head}{tongHop}{tb}</div>
        {coJr && <aside className="jr"><div className="hd">Nhật ký xử lý<span style={{ flex: 1 }} /><button className="icb" title="Ẩn nhật ký" onClick={() => datJr(false)}>×</button></div>
          <div className="bd"><NK nhom="all" /></div>
          <div className="cmt"><input className="inp" placeholder="Bình luận…" value={cmt} onChange={(e) => setCmt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && guiBl()} /><button className="btn pri sm" onClick={guiBl}>Gửi</button></div></aside>}
      </div>
      <ThanhViec buoc={dock.buoc} buocXanh={dock.xanh} vaiTro={dock.vai} moTa={dock.moTa} chinh={dock.chinh} phu={dock.phu} />

      {dongTam && <TamDong x={dongTam} po={tieuDe} P={P} eo={eo} ycTag={ycDong(dongTam.id)} onClose={() => setTamDong(null)}
        onTool={(k) => { const r = dongTam.r; const dg = { ...(dongTam.t ?? {}), item_id: r.id, eo_id: id, eo_code: eo.eo_code, ma_phe_duyet: eo.approval_code, part_code: r.part_code, part_name: r.part_name,
          kho: r.warehouse, doi_tac: r.supplier, nguoi_dat: eo.created_by, so_luong_dat: r.current_qty, sl_nhap_amis: r.da_dat, so_luong_con_thieu: r.chua_dat, ngay_du_kien_gan_nhat: dongTam.dk } as Dong;
          if (k === "ndk") setMd({ k: "ndk", x: dg }); else if (k === "gt") setMd({ k: "gt", x: dg }); else if (k === "ls") setMd({ k: "ls", x: dg });
          else if (k === "lh") setLh([r.id]); else if (k === "ma") qv.openPart(r.part_code);
          else if (k === "doi") setMoYc({ loai: "DOI_MA", chon: [r.id] });
          else if (k === "duyet-dong") { if (confirm(`Duyệt dòng ${r.part_code} (SL ${soVN(r.current_qty)}) thêm sau ban hành?`))
            api.post(`/eo/items/${r.id}/approve-post-issue`).then(() => { qc.invalidateQueries(); setTamDong(null); }).catch(() => toast("Chỉ người duyệt mua của EO được duyệt dòng này.")); }
          else setMd({ k, x: r }); }}
        onLuu={async (body) => { await api.post("/plans", { eo_item_id: dongTam.id, ...body }); qc.invalidateQueries(); toast("Đã lưu ngày dự kiến"); }} />}
      {khExcel && <TamTruot tieuDe="Kế hoạch hàng về bằng Excel" onClose={() => setKhExcel(false)}>
        <div className="note blue" style={{ marginBottom: 12 }}>Tải mẫu kế hoạch của PO, điền ngày NM cam kết / ngày dự kiến / SL từng đợt rồi nhập lại.</div>
        <CongCuKeHoach eo={eo} items={items} plans={d.plans} onChanged={() => qc.invalidateQueries()} onMsg={(s) => toast(s)} /></TamTruot>}
      {gtv != null && <GiaiTrinhChiTiet id={gtv} onClose={() => setGtv(null)} />}
      {xemYc && <YeuCauChiTiet y={xemYc} onClose={() => { setXemYc(null); qc.invalidateQueries(); }} />}
      {moYc && <YeuCauTuEo eoId={id} loai={moYc.loai} chon={moYc.chon} onClose={() => setMoYc(null)} onDone={() => { setMoYc(null); setChon(new Set()); qc.invalidateQueries(); }} />}
      {md?.k === "duyet" && <ApprovalActionModal act={md.x} onClose={() => setMd(null)} onDone={xong} />}
      {md?.k === "recall" && <RecallModal eo={eo} onClose={() => setMd(null)} onDone={() => { xong(); nav(`/eo/${id}/edit`); }} />}
      {md?.k === "cancel" && <CancelModal eo={eo} onClose={() => setMd(null)} onDone={xong} />}
      {md?.k === "reopen" && <ReopenModal eo={eo} onClose={() => setMd(null)} onDone={xong} />}
      {md?.k === "qty" && <QtyModal item={md.x} issued={P.issued} onClose={() => setMd(null)} onSaved={xong} />}
      {md?.k === "thay" && <ReplacePartModal item={md.x} onClose={() => setMd(null)} onSaved={xong} />}
      {md?.k === "add" && <AddItemModal eoId={String(id)} phongBan={eo.phong_ban} nguoiDuyet={eo.final_approver_email} meEmail={me.data?.email} onClose={() => setMd(null)} onSaved={xong} />}
      {md?.k === "bulk" && <BulkPlanModal po={tieuDe} items={song} plans={d.plans} onClose={() => setMd(null)} onSaved={xong} />}
      {md?.k === "plan" && <PlanModal plan={md.x} items={song} po={tieuDe}
        plannedOf={(itemId: number) => (d.plans as any[]).filter((p) => p.eo_item_id === itemId).reduce((s, p) => s + (p.planned_qty || 0), 0)} onClose={() => setMd(null)} onSaved={xong} />}
      {md?.k === "ndk" && <NgayHangVeModal dong={md.x} onClose={() => setMd(null)} onSaved={xong} />}
      {md?.k === "gt-po" && <GiaiTrinhPoModal eoId={id} onClose={() => setMd(null)} onSaved={xong} />}
      {md?.k === "gt" && <GiaiTrinhModal dong={md.x} onClose={() => setMd(null)} onSaved={xong} />}
      {md?.k === "huy" && <HuyDongModal item={md.x} onClose={() => setMd(null)} onDone={xong} />}
      {md?.k === "sua-tt" && <SuaThongTinDongModal item={md.x} onClose={() => setMd(null)} onDone={xong} />}
      {md?.k === "kts-po" && <KetThucSomPoModal eo={eo} onClose={() => setMd(null)} onDone={xong} />}
      {md?.k === "kts" && <KetThucSomModal item={md.x} onClose={() => setMd(null)} onDone={xong} />}
      {md?.k === "tuchoi" && <TuChoiDongModal item={md.x} onClose={() => setMd(null)} onDone={xong} />}
      {md?.k === "ls" && <LichSuModal dong={md.x} onClose={() => setMd(null)} />}
      {pushKq && <PushKetQua dot={pushKq} onClose={() => setPushKq(null)} />}
      {lh && <LienHeDoiTacModal ids={lh} nhan={`${tieuDe} · ${lh.length} dòng`} onClose={() => setLh(null)}
        onSaved={(kq) => { setLh(null); setChon(new Set()); qc.invalidateQueries(); toast(`Đã ghi nhận nhắc đối tác cho ${kq.so_dong} dòng`); }} />}
    </div>
  );
}

/** TAM DON DAT (demo openDong): 1 dong LK - nhan, 3 o so, 3 loai ngay, loi cua dong, cong cu dong, nhap ngay du kien moi. */
function TamDong({ x, po, P, eo, ycTag, onClose, onTool, onLuu }: {
  x: any; po: string; P: any; eo: any; ycTag?: any; onClose: () => void; onTool: (k: string) => void; onLuu: (b: { planned_date: string; planned_qty: number; ghi_chu: string | null }) => Promise<void>;
}) {
  const r = x.r, t = x.t ?? {};
  const [dk, setDk] = useState<string>(x.dk ?? "");
  const [sl, setSl] = useState<string>(String(Math.max(0, x.thieu)));
  const [ly, setLy] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const active = r.line_status === "ACTIVE";
  const coLoiCho = x.loi.some((l: any) => ["CHO", "QUA_HAN"].includes(l.tt));
  const sauBH = r.post_issue_status === "PENDING" && P.canApprovePostIssue;
  const luu = async () => {
    setErr("");
    if (!dk) return setErr("Nhập ngày dự kiến.");
    if (!(Number(sl) > 0)) return setErr("Nhập SL đợt này > 0.");
    setBusy(true);
    try { await onLuu({ planned_date: dk, planned_qty: Number(sl), ghi_chu: ly.trim() || null }); onClose(); }
    catch (e: any) { setErr(e?.body?.message ?? e?.body?.error ?? "Không lưu được — dùng 📅 Kế hoạch nhiều đợt để sửa đợt đã có."); }
    finally { setBusy(false); }
  };
  const today = homNay();
  return (
    <TamTruot tieuDe={<>{r.part_code}<span className="muted" style={{ fontSize: 13, fontWeight: 500, marginLeft: 8 }}>{r.part_name}</span></>} onClose={onClose}
      ft={<>
        <button className="btn" onClick={onClose}>Mở PO</button>
        {sauBH && <><button className="btn warn-o" onClick={() => onTool("tuchoi")}>Từ chối dòng</button><button className="btn pri" onClick={() => onTool("duyet-dong")}>Duyệt dòng</button></>}
        {active && eo.trang_thai === "ISSUED" && <button className="btn" onClick={() => onTool("doi")}>Đổi mã / hủy…</button>}
        <span style={{ flex: 1 }} />
        {coLoiCho && <button className="btn warn-o" onClick={() => onTool("gt")}>Giải trình</button>}
        {P.issued && P.canEditPlan && active && <button className={`btn${sauBH ? "" : " pri"}`} disabled={busy} onClick={luu}>{busy ? "Đang lưu…" : "Lưu ngày DK"}</button>}
      </>}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
        {x.gd === "HUY" ? <span className="badge">Đã hủy</span> : <BadgeGd k={x.gd} l={tenGd(x.gd)} />}
        {ycTag && <span className="badge b-warn">⏳ Chờ {ycTag.loai === "DOI_MA" ? "đổi mã" : ycTag.loai === "DOI_SL" ? "giảm SL" : "hủy"}</span>}
        <span className="badge">{po}</span>{r.supplier && <span className="badge">{r.supplier}</span>}<span className="badge">{r.warehouse}</span>
      </div>
      <div className="g3" style={{ gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
        <Kpi l="Đặt" v={soVN(x.dat)} /><Kpi l="Đã về" v={soVN(x.ve)} cls="ok" /><Kpi l="Thiếu" v={soVN(x.thieu)} cls={x.thieu > 0 ? "cam" : ""} />
      </div>
      <div className="sec">3 loại ngày</div>
      <TheHop tieuDe={null} dong={[["Ngày NCC cam kết", ngayVN(t.ngay_nm_cam_ket)], ["Ngày dự kiến (hiện tại)", ngayVN(x.dk), x.dk && x.dk < today ? "red" : ""],
        ["Số lần lùi ngày DK", t.so_lan_lui ?? 0], ["Hạn nhập / cập nhật", ngayVN(t.han_cap_nhat_lai ?? t.han_ngay_du_kien), "", "dam"]]} />
      <div className="sec">Lỗi của dòng</div>
      {x.loi.length ? x.loi.map((l: any) => (
        <div key={l.id} className="card" style={{ padding: "12px 14px", marginBottom: 8 }}>
          <MaLoi ma={l.ma_loi} ncc={l.ben === "NCC"} ten={l.ten_ma} /> <b>{l.ten_ma}</b> {l.tt === "DA_GT" && l.giai_trinh_id ? <span className="badge b-ok">Đã giải trình</span> : <BadgeTT t={l.tt} />}
          <div className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>{l.ben === "NCC" ? "Đối tác" : "Nội bộ"} · {l.ben === "NCC" ? l.doi_tac || "NCC" : ten(l.nguoi_vp)} · phát sinh {ngayVN(l.han ?? l.created_at)}
            {["CHO", "QUA_HAN"].includes(l.tt) && l.han_gt ? ` · hạn GT ${ngayVN(l.han_gt)}` : ""}</div>
        </div>)) : <div className="empty" style={{ padding: 14 }}>Dòng chưa có lỗi.</div>}
      <div className="sec">Công cụ của dòng</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {P.issued && active && <button className="btn sm" onClick={() => onTool("ndk")}>📅 Kế hoạch nhiều đợt</button>}
        {P.issued && P.canEditPlan && active && <button className="btn sm" onClick={() => onTool("lh")}>📞 Đã nhắc đối tác</button>}
        {P.issued && <button className="btn sm" onClick={() => onTool("ls")}>🕘 Lịch sử theo dõi</button>}
        <button className="btn sm" onClick={() => onTool("ma")}>🔎 Mã LK này ở các PO</button>
        {P.canCancelLine && active && (r.da_dat ?? 0) > 0 && (r.da_dat ?? 0) < r.current_qty && <button className="btn sm" onClick={() => onTool("kts")}>Kết thúc sớm đơn</button>}
        {P.canSuaThongTin && active && <button className="btn sm" onClick={() => onTool("sua-tt")}>Sửa kho / đối tác</button>}
        {P.canEditQty && active && <button className="btn sm" onClick={() => onTool("qty")}>Sửa SL / ghi chú</button>}
        {P.issued && P.canManage && active && <button className="btn sm" onClick={() => onTool("thay")}>Thay mã tương đương</button>}
        {P.canCancelLine && active && r.post_issue_status !== "PENDING" && <button className="btn sm" onClick={() => onTool("huy")}>Hủy đơn đặt</button>}
      </div>
      {P.issued && P.canEditPlan && active && <>
        <div className="sec">Nhập ngày dự kiến mới</div>
        <div className="fg" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <div><label className="fl">Ngày dự kiến</label><input className="inp" type="date" value={dk} onChange={(e) => setDk(e.target.value)} /></div>
          <div><label className="fl">SL đợt này</label><input className="inp" value={sl} onChange={(e) => setSl(e.target.value)} /></div>
          <div style={{ gridColumn: "1/-1" }}><label className="fl">Lý do (nếu lùi ngày)</label><input className="inp" placeholder="VD: NCC báo thiếu phôi" value={ly} onChange={(e) => setLy(e.target.value)} /></div>
        </div>
        {err && <div className="note" style={{ marginTop: 10, background: "var(--coral-100)", color: "var(--coral-600)" }}>{err}</div>}
      </>}
    </TamTruot>
  );
}

/** Tab Tai lieu (demo): moi tep 1 dong (nhan loai, ten, nguoi · ngay, Tai) + o keo tha tai len. */
function TaiLieu({ eoId, files, xoaDuoc, onDoi }: { eoId: number; files: any[]; xoaDuoc: boolean; onDoi: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [keo, setKeo] = useState(false);
  const tai = async (list: File[]) => {
    if (!list.length) return;
    const bad = list.map(checkFile).filter(Boolean) as string[];
    const good = list.filter((f) => !checkFile(f));
    setErr(""); setBusy(true);
    const errs = [...bad, ...(await uploadEoFiles(eoId, good))];
    setBusy(false);
    if (errs.length) setErr(errs.join(" · "));
    if (good.length) onDoi();
  };
  const xoa = async (f: any) => {
    if (!confirm(`Xóa tệp "${f.file_name}"?`)) return;
    try { await api.del(`/eo/${eoId}/files/${f.id}`); onDoi(); } catch { setErr("Không xóa được tệp."); }
  };
  const nhan = (n: string) => { const e = (n.split(".").pop() ?? "").toLowerCase(); return [e.toUpperCase(), e === "pdf" ? "b-err" : /^(xlsx?|xlsm|csv)$/.test(e) ? "b-ok" : "b-info"]; };
  return <>
    <div className="sec">Tài liệu</div>
    <div className="card">
      {files.map((f) => { const [l, c] = nhan(f.file_name); return (
        <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid #f0f0f3" }}>
          <span className={`badge ${c}`}>{l}</span><b style={{ flex: 1, fontWeight: 500 }}>{f.file_name}</b>
          <span className="muted" style={{ fontSize: 12 }}>{ten(f.uploaded_by)} · {ngayVN(f.uploaded_at)}</span>
          <button className="lnk" disabled={!f.drive_url} onClick={() => f.drive_url && window.open(f.drive_url, "_blank", "noopener")}>Tải</button>
          {xoaDuoc && <button className="icb" title="Xóa tệp" onClick={() => xoa(f)}>×</button>}
        </div>); })}
      <div className="drop" style={{ marginTop: 14, cursor: "pointer", ...(keo ? { borderColor: "var(--brand)" } : {}) }} onClick={() => ref.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setKeo(true); }} onDragLeave={() => setKeo(false)}
        onDrop={(e) => { e.preventDefault(); setKeo(false); tai([...e.dataTransfer.files]); }}>
        {busy ? "Đang tải lên…" : <>Kéo thả tệp vào đây hoặc <b>chọn tệp</b> · Excel, ảnh, PDF, Word ≤ 20MB</>}
      </div>
      <input ref={ref} type="file" multiple accept={FILE_ACCEPT} style={{ display: "none" }} onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ""; tai(l); }} />
      {err && <div className="note" style={{ marginTop: 10, background: "var(--coral-100)", color: "var(--coral-600)" }}>{err}</div>}
    </div>
  </>;
}
