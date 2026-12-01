/**
 * v0.177 TRANG THU GIAO DIEN (dot 1 "giong 100% demo"): dung lai man "Don PO · PO ton" cua demo bang CAC KHOI DUNG CHUNG (gd/Khoi, gd/Bang)
 * + du lieu gia cua demo (gd/mau/demoData) -> chup anh so tung diem anh voi anh chuan cua demo (_doi_chieu/chuan/po-ton_*.png).
 * Chi de kiem tra khung + thanh phan; man that "PO ton" chuyen o dot 3. Duong dan /thu-giao-dien (khong co tren menu).
 */
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as D from "../gd/mau/demoData";
import { BangDemo, type CotBang, soVN, ngayVN } from "../gd/Bang";
import { BadgeGd, DaiLuong } from "../gd/Khoi";
import { useThanhTren } from "../gd/ThanhTren";

type Po = any;
const homNay = D.iso(D.TODAY) as string;
const tien = (n: number) => soVN(n) + " đ";
const phanTram = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export default function ThuGiaoDien() {
  const nav = useNavigate();
  useThanhTren({ tieuDe: "Đơn PO · PO tồn", dangO: "/eo" }, []);
  const [moc, setMoc] = useState<string | null>(null);
  const tatCa = useMemo(() => (D.PO as Po[]).filter((p) => p.gd !== "XONG"), []);
  const dem: Record<string, number> = {}, loi: Record<string, number> = {};
  tatCa.forEach((p) => { dem[p.gd] = (dem[p.gd] ?? 0) + 1; if (p.loiCho) loi[p.gd] = (loi[p.gd] ?? 0) + 1; });
  const defs = [...(D.GD as { k: string; l: string }[]).filter((g) => g.k !== "G7"), { k: "XONG", l: "Đủ hàng" }];
  const dong = moc ? tatCa.filter((p) => p.gd === moc) : tatCa;
  const cot: CotBang<Po>[] = [
    { k: "po", l: "Mã PO", t: "text", v: (r) => r.po || r.eo, m: "title",
      r: (r) => <><span className="lk mono">{r.po || r.eo}</span>{r.po ? <div className="muted" style={{ fontSize: 11 }}>{r.eo}</div> : <div><span className="badge">Chưa ban hành</span></div>}</> },
    { k: "td", l: "Tiêu đề", t: "text", m: "sub" },
    { k: "gd", l: "Tiến trình", t: "set", v: (r) => (r.gd === "XONG" ? "Đủ hàng" : r.gd + " · " + D.GDL(r.gd)), r: (r) => <BadgeGd k={r.gd} l={D.GDL(r.gd)} />, m: "badge" },
    { k: "ncc", l: "NCC", t: "set", m: "sub" },
    { k: "nguoi", l: "Người đặt", t: "set", m: "sub" },
    { k: "dong", l: "Dòng", t: "num", al: "r", m: "meta" },
    { k: "ve", l: "Về / đặt", t: "num", al: "r", v: (r) => phanTram(r.ve, r.dat), m: "meta",
      r: (r) => <><b>{phanTram(r.ve, r.dat)}%</b><div className="muted" style={{ fontSize: 11 }}>{soVN(r.ve)}/{soVN(r.dat)}</div></> },
    { k: "ngayDK", l: "Ngày DK sớm nhất", t: "date", m: "meta",
      r: (r) => (r.ngayDK ? <span style={{ color: r.ngayDK < homNay ? "var(--coral-600)" : "inherit", fontWeight: r.ngayDK < homNay ? 650 : 400 }}>{ngayVN(r.ngayDK)}</span> : "—") },
    { k: "loiCho", l: "Lỗi chờ GT", t: "num", al: "r", m: "amt", r: (r) => (r.loiCho ? <b style={{ color: "var(--amber-600)" }}>{r.loiCho}</b> : "—") },
    { k: "ceo", l: "Cảnh báo", t: "set", v: (r) => (r.ceo ? "CEO " + r.ceo.slice(6) : "—"), m: "badge", r: (r) => (r.ceo ? <span className="cb r">🚩 CEO {r.ceo.slice(6)}</span> : "—") },
    { k: "tien", l: "Tiền DK", t: "num", al: "r", r: (r) => tien(r.tien) },
  ];
  return (
    <div className="gd-p">
      <DaiLuong tieuDe="Tiến trình PO" defs={defs} dem={dem} loi={loi} chon={moc} onChon={setMoc} />
      <BangDemo id="thu-po-ton" tieuDe="PO tồn" cot={cot} dong={dong} bam={(r) => nav(`/eo/${r.id}`)} tongTxt={(rs) => tien(rs.reduce((s: number, r: Po) => s + r.tien, 0))} />
    </div>
  );
}
