/**
 * v0.179 TAM "DON DAT" (demo openDong) dung chung: chi tiet PO (bam dong LK) + man LK ton (bam dong). Tu tai du lieu PO (cung khoa cache voi trang PO)
 * va tu mo cac hop thao tac dong (ngay DK, giai trinh, lich su, nhac doi tac, sua SL / kho / doi tac, thay ma, ket thuc som, huy, duyet / tu choi dong sau BH).
 */
import { useState } from "react";
import { NhanTam, laTuan, ngayDkTuDot } from "../../lib/loaiKeHoach";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { BadgeGd, BadgeTT, Kpi, MaLoi, TheHop } from "../../gd/Khoi";
import { TamTruot, useToast } from "../../gd/ThanhTren";
import { soVN, ngayVN } from "../../gd/Bang";
import { ten } from "../../lib/format";
import { trangThaiGt, nowVN } from "../../lib/giaiTrinh";
import { YeuCauTuEo, type LoaiYc } from "../../components/YeuCau";
import { quyenEo, QtyModal, ReplacePartModal, TuChoiDongModal, HuyDongModal, KetThucSomModal, SuaThongTinDongModal } from "./eoActions";
import { type Dong, NgayHangVeModal, GiaiTrinhModal, LichSuModal, LienHeDoiTacModal } from "../theodoi/shared";
import { useQuickView } from "../../components/quickview/QuickView";
import { GiaiTrinhChiTiet } from "../../components/SoGiaiTrinh";
import { laMau, homNayMau } from "../../gd/mau/mau";

const GD8: [string, string][] = [["G1", "Lập EO"], ["G2", "Thẩm định"], ["G3", "Duyệt mua"], ["G4", "Gửi đơn NCC"], ["G5", "Chờ ngày DK"], ["G6", "Chờ hàng"], ["G7", "Nhập kho"], ["G8", "Giao bù"]];
export const tenGd = (k: string) => (k === "XONG" ? "Đủ hàng" : k === "HUY" ? "Đã hủy" : GD8.find((g) => g[0] === k)?.[1] ?? k);
export const ngayNgan = (s?: string | null) => { if (!s) return ""; const [, m, d] = String(s).slice(0, 10).split("-"); return `${d}/${m}`; };
export const homNay = () => (laMau() ? homNayMau() : nowVN().slice(0, 10));

/** trang thai loi theo 5 nhan cua demo (CHO / QUA_HAN / VI_PHAM / DA_GT / TU) - tinh tu lib/giaiTrinh nhu moi man loi */
export function ttLoi(l: any, gtBy: Map<number, any>): { tt: string; han_gt: string | null } {
  if (l.mau_tt) return { tt: l.mau_tt, han_gt: l.mau_han ?? null };
  const k = trangThaiGt(l, gtBy);
  const tt = k.tt === "CAN_GT" ? "CHO" : k.tt === "QUA_HAN" ? "QUA_HAN" : k.tt === "VI_PHAM" ? "VI_PHAM" : k.tt === "DA_GT" ? "DA_GT"
    : k.tt === "TAY" ? (l.trang_thai === "CHO_GIAI_TRINH" ? "CHO" : "DA_GT") : "TU";
  return { tt, han_gt: k.hanGt };
}


