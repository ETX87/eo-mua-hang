import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { Modal } from "./ui";
import { DataTable, type Col } from "./DataTable";
import { AnhGt } from "./AnhGt";
import { ngayGio, soLuong, ten } from "../lib/format";
import { I } from "../lib/icons";

/**
 * v0.174 PHIEU YEU CAU THAY DOI DON (chu he thong 01/12/2026): huy PO / huy dong / doi ma tuong duong / giam SL tu khi EO gui trinh
 * phai gui phieu cho NGUOI DUYET MUA duyet (tu duyet -> Admin). Ly do chon san + mo ta, anh minh hoa tuy chon (<= 5, Google Drive).
 * Backend: routes/yeuCau.ts (GET / , POST / , /:id/duyet , /:id/tu-choi , /:id/rut). Ap dung thay doi: lib/thayDoiDon.ts.
 */
export type LoaiYc = "HUY_PO" | "HUY_DONG" | "DOI_MA" | "DOI_SL";
export const TEN_YC: Record<LoaiYc, string> = { HUY_PO: "Hủy PO", HUY_DONG: "Hủy dòng LK", DOI_MA: "Đổi mã tương đương", DOI_SL: "Giảm SL" };
const MAU_YC: Record<LoaiYc, string> = { HUY_PO: "reject", HUY_DONG: "final", DOI_MA: "type-sx", DOI_SL: "tim" };
export const TT_YC: Record<string, { l: string; c: string }> = {
  CHO_DUYET: { l: "Chờ duyệt", c: "review" }, DA_DUYET: { l: "Đã duyệt · đã áp dụng", c: "issued" }, TU_CHOI: { l: "Từ chối", c: "reject" },
  DA_RUT: { l: "Người gửi đã rút", c: "nhap" }, LOI_AP_DUNG: { l: "Duyệt nhưng không áp dụng được", c: "reject" },
};
const LY_DO: Record<LoaiYc, string[]> = {
  DOI_MA: ["Đối tác đổi mã", "Mã cũ hết hàng", "Mã cũ ngừng sản xuất", "Khác"],
  HUY_DONG: ["Mã cũ hết hàng / NCC không cung cấp được", "Khách hủy ca", "Đặt sai / trùng", "Khác"],
  HUY_PO: ["Khách hủy ca", "NCC không cung cấp được", "Đặt sai / trùng", "Khác"],
  DOI_SL: ["Đặt dư", "Khách giảm số lượng", "Kho còn tồn", "Khác"],
};
const LOI: Record<string, string> = {
  REASON_REQUIRED: "Chọn lý do và nhập mô tả.", ITEM_REQUIRED: "Chọn dòng linh kiện.", ONE_ITEM_ONLY: "Đổi mã / giảm SL: chọn đúng 1 dòng.",
  PART_REQUIRED: "Nhập mã mới.", SAME_PART: "Mã mới trùng mã hiện tại.", DUPLICATE_LINE: "PO đã có dòng mã này ở cùng kho.",
  BAD_QTY: "SL mới phải nhỏ hơn SL đặt hiện tại (≥ 0).", DANG_CO_PHIEU: "Dòng / PO này đang có phiếu chờ duyệt", DUNG_TRUC_TIEP: "EO còn nháp — sửa / hủy trực tiếp, không cần phiếu.",
  BAD_STATE: "PO đang ở trạng thái không gửi phiếu loại này được (đổi dòng chỉ khi đã ban hành).", FORBIDDEN: "Bạn không có quyền gửi phiếu cho PO này.",
  USE_REJECT: "Dòng thêm sau ban hành đang chờ duyệt — dùng Từ chối dòng.", DONG_KHONG_HOP_LE: "Dòng không còn hiệu lực.",
  ONLY_APPROVER: "Chỉ người duyệt mua của PO (hoặc Admin) được duyệt.", 
  Y_KIEN_REQUIRED: "Nhập ý kiến khi từ chối.", DA_XU_LY: "Phiếu đã được xử lý.", GOOGLE_DRIVE_NOT_CONNECTED: "Chưa kết nối Google Drive (Admin › Cấu hình).",
};
const loiTxt = (e: any) => { const c = e?.body?.error; const x = LOI[c] ?? (c === "KHONG_AP_DUNG_DUOC" ? `Đã duyệt nhưng không áp dụng được (${e?.body?.loi}) — người gửi cần kiểm tra lại.` : "Lỗi, thử lại."); return c === "DANG_CO_PHIEU" && e?.body?.ma ? `${x} (${e.body.ma}).` : x; };

