/**
 * TDH-063 BAO CAO DAP UNG THEO DOI TAC (Tổng quan › Báo cáo đặt LK) - BRD thiet-ke/dap-ung-doi-tac.html ban 6, buoc 1 - 5. CHI XEM.
 * So do backend tinh (lib/dapUng.ts): ty le = SL ve trong ky / SL ke hoach den han, tru dan theo dot hen som nhat, khong qua 100%.
 */
import { useMemo, useState } from "react";
import { BangDemo, soVN, type CotBang } from "../../gd/Bang";
import { NganBoLoc } from "../../gd/BoLoc";
import { Kpi } from "../../gd/Khoi";
import { useThanhTren } from "../../gd/ThanhTren";
import { Spinner } from "../../components/ui";
import { noiDs } from "../../components/ChonNhieu";
import { ten } from "../../lib/format";
import { ChipLoc, ChonKy, TyLe, khoangTxt, kyTxt, mauTyLe, phanTram, tenKy, useKyBaoCao, vTyLe, type DoiTacDU, type KieuKy, type NguoiChua, type SoDapUng } from "./kyBaoCao";
import { TamChua, TamThieu } from "./TamDapUng";

const KIEU: KieuKy[] = ["tuan", "thang", "quy", "khoang"];
const cong = (rs: SoDapUng[], k: "sl_kh" | "sl_ve" | "sl_ve_nay" | "con_thieu" | "sl_chua_kh" | "dong_chua_kh" | "so_lan_lui") => Math.round(rs.reduce((s, r) => s + r[k], 0) * 1000) / 1000;
type Tam = { k: "thieu"; dt?: string; ky?: string } | { k: "chua"; dt?: string; nguoi?: string | null };

