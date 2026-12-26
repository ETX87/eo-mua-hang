/**
 * v0.217 (TDH-067, BRD thiet-ke/import-ngay-dk.html ban 4) IMPORT NGAY DU KIEN bang Excel 4 cot: Ma PO · Ma LK · Kho · Ngay du kien.
 * 3 man trong 1 tam truot: chon file (+ tai file mau) -> kiem tra tung dong (Dat / Canh bao / Loi / Bo qua, tick dong muon import) -> ket qua.
 * Kiem + ghi deu o server (lib/importNgayDk.ts): POST /plans/ngay-dk/kiem (chi doc), /plans/ngay-dk/import. Dong tam = chua ghi gi.
 */
import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { BangDemo, ngayVN, soVN, type CotBang } from "../../gd/Bang";
import { Kpi } from "../../gd/Khoi";
import { TamTruot } from "../../gd/ThanhTren";
import { taiSoDonHang } from "../../lib/sdhCache";
import { docFileNgayDk, ghiFileNgayDk, type DongNgayDk } from "../../lib/planExcel";
import { homNay } from "../eo/TamDongPo";

type KetQua = "DAT" | "CANH_BAO" | "LOI" | "BO_QUA";
interface DongKiem extends Omit<DongNgayDk, "planned_date"> {
  ket_qua: KetQua; ma: string[]; ly_do: string; part_name?: string; doi_tac?: string | null; ngay_cu: string[]; tam_tuan: string | null; ngay_moi: string | null; sl_chua_ve: number;
}
interface KetQuaGhi { du: boolean; da_luu: number; them_ngay: number; doi_ngay: number; lui: number; khong_luu: DongKiem[] }
const NHAN: Record<KetQua, { l: string; cls: string; kpi: "ok" | "cam" | "red" | ""; tt: number; giai: string }> = {
  LOI: { l: "Lỗi", cls: "b-err", kpi: "red", tt: 0, giai: "không import được" }, CANH_BAO: { l: "Đạt, có cảnh báo", cls: "b-warn", kpi: "cam", tt: 1, giai: "vẫn import được" },
  DAT: { l: "Đạt", cls: "b-ok", kpi: "ok", tt: 2, giai: "sẵn sàng import" }, BO_QUA: { l: "Bỏ qua", cls: "", kpi: "", tt: 3, giai: "không cần import" },
};
const THE: KetQua[] = ["DAT", "CANH_BAO", "LOI", "BO_QUA"];
const importDuoc = (r: DongKiem) => r.ket_qua === "DAT" || r.ket_qua === "CANH_BAO";
/** "Y26-W52" -> "tuần 52" */
const tuanSo = (t: string) => `tuần ${Number(t.split("W")[1])}`;

/** Tai khoan CHI XEM khong thay nut (khop backend eoAccess.isViewOnly); vai khac: server kiem quyen tung PO. */
export const coImportNgayDk = (m: any) => !!m && m.vai_tro !== "View" && !(m.la_view === 1 && !m.la_nv_dat_hang && !m.la_nv_kho && !m.la_ke_toan && !m.la_theo_doi_td);
const suaMoiPo = (m: any) => ["Admin", "KH cung ung", "Kho", "Theo doi tien do"].includes(m?.vai_tro) || m?.la_nv_dat_hang === 1 || m?.la_nv_kho === 1 || m?.la_theo_doi_td === 1;

const COT: CotBang<DongKiem>[] = [
  { k: "dong", l: "Dòng", t: "num", al: "r", v: (r) => r._row },
  { k: "kq", l: "Kết quả", t: "set", v: (r) => NHAN[r.ket_qua].l, r: (r) => <span className={`badge ${NHAN[r.ket_qua].cls}`}>{NHAN[r.ket_qua].l}</span>, m: "badge" },
  { k: "ly", l: "Chi tiết", t: "text", v: (r) => r.ly_do, r: (r) => <span className="ndk-ly">{r.ly_do}</span>, m: "badge" },
  { k: "po", l: "Mã PO", t: "text", v: (r) => r.ma_po, r: (r) => <b className="mono">{r.ma_po || "—"}</b>, m: "title" },
  { k: "ma", l: "Mã LK", t: "text", v: (r) => r.part_code, r: (r) => <b title={r.part_name}>{r.part_code || "—"}</b>, m: "title" },
  { k: "kho", l: "Kho", t: "set", v: (r) => r.warehouse, m: "sub" },
  { k: "cu", l: "Ngày cũ", t: "text", v: (r) => r.ngay_cu.map(ngayVN).join(" · "), m: "meta",
    r: (r) => r.ngay_cu.length ? <>{r.ngay_cu.map(ngayVN).join(" · ")}{r.tam_tuan && <> <span className="badge b-vio" title="Ngày hệ thống tự lấy theo kế hoạch tuần, chưa có ngày dự kiến thực tế">Tạm theo {tuanSo(r.tam_tuan)}</span></>}</> : "—" },
  { k: "moi", l: "Ngày mới", t: "date", v: (r) => r.ngay_moi ?? "", r: (r) => <b>{ngayVN(r.ngay_moi)}</b>, m: "meta" },
  { k: "sl", l: "SL chưa về", t: "num", al: "r", v: (r) => r.sl_chua_ve, r: (r) => (r.sl_chua_ve ? soVN(r.sl_chua_ve) : "—"), m: "meta" },
];

