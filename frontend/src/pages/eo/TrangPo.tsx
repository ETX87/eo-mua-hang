/**
 * v0.178 TRANG CHI TIET PO = DUNG man "po-detail" cua demo duoc duyet (dot 2 ke hoach "giong 100% demo", ../KE_HOACH_GIONG_DEMO_100.md).
 *  Thanh tren: nut quay lai · ma PO · ‹ › PO truoc / sau · 6 tab chu (Linh kien, Hang ve MISA, Loi & giai trinh, Yeu cau thay doi, Tai lieu, Nhat ky & trao doi).
 *  Than: the "Tien trinh PO" (luong 8 moc + ▾ Xem chi tiet) · TONG HOP 3 the (So luong / Loi / Tien & moc) · noi dung tab · cot nhat ky ben phai (≥ 1500px).
 *  Bam 1 dong LK = tam truot "don dat" (3 loai ngay, loi cua dong, cong cu dong, nhap ngay DK moi). Thanh viec ghim day = viec gap nhat cua ban o PO;
 *  tick nhieu dong -> thanh viec doi sang thao tac hang loat. Moi thao tac / quyen / API giu nguyen ban truoc (EoQuickView, eoActions).
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { NhanTam, dotBaoCaoNhieuDong, ngayDkTuDot, nguonNgayDk } from "../../lib/loaiKeHoach";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Spinner } from "../../components/ui";
import { ThanhViec, type ViecPhu } from "../../components/ThanhViec";
import { BangDemo, type CotBang, soVN, ngayVN, boDau as boDauVN } from "../../gd/Bang";
import { ChonNhieu } from "../../components/ChonNhieu";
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
import { TamDongPo, ttLoi, tenGd, ngayNgan, homNay } from "./TamDongPo";
import { cotYc, lkTxtYc } from "../../gd/CotYc";

const GD8: [string, string][] = [["G1", "Lập EO"], ["G2", "Thẩm định"], ["G3", "Duyệt mua"], ["G4", "Gửi đơn NCC"], ["G5", "Chờ ngày DK"], ["G6", "Chờ hàng"], ["G7", "Nhập kho"], ["G8", "Giao bù"]];
const THU_TU = GD8.map((g) => g[0]);
const gioPhut = (s?: string | null) => String(s ?? "").slice(11, 16);
const tien = (n: number) => soVN(n) + " đ";
const pctTron = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
type Tab = "lk" | "kh" | "hv" | "loi" | "yc" | "file" | "nk";
type Nhom = "duyet" | "capnhat" | "kehoach" | "loi" | "mail" | "binhluan";
const MAU_NK: Record<Nhom, string> = { duyet: "#ff9500", capnhat: "#0a84ff", kehoach: "#2fb350", loi: "#ff3b30", mail: "#af52de", binhluan: "#6e6e73" };
const NHOM_NK: [Nhom, string][] = [["duyet", "Duyệt"], ["capnhat", "Cập nhật"], ["kehoach", "Kế hoạch"], ["loi", "Lỗi"], ["mail", "Mail & push"], ["binhluan", "Bình luận"]];
const nhomCua = (t: string): Nhom => /SUBMIT|APPROVE|REJECT|REVIEW|ISSUE|RECALL|REQUEST_UPDATE|CANCEL_EO|REOPEN_EO/.test(t) ? "duyet" : /PLAN/.test(t) ? "kehoach" : /GIAI_TRINH|LOI/.test(t) ? "loi" : /MAIL|PUSH/.test(t) ? "mail" : "capnhat";
const MA_CEO: Record<string, [string, string]> = { LUI: ["201", "Lùi ngày DK ≥ 3 lần"], XA: ["202", "Ngày DK ≥ 30 ngày"], LOI: ["203", "≥ 3 lỗi"] };
const YC_MAU: Record<string, string> = { HUY_PO: "b-err", HUY_DONG: "b-warn", DOI_MA: "b-info", DOI_SL: "b-vio" };
const YC_TT: Record<string, [string, string]> = { CHO_DUYET: ["Chờ duyệt", "b-warn"], DA_DUYET: ["Đã duyệt · đã áp dụng", "b-ok"], TU_CHOI: ["Từ chối", "b-err"], DA_RUT: ["Người gửi đã rút", ""], LOI_AP_DUNG: ["Duyệt nhưng không áp dụng được", "b-err"] };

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
  const [sp, setSp] = useSearchParams();
  const tab = (["lk", "kh", "hv", "loi", "yc", "file", "nk"].includes(sp.get("tab") ?? "") ? sp.get("tab") : "lk") as Tab;
  const doiTab = (t: string) => setSp(t === "lk" ? {} : { tab: t }, { replace: true });
  const goc = useQuery({ queryKey: ["eo", String(id)], queryFn: () => api.get<any>(`/eo/${id}`), enabled: id > 0 });
  const bs = useQuery({ queryKey: ["eo-bo-sung", id], queryFn: () => api.get<any>(`/xem/eo/${id}/bo-sung`), enabled: id > 0 });
  const sdh = useQuery({ queryKey: ["so-don-hang", "eo", id], queryFn: () => api.get<{ rows: any[] }>(`/so-don-hang?eo_id=${id}`), enabled: id > 0 });
  const ycQ = useQuery({ queryKey: ["yeu-cau", id, ""], queryFn: () => api.get<{ rows: any[] }>(`/yeu-cau?eo_id=${id}&xem=tat_ca`), enabled: id > 0 });
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<any>("/users/me") });
  // v0.196 (chu he thong 03/12 "mac dinh nhat ky chung se o che do tat, ai can moi mo ra xem"): khung Nhat ky xu ly mac dinh DONG (khoa moi po-jr2),
  // bam "☰ Nhat ky" tren thanh tren de mo; nguoi da mo thi may nho lua chon.
  const [jr, setJr] = useState(() => localStorage.getItem("po-jr2") === "1");
  const datJr = (v: boolean) => { setJr(v); localStorage.setItem("po-jr2", v ? "1" : "0"); };
  const [vd, setVd] = useState(false);
  // v0.185 (chu he thong 02/12 "cho phep an vao o tron tren thanh quy trinh de tao filter cho danh sach ben duoi"): moc dang loc
  const [locGd, setLocGd] = useState<string | null>(null);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [md, setMd] = useState<{ k: string; x?: any } | null>(null);
  const [tamDong, setTamDong] = useState<number | null>(null);
  const [moYc, setMoYc] = useState<{ loai: LoaiYc; chon?: number[] } | null>(null);
  const [xemYc, setXemYc] = useState<any | null>(null);
  const [gtv, setGtv] = useState<number | null>(null);
  const [pushKq, setPushKq] = useState<MailNhac | null>(null);
  const [lh, setLh] = useState<number[] | null>(null);
  // v0.188 (chu he thong 02/12 "trong nhat ky xu ly, them cong cu filter va tim kiem noi dung can tim"): 1 bo loc dung chung cho khung "Nhat ky xu ly" + tab "Nhat ky & trao doi"
  const [nkQ, setNkQ] = useState("");
  const [nkNhom, setNkNhom] = useState<Nhom[]>([]);
  const [nkNguoi, setNkNguoi] = useState<string[]>([]);
  const [nkTu, setNkTu] = useState("");
  const [nkDen, setNkDen] = useState("");
  const [cmt, setCmt] = useState("");
  const [khExcel, setKhExcel] = useState(false);
  // v0.207: link /eo/<id>?dong=<item_id> (vd tu link ngoai /EOI-<id>) -> mo san tam chi tiet dong, roi bo tham so khoi URL
  useEffect(() => {
    const d = Number(sp.get("dong"));
    setChon(new Set()); setTamDong(d > 0 ? d : null); setVd(false); setLocGd(null);
    if (sp.has("dong")) { const n = new URLSearchParams(sp); n.delete("dong"); setSp(n, { replace: true }); }
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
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
    // v0.195 (chu he thong 03/12 "don ke hoach show ke hoach theo tuan nhu the nao? cach nhap nhu the nao"): tab ke hoach ve (theo ngay + theo tuan KRF)
    { k: "kh", l: "Kế hoạch về", c: (d.plans as any[]).length },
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
  // v0.210 (chu he thong 17/12 "trang thai xong o day la dong y hay tu choi?"): G1-G3 ghi ro KET QUA duyet (Da gui trinh / Dat / Da duyet / Bi tra lai)
  // + ngay gio + nguoi bam, lay tu eo_submission + eo_approval cua lan trinh hien tai (thay chu "Xong" mo ho, khong co ngay khi PO chua ban hanh)
  const sub = (d.submissions as any[]).find((s) => s.id === eo.current_submission_id);
  const aprCur = (d.approvals as any[]).filter((a) => a.submission_id === eo.current_submission_id);
  const gioNgan = (s?: string | null) => (s ? `${ngayNgan(s)} ${String(s).slice(11, 16)}`.trim() : "");
  const ketQuaDuyet = (k: string): { nhan: string; ngay?: string; nguoi?: string; mau?: "ok" | "do" | "xam"; tc?: string; yk?: string } | null => {
    if (k === "G1") {
      const tc = ["DRAFT", "REJECTED"].includes(eo.trang_thai)
        ? aprCur.filter((a) => a.status === "REJECTED" || a.status === "REQUEST_UPDATE").sort((a, b) => String(a.action_at).localeCompare(String(b.action_at))).pop() : null;
      if (tc) {
        return { nhan: tc?.status === "REQUEST_UPDATE" ? "Bị yêu cầu sửa — gửi lại" : "Bị trả lại — sửa và gửi lại", ngay: tc?.action_at, nguoi: tc ? ten(tc.approver_email) : undefined, mau: "do" };
      }
      return sub ? { nhan: "Đã gửi trình", ngay: sub.submitted_at, nguoi: ten(sub.submitted_by), mau: "ok" } : null;
    }
    const ds = aprCur.filter((a) => a.step_type === (k === "G2" ? "REVIEW" : "FINAL"));
    if (k === "G2" && (sub?.skip_review || (ds.length && ds.every((a) => a.status === "SKIPPED")))) return { nhan: "Bỏ qua thẩm định", mau: "xam" };
    if (k !== "G2" && k !== "G3") return null;
    if (!ds.length) return null;
    const dat = ds.filter((a) => a.status === "APPROVED");
    const cuoi = dat.map((a) => a.action_at).filter(Boolean).sort().pop();
    // v0.211 (chu he thong 17/12 "nhan vien bao ho an tu choi chu khong phai duyet"): theo luat da chot (WORKFLOW_SPEC muc 4) tham dinh Tu choi
    // KHONG dung PO - van mo duyet mua, nguoi duyet mua quyet. Truoc day G2 van hien ✓ xanh -> nay hien DO "Từ chối" + nguoi + y kien.
    const tc = ds.filter((a) => a.status === "REJECTED");
    if (tc.length) {
      const yk = tc.map((a) => `${ten(a.approver_email)}: ${a.comment ? String(a.comment).replace(/\s+/g, " ") : "(không ghi ý kiến)"}`).join(" | ");
      return { nhan: tc.length === ds.length ? "Từ chối" : `Từ chối ${tc.length}/${ds.length}`, ngay: tc.map((a) => a.action_at).filter(Boolean).sort().pop(),
        nguoi: tc.map((a) => ten(a.approver_email)).join(", "), mau: "do", tc: "Từ chối", yk };
    }
    if (dat.length === ds.length) return { nhan: k === "G2" ? "Đạt" : "Đã duyệt", ngay: cuoi, nguoi: dat.map((a) => ten(a.approver_email)).join(", "), mau: "ok" };
    if (dat.length) return { nhan: `Đang xử lý · ${dat.length}/${ds.length} đạt`, nguoi: ds.map((a) => ten(a.approver_email)).join(", ") };
    return null;
  };
  const luong: MocLuong[] = GD8.map(([k, l], i) => {
    const tt: MocLuong["tt"] = i < idx ? "done" : i === idx ? "cur" : "";
    const kq = i <= idx ? ketQuaDuyet(k) : null;
    const ngay = tt === "done" ? ngayNgan(kq?.ngay ?? ngayXong(k)) : tt === "cur" ? ngayNgan(hanGd(k)) : undefined;
    const e = loiGd(k).length;
    const moTa = kq && (tt === "done" || kq.mau === "do") ? `${kq.nhan}${kq.ngay ? ` ${gioNgan(kq.ngay)}` : ""}${kq.nguoi ? ` · ${kq.nguoi}` : ""}`
      : tt === "done" ? `Xong ${ngay ?? ""}` : tt === "cur" ? `Đang xử lý${ngay ? ` · hạn ${ngay}` : ""}` : "Chưa tới";
    return { k, l, tt, ngay, loi: e, tc: tt === "done" ? kq?.tc : undefined, tip: `${k} · ${l} — ${moTa}${kq?.yk ? `\nÝ kiến: ${kq.yk}` : ""}${e ? ` · ${e} lỗi` : ""}` };
  });
  const loiChoN = loi.filter((l) => ["CHO", "QUA_HAN"].includes(l.tt)).length;
  const ceoDong = song.map((r) => tdBy.get(r.id) as any).filter((t) => t?.ceo_chi_tiet?.length);
  const ceoMa = ceoDong[0]?.ceo_chi_tiet?.[0]?.ma as string | undefined;

  // ---------- tong hop ----------
  const t = d.tong;
  const tuDot = (r: any) => ngayDkTuDot((d.plans as any[]).filter((p) => p.eo_item_id === r.id));
  const ndkCua = (r: any) => (tdBy.get(r.id) as any)?.ngay_du_kien_gan_nhat ?? tuDot(r).dk;
  const tamCua = (r: any): string | null => { const t0 = tdBy.get(r.id) as any; return t0 ? t0.ndk_tam_tuan ?? null : tuDot(r).tam; };
  const ndkSom = song.map(ndkCua).filter(Boolean).sort()[0] as string | undefined;
  const dsKho = [...new Set(song.map((r) => r.warehouse).filter(Boolean))] as string[];
  const kho = dsKho.join(", ");
  const songIds = new Set(song.map((r) => r.id));
  const khSong = dotBaoCaoNhieuDong((d.plans as any[]).filter((p0) => songIds.has(p0.eo_item_id))); // moi dong 1 loai ke hoach (v0.217)
  const khTong = khSong.reduce((a, p0) => a + (p0.planned_qty ?? 0), 0);
  const khDenHan = khSong.filter((p0) => String(p0.planned_date).slice(0, 10) <= today).reduce((a, p0) => a + (p0.planned_qty ?? 0), 0);
  const khChua = Math.max(0, song.reduce((a, r) => a + (r.current_qty ?? 0), 0) - khTong);
  // v0.185: nhieu kho -> kho dau + "+n" (re chuot xem du) de the "Tien & moc" khong tran dong
  const khoGon = dsKho.length ? dsKho[0] + (dsKho.length > 1 ? ` +${dsKho.length - 1}` : "") : "—";

  // ---------- dong linh kien ----------
  const ycCho = ycRows.filter((y) => y.trang_thai === "CHO_DUYET");
  const ycDong = (rid: number) => ycCho.find((y) => (y.item_ids ?? []).map(Number).includes(rid));
  const lk = items.map((r) => ({ r, id: r.id, ma: r.part_code, ten: r.part_name, sp: r.reason ?? "", gd: huy(r) ? "HUY" : rowBy.get(r.id)?.gd_hien_tai ?? (gdPo === "XONG" ? "XONG" : gdPo),
    dat: r.current_qty ?? 0, ve: r.da_dat ?? 0, thieu: r.chua_dat ?? 0, dk: ndkCua(r), tam: tamCua(r), loi: loi.filter((l) => l.eo_item_id === r.id), gia: r.don_gia_du_kien ?? 0, t: tdBy.get(r.id) as any }));
  type Lk = (typeof lk)[number];
  const cotLk: CotBang<Lk>[] = [
    { k: "ma", l: "Mã LK", t: "text", r: (x) => <b>{x.ma}</b>, m: "title" },
    // v0.189: cot an "PO" - go ma PO cua chinh trang nay vao o tim tren cung van thay du dong (truoc: loc mat het dong); co trong Excel
    { k: "poMa", l: "PO", t: "text", v: () => `${eo.approval_code ?? ""} ${eo.eo_code}`.trim(), xls: true },
    { k: "ten", l: "Tên LK", t: "text", m: "sub" },
    /* v0.187 cot Kho sau Ten LK (chu he thong 02/12) */ { k: "khoLk", l: "Kho", t: "set", v: (x) => x.r.warehouse ?? "", m: "meta" },
    { k: "sp", l: "Lý do PS", t: "set", m: "sub" },
    { k: "gd", l: "Giai đoạn", t: "set", v: (x) => (x.gd === "XONG" ? "Đủ" : x.gd === "HUY" ? "Đã hủy" : x.gd), m: "badge",
      r: (x) => { const y = ycDong(x.id); return <>{x.gd === "HUY" ? <span className="badge">Đã hủy</span> : <BadgeGd k={x.gd} l={tenGd(x.gd)} />}
        {y && <> <span className="badge b-warn" title={`${y.ma} chờ người duyệt mua — dòng tạm dừng tính lỗi`}>⏳ Chờ {y.loai === "DOI_MA" ? "đổi mã" : y.loai === "DOI_SL" ? "giảm SL" : "hủy"}</span></>}
        {x.r.post_issue_status === "PENDING" && <> <span className="badge b-vio" title="Dòng thêm sau ban hành — chờ người duyệt mua">Thêm sau BH · chờ duyệt</span></>}</>; } },
    { k: "dat", l: "SL đặt", t: "num", al: "r", m: "meta" },
    { k: "ve", l: "Đã về", t: "num", al: "r", m: "meta" },
    { k: "thieu", l: "Thiếu", t: "num", al: "r", m: "amt", r: (x) => (x.thieu > 0 ? <b style={{ color: "var(--amber-600)" }}>{soVN(x.thieu)}</b> : "0") },
    { k: "dk", l: "Ngày DK", t: "date", m: "meta", r: (x) => <>{ngayVN(x.dk)}{x.tam && x.thieu > 0 && <> <NhanTam tuan={x.tam} /></>}</> },
    { k: "nguonDk", l: "Nguồn ngày dự kiến", t: "set", v: (x) => nguonNgayDk(x.dk, x.tam) },
    { k: "loi", l: "Lỗi", t: "set", v: (x) => (x.loi.length ? x.loi.map((l: any) => String(l.ma_loi).slice(6)) : "Không"), m: "badge",
      r: (x) => (x.loi.length ? x.loi.map((l: any, i: number) => <span key={l.id}>{i > 0 && " "}<MaLoi ma={l.ma_loi} ncc={l.ben === "NCC"} ten={l.ten_ma} /><BadgeTT t={l.tt} /></span>) : "—") },
    { k: "gia", l: "Đơn giá", t: "num", al: "r", r: (x) => tien(x.gia) },
    // v0.191: hien san Ghi chu, ID CRM, ID dat hang cua dong (khoa moi)
    { k: "gcLk", l: "Ghi chú", t: "text", v: (x) => x.r.ghi_chu ?? "", r: (x) => (x.r.ghi_chu ? <span className="o-gon" title={x.r.ghi_chu}>{x.r.ghi_chu}</span> : "—") },
    { k: "crmLk", l: "ID CRM", t: "text", v: (x) => x.r.crm_id ?? "" },
    { k: "datLk", l: "ID đặt hàng", t: "text", v: (x) => x.r.order_id ?? "" },
    // cot them (an mac dinh - bat o Cot ▾)
    { k: "ncc", l: "Đối tác", t: "set", v: (x) => x.r.supplier ?? "" },
    { k: "nm", l: "Ngày NM cam kết", t: "date", v: (x) => x.t?.ngay_nm_cam_ket ?? "" },
    { k: "lui", l: "Lùi ngày DK", t: "num", al: "r", v: (x) => x.t?.so_lan_lui ?? 0 },
    { k: "ceo", l: "Cấp CEO", t: "set", v: (x) => (x.t?.ceo_ly_do?.length ? x.t.ceo_ly_do.join(" · ") : "—") },
  ];
  const chonDong = [...chon].map(Number).filter((k) => itemBy.has(k));
  // loc theo moc: dong dang o moc do + dong co loi phat sinh o moc do; tab Loi: loi cua moc do
  const lkLoc = locGd ? lk.filter((x) => x.gd === locGd || x.loi.some((l: any) => (l.buoc ?? l.gd) === locGd)) : lk;
  const loiLoc = locGd ? loiGd(locGd) : loi;

  // ---------- loi ----------
  type Ll = (typeof loi)[number];
  const cotLoi: CotBang<Ll>[] = [
    { k: "po", l: "PO", t: "text", v: () => tieuDe, r: () => <span className="lk mono">{tieuDe}</span>, m: "title" },
    { k: "lk", l: "Mã LK", t: "text", v: (l) => itemBy.get(l.eo_item_id)?.part_code ?? l.part_code, m: "sub" },
    { k: "lkTen", l: "Linh kiện", t: "text", v: (l) => itemBy.get(l.eo_item_id)?.part_name ?? "", m: "sub" },
    /* v0.187 cot Kho sau Ten LK (chu he thong 02/12) */ { k: "kho", l: "Kho", t: "set", v: (l) => itemBy.get(l.eo_item_id)?.warehouse ?? "", m: "meta" },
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
  const lkTxt = lkTxtYc;
  const cotYcPo = cotYc(() => tieuDe);

  // ---------- hang ve MISA ----------
  const cotHv: CotBang<any>[] = [
    { k: "ct", l: "Số chứng từ", t: "text", v: (x) => x.r.doc_no, m: "title" },
    { k: "ngay", l: "Ngày CT", t: "date", v: (x) => String(x.r.doc_date ?? "").slice(0, 10), m: "meta" },
    { k: "ma", l: "Mã LK", t: "text", v: (x) => x.r.part_code, m: "sub" },
    { k: "ten", l: "Tên LK", t: "text", v: (x) => x.r.part_name ?? "", m: "sub" },
    /* v0.187 cot Kho sau Ten LK (chu he thong 02/12) */ { k: "kho", l: "Kho", t: "set", v: (x) => x.r.warehouse_name ?? "", m: "meta" },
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
  if (P.canCancel) them.push({ label: ["DRAFT", "REJECTED"].includes(eo.trang_thai) || me.data?.vai_tro === "Admin" ? "Hủy EO" : "Yêu cầu hủy PO", onClick: () => setMd({ k: "cancel" }), nguyHiem: true });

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

  // ---------- nhat ky (.ev) + bo loc / tim (v0.188) ----------
  const tuNk = boDauVN(nkQ).split(/\s+/).filter(Boolean);
  const nkLoc = nk.filter((x) => (!nkNhom.length || nkNhom.includes(x.nhom)) && (!nkNguoi.length || nkNguoi.includes(x.ai))
    && (!nkTu || String(x.at).slice(0, 10) >= nkTu) && (!nkDen || String(x.at).slice(0, 10) <= nkDen)
    && (!tuNk.length || ((h) => tuNk.every((t) => h.includes(t)))(boDauVN(`${x.h} ${x.ai} ${x.text ?? ""}`))));
  const dangLocNk = !!(nkQ || nkNhom.length || nkNguoi.length || nkTu || nkDen);
  const xoaLocNk = () => { setNkQ(""); setNkNhom([]); setNkNguoi([]); setNkTu(""); setNkDen(""); };
  const demNguoiNk = nk.reduce<Record<string, number>>((m, x) => { m[x.ai] = (m[x.ai] ?? 0) + 1; return m; }, {});
  const boLocNk = (
    <div className="nkloc">
      <div className="nkq"><input className="inp" placeholder="Tìm trong nhật ký (không dấu): nội dung, người, mã LK…" value={nkQ} onChange={(e) => setNkQ(e.target.value)} />
        {nkQ && <button className="icb" title="Xoá ô tìm" onClick={() => setNkQ("")}>×</button>}</div>
      <div className="nkf">
        <span className="seg"><button className={nkNhom.length ? "" : "on"} onClick={() => setNkNhom([])}>Tất cả</button>
          {NHOM_NK.map(([k, l]) => { const n = nk.filter((x) => x.nhom === k).length; return n ? <button key={k} className={nkNhom.includes(k) ? "on" : ""} title="Chọn nhiều nhóm được"
            onClick={() => setNkNhom((v) => (v.includes(k) ? v.filter((y) => y !== k) : [...v, k]))}><i className="nkc" style={{ background: MAU_NK[k] }} />{l} {n}</button> : null; })}</span>
        <ChonNhieu width={170} placeholder="Mọi người" title="Người thực hiện" value={nkNguoi} onChange={setNkNguoi}
          options={Object.entries(demNguoiNk).sort((a, b) => b[1] - a[1]).map(([v, n]) => ({ v, n }))} />
        <input className="inp nkd" type="date" title="Từ ngày" value={nkTu} onChange={(e) => setNkTu(e.target.value)} />
        <input className="inp nkd" type="date" title="Đến ngày" value={nkDen} onChange={(e) => setNkDen(e.target.value)} />
        <span className="muted" style={{ fontSize: 12 }}>{nkLoc.length} / {nk.length}</span>
        {dangLocNk && <button className="lnk" onClick={xoaLocNk}>Xoá lọc ×</button>}
      </div>
    </div>
  );
  const NK = () => <>{nkLoc.map((x, i) => (
    <div key={i} className="ev"><i style={{ background: MAU_NK[x.nhom] }} /><div><b style={{ fontWeight: 600 }}>{x.h}</b>
      <div className="w">{x.ai} · {ngayVN(x.at)} {gioPhut(x.at)}</div>{x.text && <div className="w">{x.text}</div>}</div></div>))}
    {!nkLoc.length && <div className="empty" style={{ padding: 14 }}>{nk.length ? "Không có mục nào khớp bộ lọc / ô tìm." : "Chưa có nhật ký."}</div>}</>;
  const guiBl = async () => {
    if (!cmt.trim()) return;
    try { await api.post(`/eo/${id}/comments`, { noi_dung: cmt.trim() }); setCmt(""); qc.invalidateQueries({ queryKey: ["eo", String(id)] }); } catch { toast("Lỗi gửi bình luận"); }
  };

  // v0.201: canh bao "co the sai phan quyen" luu luc gui trinh (backend lib/phanQuyenDuyet) - con hien den khi PO gui lai dung
  const cbPq: string[] = (() => { try { return eo.canh_bao_pq ? JSON.parse(eo.canh_bao_pq) : []; } catch { return []; } })();
  // ---------- noi dung ----------
  const head = (
    <div className="card" style={{ padding: "16px 18px 12px" }}>
      <div className="fhead"><h3>Tiến trình PO</h3>
        {gdPo === "XONG" ? <span className="badge b-ok">✓ Đủ hàng</span> : gdPo === "HUY" ? <span className="badge b-err">Đã hủy</span> : <span className="badge b-warn">Đang ở {gdPo} · {tenGd(gdPo)}</span>}
        {ceoMa && MA_CEO[ceoMa] && <span className="badge b-err" title={ceoDong.map((x) => (x.ceo_ly_do ?? []).join(" · ")).join("\n")}>🚩 CEO {MA_CEO[ceoMa][0]} · {MA_CEO[ceoMa][1]}</span>}
        {cbPq.length > 0 && <span className="badge b-err" title={cbPq.join("\n")}>⛔ Có thể sai phân quyền</span>}
        <div className="sp" /><button className="lnk" onClick={() => setVd((v) => !v)}>{vd ? "▴ Thu gọn" : "▾ Xem chi tiết"}</button></div>
      {cbPq.length > 0 && <div role="alert" style={{ margin: "4px 0 10px", fontSize: 13, padding: "10px 14px", borderRadius: 12, background: "var(--danger-bg)", color: "var(--danger-ink)", border: "1.5px solid var(--danger)" }}>
        <b>⛔ NGUY HIỂM — PO này có thể SAI PHÂN QUYỀN thẩm định / duyệt, cần lưu ý:</b>
        <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{cbPq.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      {(() => { const kq2 = eo.trang_thai === "WAITING_FINAL_APPROVAL" ? ketQuaDuyet("G2") : null; return kq2?.tc ? (
        <div role="alert" style={{ margin: "4px 0 10px", fontSize: 13, padding: "10px 14px", borderRadius: 12, background: "var(--danger-bg)", color: "var(--danger-ink)", border: "1.5px solid var(--danger)" }}>
          <b>✕ Người thẩm định đã TỪ CHỐI ({kq2.nguoi}{kq2.ngay ? ` · ${gioNgan(kq2.ngay)}` : ""}) — PO vẫn chuyển sang duyệt mua theo quy trình, người duyệt mua xem ý kiến trước khi quyết định:</b>
          <div style={{ marginTop: 4, whiteSpace: "pre-wrap" }}>{aprCur.filter((a) => a.step_type === "REVIEW" && a.status === "REJECTED").map((a) => `${ten(a.approver_email)}: ${a.comment || "(không ghi ý kiến)"}`).join("\n")}</div>
        </div>) : null; })()}
      <LuongMoc ds={luong} chon={locGd} onChon={(k) => { setLocGd(k); if (k && tab !== "lk" && tab !== "loi") doiTab("lk"); }} />
      {locGd && <div className="locmoc"><span className="badge b-info">Đang lọc: {locGd} · {tenGd(locGd)} — {tab === "loi" ? `${loiLoc.length} lỗi` : `${lkLoc.length} dòng`}</span>
        <button className="lnk" onClick={() => setLocGd(null)}>Bỏ lọc ×</button></div>}
      {gdPo !== "XONG" && gdPo !== "HUY" && <div className="fsum"><b>{gdPo} · {tenGd(gdPo)}</b>{hanGd(gdPo) && <span>Hạn {ngayNgan(hanGd(gdPo))}</span>}
        {loiChoN ? <span className="tg late">{loiChoN} lỗi chờ GT</span> : <span className="tg ok">Đúng hạn</span>}</div>}
      <div className={`vdetail${vd ? " open" : ""}`}><ul className="vlist">
        {GD8.map(([k, l], i) => { const kq = i <= idx ? ketQuaDuyet(k) : null; return <li key={k}><b>{k}</b><span>{l}</span>
          <span className="tnum">{kq && (i < idx || kq.mau === "do" || kq.nhan.startsWith("Đang"))
            ? <><span className={`badge ${kq.mau === "ok" ? "b-ok" : kq.mau === "do" ? "b-err" : kq.mau === "xam" ? "" : "b-warn"}`}>{kq.mau === "ok" ? "✓ " : kq.mau === "do" ? "✕ " : ""}{kq.nhan}</span>{kq.ngay ? ` ${gioNgan(kq.ngay)}` : ""}</>
            : i < idx ? `Xong ${ngayVN(ngayXong(k))}` : i === idx ? "Đang xử lý" : "—"}</span>
          <span>{i <= idx ? (kq?.nguoi || phuTrach[k]) : ""}{kq?.yk && <div style={{ color: "var(--danger-ink)", fontSize: 12.5, marginTop: 2 }}>Ý kiến — {kq.yk}</div>}</span><span>{loiGd(k).map((x) => <MaLoi key={x.id} ma={x.ma_loi} ncc={x.ben === "NCC"} ten={x.ten_ma} />)}</span></li>; })}
      </ul></div>
    </div>
  );
  const tongHop = <>
    <div className="sec">Tổng hợp</div>
    <div className="g3">
      <TheHop tieuDe={`1. Số lượng (${t.so_dong} dòng)`} dong={[["SL đặt", soVN(t.tong_sl_dat)], ["Đã về (đúng EO)", soVN(t.sl_da_dat), "grn"],
        ["Còn thiếu", soVN(t.sl_chua_dat), t.sl_chua_dat > 0 ? "cam" : ""],
        // v0.197 (chu he thong 04/12): SL da len KH / chua len KH / ty le ve theo KH den han
        ["Đã lên kế hoạch", soVN(khTong)], ["Chưa lên kế hoạch", soVN(khChua), khChua > 0 ? "cam" : "grn"],
        ["Về / KH đến hạn", khDenHan > 0 ? `${pctTron(Math.min(t.sl_da_dat, khDenHan), khDenHan)}% (${soVN(Math.min(t.sl_da_dat, khDenHan))}/${soVN(khDenHan)})` : "—"],
        ["Đáp ứng", `${pctTron(t.sl_da_dat, t.tong_sl_dat)}%`, "big", true]]} />
      <TheHop tieuDe="2. Lỗi (từ 20/11/2026)" dong={[["Lỗi đối tác (NCC)", loi.filter((l) => l.ben === "NCC").length], ["Lỗi nội bộ", loi.filter((l) => l.ben !== "NCC").length],
        ["Đã giải trình / tự khắc phục", loi.filter((l) => ["DA_GT", "TU"].includes(l.tt)).length, "grn"], ["Chờ giải trình", loiChoN, loiChoN ? "red" : "", true]]} />
      <TheHop tieuDe="3. Tiền & mốc" dong={[["Tiền dự kiến", tien(t.tong_tien_du_kien), "big"], ["Ngày ban hành", ngayVN(eo.issued_at)],
        ["Ngày DK sớm nhất", <>{ngayVN(ndkSom)}{ndkSom && song.filter((r) => ndkCua(r) === ndkSom).every(tamCua) && <> <NhanTam tuan={tamCua(song.find((r) => ndkCua(r) === ndkSom))} /></>}</>, ndkSom && ndkSom < today ? "red" : ""], ["Duyệt mua", ten(eo.final_approver_email) || "—"],
        ["Người đặt · kho", <span title={kho}>{ten(eo.created_by)} · {khoGon}</span>, "", "dam"]]} />
    </div>
  </>;

  let tb: ReactNode = null;
  if (tab === "lk") tb = <BangDemo id="pd-lk" tieuDe={locGd ? `Dòng linh kiện · ${locGd}` : "Dòng linh kiện"} cot={cotLk} dong={lkLoc} anMacDinh={["poMa", "ncc", "nm", "lui", "ceo", "nguonDk"]}
    chon={chon} onChon={setChon} bam={(x) => setTamDong(x.id)} tenFile={`PO_${tieuDe}`}
    chanCot={(rs) => ({ dat: soVN(rs.reduce((s, x) => s + x.dat, 0)), ve: soVN(rs.reduce((s, x) => s + x.ve, 0)), thieu: soVN(rs.reduce((s, x) => s + x.thieu, 0)) })} />;
  if (tab === "hv") tb = <BangDemo id="pd-hv" tieuDe="Phiếu nhập MISA của PO" cot={cotHv} dong={phieu} khoa={(x: any) => x.r.id} trong="Chưa có phiếu nhập MISA."
    bam={(x: any) => x.r.matched_eo_item_id && setTamDong(x.r.matched_eo_item_id)} />;
  if (tab === "loi") tb = <BangDemo id="pd-loi" tieuDe={locGd ? `Lỗi & giải trình · ${locGd}` : "Lỗi & giải trình của PO"} cot={cotLoi} dong={loiLoc} chon={chon} onChon={setChon} trong="PO chưa có lỗi."
    bam={(l) => setTamDong(l.eo_item_id)} />;
  if (tab === "yc") tb = <>
    <div className="note blue" style={{ marginTop: 2 }}>Đơn đã gửi trình trở đi: <b>hủy PO / hủy dòng / đổi mã tương đương / giảm SL</b> phải gửi phiếu cho người duyệt mua ({ten(eo.final_approver_email) || "—"}) — có lý do, ảnh minh họa nếu có. Trong lúc chờ, dòng tạm dừng tính lỗi.</div>
    <BangDemo id="pd-yc" tieuDe="Phiếu yêu cầu của PO" cot={cotYcPo} dong={ycRows} bam={setXemYc} trong="PO chưa có yêu cầu thay đổi."
      congCu={!["DRAFT", "REJECTED", "CANCELLED"].includes(eo.trang_thai) ? <button className="btn sm pri" onClick={() => setMoYc({ loai: eo.trang_thai === "ISSUED" ? "DOI_MA" : "HUY_PO" })}>+ Tạo yêu cầu</button> : undefined} />
  </>;
  if (tab === "kh") {
    const pl = (d.plans as any[]).map((p0) => { const it = itemBy.get(p0.eo_item_id); return { ...p0, ma: it?.part_code ?? "", ten: it?.part_name ?? "", kho: it?.warehouse ?? "",
      la: p0.loai === "TUAN" ? "Theo tuần" : "Theo ngày", tuanNhan: p0.tuan ?? (p0.loai === "TUAN" ? String(p0.planned_date).slice(0, 10) : "") }; });
    const tuan = pl.filter((x) => x.loai === "TUAN");
    const tuans = [...new Set(tuan.map((x) => x.tuanNhan))].sort();
    const dongTuan = song.filter((r) => tuan.some((x) => x.eo_item_id === r.id)).map((r) => ({ id: r.id, r, ma: r.part_code, ten: r.part_name, kho: r.warehouse,
      dat: r.current_qty ?? 0, ve: r.da_dat ?? 0, w: Object.fromEntries(tuans.map((w) => [w, tuan.filter((x) => x.eo_item_id === r.id && x.tuanNhan === w).reduce((a: number, x) => a + (x.planned_qty ?? 0), 0)])) as Record<string, number> }));
    type Dt = (typeof dongTuan)[number];
    const cotTuan: CotBang<Dt>[] = [
      { k: "ma", l: "Mã LK", t: "text", r: (x) => <b>{x.ma}</b>, m: "title" }, { k: "ten", l: "Tên LK", t: "text", m: "sub" }, { k: "kho", l: "Kho", t: "set", m: "meta" },
      { k: "dat", l: "SL đặt", t: "num", al: "r", m: "meta" }, { k: "ve", l: "Đã về", t: "num", al: "r", m: "meta" },
      { k: "tong", l: "Tổng KH tuần", t: "num", al: "r", v: (x) => Object.values(x.w).reduce((a, b) => a + b, 0), m: "amt" },
      ...tuans.map((w) => ({ k: `w_${w}`, l: w, t: "num" as const, al: "r" as const, v: (x: Dt) => x.w[w] ?? 0, r: (x: Dt) => (x.w[w] ? <b>{soVN(x.w[w])}</b> : <span className="muted">·</span>) })),
    ];
    type Pl = (typeof pl)[number];
    const cotKh: CotBang<Pl>[] = [
      { k: "ma", l: "Mã LK", t: "text", r: (x) => <b>{x.ma}</b>, m: "title" }, { k: "ten", l: "Tên LK", t: "text", m: "sub" }, { k: "kho", l: "Kho", t: "set", m: "meta" },
      { k: "la", l: "Loại", t: "set", r: (x) => <span className={`badge ${x.loai === "TUAN" ? "b-vio" : "b-info"}`}>{x.la}</span>, m: "badge" },
      { k: "tuanNhan", l: "Tuần", t: "set", m: "meta" },
      { k: "planned_date", l: "Ngày dự kiến về", t: "date", v: (x) => String(x.planned_date ?? "").slice(0, 10), m: "meta" },
      { k: "planned_qty", l: "SL kế hoạch", t: "num", al: "r", m: "amt" },
      { k: "factory_committed_date", l: "Ngày NCC cam kết", t: "date", v: (x) => String(x.factory_committed_date ?? "").slice(0, 10) },
      { k: "ghi_chu", l: "Ghi chú", t: "text", v: (x) => x.ghi_chu ?? "" },
      { k: "nguoi", l: "Người nhập", t: "set", v: (x) => ten(x.created_by) }, { k: "luc", l: "Lúc nhập", t: "date", v: (x) => String(x.created_at ?? "").slice(0, 10) },
    ];
    const nutKh = <>
      <button className="btn sm" onClick={() => nav(`/don-hang/ke-hoach-tuan?eo=${id}`)}>📅 Kế hoạch tuần KRF</button>
      {P.issued && P.canEditPlan && <button className="btn sm" onClick={() => setMd({ k: "bulk" })}>📅 Kế hoạch theo ngày</button>}
      {P.issued && P.canEditPlan && <button className="btn sm" onClick={() => setKhExcel(true)}>⇪ Import Excel</button>}
    </>;
    tb = <>
      <div className="note blue" style={{ marginTop: 14 }}><b>2 loại kế hoạch hàng về:</b> <b>Theo ngày</b> — mỗi đợt 1 ngày dự kiến + SL (nhập ở tấm dòng LK › "📅 Kế hoạch nhiều đợt",
        nút "📅 Kế hoạch theo ngày" cho nhiều dòng, hoặc Import Excel). <b>Theo tuần</b> — đơn kế hoạch tháng KRF chia SL theo tuần (CN–T7, nhãn năm-tuần):
        nhập ở "📅 Kế hoạch tuần KRF" (lưới tuần × linh kiện, tải mẫu Excel theo tuần rồi nhập lại). Hai loại tính riêng, mỗi loại không vượt SL đặt. Ngày hàng về thực tế luôn lấy từ AMIS.</div>
      {tuans.length > 0 && <BangDemo id="pd-kh-tuan" tieuDe={`Kế hoạch theo tuần (${tuans.length} tuần)`} cot={cotTuan} dong={dongTuan} khoa={(x) => x.id} tenFile={`KH_tuan_${tieuDe}`}
        chanCot={(rs) => ({ dat: soVN(rs.reduce((a, x) => a + x.dat, 0)), tong: soVN(rs.reduce((a, x) => a + Object.values(x.w).reduce((m, n) => m + n, 0), 0)),
          ...Object.fromEntries(tuans.map((w) => [`w_${w}`, soVN(rs.reduce((a, x) => a + (x.w[w] ?? 0), 0))])) })} congCu={nutKh} />}
      <BangDemo id="pd-kh" tieuDe="Các đợt kế hoạch" cot={cotKh} dong={pl} khoa={(x) => x.id} tenFile={`KH_ve_${tieuDe}`} congCu={tuans.length ? undefined : nutKh}
        trong="PO chưa có kế hoạch hàng về — dùng các nút bên phải để nhập." anMacDinh={["nguoi", "luc"]} />
    </>;
  }
  if (tab === "file") tb = <TaiLieu eoId={id} files={d.files} xoaDuoc={P.canDeleteFile} onDoi={() => qc.invalidateQueries({ queryKey: ["eo", String(id)] })} />;
  if (tab === "nk") tb = <>
    <div className="sec">Nhật ký & trao đổi</div>
    <div className="card" style={{ padding: "6px 18px 10px" }}>
      {boLocNk}
      <NK />
      <div className="cmt" style={{ padding: "12px 0 4px", border: 0 }}><input className="inp" placeholder="Viết bình luận / trao đổi…" value={cmt} onChange={(e) => setCmt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && guiBl()} />
        <button className="btn pri" onClick={guiBl}>Gửi</button></div>
    </div>
  </>;
  const coJr = tab !== "nk" && jr;

  return (
    <div className="gd-p">
      <div className={`wrapd${coJr ? " jr-on" : ""}`}>
        <div style={{ minWidth: 0 }}>{head}{tongHop}{tb}</div>
        {coJr && <aside className="jr"><div className="hd">Nhật ký xử lý<span style={{ flex: 1 }} /><button className="icb" title="Ẩn nhật ký" onClick={() => datJr(false)}>×</button></div>
          <div className="nkjr">{boLocNk}</div>
          <div className="bd"><NK /></div>
          <div className="cmt"><input className="inp" placeholder="Bình luận…" value={cmt} onChange={(e) => setCmt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && guiBl()} /><button className="btn pri sm" onClick={guiBl}>Gửi</button></div></aside>}
      </div>
      <ThanhViec buoc={dock.buoc} buocXanh={dock.xanh} vaiTro={dock.vai} moTa={dock.moTa} chinh={dock.chinh} phu={dock.phu} />

      {tamDong != null && <TamDongPo eoId={id} itemId={tamDong} onClose={() => setTamDong(null)} />}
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
        plans={d.plans} onClose={() => setMd(null)} onSaved={xong} />}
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
        <div key={f.id} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 12px", padding: "10px 0", borderBottom: "1px solid #f0f0f3" }}>
          <span className={`badge ${c}`}>{l}</span><b style={{ flex: "1 1 160px", minWidth: 0, overflowWrap: "anywhere", fontWeight: 500 }}>{f.file_name}</b>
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