export default function DapUngDoiTac() {
  const t = useKyBaoCao(KIEU, "thang");
  const [moBl, setMoBl] = useState(false);
  const [tam, setTam] = useState<Tam | null>(null);
  const d = t.q.data;
  useThanhTren({ boLoc: () => setMoBl(true), truoc: <ChonKy t={t} cho={KIEU} /> }, [t.kieu, t.ky.join(), t.tu, t.den, t.loiNgay, d]);

  const oChua = (r: SoDapUng, dt?: string) => (r.dong_chua_kh
    ? <button className="lnk" title="Xem các dòng chưa lên kế hoạch" onClick={(e) => { e.stopPropagation(); setTam({ k: "chua", dt }); }}><b>{soVN(r.sl_chua_kh)}</b> <span className="muted">· {r.dong_chua_kh} dòng</span></button> : "0");
  const cot = useMemo<CotBang<DoiTacDU>[]>(() => [
    { k: "dt", l: "Đối tác", t: "text", v: (r) => r.doi_tac, r: (r) => <><b className="lk">{r.doi_tac}</b>{r.so_lan_lui > 0 && <span className="badge b-warn" style={{ marginLeft: 6 }} title={`Các dòng trong kỳ đã lùi ngày ${r.so_lan_lui} lần`}>lùi {r.so_lan_lui}</span>}</>, m: "title" },
    { k: "po", l: "Số PO", t: "num", al: "r", v: (r) => r.so_po, m: "meta" },
    { k: "dong", l: "Dòng LK", t: "num", al: "r", v: (r) => r.so_dong },
    { k: "kh", l: "KH đến hạn", t: "num", al: "r", v: (r) => r.sl_kh, m: "meta" },
    { k: "ve", l: "Về trong kỳ", t: "num", al: "r", v: (r) => r.sl_ve, m: "meta" },
    { k: "tl", l: "Đáp ứng (%)", t: "num", al: "r", v: (r) => vTyLe(r.ty_le), x: (r) => (r.ty_le == null ? null : vTyLe(r.ty_le)), r: (r) => <TyLe x={r.ty_le} />, m: "amt" },
    { k: "nay", l: "Về đến nay", t: "num", al: "r", v: (r) => r.sl_ve_nay },
    { k: "thieu", l: "Còn thiếu", t: "num", al: "r", v: (r) => r.con_thieu, m: "meta" },
    { k: "chua", l: "Chưa lên KH", t: "num", al: "r", v: (r) => r.sl_chua_kh, r: (r) => oChua(r, r.doi_tac), m: "meta" },
    { k: "nchua", l: "Số dòng chưa lên KH", t: "num", al: "r", v: (r) => r.dong_chua_kh },
    { k: "lui", l: "Số lần lùi ngày", t: "num", al: "r", v: (r) => r.so_lan_lui },
  ], []); // eslint-disable-line react-hooks/exhaustive-deps

  const nhieuKy = !!d && d.kieu !== "khoang" && d.ky.length > 1;
  // cot ky xep cu -> moi
  const cotKy = useMemo(() => (nhieuKy ? [...d!.ky].sort((a, b) => a.localeCompare(b)) : []), [d, nhieuKy]);
  const cotSo = useMemo<CotBang<DoiTacDU>[]>(() => {
    const o = (s: SoDapUng | undefined, bam: () => void) => (s && s.sl_kh > 0
      ? <button className="lnk o-ky" title="Xem dòng còn thiếu" onClick={(e) => { e.stopPropagation(); bam(); }}><TyLe x={s.ty_le} /><span className="muted">{soVN(s.sl_ve)} / {soVN(s.sl_kh)}</span></button> : <span className="muted">—</span>);
    return [
      { k: "dt", l: "Đối tác", t: "text", v: (r) => r.doi_tac, r: (r) => <b>{r.doi_tac}</b>, m: "title" },
      ...cotKy.map((k): CotBang<DoiTacDU> => ({ k: `ky-${k}`, l: tenKy(k, d?.hom_nay), t: "num", al: "r", v: (r) => vTyLe(r.theo_ky[k]?.ty_le ?? null),
        x: (r) => (r.theo_ky[k]?.ty_le == null ? null : `${phanTram(r.theo_ky[k].ty_le)} (${r.theo_ky[k].sl_ve} / ${r.theo_ky[k].sl_kh})`), r: (r) => o(r.theo_ky[k], () => setTam({ k: "thieu", dt: r.doi_tac, ky: k })), m: "meta" })),
      { k: "tong", l: "Cộng các kỳ", t: "num", al: "r", v: (r) => vTyLe(r.ty_le), x: (r) => (r.ty_le == null ? null : `${phanTram(r.ty_le)} (${r.sl_ve} / ${r.sl_kh})`), r: (r) => o(r, () => setTam({ k: "thieu", dt: r.doi_tac })), m: "amt" },
    ];
  }, [cotKy, d]);

  const cotNg: CotBang<NguoiChua>[] = [
    { k: "ng", l: "Người đặt", t: "text", v: (r) => ten(r.nguoi_dat), r: (r) => <b className="lk">{ten(r.nguoi_dat)}</b>, m: "title" },
    { k: "po", l: "Số PO", t: "num", al: "r", v: (r) => r.so_po, m: "meta" },
    { k: "dong", l: "Số dòng", t: "num", al: "r", v: (r) => r.so_dong, m: "meta" },
    { k: "sl", l: "SL chưa lên KH", t: "num", al: "r", v: (r) => r.sl_chua, m: "amt" },
    { k: "q7", l: "Quá 7 ngày", t: "num", al: "r", v: (r) => r.qua_7_ngay, r: (r) => (r.qua_7_ngay ? <b style={{ color: "var(--coral-600)" }}>{r.qua_7_ngay}</b> : "0"), m: "meta" },
    { k: "hoi", l: "Đã hỏi, đối tác chưa báo ngày", t: "num", al: "r", v: (r) => r.da_hoi },
    { k: "chua", l: "Chưa làm", t: "num", al: "r", v: (r) => r.chua_lam, r: (r) => <b>{soVN(r.chua_lam)}</b>, m: "meta" },
  ];

  if (t.loiNgay) return <div className="note" role="alert">{t.loiNgay}.</div>;
  if (t.q.isError && !d) return <div className="note" role="alert">Không tải được báo cáo. <button className="lnk" onClick={() => t.q.refetch()}>Tải lại</button></div>;
  if (!d) return <Spinner />;
  const coKh = d.doi_tac.filter((x) => x.sl_kh > 0);
  const kem = coKh.filter((x) => x.ty_le! < 0.8).length;
  const ky = kyTxt(d);
  const dangChay = d.kieu === "khoang" ? d.den! > d.hom_nay : d.ky.some((k) => (d.ds_ky[d.kieu as "tuan"].find((x) => x.ma === k)?.den ?? "") > d.hom_nay);
  const chuaTong = d.chua.reduce((s, x) => s + x.sl_chua, 0);
  return (
    <div style={t.q.isPlaceholderData ? { opacity: 0.55 } : undefined} aria-busy={t.q.isPlaceholderData}>
      <ChipLoc t={t} />
      <div className="g4 du-kpi">
        <Kpi l="SL kế hoạch đến hạn" v={soVN(d.tong.sl_kh)} s={dangChay ? "tính đến hôm nay" : undefined} />
        <Kpi l="SL về trong kỳ" v={soVN(d.tong.sl_ve)} />
        <Kpi l="Tỷ lệ đáp ứng" v={phanTram(d.tong.ty_le)} cls={d.tong.ty_le == null ? "" : d.tong.ty_le < 0.8 ? "red" : "ok"} />
        <Kpi l="Đối tác dưới 80%" v={`${kem} / ${coKh.length}`} cls={kem ? "red" : "ok"} />
        <Kpi l="SL chưa lên KH" v={soVN(d.tong.sl_chua_kh)} s={`${d.tong.dong_chua_kh} dòng ban hành trong kỳ`} cls={d.tong.dong_chua_kh ? "cam" : ""} onClick={d.tong.dong_chua_kh ? () => setTam({ k: "chua" }) : undefined} />
      </div>
      {coKh.length > 0 && <div className="card" style={{ marginTop: 10 }}><h3>Tỷ lệ đáp ứng theo đối tác · {ky}</h3>
        <div className="bars">{coKh.map((x) => <div key={x.doi_tac} className="bar"><span title={x.doi_tac} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.doi_tac}</span>
          <span className="tr"><i style={{ width: `${x.ty_le! * 100}%`, background: mauTyLe(x.ty_le) }} /></span><span className="v" style={{ color: mauTyLe(x.ty_le) }}>{phanTram(x.ty_le)}</span></div>)}</div></div>}
      <div style={{ height: 10 }} />
      <BangDemo id="du-dt" tieuDe="Theo đối tác" cot={cot} dong={d.doi_tac} khoa={(r) => r.doi_tac} anMacDinh={["nchua", "lui"]} soDongTrang={[50, 100, 200]} tenFile={`Dap_ung_doi_tac_${d.kieu === "khoang" ? `${d.tu}_${d.den}` : d.ky.join("_").slice(0, 60)}`}
        bam={(r) => setTam({ k: "thieu", dt: r.doi_tac })} trong="Không có kế hoạch hay hàng chưa lên kế hoạch trong kỳ này."
        chanCot={(rs) => { const kh = cong(rs, "sl_kh"), ve = cong(rs, "sl_ve"); return { kh: soVN(kh), ve: soVN(ve), tl: <TyLe x={kh ? ve / kh : null} />, nay: soVN(cong(rs, "sl_ve_nay")), thieu: soVN(cong(rs, "con_thieu")), chua: `${soVN(cong(rs, "sl_chua_kh"))} · ${cong(rs, "dong_chua_kh")} dòng` }; }} />
      <div className="muted" style={{ fontSize: 12.5, margin: "6px 4px 0" }}>
        Đáp ứng = SL về trong kỳ ÷ SL kế hoạch đến hạn, hàng về trừ dần cho đợt hẹn sớm nhất. {d.kieu === "khoang" ? "SL về chốt ở ngày cuối khoảng." : "SL về của mỗi tuần chốt ở Thứ Bảy; tháng, quý cộng các tuần."} Bấm đối tác để xem dòng còn thiếu.</div>
      {nhieuKy && <><div style={{ height: 12 }} />
        <BangDemo id="du-so" tieuDe="So sánh các kỳ" cot={cotSo} dong={coKh} khoa={(r) => r.doi_tac} noq lenTren={false} tenFile="So_sanh_cac_ky"
          chanCot={(rs) => Object.fromEntries([...cotKy.map((k) => { const a = rs.map((r) => r.theo_ky[k]).filter(Boolean); const kh = cong(a, "sl_kh"), ve = cong(a, "sl_ve"); return [`ky-${k}`, <TyLe key={k} x={kh ? ve / kh : null} />]; }), ["tong", <TyLe key="t" x={cong(rs, "sl_kh") ? cong(rs, "sl_ve") / cong(rs, "sl_kh") : null} />]])} />
        <div className="muted" style={{ fontSize: 12.5, margin: "6px 4px 0" }}>{cotKy.map((k) => { const x = d.ds_ky[d.kieu as "tuan"].find((y) => y.ma === k); return x ? `${tenKy(k, d.hom_nay)}: ${khoangTxt(x)}` : null; }).filter(Boolean).join(" · ")}. “—” là kỳ đó đối tác không có kế hoạch.</div></>}
      <div style={{ height: 12 }} />
      <BangDemo id="du-nguoi" tieuDe="Chưa lên kế hoạch · theo người đặt" cot={cotNg} dong={d.theo_nguoi} khoa={(r) => r.nguoi_dat ?? "-"} noq lenTren={false} tenFile="Chua_len_ke_hoach_theo_nguoi" bam={(r) => setTam({ k: "chua", nguoi: r.nguoi_dat })}
        trong="Mọi dòng đã lên kế hoạch." chanCot={(rs) => ({ dong: soVN(rs.reduce((s, r) => s + r.so_dong, 0)), sl: soVN(rs.reduce((s, r) => s + r.sl_chua, 0)), q7: rs.reduce((s, r) => s + r.qua_7_ngay, 0), hoi: rs.reduce((s, r) => s + r.da_hoi, 0), chua: rs.reduce((s, r) => s + r.chua_lam, 0) })} />
      <div className="muted" style={{ fontSize: 12.5, margin: "6px 4px 0" }}>Mọi dòng còn treo đến hôm nay ({soVN(chuaTong)} cái), không theo kỳ đang chọn. Chỉ để xem, không sinh thêm lỗi.</div>
      {moBl && <NganBoLoc gt={{ chon: { dt: t.dt, kho: t.kho }, co: {} }} onClose={() => setMoBl(false)} nhom={[["dt", "Đối tác", d.ds_doi_tac], ["kho", "Kho", d.ds_kho]]}
        onApDung={(g) => { t.dat({ dt: g.chon.dt?.length ? noiDs(g.chon.dt) : null, kho: g.chon.kho?.length ? noiDs(g.chon.kho) : null }); setMoBl(false); }} />}
      {tam?.k === "thieu" && <TamThieu tieuDe={`${tam.dt} · ${tam.ky ? tenKy(tam.ky, d.hom_nay) : ky} · dòng còn thiếu`} onClose={() => setTam(null)} ds={d.thieu.filter((x) => x.doi_tac === tam.dt && (!tam.ky || x.ky === tam.ky))} />}
      {tam?.k === "chua" && <TamChua tieuDe={`${tam.nguoi !== undefined ? ten(tam.nguoi) : tam.dt ?? "Mọi đối tác"} · chưa lên kế hoạch${tam.nguoi !== undefined ? "" : ` · ${ky}`}`} onClose={() => setTam(null)}
        ds={d.chua.filter((x) => (tam.nguoi !== undefined ? x.nguoi_dat === tam.nguoi : x.trong_ky && (!tam.dt || x.doi_tac === tam.dt)))} />}
    </div>
  );
}
