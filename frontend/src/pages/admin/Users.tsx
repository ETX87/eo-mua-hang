import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BangDemo, type CotBang } from "../../gd/Bang";
import { TamTruot, useToast } from "../../gd/ThanhTren";
import { ThanhViec } from "../../components/ThanhViec";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { PageHeader, Card, Spinner, Modal } from "../../components/ui";
import { DataTable, PAGE_SIZE, type Col } from "../../components/DataTable";
import { I } from "../../lib/icons";
import { ten } from "../../lib/format";
import { EtxTab, GanNhanSuModal } from "./EtxNhanSu";

const ROLE_LABEL: Record<string, string> = {
  Admin: "Admin", "KH cung ung": "KH cung ứng", "Ke toan": "Kế toán", Kho: "Kho",
  "Theo doi tien do": "Theo dõi tiến độ", View: "Chỉ xem",
};
const ROLE_OPTS = Object.keys(ROLE_LABEL);

function roleDisplay(u: any): string {
  if (u.vai_tro) return ROLE_LABEL[u.vai_tro] ?? u.vai_tro;
  if (u.la_nv_dat_hang) return "Người đặt hàng";
  if (u.la_nv_kho) return "NV kho";
  if (u.la_ke_toan) return "Kế toán";
  if (u.la_theo_doi_td) return "Theo dõi tiến độ";
  if (u.la_view) return "Chỉ xem";
  return "—";
}

