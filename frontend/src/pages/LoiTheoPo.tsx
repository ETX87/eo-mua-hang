import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { Spinner } from "../components/ui";
import { ThanhViec } from "../components/ThanhViec";
import { BangDemo, type CotBang } from "../gd/Bang";
import { BadgeGd, DaiLuong, Kpi, MaLoi } from "../gd/Khoi";
import { cotLoi, type DongLoi } from "../gd/CotLoi";
import { useThanhTren, useToast } from "../gd/ThanhTren";
import { NganBoLoc, BO_LOC_TRONG, type GtBoLoc } from "../gd/BoLoc";
import { tachDs } from "../components/ChonNhieu";
import { GiaiTrinhChiTiet } from "../components/SoGiaiTrinh";
import { GiaiTrinhDongModal } from "./theodoi/GiaiTrinhPo";
import { NhacNhoModal } from "./ViPham";
import { TamDongPo, tenGd } from "./eo/TamDongPo";
import { THU_TU_GD, type Data } from "../lib/loiPo";

/**
 * LOI THEO PO - v0.180 DUNG man loiScr cua demo (dot 4 "giong 100% demo"), 10 menu phu (URL nhu cu): Theo PO · Theo giai doan (?xem=gd) · Theo linh kien
 * (?xem=lk) · Theo ma loi (?xem=ma) · Theo ai loi (?xem=ai) · Loi doi tac / noi bo (?ben=) · Can giai trinh / Sap het han GT / Tinh vi pham (?tt=).
 * Khoi: 4 o so (PO co loi, LK co loi, loi doi tac, loi noi bo) · (dai giai doan) · (the ma loi) · bang Excel dung chung (gom theo PO / LK / ma / ai hoac tung loi).
 * Can GT / sap het han: tick loi -> thanh viec "Giai trinh" (1 noi dung chung theo dong LK) / nhac. Bam = trang PO tab Loi / tam don dat.
 * ≡ BO LOC: NCC, ai loi, trang thai. Du lieu GET /api/loi-po (chi loi tinh tu 20/11/2026).
 */
const GD8 = THU_TU_GD.filter((k) => /^G\d$/.test(k)).map((k) => ({ k, l: tenGd(k) }));
const TT_LOI: Record<string, string> = { CHO: "CHO", QUA_HAN: "QUA_HAN", VI_PHAM: "VI_PHAM", DA_GT: "DA_GT", KHAC_PHUC: "TU" };

