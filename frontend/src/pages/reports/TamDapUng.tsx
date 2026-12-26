/** TDH-063 Tam truot danh sach dong cua 2 bao cao: dot CON THIEU (buoc 4) va dong CHUA LEN KE HOACH (buoc 5, 6). Chi xem; nhap ngay / thuc doi tac lam o PO. */
import { useNavigate } from "react-router-dom";
import { BangDemo, ngayVN, soVN, type CotBang } from "../../gd/Bang";
import { TamTruot } from "../../gd/ThanhTren";
import { ten } from "../../lib/format";
import { MaChep, type DongChua, type DongThieu } from "./kyBaoCao";

const cong = (ds: number[]) => Math.round(ds.reduce((s, x) => s + x, 0) * 1000) / 1000;
const TRANG = [20, 50, 100, 200];
const Po = ({ po, id }: { po: string; id: number }) => {
  const nav = useNavigate();
  return <MaChep ma={po}><button className="lnk mono" onClick={(e) => { e.stopPropagation(); nav(`/eo/${id}`); }}>{po}</button></MaChep>;
};

export function TamThieu({ tieuDe, ds, onClose }: { tieuDe: string; ds: DongThieu[]; onClose: () => void }) {
  const cot: CotBang<DongThieu>[] = [
    { k: "po", l: "Mã PO", t: "text", v: (r) => r.po, r: (r) => <Po po={r.po} id={r.eo_id} />, m: "sub" },
    { k: "ma", l: "Mã LK", t: "text", v: (r) => r.ma_lk, r: (r) => <MaChep ma={r.ma_lk}><b>{r.ma_lk}</b></MaChep>, m: "title" },
    { k: "ten", l: "Tên LK", t: "text", v: (r) => r.ten_lk ?? "", m: "sub" },
    { k: "kho", l: "Kho", t: "set", v: (r) => r.kho ?? "", m: "sub" },
    { k: "dt", l: "Đối tác", t: "set", v: (r) => r.doi_tac },
    { k: "ngay", l: "Ngày DK", t: "date", v: (r) => r.ngay, x: (r) => ngayVN(r.ngay), m: "meta" },
    { k: "lui", l: "Lùi", t: "num", al: "r", v: (r) => r.lui, r: (r) => (r.lui ? `${r.lui} lần` : "0"), m: "meta" },
    { k: "sl", l: "Kế hoạch", t: "num", al: "r", v: (r) => r.sl },
    { k: "ve", l: "Đã về", t: "num", al: "r", v: (r) => r.sl_ve_nay },
    { k: "thieu", l: "Còn thiếu", t: "num", al: "r", v: (r) => r.thieu, r: (r) => <b style={{ color: "var(--coral-600)" }}>{soVN(r.thieu)}</b>, m: "amt" },
    { k: "tre", l: "Trễ (ngày)", t: "num", al: "r", v: (r) => r.so_ngay_tre, r: (r) => (r.so_ngay_tre > 0 ? `${r.so_ngay_tre} ngày` : "Hôm nay"), m: "badge" },
  ];
  return <TamTruot tieuDe={tieuDe} onClose={onClose} rong={1080}>
    <BangDemo id="du-thieu" tieuDe="Dòng còn thiếu" cot={cot} dong={ds} khoa={(r) => `${r.item}|${r.ngay}|${r.ky}`} noq lenTren={false} soDongTrang={TRANG} tenFile="Dong_con_thieu" anMacDinh={["dt"]}
      trong="Không còn dòng nào thiếu trong kỳ này." chanCot={(rs) => ({ sl: soVN(cong(rs.map((r) => r.sl))), ve: soVN(cong(rs.map((r) => r.sl_ve_nay))), thieu: soVN(cong(rs.map((r) => r.thieu))) })} />
  </TamTruot>;
}

export function TamChua({ tieuDe, ds, onClose }: { tieuDe: string; ds: DongChua[]; onClose: () => void }) {
  const cot: CotBang<DongChua>[] = [
    { k: "po", l: "Mã PO", t: "text", v: (r) => r.po, r: (r) => <Po po={r.po} id={r.eo_id} />, m: "sub" },
    { k: "ma", l: "Mã LK", t: "text", v: (r) => r.ma_lk, r: (r) => <MaChep ma={r.ma_lk}><b>{r.ma_lk}</b></MaChep>, m: "title" },
    { k: "ten", l: "Tên LK", t: "text", v: (r) => r.ten_lk ?? "", m: "sub" },
    { k: "kho", l: "Kho", t: "set", v: (r) => r.kho ?? "", m: "sub" },
    { k: "dt", l: "Đối tác", t: "set", v: (r) => r.doi_tac, m: "meta" },
    { k: "ng", l: "Người đặt", t: "set", v: (r) => ten(r.nguoi_dat) },
    { k: "ngay", l: "Ban hành", t: "date", v: (r) => r.ngay, x: (r) => ngayVN(r.ngay), m: "meta" },
    { k: "dat", l: "SL đặt", t: "num", al: "r", v: (r) => r.sl_dat },
    { k: "kh", l: "Đã lên KH", t: "num", al: "r", v: (r) => r.sl_kh },
    { k: "ve", l: "Đã về", t: "num", al: "r", v: (r) => r.sl_ve },
    { k: "chua", l: "Chưa lên KH", t: "num", al: "r", v: (r) => r.sl_chua, r: (r) => <b>{soVN(r.sl_chua)}</b>, m: "amt" },
    { k: "treo", l: "Đã chờ (ngày)", t: "num", al: "r", v: (r) => r.so_ngay, r: (r) => <span style={r.so_ngay > 7 ? { color: "var(--coral-600)", fontWeight: 650 } : undefined}>{r.so_ngay} ngày</span>, m: "meta" },
    { k: "tt", l: "Tình trạng", t: "set", v: (r) => (r.da_hoi ? "Đã hỏi, đối tác chưa báo ngày" : "Chưa làm"), r: (r) => (r.da_hoi ? <span className="badge b-warn" title={`Hẹn hỏi lại ${ngayVN(r.hen_lai)}`}>Đã hỏi, chờ đối tác</span> : <span className="badge b-err">Chưa làm</span>), m: "badge" },
  ];
  return <TamTruot tieuDe={tieuDe} onClose={onClose} rong={1180}>
    <BangDemo id="du-chua" tieuDe="Dòng chưa lên kế hoạch" cot={cot} dong={ds} khoa={(r) => r.item} noq lenTren={false} soDongTrang={TRANG} tenFile="Chua_len_ke_hoach" anMacDinh={["dat", "kh", "ve"]}
      trong="Mọi dòng đã lên kế hoạch." chanCot={(rs) => ({ dat: soVN(cong(rs.map((r) => r.sl_dat))), chua: soVN(cong(rs.map((r) => r.sl_chua))) })} />
    <div className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>Bấm mã PO để mở PO và nhập ngày dự kiến.</div>
  </TamTruot>;
}
