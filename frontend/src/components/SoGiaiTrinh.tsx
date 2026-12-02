import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { Spinner } from "./ui";
import { AnhGt, docAnh } from "./AnhGt";
import { ten } from "../lib/format";
import { useDanhMuc } from "../pages/theodoi/shared";
import { BangDemo, type CotBang, ngayVN } from "../gd/Bang";
import { Kpi, MaLoi } from "../gd/Khoi";
import { TamTruot } from "../gd/ThanhTren";

/**
 * SO GIAI TRINH - v0.180 DUNG man "so-gt" + tam openGTView cua demo (dot 4 "giong 100% demo"):
 * moi dong = 1 LAN giai trinh (gom ban ghi cung nhom - ca PO / nhieu loi / nhieu dong), mo ra tam: nhan, 3 o so (loi da dong, so PO, som / tre so voi han),
 * nguyen nhan, noi dung, anh bang chung, cac loi duoc dong (bam = mo PO). API: GET /vi-pham/so-giai-trinh, /vi-pham/so-giai-trinh/:id.
 */
export const LOAI_LAN: Record<string, string> = { DONG: "1 dòng", NHIEU_DONG: "Nhiều dòng", PO: "Cả PO", NHIEU_PO: "Nhiều PO" };
export const somTxt = (h: number | null | undefined) => h == null ? "—" : h >= 0 ? `sớm ${h}h` : `trễ ${-h}h`;
const ddmm = (s?: string | null) => { if (!s) return "—"; const [, m, d] = String(s).slice(0, 10).split("-"); return `${d}/${m}`; };
/** ma loi doi tac (NCC): 101 khong phan hoi, 102 bao tre, 103 het hang */
const laNcc = (ma: string) => ["ER.MH-101", "ER.MH-102", "ER.MH-103"].includes(ma);