export default function Users() {
  const qc = useQueryClient();
  const toast = useToast();
  // v0.177: tab theo duong dan (menu Cai dat > ETX nhan su = ?tab=etx)
  const [sp] = useSearchParams();
  const tab: "users" | "etx" = sp.get("tab") === "etx" ? "etx" : "users";
  const [showAdd, setShowAdd] = useState(false);
  const [gan, setGan] = useState<any>(null);
  const [phu, setPhu] = useState<any>(null);
  const [sua, setSua] = useState<any>(null);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const q = useQuery({ queryKey: ["admin-users"], queryFn: () => api.get<any[]>("/users") });
  // v0.201: vai tro duyet (ma tran phan quyen PO - backend lib/phanQuyenDuyet)
  const vtdQ = useQuery({ queryKey: ["vai-tro-duyet"], queryFn: () => api.get<{ ma: string; ten: string }[]>("/users/vai-tro-duyet"), staleTime: Infinity });
  const tenVtd = (csv: string | null | undefined) => String(csv ?? "").split(",").filter(Boolean).map((m) => vtdQ.data?.find((x) => x.ma === m)?.ten ?? m);
  if (tab === "etx") return <div className="gd-p"><EtxTab /></div>;
  if (q.isLoading) return <Spinner />;
  const patch = async (email: string, body: any) => {
    await api.patch(`/users/${encodeURIComponent(email)}`, body);
    qc.invalidateQueries({ queryKey: ["admin-users"] });
  };
  const ttCua = (r: any) => (r.trang_thai_duyet === "Cho duyet" ? "Chờ duyệt" : r.trang_thai_duyet === "Tu choi" ? "Từ chối" : !r.active ? "Ngừng hoạt động" : "Đã duyệt");
  // v0.182 (dot 6 "giong 100% demo", man "u"): bang Excel dung chung (ho ten, email, vai tro, phong ban, trang thai, Gan nhan su ETX / Gmail dang nhap);
  // bam dong = tam sua (vai tro, ngung / kich hoat, duyet); tick nhieu tai khoan cho duyet -> duyet hang loat; thanh viec "Duyet tai khoan".
  const rows = (q.data ?? []).map((r) => ({ ...r, id: r.email, ten: ten(r.email), vt: roleDisplay(r), pb: r.phong_ban ?? r.chuc_danh ?? "", tt: ttCua(r), vtd: tenVtd(r.vai_tro_duyet) }));
  type R = (typeof rows)[number];
  const cot: CotBang<R>[] = [
    { k: "ten", l: "Họ tên", t: "text", m: "title" },
    { k: "email", l: "Email", t: "text", m: "sub" },
    { k: "vt", l: "Vai trò", t: "set", r: (r) => <span className="badge b-info">{r.vt}</span>, m: "badge" },
    { k: "pb", l: "Phòng ban", t: "set", m: "sub" },
    { k: "vtd", l: "Vai trò duyệt", t: "set", v: (r) => (r.vtd.length ? r.vtd : ["Chưa gán"]), r: (r) => r.vtd.length ? <>{r.vtd.map((x: string) => <span key={x} className="badge b-ok" style={{ marginRight: 4 }}>{x}</span>)}</> : <span className="muted">—</span> },
    { k: "tt", l: "Trạng thái", t: "set", r: (r) => <span className={`badge ${r.tt === "Đã duyệt" ? "b-ok" : r.tt === "Chờ duyệt" ? "b-warn" : "b-err"}`}>{r.tt}</span>, m: "badge" },
    { k: "act", l: "", r: (r) => <><button className="btn sm" onClick={(e) => { e.stopPropagation(); setGan(r); }}>Gán nhân sự ETX</button>{" "}
      <button className="btn sm" onClick={(e) => { e.stopPropagation(); setPhu(r); }}>Gmail đăng nhập</button></> },
    { k: "ns", l: "Mã nhân sự", t: "text", v: (r) => r.ma_nhan_su ?? "" },
    { k: "gp", l: "Gmail phụ", t: "text", v: (r) => r.gmail_phu ?? "" },
  ];
  const cho = rows.filter((r) => r.trang_thai_duyet !== "Da duyet" && r.trang_thai_duyet !== "Tu choi");
  const daChon = rows.filter((r) => chon.has(r.id));
  const duyetLoat = async (ds: R[]) => { for (const r of ds) await patch(r.email, { trang_thai_duyet: "Da duyet" }).catch(() => null); toast(`Đã duyệt ${ds.length} tài khoản`); setChon(new Set()); };
  return (
    <div className="gd-p">
      <BangDemo id="users" tieuDe="Người dùng" cot={cot} dong={rows} anMacDinh={["ns", "gp"]} chon={chon} onChon={setChon} bam={setSua} tenFile="nguoi_dung"
        congCu={<button className="btn sm pri" onClick={() => setShowAdd(true)}>+ Thêm người dùng</button>} />
      {daChon.length ? (
        <ThanhViec buoc={`Đã chọn ${daChon.length}`} buocXanh vaiTro="Tài khoản" moTa="Thao tác áp cho mọi mục đã chọn" chinh={{ label: `Duyệt ${daChon.length} tài khoản ›`, onClick: () => duyetLoat(daChon) }}
          phu={[{ label: "Ngừng hoạt động", nguyHiem: true, onClick: async () => { for (const r of daChon) await patch(r.email, { active: 0 }).catch(() => null); setChon(new Set()); } },
            { label: "Bỏ chọn", onClick: () => setChon(new Set()) }]} />
      ) : (
        <ThanhViec buoc="Người dùng" vaiTro="Admin" moTa={cho.length ? `${cho.length} tài khoản đang chờ duyệt vào hệ thống` : "Không có tài khoản chờ duyệt"}
          chinh={cho.length ? { label: "Duyệt tài khoản ›", onClick: () => setSua(cho[0]) } : null}
          phu={[{ label: "Đồng bộ ETX nhân sự", onClick: () => { location.href = "/admin/users?tab=etx"; } }]} />
      )}
      {sua && <TamTruot tieuDe={sua.ten} onClose={() => setSua(null)}
        ft={<><button className="btn" onClick={() => setSua(null)}>Đóng</button><span style={{ flex: 1 }} />
          {sua.trang_thai_duyet !== "Da duyet" ? <button className="btn pri" onClick={() => patch(sua.email, { trang_thai_duyet: "Da duyet" }).then(() => setSua(null))}>Duyệt tài khoản</button>
            : <button className={`btn ${sua.active ? "warn-o" : "pri"}`} onClick={() => patch(sua.email, { active: sua.active ? 0 : 1 }).then(() => setSua(null))}>{sua.active ? "Ngừng hoạt động" : "Kích hoạt"}</button>}</>}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}><span className="badge">{sua.email}</span><span className={`badge ${sua.tt === "Đã duyệt" ? "b-ok" : "b-warn"}`}>{sua.tt}</span></div>
        <label className="fl">Vai trò</label>
        <select className="inp" value={sua.vai_tro ?? ""} onChange={(e) => { const v = e.target.value || null; patch(sua.email, { vai_tro: v }); setSua({ ...sua, vai_tro: v }); }}>
          <option value="">{sua.vai_tro ? "— Bỏ vai trò —" : roleDisplay(sua)}</option>
          {ROLE_OPTS.map((o) => <option key={o} value={o}>{ROLE_LABEL[o]}</option>)}
        </select>
        <div className="sec">Vai trò duyệt PO</div>
        <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>Dùng để đối chiếu bảng phân quyền thẩm định / duyệt theo loại hình PO (D2–D7, XXX/C). PO chọn người không đúng vai trò sẽ hiện cảnh báo "có thể sai phân quyền".</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px" }}>
          {(vtdQ.data ?? []).map((v) => {
            const ds = String(sua.vai_tro_duyet ?? "").split(",").filter(Boolean);
            const co = ds.includes(v.ma);
            return <label key={v.ma} style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: 13, cursor: "pointer" }}>
              <input type="checkbox" checked={co} onChange={async () => {
                const moi = co ? ds.filter((x) => x !== v.ma) : [...ds, v.ma];
                setSua({ ...sua, vai_tro_duyet: moi.join(",") || null });
                await api.put(`/users/${encodeURIComponent(sua.email)}/vai-tro-duyet`, { vai_tro_duyet: moi });
                qc.invalidateQueries({ queryKey: ["admin-users"] }); qc.invalidateQueries({ queryKey: ["users-min"] });
              }} /> {v.ten}
            </label>;
          })}
        </div>
        <div className="sec">Nhân sự ETX</div>
        <div className="box"><dl><dt>Mã nhân sự</dt><dd>{sua.ma_nhan_su || "Chưa liên kết"}</dd><dt>Chức danh</dt><dd>{sua.chuc_danh || "—"}</dd>
          <dt className="k">Gmail phụ</dt><dd className="k">{sua.gmail_phu || "—"}</dd></dl></div>
        <div style={{ display: "flex", gap: 6, marginTop: 12 }}><button className="btn sm" onClick={() => { setGan(sua); setSua(null); }}>Gán nhân sự ETX</button>
          <button className="btn sm" onClick={() => { setPhu(sua); setSua(null); }}>Gmail đăng nhập</button></div>
      </TamTruot>}
      {gan && <GanNhanSuModal user={gan} onClose={() => setGan(null)} onSaved={() => {
        setGan(null);
        qc.invalidateQueries({ queryKey: ["admin-users"] });
        qc.invalidateQueries({ queryKey: ["etx"] });
      }} />}
      {phu && <GmailPhuModal user={phu} onClose={() => setPhu(null)} onDone={() => { qc.invalidateQueries({ queryKey: ["admin-users"] }); qc.invalidateQueries({ queryKey: ["users-ten"] }); }} />}
      {showAdd && <AddUserModal onClose={() => setShowAdd(false)} onSaved={() => { setShowAdd(false); qc.invalidateQueries({ queryKey: ["admin-users"] }); }} />}
    </div>
  );
}
function AddUserModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [email, setEmail] = useState("");
  const [hoTen, setHoTen] = useState("");
  const [vaiTro, setVaiTro] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setErr("");
    if (!email.trim()) return setErr("Nhập email.");
    setBusy(true);
    try {
      await api.post("/users", { email: email.trim(), ho_ten: hoTen.trim() || undefined, vai_tro: vaiTro || undefined });
      onSaved();
    } catch (e: any) {
      setErr(e?.body?.error === "ALREADY_EXISTS" ? "Email này đã có trong hệ thống." :
        e?.body?.error === "INVALID_EMAIL" ? "Email không hợp lệ." : "Lỗi thêm người dùng.");
      setBusy(false);
    }
  };
  return (
    <Modal title="Thêm người dùng" onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn primary" disabled={busy} onClick={save}>Lưu</button></>}>
      <div className="muted" style={{ fontSize: 13, marginBottom: 10 }}>Tài khoản sẽ được duyệt sẵn — khi đăng nhập bằng đúng email này, người dùng vào hệ thống ngay, không cần chờ duyệt lại. Nếu Gmail khớp nhân sự ETX, họ tên và chức danh tự lấy theo ETX.</div>
      <label className="field-label">Email <span className="req">*</span></label>
      <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ten@gmail.com" />
      <label className="field-label" style={{ marginTop: 12 }}>Họ tên</label>
      <input className="input" value={hoTen} onChange={(e) => setHoTen(e.target.value)} placeholder="Nhập họ tên (tuỳ chọn)" />
      <label className="field-label" style={{ marginTop: 12 }}>Vai trò</label>
      <select className="select" value={vaiTro} onChange={(e) => setVaiTro(e.target.value)}>
        <option value="">Chưa gán</option>
        {ROLE_OPTS.map((o) => <option key={o} value={o}>{ROLE_LABEL[o]}</option>)}
      </select>
      {err && <div style={{ color: "var(--danger)", fontSize: 12.5, marginTop: 8 }}>{err}</div>}
    </Modal>
  );
}

