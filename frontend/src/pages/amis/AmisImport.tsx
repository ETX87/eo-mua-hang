import { useSearchParams } from "react-router-dom";
import ReportAmisKhongEo from "../reports/ReportAmisKhongEo";
import { useEffect, useRef, useState } from "react";
import * as XLSX from "xlsx";
import { docSheetAmis } from "../../lib/amisSheet";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { ThanhViec } from "../../components/ThanhViec";
import { PageHeader, Card, StatTile, Modal, Spinner } from "../../components/ui";
import { BangDemo, type CotBang } from "../../gd/Bang";
import { DataTable, PAGE_SIZE, type Col } from "../../components/DataTable";
import { I } from "../../lib/icons";
import { soLuong, ngay, ngayGio, ten } from "../../lib/format";
import { writeBook } from "../../lib/excel";
import { Kho } from "../../lib/kho";
import { EoLink } from "../../components/quickview/QuickView";
import { cotChungTuAmis } from "./cotAmis";
import { ChonNhieu, noiDs } from "../../components/ChonNhieu";

const COLS = ["Mã kho", "Tên kho", "Mã hàng", "Tên hàng", "Ngày hạch toán", "Ngày chứng từ", "Số chứng từ", "ĐVT", "Diễn giải", "Số lượng Nhập", "Số lượng Xuất", "Số lượng Tồn", "TK Kho", "TK đối ứng", "Mã phê duyệt"];

// File mau: sheet dau = dong tieu de dung 15 cot COLS (backend routes/amis.ts doc theo ten cot), khong co dong du lieu
// de tai nham file mau len khong nhap rac; vi du + giai thich o sheet "Huong dan".
const COT_MO_TA: [string, string, string, string][] = [
  ["Mã kho", "", "Mã kho trên MISA", "KHN01"],
  ["Tên kho", "Bắt buộc", "Đúng tên kho trong danh mục (sheet \"Danh sach kho\") — phải trùng kho cần đặt trên EO", "Kho Hà Nội"],
  ["Mã hàng", "Bắt buộc", "Mã hàng MISA — phải trùng mã linh kiện trên EO", "LCD-A52-ORG"],
  ["Tên hàng", "", "Tên hàng", "Màn hình Samsung A52 zin"],
  ["Ngày hạch toán", "", "dd/mm/yyyy hoặc ô ngày Excel", "15/10/2026"],
  ["Ngày chứng từ", "Bắt buộc", "dd/mm/yyyy hoặc ô ngày Excel — chính là NGÀY HÀNG VỀ của dòng EO", "15/10/2026"],
  ["Số chứng từ", "Bắt buộc", "Số phiếu nhập kho", "NK01234"],
  ["ĐVT", "", "Đơn vị tính", "Cái"],
  ["Diễn giải", "", "Diễn giải phiếu", "Nhập hàng NCC Minh Phát"],
  ["Số lượng Nhập", "Bắt buộc", "Số lượng nhập > 0 (dòng xuất / SL nhập trống bị bỏ qua)", "20"],
  ["Số lượng Xuất", "", "Không dùng — để trống", ""],
  ["Số lượng Tồn", "", "Không dùng — để trống", ""],
  ["TK Kho", "", "Tài khoản kho", "1561"],
  ["TK đối ứng", "", "Tài khoản đối ứng", "331"],
  ["Mã phê duyệt", "Bắt buộc", "Mã phê duyệt của EO (3TDO-xxxxxx) — dòng không có mã bị bỏ qua", "3TDO-000123"],
];

/**
 * Man "Nhap AMIS": tab Nhap & doi chieu (ke toan) + tab "Chung tu chua khop" (truoc la bao cao AMIS khong EO,
 * gop v0.051 - ../UI_GOP_2_MAN_HINH.md). /reports/amis-khong-eo chuyen huong ?tab=chua-khop.
 */
export default function AmisImport() {
  const [sp] = useSearchParams();
  // v0.182 (dot 6): 3 man theo menu AMIS (demo amis-nhap / amis-ck / amis-lo)
  const tab = sp.get("tab") === "chua-khop" ? "chua-khop" : sp.get("tab") === "lo" ? "lo" : "nhap";
  return <div className="gd-p">{tab === "nhap" ? <NhapAmis /> : tab === "lo" ? <LoDaNhap /> : <ChuaKhop />}</div>;
}

function AmisCu() {
  const [sp, setSp] = useSearchParams();
  const tab = sp.get("tab") === "chua-khop" ? "chua-khop" : "nhap";
  const dem = useQuery({ queryKey: ["rep-amis-ko-eo"], queryFn: () => api.get<any>("/reports/amis-khong-eo") });
  return (
    <div>
      <PageHeader title="Nhập AMIS" actions={
        <div style={{ display: "flex", gap: 6 }}>
          <button className={`btn sm ${tab === "nhap" ? "primary" : ""}`} onClick={() => setSp({})}><I.upload width={14} height={14} /> Nhập & đối chiếu</button>
          <button className={`btn sm ${tab === "chua-khop" ? "primary" : ""}`} title="Chứng từ AMIS có mã phê duyệt nhưng không khớp dòng EO nào" onClick={() => setSp({ tab: "chua-khop" })}>
            <I.clock width={14} height={14} /> Chứng từ chưa khớp ({soLuong(dem.data?.rows?.length ?? 0)})</button>
        </div>
      } />
      {tab === "nhap" ? <NhapAmis /> : <ReportAmisKhongEo nhung />}
    </div>
  );
}

