import { useEffect, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { Spinner } from "../components/ui";
import { BieuDoCot, DaiLuong, Kpi, Thanh, TheViec } from "../gd/Khoi";
import { soVN } from "../gd/Bang";
import { useThanhTren } from "../gd/ThanhTren";
import { ten } from "../lib/format";
import { roleLabel } from "../components/AppShell";
import { tenGd } from "./eo/TamDongPo";
import QuanLyPanel from "./QuanLyPanel";
import { XuHuongEo } from "./dieuhanh/XuHuongEo";

/**
 * "/" = TONG QUAN - v0.181 DUNG man "tq" cua demo (dot 5 "giong 100% demo"):
 *  Viec can xu ly cua ban (the viec: giai trinh loi, nhap ngay DK, push NCC, qua ngay DK, duyet yeu cau, PO cho duyet + viec khac theo vai tro)
 *  · Bang dieu khien (ty le dap ung, PO ton, LK ton, loi cho giai trinh) · the "PO ton theo giai doan" · Xu huong EO 12 tuan / thang (cot co so)
 *  · Loi theo ben (tu 20/11/2026). "▾ Xem bang dieu khien chi tiet" = cac bieu do cu (dap ung theo thang / tuan, ton, xu huong EO).
 * Du lieu: /viec-can-lam, /yeu-cau?xem=cho_toi, /eo/dem, /eo (tat ca), /loi-po, /dashboard/xu-huong.
 */
const GD8 = ["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8"].map((k) => ({ k, l: tenGd(k) }));
const TON = (m: string) => !["XONG", "TU_CHOI", "DA_HUY"].includes(m);

export default function TongQuan() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const [ky, setKy] = useState<"tuan" | "thang">("tuan");
  const [chiTiet, setChiTiet] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<any>("/users/me") });
  const viec = useQuery({ queryKey: ["inbox-count"], queryFn: () => api.get<{ items: any[]; tong: number }>("/viec-can-lam"), refetchInterval: 60000 });
  const yc = useQuery({ queryKey: ["yeu-cau", 0, "cho_toi"], queryFn: () => api.get<{ rows: any[] }>("/yeu-cau?xem=cho_toi") });
  const dem = useQuery({ queryKey: ["eo-dem"], queryFn: () => api.get<Record<string, any>>("/eo/dem") });
  const ds = useQuery({ queryKey: ["eo-list", "limit=5000&ceo=1"], queryFn: () => api.get<{ rows: any[] }>("/eo?limit=5000&ceo=1") });
  const loi = useQuery({ queryKey: ["loi-po"], queryFn: () => api.get<{ loi: any[] }>("/loi-po") });
  const xh = useQuery({ queryKey: ["dash-xu-huong"], queryFn: () => api.get<{ tuan: { l: string; n: number }[]; thang: { l: string; n: number }[] }>("/dashboard/xu-huong") });
  const uName = me.data ? (ten(me.data.email) !== me.data.email?.split("@")[0] ? ten(me.data.email) : me.data.ho_ten) : "";
  useThanhTren({ phu: me.data ? `Xin chào ${uName} · ${roleLabel(me.data.vai_tro)}` : undefined }, [uName, me.data?.vai_tro]);
  if (sp.get("tab")) return <Navigate to={`/dieu-hanh?tab=${sp.get("tab")}`} replace />;
  if (viec.isLoading || ds.isLoading || loi.isLoading) return <Spinner />;

  // ---- the viec (cung nguon so dem menu "Viec toi")
  const it = viec.data?.items ?? [];
  const k = (x: string) => it.find((y) => y.key === x);
  const ct = (dau: string) => k("theo_doi")?.chi_tiet?.find((y: any) => y.label.startsWith(dau))?.count ?? 0;
  const gt = k("vi_pham"), dk = ct("Cần nhập ngày dự kiến"), dkTre = ct("Trong đó đã trễ hạn"), push = ct("Cần push"), qdk = ct("Quá ngày dự kiến");
  const ycRows = yc.data?.rows ?? [];
  const the: { l: string; c: number; loi: boolean; dong: [string, number][]; to: string }[] = [
    { l: "Giải trình lỗi", c: gt?.count ?? 0, loi: (gt?.loi ?? 0) > 0, dong: [["Quá hạn GT", gt?.loi ?? 0], ["Chờ giải trình", (gt?.count ?? 0) - (gt?.loi ?? 0)]], to: "/viec-cua-toi?loai=gt" },
    { l: "Nhập ngày dự kiến", c: dk, loi: dkTre > 0, dong: [["Trễ hạn", dkTre], ["Còn trong hạn", dk - dkTre]], to: "/viec-cua-toi?loai=dk" },
    { l: "Push NCC hôm nay", c: push, loi: false, dong: [["Thứ 2 / thứ 4", push]], to: "/viec-cua-toi?loai=push" },
    { l: "Quá ngày DK — ngày mới", c: qdk, loi: qdk > 0, dong: [["Đã thành lỗi 004", qdk]], to: "/viec-cua-toi?loai=qdk" },
    { l: "Duyệt yêu cầu hủy / đổi mã", c: k("yeu_cau")?.count ?? 0, loi: (k("yeu_cau")?.loi ?? 0) > 0,
      dong: [["Hủy dòng / PO", ycRows.filter((y) => y.loai !== "DOI_MA").length], ["Đổi mã tương đương", ycRows.filter((y) => y.loai === "DOI_MA").length]], to: "/yeu-cau" },
    { l: "PO chờ tôi duyệt", c: k("duyet")?.count ?? 0, loi: (k("duyet")?.loi ?? 0) > 0, dong: [["Duyệt mua", k("duyet")?.count ?? 0]], to: "/eo?chip=cho_toi_duyet" },
    // viec khac theo vai tro (nhap AMIS, EO nhap, tai khoan cho duyet, cau hinh, CEO...)
    ...it.filter((x) => !["vi_pham", "theo_doi", "yeu_cau", "duyet", "amis_khong_eo"].includes(x.key))
      .map((x) => ({ l: x.label, c: x.count, loi: (x.loi ?? 0) > 0, dong: ((x.chi_tiet ?? []) as any[]).map((c) => [c.label, c.count] as [string, number]), to: x.to })),
  ];
  // ---- bang dieu khien
  const rows = ds.data?.rows ?? [];
  const dat = rows.reduce((s, r) => s + (r.tong_sl ?? 0), 0), ve = rows.reduce((s, r) => s + (r.sl_ve ?? 0), 0);
  const ton = rows.filter((r) => TON(r.moc_po));
  const ls = loi.data?.loi ?? [];
  const cho = ls.filter((l) => ["CHO", "QUA_HAN"].includes(l.tt));
  const gdC: Record<string, number> = {}, gdL: Record<string, number> = {};
  for (const r of ton) gdC[r.moc_po] = (gdC[r.moc_po] ?? 0) + 1;
  for (const l of cho) gdL[l.gd] = (gdL[l.gd] ?? 0) + 1;
  const pct = dat ? Math.round((ve / dat) * 100) : 0;
  const cot = (xh.data?.[ky] ?? []).map((x) => ({ l: x.l, v: [x.n] }));
  return (
    <div className="gd-p">
      <div className="sec">Việc cần xử lý của bạn <span className="badge b-err">{viec.data?.tong ?? 0}</span></div>
      <div className="g4" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))" }}>
        {the.map((v) => <TheViec key={v.l} l={v.l} c={v.c} cam={!v.loi} dong={v.dong.map(([a, b]) => [a, soVN(b)])} onClick={() => nav(v.to)} />)}
      </div>
      <div className="sec">Bảng điều khiển</div>
      <div className="g4">
        <Kpi l="Tỷ lệ đáp ứng" v={`${pct}%`} s={`về ${soVN(ve)} / đặt ${soVN(dat)}`} cls="ok" />
        <Kpi l="PO tồn" v={dem.data?.con_ton ?? ton.length} s={`${dem.data?.po_ceo ?? 0} PO cấp CEO`} onClick={() => nav("/eo")} />
        <Kpi l="LK tồn" v={dem.data?.lk_ton ?? 0} s="dòng chưa về đủ" onClick={() => nav("/don-hang")} />
        <Kpi l="Lỗi chờ giải trình" v={cho.length} s={`${ls.filter((l) => l.tt === "QUA_HAN").length} sắp hết hạn`} cls="red" onClick={() => nav("/loi-po?tt=CHO")} />
      </div>
      <div style={{ height: 16 }} />
      <DaiLuong tieuDe="PO tồn theo giai đoạn" defs={GD8} dem={gdC} loi={gdL} onChon={(m) => nav(m ? `/eo?moc=${m}` : "/eo")} donVi="PO" />
      <div className="g2" style={{ marginTop: 16 }}>
        <div className="card"><h3>Xu hướng EO 12 {ky === "tuan" ? "tuần" : "tháng"}<span className="sp" />
          <span className="seg"><button className={ky === "tuan" ? "on" : ""} onClick={() => setKy("tuan")}>Tuần</button><button className={ky === "thang" ? "on" : ""} onClick={() => setKy("thang")}>Tháng</button></span></h3>
          <BieuDoCot rows={cot} series={[{ c: "#0071e3", n: "EO tạo mới" }]} /></div>
        <div className="card"><h3>Lỗi theo bên (từ 20/11/2026)</h3>
          <Thanh tong={ls.length || 1} ds={[{ l: "Nội bộ", v: ls.filter((l) => l.ben === "NOI_BO").length, c: "#ff3b30" }, { l: "Đối tác (NCC)", v: ls.filter((l) => l.ben === "NCC").length, c: "#ff9500" },
            { l: "Đã giải trình", v: ls.filter((l) => l.tt === "DA_GT").length, c: "#2fb350" }, { l: "Tính vi phạm", v: ls.filter((l) => l.tt === "VI_PHAM").length, c: "#af52de" }]} />
          <div className="note blue" style={{ marginTop: 14 }}>Lỗi có mốc trước 20/11/2026 không tính (ngày đào tạo).</div></div>
      </div>
      <div style={{ marginTop: 16 }}><button className="lnk" onClick={() => setChiTiet((v) => !v)}>{chiTiet ? "▴ Thu gọn" : "▾ Xem bảng điều khiển chi tiết"}</button></div>
      {chiTiet && <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 10 }}><QuanLyPanel /><XuHuongEo /></div>}
    </div>
  );
}
