/**
 * v0.216 LK DA DAT (Đơn PO › LK đã đặt) - chu he thong 25/12 "can them 1 menu danh sach chi tiet linh kien dat hang ... vi du muon kiem tra thang 11
 * da dat nhung linh kien nao, cho kho nao, so luong bao nhieu". Khac LK ton: gom CA dong da ve du. CHI XEM - khong ghi du lieu.
 * Nguon: GET /so-don-hang (chung cache voi LK ton). 2 cach xem: tung dong dat · gop theo ma LK + kho (bam dong gop = xem cac dong cua no).
 * "Da dat" = dong cua PO da ban hanh, tinh theo NGAY DAT HANG (ngay ban hanh PO; dong them sau ban hanh = ngay dong duoc duyet - ngay_dat_hang o soDonHang.ts).
 * Dong them sau BH chua co ngay duyet nhung hang da ve / ket thuc -> lay ngay tao dong. Dong chua ban hanh / cho duyet: khong tinh. Dong da huy: an, bat o ≡.
 */
import { useMemo, useState } from "react";
import { NhanTam, nguonNgayDk } from "../lib/loaiKeHoach";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { BangDemo, ngayVN, soVN, type CotBang } from "../gd/Bang";
import { NganBoLoc, BO_LOC_TRONG, type GtBoLoc } from "../gd/BoLoc";
import { useThanhTren } from "../gd/ThanhTren";
import { ChonNhieu, noiDs, tachDs } from "../components/ChonNhieu";
import { Spinner } from "../components/ui";
import { taiSoDonHang } from "../lib/sdhCache";
import { ten } from "../lib/format";
import { TamDongPo, homNay } from "./eo/TamDongPo";

type Row = Record<string, any>;
const HUY = "Đơn trên EO bị hủy";
const TT: Record<string, [string, string]> = {
  "Kết thúc": ["Đủ hàng", "b-ok"], "Kết thúc sớm": ["Kết thúc sớm", "b-ok"], "Chưa đủ hàng": ["Về thiếu", "b-warn"], "Hàng chưa về": ["Chưa về", "b-err"], [HUY]: ["Đã hủy", ""],
};
const ttCua = (r: Row) => TT[r.trang_thai_don_hang]?.[0] ?? r.trang_thai_don_hang ?? "";
const ng = (v: unknown) => String(v ?? "").slice(0, 10);
/** ngay dat de xep thang; "" = chua dat */
const ngayDat = (r: Row): string => ng(r.ngay_dat_hang)
  || (r.trang_thai_eo === "ISSUED" && r.sau_ban_hanh && (Number(r.sl_nhap_amis_dung_eo) > 0 || String(r.trang_thai_don_hang).startsWith("Kết thúc")) ? ng(r.ngay_tao) : "");
const nhanThang = (t: string) => `Tháng ${Number(t.slice(5))}/${t.slice(0, 4)}`;
const cong = (rs: Row[], k: string) => Math.round(rs.reduce((s, r) => s + (Number(r[k]) || 0), 0) * 1000) / 1000;
const COT_TRANG = [20, 50, 100, 200];
const gon = (v: string) => (v ? <span className="o-gon" title={v}>{v}</span> : "—");