export default function LoiTheoPo() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ["loi-po"], queryFn: () => api.get<Data>("/loi-po") });
  const [sp, setSp] = useSearchParams();
  const xem = sp.get("xem") ?? "", ben = sp.get("ben") ?? "", tt = sp.get("tt") ?? "";
  const man = tt === "CHO" ? "cho" : tt === "QUA_HAN" ? "qh" : tt === "VI_PHAM" ? "vp" : ben ? "ben" : xem === "gd" ? "gd" : xem === "lk" ? "lk" : xem === "ma" ? "ma" : xem === "ai" ? "ai" : "po";
  const coDai = man === "gd" || man === "cho", coChip = man === "ben", coChon = man === "cho" || man === "qh";
  const [moc, setMoc] = useState<string | null>(tachDs(sp.get("gd"))[0] ?? null);
  const chip = sp.get("ma") ?? "";
  const datChip = (v: string) => setSp((s) => { const n = new URLSearchParams(s); if (v) n.set("ma", v); else n.delete("ma"); return n; }, { replace: true });
  const [bl, setBl] = useState<GtBoLoc>(BO_LOC_TRONG);
  const [moBl, setMoBl] = useState(false);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [gtv, setGtv] = useState<number | null>(null);
  const [tam, setTam] = useState<{ e: number; i: number } | null>(null);
  const [gt, setGt] = useState<DongLoi[] | null>(null);
  const [nhac, setNhac] = useState<number[] | null>(null);
  useThanhTren({ boLoc: () => setMoBl(true) }, []);

  const d = q.data;
  const dongBy = useMemo(() => new Map((d?.dong ?? []).map((x) => [x.i, x])), [d]);
  const tatCa: DongLoi[] = useMemo(() => (d?.loi ?? []).map((l) => {
    const x = dongBy.get(l.i);
    return { id: l.id, e: l.e, i: l.i, po: x?.po ?? "", lk: x?.lk ?? "", lkTen: x?.ten_lk ?? "", kho: x?.kho ?? "", ma: l.ma, ten: l.ten, ben: l.ben, gd: l.gd, ai: l.ai.replace(/^NCC · /, ""),
      tt: TT_LOI[l.tt] ?? l.tt, luc: l.ngay, han: l.han_gt ?? null, gtId: l.gt_id ?? null, nd: l.gt_nd ?? null };
  }), [d, dongBy]);
  // loc theo menu phu + bo loc khac (≡) + ?ai= tu bang "Theo ai loi"
  const fAi = tachDs(sp.get("ai"));
  const theoMan = tatCa.filter((l) => (!ben || l.ben === ben) && (!tt || l.tt === TT_LOI[tt]) && (!fAi.length || fAi.includes(l.ai))
    && (!bl.chon.ncc?.length || bl.chon.ncc.includes(dongBy.get(l.i)?.ncc ?? "")) && (!bl.chon.ai?.length || bl.chon.ai.includes(l.ai))
    && (!bl.chon.tt?.length || bl.chon.tt.includes(TEN[l.tt] ?? l.tt)));
  const gdP: Record<string, number> = {};
  { const m: Record<string, Set<number>> = {}; for (const l of theoMan) (m[l.gd] ??= new Set()).add(l.e); for (const k in m) gdP[k] = m[k].size; }
  let rows = moc ? theoMan.filter((l) => l.gd === moc) : theoMan;
  if (chip) rows = rows.filter((l) => l.ma === chip);
  const ncc = rows.filter((l) => l.ben === "NCC").length;
  const moGt = (id: number) => setGtv(id);

  const top = <>
    <div className="g4">
      <Kpi l="PO có lỗi" v={new Set(rows.map((l) => l.e)).size} />
      <Kpi l="LK có lỗi" v={new Set(rows.map((l) => l.i)).size} s="từ 20/11/2026" />
      <Kpi l="Lỗi đối tác" v={ncc} s="lần" cls="cam" />
      <Kpi l="Lỗi nội bộ" v={rows.length - ncc} s="lần" cls="red" />
    </div>
    <div style={{ height: 16 }} />
    {coDai && <DaiLuong tieuDe="PO có lỗi theo giai đoạn phát sinh" defs={GD8} dem={gdP} chon={moc} onChon={setMoc} donVi="PO" />}
    {coChip && (() => { const m: Record<string, number> = {}; const ten: Record<string, string> = {};
      for (const l of tatCa.filter((x) => x.ben === ben)) { m[l.ma] = (m[l.ma] ?? 0) + 1; ten[l.ma] = l.ten; }
      return <div className="card" style={{ padding: "14px 16px" }}><div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        <b style={{ fontSize: 13, marginRight: 6 }}>Mã lỗi</b>
        {Object.entries(m).sort().map(([k, n]) => <button key={k} className={`btn sm${chip === k ? " pri" : ""}`} onClick={() => datChip(chip === k ? "" : k)}>{k.slice(6)} · {ten[k]}{" "}
          <span className={`n${chip === k ? "" : " cam"}`} style={chip === k ? { color: "var(--brand-ink)", fontWeight: 700 } : undefined}>{n}</span></button>)}
        {chip && <button className="lnk" onClick={() => datChip("")}>Bỏ lọc ×</button>}
      </div></div>; })()}
  </>;

  let bang: React.ReactNode;
  if (man === "po" || man === "gd") {
    const g = new Map<number, any>();
    for (const l of rows) {
      const ds = (d?.dong ?? []).filter((x) => x.e === l.e);
      const x = g.get(l.e) ?? { id: l.e, po: l.po, td: d?.td_eo?.[String(l.e)] ?? "", ncc: [...new Set(ds.map((y) => y.ncc).filter(Boolean))].join(", "),
        gd: ds.map((y) => y.gd).filter(Boolean).sort((a, b) => THU_TU_GD.indexOf(a) - THU_TU_GD.indexOf(b))[0] ?? "", n: 0, cho: 0, ma: new Set<string>(), ben: new Set<string>(), han: "" };
      x.n++; x.ma.add(l.ma); x.ben.add(l.ben === "NCC" ? "Đối tác" : "Nội bộ");
      if (["CHO", "QUA_HAN"].includes(l.tt)) { x.cho++; if (l.han && (!x.han || l.han < x.han)) x.han = l.han; }
      g.set(l.e, x);
    }
    const gr = [...g.values()].map((x) => ({ ...x, ma: [...x.ma], ben: [...x.ben] }));
    const cot: CotBang<any>[] = [
      { k: "po", l: "PO", t: "text", r: (r) => <span className="lk mono">{r.po}</span>, m: "title" },
      { k: "td", l: "Tiêu đề", t: "text", m: "sub" },
      { k: "ncc", l: "NCC", t: "set", m: "sub" },
      { k: "gd", l: "Giai đoạn PO", t: "set", r: (r) => (r.gd ? <BadgeGd k={r.gd} l={tenGd(r.gd)} /> : "—"), m: "badge" },
      { k: "ma", l: "Lỗi gì", t: "set", r: (r) => r.ma.map((m: string) => <MaLoi key={m} ma={m} ncc={["ER.MH-101", "ER.MH-102", "ER.MH-103"].includes(m)} />), m: "badge" },
      { k: "ben", l: "Bên", t: "set", r: (r) => r.ben.join(", "), m: "meta" },
      { k: "n", l: "Số lần", t: "num", al: "r", m: "amt" },
      { k: "cho", l: "Chờ GT", t: "num", al: "r", r: (r) => (r.cho ? <b style={{ color: "var(--amber-600)" }}>{r.cho}</b> : "0"), m: "meta" },
      { k: "han", l: "Hạn GT gần nhất", t: "date", v: (r) => String(r.han ?? "").slice(0, 10), m: "meta" },
    ];
    bang = <BangDemo id="loipo" tieuDe="PO có lỗi" cot={cot} dong={gr} trong="Không có PO khớp bộ lọc." tenFile="loi_theo_po"
      bam={(r, rs) => { sessionStorage.setItem("po-ds", JSON.stringify(rs.map((x) => x.id))); nav(`/eo/${r.id}?tab=loi`); }} />;
  } else if (man === "lk" || man === "ma" || man === "ai") {
    const kf = man === "ma" ? (l: DongLoi) => l.ma : man === "ai" ? (l: DongLoi) => l.ai : (l: DongLoi) => l.lk;
    const g = new Map<string, any>();
    for (const l of rows) {
      const k = kf(l);
      const x = g.get(k) ?? { k, ten: man === "ma" ? l.ten : man === "lk" ? l.lkTen : l.ben === "NCC" ? "Nhà cung cấp" : "Nội bộ", ben: l.ben, n: 0, cho: 0, vp: 0, po: new Set<number>(), e: l.e, i: l.i };
      x.n++; if (["CHO", "QUA_HAN"].includes(l.tt)) x.cho++; if (l.tt === "VI_PHAM") x.vp++; x.po.add(l.e);
      g.set(k, x);
    }
    const gr = [...g.values()].map((x) => ({ ...x, po: x.po.size }));
    const cot: CotBang<any>[] = [
      { k: "k", l: man === "ma" ? "Mã lỗi" : man === "ai" ? "Ai lỗi" : "Mã LK", t: "text", m: "title",
        r: (r) => (man === "ma" ? <><MaLoi ma={r.k} ncc={r.ben === "NCC"} /> <b>{r.k}</b></> : <b>{r.k}</b>) },
      { k: "ten", l: man === "ai" ? "Bên" : "Tên", t: man === "ai" ? "set" : "text", m: "sub" },
      { k: "n", l: "Số lần", t: "num", al: "r", m: "amt" },
      { k: "cho", l: "Chờ GT", t: "num", al: "r", m: "meta" },
      { k: "vp", l: "Vi phạm", t: "num", al: "r", m: "meta" },
      { k: "po", l: "Số PO", t: "num", al: "r", m: "meta" },
    ];
    bang = <BangDemo id={`loi${man}`} tieuDe="Tổng hợp" cot={cot} dong={gr} khoa={(r) => r.k} tenFile={`loi_theo_${man}`}
      bam={(r) => (man === "lk" ? setTam({ e: r.e, i: r.i }) : man === "ma" ? nav(`/loi-po?ben=${r.ben}&ma=${encodeURIComponent(r.k)}`) : nav(`/loi-po?ai=${encodeURIComponent(r.k)}`))} />;
  } else {
    bang = <BangDemo id={`loi-${man}`} tieuDe="Danh sách lỗi" cot={cotLoi(moGt)} dong={rows} trong="Không có lỗi khớp bộ lọc." tenFile="loi"
      chon={coChon ? chon : undefined} onChon={coChon ? setChon : undefined} bam={(l) => setTam({ e: l.e, i: l.i })} />;
  }
  const daChon = rows.filter((l) => chon.has(l.id));
  const giaiTrinh = (ds: DongLoi[]) => { const c = ds.filter((l) => ["CHO", "QUA_HAN"].includes(l.tt)); if (!c.length) { toast("Không có lỗi chờ giải trình"); return; } setGt(c); };
  const dongGt = (ds: DongLoi[]) => [...new Map(ds.map((l) => [l.i, { item_id: l.i, eo_id: l.e, ma_po: l.po, part_code: l.lk, part_name: l.lkTen }])).values()];

  if (q.isLoading || !d) return <Spinner />;
  return (
    <div className="gd-p">
      {top}{bang}
      {coChon && (daChon.length ? (
        <ThanhViec buoc={`Đã chọn ${daChon.length}`} buocXanh vaiTro="Lỗi / việc" moTa="Thao tác áp cho mọi mục đã chọn" chinh={{ label: "Giải trình ›", onClick: () => giaiTrinh(daChon) }}
          phu={[{ label: "Nhắc người chịu lỗi", onClick: () => setNhac(daChon.map((l) => l.id)) }, { label: "Bỏ chọn", onClick: () => setChon(new Set()) }]} />
      ) : (
        <ThanhViec buoc="Giải trình" vaiTro="Người bị lỗi" moTa="Tick nhiều lỗi → 1 nội dung giải trình chung (trừ lỗi chậm duyệt)"
          chinh={{ label: "Giải trình ›", onClick: () => giaiTrinh(rows) }} phu={[{ label: "Nhắc người chịu lỗi", onClick: () => setNhac(rows.filter((l) => ["CHO", "QUA_HAN"].includes(l.tt)).map((l) => l.id)) }]} />
      ))}
      {moBl && <NganBoLoc gt={bl} onClose={() => setMoBl(false)} onApDung={(g) => { setBl(g); setMoBl(false); }}
        nhom={[["ncc", "Nhà cung cấp", [...new Set((d.dong ?? []).map((x) => x.ncc).filter(Boolean))].sort()], ["ai", "Ai lỗi", [...new Set(tatCa.map((l) => l.ai))].sort()],
          ["tt", "Trạng thái", Object.values(TEN)]]} />}
      {gtv != null && <GiaiTrinhChiTiet id={gtv} onClose={() => setGtv(null)} />}
      {tam && <TamDongPo eoId={tam.e} itemId={tam.i} onClose={() => { setTam(null); qc.invalidateQueries({ queryKey: ["loi-po"] }); }} />}
      {gt && <GiaiTrinhDongModal dongs={dongGt(gt)} onClose={() => setGt(null)} onSaved={() => { setGt(null); setChon(new Set()); qc.invalidateQueries(); }} />}
      {nhac && <NhacNhoModal ids={nhac} ten={`${nhac.length} lỗi`} onClose={() => setNhac(null)} onSaved={(m) => { setNhac(null); setChon(new Set()); toast(m); }} />}
    </div>
  );
}
const TEN: Record<string, string> = { CHO: "Chờ giải trình", QUA_HAN: "Sắp hết hạn GT", VI_PHAM: "Tính vi phạm", DA_GT: "Đã giải trình", TU: "Tự khắc phục" };
