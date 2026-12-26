import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Spinner } from "../../components/ui";
import { BangDemo, soVN, type CotBang } from "../../gd/Bang";
import { BieuDoCot, Kpi } from "../../gd/Khoi";
import { taiSoDonHang } from "../../lib/sdhCache";
import { tenGd } from "../eo/TamDongPo";
import BaoCaoGiaiDoan from "./BaoCaoGiaiDoan";
import ReportTuan from "./ReportTuan";
import ReportLuyKe from "./ReportLuyKe";
import DapUngDoiTac from "./DapUngDoiTac";

/**
 * BAO CAO DAT LK - v0.181 DUNG 3 man "bc-gd / bc-tuan / bc-lk" cua demo (dot 5 "giong 100% demo"), menu Tong quan › Bao cao dat LK (?bc=).
 *  Giai doan don hang: 4 o so + bang dong LK theo 8 giai doan (so PO, so dong, SL dat, tre han giai doan, TB gio LV) - /so-don-hang.
 *  Tien do tuan (KH KRF): cot ke hoach vs thuc ve theo tuan + bang theo tuan - /reports/tien-do-tuan (gom theo tuan).
 *  Luy ke nam: cot EO luy ke + bang theo thang (EO, dong LK, tien DK, luy ke) - /reports/luy-ke-thang.
 * Moi bao cao co "▾ Xem chi tiet" = bao cao day du ban cu (tung dong / tung EO, bo loc, xuat Excel).
 */
const MO = ["Hàng chưa về", "Chưa đủ hàng", "Chưa ban hành"];
const tien = (n: number) => soVN(n) + " đ";
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export default function BaoCaoDemo({ bc }: { bc: string }) {
  const [chiTiet, setChiTiet] = useState(false);
  const xo = (cu: React.ReactNode) => <>
    <div style={{ marginTop: 16 }}><button className="lnk" onClick={() => setChiTiet((v) => !v)}>{chiTiet ? "▴ Thu gọn" : "▾ Xem chi tiết (báo cáo đầy đủ)"}</button></div>
    {chiTiet && <div style={{ marginTop: 10 }}>{cu}</div>}
  </>;
  return <div className="gd-p">
    {bc === "dap-ung" ? <DapUngDoiTac /> : bc === "tien-do-tuan" ? <><Tuan />{xo(<ReportTuan nhung />)}</> : bc === "luy-ke-nam" ? <><LuyKe />{xo(<ReportLuyKe nhung />)}</> : <><GiaiDoan />{xo(<BaoCaoGiaiDoan nhung />)}</>}
  </div>;
}

function GiaiDoan() {
  const q = useQuery({ queryKey: ["so-don-hang"], queryFn: taiSoDonHang });
  if (q.isLoading) return <Spinner />;
  const all = (q.data?.rows ?? []) as any[];
  const rows = ["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8"].map((k) => {
    const ds = all.filter((r) => r.gd_hien_tai === k);
    const gio = ds.map((r) => r.gd_gio).filter((x) => x != null) as number[];
    return { k, l: tenGd(k), dong: ds.length, po: new Set(ds.map((r) => r.eo_id)).size, dat: ds.reduce((s, r) => s + (r.so_luong_dat ?? 0), 0),
      tre: ds.filter((r) => r.gd_tre).length, tb: gio.length ? Math.round(gio.reduce((s, x) => s + x, 0) / gio.length) : 0 };
  });
  type R = (typeof rows)[number];
  const cot: CotBang<R>[] = [
    { k: "k", l: "Giai đoạn", t: "set", r: (r) => <><b>{r.k}</b> · {r.l}</>, m: "title" },
    { k: "po", l: "Số PO", t: "num", al: "r", m: "meta" }, { k: "dong", l: "Số dòng", t: "num", al: "r", m: "amt" }, { k: "dat", l: "SL đặt", t: "num", al: "r", m: "meta" },
    { k: "tre", l: "Trễ hạn GĐ", t: "num", al: "r", r: (r) => (r.tre ? <b style={{ color: "var(--coral-600)" }}>{r.tre}</b> : "0"), m: "meta" },
    { k: "tb", l: "TB giờ LV", t: "num", al: "r", r: (r) => `${r.tb}h` },
  ];
  return <>
    <div className="g4">
      <Kpi l="Dòng đang mở" v={all.filter((r) => MO.includes(r.trang_thai_don_hang)).length} />
      <Kpi l="Trễ hạn giai đoạn" v={rows.reduce((s, r) => s + r.tre, 0)} cls="red" />
      <Kpi l="TB giờ LV / giai đoạn" v={`${Math.round(rows.reduce((s, r) => s + r.tb, 0) / 8)}h`} />
      <Kpi l="Đã đủ hàng" v={all.filter((r) => r.gd_hien_tai === "XONG").length} s="dòng" cls="ok" />
    </div>
    <BangDemo id="bcgd" tieuDe="Dòng LK theo giai đoạn" cot={cot} dong={rows} khoa={(r) => r.k} />
  </>;
}