const COT_DONG: CotBang<Row>[] = [
  { k: "po", l: "PO", t: "text", v: (r) => r.ma_phe_duyet || r.eo_code, r: (r) => <span className="lk mono">{r.ma_phe_duyet || r.eo_code}</span>, m: "sub" },
  { k: "ma", l: "Mã LK", t: "text", v: (r) => r.part_code, r: (r) => <b>{r.part_code}</b>, m: "title" },
  { k: "ten", l: "Tên LK", t: "text", v: (r) => r.part_name ?? "", m: "sub" },
  { k: "kho", l: "Kho", t: "set", v: (r) => r.kho ?? "", m: "meta" },
  { k: "ncc", l: "NCC", t: "set", v: (r) => r.doi_tac ?? "", m: "sub" },
  { k: "ngay", l: "Ngày đặt", t: "date", v: (r) => r._ngay, x: (r) => ngayVN(r._ngay), m: "meta" },
  { k: "dat", l: "SL đặt", t: "num", al: "r", v: (r) => r.so_luong_dat ?? 0, r: (r) => <b>{soVN(r.so_luong_dat)}</b>, m: "amt" },
  { k: "ve", l: "Đã về", t: "num", al: "r", v: (r) => r.sl_nhap_amis_dung_eo ?? 0, m: "meta" },
  { k: "thieu", l: "Còn thiếu", t: "num", al: "r", v: (r) => r.so_luong_con_thieu ?? 0 },
  { k: "tt", l: "Tình trạng", t: "set", v: ttCua, r: (r) => <span className={`badge ${TT[r.trang_thai_don_hang]?.[1] ?? ""}`}>{ttCua(r)}</span>, m: "badge" },
  { k: "nguoi", l: "Người đặt", t: "set", v: (r) => ten(r.nguoi_tao) },
  { k: "gc", l: "Ghi chú", t: "text", v: (r) => r.ghi_chu ?? "", r: (r) => gon(r.ghi_chu ?? "") },
  { k: "crm", l: "ID CRM", t: "text", v: (r) => r.id_crm ?? "" },
  { k: "iddat", l: "ID đặt hàng", t: "text", v: (r) => r.id_dat_hang ?? "" },
  { k: "thang", l: "Tháng đặt", t: "set", v: (r) => nhanThang(r._ngay) },
  { k: "eo", l: "Mã EO", t: "text", v: (r) => r.eo_code ?? "" },
  { k: "goc", l: "Mã LK gốc (đã thay)", t: "text", v: (r) => r.part_code_goc ?? "" },
  { k: "loai", l: "Loại hình", t: "set", v: (r) => r.loai_hinh ?? "" },
  { k: "pb", l: "Phòng ban", t: "set", v: (r) => r.phong_ban ?? "" },
  { k: "ly", l: "Lý do PS", t: "set", v: (r) => r.ly_do_ps ?? "" },
  { k: "them", l: "Thời điểm thêm", t: "set", v: (r) => r.phan_loai_thoi_diem_dat ?? "" },
  { k: "dk", l: "Ngày dự kiến", t: "date", v: (r) => ng(r.ngay_du_kien_gan_nhat), x: (r) => (r.ngay_du_kien_gan_nhat ? ngayVN(r.ngay_du_kien_gan_nhat) : ""), r: (r) => (r.ngay_du_kien_gan_nhat ? <>{ngayVN(r.ngay_du_kien_gan_nhat)} <NhanTam tuan={r.ndk_tam_tuan} /></> : "—") },
  { k: "nguonDk", l: "Nguồn ngày dự kiến", t: "set", v: (r) => nguonNgayDk(r.ngay_du_kien_gan_nhat, r.ndk_tam_tuan) },
  { k: "nve", l: "Ngày hàng về", t: "date", v: (r) => ng(r.ngay_nhap_kho_amis_theo_eo), x: (r) => (r.ngay_nhap_kho_amis_theo_eo ? ngayVN(r.ngay_nhap_kho_amis_theo_eo) : "") },
  { k: "kts", l: "SL đặt trước khi kết thúc sớm", t: "num", al: "r", v: (r) => r.sl_dat_truoc_kts ?? "", r: (r) => (r.sl_dat_truoc_kts != null ? soVN(r.sl_dat_truoc_kts) : "—") },
];
const AN_DONG = ["thang", "eo", "goc", "loai", "pb", "ly", "them", "dk", "nguonDk", "nve", "kts"];