function NhapAmis() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [docInfo, setDocInfo] = useState<{ dongTieuDe: number; nhanDang: "mau" | "so_chi_tiet"; thieuCot: string[] } | null>(null);
  const [filename, setFilename] = useState("");
  // v0.212: nguon phieu nhap = App 3T Ton Kho (API) thay cho file; null = dang dung file
  const [nguon, setNguon] = useState<any>(null);
  const [dangLay, setDangLay] = useState(false);
  const [loiNguon, setLoiNguon] = useState("");
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"APPEND" | "SYNC">("APPEND");
  const [kyTu, setKyTu] = useState("");
  const [kyDen, setKyDen] = useState("");
  const [khoAll, setKhoAll] = useState(false);
  const [lyDo, setLyDo] = useState("");
  const [check, setCheck] = useState<any>(null);
  const [err, setErr] = useState("");
  const [voidBatch, setVoidBatch] = useState<any>(null);
  const [q, setQ] = useState("");
  const [showVoided, setShowVoided] = useState<"" | "1" | "only">("1");
  // loc tra cuu phia server (2026-11-08): khoang ngay chung tu, kho, trang thai khop
  const [tu, setTu] = useState(""); const [den, setDen] = useState(""); const [khoLoc, setKhoLoc] = useState<string[]>([]); const [khop, setKhop] = useState<string[]>([]);

  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<any>("/users/me") });
  const canEdit = me.data?.vai_tro === "Admin" || me.data?.vai_tro === "Ke toan" || me.data?.la_ke_toan === 1;
  const batches = useQuery({ queryKey: ["amis-batches"], queryFn: () => api.get<any[]>("/amis/batches") });
  const unmatched = useQuery({ queryKey: ["amis-unmatched"], queryFn: () => api.get<{ rows: any[]; total: any }>("/amis/unmatched") });
  const tomtat = useQuery({ queryKey: ["amis-tomtat"], queryFn: () => api.get<any>("/dashboard/amis-tomtat") });
  const kho = useQuery({ queryKey: ["dm-kho"], queryFn: () => api.get<any[]>("/danh-muc/kho") });
  const receipts = useQuery({
    queryKey: ["amis-receipts", q, showVoided, tu, den, khoLoc, khop],
    queryFn: () => api.get<any[]>(`/amis/receipts?${new URLSearchParams({ q: q.trim(), ...(showVoided ? { include_voided: showVoided } : {}), ...(tu ? { tu } : {}), ...(den ? { den } : {}), ...(khoLoc.length ? { kho: noiDs(khoLoc) } : {}), ...(khop.length ? { khop: noiDs(khop) } : {}) })}`),
  });
  const validKho = new Set((kho.data ?? []).filter((k) => k.active).map((k) => k.ten_kho));
  const taiFileMau = () => writeBook("Mau_import_AMIS_MISA.xlsx", [
    { name: "Nhap kho MISA", rows: [COLS], widths: [10, 26, 18, 30, 14, 14, 13, 7, 30, 13, 13, 12, 8, 10, 15] },
    {
      name: "Huong dan",
      rows: [
        ["Cách dùng file mẫu nhập AMIS"],
        ["- Dán dữ liệu phiếu nhập kho xuất từ MISA vào sheet ĐẦU TIÊN \"Nhap kho MISA\", từ dòng 2. Giữ nguyên dòng tiêu đề (tên 15 cột phải đúng như mẫu)."],
        ["- Chỉ nhập các dòng có Mã phê duyệt, Số lượng Nhập > 0 và Tên kho đúng danh mục; dòng khác tự bỏ qua (xem ở bước Xem trước)."],
        ["- Dòng được tính vào EO khi khớp đủ 3 thông tin: Mã phê duyệt + Mã hàng + Tên kho. Ngày chứng từ = ngày hàng về của dòng EO."],
        ["- Tải lại file chồng kỳ cũ không bị nhân đôi: hệ thống tự nhận diện dòng đã nhập (Số CT + Kho + Mã hàng + SL + Ngày CT + Mã phê duyệt)."],
        [],
        ["Cột", "Bắt buộc", "Ý nghĩa", "Ví dụ"],
        ...COT_MO_TA,
        [],
        ["Dòng ví dụ (KHÔNG dán vào sheet Nhap kho MISA)"],
        COLS,
        COT_MO_TA.map((c) => c[3]),
      ],
      widths: [16, 10, 70, 26, 14, 14, 13, 7, 30, 13, 13, 12, 8, 10, 15],
    },
    { name: "Danh sach kho", rows: [["Tên kho (ghi đúng vào cột Tên kho)"], ...(kho.data ?? []).filter((k) => k.active).map((k) => [k.ten_kho])], widths: [50] },
  ]);
  const refreshAll = () => { batches.refetch(); unmatched.refetch(); receipts.refetch(); tomtat.refetch(); };

  const onFile = (f: File) => {
    setNguon(null); setLoiNguon(""); setFilename(f.name); setResult(null); setCheck(null); setErr(""); setKyTu(""); setKyDen("");
    const reader = new FileReader();
    reader.onload = (e) => {
      // dateNF: o ngay Excel -> 'YYYY-MM-DD' (mac dinh SheetJS ra 'm/d/yy' -> lech khoa chong trung / ky)
      const wb = XLSX.read(e.target!.result, { type: "binary", cellDates: true, dateNF: "yyyy-mm-dd" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      // nhan ca file mau lan bao cao goc MISA "So chi tiet vat tu hang hoa" (tieu de bao cao, tieu de 2 tang, cot "Ma PD EO")
      const kq = docSheetAmis(XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: false, dateNF: "yyyy-mm-dd" }) as unknown[][]);
      setDocInfo({ dongTieuDe: kq.dongTieuDe, nhanDang: kq.nhanDang, thieuCot: kq.thieuCot });
      setRows(kq.rows);
    };
    reader.readAsBinaryString(f);
  };

  const layTuKho = async () => {
    setDangLay(true); setLoiNguon("");
    try {
      const res = await api.get<any>("/amis/nguon-kho");
      setResult(null); setCheck(null); setErr(""); setKyTu(""); setKyDen(""); setMode("APPEND"); setDocInfo(null);
      setFilename(`Hệ thống kho ${ngay(res.tu)} – ${ngay(res.den)}`); setNguon(res); setRows(res.rows);
    } catch (e: any) {
      setLoiNguon(e?.body?.thong_bao ?? "Không lấy được dữ liệu từ hệ thống kho. Thử lại sau hoặc tải file.");
    } finally { setDangLay(false); }
  };

  // v0.213: tu dong 30 phut / lan (cron) + nut dong bo ngay
  const dongBo = useQuery({ queryKey: ["amis-dong-bo"], queryFn: () => api.get<any>("/amis/dong-bo") });
  const [dangDongBo, setDangDongBo] = useState(false);
  const [kqDongBo, setKqDongBo] = useState("");
  const dongBoNgay = async () => {
    setDangDongBo(true); setLoiNguon(""); setKqDongBo("");
    try {
      const r = await api.post<any>("/amis/dong-bo", {});
      setKqDongBo(r.them_moi ? `Đã thêm ${soLuong(r.them_moi)} dòng mới.` : "Không có dòng mới.");
      refreshAll();
    } catch (e: any) {
      setLoiNguon(e?.body?.thong_bao ?? "Không đồng bộ được. Thử lại sau hoặc tải file.");
    } finally { setDangDongBo(false); dongBo.refetch(); }
  };
  const tt = dongBo.data;
  const xongHomNay = !!tt && tt.xong_ngay === tt.hom_nay;

  // kiem tra truoc voi he thong ngay khi chon file: dong nao Moi / Da co (trung lan import truoc) / Khoi phuc / Bo qua
  const [pre, setPre] = useState<any>(null);
  useEffect(() => {
    setPre(null);
    if (!rows?.length || !canEdit) return;
    api.post<any>("/amis/import", { filename, rows, mode: "APPEND", dry_run: true }).then(setPre).catch(() => setPre(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, canEdit]);
  const DONG: Record<string, { l: string; c: string }> = {
    moi: { l: "Mới", c: "issued" }, da_co: { l: "Đã có — bỏ qua", c: "nhap" }, khoi_phuc: { l: "Khôi phục", c: "final" },
  };

  const classify = (r: any): "nhap" | "bo" => {
    // dong bo voi dieu kien loc that o backend (routes/amis.ts)
    const str = (k: string) => String(r[k] ?? "").trim();
    const ok = str("Mã phê duyệt") && Number(str("Số lượng Nhập").replace(/,/g, "")) > 0 && validKho.has(str("Tên kho"))
      && str("Mã hàng") && str("Số chứng từ") && str("Ngày chứng từ");
    return ok ? "nhap" : "bo";
  };
  const seNhap = rows?.filter((r) => classify(r) === "nhap").length ?? 0;
  const boQua = (rows?.length ?? 0) - seNhap;

  const payload = (dry: boolean) => ({
    filename, rows, mode, dry_run: dry, nguon: nguon ? "API_KHO" : undefined,
    ky_tu: kyTu || undefined, ky_den: kyDen || undefined, kho: khoAll ? null : undefined, ly_do: lyDo.trim() || undefined,
  });
  // Dong bo lai ky: kiem tra truoc (them moi / khoi phuc / se huy) roi moi cho xac nhan
  const doCheck = async () => {
    if (!rows) return;
    setBusy(true); setErr("");
    try {
      const res = await api.post<any>("/amis/import", payload(true));
      setCheck(res);
      if (!kyTu) setKyTu(res.summary.ky_tu ?? "");
      if (!kyDen) setKyDen(res.summary.ky_den ?? "");
    } catch (e: any) {
      setErr(e?.body?.error === "BAD_PERIOD" ? "Kỳ không hợp lệ (từ ngày phải ≤ đến ngày)." : "Lỗi kiểm tra file.");
    } finally { setBusy(false); }
  };
  const doImport = async () => {
    if (!rows) return;
    if (mode === "SYNC" && !lyDo.trim()) return setErr("Nhập lý do đồng bộ lại (vd: kế toán sửa chứng từ NK0123 trên MISA).");
    setBusy(true); setErr("");
    try {
      const res = await api.post("/amis/import", payload(false));
      setResult(res); setCheck(null); setPre(null);
      refreshAll();
    } catch (e: any) {
      setErr(e?.body?.error === "REASON_REQUIRED" ? "Nhập lý do." : "Lỗi nhập dữ liệu.");
    } finally { setBusy(false); }
  };

  const actReceipt = async (r: any, act: "void" | "restore") => {
    const lyDoX = prompt(act === "void"
      ? `Hủy chứng từ ${r.doc_no} · ${r.part_code} · SL ${r.qty_in}?\nNhập lý do (bắt buộc):`
      : `Khôi phục chứng từ ${r.doc_no} · ${r.part_code}?\nNhập lý do (bắt buộc):`);
    if (!lyDoX?.trim()) return;
    try {
      await api.post(`/amis/receipts/${r.id}/${act}`, { ly_do: lyDoX.trim() });
      refreshAll();
    } catch { alert("Lỗi cập nhật chứng từ."); }
  };

  const previewCols: Col<any>[] = [
    { key: "st", header: "Trạng thái", render: (r) => {
      const d: string | undefined = pre?.dong?.[r.__i];
      if (d) {
        if (d.startsWith("bo:")) return <span className="badge nhap" title={d.slice(3)}>Bỏ qua: {d.slice(3)}</span>;
        return <span className={`badge ${DONG[d]?.c ?? "nhap"}`}>{DONG[d]?.l ?? d}</span>;
      }
      const c = classify(r);
      return <span className={`badge ${c === "nhap" ? "issued" : "nhap"}`}>{c === "nhap" ? "Sẽ nhập" : "Bỏ qua"}</span>;
    } },
    ...COLS.map((c) => ({ key: c, header: c, align: /Số lượng/.test(c) ? "right" as const : undefined, render: (r: any) => /Ngày/.test(c) ? ngay(r[c]) : String(r[c] ?? "") })),
  ];
  const receiptCols: Col<any>[] = cotChungTuAmis();
  const canXemCols: Col<any>[] = [
    { key: "ly_do", header: "Lý do", render: (r) => <span className="badge final">{r.ly_do}</span> },
    { key: "doc_no", header: "Số chứng từ", render: (r) => r.doc_no },
    { key: "doc_date", header: "Ngày CT", render: (r) => ngay(r.doc_date) },
    { key: "approval_code_raw", header: "Mã phê duyệt", render: (r) => r.approval_code_raw },
    { key: "part_code", header: "Mã hàng", render: (r) => r.part_code },
    { key: "part_name", header: "Tên hàng", render: (r) => r.part_name },
    { key: "warehouse_name", header: "Kho", render: (r) => r.warehouse_name },
    { key: "qty_in", header: "SL nhập", align: "right", render: (r) => soLuong(r.qty_in) },
  ];

  const scrollUpload = () => document.getElementById("amis-upload")?.scrollIntoView({ behavior: "smooth", block: "center" });

  // v0.176 (giai doan 4): luong 3 buoc + THANH VIEC GHIM DAY (nut chinh doi theo buoc)
  const buoc = result ? 3 : rows ? 2 : 1;
  const chonFile = () => fileRef.current?.click();
  const nutLay = { label: dangDongBo ? "Đang đồng bộ…" : "Đồng bộ ngay ›", onClick: dongBoNgay, tat: dangDongBo || dangLay };
  const soMoi: number = pre ? pre.summary.them_moi + pre.summary.khoi_phuc : seNhap;
  const tv = buoc === 1
    ? { b: "Bước 1 · Lấy phiếu nhập", m: loiNguon ? <span style={{ color: "var(--danger-ink)" }}>{loiNguon}</span> : kqDongBo || "Tự đồng bộ từ hệ thống kho mỗi 30 phút đến khi có dữ liệu trong ngày", c: canEdit ? nutLay : null }
    : buoc === 2
      ? { b: "Bước 2 · Xem trước & kiểm tra", m: err ? <span style={{ color: "var(--danger-ink)" }}>{err}</span> : `${filename} · ${soLuong(soMoi)} dòng ${pre ? "mới" : "sẽ nhập"} · ${soLuong(rows!.length - soMoi)} bỏ qua${nguon?.can_xem.length ? ` · ${soLuong(nguon.can_xem.length)} cần xem lại` : ""}${mode === "SYNC" ? " · chế độ đồng bộ lại kỳ" : ""}`,
        c: !canEdit ? null : mode === "APPEND" ? { label: busy ? "Đang nhập…" : "Nhập dữ liệu ›", onClick: doImport, tat: busy || soMoi === 0 }
          : !check ? { label: busy ? "Đang kiểm tra…" : "Kiểm tra thay đổi ›", onClick: doCheck, tat: busy || seNhap === 0 }
          : { label: "Xác nhận đồng bộ ›", onClick: doImport, tat: busy } }
      : { b: "Bước 3 · Đã ghi nhận", m: `Đã nhập xong ${filename} — hàng về đã khớp vào các dòng EO`, c: canEdit ? nutLay : null };
  return (
    <div>
      <ThanhViec hienPhu={2} buoc={tv.b} vaiTro={canEdit ? "Kế toán" : "Chỉ xem"} moTa={tv.m} chinh={tv.c}
        phu={[...(canEdit ? [{ label: dangLay ? "Đang lấy…" : "Xem trước", onClick: layTuKho }] : []), { label: "↓ Tải file mẫu", onClick: taiFileMau }, ...(canEdit ? [{ label: rows ? "Chọn file khác" : "Chọn file", onClick: chonFile }] : [])]} />
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="fhead"><h3>Các bước</h3></div>
        <div className="flow">
          {["1 · Lấy phiếu nhập", "2 · Đối chiếu với EO", "3 · Ghi nhận hàng về"].map((l, i) => { const tt = i + 1 < buoc || buoc === 3 ? "done" : i + 1 === buoc ? "cur" : ""; return (
            <div key={l} className={`st ${tt}`}><div className="dot">{tt === "done" ? "✓" : i + 1}</div><div className="k">{i + 1}</div><div className="nm">{l}</div>
              <div className="dl">{i === 0 && filename ? filename : i === 1 && rows ? `${soLuong(seNhap)} chứng từ` : ""}</div></div>); })}
        </div>
        <div className="fsum"><b>{["Bước 1 · Lấy phiếu nhập", "Bước 2 · Đối chiếu", "Bước 3 · Ghi nhận"][buoc - 1]}</b>{rows && <span>{soLuong(rows.length)} chứng từ</span>}</div>
      </div>

      {/* Tong quan doi chieu */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
          <StatTile label="Tổng cần nhập" value={soLuong(tomtat.data?.tong)} tint="var(--brand-yellow-soft)" />
          <StatTile label="Đã nhập" value={<span style={{ color: "var(--ok)" }}>{soLuong(tomtat.data?.da_nhap)}</span>} />
          <StatTile label="Chưa nhập" value={<span style={{ color: "var(--danger)" }}>{soLuong(tomtat.data?.chua_nhap)}</span>} />
        </div>
        <strong style={{ fontSize: 13.5 }}>Danh sách chờ nhập</strong>
        <div style={{ marginTop: 10, display: "flex", flexDirection: "column" }}>
          {(tomtat.data?.danh_sach_cho ?? []).length === 0 && <div className="muted" style={{ fontSize: 12.5, padding: "8px 0" }}>Tất cả dòng đã đối chiếu AMIS.</div>}
          {(tomtat.data?.danh_sach_cho ?? []).map((r: any) => (
            <div key={r.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "9px 0", borderBottom: "1px solid var(--border)" }}>
              <span className="cell-link" style={{ minWidth: 110 }} title={r.eo_code}>{r.approval_code || r.eo_code}</span>
              <span className="muted" style={{ fontSize: 12.5, flex: 1 }}>{soLuong(r.so_dong_thieu)} dòng</span>
              <span className="muted" style={{ fontSize: 12.5 }}>{ngay(r.issued_at)}</span>
              <button className="btn primary sm" onClick={scrollUpload}>Nhập</button>
            </div>
          ))}
        </div>
      </Card>

      {/* B1 upload */}
      <Card style={{ marginBottom: 16 }} >
        <div id="amis-upload" />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <strong style={{ fontSize: 14 }}>1. Lấy phiếu nhập</strong>
          <button className="btn sm" onClick={taiFileMau}><I.download width={14} height={14} /> Tải file mẫu</button>
        </div>
        {(
          <div style={{ marginTop: 10, background: "var(--panel-2)", borderRadius: 14, padding: 12, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 220 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ fontWeight: 600 }}>Đồng bộ từ hệ thống kho</span>
                {tt && <span className={`badge ${xongHomNay ? "issued" : tt.loi ? "reject" : "final"}`}>{xongHomNay ? "Hôm nay đã xong" : tt.loi ? "Lỗi, sẽ thử lại" : "Đang chờ dữ liệu hôm nay"}</span>}
              </div>
              <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>Tự kiểm tra 30 phút một lần, có dữ liệu nạp trong ngày thì dừng đến hôm sau. Dữ liệu nạp thêm sau đó: bấm Đồng bộ ngay.</div>
              {tt?.luc_lay && <div style={{ fontSize: 12.5, marginTop: 4 }}>Lần lấy gần nhất {ngayGio(tt.luc_lay)} ({tt.kieu === "tu_dong" ? "tự động" : "bấm tay"}): thêm <b>{soLuong(tt.them_moi)}</b> dòng{tt.can_xem > 0 && <> · <b>{soLuong(tt.can_xem)}</b> dòng cần xem lại</>}</div>}
              {tt?.luc_kiem && <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>Kiểm tra lúc {ngayGio(tt.luc_kiem)}</div>}
              {tt?.loi && !loiNguon && <div style={{ fontSize: 12.5, marginTop: 4, color: "var(--danger-ink)" }}>{tt.loi}</div>}
              {kqDongBo && <div role="status" style={{ fontSize: 12.5, marginTop: 4, color: "var(--ok)" }}>{kqDongBo}</div>}
              {nguon && <div style={{ fontSize: 12.5, marginTop: 4 }}>Đã lấy <b>{soLuong(nguon.tong)}</b> dòng · dữ liệu đến {ngay(nguon.du_lieu_den?.ngayMoiNhat)}</div>}
              {loiNguon && <div role="alert" style={{ fontSize: 12.5, marginTop: 4, color: "var(--danger-ink)" }}>{loiNguon}</div>}
            </div>
            {canEdit && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button className="btn" disabled={dangLay || dangDongBo} onClick={layTuKho}>{dangLay ? "Đang lấy…" : "Xem trước"}</button>
              <button className="btn primary" disabled={dangLay || dangDongBo} onClick={dongBoNgay}>{dangDongBo ? "Đang đồng bộ…" : "Đồng bộ ngay"}</button>
            </div>}
          </div>
        )}
        <div
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]); }}
          className="drop" style={{ marginTop: 10, cursor: "pointer" }}
        >
          <I.upload width={26} height={26} style={{ color: "var(--text-muted)" }} />
          <div style={{ marginTop: 8, fontWeight: 600 }}>Kéo file Excel MISA vào đây (.xlsx)</div>
          <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>Nhận file mẫu hoặc xuất thẳng báo cáo MISA "Sổ chi tiết vật tư hàng hóa". Chỉ nhập dòng có Mã phê duyệt (cột "Mã PD EO"), SL Nhập &gt; 0, kho hợp lệ.</div>
          <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
            Sheet đầu tiên: <b>file mẫu</b> (dòng 1 là tiêu đề) hoặc báo cáo MISA <b>Sổ chi tiết vật tư hàng hóa</b> xuất thẳng — hệ thống tự tìm dòng tiêu đề, bỏ dòng "Tổng cộng".
            Bắt buộc: Tên kho · Mã hàng · Ngày chứng từ · Số chứng từ · Số lượng Nhập · Mã phê duyệt.
          </div>
          {filename && !nguon && <div style={{ marginTop: 8, fontSize: 12.5 }}>Đã chọn: <b>{filename}</b>
            {docInfo && <span className="muted"> · {docInfo.nhanDang === "so_chi_tiet" ? `nhận dạng: báo cáo MISA "Sổ chi tiết" (tiêu đề cột ở dòng ${docInfo.dongTieuDe})` : "nhận dạng: file mẫu"} · {soLuong(rows?.length ?? 0)} dòng dữ liệu</span>}</div>}
          {docInfo && docInfo.thieuCot.length > 0 && (
            <div style={{ marginTop: 6, fontSize: 12.5, color: "var(--danger-ink)", background: "#fff2f1", borderRadius: 10, padding: "6px 10px" }}>
              Không tìm thấy cột: <b>{docInfo.thieuCot.join(", ")}</b> — kiểm tra tên cột trong file (mã phê duyệt có thể đặt tên "Mã phê duyệt" hoặc "Mã PD EO").
            </div>
          )}
        </div>
        <input ref={fileRef} type="file" accept=".xlsx,.xls" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onFile(f); }} />
      </Card>

      {/* B2 preview */}
      {rows && (
        <Card style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <strong style={{ fontSize: 14 }}>2. Xem trước &amp; kiểm tra</strong>
            {canEdit && (mode === "APPEND"
              ? <button className="btn primary" disabled={busy || soMoi === 0} onClick={doImport}>{busy ? "Đang nhập…" : "Nhập dữ liệu"}</button>
              : <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn" disabled={busy || seNhap === 0} onClick={doCheck}>{busy ? "Đang kiểm tra…" : "Kiểm tra thay đổi"}</button>
                  <button className="btn primary" disabled={busy || !check} onClick={doImport}>Xác nhận đồng bộ</button>
                </div>)}
          </div>
          {nguon && err && <div role="alert" style={{ color: "var(--danger-ink)", marginBottom: 10 }}>{err}</div>}
          {canEdit && !nguon && (
            <div style={{ background: "var(--panel-2)", borderRadius: 14, padding: 12, marginBottom: 12, fontSize: 13 }}>
              <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
                <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <input type="radio" checked={mode === "APPEND"} onChange={() => { setMode("APPEND"); setCheck(null); }} />
                  <b>Thêm mới</b> <span className="muted">— chỉ thêm chứng từ chưa có (dùng hằng ngày)</span>
                </label>
                <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <input type="radio" checked={mode === "SYNC"} onChange={() => { setMode("SYNC"); setCheck(null); }} />
                  <b>Đồng bộ lại kỳ</b> <span className="muted">— chứng từ MISA đã sửa / xóa: thay dữ liệu của kỳ bằng file này</span>
                </label>
              </div>
              {mode === "SYNC" && (
                <div style={{ marginTop: 10, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
                  <div><label className="field-label">Kỳ từ ngày CT</label><input className="input" type="date" value={kyTu} onChange={(e) => { setKyTu(e.target.value); setCheck(null); }} /></div>
                  <div><label className="field-label">đến ngày CT</label><input className="input" type="date" value={kyDen} onChange={(e) => { setKyDen(e.target.value); setCheck(null); }} /></div>
                  <div><label className="field-label">Phạm vi kho</label>
                    <select className="select" value={khoAll ? "all" : "file"} onChange={(e) => { setKhoAll(e.target.value === "all"); setCheck(null); }}>
                      <option value="file">Chỉ các kho có trong file</option><option value="all">Tất cả kho</option>
                    </select>
                  </div>
                  <div style={{ flex: 1, minWidth: 260 }}><label className="field-label">Lý do <span className="req">*</span></label>
                    <input className="input" value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="vd: Kế toán sửa SL chứng từ NK0123 trên MISA" />
                  </div>
                  <div className="muted" style={{ fontSize: 12, width: "100%" }}>
                    Để trống kỳ = tự lấy ngày chứng từ nhỏ nhất – lớn nhất trong file. Xuất MISA đủ cả kỳ (không lọc bớt),
                    vì chứng từ trong kỳ + phạm vi kho mà không có trong file sẽ bị đánh dấu hủy.
                  </div>
                </div>
              )}
              {err && <div style={{ color: "var(--danger)", marginTop: 8 }}>{err}</div>}
              {check && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                    <span className="badge nhap">Kỳ {ngay(check.summary.ky_tu)} – {ngay(check.summary.ky_den)} · {check.summary.kho ? `${check.summary.kho.length} kho` : "tất cả kho"}</span>
                    <span className="badge issued">Thêm mới {soLuong(check.summary.them_moi)}</span>
                    <span className="badge nhap">Giữ nguyên {soLuong(check.summary.giu_nguyen)}</span>
                    {check.summary.khoi_phuc > 0 && <span className="badge final">Khôi phục {soLuong(check.summary.khoi_phuc)}</span>}
                    <span className={`badge ${check.summary.se_huy ? "reject" : "nhap"}`}>Sẽ hủy {soLuong(check.summary.se_huy)}</span>
                  </div>
                  {check.huy.length > 0 && <DataTable cols={receiptCols} rows={check.huy} keyOf={(r) => r.id} pageSize={PAGE_SIZE} />}
                </div>
              )}
            </div>
          )}
          <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
            <StatTile label="Tổng dòng" value={soLuong(rows.length)} />
            {pre ? <>
              <StatTile label="Mới — sẽ nhập" value={soLuong(pre.summary.them_moi)} tint="#effaf1" />
              <StatTile label="Đã có (trùng lần trước)" value={soLuong(pre.summary.giu_nguyen)} tint="#f5f5f7" />
              {pre.summary.khoi_phuc > 0 && <StatTile label="Khôi phục (đã hủy trước đó)" value={soLuong(pre.summary.khoi_phuc)} tint="#e8f1fc" />}
              <StatTile label="Bỏ qua" value={soLuong(pre.summary.skipped)} tint="#f5f5f7" />
            </> : <>
              <StatTile label="Sẽ nhập" value={soLuong(seNhap)} tint="#effaf1" />
              <StatTile label="Bỏ qua" value={soLuong(boQua)} tint="#f5f5f7" />
            </>}
          </div>
          {pre && Object.keys(pre.summary.ly_do_bo ?? {}).length > 0 && (
            <div className="muted" style={{ fontSize: 12.5, marginBottom: 10 }}>
              Bỏ qua: {Object.entries(pre.summary.ly_do_bo).map(([k, v]) => `${k} (${soLuong(v as number)})`).join(" · ")}
            </div>
          )}
          {nguon?.can_xem.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              <strong style={{ fontSize: 13.5 }}>Cần xem lại — không nhập ({soLuong(nguon.can_xem.length)})</strong>
              <div className="muted" style={{ fontSize: 12, margin: "2px 0 8px" }}>Các dòng này khác với dữ liệu trong app. Đối chiếu với AMIS; nếu app sai thì hủy dòng cũ ở phần tra cứu rồi lấy lại dữ liệu.</div>
              <DataTable cols={canXemCols} rows={nguon.can_xem} keyOf={(_r, i) => i} pageSize={PAGE_SIZE} />
            </div>
          )}
          {nguon?.sua_ma_po > 0 && <div className="muted" style={{ fontSize: 12.5, marginBottom: 8 }}>{soLuong(nguon.sua_ma_po)} dòng gõ mã PO "3TD0" (số 0) đã được đọc là "3TDO".</div>}
          {!nguon && <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
            File tải lại chồng lấn kỳ cũ không sao: mỗi dòng có ID tự sinh từ Số CT + Kho + Mã hàng + SL nhập + Ngày CT + Mã phê duyệt,
            dòng đã nhập trước đó tự bỏ qua. Chứng từ đã <b>sửa</b> trên MISA (đổi SL / ngày / mã…) là ID mới — dùng "Đồng bộ lại kỳ" để hủy dòng cũ.
          </div>}
          <DataTable cols={previewCols} rows={rows.map((r, i) => ({ ...r, __i: i }))} keyOf={(_r, i) => i} pageSize={PAGE_SIZE} />
        </Card>
      )}

      {/* B3 result */}
      {result && (
        <Card style={{ marginBottom: 16 }}>
          <strong style={{ fontSize: 14 }}>3. Kết quả import</strong>
          <div style={{ display: "flex", gap: 12, marginTop: 10 }}>
            <StatTile label="Đã nhập" value={soLuong(result.inserted)} tint="#effaf1" />
            <StatTile label="Trùng" value={soLuong(result.duplicate)} tint="#fff6e8" />
            <StatTile label="Bỏ qua" value={soLuong(result.skipped)} tint="#f5f5f7" />
            {result.restored > 0 && <StatTile label="Khôi phục" value={soLuong(result.restored)} tint="#e8f1fc" />}
            {result.voided > 0 && <StatTile label="Đã hủy (đồng bộ)" value={soLuong(result.voided)} tint="#fff2f1" />}
          </div>
        </Card>
      )}

      {/* v0.187 (bug chu he thong 02/12): cot luoi co the co lai (minmax 0) + bang cuon ngang TRONG the + hep thi xep doc - truoc "1fr 1fr" de bang rong day the phai tran ra ngoai */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 560px), 1fr))", gap: 16 }}>
        <Card style={{ minWidth: 0, overflowX: "auto" }}>
          <strong style={{ fontSize: 14 }}>Lịch sử import</strong>
          <DataTable
            cols={[
              { key: "f", header: "File", render: (r) => r.source_filename || "—" },
              { key: "u", header: "Người nhập", render: (r) => ten(r.imported_by) },
              { key: "t", header: "Thời gian", render: (r) => ngay(r.imported_at) },
              { key: "i", header: "Đã nhập", align: "right", render: (r) => soLuong(r.inserted_count) },
              { key: "d", header: "Trùng", align: "right", render: (r) => soLuong(r.duplicate_count) },
              { key: "m", header: "Chế độ", render: (r) => r.cancelled_at
                ? <span className="badge reject" title={`${ten(r.cancelled_by)} · ${ngayGio(r.cancelled_at)} · ${r.cancel_reason ?? ""}`}>Đã hủy lô</span>
                : r.mode === "SYNC" ? <span className="badge final" title={r.ghi_chu ?? ""}>Đồng bộ {ngay(r.ky_tu)}–{ngay(r.ky_den)} · hủy {r.voided_count}</span>
                : "Thêm mới" },
              { key: "x", header: "", render: (r) => canEdit && !r.cancelled_at && r.inserted_count > 0
                ? <button className="btn ghost sm danger" title="Hủy các dòng do lô này thêm vào" onClick={() => setVoidBatch(r)}>Hủy lô</button> : null },
            ]}
            rows={batches.data ?? []} keyOf={(r) => r.id} pageSize={PAGE_SIZE} empty="Chưa có lần import nào."
          />
        </Card>
        <Card style={{ minWidth: 0, overflowX: "auto" }}>
          <strong style={{ fontSize: 14 }}>AMIS chưa ghép được EO</strong>
          <div className="muted" style={{ fontSize: 12, margin: "4px 0 8px" }}>
            Tổng SL {soLuong(unmatched.data?.total?.so_luong_nhap)} · {soLuong(unmatched.data?.total?.so_dong)} dòng
          </div>
          <DataTable
            cols={cotChungTuAmis()}
            rows={unmatched.data?.rows ?? []} keyOf={(_r, i) => i} pageSize={PAGE_SIZE} empty="Không có dòng AMIS lệch EO."
          />
        </Card>
      </div>

      <Card style={{ marginTop: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
          <strong style={{ fontSize: 14 }}>Tra cứu &amp; hủy chứng từ AMIS</strong>
          <input className="input tb" style={{ width: 260 }} placeholder="Số CT / mã hàng / mã 3TDO / tên hàng..." value={q} onChange={(e) => setQ(e.target.value)} />
          <input className="input tb" type="date" style={{ width: 140 }} title="Ngày chứng từ từ" value={tu} onChange={(e) => setTu(e.target.value)} />
          <span className="muted">→</span>
          <input className="input tb" type="date" style={{ width: 140 }} title="Ngày chứng từ đến" value={den} onChange={(e) => setDen(e.target.value)} />
          <ChonNhieu width={190} placeholder="Mọi kho" title="Kho" value={khoLoc} onChange={setKhoLoc}
            options={(kho.data ?? []).map((k: any) => ({ v: k.ten_kho, l: `${k.ma_kho ? `${k.ma_kho} — ` : ""}${k.ten_kho}` }))} />
          <ChonNhieu width={170} placeholder="Mọi trạng thái khớp" title="Trạng thái khớp EO" value={khop} onChange={setKhop}
            options={[{ v: "MATCHED_EO", l: "Khớp dòng EO" }, { v: "CODE_ONLY_NO_LINE", l: "Có mã PO, không khớp dòng" }, { v: "UNMATCHED", l: "Không khớp" }]} />
          <select className="select tb" style={{ width: 190 }} value={showVoided} onChange={(e) => setShowVoided(e.target.value as any)}>
            <option value="1">Tất cả (cả đã hủy)</option><option value="">Chỉ chứng từ đang tính</option><option value="only">Chỉ chứng từ đã hủy</option>
          </select>
          <span className="muted" style={{ fontSize: 12 }}>1.000 dòng mới nhất khớp bộ lọc · bấm mã phê duyệt / mã hàng / khớp để mở nhanh PO, linh kiện, dòng đặt; lọc thêm trên tiêu đề cột. Chứng từ đã hủy không tính vào EO / báo cáo; import lại đúng chứng từ sẽ tự khôi phục.</span>
        </div>
        <DataTable
          cols={[
            ...receiptCols.slice(0, 4),
            { key: "t", header: "Tên hàng", loc: "chu", gt: (r) => r.part_name, render: (r) => r.part_name || "" },
            ...receiptCols.slice(4),
            { key: "e", header: "Khớp EO", loc: "chon", gt: (r) => r.voided_at ? "Đã hủy" : r.eo_code ? "Khớp dòng EO" : r.match_status === "CODE_ONLY_NO_LINE" ? "Có mã, không có dòng" : "Không khớp",
              render: (r) => r.voided_at
              ? <span className="badge reject" title={`${ten(r.voided_by)} · ${ngayGio(r.voided_at)}`}>Đã hủy: {r.void_reason}</span>
              : r.eo_code ? <span style={{ display: "inline-flex", gap: 6 }}>
                  <EoLink id={r.eo_id} title="Mở PO">{r.approval_code || r.eo_code}</EoLink>
</span>
              : r.match_status === "CODE_ONLY_NO_LINE" ? <span className="badge final">Có mã, không có dòng</span> : <span className="muted">Không khớp</span> },
            { key: "x", header: "", render: (r) => !canEdit ? null : r.voided_at
              ? <button className="btn ghost sm" onClick={() => actReceipt(r, "restore")}>Khôi phục</button>
              : <button className="btn ghost sm danger" onClick={() => actReceipt(r, "void")}>Hủy</button> },
          ]}
          rows={receipts.data ?? []} keyOf={(r) => r.id} pageSize={PAGE_SIZE} empty="Không có chứng từ khớp."
        />
      </Card>

      {voidBatch && <VoidBatchModal batch={voidBatch} onClose={() => setVoidBatch(null)} onDone={() => { setVoidBatch(null); refreshAll(); }} />}
    </div>
  );
}

