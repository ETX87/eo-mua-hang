import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useQuickView } from "./quickview/QuickView";
import { ngayVN } from "../gd/Bang";

/**
 * v0.184 TIM NHANH TOAN HE THONG - danh sach ket qua xo duoi o tim tren thanh tren (chu he thong 02/12: "nut tim kiem o goc tren ben phai se ho tro
 * tim kiem nhanh toan he thong va tra ve ket qua nhu ma linh kien, ma PO, ma id.... theo danh sach de nguoi dung chon").
 * Go >= 2 ky tu -> GET /api/xem/tim-nhanh (cho 250ms) -> nhom: PO · Mã linh kiện · ID CRM · ID đặt hàng · NCC · Chứng từ AMIS.
 * Chon: PO -> trang PO · ma LK -> popup ma linh kien (moi PO da dat) · ID CRM / ID dat hang -> popup dong don hang · NCC -> Don PO loc theo NCC ·
 * chung tu AMIS -> dong da khop (chua khop -> popup ma LK). Phim: ↑ ↓ chon, Enter mo, Esc dong. O tim van loc bang cua trang hien tai nhu cu.
 */
interface KetQua {
  po: { id: number; eo_code: string; approval_code: string | null; tieu_de: string | null; trang_thai: string }[];
  lk: { ma: string; ten: string | null; so_dong: number; so_po: number }[];
  crm: DongId[]; dat: DongId[];
  ncc: { ten: string; so_po: number }[];
  amis: { id: number; doc_no: string; doc_date: string | null; part_code: string | null; qty_in: number; item_id: number | null; voided_at: string | null }[];
}
interface DongId { id: number; ma: string | null; part_code: string; part_name: string | null; eo_id: number; eo_code: string; approval_code: string | null }
interface Muc { nhom: string; chinh: string; phu: string; mo: () => void }

export function useTimNhanhDs(q: string, mo: boolean) {
  const [tre, setTre] = useState(q);
  useEffect(() => { const t = setTimeout(() => setTre(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  return useQuery({
    queryKey: ["tim-nhanh", tre],
    queryFn: () => api.get<KetQua>(`/xem/tim-nhanh?q=${encodeURIComponent(tre)}`),
    enabled: mo && tre.length >= 2,
    staleTime: 30_000,
  });
}

export function DsTimNhanh({ q, mo, onXong, chiSo, setChiSo, onMuc }: {
  q: string; mo: boolean; onXong: () => void; chiSo: number; setChiSo: (n: number) => void; onMuc: (ds: Muc[]) => void;
}) {
  const kq = useTimNhanhDs(q, mo);
  const nav = useNavigate();
  const qv = useQuickView();
  const ds = useMemo<Muc[]>(() => {
    const d = kq.data; if (!d) return [];
    const ma = (x: { approval_code: string | null; eo_code: string }) => x.approval_code || x.eo_code;
    return [
      ...d.po.map((r) => ({ nhom: "PO", chinh: ma(r), phu: [r.approval_code ? r.eo_code : "", r.tieu_de].filter(Boolean).join(" · "), mo: () => qv.openEo(r.id) })),
      ...d.lk.map((r) => ({ nhom: "Mã linh kiện", chinh: r.ma, phu: `${r.ten ?? ""} · ${r.so_po} PO · ${r.so_dong} dòng`, mo: () => qv.openPart(r.ma) })),
      ...d.crm.map((r) => ({ nhom: "ID CRM", chinh: r.ma ?? "", phu: `${r.part_code} · ${ma(r)}`, mo: () => qv.openDong(r.id) })),
      ...d.dat.map((r) => ({ nhom: "ID đặt hàng", chinh: r.ma || `EOI-${r.id}`, phu: `${r.part_code} · ${ma(r)}`, mo: () => qv.openDong(r.id) })),
      ...d.ncc.map((r) => ({ nhom: "NCC", chinh: r.ten, phu: `${r.so_po} PO`, mo: () => nav(`/eo?chip=tat_ca&ncc=${encodeURIComponent(r.ten)}`) })),
      ...d.amis.map((r) => ({ nhom: "Chứng từ AMIS", chinh: r.doc_no, phu: `${r.part_code ?? ""} · SL ${r.qty_in} · ${ngayVN(r.doc_date)}${r.voided_at ? " · Đã hủy" : r.item_id ? "" : " · chưa khớp EO"}`,
        mo: () => (r.item_id ? qv.openDong(r.item_id) : r.part_code && qv.openPart(r.part_code)) })),
    ];
  }, [kq.data, nav, qv]);
  useEffect(() => { onMuc(ds); }, [ds, onMuc]);
  if (!mo || q.trim().length < 2) return null;
  return (
    <div className="tn-ds" role="listbox" aria-label="Kết quả tìm nhanh" onMouseDown={(e) => e.preventDefault()}>
      {kq.isLoading || (kq.isFetching && !kq.data) ? <div className="tn-rong">Đang tìm…</div>
        : kq.isError ? <div className="tn-rong">Không tìm được — thử lại</div>
        : !ds.length ? <div className="tn-rong">Không có kết quả cho "{q.trim()}"</div>
        : ds.map((m, i) => (
          <div key={i}>
            {(i === 0 || ds[i - 1].nhom !== m.nhom) && <div className="tn-nhom">{m.nhom}</div>}
            <button type="button" role="option" aria-selected={i === chiSo} className={`tn-muc${i === chiSo ? " on" : ""}`}
              onMouseEnter={() => setChiSo(i)} onClick={() => { m.mo(); onXong(); }}>
              <b>{m.chinh}</b><span>{m.phu}</span>
            </button>
          </div>
        ))}
      <div className="tn-chan">↑ ↓ chọn · Enter mở · Esc đóng · ô tìm vẫn lọc bảng của trang này</div>
    </div>
  );
}