/** v0.189: z = mo chong len tam khac (vd tu tam don hang) */
export function GiaiTrinhChiTiet({ id, onClose, z }: { id: number; onClose: () => void; z?: number }) {
  const nav = useNavigate();
  const q = useQuery({ queryKey: ["so-giai-trinh", id], queryFn: () => api.get<any>(`/vi-pham/so-giai-trinh/${id}`) });
  const dm = useDanhMuc();
  const tenDm = (loai: string, ma: string | null) => (dm.data ?? []).find((x) => x.loai === loai && x.ma === ma)?.ten ?? ma ?? "";
  const x = q.data;
  const di = (u: string) => { onClose(); nav(u); };
  const nAnh = x ? docAnh(x.hinh_anh).length : 0;
  return (
    <TamTruot tieuDe={`Giải trình GT-${id}`} onClose={onClose} z={z}
      ft={<><button className="btn" onClick={() => di("/so-giai-trinh")}>Sổ giải trình</button><span style={{ flex: 1 }} />
        {x?.loi?.[0] && <button className="btn pri" onClick={() => di(`/eo/${x.loi[0].eo_id}?tab=loi`)}>Mở PO</button>}</>}>
      {q.isLoading ? <Spinner /> : !x ? <div className="empty">Không tìm thấy lần giải trình này.</div> : <>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}><span className="badge b-ok">Đã giải trình</span><span className="badge">{LOAI_LAN[x.loai] ?? x.loai}</span>
          <span className="badge">{ten(x.nguoi)}</span><span className="badge">{ngayVN(x.luc)}</span></div>
        <div className="g3" style={{ gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginTop: 12 }}>
          <Kpi l="Lỗi đã đóng" v={x.loi.length} /><Kpi l="Số PO" v={x.po.length} />
          <Kpi l={x.som_gio == null || x.som_gio >= 0 ? "Sớm hơn hạn" : "Trễ hạn"} v={x.som_gio == null ? "—" : `${Math.abs(x.som_gio)}h`} s="giờ làm việc" cls={x.som_gio == null || x.som_gio >= 0 ? "ok" : "red"} />
        </div>
        <div className="sec">Nguyên nhân</div><span className="badge b-warn">{tenDm("LOI", x.loi_ma) || "—"}</span>{x.ai_ma && <> <span className="badge" title="Do ai">Do: {tenDm("AI", x.ai_ma)}{x.ai_email ? ` (${ten(x.ai_email)})` : ""}</span></>}
        <div className="sec">Nội dung giải trình</div><div className="card" style={{ padding: "14px 16px", fontSize: 14, lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{x.noi_dung}</div>
        <div className="sec">Ảnh minh họa <span className="muted">{nAnh ? `${nAnh} ảnh` : "không có"}</span></div>{nAnh > 0 && <div className="thumbs"><AnhGt v={x.hinh_anh} size={92} /></div>}
        <div className="sec">Các lỗi được đóng bởi lần giải trình này</div>
        {x.loi.map((l: any) => (
          <div key={l.id} className="card" style={{ padding: "10px 14px", marginBottom: 8, cursor: "pointer" }} onClick={() => di(`/eo/${l.eo_id}?tab=loi`)}>
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}><MaLoi ma={l.ma_loi} ncc={l.ben === "NCC"} /><b>{l.ten_ma}</b><span style={{ flex: 1 }} /><span className="lk mono">{l.po}</span></div>
            <div className="muted" style={{ fontSize: 12.5, marginTop: 3 }}>{l.part_code} · {l.part_name} · {l.ben === "NCC" ? "Đối tác" : "Nội bộ"} · phát sinh {ddmm(l.moc)} · hạn {ddmm(l.han_gt)}</div>
          </div>))}
      </>}
    </TamTruot>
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
  const rows = (q.data?.rows ?? []).map((r) => ({ ...r, code: r.mau_code ?? `GT-${r.id}`, nguoiTen: ten(r.nguoi), pv: LOAI_LAN[r.loai] ?? r.loai, poDs: (r.po ?? []).map((p: any) => p.ma),
    nn: tenDm("LOI", r.loi_ma), nAnh: docAnh(r.hinh_anh).length, ngay: String(r.luc ?? "").slice(0, 10) }));
  type R = (typeof rows)[number];
  const cot: CotBang<R>[] = [
    { k: "code", l: "Mã", t: "text", r: (r) => <b>{r.code}</b>, m: "title" },
    { k: "ngay", l: "Ngày", t: "date", m: "meta" },
    { k: "nguoiTen", l: "Người giải trình", t: "set", m: "sub" },
    { k: "pv", l: "Phạm vi", t: "set", r: (r) => <span className="badge">{r.pv}</span>, m: "badge" },
    { k: "poDs", l: "PO", t: "set", v: (r) => r.poDs, r: (r) => r.poDs.join(", "), m: "sub" },
    { k: "ma", l: "Mã lỗi", t: "set", v: (r) => r.ma_loi, r: (r) => (r.ma_loi as string[]).map((m) => <MaLoi key={m} ma={m} ncc={laNcc(m)} />), m: "badge" },
    { k: "so_loi", l: "Số lỗi đóng", t: "num", al: "r", m: "amt" },
    { k: "nn", l: "Nguyên nhân", t: "set", m: "meta" },
    { k: "nd", l: "Nội dung", t: "text", v: (r) => r.noi_dung ?? "", r: (r) => <span className="muted">{String(r.noi_dung ?? "").slice(0, 56)}…</span> },
    { k: "nAnh", l: "Ảnh", t: "num", al: "r", r: (r) => (r.nAnh ? `📎 ${r.nAnh}` : "—"), m: "meta" },
    { k: "som", l: "Sớm / trễ (giờ LV)", t: "num", al: "r", v: (r) => r.som_gio ?? 0,
      r: (r) => (r.som_gio == null ? "—" : r.som_gio < 0 ? <b style={{ color: "var(--coral-600)" }}>trễ {-r.som_gio}h</b> : <span style={{ color: "var(--teal-600)" }}>sớm {r.som_gio}h</span>) },
  ];
  if (q.isLoading) return <Spinner />;
  return <>
    <div className="g4">
      <Kpi l="Lần giải trình" v={rows.length} /><Kpi l="Lỗi đã đóng" v={rows.reduce((s, r) => s + r.so_loi, 0)} />
      <Kpi l="Có ảnh minh họa" v={rows.filter((r) => r.nAnh).length} s="lần" cls="ok" /><Kpi l="Giải trình trễ hạn" v={rows.filter((r) => (r.som_gio ?? 0) < 0).length} s="lần" cls="red" />
    </div>
    <BangDemo id="sogt" tieuDe="Sổ giải trình" cot={cot} dong={rows} khoa={(r) => r.khoa ?? r.id} bam={(r) => setMo(r.id)} tenFile="so_giai_trinh"
      trong={`Chưa có lần giải trình nào từ ${ngayVN(q.data?.tu_ngay)}.`} />
    {mo && <GiaiTrinhChiTiet id={mo} onClose={() => setMo(null)} />}
  </>;
}