export function VoidBatchModal({ batch, onClose, onDone }: { batch: any; onClose: () => void; onDone: () => void }) {
  const [lyDo, setLyDo] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (!lyDo.trim()) return setErr("Nhập lý do.");
    setBusy(true); setErr("");
    try { await api.post(`/amis/batches/${batch.id}/void`, { ly_do: lyDo.trim() }); onDone(); }
    catch (e: any) { setErr(e?.body?.error === "ALREADY_CANCELLED" ? "Lô này đã hủy." : "Lỗi hủy lô."); setBusy(false); }
  };
  return (
    <Modal title={`Hủy lô import #${batch.id}`} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Đóng</button><button className="btn danger" disabled={busy} onClick={run}>Hủy {soLuong(batch.inserted_count)} dòng</button></>}>
      <div style={{ fontSize: 13, marginBottom: 10 }}>
        File <b>{batch.source_filename || "—"}</b> · {ten(batch.imported_by)} · {ngayGio(batch.imported_at)}
      </div>
      <div className="muted" style={{ fontSize: 12.5, marginBottom: 10 }}>
        Các dòng do lần import này thêm vào sẽ được đánh dấu hủy (không xóa) và không còn tính vào EO / báo cáo.
        Dòng trùng với lần import trước không bị ảnh hưởng. Sau đó import lại file đúng — chứng từ trùng khớp sẽ tự khôi phục.
      </div>
      <label className="field-label">Lý do <span className="req">*</span></label>
      <input className="input" value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="vd: chọn nhầm file kỳ tháng 8" />
      {err && <div style={{ color: "var(--danger)", fontSize: 12.5, marginTop: 8 }}>{err}</div>}
    </Modal>
  );
}

