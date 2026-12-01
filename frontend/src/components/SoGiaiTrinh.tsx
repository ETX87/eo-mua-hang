import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { Modal, Spinner } from "./ui";
import { DataTable, type Col } from "./DataTable";
import { AnhGt } from "./AnhGt";
import { EoLink } from "./quickview/QuickView";
import { ngay, ngayGio, ten } from "../lib/format";
import { useDanhMuc } from "../pages/theodoi/shared";

/**
 * v0.175 SO GIAI TRINH (giai doan 3; chu he thong 01/12/2026 "Cac thong tin giai trinh, toi cung can co giao dien de mo duoc"):
 * moi dong = 1 LAN giai trinh (gom ban ghi cung nhom - giai trinh ca PO / nhieu loi / nhieu dong), mo ra: noi dung day du, Do ai / Loi gi, anh bang chung,
 * sớm / tre so voi han GT (gio LV), moi loi + PO + LK duoc dong. API: GET /vi-pham/so-giai-trinh, /vi-pham/so-giai-trinh/:id (id = 1 ban ghi bat ky cua lan do).
 */
export const LOAI_LAN: Record<string, string> = { DONG: "1 dòng", NHIEU_DONG: "Nhiều dòng", PO: "Cả PO", NHIEU_PO: "Nhiều PO" };
export const somTxt = (h: number | null | undefined) => h == null ? "—" : h >= 0 ? `sớm ${h}h` : `trễ ${-h}h`;

export function GiaiTrinhChiTiet({ id, onClose }: { id: number; onClose: () => void }) {
  const q = useQuery({ queryKey: ["so-giai-trinh", id], queryFn: () => api.get<any>(`/vi-pham/so-giai-trinh/${id}`) });
  const dm = useDanhMuc();
  const tenDm = (loai: string, ma: string | null) => (dm.data ?? []).find((x) => x.loai === loai && x.ma === ma)?.ten ?? ma ?? "";
  const x = q.data;
  const cols: Col<any>[] = [
    { key: "po", header: "PO", loc: "chon", gt: (l) => l.po, render: (l) => <EoLink id={l.eo_id}>{l.po}</EoLink> },
    { key: "lk", header: "Mã LK", loc: "chu", gt: (l) => `${l.part_code} ${l.part_name ?? ""}`, render: (l) => <><b>{l.part_code}</b><div className="muted" style={{ fontSize: 11 }}>{l.part_name}</div></> },
    { key: "ma", header: "Mã lỗi", loc: "chon", gt: (l) => l.ma_loi, render: (l) => <span title={l.ten_ma}><b style={{ fontFamily: "ui-monospace, monospace", fontSize: 12 }}>{l.ma_loi}</b> {l.ten_ma}</span>, maxW: 260 },
    { key: "buoc", header: "Bước", loc: "chon", gt: (l) => l.buoc, render: (l) => l.buoc || "—" },
    { key: "ben", header: "Bên", loc: "chon", gt: (l) => (l.ben === "NCC" ? "Đối tác" : "Nội bộ"), render: (l) => (l.ben === "NCC" ? "Đối tác" : "Nội bộ") },
    { key: "moc", header: "Mốc lỗi", loc: "ngay", gt: (l) => l.moc, render: (l) => ngayGio(l.moc) },
    { key: "han", header: "Hạn giải trình", loc: "ngay", gt: (l) => l.han_gt, render: (l) => (l.han_gt ? ngayGio(l.han_gt) : "—") },
  ];
  return (
    <Modal title={x ? `Giải trình — ${ten(x.nguoi)} · ${ngayGio(x.luc)}` : "Giải trình"} onClose={onClose} width={900}
      footer={<button className="btn" onClick={onClose}>Đóng</button>}>
      {q.isLoading ? <Spinner /> : !x ? <div className="muted">Không tìm thấy lần giải trình này.</div> : <>
        <div className="sgt-kpi">
          <div><span>Lỗi đã đóng</span><b>{x.loi.length}</b></div>
          <div><span>Số PO</span><b>{x.po.length}</b></div>
          <div><span>Số dòng LK</span><b>{x.so_dong}</b></div>
          <div className={x.som_gio == null ? "" : x.som_gio >= 0 ? "ok" : "tre"}><span>So với hạn GT</span><b>{somTxt(x.som_gio)}</b></div>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "12px 0" }}>
          <span className="badge issued">Đã giải trình</span><span className="badge nhap">{LOAI_LAN[x.loai] ?? x.loai}</span>
          <span className="badge review" title="Do ai">Do: {tenDm("AI", x.ai_ma)}{x.ai_email ? ` (${ten(x.ai_email)})` : ""}</span>
          <span className="badge final" title="Lỗi gì">{tenDm("LOI", x.loi_ma)}</span>
        </div>
        <div className="field-label">Nội dung giải trình</div>
        <div className="sgt-nd">{x.noi_dung}</div>
        <div className="field-label" style={{ marginTop: 12 }}>Ảnh bằng chứng</div>
        {x.hinh_anh ? <AnhGt v={x.hinh_anh} size={96} /> : <span className="muted" style={{ fontSize: 12.5 }}>Không đính kèm ảnh.</span>}
        <div className="field-label" style={{ marginTop: 14 }}>Các lỗi được đóng bởi lần giải trình này</div>
        <DataTable cols={cols} rows={x.loi} keyOf={(l) => l.id} pageSize={10} empty="Không có lỗi (lỗi có thể đã được ghi lại / bỏ)." />
      </>}
    </Modal>
  );
}

