import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { PageHeader, Card, Spinner, Modal } from "../../components/ui";
import { DataTable, PAGE_SIZE, type Col } from "../../components/DataTable";
import { I } from "../../lib/icons";
import { soLuong } from "../../lib/format";
import { PHONG_BAN } from "../../lib/nav";
import { useSearchParams } from "react-router-dom";
import { BangDemo, type CotBang } from "../../gd/Bang";
import { useThanhTren } from "../../gd/ThanhTren";
import DoiTacLyDo from "./DoiTacLyDo";

type Tab = "kho" | "loai" | "toc" | "chuan";

export default function DanhMuc() {
  const [sp, setSp] = useSearchParams();
  const tab = (["kho", "loai", "toc", "chuan"].includes(sp.get("tab") ?? "") ? sp.get("tab") : "kho") as Tab;
  useThanhTren({ tabs: [["kho", "Kho"], ["loai", "Loại hình EO"], ["toc", "Ngưỡng tốc độ hàng về"], ["chuan", "Đối tác & lý do PS"]].map(([k, l]) => ({ k, l })), tab,
    onTab: (k) => setSp(k === "kho" ? {} : { tab: k }, { replace: true }) }, [tab]);
  const [edit, setEdit] = useState<{ tab: Tab; row: any } | null>(null);
  const qc = useQueryClient();
  const kho = useQuery({ queryKey: ["dm-kho"], queryFn: () => api.get<any[]>("/danh-muc/kho") });
  const loai = useQuery({ queryKey: ["dm-loaihinh"], queryFn: () => api.get<any[]>("/danh-muc/loai-hinh") });
  const toc = useQuery({ queryKey: ["dm-tocdo"], queryFn: () => api.get<any[]>("/danh-muc/toc-do") });

  const toggleKhoActive = async (r: any, active: boolean) => {
    await api.put(`/danh-muc/kho/${encodeURIComponent(r.ten_kho)}`, { ma_kho: r.ma_kho ?? null, active: active ? 1 : 0 });
    qc.invalidateQueries({ queryKey: ["dm-kho"] });
  };
  const delToc = async (r: any) => {
    if (!confirm(`Xóa ngưỡng "${r.label}"?`)) return;
    try {
      await api.del(`/danh-muc/toc-do/${r.min_days}`);
      qc.invalidateQueries({ queryKey: ["dm-tocdo"] });
    } catch (e: any) {
      alert(e?.body?.error === "LAST_BUCKET" ? "Phải còn ít nhất 1 ngưỡng." : "Lỗi xóa.");
    }
  };

  // v0.182 (dot 6 "giong 100% demo", man "dm"): tab chu tren thanh tren (?tab=), moi danh muc = bang Excel dung chung + "+ Them" tren thanh bang; bam dong = sua
  const them = (addLabel: string) => (addLabel ? <button className="btn sm pri" onClick={() => setEdit({ tab, row: null })}>+ {addLabel}</button> : undefined);
  const khoCot: CotBang<any>[] = [
    { k: "ten_kho", l: "Tên", t: "text", m: "title" }, { k: "ma_kho", l: "Mã kho", t: "set", v: (r) => r.ma_kho ?? "", r: (r) => (r.ma_kho ? <span className="badge">{r.ma_kho}</span> : "—"), m: "badge" },
    { k: "on", l: "Đang dùng", t: "set", v: (r) => (r.active ? "Có" : "Không"), m: "meta",
      r: (r) => <label style={{ display: "inline-flex", gap: 6, alignItems: "center" }} onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={!!r.active} onChange={(e) => toggleKhoActive(r, e.target.checked)} />
        <span className={`badge ${r.active ? "b-ok" : ""}`}>{r.active ? "Đang dùng" : "Ngừng"}</span></label> },
  ];
  const loaiCot: CotBang<any>[] = [
    { k: "code", l: "Tên", t: "text", r: (r) => <><b>{r.code}</b>{r.ten && r.ten !== r.code ? <span className="muted"> · {r.ten}</span> : null}</>, m: "title" },
    { k: "cap2", l: "Nhóm", t: "set", v: (r) => r.cap2 ?? "", r: (r) => (r.cap2 ? <span className="badge">{r.cap2}</span> : "—"), m: "badge" },
    { k: "phong_ban", l: "Phòng ban", t: "set", v: (r) => r.phong_ban ?? "", m: "meta" },
  ];
  const tocCot: CotBang<any>[] = [
    { k: "min_days", l: "Từ (ngày)", t: "num", al: "r", r: (r) => (r.min_days === -999999 ? "–∞" : soLuong(r.min_days)), m: "title" },
    { k: "label", l: "Nhãn", t: "text", m: "sub" },
    { k: "x", l: "", r: (r) => <button className="btn sm warn-o" onClick={(e) => { e.stopPropagation(); delToc(r); }}>Xóa</button> },
  ];
  const addLabel = { kho: "Thêm kho", loai: "Thêm loại hình", toc: "Thêm ngưỡng", chuan: "" }[tab];
  return (
    <div className="gd-p">
      {tab === "chuan" && <DoiTacLyDo />}
      {tab === "kho" && (kho.isLoading ? <Spinner /> : <BangDemo id="dmkho" tieuDe="Kho" cot={khoCot} dong={kho.data ?? []} khoa={(r) => r.ten_kho} congCu={them(addLabel)} bam={(r) => setEdit({ tab: "kho", row: r })} />)}
      {tab === "loai" && (loai.isLoading ? <Spinner /> : <BangDemo id="dmlh" tieuDe="Loại hình EO" cot={loaiCot} dong={loai.data ?? []} khoa={(r) => r.code} congCu={them(addLabel)} bam={(r) => setEdit({ tab: "loai", row: r })} />)}
      {tab === "toc" && (toc.isLoading ? <Spinner /> : <>
        <div className="note blue">Tốc độ hàng về = (ngày về thực tế − ngày ban hành). Mỗi ngưỡng áp dụng từ "Từ (ngày)" tới ngưỡng kế tiếp.</div>
        <BangDemo id="dmtoc" tieuDe="Ngưỡng tốc độ hàng về" cot={tocCot} dong={toc.data ?? []} khoa={(r) => r.min_days} congCu={them(addLabel)} bam={(r) => setEdit({ tab: "toc", row: r })} /></>)}

      {edit && (
        <EditModal edit={edit} onClose={() => setEdit(null)} onSaved={() => {
          const key = { kho: "dm-kho", loai: "dm-loaihinh", toc: "dm-tocdo", chuan: "dm-chuan" }[edit.tab];
          qc.invalidateQueries({ queryKey: [key] });
          setEdit(null);
        }} />
      )}
    </div>
  );
}