/** Tam don dat theo id: tu tai PO (cache chung voi trang PO) roi ve TamDong + cac hop thao tac. */
export function TamDongPo({ eoId, itemId, onClose }: { eoId: number; itemId: number; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const qv = useQuickView();
  const goc = useQuery({ queryKey: ["eo", String(eoId)], queryFn: () => api.get<any>(`/eo/${eoId}`) });
  const bs = useQuery({ queryKey: ["eo-bo-sung", eoId], queryFn: () => api.get<any>(`/xem/eo/${eoId}/bo-sung`) });
  const sdh = useQuery({ queryKey: ["so-don-hang", "eo", eoId], queryFn: () => api.get<{ rows: any[] }>(`/so-don-hang?eo_id=${eoId}`) });
  const ycQ = useQuery({ queryKey: ["yeu-cau", eoId, ""], queryFn: () => api.get<{ rows: any[] }>(`/yeu-cau?eo_id=${eoId}&xem=tat_ca`) });
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<any>("/users/me") });
  const [md, setMd] = useState<{ k: string; x?: any } | null>(null);
  const [lh, setLh] = useState<number[] | null>(null);
  const [yc, setYc] = useState<LoaiYc | null>(null);
  const d = goc.data, b = bs.data;
  const r = (d?.items ?? []).find((i: any) => i.id === itemId);
  if (!d || !r) return null;
  const eo = d.eo;
  const P = quyenEo(eo, me.data);
  const po = eo.approval_code || eo.eo_code;
  const gtBy = new Map(((b?.giai_trinh ?? []) as any[]).map((g) => [g.id, g]));
  const t = ((b?.theo_doi ?? []) as any[]).find((x) => x.item_id === itemId);
  const huy = r.line_status === "CANCELLED_LINE";
  const tuDot = ngayDkTuDot(((d.plans ?? []) as any[]).filter((p) => p.eo_item_id === itemId));
  const dk = t?.ngay_du_kien_gan_nhat ?? tuDot.dk;
  const tam = (t ? t.ndk_tam_tuan : tuDot.tam) ?? null; // ngay tam theo tuan -> o nhap de trong, cho ngay thuc te
  const loi = ((b?.loi ?? []) as any[]).filter((l) => l.tinh && l.eo_item_id === itemId).map((l) => ({ ...l, ...ttLoi(l, gtBy), gt: l.giai_trinh_id ? gtBy.get(l.giai_trinh_id) ?? null : null }));
  const gd = huy ? "HUY" : (sdh.data?.rows ?? []).find((x: any) => x.item_id === itemId)?.gd_hien_tai ?? "G1";
  const ycTag = ((ycQ.data?.rows ?? []) as any[]).find((y) => y.trang_thai === "CHO_DUYET" && (y.item_ids ?? []).map(Number).includes(itemId));
  const x = { r, t, id: itemId, gd, dat: r.current_qty ?? 0, ve: r.da_dat ?? 0, thieu: r.chua_dat ?? 0, dk, tam, loi };
  const dong = { ...(t ?? {}), item_id: r.id, eo_id: eoId, eo_code: eo.eo_code, ma_phe_duyet: eo.approval_code, part_code: r.part_code, part_name: r.part_name, kho: r.warehouse,
    doi_tac: r.supplier, nguoi_dat: eo.created_by, so_luong_dat: r.current_qty, sl_nhap_amis: r.da_dat, so_luong_con_thieu: r.chua_dat, ngay_du_kien_gan_nhat: dk, ndk_tam_tuan: tam } as Dong;
  const xong = () => { setMd(null); qc.invalidateQueries(); };
  const onTool = (k: string) => {
    if (k === "ndk" || k === "gt" || k === "ls") setMd({ k, x: dong });
    else if (k === "lh") setLh([itemId]);
    else if (k === "ma") qv.openPart(r.part_code);
    else if (k === "doi") setYc("DOI_MA");
    else if (k === "duyet-dong") {
      if (confirm(`Duyệt dòng ${r.part_code} (SL ${soVN(r.current_qty)}) thêm sau ban hành?`))
        api.post(`/eo/items/${r.id}/approve-post-issue`).then(() => { qc.invalidateQueries(); onClose(); }).catch(() => toast("Chỉ người duyệt mua của EO được duyệt dòng này."));
    } else setMd({ k, x: r });
  };
  return <>
    {!md && !lh && !yc && <TamDong x={x} po={po} P={P} eo={eo} ycTag={ycTag} onClose={onClose} onTool={onTool}
      onLuu={async (body) => {
        // v0.205 (bug PLAN_EXCEEDS_QTY): con cho trong SL dat -> them dot moi; da len du ke hoach -> day la LUI NGAY:
        // sua dot dang chot ngay DK hien tai (dot thuong co ngay muon nhat), SL dot = toi da phan con duoc len
        // v0.217: chi xet cac dot THEO NGAY - ke hoach tuan tinh rieng, khong chiem cho
        const kh = ((await api.get<any[]>(`/plans/item/${itemId}`)) ?? []).filter((p) => !laTuan(p));
        const tong = kh.reduce((s, p) => s + (p.planned_qty || 0), 0);
        const slDat = r.current_qty ?? 0;
        if (tong + body.planned_qty <= slDat) await api.post("/plans", { eo_item_id: itemId, ...body });
        else {
          const dot = kh.filter((p) => p.planned_date === dk).pop() ?? [...kh].sort((a, b) => String(a.planned_date).localeCompare(String(b.planned_date))).pop();
          if (!dot) throw { body: { message: `SL đợt này vượt SL đặt ${soVN(slDat)}.` } };
          const toiDa = slDat - (tong - (dot.planned_qty || 0));
          if (toiDa <= 0) throw { body: { message: `Các đợt khác đã đủ ${soVN(slDat)} — dùng 📅 Kế hoạch nhiều đợt để sửa.` } };
          await api.patch(`/plans/${dot.id}`, { planned_date: body.planned_date, planned_qty: Math.min(body.planned_qty, toiDa), ...(body.ghi_chu ? { ghi_chu: body.ghi_chu } : {}) });
        }
        qc.invalidateQueries(); toast("Đã lưu ngày dự kiến");
      }} />}
    {md?.k === "ndk" && <NgayHangVeModal dong={md.x} onClose={() => setMd(null)} onSaved={xong} />}
    {md?.k === "gt" && <GiaiTrinhModal dong={md.x} onClose={() => setMd(null)} onSaved={xong} />}
    {md?.k === "ls" && <LichSuModal dong={md.x} onClose={() => setMd(null)} />}
    {md?.k === "qty" && <QtyModal item={md.x} issued={P.issued} onClose={() => setMd(null)} onSaved={xong} />}
    {md?.k === "thay" && <ReplacePartModal item={md.x} onClose={() => setMd(null)} onSaved={xong} />}
    {md?.k === "huy" && <HuyDongModal item={md.x} onClose={() => setMd(null)} onDone={xong} />}
    {md?.k === "sua-tt" && <SuaThongTinDongModal item={md.x} onClose={() => setMd(null)} onDone={xong} />}
    {md?.k === "kts" && <KetThucSomModal item={md.x} onClose={() => setMd(null)} onDone={xong} />}
    {md?.k === "tuchoi" && <TuChoiDongModal item={md.x} onClose={() => setMd(null)} onDone={xong} />}
    {lh && <LienHeDoiTacModal ids={lh} nhan={`${po} · ${r.part_code}`} onClose={() => setLh(null)} onSaved={() => { setLh(null); qc.invalidateQueries(); toast("Đã ghi nhận nhắc đối tác"); }} />}
    {yc && <YeuCauTuEo eoId={eoId} loai={yc} chon={[itemId]} onClose={() => setYc(null)} onDone={() => { setYc(null); qc.invalidateQueries(); }} />}
  </>;
}