function Tuan() {
  const q = useQuery({ queryKey: ["rep-tuan", "", ""], queryFn: () => api.get<any>("/reports/tien-do-tuan?") });
  if (q.isLoading) return <Spinner />;
  const m = new Map<string, { w: string; kh: number; tt: number }>();
  for (const r of (q.data?.rows ?? []) as any[]) {
    const so = String(r.tuan ?? "").match(/W(\d+)/)?.[1];
    const w = so ? `Tuần ${Number(so)}` : String(r.tuan ?? "—");
    const x = m.get(w) ?? { w, kh: 0, tt: 0 }; x.kh += r.sl_ke_hoach_tuan ?? 0; x.tt += r.sl_ve_amis_theo_moc ?? 0; m.set(w, x);
  }
  const rows = [...m.values()].sort((a, b) => a.w.localeCompare(b.w, "vi", { numeric: true })).slice(-10).map((x) => ({ ...x, tl: pct(x.tt, x.kh) }));
  type R = (typeof rows)[number];
  const cot: CotBang<R>[] = [
    { k: "w", l: "Tuần", t: "text", m: "title" }, { k: "kh", l: "SL kế hoạch", t: "num", al: "r", m: "meta" }, { k: "tt", l: "SL thực về", t: "num", al: "r", m: "meta" },
    { k: "tl", l: "Tỷ lệ", t: "num", al: "r", r: (r) => <b style={{ color: r.tl < 80 ? "var(--coral-600)" : "var(--teal-600)" }}>{r.tl}%</b>, m: "amt" },
  ];
  return <>
    <div className="card"><h3>Kế hoạch vs thực về</h3>
      <BieuDoCot rows={rows.map((r) => ({ l: r.w.replace("Tuần ", "T"), v: [r.kh, r.tt] }))} series={[{ c: "#9fc9f5", n: "Kế hoạch" }, { c: "#ff9500", n: "Thực về" }]} /></div>
    <BangDemo id="bctu" tieuDe="Theo tuần" cot={cot} dong={rows} khoa={(r) => r.w} />
  </>;
}

function LuyKe() {
  const nam = new Date(Date.now() + 7 * 3600_000).getUTCFullYear();
  const q = useQuery({ queryKey: ["rep-luy-ke-thang", nam], queryFn: () => api.get<{ nam: number; rows: { thang: number; eo: number; dong: number; tien: number }[] }>(`/reports/luy-ke-thang?nam=${nam}`) });
  if (q.isLoading) return <Spinner />;
  let lk = 0;
  const rows = (q.data?.rows ?? []).map((r) => { lk += r.eo; return { t: `Tháng ${r.thang}`, eo: r.eo, dong: r.dong, tien: r.tien, lk }; });
  type R = (typeof rows)[number];
  const cot: CotBang<R>[] = [
    { k: "t", l: "Tháng", t: "text", m: "title" }, { k: "eo", l: "EO", t: "num", al: "r", m: "meta" }, { k: "dong", l: "Dòng LK", t: "num", al: "r", m: "meta" },
    { k: "tien", l: "Tiền DK", t: "num", al: "r", r: (r) => tien(r.tien), m: "amt" }, { k: "lk", l: "EO lũy kế", t: "num", al: "r", m: "meta" },
  ];
  return <>
    <div className="card"><h3>EO lũy kế {q.data?.nam ?? nam}</h3><BieuDoCot rows={rows.map((r) => ({ l: r.t.replace("Tháng ", "T"), v: [r.lk] }))} series={[{ c: "#0071e3", n: "EO lũy kế" }]} /></div>
    <BangDemo id="bclk" tieuDe="Theo tháng" cot={cot} dong={rows} khoa={(r) => r.t} />
  </>;
}