/** Nut mo 1 lan giai trinh (tu giu trang thai - dat duoc o bat ky bang / popup nao). */
export function NutMoGiaiTrinh({ id, nhan = "Mở giải trình ›" }: { id: number | null | undefined; nhan?: string }) {
  const [mo, setMo] = useState(false);
  if (!id) return null;
  return <>
    <button type="button" className="qv-link sgt-mo" onClick={(e) => { e.stopPropagation(); setMo(true); }} onMouseDown={(e) => e.stopPropagation()}>{nhan}</button>
    {mo && <GiaiTrinhChiTiet id={id} onClose={() => setMo(false)} />}
  </>;
}

export function BangSoGiaiTrinh() {
  const q = useQuery({ queryKey: ["so-giai-trinh"], queryFn: () => api.get<{ rows: any[]; tu_ngay: string }>("/vi-pham/so-giai-trinh") });
  const dm = useDanhMuc();
  const tenDm = (loai: string, ma: string | null) => (dm.data ?? []).find((x) => x.loai === loai && x.ma === ma)?.ten ?? ma ?? "";
  const [mo, setMo] = useState<number | null>(null);
  const rows = q.data?.rows ?? [];
  const cols: Col<any>[] = [
    { key: "luc", header: "Thời điểm", loc: "ngay", gt: (r) => r.luc, render: (r) => ngayGio(r.luc) },
    { key: "nguoi", header: "Người giải trình", loc: "chon", gt: (r) => r.nguoi, nhanChon: (v) => ten(v), render: (r) => ten(r.nguoi) },
    { key: "loai", header: "Phạm vi", loc: "chon", gt: (r) => LOAI_LAN[r.loai] ?? r.loai, render: (r) => <span className="badge nhap">{LOAI_LAN[r.loai] ?? r.loai}</span> },
    { key: "po", header: "PO", loc: "chu", gt: (r) => r.po.map((p: any) => p.ma).join(" "), maxW: 200, render: (r) => r.po.length > 2 ? `${r.po[0].ma} +${r.po.length - 1}` : r.po.map((p: any) => p.ma).join(", ") },
    { key: "ai", header: "Do ai", loc: "chon", gt: (r) => tenDm("AI", r.ai_ma), render: (r) => tenDm("AI", r.ai_ma) },
    { key: "loi", header: "Lỗi gì", loc: "chon", gt: (r) => tenDm("LOI", r.loi_ma), maxW: 180, render: (r) => tenDm("LOI", r.loi_ma) },
    { key: "ma", header: "Mã lỗi đã đóng", loc: "chon", gt: (r) => r.ma_loi, render: (r) => <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 12 }}>{r.ma_loi.join(", ") || "—"}</span> },
    { key: "so", header: "Số lỗi", loc: "so", align: "right", gt: (r) => r.so_loi, render: (r) => <b>{r.so_loi}</b> },
    { key: "nd", header: "Nội dung", loc: "chu", gt: (r) => r.noi_dung, maxW: 280, render: (r) => <span title={r.noi_dung}>{r.noi_dung}</span> },
    { key: "anh", header: "Ảnh", sapXep: false, render: (r) => <AnhGt v={r.hinh_anh} size={28} max={2} /> },
    { key: "som", header: "So với hạn (giờ LV)", loc: "so", align: "right", gt: (r) => r.som_gio,
      render: (r) => <span style={{ color: r.som_gio == null ? undefined : r.som_gio >= 0 ? "var(--ok-ink)" : "var(--danger-ink)", fontWeight: 600 }}>{somTxt(r.som_gio)}</span> },
  ];
  const tre = rows.filter((r) => (r.som_gio ?? 0) < 0).length;
  return <>
    <div className="sgt-kpi" style={{ marginBottom: 12 }}>
      <div><span>Lần giải trình</span><b>{rows.length}</b></div>
      <div><span>Lỗi đã đóng</span><b>{rows.reduce((s, r) => s + r.so_loi, 0)}</b></div>
      <div className="ok"><span>Có ảnh bằng chứng</span><b>{rows.filter((r) => r.hinh_anh).length}</b></div>
      <div className={tre ? "tre" : ""}><span>Giải trình trễ hạn</span><b>{tre}</b></div>
    </div>
    <DataTable cols={cols} rows={rows} keyOf={(r) => r.khoa} onRowClick={(r) => setMo(r.id)} pageSize={20}
      empty={q.isLoading ? "Đang tải…" : `Chưa có lần giải trình nào từ ${ngay(q.data?.tu_ngay ?? "")}.`} />
    {mo && <GiaiTrinhChiTiet id={mo} onClose={() => setMo(null)} />}
  </>;
}