function EditModal({ edit, onClose, onSaved }: { edit: { tab: Tab; row: any }; onClose: () => void; onSaved: () => void }) {
  const { tab, row } = edit;
  const isNew = row == null;
  const [a, setA] = useState<string>(
    tab === "kho" ? row?.ten_kho ?? "" : tab === "loai" ? row?.code ?? "" : row ? String(row.min_days) : "",
  );
  const [b, setB] = useState<string>(tab === "kho" ? row?.ma_kho ?? "" : tab === "loai" ? row?.ten ?? "" : row?.label ?? "");
  const [cap2, setCap2] = useState<string>(row?.cap2 ?? "");
  const [pb, setPb] = useState<string>(row?.phong_ban ?? "");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setErr("");
    if (!a.trim()) return setErr("Nhập đủ trường bắt buộc.");
    setBusy(true);
    try {
      if (tab === "kho") {
        await api.put(`/danh-muc/kho/${encodeURIComponent(a.trim())}`, { ma_kho: b.trim() || null, active: row ? row.active : 1 });
      } else if (tab === "loai") {
        await api.put(`/danh-muc/loai-hinh/${encodeURIComponent(a.trim())}`, { ten: b.trim() || a.trim(), cap2: cap2.trim() || null, phong_ban: pb || null });
      } else {
        const n = Number(a);
        if (!Number.isFinite(n)) { setBusy(false); return setErr("Số ngày không hợp lệ."); }
        if (!b.trim()) { setBusy(false); return setErr("Nhập nhãn."); }
        await api.put("/danh-muc/toc-do", { old_min_days: row ? row.min_days : null, min_days: n, label: b.trim() });
      }
      onSaved();
    } catch (e: any) {
      setErr(e?.body?.error === "ALREADY_EXISTS" ? "Ngưỡng này đã tồn tại." : "Lỗi lưu.");
      setBusy(false);
    }
  };

  const title = { kho: "kho", loai: "loại hình EO", toc: "ngưỡng tốc độ", chuan: "" }[tab];
  return (
    <Modal title={`${isNew ? "Thêm" : "Sửa"} ${title}`} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn primary" disabled={busy} onClick={save}>Lưu</button></>}>
      {tab === "kho" && <>
        <label className="field-label">Tên kho <span className="req">*</span></label>
        <input className="input" value={a} disabled={!isNew} onChange={(e) => setA(e.target.value)} placeholder="VD: Kho Hà Nội" />
        <label className="field-label" style={{ marginTop: 12 }}>Mã kho</label>
        <input className="input" value={b} onChange={(e) => setB(e.target.value)} />
      </>}
      {tab === "loai" && <>
        <label className="field-label">Mã <span className="req">*</span></label>
        <input className="input" value={a} disabled={!isNew} onChange={(e) => setA(e.target.value)} placeholder="VD: PO.D102.Khác" />
        <label className="field-label" style={{ marginTop: 12 }}>Tên</label>
        <input className="input" value={b} onChange={(e) => setB(e.target.value)} />
        <label className="field-label" style={{ marginTop: 12 }}>Loại hình cấp 2</label>
        <input className="input" value={cap2} onChange={(e) => setCap2(e.target.value)} />
        <label className="field-label" style={{ marginTop: 12 }}>Phòng ban</label>
        <select className="select" value={pb} onChange={(e) => setPb(e.target.value)}>
          <option value="">—</option>
          {[...new Set([...PHONG_BAN, ...(pb ? [pb] : [])])].map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </>}
      {tab === "toc" && <>
        <label className="field-label">Từ (ngày) <span className="req">*</span></label>
        <input className="input" type="number" value={a} onChange={(e) => setA(e.target.value)} placeholder="VD: 30" />
        <label className="field-label" style={{ marginTop: 12 }}>Nhãn <span className="req">*</span></label>
        <input className="input" value={b} onChange={(e) => setB(e.target.value)} placeholder="VD: Chậm" />
      </>}
      {err && <div style={{ color: "var(--danger)", fontSize: 12.5, marginTop: 8 }}>{err}</div>}
    </Modal>
  );
}
