import { useMemo, useState } from "react";
import { soLuong, ngay, ngayGio, ngayNgan, ten } from "../../lib/format";
import { I } from "../../lib/icons";
import { Kho, khoGon } from "../../lib/kho";
import { DataTable, type Col } from "../DataTable";
import { PartLink, DongLink } from "./QuickView";
import { exportRowsToXlsx } from "../../lib/exportXlsx";
import { doiChieuDong, phanLoaiPhieu, TT_KH, TT_PHIEU, homNayVN, type DongPhieu, type TtPhieu } from "../../lib/keHoachMisa";

/**
 * v0.165 (chu he thong 30/11 "tach ke hoach va hang ve"):
 *  - XoKeHoach: noi dung nut ▾ canh "⋯" o tab Linh kien - cac dot ke hoach cua 1 dong + doi chieu MISA (FIFO, lib/keHoachMisa).
 *  - TabHangVe: thay tab "Kế hoạch & hàng về" - danh sach phieu MISA lien quan PO, hien san phieu CO VAN DE, an phieu khop chuan.
 */

const dd = (x?: string | null) => (x ? `${x.slice(8, 10)}/${x.slice(5, 7)}` : "—");
const nguoiNgay = (at?: string | null, ai?: string | null) => (at ? `${ngayNgan(at)}${ai ? ` · ${ten(ai)}` : ""}` : "—");