export interface DongYc { id: number; part_code: string; part_name?: string | null; current_qty?: number; warehouse?: string; da_ve?: number }

/** Form gui phieu. dongs = cac dong dang hieu luc cua PO (de chon); chon = dong chon san. */
export function YeuCauModal({ eo, dongs, loai: loai0, chon, slMoi, onClose, onDone }: {
  eo: { id: number; eo_code: string; approval_code?: string | null; final_approver_email?: string | null };
  dongs: DongYc[]; loai: LoaiYc; chon?: number[]; slMoi?: number; onClose: () => void; onDone?: () => void;
}) {
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<any>("/users/me") });
  const [loai, setLoai] = useState<LoaiYc>(loai0);
  const [ids, setIds] = useState<Set<number>>(new Set(chon ?? (dongs.length === 1 ? [dongs[0].id] : [])));
  const [lyDoMa, setLyDoMa] = useState(LY_DO[loai0][0]);
  const [lyDo, setLyDo] = useState("");
  const [maMoi, setMaMoi] = useState(""), [tenMoi, setTenMoi] = useState("");
  const [sl, setSl] = useState(slMoi != null ? String(slMoi) : "");
  const [anh, setAnh] = useState<any[]>([]);
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const motDong = loai === "DOI_MA" || loai === "DOI_SL";
  const doiLoai = (l: LoaiYc) => { setLoai(l); setLyDoMa(LY_DO[l][0]); if (l !== "HUY_PO" && (l === "DOI_MA" || l === "DOI_SL") && ids.size > 1) setIds(new Set([...ids].slice(0, 1))); };
  const tick = (id: number) => setIds((s) => { const n = new Set(motDong ? [] : s); if (s.has(id) && !motDong) n.delete(id); else n.add(id); return n; });
  const upload = async (list: FileList | null) => {
    setErr("");
    for (const f of [...(list ?? [])]) {
      if (anh.length >= 5) { setErr("Tối đa 5 ảnh."); break; }
      if (!/\.(png|jpe?g|gif|webp|heic|bmp)$/i.test(f.name)) { setErr(`${f.name}: chỉ nhận ảnh`); continue; }
      try { const r = await api.postBinary<any>(`/theo-doi/upload?filename=${encodeURIComponent(f.name)}`, await f.arrayBuffer(), f.type || "image/jpeg"); setAnh((a) => [...a, r].slice(0, 5)); }
      catch (e: any) { setErr(loiTxt(e)); }
    }
  };
  // v0.203: người gửi chính là người duyệt mua của PO -> tự duyệt + áp dụng ngay; PO chưa có người duyệt mua -> Admin
  const tuDuyet = !!eo.final_approver_email && eo.final_approver_email.toLowerCase() === (me.data?.email ?? "").toLowerCase();
  const nguoiDuyet = eo.final_approver_email ? ten(eo.final_approver_email) : "Admin (PO chưa có người duyệt mua)";
  const gui = async () => {
    setErr("");
    if (loai !== "HUY_PO" && !ids.size) return setErr(LOI.ITEM_REQUIRED);
    if (loai === "DOI_MA" && !maMoi.trim()) return setErr(LOI.PART_REQUIRED);
    if (loai === "DOI_SL" && (sl === "" || !Number.isFinite(Number(sl)))) return setErr(LOI.BAD_QTY);
    if (!lyDo.trim()) return setErr("Nhập mô tả lý do cụ thể (NCC báo gì, ngày nào, ai xác nhận…).");
    setBusy(true);
    try {
      const r = await api.post<any>("/yeu-cau", { eo_id: eo.id, loai, item_ids: [...ids], ly_do_ma: lyDoMa, ly_do: lyDo.trim(), ma_moi: maMoi.trim() || undefined,
        ten_moi: tenMoi.trim() || undefined, sl_moi: loai === "DOI_SL" ? Number(sl) : undefined, hinh_anh: anh });
      qc.invalidateQueries({ queryKey: ["yeu-cau"] }); qc.invalidateQueries({ queryKey: ["eo-dem"] }); qc.invalidateQueries({ queryKey: ["inbox-count"] });
      qc.invalidateQueries({ queryKey: ["eo"] });
      alert(r.tu_duyet
        ? (r.loi_ap_dung ? `${r.ma}: bạn là người duyệt mua nên phiếu đã tự duyệt, nhưng không áp dụng được (${r.loi_ap_dung}) — kiểm tra lại dòng.` : `${r.ma}: bạn là người duyệt mua của PO — phiếu đã tự duyệt và áp dụng ngay.`)
        : `Đã gửi ${r.ma} — chờ ${r.nguoi_duyet ? ten(r.nguoi_duyet) : "Admin"} duyệt. Trong lúc chờ, dòng tạm dừng tính lỗi.`);
      onDone?.(); onClose();
    } catch (e: any) { setErr(loiTxt(e)); setBusy(false); }
  };
  const ds = loai === "HUY_PO" ? dongs : dongs;
  return (
    <Modal title={`Yêu cầu thay đổi đơn — ${eo.approval_code || eo.eo_code}`} onClose={onClose} wide
      footer={<><button className="btn" onClick={onClose}>Đóng</button><button className="btn primary" disabled={busy} onClick={gui}>{busy ? "Đang gửi…" : "Gửi yêu cầu"}</button></>}>
      <div className="seg-yc">
        {(Object.keys(TEN_YC) as LoaiYc[]).map((l) => <button key={l} className={l === loai ? "on" : ""} onClick={() => doiLoai(l)}>{TEN_YC[l]}</button>)}
      </div>
      <div className="field-label" style={{ marginTop: 12 }}>{loai === "HUY_PO" ? `Hủy cả PO — ${dongs.length} dòng đang hiệu lực` : motDong ? "Chọn 1 dòng" : "Chọn dòng cần hủy"}</div>
      <div className="yc-dongs">
        {ds.map((d) => {
          const on = loai === "HUY_PO" || ids.has(d.id);
          return (
            <label key={d.id} className={`yc-dong${on ? " on" : ""}`}>
              {loai !== "HUY_PO" && <input type={motDong ? "radio" : "checkbox"} checked={on} onChange={() => tick(d.id)} />}
              <b>{d.part_code}</b><span className="muted" style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.part_name}</span>
              <span className="muted mono-num" style={{ whiteSpace: "nowrap" }}>SL {soLuong(d.current_qty ?? 0)}{d.da_ve != null ? ` · về ${soLuong(d.da_ve)}` : ""}</span>
            </label>);
        })}
        {!ds.length && <div className="muted" style={{ padding: 10, fontSize: 12.5 }}>PO không còn dòng đang hiệu lực.</div>}
      </div>
      {loai === "DOI_MA" && <div className="yc-2c" style={{ marginTop: 12 }}>
        <div><label className="field-label">Mã mới <span className="req">*</span></label><input className="input" value={maMoi} onChange={(e) => setMaMoi(e.target.value)} placeholder="Mã NCC giao thay" /></div>
        <div><label className="field-label">Tên mới</label><input className="input" value={tenMoi} onChange={(e) => setTenMoi(e.target.value)} placeholder="Tên theo NCC (để trống = giữ tên)" /></div>
        <div className="muted" style={{ gridColumn: "1 / -1", fontSize: 12 }}>SL, kho, kế hoạch giữ nguyên; hàng về AMIS theo cả mã cũ lẫn mã mới đều tính cho dòng.</div>
      </div>}
      {loai === "DOI_SL" && <div style={{ marginTop: 12, maxWidth: 260 }}><label className="field-label">SL mới <span className="req">*</span></label>
        <input className="input" type="number" min={0} value={sl} onChange={(e) => setSl(e.target.value)} placeholder="Nhỏ hơn SL đặt hiện tại" /></div>}
      {(loai === "HUY_PO" || loai === "HUY_DONG") && <div className="qv-alert warn" style={{ marginTop: 12 }}>Duyệt xong: SL đặt về 0, xoá đợt kế hoạch hàng về, hết cảnh báo theo dõi. Hàng đã về vẫn giữ.</div>}
      <div className="yc-2c" style={{ marginTop: 12 }}>
        <div><label className="field-label">Lý do <span className="req">*</span></label>
          <select className="select" value={lyDoMa} onChange={(e) => setLyDoMa(e.target.value)}>{LY_DO[loai].map((x) => <option key={x}>{x}</option>)}</select></div>
        <div style={{ gridColumn: "1 / -1" }}><label className="field-label">Mô tả cụ thể <span className="req">*</span></label>
          <textarea className="textarea" value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="NCC thông báo gì, ngày nào, ai xác nhận…" style={{ minHeight: 70 }} /></div>
      </div>
      <div className="field-label" style={{ marginTop: 10 }}>Ảnh minh họa (nếu có) · tối đa 5 ảnh</div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <AnhGt v={anh} size={56} />
        {anh.length < 5 && <button className="btn sm" onClick={() => fileRef.current?.click()}><I.plus width={14} height={14} /> Thêm ảnh</button>}
        {anh.length > 0 && <button className="btn sm ghost" onClick={() => setAnh([])}>Bỏ ảnh</button>}
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
      </div>
      <div className="qv-alert info" style={{ marginTop: 12 }}>{tuDuyet ? <>Bạn là <b>người duyệt mua của PO</b> — phiếu sẽ <b>tự duyệt và áp dụng ngay</b> khi gửi.</> : <>Gửi tới <b>{nguoiDuyet}</b> · hạn duyệt 8 giờ làm việc · trong lúc chờ, các dòng của phiếu tạm dừng tính lỗi.</>}</div>
      {err && <div style={{ color: "var(--danger-ink)", fontSize: 12.5, marginTop: 8 }}>{err}</div>}
    </Modal>
  );
}