/**
 * Gmail dang nhap PHU cua 1 tai khoan (2026-11-08, bang user_alias): dang nhap bang Gmail phu = vao dung tai khoan nay
 * (cung quyen, cung du lieu), Gmail phu hien ten tai khoan (ten ETX). Ten ETX khop theo Gmail chinh hoac bat ky Gmail phu.
 */
function GmailPhuModal({ user, onClose, onDone }: { user: any; onClose: () => void; onDone: () => void }) {
  const [ds, setDs] = useState<string[]>(String(user.gmail_phu ?? "").split(",").filter(Boolean));
  const [gmail, setGmail] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const them = async () => {
    const g = gmail.trim().toLowerCase();
    if (!g) return;
    setErr(""); setBusy(true);
    try {
      await api.post(`/users/${encodeURIComponent(user.email)}/gmail-phu`, { gmail: g });
      setDs((x) => [...x, g]); setGmail(""); onDone();
    } catch (e: any) {
      const c = e?.body?.error;
      setErr(c === "INVALID_EMAIL" ? "Gmail không hợp lệ." : c === "DA_LA_GMAIL_PHU" ? `Gmail này đã là Gmail phụ của ${e.body.cua}.`
        : c === "LA_TAI_KHOAN_RIENG" ? "Gmail này đang là 1 tài khoản riêng đã duyệt — ngừng tài khoản đó trước (hoặc dùng \"Gán nhân sự ETX › chuyển tài khoản\")."
        : c === "CO_GMAIL_PHU_RIENG" ? "Gmail này đang là tài khoản chính có Gmail phụ riêng." : c === "TAI_KHOAN_LA_GMAIL_PHU" ? "Tài khoản này đang là Gmail phụ của người khác." : "Lỗi thêm Gmail phụ.");
    } finally { setBusy(false); }
  };
  const bo = async (g: string) => {
    if (!confirm(`Bỏ Gmail phụ ${g}? Gmail này sẽ không đăng nhập vào tài khoản ${ten(user.email)} nữa.`)) return;
    await api.del(`/users/${encodeURIComponent(user.email)}/gmail-phu/${encodeURIComponent(g)}`);
    setDs((x) => x.filter((y) => y !== g)); onDone();
  };
  return (
    <Modal title={`Gmail đăng nhập — ${ten(user.email)}`} onClose={onClose} footer={<button className="btn primary" onClick={onClose}>Xong</button>}>
      <div style={{ fontSize: 13 }}>
        <div className="muted" style={{ marginBottom: 10 }}>
          1 tài khoản có thể đăng nhập bằng nhiều Gmail. Đăng nhập bằng Gmail phụ = vào đúng tài khoản này (cùng vai trò, cùng dữ liệu);
          mọi nơi hiện tên theo ETX nhân sự của tài khoản.
        </div>
        <div style={{ marginBottom: 8 }}><b>Gmail chính:</b> {user.email}</div>
        {ds.map((g) => (
          <div key={g} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0" }}>
            <span style={{ flex: 1 }}>{g}</span>
            <button className="btn ghost sm" style={{ color: "var(--danger-ink)" }} onClick={() => bo(g)}>Bỏ</button>
          </div>
        ))}
        <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
          <input className="input" placeholder="Thêm Gmail phụ…" value={gmail} onChange={(e) => setGmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && them()} />
          <button className="btn primary" disabled={busy || !gmail.trim()} onClick={them}>Thêm</button>
        </div>
        {err && <div style={{ color: "var(--danger)", fontSize: 12.5, marginTop: 8 }}>{err}</div>}
      </div>
    </Modal>
  );
}