export function XoKeHoach({ item, plans, huy, phieu, coSua, onSua, onThem }: {
  item: any; plans: any[]; huy: any[]; phieu: any[]; coSua: boolean; onSua: () => void; onThem: () => void;
}) {
  const kq = doiChieuDong(item.id, plans, huy, phieu);
  const thieuDat = Math.max(0, (item.current_qty ?? 0) - (item.da_dat ?? 0));
  const soSong = kq.dot.filter((d) => d.tt !== "HUY").length;
  return (
    <div className="xo-kh" onClick={(e) => e.stopPropagation()}>
      <div className="xo-kh-dau">
        <b>Kế hoạch hàng về · {item.part_code}</b>
        {coSua && <button className="btn sm" onClick={onSua} title="Sửa ngày nhà máy cam kết / dự kiến / SL các đợt"><I.calendar width={13} height={13} /> Sửa ngày / đợt</button>}
        {coSua && thieuDat > 0 && kq.tongKh < (item.current_qty ?? 0) && <button className="btn sm" onClick={onThem}><I.plus width={13} height={13} /> Thêm đợt</button>}
        <span className="muted">{soSong} đợt{kq.dot.length > soSong ? ` + ${kq.dot.length - soSong} đã hủy` : ""}</span>
        <span>KH <b style={{ color: kq.tongKh < item.current_qty && thieuDat > 0 ? "var(--warn-ink)" : undefined }}>{soLuong(kq.tongKh)}</b> / đặt {soLuong(item.current_qty)}</span>
        <span>MISA về <b style={{ color: "var(--ok-ink)" }}>{soLuong(kq.tongVe)}</b> · thiếu <b style={{ color: thieuDat > 0 ? "var(--warn-ink)" : undefined }}>{soLuong(thieuDat)}</b></span>
        {kq.slNgoaiKh > 0 && <span className="badge final" title="SL đã về vượt tổng các đợt kế hoạch">Về ngoài KH {soLuong(kq.slNgoaiKh)}</span>}
      </div>
      {kq.dot.length === 0 && !kq.ngoaiKh.length ? <div className="muted" style={{ padding: "6px 14px 12px", fontSize: 12.5, color: "var(--danger-ink)" }}>Dòng này chưa có đợt kế hoạch nào.</div> : (
        <table className="tbl tbl-dense xo-kh-bang">
          <thead><tr>
            <th>#</th><th>Ngày NM</th><th>Ngày dự kiến</th><th style={{ textAlign: "right" }}>SL KH</th><th>Kết quả so MISA</th><th>Trạng thái MISA</th>
            <th>Phiếu MISA</th><th>Ghi chú</th><th>Ngày tạo</th><th>Ngày sửa / hủy</th>
          </tr></thead>
          <tbody>
            {kq.dot.map((d, i) => {
              const h = d.tt === "HUY"; const tt = TT_KH[d.tt]; const q = Number(d.p.planned_qty) || 0;
              return (
                <tr key={d.p.id} style={h ? { opacity: 0.55 } : undefined}>
                  <td className="muted">{h ? "—" : i + 1}</td>
                  <td className="mono-num" style={h ? { textDecoration: "line-through" } : undefined}>{d.p.loai === "TUAN" ? <span className="badge final" style={{ fontSize: 10 }}>Tuần {Number(String(d.p.tuan).split("W")[1])}</span> : dd(d.p.factory_committed_date)}</td>
                  <td className="mono-num" style={h ? { textDecoration: "line-through" } : { fontWeight: 600 }} title={ngay(d.p.planned_date)}>{dd(d.p.planned_date)}</td>
                  <td className="mono-num" style={{ textAlign: "right" }}>{soLuong(q)}</td>
                  <td className="mono-num">{h ? <span className="muted">—</span> : <>Đã về <b style={{ color: d.ve >= q ? "var(--ok-ink)" : d.ve > 0 ? "#c26400" : undefined }}>{soLuong(d.ve)}</b>/{soLuong(q)}{d.thieu > 0 && <> · thiếu <b style={{ color: "var(--warn-ink)" }}>{soLuong(d.thieu)}</b></>}</>}</td>
                  <td><span className={`badge ${tt.c}`} style={{ fontSize: 11 }}>{tt.l}</span></td>
                  <td style={{ fontSize: 12 }}>{d.phieu.length ? d.phieu.map((x) => <div key={x.phieu.id} title={`${x.phieu.doc_no} · ${ngay(x.phieu.doc_date)} · ${x.phieu.warehouse_name}\nPhiếu nhập ${soLuong(x.phieu.qty_in)}, tính cho đợt này ${soLuong(x.sl)}`}>{x.phieu.doc_no} · {dd(x.phieu.doc_date)} · <b>{soLuong(x.sl)}</b></div>) : <span className="muted">—</span>}</td>
                  <td style={{ fontSize: 12, maxWidth: 220 }}><span title={d.p.ghi_chu ?? ""} style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.p.ghi_chu || <span className="muted">—</span>}</span></td>
                  <td style={{ fontSize: 12 }} title={ngayGio(d.p.created_at)}>{nguoiNgay(d.p.created_at, d.p.created_by)}</td>
                  <td style={{ fontSize: 12 }} title={h ? `Hủy ${ngayGio(d.p.deleted_at)}` : d.p.updated_at ? ngayGio(d.p.updated_at) : ""}>
                    {h ? <span style={{ color: "var(--danger-ink)" }}>Hủy {nguoiNgay(d.p.deleted_at, d.p.deleted_by)}</span> : nguoiNgay(d.p.updated_at, d.p.updated_by)}</td>
                </tr>
              );
            })}
            {kq.ngoaiKh.length > 0 && (
              <tr style={{ background: "#fff6e8" }}>
                <td className="muted">+</td><td colSpan={3}><b>Về ngoài kế hoạch</b></td>
                <td className="mono-num">Về <b>{soLuong(kq.slNgoaiKh)}</b> không thuộc đợt nào</td>
                <td><span className="badge final" style={{ fontSize: 11 }}>Cần bổ sung đợt KH</span></td>
                <td colSpan={4} style={{ fontSize: 12 }}>{kq.ngoaiKh.map((x) => <span key={x.phieu.id} style={{ marginRight: 10 }}>{x.phieu.doc_no} · {dd(x.phieu.doc_date)} · <b>{soLuong(x.sl)}</b></span>)}</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}

const W_HV: Record<string, string> = { tt: "13%", ngay: "70px", so: "10%", kho: "8%", ma: "10%", ten: "17%", sl: "56px", dong: "12%", dot: "9%", gc: "16%", tao: "70px" };

export function TabHangVe({ eo, items, plans, phieu, tim, onMoDong, onXemKh }: {
  eo: any; items: any[]; plans: any[]; phieu: any[]; tim: string; onMoDong: (itemId: number) => void; onXemKh: (itemIds: number[]) => void;
}) {
  const [xemChuan, setXemChuan] = useState(false);
  const ds = useMemo(() => phanLoaiPhieu(phieu, items, plans), [phieu, items, plans]);
  const vanDe = ds.filter((x) => x.tt !== "KHOP");
  const soChuan = ds.length - vanDe.length;
  const rows = xemChuan ? ds : vanDe;
  // dot ke hoach qua ngay ma chua thay phieu MISA (theo dong con hieu luc, con thieu)
  const quaNgay = useMemo(() => {
    const hn = homNayVN();
    return items.filter((i) => i.line_status !== "CANCELLED_LINE" && (i.da_dat ?? 0) < i.current_qty)
      .map((i) => ({ i, n: doiChieuDong(i.id, plans, [], phieu, hn).dot.filter((d) => d.tt === "QUA_NGAY").length })).filter((x) => x.n > 0);
  }, [items, plans, phieu]);
  const dem = new Map<TtPhieu, number>();
  ds.forEach((x) => dem.set(x.tt, (dem.get(x.tt) ?? 0) + 1));
  const ghiChu = (x: DongPhieu) => [
    x.tt === "NGOAI_KH" ? `${soLuong(x.slNgoai)} ngoài kế hoạch` : "",
    x.tt === "VUOT_SL" && x.item ? `Dòng đặt ${soLuong(x.item.current_qty)}, tổng nhập vượt` : "",
    x.tt === "KHONG_KHOP" ? (x.r.match_status === "UNMATCHED" ? "Chưa khớp (PO chưa ban hành / mã lệch)" : "Kho / mã hàng lệch dòng PO") : "",
    x.r.void_reason ? `Lý do hủy: ${x.r.void_reason}` : "", x.r.description ?? "",
  ].filter(Boolean).join(" · ");

  const cols: Col<DongPhieu>[] = [
    { key: "tt", header: "Trạng thái", loc: "chon", gt: (x) => TT_PHIEU[x.tt].l,
      render: (x) => <span className={`badge ${TT_PHIEU[x.tt].c}`} title={TT_PHIEU[x.tt].giai} style={{ fontSize: 11 }}>{TT_PHIEU[x.tt].l}</span> },
    { key: "ngay", header: "Ngày CT", loc: "ngay", gt: (x) => String(x.r.doc_date ?? "").slice(0, 10), render: (x) => <span className="mono-num" title={ngay(x.r.doc_date)}>{ngayNgan(x.r.doc_date)}</span> },
    { key: "so", header: "Số CT", loc: "chu", gt: (x) => x.r.doc_no, render: (x) => <span style={x.r.voided_at ? { textDecoration: "line-through" } : undefined}>{x.r.doc_no}</span> },
    { key: "kho", header: "Kho", loc: "chon", gt: (x) => x.r.warehouse_name ?? "", nhanChon: (v) => (khoGon(v) !== v ? `${khoGon(v)} — ${v}` : v), render: (x) => <Kho t={x.r.warehouse_name} /> },
    { key: "ma", header: "Mã hàng", loc: "chu", gt: (x) => x.r.part_code, render: (x) => <span onClick={(e) => e.stopPropagation()}><PartLink ma={x.r.part_code} /></span> },
    { key: "ten", header: "Tên hàng", loc: "chu", gt: (x) => x.r.part_name ?? "", render: (x) => <span title={x.r.part_name ?? ""}>{x.r.part_name || "—"}</span> },
    { key: "sl", header: "SL", align: "right", loc: "so", gt: (x) => Number(x.r.qty_in) || 0, render: (x) => <b className="mono-num">{soLuong(x.r.qty_in)}</b> },
    { key: "dong", header: "Dòng PO khớp", loc: "chu", gt: (x) => (x.item ? `${x.item.part_code} ${x.item.warehouse}` : ""),
      render: (x) => x.item ? <span onClick={(e) => e.stopPropagation()} title={`${x.item.part_code} · ${x.item.warehouse} · đặt ${soLuong(x.item.current_qty)} · về ${soLuong(x.item.da_dat)}`}><DongLink id={x.item.id} ma={x.item.part_code} /> <span className="muted">đặt {soLuong(x.item.current_qty)}</span></span> : <span className="muted">—</span> },
    { key: "dot", header: "Đợt KH", loc: "chu", gt: (x) => x.dotNgay.map(dd).join(" "),
      render: (x) => x.dotNgay.length ? <span className="mono-num">{x.dotNgay.map(dd).join(", ")}</span> : <span className="muted">—</span> },
    { key: "gc", header: "Ghi chú", loc: "chu", gt: ghiChu, render: (x) => { const g = ghiChu(x); return g ? <span title={g}>{g}</span> : <span className="muted">—</span>; } },
    { key: "tao", header: "Ngày đồng bộ", loc: "ngay", gt: (x) => String(x.r.created_at ?? "").slice(0, 10), render: (x) => <span className="mono-num" title={ngayGio(x.r.created_at)}>{ngayNgan(x.r.created_at)}</span> },
  ];
  const xuat = () => exportRowsToXlsx(rows, [
    { header: "Trạng thái", get: (x) => TT_PHIEU[x.tt].l }, { header: "Ngày CT", get: (x) => x.r.doc_date }, { header: "Số CT", get: (x) => x.r.doc_no },
    { header: "Kho", get: (x) => x.r.warehouse_name }, { header: "Mã hàng", get: (x) => x.r.part_code }, { header: "Tên hàng", get: (x) => x.r.part_name },
    { header: "SL", get: (x) => x.r.qty_in }, { header: "Dòng PO khớp", get: (x) => x.item?.part_code ?? "" }, { header: "Đợt KH", get: (x) => x.dotNgay.join(", ") },
    { header: "Ghi chú", get: ghiChu }, { header: "Ngày đồng bộ", get: (x) => x.r.created_at },
  ], `Hang_ve_MISA_${eo.approval_code || eo.eo_code}.xlsx`, "Hang ve");

  return (
    <>
      <div className="qv-toolbar" style={{ padding: "0 0 8px", borderBottom: 0 }}>
        <span style={{ fontSize: 12.5 }}><b>{ds.length}</b> phiếu MISA liên quan PO · <b style={{ color: vanDe.length ? "var(--danger-ink)" : "var(--ok-ink)" }}>{vanDe.length}</b> có vấn đề · {soChuan} khớp chuẩn</span>
        {(Object.keys(TT_PHIEU) as TtPhieu[]).filter((k) => k !== "KHOP" && dem.get(k)).map((k) => <span key={k} className={`badge ${TT_PHIEU[k].c}`} title={TT_PHIEU[k].giai}>{dem.get(k)} {TT_PHIEU[k].l.toLowerCase()}</span>)}
        {quaNgay.length > 0 && <button className="btn sm ghost" style={{ color: "var(--danger-ink)" }} title="Đợt kế hoạch đã qua ngày dự kiến nhưng chưa thấy phiếu nhập MISA — bấm để mở các dòng này ở tab Linh kiện"
          onClick={() => onXemKh(quaNgay.map((x) => x.i.id))}>⏰ {quaNgay.reduce((s, x) => s + x.n, 0)} đợt KH quá ngày chưa thấy phiếu MISA ({quaNgay.length} dòng) →</button>}
        <span className="sp" />
        {soChuan > 0 && <button className={`btn sm${xemChuan ? " primary" : ""}`} onClick={() => setXemChuan(!xemChuan)}>{xemChuan ? `Ẩn ${soChuan} phiếu khớp chuẩn` : `Xem thêm ${soChuan} phiếu khớp chuẩn`}</button>}
        <button className="btn sm" onClick={xuat} disabled={!rows.length}><I.download width={13} height={13} /> Tải Excel</button>
      </div>
      <DataTable timKiem={false} q={tim} coSo={1200} cols={cols.map((c) => ({ ...c, width: W_HV[c.key] ?? c.width }))} rows={rows} keyOf={(x) => x.r.id} pageSize={10}
        onRowClick={(x) => x.item && onMoDong(x.item.id)}
        rowClass={(x) => (x.tt === "DA_HUY" ? "r-huy" : undefined)}
        empty={ds.length ? (xemChuan ? "Không có phiếu khớp bộ lọc" : `Không có phiếu nào có vấn đề — ${soChuan} phiếu khớp chuẩn (bấm "Xem thêm")`) : eo.approval_code ? "Chưa có phiếu nhập MISA nào cho PO này" : "PO chưa ban hành — chưa có phiếu MISA"} />
    </>
  );
}