/** TAM DON DAT (demo openDong): 1 dong LK - nhan, 3 o so, 3 loai ngay, loi cua dong, cong cu dong, nhap ngay du kien moi. */
export function TamDong({ x, po, P, eo, ycTag, onClose, onTool, onLuu }: {
  x: any; po: string; P: any; eo: any; ycTag?: any; onClose: () => void; onTool: (k: string) => void; onLuu: (b: { planned_date: string; planned_qty: number; ghi_chu: string | null }) => Promise<void>;
}) {
  const r = x.r, t = x.t ?? {};
  const [dk, setDk] = useState<string>(x.tam ? "" : x.dk ?? "");
  // v0.189 (chu he thong 02/12 "them nut xem giai trinh chi tiet de co the nhanh chong xem du noi dung"): mo GT-<id> chong len tam
  const [gtv, setGtv] = useState<number | null>(null);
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
    catch (e: any) {
      const ma = e?.body?.error;
      setErr(e?.body?.message ?? (ma === "PLAN_EXCEEDS_QTY" ? `Vượt SL đặt — đã lên kế hoạch ${soVN(e.body.planned_sum ?? 0)} / ${soVN(e.body.current_qty ?? x.dat)}. Dùng 📅 Kế hoạch nhiều đợt để sửa đợt cũ.`
        : ma === "READ_ONLY" ? "Bạn không có quyền cập nhật kế hoạch dòng này." : ma === "WEEK_PLAN_DATE_LOCKED" ? "Đợt theo tuần không đổi ngày được — dùng 📅 Kế hoạch nhiều đợt."
        : "Không lưu được — dùng 📅 Kế hoạch nhiều đợt để sửa đợt đã có."));
    }
    finally { setBusy(false); }
  };
  const today = homNay();
  return (<>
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
      {/* v0.193 (chu he thong 02/12 "mo UI chi tiet len van hien thieu thong tin co ban de doc"): thong tin co ban cua don dat */}
      <div className="sec">Thông tin đơn</div>
      <TheHop tieuDe={null} dong={[
        ["PO", <span title={eo.tieu_de ?? ""}>{po}{eo.tieu_de ? <span className="muted"> · {eo.tieu_de}</span> : null}</span>],
        ["Người đặt", ten(eo.created_by) || "—"],
        ["Ngày tạo · ban hành", `${ngayVN(eo.created_at)} · ${eo.issued_at ? ngayVN(eo.issued_at) : "chưa ban hành"}`],
        ["Lý do phát sinh", r.reason || "—"],
        ["ID CRM", r.crm_id || "—"],
        ["ID đặt hàng", r.order_id || "—"],
        ["Đơn giá · thành tiền", r.don_gia_du_kien ? `${soVN(r.don_gia_du_kien)} · ${soVN(r.don_gia_du_kien * (r.current_qty ?? 0))} đ` : "—"],
        ["Ghi chú", r.ghi_chu || "—", "", "dam"],
      ]} />
      <div className="sec">3 loại ngày</div>
      <TheHop tieuDe={null} dong={[["Ngày NCC cam kết", ngayVN(t.ngay_nm_cam_ket)], ["Ngày dự kiến (hiện tại)", <>{ngayVN(x.dk)}{x.tam && <> <NhanTam tuan={x.tam} /></>}</>, x.dk && x.dk < today ? "red" : ""],
        ["Số lần lùi ngày DK", t.so_lan_lui ?? 0], ["Hạn nhập / cập nhật", ngayVN(t.han_cap_nhat_lai ?? t.han_ngay_du_kien), "", "dam"]]} />
      <div className="sec">Lỗi của dòng</div>
      {x.loi.length ? x.loi.map((l: any) => (
        <div key={l.id} className="card" style={{ padding: "12px 14px", marginBottom: 8 }}>
          <MaLoi ma={l.ma_loi} ncc={l.ben === "NCC"} ten={l.ten_ma} /> <b>{l.ten_ma}</b> {l.tt === "DA_GT" && l.giai_trinh_id ? <span className="badge b-ok">Đã giải trình</span> : <BadgeTT t={l.tt} />}
          <div className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>{l.ben === "NCC" ? "Đối tác" : "Nội bộ"} · {l.ben === "NCC" ? l.doi_tac || "NCC" : ten(l.nguoi_vp)} · phát sinh {ngayVN(l.han ?? l.created_at)}
            {["CHO", "QUA_HAN"].includes(l.tt) && l.han_gt ? ` · hạn GT ${ngayVN(l.han_gt)}` : ""}</div>
          {l.giai_trinh_id && (() => { const g = l.gt; return (
            <div className="gtxem">
              {g?.noi_dung && <div className={`nd${g.pham_vi === "AUTO" ? " du" : ""}`} title={g.noi_dung}>“{g.noi_dung}”</div>}
              {/* he thong tu dong (pham_vi AUTO) khong nam trong So giai trinh -> hien du noi dung tai cho, khong co nut chi tiet */}
              <div className="ft"><span className="muted">{g?.pham_vi === "AUTO" ? "Hệ thống tự đóng" : `GT-${l.giai_trinh_id}`}{g ? ` · ${g.pham_vi === "AUTO" ? "" : ten(g.created_by) + " · "}${ngayVN(g.created_at)}` : ""}</span>
                {g?.pham_vi !== "AUTO" && <button className="btn sm" onClick={() => setGtv(l.giai_trinh_id)}>Xem giải trình chi tiết ›</button>}</div>
            </div>); })()}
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
    {gtv != null && <GiaiTrinhChiTiet id={gtv} onClose={() => setGtv(null)} z={60} />}
  </>);
}

