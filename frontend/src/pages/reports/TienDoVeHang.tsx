/**
 * TDH-063 buoc 6: TIEN DO VE HANG (ten cu "Tiến độ tuần (KH KRF)") - theo Tuan / Thang, mac dinh 10 tuan gan nhat, them cot Chua len KH.
 * Cung cach tinh voi bao cao Dap ung theo doi tac (chu he thong chot cau 4): tru dan theo dot hen, SL ve cua tuan chot o Thu Bay, thang = cong cac tuan.
 * Khong sinh so lieu moi: dung chung API /reports/dap-ung-doi-tac.
 */
import { useMemo, useState } from "react";
import { BangDemo, ngayVN, soVN, type CotBang } from "../../gd/Bang";
import { NganBoLoc } from "../../gd/BoLoc";
import { BieuDoCot } from "../../gd/Khoi";
import { useThanhTren } from "../../gd/ThanhTren";
import { Spinner } from "../../components/ui";
import { noiDs } from "../../components/ChonNhieu";
import { ChipLoc, ChonKy, TyLe, khoangTxt, phanTram, tenKy, useKyBaoCao, vTyLe, type KieuKy, type KyDU, type SoDapUng } from "./kyBaoCao";
import { TamChua } from "./TamDapUng";

const KIEU: KieuKy[] = ["tuan", "thang"];
type Dong = KyDU & { so: SoDapUng };
const KHONG: SoDapUng = { so_po: 0, so_dong: 0, sl_kh: 0, sl_ve: 0, sl_ve_nay: 0, con_thieu: 0, ty_le: null, so_lan_lui: 0, sl_chua_kh: 0, dong_chua_kh: 0 };
const cong = (ds: Dong[], k: "sl_kh" | "sl_ve" | "sl_chua_kh" | "dong_chua_kh") => Math.round(ds.reduce((s, r) => s + r.so[k], 0) * 1000) / 1000;

export default function TienDoVeHang() {
  const t = useKyBaoCao(KIEU, "tuan", 10);
  const [moBl, setMoBl] = useState(false);
  const [chua, setChua] = useState<Dong | null>(null);
  const d = t.q.data;
  useThanhTren({ boLoc: () => setMoBl(true), truoc: <ChonKy t={t} cho={KIEU} /> }, [t.kieu, t.ky.join(), d]);
  /** moi ky dang chon 1 dong, cu -> moi; ky khong co so lieu van hien 0 */
  const dong = useMemo<Dong[]>(() => (!d || d.kieu === "khoang" ? [] : d.ds_ky[d.kieu].filter((k) => d.ky.includes(k.ma)).map((k) => ({ ...k, so: d.theo_ky[k.ma] ?? KHONG })).reverse()), [d]);
  if (t.q.isError && !d) return <div className="note" role="alert">Không tải được báo cáo. <button className="lnk" onClick={() => t.q.refetch()}>Tải lại</button></div>;
  if (!d) return <Spinner />;
  const nhan = d.kieu === "thang" ? "Tháng" : "Tuần";
  const cot: CotBang<Dong>[] = [
    { k: "ky", l: nhan, t: "text", v: (r) => tenKy(r.ma, d.hom_nay), r: (r) => <><b>{tenKy(r.ma, d.hom_nay)}</b> <span className="muted">{khoangTxt(r)}{r.den > d.hom_nay ? " · đang chạy" : ""}</span></>, m: "title" },
    { k: "tu", l: "Từ ngày", t: "date", v: (r) => r.tu, x: (r) => ngayVN(r.tu) },
    { k: "den", l: "Đến ngày", t: "date", v: (r) => r.den, x: (r) => ngayVN(r.den) },
    { k: "kh", l: "SL kế hoạch", t: "num", al: "r", v: (r) => r.so.sl_kh, m: "meta" },
    { k: "ve", l: "SL thực về", t: "num", al: "r", v: (r) => r.so.sl_ve, m: "meta" },
    { k: "tl", l: "Tỷ lệ (%)", t: "num", al: "r", v: (r) => vTyLe(r.so.ty_le), x: (r) => (r.so.ty_le == null ? null : vTyLe(r.so.ty_le)), r: (r) => <TyLe x={r.so.ty_le} />, m: "amt" },
    { k: "chua", l: "Chưa lên KH", t: "num", al: "r", v: (r) => r.so.sl_chua_kh, m: "meta", r: (r) => (r.so.dong_chua_kh
      ? <button className="lnk" title="Xem các dòng chưa lên kế hoạch" onClick={(e) => { e.stopPropagation(); setChua(r); }}><b>{soVN(r.so.sl_chua_kh)}</b> <span className="muted">· {r.so.dong_chua_kh} dòng</span></button> : "0") },
    { k: "nchua", l: "Số dòng chưa lên KH", t: "num", al: "r", v: (r) => r.so.dong_chua_kh },
  ];
  return (
    <div style={t.q.isPlaceholderData ? { opacity: 0.55 } : undefined} aria-busy={t.q.isPlaceholderData}>
      <ChipLoc t={t} />
      <div className="card"><h3>Kế hoạch và thực về · tỷ lệ chung {phanTram(d.tong.ty_le)}</h3>
        <div style={{ overflowX: "auto" }}><div style={{ minWidth: dong.length * 74 }}>
          <BieuDoCot rows={dong.map((r) => ({ l: tenKy(r.ma, d.hom_nay).replace("Tuần ", "T").replace("Tháng ", "T"), v: [r.so.sl_kh, r.so.sl_ve] }))} series={[{ c: "#9fc9f5", n: "Kế hoạch" }, { c: "#ff9500", n: "Thực về" }]} /></div></div></div>
      <div style={{ height: 10 }} />
      <BangDemo id="tdvh" tieuDe={`Theo ${nhan.toLowerCase()}`} cot={cot} dong={dong} khoa={(r) => r.ma} noq anMacDinh={["tu", "den", "nchua"]} tenFile={`Tien_do_ve_hang_${d.kieu}`}
        chanCot={(rs) => { const kh = cong(rs, "sl_kh"), ve = cong(rs, "sl_ve"); return { kh: soVN(kh), ve: soVN(ve), tl: <TyLe x={kh ? ve / kh : null} />, chua: `${soVN(cong(rs, "sl_chua_kh"))} · ${cong(rs, "dong_chua_kh")} dòng` }; }} />
      <div className="muted" style={{ fontSize: 12.5, margin: "6px 4px 0" }}>Hàng về trừ dần cho đợt hẹn sớm nhất, SL về của tuần chốt ở Thứ Bảy nên tỷ lệ không quá 100%. Tháng cộng các tuần có Thứ Bảy trong tháng. Hàng chưa lên kế hoạch xếp vào {nhan.toLowerCase()} ban hành PO.</div>
      {moBl && <NganBoLoc gt={{ chon: { dt: t.dt, kho: t.kho }, co: {} }} onClose={() => setMoBl(false)} nhom={[["dt", "Đối tác", d.ds_doi_tac], ["kho", "Kho", d.ds_kho]]}
        onApDung={(g) => { t.dat({ dt: g.chon.dt?.length ? noiDs(g.chon.dt) : null, kho: g.chon.kho?.length ? noiDs(g.chon.kho) : null }); setMoBl(false); }} />}
      {chua && <TamChua tieuDe={`${tenKy(chua.ma, d.hom_nay)} (${khoangTxt(chua)}) · chưa lên kế hoạch`} ds={d.chua.filter((x) => x.ngay >= chua.tu && x.ngay <= chua.den)} onClose={() => setChua(null)} />}
    </div>
  );
}