/** v0.182 LO DA NHAP (demo amis-lo): bang lo import AMIS (lo #, tep, ngay, nguoi, so dong, trang thai) + Huy lo. */
function LoDaNhap() {
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<any>("/users/me") });
  const q = useQuery({ queryKey: ["amis-batches"], queryFn: () => api.get<any[]>("/amis/batches") });
  const [huy, setHuy] = useState<any | null>(null);
  const canEdit = ["Admin", "Ke toan"].includes(me.data?.vai_tro ?? "");
  const rows = (q.data ?? []).map((r) => ({ ...r, lo: r.id, file: r.source_filename || "—", ngay: String(r.imported_at ?? "").slice(0, 10), nguoi: ten(r.imported_by),
    n: r.inserted_count ?? 0, tt: r.cancelled_at ? "Đã hủy" : "Đã ghi nhận" }));
  type R = (typeof rows)[number];
  const cot: CotBang<R>[] = [
    { k: "lo", l: "Lô #", t: "num", r: (r) => <b>#{r.lo}</b>, m: "title" }, { k: "file", l: "Tệp", t: "text", m: "sub" }, { k: "ngay", l: "Ngày nhập", t: "date", m: "meta" },
    { k: "nguoi", l: "Người nhập", t: "set", m: "sub" }, { k: "n", l: "Số dòng", t: "num", al: "r", m: "amt" },
    { k: "tt", l: "Trạng thái", t: "set", r: (r) => <span className={`badge ${r.tt === "Đã hủy" ? "b-err" : "b-ok"}`}>{r.tt}</span>, m: "badge" },
    { k: "act", l: "", r: (r) => (canEdit && r.tt !== "Đã hủy" && r.n > 0 ? <button className="btn sm warn-o" onClick={(e) => { e.stopPropagation(); setHuy(r); }}>Hủy lô</button> : null) },
  ];
  if (q.isLoading) return <Spinner />;
  return <>
    <BangDemo id="amislo" tieuDe="Lô import AMIS" cot={cot} dong={rows} khoa={(r) => r.lo} tenFile="lo_import_amis" />
    {huy && <VoidBatchModal batch={huy} onClose={() => setHuy(null)} onDone={() => { setHuy(null); q.refetch(); }} />}
  </>;
}