/** Form phieu tu tai dong cua PO (GET /eo/:id, dung chung cache popup PO) - goi tu cac nut cu Huy / Thay ma / Sua SL. */
export function YeuCauTuEo({ eoId, loai, chon, slMoi, onClose, onDone }: { eoId: number; loai: LoaiYc; chon?: number[]; slMoi?: number; onClose: () => void; onDone?: () => void }) {
  const q = useQuery({ queryKey: ["eo", String(eoId)], queryFn: () => api.get<any>(`/eo/${eoId}`) });
  if (!q.data) return null;
  const dongs: DongYc[] = (q.data.items ?? []).filter((i: any) => i.line_status === "ACTIVE" && i.post_issue_status !== "PENDING")
    .map((i: any) => ({ id: i.id, part_code: i.part_code, part_name: i.part_name, current_qty: i.current_qty, warehouse: i.warehouse, da_ve: i.da_dat }));
  return <YeuCauModal eo={q.data.eo} dongs={dongs} loai={loai} chon={chon} slMoi={slMoi} onClose={onClose} onDone={onDone} />;
}

/** Chi tiet 1 phieu: luong Gui -> Nguoi duyet mua -> Ap dung, truoc -> sau, ly do, anh; nut Duyet / Tu choi / Rut. */
export function YeuCauChiTiet({ y, onClose }: { y: any; onClose: () => void }) {
  const qc = useQueryClient();
  const [yKien, setYKien] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const xong = () => { ["yeu-cau", "eo-dem", "inbox-count", "eo", "xem-bo-sung"].forEach((k) => qc.invalidateQueries({ queryKey: [k] })); qc.invalidateQueries(); onClose(); };
  const lam = async (act: "duyet" | "tu-choi" | "rut") => {
    setErr("");
    if (act === "tu-choi" && !yKien.trim()) return setErr(LOI.Y_KIEN_REQUIRED);
    setBusy(true);
    try { await api.post(`/yeu-cau/${y.id}/${act}`, { y_kien: yKien.trim() || undefined }); xong(); }
    catch (e: any) { setErr(loiTxt(e)); setBusy(false); }
  };
  const tt = TT_YC[y.trang_thai] ?? { l: y.trang_thai, c: "nhap" };
  const buoc = [
    { l: "Gửi yêu cầu", t: `${ten(y.nguoi_tao)} · ${ngayGio(y.tao_luc)}`, s: "xong" },
    { l: "Người duyệt mua", t: y.nguoi_duyet ? ten(y.nguoi_duyet) : "Admin", s: y.trang_thai === "CHO_DUYET" ? "dang" : y.trang_thai === "DA_RUT" ? "bo" : y.trang_thai === "TU_CHOI" ? "loi" : "xong" },
    { l: "Hệ thống áp dụng", t: y.trang_thai === "DA_DUYET" ? ngayGio(y.xu_ly_luc) : y.trang_thai === "LOI_AP_DUNG" ? "không áp dụng được" : "", s: y.trang_thai === "DA_DUYET" ? "xong" : y.trang_thai === "LOI_AP_DUNG" ? "loi" : "chua" },
  ];
  const truoc: any[] = y.du_lieu?.truoc ?? [];
  return (
    <Modal title={`${y.ma} — ${TEN_YC[y.loai as LoaiYc]} · ${y.approval_code || y.eo_code}`} onClose={onClose} wide
      footer={<>
        <button className="btn" onClick={onClose}>Đóng</button>
        {y.co_the_rut && <button className="btn danger" disabled={busy} onClick={() => lam("rut")}>Rút phiếu</button>}
        {y.co_the_duyet && <button className="btn danger" disabled={busy} onClick={() => lam("tu-choi")}>Từ chối</button>}
        {y.co_the_duyet && <button className="btn primary" disabled={busy} onClick={() => lam("duyet")}><I.check width={14} height={14} /> Duyệt &amp; áp dụng</button>}
      </>}>
      <div className="yc-luong">
        {buoc.map((b, i) => <div key={i} className={`yc-moc ${b.s}`}><span className="yc-cham">{b.s === "xong" ? "✓" : b.s === "loi" ? "!" : i + 1}</span><b>{b.l}</b><span className="muted">{b.t}</span></div>)}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "10px 0" }}>
        <span className={`badge ${tt.c}`}>{tt.l}</span><span className={`badge ${MAU_YC[y.loai as LoaiYc]}`}>{TEN_YC[y.loai as LoaiYc]}</span>
        {y.loi_ap_dung && <span className="badge reject">Lỗi áp dụng: {y.loi_ap_dung}</span>}
      </div>
      <div className="field-label">Trước → sau</div>
      <div className="yc-ss">
        {y.loai === "DOI_MA" ? <>
          <div className="yc-cu">{truoc[0]?.part_code}<div className="muted">{truoc[0]?.part_name}</div></div><span>→</span>
          <div className="yc-moi">{y.du_lieu?.ma_moi}<div>{y.du_lieu?.ten_moi || "(giữ tên)"}</div></div>
        </> : y.loai === "DOI_SL" ? <>
          <div className="yc-cu">{truoc[0]?.part_code} · SL {soLuong(truoc[0]?.qty ?? 0)}</div><span>→</span><div className="yc-moi">SL {soLuong(y.du_lieu?.sl_moi ?? 0)}</div>
        </> : <div style={{ flex: 1 }}>{truoc.map((d) => <div key={d.id} className="yc-row"><b>{d.part_code}</b> <span className="muted">{d.part_name}</span><span style={{ marginLeft: "auto" }}>{soLuong(d.qty)} → <b style={{ color: "var(--danger-ink)" }}>0</b></span></div>)}</div>}
      </div>
      {(y.dong ?? []).some((d: any) => d.da_ve > 0) && <div className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>Đã về theo AMIS: {(y.dong as any[]).filter((d) => d.da_ve > 0).map((d) => `${d.part_code} ${soLuong(d.da_ve)}`).join(" · ")} — hàng đã về vẫn giữ.</div>}
      <div className="field-label" style={{ marginTop: 12 }}>Lý do</div>
      <div><span className="badge review">{y.ly_do_ma}</span> {y.ly_do}</div>
      <div className="field-label" style={{ marginTop: 12 }}>Ảnh minh họa</div>
      {y.hinh_anh ? <AnhGt v={y.hinh_anh} size={72} /> : <span className="muted" style={{ fontSize: 12.5 }}>Không đính kèm ảnh.</span>}
      {y.trang_thai === "CHO_DUYET" && <div className="qv-alert warn" style={{ marginTop: 12 }}>Trong lúc chờ duyệt, các dòng của phiếu tạm dừng tính lỗi (chưa có / quá ngày DK, không thúc NCC). Từ chối → tính lại từ lúc từ chối.</div>}
      {y.y_kien && <><div className="field-label" style={{ marginTop: 12 }}>Ý kiến người duyệt</div><div>“{y.y_kien}” — {ten(y.xu_ly_boi)}</div></>}
      {y.co_the_duyet && <div style={{ marginTop: 12 }}><label className="field-label">Ý kiến (bắt buộc khi từ chối)</label>
        <textarea className="textarea" value={yKien} onChange={(e) => setYKien(e.target.value)} style={{ minHeight: 60 }} /></div>}
      {err && <div style={{ color: "var(--danger-ink)", fontSize: 12.5, marginTop: 8 }}>{err}</div>}
    </Modal>
  );
}