const COT_GOP: CotBang<Row>[] = [
  { k: "ma", l: "Mã LK", t: "text", v: (g) => g.ma, r: (g) => <b className="lk">{g.ma}</b>, m: "title" },
  { k: "ten", l: "Tên LK", t: "text", v: (g) => g.ten, m: "sub" },
  { k: "kho", l: "Kho", t: "set", v: (g) => g.kho, m: "sub" },
  { k: "ncc", l: "NCC", t: "set", v: (g) => g.ncc, r: (g) => gon(g.ncc.join(", ")), m: "sub" },
  { k: "po", l: "Số PO", t: "num", al: "r", v: (g) => g.po.length, m: "meta" },
  { k: "dong", l: "Số dòng", t: "num", al: "r", v: (g) => g.dong },
  { k: "dat", l: "SL đặt", t: "num", al: "r", v: (g) => g.dat, r: (g) => <b>{soVN(g.dat)}</b>, m: "amt" },
  { k: "ve", l: "Đã về", t: "num", al: "r", v: (g) => g.ve, m: "meta" },
  { k: "thieu", l: "Còn thiếu", t: "num", al: "r", v: (g) => g.thieu, m: "meta" },
  { k: "tu", l: "Đặt lần đầu", t: "date", v: (g) => g.tu, x: (g) => ngayVN(g.tu) },
  { k: "den", l: "Đặt gần nhất", t: "date", v: (g) => g.den, x: (g) => ngayVN(g.den) },
  { k: "dspo", l: "Các PO", t: "text", v: (g) => g.po.join(", "), r: (g) => gon(g.po.join(", ")) },
];

function gopLai(rs: Row[]): Row[] {
  const m = new Map<string, Row[]>();
  for (const r of rs) { const k = `${r.part_code}|${r.kho ?? ""}`; (m.get(k) ?? m.set(k, []).get(k)!).push(r); }
  return [...m].map(([id, ds]) => {
    const ngs = ds.map((r) => r._ngay).sort();
    return { id, ma: ds[0].part_code, ten: ds.find((r) => r.part_name)?.part_name ?? "", kho: ds[0].kho ?? "", ncc: [...new Set(ds.map((r) => r.doi_tac).filter(Boolean))],
      po: [...new Set(ds.map((r) => r.ma_phe_duyet || r.eo_code))], dong: ds.length, dat: cong(ds, "so_luong_dat"), ve: cong(ds, "sl_nhap_amis_dung_eo"), thieu: cong(ds, "so_luong_con_thieu"),
      tu: ngs[0], den: ngs[ngs.length - 1] };
  }).sort((a, b) => b.dat - a.dat);
}