/** v0.182 CHUNG TU CHUA KHOP (demo amis-ck): chung tu AMIS co ma phe duyet nhung khong khop dong EO nao + Huy CT. */
function ChuaKhop() {
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<any>("/users/me") });
  const q = useQuery({ queryKey: ["rep-amis-ko-eo"], queryFn: () => api.get<any>("/reports/amis-khong-eo") });
  const canEdit = ["Admin", "Ke toan"].includes(me.data?.vai_tro ?? "");
  const huyCt = async (r: any) => {
    const ly = prompt(`Lý do hủy chứng từ ${r.doc_no}:`); if (!ly?.trim() || !r.id) return;
    try { await api.post(`/amis/receipts/${r.id}/void`, { ly_do: ly.trim() }); q.refetch(); } catch { alert("Không hủy được chứng từ."); }
  };
  const rows = ((q.data?.rows ?? []) as any[]).map((r, i) => ({ ...r, _k: r.id ?? i, ct: r.doc_no, ngay: String(r.doc_date ?? "").slice(0, 10), mpd: r.approval_code_raw, ma: r.part_code,
    sl: r.qty_in, ly: r.mau_ly ?? "Mã LK / kho không khớp dòng EO" }));
  type R = (typeof rows)[number];
  const cot: CotBang<R>[] = [
    { k: "ct", l: "Số CT", t: "text", m: "title" }, { k: "ngay", l: "Ngày CT", t: "date", m: "meta" }, { k: "mpd", l: "Mã phê duyệt", t: "text", m: "sub" },
    { k: "ma", l: "Mã LK", t: "text", m: "sub" }, /* v0.187 cot Kho sau Ten LK (chu he thong 02/12) */ { k: "kho", l: "Kho", t: "set", v: (r) => r.warehouse_name ?? "", m: "meta" }, { k: "sl", l: "SL", t: "num", al: "r", m: "amt" },
    { k: "ly", l: "Lý do", t: "set", r: (r) => <span className="badge b-warn">{r.ly}</span>, m: "badge" },
    { k: "act", l: "", r: (r) => (canEdit && r.id ? <button className="btn sm warn-o" onClick={(e) => { e.stopPropagation(); huyCt(r); }}>Hủy CT</button> : null) },
  ];
  if (q.isLoading) return <Spinner />;
  return <>
    <div className="note">Chứng từ AMIS có mã phê duyệt nhưng không khớp dòng EO nào — cần kế toán / KH cung ứng kiểm tra.</div>
    <BangDemo id="amisck" tieuDe="Chưa khớp" cot={cot} dong={rows} khoa={(r) => r._k} tenFile="amis_chua_khop" />
  </>;
}