/** Bang phieu (dung o trang /yeu-cau va tab "Yeu cau thay doi" cua popup PO). */
export function BangYeuCau({ eoId, xem, gon }: { eoId?: number; xem?: "toi" | "cho_toi" | "tat_ca"; gon?: boolean }) {
  const q = useQuery({ queryKey: ["yeu-cau", eoId ?? 0, xem ?? ""], queryFn: () => api.get<{ rows: any[] }>(`/yeu-cau?${eoId ? `eo_id=${eoId}&` : ""}xem=${xem ?? (eoId ? "tat_ca" : "toi")}`) });
  const [mo, setMo] = useState<any | null>(null);
  const rows = q.data?.rows ?? [];
  const noiDung = (r: any) => r.loai === "DOI_MA" ? `${r.du_lieu?.truoc?.[0]?.part_code ?? ""} → ${r.du_lieu?.ma_moi ?? ""}`
    : r.loai === "DOI_SL" ? `${r.du_lieu?.truoc?.[0]?.part_code ?? ""} · SL ${soLuong(r.du_lieu?.truoc?.[0]?.qty ?? 0)} → ${soLuong(r.du_lieu?.sl_moi ?? 0)}`
    : r.loai === "HUY_PO" ? `Cả PO · ${r.item_ids.length} dòng` : (r.du_lieu?.truoc ?? []).map((d: any) => d.part_code).join(", ");
  const cols: Col<any>[] = [
    { key: "ma", header: "Mã phiếu", loc: "chu", gt: (r) => r.ma, render: (r) => <b>{r.ma}</b> },
    { key: "loai", header: "Loại", loc: "chon", gt: (r) => TEN_YC[r.loai as LoaiYc], render: (r) => <span className={`badge ${MAU_YC[r.loai as LoaiYc]}`}>{TEN_YC[r.loai as LoaiYc]}</span> },
    ...(gon ? [] : [{ key: "po", header: "PO", loc: "chu" as const, gt: (r: any) => r.approval_code || r.eo_code, render: (r: any) => <b>{r.approval_code || r.eo_code}</b> }]),
    { key: "nd", header: "Nội dung", loc: "chu", gt: noiDung, maxW: 260, render: noiDung },
    { key: "ly", header: "Lý do", loc: "chon", gt: (r) => r.ly_do_ma, maxW: 200, render: (r) => <span title={r.ly_do}>{r.ly_do_ma}</span> },
    { key: "anh", header: "Ảnh", render: (r) => <AnhGt v={r.hinh_anh} size={26} max={2} />, sapXep: false },
    { key: "tao", header: "Người gửi", loc: "chon", gt: (r) => r.nguoi_tao, nhanChon: (v) => ten(v), render: (r) => <>{ten(r.nguoi_tao)}<div className="muted" style={{ fontSize: 11 }}>{ngayGio(r.tao_luc)}</div></> },
    { key: "duyet", header: "Người duyệt", loc: "chon", gt: (r) => r.nguoi_duyet ?? "Admin", nhanChon: (v) => (v === "Admin" ? v : ten(v)), render: (r) => (r.nguoi_duyet ? ten(r.nguoi_duyet) : "Admin") },
    { key: "tt", header: "Trạng thái", loc: "chon", gt: (r) => TT_YC[r.trang_thai]?.l ?? r.trang_thai,
      render: (r) => <span className={`badge ${TT_YC[r.trang_thai]?.c ?? "nhap"}`}>{TT_YC[r.trang_thai]?.l ?? r.trang_thai}{r.co_the_duyet ? " · chờ bạn" : ""}</span> },
  ];
  return <>
    <DataTable cols={cols} rows={rows} keyOf={(r) => r.id} onRowClick={setMo} pageSize={gon ? 10 : 20}
      empty={q.isLoading ? "Đang tải…" : eoId ? "PO chưa có phiếu yêu cầu thay đổi." : "Không có phiếu."} />
    {mo && <YeuCauChiTiet y={mo} onClose={() => setMo(null)} />}
  </>;
}
