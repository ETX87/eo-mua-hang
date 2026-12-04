import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { Spinner } from "../components/ui";
import { BangDemo, type CotBang } from "../gd/Bang";
import { BieuDoCot, DaiLuong, Kpi, Thanh } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { cotDsPo } from "./eo/DsPo";
import { tenGd } from "./eo/TamDongPo";
import { NhacNhoModal } from "./ViPham";
import DieuHanhCu from "./DieuHanh";

/**
 * DIEU HANH - v0.181 DUNG man "dh" cua demo (dot 5 "giong 100% demo"): 8 tab chu tren thanh tren (?tab=):
 *  Ket luan & suc khoe (3 the ket luan, 4 o suc khoe, luong giai doan PO ton) · Trach nhiem NCC / noi bo (theo giai doan) · Diem nong · Theo PO ·
 *  Theo nguoi (+ nhac) · Theo NCC · Nguyen nhan & xu huong (thanh ngang + cot 8 tuan) · Duyet dang treo.
 * Bang dieu hanh chi tiet ban cu (pham vi nguoi / NCC / kho, muc DO / VANG, xuat Excel) mo tu ≡ BO LOC (?cu=1).
 * Du lieu: /loi-po (loi tinh tu 20/11/2026), /eo (moi PO), /dieu-hanh (dong dang mo: qua ngay DK, im lang), /loi-po/xu-huong.
 */
const TAB: [string, string][] = [["tong", "Kết luận & sức khoẻ"], ["bang", "Trách nhiệm NCC / nội bộ"], ["nong", "Điểm nóng"], ["po", "Theo PO"], ["nguoi", "Theo người"], ["ncc", "Theo NCC"],
  ["nn", "Nguyên nhân & xu hướng"], ["duyet", "Duyệt đang treo"]];
const GD8 = ["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8"].map((k) => ({ k, l: tenGd(k) }));
const TON = (m: string) => !["XONG", "TU_CHOI", "DA_HUY"].includes(m);
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
// v0.191: an ca cac cot them cho Don PO (v0.184 / v0.191) - Dieu hanh giu gon nhu demo
const AN_PO = ["loai", "pb", "malk", "vp", "ncc_loi", "nb_loi", "thuc", "im", "tao", "bh", "nguoiDuyet", "maEo", "ma3tdo", "khoPo", "crm", "idDat", "gcPo", "veCuoi", "slKh", "chuaKh", "veKh"];