export default function LkDaDat() {
  const [sp, setSp] = useSearchParams();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["so-don-hang"], queryFn: taiSoDonHang });
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<any>("/users/me") });
  const [bl, setBl] = useState<GtBoLoc>(BO_LOC_TRONG);
  const [moBl, setMoBl] = useState(false);
  const [tam, setTam] = useState<{ eo: number; item: number } | null>(null);
  const [soi, setSoi] = useState<{ ma: string; kho: string } | null>(null);
  const gop = sp.get("xem") === "gop";
  // ?thang= tren URL (nhieu thang noi "|", "tat_ca" = moi thang); khong co = thang hien tai. Dat khoang ngay o ≡ thi bo qua o thang
  const thangQ = sp.get("thang");
  const thang = useMemo(() => (thangQ === "tat_ca" ? [] : thangQ ? tachDs(thangQ) : [homNay().slice(0, 7)]), [thangQ]);
  const theoKhoang = !!(bl.tu || bl.den);
  const datUrl = (k: string, v: string | null) => setSp((s) => { const n = new URLSearchParams(s); if (v) n.set(k, v); else n.delete(k); return n; }, { replace: true });
  const datThang = (v: string[]) => { datUrl("thang", v.length ? noiDs(v) : "tat_ca"); setBl((b) => ({ ...b, tu: undefined, den: undefined })); };
  const datXem = (g: boolean) => { setSoi(null); datUrl("xem", g ? "gop" : null); };

  const all = useMemo(() => (q.data?.rows ?? []).map((r: Row): Row => ({ ...r, _ngay: ngayDat(r) })).filter((r) => r._ngay), [q.data]);
  /** qua moi bo loc tru thang (de dem so dong tung thang trong o Thang) */
  const nen = useMemo(() => all.filter((r) => {
    if (r.trang_thai_don_hang === HUY && (gop || !bl.co.huy)) return false;
    if (bl.chon.kho?.length && !bl.chon.kho.includes(r.kho)) return false;
    if (bl.chon.ncc?.length && !bl.chon.ncc.includes(r.doi_tac)) return false;
    if (bl.chon.tt?.length && !bl.chon.tt.includes(ttCua(r))) return false;
    if (bl.co.cuaToi && r.nguoi_tao !== me.data?.email) return false;
    return true;
  }), [all, bl, gop, me.data]);
  const dsThang = useMemo(() => { const n = new Map<string, number>(); for (const r of nen) { const t = r._ngay.slice(0, 7); n.set(t, (n.get(t) ?? 0) + 1); }
    const nay = homNay().slice(0, 7); if (!n.has(nay)) n.set(nay, 0);
    return [...n].sort((a, b) => b[0].localeCompare(a[0])).map(([v, c]) => ({ v, l: `T${Number(v.slice(5))}/${v.slice(0, 4)}`, n: c })); }, [nen]);
  const trongKy = useMemo(() => nen.filter((r) => (theoKhoang ? (!bl.tu || r._ngay >= bl.tu) && (!bl.den || r._ngay <= bl.den) : !thang.length || thang.includes(r._ngay.slice(0, 7)))), [nen, theoKhoang, bl.tu, bl.den, thang]);
  const dong = useMemo(() => trongKy.filter((r) => !soi || (r.part_code === soi.ma && (r.kho ?? "") === soi.kho)).sort((a, b) => b._ngay.localeCompare(a._ngay) || b.item_id - a.item_id), [trongKy, soi]);
  const nhom = useMemo(() => (gop ? gopLai(trongKy) : []), [gop, trongKy]);
  const giaTri = (f: (r: Row) => unknown) => [...new Set(all.map(f).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "vi"));

  useThanhTren({ boLoc: () => setMoBl(true), truoc: <div className="lkd-ct gd-p">
    <ChonNhieu width={138} placeholder={theoKhoang ? "Theo khoảng ngày" : "Mọi tháng"} title="Tháng đặt hàng" value={theoKhoang ? [] : thang} onChange={datThang} options={dsThang} />
    <div className="seg" role="group" aria-label="Cách xem">
      <button className={gop ? "" : "on"} title="Mỗi dòng = 1 lần đặt trong 1 PO" onClick={() => datXem(false)}><span className="dai">Từng dòng</span><span className="ngan">Dòng</span></button>
      <button className={gop ? "on" : ""} title="Cộng SL theo mã linh kiện + kho" onClick={() => datXem(true)}><span className="dai">Gộp mã LK</span><span className="ngan">Gộp</span></button>
    </div></div> }, [thangQ, gop, theoKhoang, dsThang]);

  if (q.isLoading) return <Spinner />;
  if (q.isError) return <div className="gd-p"><div className="note">Không tải được danh sách linh kiện. <button className="lnk" onClick={() => q.refetch()}>Tải lại</button></div></div>;
  const ky = theoKhoang ? `${bl.tu ? ngayVN(bl.tu) : "…"} – ${bl.den ? ngayVN(bl.den) : "…"}` : !thang.length ? "mọi tháng" : thang.length <= 2 ? thang.map(nhanThang).join(", ").toLowerCase() : `${thang.length} tháng`;
  const tenFile = `LK_da_dat_${gop ? "gop_" : ""}${theoKhoang ? `${bl.tu || "dau"}_${bl.den || "nay"}` : thang.length ? [...thang].sort().join("_").slice(0, 60) : "tat_ca"}`;
  const chips: [string, () => void][] = [
    ...(soi ? [[`${soi.ma} · ${soi.kho || "không ghi kho"}`, () => setSoi(null)] as [string, () => void]] : []),
    ...(theoKhoang ? [[`Ngày đặt: ${ky}`, () => setBl((b) => ({ ...b, tu: undefined, den: undefined }))] as [string, () => void]] : []),
    ...([["kho", "Kho"], ["ncc", "Đối tác"], ["tt", "Tình trạng"]] as const).filter(([k]) => bl.chon[k]?.length)
      .map(([k, l]): [string, () => void] => [`${l}: ${bl.chon[k][0]}${bl.chon[k].length > 1 ? ` +${bl.chon[k].length - 1}` : ""}`, () => setBl((b) => ({ ...b, chon: { ...b.chon, [k]: [] } }))]),
    ...([["huy", "Gồm cả dòng đã hủy"], ["cuaToi", "Chỉ đơn của tôi"]] as const).filter(([k]) => bl.co[k] && !(k === "huy" && gop))
      .map(([k, l]): [string, () => void] => [l, () => setBl((b) => ({ ...b, co: { ...b.co, [k]: false } }))]),
  ];
  const tongDong = (rs: Row[]) => ({ dat: soVN(cong(rs, "so_luong_dat")), ve: soVN(cong(rs, "sl_nhap_amis_dung_eo")), thieu: soVN(cong(rs, "so_luong_con_thieu")) });
  return (
    <div className="gd-p">
      {chips.length > 0 && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "0 2px 8px", alignItems: "center" }}>
        {soi && <button className="btn sm" onClick={() => datXem(true)}>‹ Về bảng gộp</button>}
        {chips.map(([l, bo]) => <span key={l} className="chip">{l}<button onClick={bo} aria-label="Xoá lọc">×</button></span>)}</div>}
      {gop
        ? <BangDemo key="gop" id="lk-da-dat-gop" tieuDe={`Mã LK đặt ${ky}`} cot={COT_GOP} dong={nhom} khoa={(g) => g.id} soDongTrang={COT_TRANG} tenFile={tenFile}
            bam={(g) => { datUrl("xem", null); setSoi({ ma: g.ma, kho: g.kho }); }} tongTxt={(rs) => `đặt ${soVN(cong(rs, "dat"))}`} trong="Không có linh kiện nào đặt trong kỳ này."
            chanCot={(rs) => ({ dong: soVN(cong(rs, "dong")), dat: soVN(cong(rs, "dat")), ve: soVN(cong(rs, "ve")), thieu: soVN(cong(rs, "thieu")) })} />
        : <BangDemo key="dong" id="lk-da-dat" tieuDe={`LK đặt ${ky}`} cot={COT_DONG} dong={dong} khoa={(r) => r.item_id} anMacDinh={AN_DONG} soDongTrang={COT_TRANG} tenFile={tenFile}
            bam={(r) => setTam({ eo: r.eo_id, item: r.item_id })} tongTxt={(rs) => `đặt ${soVN(cong(rs, "so_luong_dat"))}`} trong="Không có linh kiện nào đặt trong kỳ này." chanCot={tongDong} />}
      {tam && <TamDongPo eoId={tam.eo} itemId={tam.item} onClose={() => { setTam(null); qc.invalidateQueries({ queryKey: ["so-don-hang"] }); }} />}
      {moBl && <NganBoLoc gt={bl} onClose={() => setMoBl(false)} onApDung={(g) => { setBl(g); setMoBl(false); }}
        nhom={[["kho", "Kho", giaTri((r) => r.kho)], ["ncc", "Đối tác", giaTri((r) => r.doi_tac)], ["tt", "Tình trạng", giaTri(ttCua).filter((x) => x !== "Đã hủy")]]}
        ngay={[["_ngay", "Ngày đặt hàng (thay cho ô Tháng)"]]} co={[["cuaToi", "Chỉ đơn của tôi"], ["huy", "Gồm cả dòng đã hủy (chỉ khi xem Từng dòng)"]]} />}
    </div>
  );
}
