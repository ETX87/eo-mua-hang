import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { Spinner } from "../components/ui";
import { useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { PlanImportModal } from "../components/PlanImportModal";
import { BangDemo, type CotBang, soVN, ngayVN } from "../gd/Bang";
import { nextWeeks, todayISO, weekSat, weekStartOf } from "../lib/excel";
import { maPO, parseWeeklyFile, weeklyTemplate, type Parsed, type PlanLine } from "../lib/planExcel";

/**
 * KE HOACH TUAN KRF - v0.196 dung lai theo demo "krf" (chu he thong 03/12 "Sua lai giao dien Ke hoach tuan KRF"):
 * 1 luoi duy nhat moi dong LK chua ve du (moi PO, hoac 1 PO khi mo tu trang PO ?eo=ID): PO · Ma LK (+ ten) · Kho · NCC · SL dat · Da ve · o nhap tung tuan · Tong tuan · Con lai.
 * Bang Excel dung chung (loc NCC / PO / kho, sap xep, Excel tren thanh tren); thanh viec day: Luu ke hoach · Nhap tu Excel · Tai mau · Them tuan · Hoan tac.
 * Ke hoach theo tuan = item_plan.loai 'TUAN' (nhan Yyy-Wnn, ngay DK = Thu Bay cua tuan); luu = thay toan bo ke hoach tuan cua cac dong da sua (/plans/bulk thay_the).
 */
const so = (v?: string) => Number(String(v ?? "").replace(",", ".")) || 0;
function dsTuan(plans: any[], extra: string[]): string[] {
  const set = new Set<string>([...plans.map((p) => p.tuan).filter(Boolean), ...nextWeeks(todayISO(), 5), ...extra]);
  return [...set].sort((a, b) => weekSat(a).localeCompare(weekSat(b)));
}

export default function KeHoachTuan() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const eoId = sp.get("eo") ? Number(sp.get("eo")) : null;
  const q = useQuery({
    queryKey: ["plan-tuan", eoId ?? "all"],
    queryFn: () => api.get<{ lines: PlanLine[]; plans: any[] }>(`/plans/lines?loai=TUAN&kem_ke_hoach=1&${eoId ? `eo_id=${eoId}` : "pham_vi=cho_hang"}`),
  });
  const lines = q.data?.lines ?? [];
  const plans = useMemo(() => (q.data?.plans ?? []).filter((p: any) => !p.loai || p.loai === "TUAN"), [q.data]);
  const orig = useMemo(() => {
    const m: Record<string, string> = {};
    for (const p of plans) if (p.tuan) m[`${p.eo_item_id}|${p.tuan}`] = String((Number(m[`${p.eo_item_id}|${p.tuan}`]) || 0) + p.planned_qty);
    return m;
  }, [plans]);
  const [cells, setCells] = useState<Record<string, string>>({});
  const [extra, setExtra] = useState<string[]>([]);
  const [errs, setErrs] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [hd, setHd] = useState(false);
  const [imp, setImp] = useState<{ name: string; parsed: Parsed } | null>(null);
  const [busyTpl, setBusyTpl] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => setCells(orig), [orig]);
  const po1 = eoId && lines[0] ? maPO(lines[0]) : null;
  useThanhTren({ tieuDe: "Kế hoạch tuần KRF", phu: po1 ? `PO ${po1}` : "mọi dòng chưa về đủ", back: () => ((window.history.state?.idx ?? 0) > 0 ? nav(-1) : nav("/don-hang")) }, [po1]);

  const tuans = dsTuan(plans, extra);
  const khNgay = (l: PlanLine) => l.da_len_kh - l.da_len_kh_loai;
  const tong = (id: number) => tuans.reduce((s, w) => s + so(cells[`${id}|${w}`]), 0);
  const sua = lines.filter((l) => tuans.some((w) => (cells[`${l.id}|${w}`] ?? "") !== (orig[`${l.id}|${w}`] ?? "")));
  const conLai = (l: PlanLine) => l.current_qty - khNgay(l) - tong(l.id);

  const themTuan = () => { const last = tuans[tuans.length - 1]; setExtra((x) => [...x, nextWeeks(last ? weekSat(last) : todayISO(), 2)[last ? 1 : 0]]); };
  const hoanTac = () => { setCells(orig); setExtra([]); setErrs({}); };
  const luu = async () => {
    const e: Record<number, string> = {};
    for (const l of sua) {
      if (tuans.some((w) => { const v = cells[`${l.id}|${w}`]; return v && (Number.isNaN(Number(v.replace(",", "."))) || so(v) < 0); })) e[l.id] = "Ô không phải số";
      else if (conLai(l) < -1e-9) e[l.id] = `Tổng KH ${soVN(tong(l.id) + khNgay(l))} > SL đặt ${soVN(l.current_qty)}`;
    }
    setErrs(e);
    if (Object.keys(e).length) { toast(`${Object.keys(e).length} dòng chưa hợp lệ (ô đỏ) — chưa lưu`); return; }
    if (!sua.length) { toast("Chưa có thay đổi"); return; }
    const rows = sua.flatMap((l) => {
      const ws = tuans.filter((w) => so(cells[`${l.id}|${w}`]) > 0);
      return ws.length ? ws.map((w) => ({ eo_item_id: l.id, tuan: w, planned_qty: so(cells[`${l.id}|${w}`]) })) : [{ eo_item_id: l.id, tuan: tuans[0], planned_qty: 0 }];
    });
    setBusy(true);
    try {
      await api.post("/plans/bulk", { loai: "TUAN", thay_the: true, nguon: "man_hinh", rows });
      setExtra([]); toast(`Đã lưu kế hoạch tuần ${sua.length} dòng`);
      qc.invalidateQueries({ queryKey: ["plan-tuan"] }); qc.invalidateQueries({ queryKey: ["eo"] });
    } catch (ex: any) {
      const srv: Record<number, string> = {};
      for (const r of ex?.body?.rows ?? []) if (!r.ok && r.eo_item_id) srv[r.eo_item_id] = r.error_text;
      setErrs(srv); toast(Object.keys(srv).length ? "Máy chủ từ chối một số dòng (ô đỏ) — chưa ghi gì" : "Lỗi lưu kế hoạch tuần");
    } finally { setBusy(false); }
  };
  const taiMau = async () => {
    setBusyTpl(true);
    try {
      if (lines.length) weeklyTemplate(lines, plans, tuans, `Ke_hoach_tuan_${po1 ?? "cac_dong_chua_ve_du"}.xlsx`);
    } finally { setBusyTpl(false); }
  };
  const onFile = async (f: File) => { try { setImp({ name: f.name, parsed: await parseWeeklyFile(f) }); } catch { toast("Không đọc được file Excel"); } };

  type R = PlanLine & { po: string };
  const dong: R[] = lines.map((l) => ({ ...l, po: maPO(l) }));
  const cot: CotBang<R>[] = [
    { k: "po", l: "PO", t: "text", r: (l) => <span className="lk mono" style={{ cursor: "pointer" }} onClick={() => nav(`/eo/${l.eo_id}?tab=kh`)}>{l.po}</span>, m: "title" },
    { k: "ma", l: "Mã LK", t: "text", v: (l) => `${l.part_code} ${l.part_name ?? ""}`, m: "sub",
      r: (l) => <><b>{l.part_code}</b><div className="muted" style={{ fontSize: 11.5, maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={l.part_name}>{l.part_name}</div></> },
    { k: "kho", l: "Kho", t: "set", v: (l) => l.warehouse ?? "", m: "meta" },
    { k: "ncc", l: "NCC", t: "set", v: (l) => l.supplier ?? "", m: "sub" },
    { k: "dat", l: "SL đặt", t: "num", al: "r", v: (l) => l.current_qty, m: "meta" },
    { k: "ve", l: "Đã về", t: "num", al: "r", v: (l) => l.da_ve, m: "meta" },
    { k: "khn", l: "KH theo ngày", t: "num", al: "r", v: (l) => khNgay(l) },
    ...tuans.map((w): CotBang<R> => ({
      k: `w_${w}`, l: `Tuần ${Number(w.split("W")[1])}
${ngayVN(weekStartOf(weekSat(w))).slice(0, 5)}–${ngayVN(weekSat(w)).slice(0, 5)}`, t: "num", al: "r",
      v: (l) => so(cells[`${l.id}|${w}`]),
      r: (l) => { const k = `${l.id}|${w}`; const doi = (cells[k] ?? "") !== (orig[k] ?? "");
        return <input className={`inp o-tuan${doi ? " doi" : ""}${errs[l.id] ? " loi" : ""}`} inputMode="decimal" value={cells[k] ?? ""} placeholder="—" title={errs[l.id]}
          onClick={(e) => e.stopPropagation()} onChange={(e) => setCells((c) => ({ ...c, [k]: e.target.value.trim() }))} />; },
    })),
    { k: "tong", l: "Tổng tuần", t: "num", al: "r", v: (l) => tong(l.id), r: (l) => <b>{soVN(tong(l.id))}</b>, m: "amt" },
    { k: "con", l: "Còn lại", t: "num", al: "r", v: (l) => conLai(l), r: (l) => { const c = conLai(l); return <b style={{ color: c < 0 ? "var(--coral-600)" : c > 0 ? "var(--amber-600)" : "var(--teal-600)" }}>{soVN(c)}</b>; } },
  ];

  if (q.isLoading) return <Spinner />;
  return (
    <div className="gd-p">
      <div className="note blue">
        Đơn KH tháng KRF: nhập SL dự kiến về theo tuần (ngày dự kiến tính là <b>Thứ Bảy</b> của tuần). Tổng các tuần ≤ SL còn thiếu.
        {eoId && <> Đang xem <b>PO {po1}</b> · <button className="lnk" onClick={() => setSp({}, { replace: true })}>Xem mọi PO ×</button></>}
        {" "}<button className="lnk" onClick={() => setHd((x) => !x)}>{hd ? "▴ Thu gọn" : "▾ Cách nhập"}</button>
        {hd && <ol style={{ margin: "6px 0 0", paddingLeft: 18, lineHeight: 1.6 }}>
          <li>Lọc bảng theo NCC / PO / kho (phễu trên tiêu đề cột, hoặc ô tìm trên cùng).</li>
          <li>Gõ SL vào ô tuần (ô vàng = đã sửa). "Còn lại" = SL đặt − KH theo ngày − tổng tuần; đỏ = vượt SL đặt, không lưu được.</li>
          <li>Bấm <b>Lưu kế hoạch</b> ở thanh dưới — lưu sẽ thay kế hoạch tuần cũ của các dòng đã sửa; ngày DK của dòng cập nhật theo tuần sớm nhất.</li>
          <li>Nhiều dòng: <b>↓ Tải mẫu Excel</b> (đúng các dòng + tuần đang thấy) → điền → <b>⇪ Nhập từ Excel</b>. Thiếu tuần → <b>+ Thêm tuần</b>.</li>
          <li>Đơn thường (NCC báo ngày từng đợt) nhập theo ngày ở tấm dòng LK › 📅 Kế hoạch nhiều đợt — không cần màn này.</li>
        </ol>}
      </div>
      <BangDemo id={`krf${eoId ? "-po" : ""}`} tieuDe="Kế hoạch theo tuần" cot={cot} dong={dong} khoa={(l) => l.id} max={400} tenFile="ke_hoach_tuan_KRF"
        anMacDinh={["khn"]} trong={eoId ? "PO không có dòng đang hiệu lực." : "Không còn dòng nào chưa về đủ."}
        chanCot={(rs) => ({ dat: soVN(rs.reduce((a, l) => a + l.current_qty, 0)), ve: soVN(rs.reduce((a, l) => a + l.da_ve, 0)), tong: soVN(rs.reduce((a, l) => a + tong(l.id), 0)),
          ...Object.fromEntries(tuans.map((w) => [`w_${w}`, soVN(rs.reduce((a, l) => a + so(cells[`${l.id}|${w}`]), 0))])) })} />
      <div className="muted dt-only" style={{ fontSize: 12, marginTop: 8 }}>Trên điện thoại: nhập theo tuần qua Excel (Tải mẫu → điền → Nhập từ Excel) hoặc mở trên máy tính.</div>
      <ThanhViec buoc="Kế hoạch tuần" vaiTro="KH cung ứng"
        moTa={sua.length ? `${sua.length} dòng đã sửa, chưa lưu — ô đỏ = vượt SL còn thiếu` : "Ô đỏ = vượt SL còn thiếu. Lưu xong, ngày DK từng dòng cập nhật theo kế hoạch tuần"}
        chinh={{ label: busy ? "Đang lưu…" : `Lưu kế hoạch${sua.length ? ` (${sua.length})` : ""} ›`, onClick: luu, tat: busy || !sua.length }}
        phu={[{ label: "⇪ Nhập từ Excel", onClick: () => fileRef.current?.click() }, { label: busyTpl ? "Đang tạo…" : "↓ Tải mẫu Excel", onClick: taiMau },
          { label: "+ Thêm tuần", onClick: themTuan }, ...(sua.length ? [{ label: "Hoàn tác", onClick: hoanTac }] : [])]} />
      <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onFile(f); }} />
      {imp && <PlanImportModal loai="TUAN" fileName={imp.name} parsed={imp.parsed} onClose={() => setImp(null)}
        onDone={(s) => { setImp(null); toast(`Import xong: ${s.so_ghi} ô tuần cho ${s.so_dong_lk} linh kiện${s.so_ke_hoach_cu_thay ? `, thay ${s.so_ke_hoach_cu_thay} mốc tuần cũ` : ""}`); qc.invalidateQueries({ queryKey: ["plan-tuan"] }); }} />}
    </div>
  );
}