const NHOM_MAU: { k: string; l: string; f: (r: any, nay: string) => boolean }[] = [
  { k: "chua", l: "Chưa có ngày", f: (r) => !r.ngay_du_kien_gan_nhat },
  { k: "tam", l: "Ngày tạm theo tuần", f: (r) => !!r.ndk_tam_tuan },
  { k: "qua", l: "Đã quá ngày", f: (r, nay) => !!r.ngay_du_kien_gan_nhat && String(r.ngay_du_kien_gan_nhat).slice(0, 10) < nay },
];

export function ImportNgayDkModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<any>("/users/me") });
  const sdh = useQuery({ queryKey: ["so-don-hang"], queryFn: taiSoDonHang });
  const [nhom, setNhom] = useState<string[]>([]);
  const [file, setFile] = useState<{ ten: string; rows: DongNgayDk[] } | null>(null);
  const [kiem, setKiem] = useState<DongKiem[] | null>(null);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [the, setThe] = useState<KetQua[]>([]);
  const [kq, setKq] = useState<KetQuaGhi | null>(null);
  const [ban, setBan] = useState<"" | "doc" | "ghi">("");
  const [loi, setLoi] = useState("");
  const [keo, setKeo] = useState(false);
  const oFile = useRef<HTMLInputElement>(null);

  // ---- file mau: dong dang cho hang (PO da ban hanh); PO trung ma + kho chi 1 dong (import sua tat ca)
  const cho = useMemo(() => { const m = me.data; const co = new Set<string>();
    return (sdh.data?.rows ?? []).filter((r) => ["Hàng chưa về", "Chưa đủ hàng"].includes(r.trang_thai_don_hang) && r.trang_thai_eo === "ISSUED" && (suaMoiPo(m) || r.nguoi_tao === m?.email))
      .filter((r) => { const k = `${r.eo_id}|${r.part_code}|${r.kho}`; if (co.has(k)) return false; co.add(k); return true; }); }, [sdh.data, me.data]);
  const nay = homNay();
  const dsMau = nhom.length ? cho.filter((r) => NHOM_MAU.some((n) => nhom.includes(n.k) && n.f(r, nay))) : cho;
  const taiMau = () => ghiFileNgayDk(`Ngay_du_kien_${nhom.length === 1 ? { chua: "chua_co_ngay", tam: "ngay_tam", qua: "qua_ngay" }[nhom[0]] : "dang_cho_hang"}_${nay}.xlsx`,
    dsMau.map((r) => ({ ma_po: r.ma_phe_duyet || r.eo_code, part_code: r.part_code, warehouse: r.kho, planned_date: "" })),
    { "Tên linh kiện (tham khảo)": dsMau.map((r) => r.part_name ?? ""), "Đối tác (tham khảo)": dsMau.map((r) => r.doi_tac ?? ""), "SL chưa về (tham khảo)": dsMau.map((r) => r.so_luong_con_thieu ?? ""),
      "Ngày đang có (tham khảo)": dsMau.map((r) => (r.ngay_du_kien_gan_nhat ? ngayVN(r.ngay_du_kien_gan_nhat) + (r.ndk_tam_tuan ? ` (tạm theo ${tuanSo(r.ndk_tam_tuan)})` : "") : "")) });

  const nhanFile = async (f?: File | null) => {
    if (!f || ban) return;
    setLoi(""); setBan("doc"); setKq(null); setKiem(null); setThe([]);
    try {
      if (!/\.(xlsx|xls|csv)$/i.test(f.name)) { setLoi("Chỉ nhận file Excel (.xlsx, .xls) hoặc .csv."); return; }
      let d; try { d = await docFileNgayDk(f); } catch { setLoi("Không đọc được file. Mở lại bằng Excel, lưu dạng .xlsx rồi thử lại."); return; }
      if (d.thieuCot.length) { setLoi(`File thiếu cột ${d.thieuCot.map((x) => `“${x}”`).join(", ")}. Cần đủ 4 cột: Mã PO, Mã linh kiện, Kho, Ngày dự kiến.`); return; }
      if (!d.rows.length) { setLoi("File không có dòng dữ liệu nào."); return; }
      if (d.rows.length > 5000) { setLoi(`File có ${soVN(d.rows.length)} dòng, tối đa 5.000 dòng. Hãy chia thành nhiều file.`); return; }
      const r = await api.post<{ rows: DongKiem[] }>("/plans/ngay-dk/kiem", { rows: d.rows });
      setFile({ ten: f.name, rows: d.rows });
      setKiem([...r.rows].sort((a, b) => NHAN[a.ket_qua].tt - NHAN[b.ket_qua].tt || a._row - b._row));
      setChon(new Set(r.rows.filter(importDuoc).map((x) => x._row)));
    } catch { setLoi("Chưa kiểm tra được file do lỗi kết nối hoặc máy chủ. Thử lại."); } finally { setBan(""); if (oFile.current) oFile.current.value = ""; }
  };
  const nhap = async () => {
    if (!file || !chon.size || ban) return;
    setLoi(""); setBan("ghi");
    try {
      setKq(await api.post<KetQuaGhi>("/plans/ngay-dk/import", { rows: file.rows, chon: [...chon], ten_file: file.ten }));
      void qc.invalidateQueries();
    } catch { setLoi("Chưa lưu được do lỗi kết nối hoặc máy chủ. Bấm Import lại; dòng đã lưu sẽ không bị nhân đôi."); } finally { setBan(""); }
  };

  const dem = (k: KetQua) => kiem?.filter((r) => r.ket_qua === k).length ?? 0;
  /** dong loi: luc kiem + dong vua thanh loi luc ghi */
  const dongLoi = useMemo(() => { const m = new Map<number, DongKiem>(); for (const r of [...(kiem ?? []), ...(kq?.khong_luu ?? [])]) if (r.ket_qua === "LOI") m.set(r._row, r); return [...m.values()].sort((a, b) => a._row - b._row); }, [kiem, kq]);
  const taiLoi = () => { const goc = new Map((file?.rows ?? []).map((r) => [r._row, r]));
    ghiFileNgayDk(`Dong_loi_${(file?.ten ?? "import").replace(/\.\w+$/, "")}.xlsx`, dongLoi.map((r) => goc.get(r._row) ?? { ...r, planned_date: r.ngay_moi ?? "" }), { "Lý do lỗi": dongLoi.map((r) => r.ly_do) }); };
  const hien = useMemo(() => (kiem ?? []).filter((r) => !the.length || the.includes(r.ket_qua)), [kiem, the]);
  const nutFile = (chu: string, cls = "") => <button className={`btn ${cls}`} disabled={!!ban} onClick={() => oFile.current?.click()}>{ban === "doc" ? "Đang kiểm tra…" : chu}</button>;
  const nutLoi = dongLoi.length > 0 && <button className="btn" onClick={taiLoi}>↓ Tải dòng lỗi ({dongLoi.length})</button>;

  return (
    <TamTruot rong={kiem && !kq ? 1180 : 720} onClose={() => { if (ban !== "ghi") onClose(); }}
      tieuDe={kq ? "Kết quả import" : kiem ? `Import ngày DK · ${file?.ten} · ${soVN(kiem.length)} dòng` : "Import ngày dự kiến bằng Excel"}
      ft={kq ? <>{nutLoi}<span style={{ flex: 1 }} />{nutFile("Import file khác")}<button className="btn pri" onClick={onClose}>Xong</button></>
        : kiem ? <>{nutLoi}{nutFile("Chọn file khác", "ndk-may")}<span style={{ flex: 1 }} /><button className="btn pri" disabled={!chon.size || !!ban} onClick={nhap}>{ban === "ghi" ? "Đang lưu…" : `Import ${soVN(chon.size)} dòng`}</button></>
          : <><button className="btn" onClick={onClose}>Đóng</button><span style={{ flex: 1 }} />{nutFile("Chọn file", "pri")}</>}>
      <input ref={oFile} type="file" accept=".xlsx,.xls,.csv" hidden aria-label="Chọn file ngày dự kiến" onChange={(e) => void nhanFile(e.target.files?.[0])} />
      {loi && <div className="note red" role="alert" style={{ marginBottom: 12 }}>{loi}</div>}
      {kq ? (
        <div style={{ display: "grid", gap: 10 }}>
          <div className={`note ${kq.da_luu ? "grn" : ""}`}><b>{kq.da_luu ? `✓ Đã lưu ${soVN(kq.da_luu)} dòng` : "Không có dòng nào được lưu"}</b>
            {kq.da_luu > 0 && ` · ${soVN(kq.them_ngay)} thêm ngày · ${soVN(kq.doi_ngay)} đổi ngày${kq.lui ? ` (${soVN(kq.lui)} dòng lùi ngày)` : ""}`}</div>
          {!kq.du && <div className="note">Có người vừa sửa cùng dòng nên một phần chưa lưu. Import lại file này để kiểm tra; dòng đã lưu sẽ được bỏ qua.</div>}
          {kq.khong_luu.length > 0 && <div className="note">{kq.khong_luu.length} dòng đã chọn không còn hợp lệ lúc lưu: {kq.khong_luu.slice(0, 5).map((r) => `dòng ${r._row} (${r.ly_do.toLowerCase()})`).join("; ")}{kq.khong_luu.length > 5 ? "…" : ""}</div>}
          {dongLoi.length > 0 && <div className="note red"><b>{dongLoi.length} dòng lỗi chưa lưu.</b> Tải file dòng lỗi, sửa rồi import lại chính file đó.</div>}
        </div>
      ) : kiem ? (
        <>
          <div className="g4 ndk-g4" style={{ marginBottom: 12 }}>
            {THE.map((k) => <div key={k} className={`ndk-the${the.includes(k) ? " on" : ""}`}><Kpi l={NHAN[k].l} v={soVN(dem(k))} s={the.includes(k) ? "đang lọc, bấm để bỏ" : NHAN[k].giai} cls={dem(k) ? NHAN[k].kpi : ""}
              onClick={() => setThe((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]))} /></div>)}
          </div>
          <BangDemo id="import-ngay-dk" tieuDe="Kiểm tra từng dòng" cot={COT} dong={hien} khoa={(r) => r._row} chon={chon} onChon={setChon} chonDuoc={importDuoc} lenTren={false} noq
            soDongTrang={[50, 100, 200]} tenFile="Kiem_tra_ngay_du_kien" tongTxt={() => `đã chọn ${soVN(chon.size)}`} trong="Không có dòng nào trong nhóm này." />
        </>
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          <div className={`ndk-tha${keo ? " keo" : ""}`} onDragOver={(e) => { e.preventDefault(); setKeo(true); }} onDragLeave={() => setKeo(false)}
            onDrop={(e) => { e.preventDefault(); setKeo(false); void nhanFile(e.dataTransfer.files?.[0]); }}>
            <b>{ban === "doc" ? "Đang đọc và kiểm tra file…" : "Kéo file vào đây hoặc bấm Chọn file"}</b>
            <span className="muted">Cần 4 cột: Mã PO · Mã linh kiện · Kho · Ngày dự kiến (dd/mm/yyyy). Cột khác không ảnh hưởng. Tối đa 5.000 dòng.</span>
            <span className="muted">App kiểm tra từng dòng trước, bạn xem rồi mới bấm Import.</span>
          </div>
          <div>
            <div className="sec" style={{ marginTop: 0 }}>Chưa có file? Tải file mẫu</div>
            <div className="muted" style={{ fontSize: 13, margin: "2px 0 8px" }}>Mã PO, mã linh kiện, kho đã điền sẵn, chỉ gõ cột Ngày dự kiến. Dòng để trống ngày sẽ được bỏ qua.</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
              {NHOM_MAU.map((n) => <label key={n.k} className="badge" style={{ padding: "7px 12px" }}><input type="checkbox" style={{ accentColor: "var(--brand-h)" }} checked={nhom.includes(n.k)}
                onChange={() => setNhom((x) => (x.includes(n.k) ? x.filter((y) => y !== n.k) : [...x, n.k]))} /> {n.l} ({soVN(cho.filter((r) => n.f(r, nay)).length)})</label>)}
            </div>
            <button className="btn" disabled={sdh.isLoading || !dsMau.length} onClick={taiMau}>↓ Tải file mẫu ({sdh.isLoading ? "đang tải…" : `${soVN(dsMau.length)} dòng`})</button>
            <span className="muted" style={{ fontSize: 12.5, marginLeft: 10 }}>{nhom.length ? "Chỉ các nhóm đã tick" : "Không tick nhóm nào = tất cả dòng đang chờ hàng"}</span>
          </div>
        </div>
      )}
    </TamTruot>
  );
}