export default function DieuHanhDemo() {
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const toast = useToast();
  const cu = sp.get("cu") === "1";
  const tab = TAB.some(([k]) => k === sp.get("tab")) ? sp.get("tab")! : "tong";
  const [moBl, setMoBl] = useState(false);
  const [nhac, setNhac] = useState<{ ids: number[]; ten: string } | null>(null);
  const loi = useQuery({ queryKey: ["loi-po"], queryFn: () => api.get<{ loi: any[] }>("/loi-po"), enabled: !cu });
  const ds = useQuery({ queryKey: ["eo-list", "limit=5000&ceo=1"], queryFn: () => api.get<{ rows: any[] }>("/eo?limit=5000&ceo=1"), enabled: !cu });
  const dh = useQuery({ queryKey: ["dieu-hanh"], queryFn: () => api.get<{ dong: any[] }>("/dieu-hanh"), enabled: !cu && tab === "tong" });
  const xh = useQuery({ queryKey: ["loi-xu-huong"], queryFn: () => api.get<{ tuan: { l: string; nb: number; ncc: number }[] }>("/loi-po/xu-huong"), enabled: !cu && tab === "nn" });
  const rows = ds.data?.rows ?? [];
  const ton = rows.filter((r) => TON(r.moc_po));
  const nong = ton.filter((r) => (r.vp?.cho ?? 0) > 1 || r.ceo_ma);
  const duyet = rows.filter((r) => ["G2", "G3"].includes(r.moc_po));
  useThanhTren({
    tabs: TAB.map(([k, l]) => ({ k, l, c: k === "nong" ? nong.length : k === "duyet" ? duyet.length : null })), tab, onTab: (k) => setSp({ tab: k }, { replace: true }),
    boLoc: () => setMoBl(true),
  }, [tab, nong.length, duyet.length]);
  if (cu) return <DieuHanhCu />;
  if (loi.isLoading || ds.isLoading) return <Spinner />;
  const ls = (loi.data?.loi ?? []).map((l) => ({ ...l, ai: String(l.ai ?? "").replace(/^NCC · /, "") }));
  const byN = (f: (l: any) => string) => {
    const m = new Map<string, { k: string; n: number; cho: number; vp: number; ncc: number; nb: number; po: Set<number>; ids: number[] }>();
    for (const l of ls) { const k = f(l); const x = m.get(k) ?? { k, n: 0, cho: 0, vp: 0, ncc: 0, nb: 0, po: new Set<number>(), ids: [] };
      x.n++; if (["CHO", "QUA_HAN"].includes(l.tt)) { x.cho++; x.ids.push(l.id); } if (l.tt === "VI_PHAM") x.vp++; l.ben === "NCC" ? x.ncc++ : x.nb++; x.po.add(l.e); m.set(k, x); }
    return [...m.values()].map((x) => ({ ...x, po: x.po.size }));
  };
  const moPo = (r: any, rs: any[]) => { sessionStorage.setItem("po-ds", JSON.stringify(rs.map((x) => x.id))); nav(`/eo/${r.id}`); };
  let noiDung: React.ReactNode = null;
  if (tab === "tong") {
    const top = byN((l) => l.ai).sort((a, b) => b.n - a.n)[0];
    const nccX = byN((l) => (l.ben === "NCC" ? l.ai : "")).filter((x) => x.k).sort((a, b) => b.n - a.n)[0];
    const gdC: Record<string, number> = {};
    for (const r of ton) gdC[r.moc_po] = (gdC[r.moc_po] ?? 0) + 1;
    const dong = dh.data?.dong ?? [];
    noiDung = <>
      <div className="sec">Kết luận nhanh</div>
      <div className="g3">
        <div className="vc" role="button" onClick={() => setSp({ tab: "nong" })}><div className="h">🔥 Điểm nóng<b>{nong.length}</b></div><div className="r"><span>PO có ≥ 2 lỗi chờ hoặc cấp CEO</span></div></div>
        <div className="vc" role="button" onClick={() => setSp({ tab: "nguoi" })}><div className="h">👤 Bị nhắc nhiều nhất<b>{top?.n ?? 0}</b></div><div className="r"><span>{top?.k ?? "—"}</span><span>{top?.cho ?? 0} lỗi đang chờ</span></div></div>
        <div className="vc" role="button" onClick={() => setSp({ tab: "ncc" })}><div className="h">🏭 NCC chậm nhất<b className="cam">{nccX?.n ?? 0}</b></div><div className="r"><span>{nccX?.k ?? "—"}</span><span>lỗi đối tác</span></div></div>
      </div>
      <div className="sec">Sức khoẻ hệ thống</div>
      <div className="g4">
        <Kpi l="PO đúng hạn" v={`${pct(ton.filter((r) => !r.vp?.cho).length, ton.length)}%`} s="PO tồn không có lỗi chờ" cls="ok" />
        <Kpi l="Quá ngày DK" v={dong.filter((d) => d.tt === "QUA_HAN_NDK").length} s="dòng LK" cls="red" />
        <Kpi l="Im lặng ≥ 7 ngày" v={dong.filter((d) => (d.im_lang ?? 0) >= 7).length} s="dòng không ai tác động" cls="cam" />
        <Kpi l="Duyệt đang treo" v={duyet.length} s="PO chờ thẩm định / duyệt" />
      </div>
      <div style={{ height: 16 }} />
      <DaiLuong tieuDe="Luồng giai đoạn PO tồn" defs={GD8} dem={gdC} onChon={(m) => nav(m ? `/eo?moc=${m}` : "/eo")} donVi="PO" />
    </>;
  } else if (tab === "bang") {
    const r8 = GD8.map((g) => { const x = ls.filter((l) => l.gd === g.k); return { k: g.k, l: g.l, ncc: x.filter((l) => l.ben === "NCC").length, nb: x.filter((l) => l.ben !== "NCC").length,
      cho: x.filter((l) => ["CHO", "QUA_HAN"].includes(l.tt)).length }; });
    const cot: CotBang<(typeof r8)[number]>[] = [
      { k: "k", l: "Giai đoạn", t: "set", r: (r) => <><b>{r.k}</b> · {r.l}</>, m: "title" },
      { k: "ncc", l: "Lỗi NCC", t: "num", al: "r", m: "meta" }, { k: "nb", l: "Lỗi nội bộ", t: "num", al: "r", m: "meta" }, { k: "cho", l: "Chờ GT", t: "num", al: "r", m: "meta" },
      { k: "bar", l: "Tỷ lệ nội bộ", v: (r) => pct(r.nb, r.nb + r.ncc), r: (r) => <><span className="tr" style={{ display: "inline-flex", width: 140, height: 8, borderRadius: 99, background: "#f0f0f3", overflow: "hidden" }}>
        <i style={{ width: `${pct(r.nb, r.nb + r.ncc)}%`, background: "#ff3b30" }} /><i style={{ width: `${pct(r.ncc, r.nb + r.ncc)}%`, background: "#ff9500" }} /></span> <b className="tnum">{pct(r.nb, r.nb + r.ncc)}%</b></> },
    ];
    noiDung = <BangDemo id="dhb" tieuDe="Trách nhiệm theo giai đoạn" cot={cot} dong={r8} khoa={(r) => r.k} bam={(r) => nav(`/loi-po?xem=gd&gd=${r.k}`)} />;
  } else if (tab === "nguoi" || tab === "ncc") {
    const r = byN((l) => (tab === "ncc" ? (l.ben === "NCC" ? l.ai : "(nội bộ)") : l.ben !== "NCC" ? l.ai : "(NCC)")).filter((x) => !x.k.startsWith("("));
    const cot: CotBang<(typeof r)[number]>[] = [
      { k: "k", l: tab === "ncc" ? "Nhà cung cấp" : "Người", t: "text", m: "title" }, { k: "n", l: "Số lỗi", t: "num", al: "r", m: "amt" },
      { k: "cho", l: "Đang chờ GT", t: "num", al: "r", m: "meta" }, { k: "vp", l: "Vi phạm", t: "num", al: "r", m: "meta" }, { k: "po", l: "Số PO", t: "num", al: "r", m: "meta" },
      ...(tab === "nguoi" ? [{ k: "act", l: "", r: (x: (typeof r)[number]) => <button className="btn sm" onClick={(e) => { e.stopPropagation(); if (x.ids.length) setNhac({ ids: x.ids, ten: x.k }); else toast("Không có lỗi đang chờ để nhắc"); }}>🔔 Nhắc</button> }] : []),
    ];
    noiDung = <BangDemo id={`dh${tab}`} tieuDe={tab === "ncc" ? "Theo NCC" : "Theo người"} cot={cot} dong={r} khoa={(x) => x.k} bam={(x) => nav(`/loi-po?ai=${encodeURIComponent(x.k)}`)} />;
  } else if (tab === "nn") {
    const m = new Map<string, number>(); for (const l of ls) m.set(l.ten, (m.get(l.ten) ?? 0) + 1);
    const ar = [...m.entries()].sort((a, b) => b[1] - a[1]);
    noiDung = <div className="g2">
      <div className="card"><h3>Nguyên nhân hàng đầu</h3><Thanh tong={ar[0]?.[1] ?? 1} ds={ar.map(([a, b]) => ({ l: a, v: b, c: "#0071e3" }))} /></div>
      <div className="card"><h3>Xu hướng lỗi 8 tuần</h3><BieuDoCot rows={(xh.data?.tuan ?? []).map((x) => ({ l: x.l, v: [x.nb, x.ncc] }))} series={[{ c: "#ff3b30", n: "Nội bộ" }, { c: "#ff9500", n: "Đối tác" }]} /></div>
    </div>;
  } else {
    const r = tab === "duyet" ? duyet : tab === "nong" ? nong : ton;
    noiDung = <BangDemo id={`dh${tab}`} tieuDe={tab === "duyet" ? "Duyệt đang treo" : tab === "nong" ? "Điểm nóng" : "Theo PO"} cot={cotDsPo()} dong={r} anMacDinh={AN_PO} bam={moPo} tenFile={`dieu_hanh_${tab}`} />;
  }
  return (
    <div className="gd-p">
      {noiDung}
      {moBl && <TamTruot tieuDe="Bộ lọc khác" onClose={() => setMoBl(false)} nutOk="Mở bảng điều hành chi tiết ›" onOk={() => { setMoBl(false); setSp({ tab, cu: "1" }); }}>
        <div className="note blue">Bảng điều hành chi tiết: lọc theo người / NCC / kho, mức ĐỎ / VÀNG từng dòng linh kiện, thúc NCC, im lặng, xuất Excel.</div>
      </TamTruot>}
      {nhac && <NhacNhoModal ids={nhac.ids} ten={nhac.ten} onClose={() => setNhac(null)} onSaved={(m) => { setNhac(null); toast(m); }} />}
    </div>
  );
}
