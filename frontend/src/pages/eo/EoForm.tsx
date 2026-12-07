import { useEffect, useRef, useState } from "react";
import { Hoi } from "../../lib/thuatNgu";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { PageHeader, Spinner, Modal } from "../../components/ui";
import { ThanhViec } from "../../components/ThanhViec";
import { useThanhTren } from "../../gd/ThanhTren";
import { type Col } from "../../components/DataTable";
import { I } from "../../lib/icons";
import { soLuong, ten, loiChuanTxt } from "../../lib/format";
import { PHONG_BAN, KHO_THEO_PHONG_BAN } from "../../lib/nav";
import { readSheet, pick, str, parseNum, normKey, writeBook } from "../../lib/excel";
import { FILE_ACCEPT, checkFile, fileSize, uploadEoFiles } from "../../lib/files";
import { DL, GoiYDatalists, useGoiYDong, tenKhiDoiMa, ChonLyDo, LY_DO_CHUAN } from "../../lib/goiY";
import { khoGon } from "../../lib/kho";

interface ItemRow {
  id?: number; part_code: string; part_name: string; warehouse: string; supplier: string;
  current_qty: string; reason: string; ghi_chu: string;
  /** ID CRM = ma ca bao hanh (tuy chon) - DVBH khop PO ve dung ca; ID dat hang = ma don linh-kien-app (TLK-...). */
  crm_id: string; order_id: string;
}
const emptyItem = (): ItemRow => ({ part_code: "", part_name: "", warehouse: "", supplier: "", current_qty: "", reason: "", ghi_chu: "", crm_id: "", order_id: "" });

export default function EoForm({ mode }: { mode: "create" | "edit" }) {
  const nav = useNavigate();
  const { id } = useParams();
  // /eo/new?copy=<id>: dien san thong tin phieu tu EO nguon, KHONG chep dong linh kien
  const [searchParams] = useSearchParams();
  const copyId = mode === "create" ? Number(searchParams.get("copy")) || null : null;
  const cats = useQuery({ queryKey: ["dm-loaihinh"], queryFn: () => api.get<any[]>("/danh-muc/loai-hinh") });
  const khos = useQuery({ queryKey: ["dm-kho"], queryFn: () => api.get<any[]>("/danh-muc/kho") });
  const users = useQuery({ queryKey: ["users-min"], queryFn: () => api.get<any[]>("/users/directory") });
  const goiY = useGoiYDong();
  const eoQ = useQuery({
    queryKey: ["eo", id],
    queryFn: () => api.get<any>(`/eo/${id}`),
    enabled: mode === "edit" && !!id,
  });

  const copyQ = useQuery({
    queryKey: ["eo", String(copyId)],
    queryFn: () => api.get<any>(`/eo/${copyId}`),
    enabled: !!copyId,
  });
  const [loaded, setLoaded] = useState(mode === "create");
  const [tieuDe, setTieuDe] = useState("");
  const [loaiHinh, setLoaiHinh] = useState("");
  const [phongBan, setPhongBan] = useState("");
  const [noiDung, setNoiDung] = useState("");
  const [items, setItems] = useState<ItemRow[]>([emptyItem(), emptyItem()]);
  const [originalItems, setOriginalItems] = useState<Record<number, ItemRow>>({});
  const [reviewers, setReviewers] = useState<string[]>([]);
  const [finalApprover, setFinalApprover] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [importMsg, setImportMsg] = useState<{ ok: number; errs: string[]; canhBao?: string[] } | null>(null);
  const [importedFromExcel, setImportedFromExcel] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [fileErrs, setFileErrs] = useState<string[]>([]);
  const [deletedFileIds, setDeletedFileIds] = useState<number[]>([]);
  const importRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copyId || copied || !copyQ.data) return;
    const { eo, approvals } = copyQ.data;
    setTieuDe(eo.tieu_de || "");
    setLoaiHinh(eo.loai_hinh || "");
    setPhongBan(eo.phong_ban || "");
    setNoiDung(eo.noi_dung || "");
    setFinalApprover(eo.final_approver_email || "");
    setReviewers([...new Set(
      (approvals ?? [])
        .filter((a: any) => a.submission_id === eo.current_submission_id && a.step_type === "REVIEW")
        .map((a: any) => a.approver_email as string),
    )] as string[]);
    setCopied(true);
  }, [copyId, copied, copyQ.data]);

  useEffect(() => {
    if (mode !== "edit" || loaded || !eoQ.data) return;
    const { eo, items: srvItems, approvals } = eoQ.data;
    setTieuDe(eo.tieu_de || "");
    setLoaiHinh(eo.loai_hinh || "");
    setPhongBan(eo.phong_ban || "");
    setNoiDung(eo.noi_dung || "");
    setFinalApprover(eo.final_approver_email || "");
    const rows: ItemRow[] = (srvItems ?? []).map((it: any) => ({
      id: it.id, part_code: it.part_code, part_name: it.part_name || "", warehouse: it.warehouse,
      supplier: it.supplier || "", current_qty: String(it.current_qty ?? ""), reason: it.reason || "",
      ghi_chu: it.ghi_chu || "", crm_id: it.crm_id || "", order_id: it.order_id || "",
    }));
    setItems(rows.length ? rows : [emptyItem(), emptyItem()]);
    setOriginalItems(Object.fromEntries(rows.filter((r) => r.id != null).map((r) => [r.id as number, r])));
    const revs = [...new Set(
      (approvals ?? [])
        .filter((a: any) => a.submission_id === eo.current_submission_id && a.step_type === "REVIEW")
        .map((a: any) => a.approver_email as string),
    )] as string[];
    setReviewers(revs);
    setLoaded(true);
  }, [mode, loaded, eoQ.data]);

  // Phong ban Kho van MB/MN -> kho co dinh cho moi dong MOI (dong da luu giu kho cu)
  const khoMacDinh = KHO_THEO_PHONG_BAN[phongBan] ?? "";
  const whOf = (r: ItemRow) => (r.id == null && khoMacDinh ? khoMacDinh : r.warehouse);

  const setItem = (i: number, k: keyof ItemRow, v: string) =>
    setItems((rows) => rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  // ma LK: go moi hoac chon tu danh sach - ma da co thi tu dien ten linh kien
  const setPartCode = (i: number, v: string) =>
    setItems((rows) => rows.map((r, j) => (j === i ? { ...r, part_code: v, part_name: tenKhiDoiMa(goiY.tenTheoMa, r.part_code, v, r.part_name) } : r)));
  const tongSL = items.reduce((s, r) => s + (Number(r.current_qty) || 0), 0);

  // v0.201: doi chieu ma tran phan quyen tham dinh / duyet theo loai hinh (backend lib/phanQuyenDuyet) - kiem truc tiep, KHONG chan gui
  const [pq, setPq] = useState<{ ten_nhom: string | null; yeu_cau: { tham_dinh: string[]; duyet: string } | null; hop_le_tham_dinh: string[]; hop_le_duyet: string[]; canh_bao: string[] } | null>(null);
  useEffect(() => {
    if (!loaiHinh) { setPq(null); return; }
    const t = setTimeout(() => {
      api.post<any>("/eo/kiem-tra-phan-quyen", { loai_hinh: loaiHinh, tieu_de: tieuDe, noi_dung: noiDung, reviewers, final_approver_email: finalApprover || undefined })
        .then(setPq).catch(() => setPq(null));
    }, 400);
    return () => clearTimeout(t);
  }, [loaiHinh, tieuDe, noiDung, reviewers, finalApprover]);
  const vtdCua = (email: string): string[] => (users.data ?? []).find((u: any) => u.email === email)?.vai_tro_duyet ?? [];
  const hopTD = (email: string) => !!pq?.hop_le_tham_dinh.length && vtdCua(email).some((k) => pq.hop_le_tham_dinh.includes(k));
  const hopDuyet = (email: string) => !!pq?.hop_le_duyet.length && vtdCua(email).some((k) => pq.hop_le_duyet.includes(k));
  const userOpts = (users.data ?? []).map((u: any) => u.email);
  const noReviewer = reviewers.length === 0;
  const tenNguoi = (email: string) => { const x = (users.data ?? []).find((u: any) => u.email === email); return x?.ho_ten ? `${x.ho_ten} — ${email}` : email; };

  const payloadItems = () =>
    items.filter((r) => r.part_code.trim() && whOf(r)).map((r) => ({
      part_code: r.part_code.trim(), part_name: r.part_name.trim(), warehouse: whOf(r),
      supplier: r.supplier.trim() || undefined, current_qty: Number(r.current_qty) || 0,
      reason: r.reason.trim() || undefined, ghi_chu: r.ghi_chu.trim() || undefined,
      crm_id: r.crm_id.trim() || undefined, order_id: r.order_id.trim() || undefined,
    }));

  const submitCreate = async (send: boolean) => {
    const its = payloadItems();
    const res = await api.post<{ id: number }>("/eo", {
      tieu_de: tieuDe, noi_dung: noiDung, loai_hinh: loaiHinh || undefined, phong_ban: phongBan || undefined,
      final_approver_email: finalApprover, items: its, nguon_dong: importedFromExcel ? "excel" : undefined,
      copy_tu_eo_id: copyId ?? undefined,
    });
    await uploadPending(res.id);
    if (send) {
      try {
        await api.post(`/eo/${res.id}/submit`, { reviewers, final_approver_email: finalApprover });
      } catch {
        // nhap da tao - chuyen sang man sua de tranh bam lai tao EO trung
        alert("Đã lưu nháp nhưng gửi trình duyệt thất bại — kiểm tra lại thông tin rồi gửi lại.");
        nav(`/eo/${res.id}/edit`, { replace: true });
        return;
      }
    }
    nav(`/eo/${res.id}`);
  };

  const submitEdit = async (send: boolean) => {
    await api.patch(`/eo/${id}`, {
      tieu_de: tieuDe, noi_dung: noiDung, loai_hinh: loaiHinh || null, phong_ban: phongBan || null,
      final_approver_email: finalApprover,
    });

    // dong moi (go tay / import Excel) gui 1 lan
    const newRows = items.filter((r) => r.id == null && r.part_code.trim() && whOf(r)).map((r) => ({
      part_code: r.part_code.trim(), part_name: r.part_name.trim(), warehouse: whOf(r),
      supplier: r.supplier.trim() || undefined, current_qty: Number(r.current_qty) || 0,
      reason: r.reason.trim() || undefined, ghi_chu: r.ghi_chu.trim() || undefined,
      crm_id: r.crm_id.trim() || undefined, order_id: r.order_id.trim() || undefined,
    }));
    if (newRows.length) await api.post(`/eo/${id}/items`, { items: newRows });
    for (const r of items) {
      if (r.id != null) {
        const orig = originalItems[r.id];
        const patch: Record<string, unknown> = {};
        const qty = Number(r.current_qty) || 0;
        if (orig && qty !== Number(orig.current_qty)) patch.current_qty = qty;
        if (orig && r.part_name.trim() !== orig.part_name) patch.part_name = r.part_name.trim();
        if (orig && r.supplier.trim() !== orig.supplier) patch.supplier = r.supplier.trim() || null;
        if (orig && r.ghi_chu.trim() !== orig.ghi_chu) patch.ghi_chu = r.ghi_chu.trim() || null;
        if (orig && r.crm_id.trim() !== orig.crm_id) patch.crm_id = r.crm_id.trim() || null;
        if (orig && r.order_id.trim() !== orig.order_id) patch.order_id = r.order_id.trim() || null;
        if (Object.keys(patch).length) await api.patch(`/eo/items/${r.id}`, patch);
      }
    }
    for (const oid of Object.keys(originalItems).map(Number)) {
      if (!items.some((r) => r.id === oid)) await api.patch(`/eo/items/${oid}`, { current_qty: 0 });
    }

    await uploadPending(id!);
    if (send) await api.post(`/eo/${id}/submit`, { reviewers, final_approver_email: finalApprover });
    nav(`/eo/${id}`);
  };

  // tai lieu chon o form: upload sau khi EO co id, TRUOC khi gui trinh (nguoi duyet thay ngay)
  const uploadPending = async (eoId: number | string) => {
    if (!pendingFiles.length) return;
    const errs = await uploadEoFiles(eoId, pendingFiles);
    setPendingFiles([]);
    if (errs.length) alert(`EO đã lưu nhưng ${errs.length} tệp đính kèm chưa tải lên được:\n- ${errs.join("\n- ")}\n\nCó thể tải lại ở Chi tiết EO › tab "Tài liệu đính kèm".`);
  };
  // xoa tep DA tai len (che do Sua) - xoa mem phia server, ghi lich su EO
  const deleteSavedFile = async (f: any) => {
    if (!confirm(`Xóa tệp đính kèm "${f.file_name}"?`)) return;
    try {
      await api.del(`/eo/${id}/files/${f.id}`);
      setDeletedFileIds((ids) => [...ids, f.id]);
    } catch (e: any) {
      setFileErrs([e?.body?.error === "FORBIDDEN" ? "Bạn không có quyền xóa tệp này." : e?.body?.error === "ADMIN_ONLY_AFTER_ISSUE" ? "EO đã ban hành — chỉ Admin được xóa tệp." : "Lỗi xóa tệp."]);
    }
  };
  const onPickFiles = (list: FileList | null) => {
    const fs = [...(list ?? [])];
    setFileErrs(fs.map(checkFile).filter(Boolean) as string[]);
    setPendingFiles((cur) => [...cur, ...fs.filter((f) => !checkFile(f) && !cur.some((c) => c.name === f.name && c.size === f.size))]);
  };

  // ---- import dong linh kien tu Excel (file mau)
  const downloadTemplate = () => {
    const kho = (khos.data ?? []).filter((k: any) => k.active !== 0);
    writeBook("Mau_import_linh_kien_EO.xlsx", [
      {
        name: "Linh kien",
        rows: [
          ["Mã linh kiện", "Tên linh kiện", "Kho cần đặt", "Đối tác", "Số lượng", "Lý do PS", "Ghi chú", "ID CRM (mã ca)", "ID đặt hàng"],
          ["VD-LK-001", "Dòng ví dụ - mã bắt đầu bằng VD- sẽ được bỏ qua", kho[0]?.ten_kho ?? "", "Karofi", 10, "Phát sinh", "Giao trước 25/10", "T21689", ""],
        ],
        widths: [18, 40, 24, 16, 10, 26, 30, 16, 16],
      },
      { name: "Danh sach kho", rows: [["Tên kho (ghi đúng vào cột Kho cần đặt)", "Mã kho"], ...kho.map((k: any) => [k.ten_kho, k.ma_kho ?? ""])], widths: [40, 12] },
      {
        // 2026-11-08: lua chon co dinh + nhac chon dung loai hinh; nhap sai -> man hinh canh bao khi import
        name: "Huong dan",
        rows: [
          ["HƯỚNG DẪN NHẬP FILE LINH KIỆN EO", ""],
          ["", ""],
          ["Cột", "Cách nhập"],
          ["Mã linh kiện *", "Bắt buộc. Dòng có mã bắt đầu bằng VD- (dòng ví dụ) được bỏ qua."],
          ["Kho cần đặt *", "Ghi đúng tên kho hoặc mã kho ở sheet \"Danh sach kho\" (phòng ban kho vận tự gán kho)."],
          ["Đối tác", "CHỌN trong danh sách đối tác chuẩn bên dưới. Viết tắt quen thuộc (KRF, LVT…) hệ thống tự đổi về tên chuẩn. Đối tác chưa có → khi nhập file sẽ hỏi lại có chắc thêm đối tác mới không."],
          ["Số lượng *", "Số > 0."],
          ["Lý do PS", "CHỈ 1 trong 5 giá trị bên dưới. Giá trị khác sẽ bị để trống và nhắc chọn lại."],
          ["", ""],
          ["LÝ DO PHÁT SINH (chỉ 5 giá trị)", ""],
          ...LY_DO_CHUAN.map((x) => [x, ""]),
          ["", ""],
          ["ĐỐI TÁC CHUẨN", ""],
          ...(goiY.data?.doi_tac ?? []).map((x) => [x, ""]),
          ["", ""],
          ["LOẠI HÌNH EO (chọn ở form EO — chọn ĐÚNG loại hình theo ý nghĩa)", "Ý nghĩa (loại hình cấp 2)"],
          ...(cats.data ?? []).map((c: any) => [c.code, c.cap2 ?? ""]),
        ],
        widths: [46, 90],
      },
    ]);
  };
  const onImportFile = async (file: File) => {
    setImportMsg(null);
    let rows: Record<string, unknown>[] = [];
    try { rows = (await readSheet(file)).rows; } catch { setImportMsg({ ok: 0, errs: ["Không đọc được file Excel."] }); return; }
    const khoMap = new Map<string, string>();
    for (const k of khos.data ?? []) {
      khoMap.set(normKey(k.ten_kho), k.ten_kho);
      if (k.ma_kho) khoMap.set(normKey(k.ma_kho), k.ten_kho);
    }
    const ok: ItemRow[] = [];
    const errs: string[] = [];
    const canhBao: string[] = []; // nhac nho doi tac / ly do (dong van duoc them)
    for (const r of rows) {
      const pc = str(pick(r, "Mã linh kiện", "Mã LK", "Mã hàng", "Part code"));
      const khoRaw = str(pick(r, "Kho cần đặt", "Kho"));
      const qty = parseNum(pick(r, "Số lượng", "SL", "Số lượng đặt"));
      if (!pc) { errs.push(`Dòng ${r._row}: thiếu Mã linh kiện`); continue; }
      if (/^VD-/i.test(pc)) continue; // dong vi du trong file mau
      const kho = khoMacDinh || khoMap.get(normKey(khoRaw));
      if (!kho) { errs.push(`Dòng ${r._row} (${pc}): kho "${khoRaw}" không có trong danh mục`); continue; }
      if (qty == null || !(qty > 0)) { errs.push(`Dòng ${r._row} (${pc}): số lượng không hợp lệ`); continue; }
      ok.push({
        part_code: pc, part_name: str(pick(r, "Tên linh kiện", "Tên LK", "Tên hàng")), warehouse: kho,
        supplier: str(pick(r, "Đối tác", "Nhà cung cấp", "NCC")), current_qty: String(qty), reason: str(pick(r, "Lý do PS", "Lý do")),
        ghi_chu: str(pick(r, "Ghi chú", "Ghi chú dòng", "Note")),
        crm_id: str(pick(r, "ID CRM (mã ca)", "ID CRM", "Mã ca")), order_id: str(pick(r, "ID đặt hàng", "Mã đơn đặt hàng")),
      });
    }
    // Doi tac / ly do PS: quy ve gia tri chuan (POST /danh-muc/chuan/kiem-tra). Ly do sai -> de trong + nhac; doi tac moi -> hoi them.
    if (ok.length) {
      try {
        const kt = await api.post<{ doi_tac: Record<string, string | null>; ly_do: Record<string, string | null> }>("/danh-muc/chuan/kiem-tra", {
          doi_tac: ok.map((x) => x.supplier), ly_do: ok.map((x) => x.reason),
        });
        const ldSai = new Set<string>();
        for (const x of ok) {
          if (x.reason.trim()) {
            const v = kt.ly_do[x.reason.trim()];
            if (v) x.reason = v; else { ldSai.add(x.reason.trim()); x.reason = ""; }
          }
          if (x.supplier.trim() && kt.doi_tac[x.supplier.trim()]) x.supplier = kt.doi_tac[x.supplier.trim()]!;
        }
        if (ldSai.size) canhBao.push(`⚠ Lý do PS không hợp lệ: ${[...ldSai].map((v) => `"${v}"`).join(", ")} — đã để trống, chọn lại 1 trong 5: ${LY_DO_CHUAN.join(" / ")}.`);
        const moi = [...new Set(ok.map((x) => x.supplier.trim()).filter((v) => v && kt.doi_tac[v] === null))];
        if (moi.length) {
          const dong = (v: string) => ok.filter((x) => x.supplier.trim() === v).length;
          if (confirm(`Đối tác CHƯA CÓ trong hệ thống:\n${moi.map((v) => `• ${v} (${dong(v)} dòng)`).join("\n")}\n\nBạn có chắc chắn muốn THÊM đối tác mới?\n(Kiểm tra kỹ có phải viết sai tên đối tác đã có không — vd KRF = Karofi.)\nOK = thêm mới · Hủy = để trống cột đối tác các dòng này để chọn lại`)) {
            for (const v of moi) {
              const r = await api.post<{ ten: string }>("/danh-muc/chuan/doi-tac-moi", { ten: v });
              ok.forEach((x) => { if (x.supplier.trim() === v) x.supplier = r.ten; });
            }
            canhBao.push(`Đã thêm đối tác mới: ${moi.join(", ")}.`);
          } else {
            ok.forEach((x) => { if (moi.includes(x.supplier.trim())) x.supplier = ""; });
            canhBao.push(`⚠ Đối tác chưa có (${moi.join(", ")}) — đã để trống, chọn lại từ danh sách.`);
          }
        }
      } catch { canhBao.push("⚠ Không kiểm tra được đối tác / lý do theo danh mục — kiểm tra lại trước khi lưu."); }
      setItems((rs) => [...rs.filter((x) => x.id != null || x.part_code.trim() || x.current_qty.trim()), ...ok]);
      setImportedFromExcel(true);
    }
    setImportMsg({ ok: ok.length, errs, canhBao });
  };

  const [xacNhanPq, setXacNhanPq] = useState<boolean | null>(null); // v0.202: dang hoi xac nhan sai phan quyen (gia tri = send)
  const [chacChan, setChacChan] = useState(false);
  const submit = async (send: boolean, daXacNhanPq = false) => {
    setErr("");
    const its = payloadItems();
    if (!tieuDe.trim()) return setErr("Nhập tiêu đề.");
    if (its.length === 0) return setErr("EO phải có ít nhất 1 dòng linh kiện.");
    if (mode === "create") {
      const thieuMa = items.findIndex((r) => r.part_code.trim() && whOf(r) &&
        r.reason.trim() === "Phát sinh" && !r.crm_id.trim() && !r.order_id.trim());
      if (thieuMa >= 0) return setErr(`Dòng ${thieuMa + 1} có lý do “Phát sinh”. Nhập ID CRM hoặc ID đặt hàng.`);
    }
    if (!finalApprover) return setErr("Chọn người duyệt mua.");
    if (send) {
      if (!loaiHinh) return setErr(cats.data?.length ? "Chọn loại hình." : "Chưa có danh mục Loại hình EO — Admin cần thêm ở Cài đặt › Danh mục.");
      if (!phongBan) return setErr("Chọn phòng ban.");
      if (!noiDung.trim()) return setErr("Nhập nội dung / lý do trình.");
    }
    // v0.202 (chu he thong 07/12): chon sai phan quyen -> bam Tao / Gui hien hop CANH BAO DO xac nhan lan nua (gui trinh: luon; luu nhap: chi khi tao moi)
    if (pq?.canh_bao.length && !daXacNhanPq && (send || mode === "create")) { setChacChan(false); setXacNhanPq(send); return; }
    setBusy(true);
    try {
      try {
        if (mode === "create") await submitCreate(send);
        else await submitEdit(send);
      } catch (e: any) {
        // doi tac moi go tay (chua co trong danh muc chuan) -> xac nhan them roi luu lai; ly do sai van bao loi
        const loi = (e?.body?.error === "GIA_TRI_KHONG_CHUAN" ? e.body.loi : []) as { loai: string; gia_tri: string }[];
        const moi = loi.filter((x) => x.loai === "DOI_TAC").map((x) => x.gia_tri);
        if (!moi.length || loi.some((x) => x.loai === "LY_DO")) throw e;
        if (!confirm(`Đối tác CHƯA CÓ trong hệ thống: ${moi.join(", ")}.\nBạn có chắc chắn muốn THÊM đối tác mới? (kiểm tra có phải viết sai tên đối tác đã có không)`)) throw e;
        for (const v of moi) await api.post("/danh-muc/chuan/doi-tac-moi", { ten: v });
        if (mode === "create") await submitCreate(send);
        else await submitEdit(send);
      }
    } catch (e: any) {
      const code = e?.body?.error;
      if (code === "PHAT_SINH_MISSING_REFERENCE") {
        setErr(`Linh kiện ${e.body.part_code} có lý do “Phát sinh”. Nhập ID CRM hoặc ID đặt hàng.`);
      } else {
        setErr(loiChuanTxt(e?.body) ?? (code === "MISSING_REQUIRED_FIELDS" ? "Thiếu Loại hình / Phòng ban / Nội dung — bổ sung rồi gửi lại." : code || "Lỗi lưu EO."));
      }
      setBusy(false);
    }
  };

  const itemCols: Col<ItemRow>[] = [
    { key: "stt", header: "#", align: "center", width: 36, render: () => "" },
    { key: "pc", header: <>Mã linh kiện <span className="req">*</span></>, width: 150, render: (_r) => null },
    { key: "pn", header: "Tên linh kiện", width: 260, render: () => null },
    { key: "wh", header: <Hoi k="KHO" req />, width: 230, render: () => null },
    { key: "sp", header: <Hoi k="DOI_TAC" />, width: 140, render: () => null },
    { key: "qty", header: <Hoi k="SL_DAT" req />, align: "right", width: 84, render: () => null },
    { key: "rs", header: <Hoi k="LY_DO_PS" />, width: 170, render: () => null },
    { key: "gc", header: <Hoi k="GHI_CHU" />, width: 190, render: () => null },
    { key: "crm", header: <Hoi k="ID_CRM" />, width: 110, render: () => null },
    { key: "od", header: <Hoi k="ID_DAT_HANG" />, width: 120, render: () => null },
    { key: "act", header: "", align: "center", width: 40, render: () => null },
  ];

  if (mode === "edit" && (!loaded || eoQ.isLoading)) return <Spinner />;
  if (mode === "edit" && eoQ.isError) return <div className="muted">Không tìm thấy EO.</div>;

  // v0.176 (giai doan 4): nut Luu nhap / Gui trinh vao THANH VIEC GHIM DAY + kiem nhanh con thieu gi truoc khi gui trinh
  const thieu = [!tieuDe.trim() && "tiêu đề", payloadItems().length === 0 && "dòng linh kiện", !finalApprover && "người duyệt mua",
    !loaiHinh && "loại hình", !phongBan && "phòng ban", !noiDung.trim() && "nội dung trình"].filter(Boolean) as string[];
  return (
    <div className="gd-p">
      <TieuDeForm tieuDe={mode === "create" ? "Tạo mới EO" : "Sửa EO"} back={() => nav(-1)} />
      <ThanhViec buoc="G1 · Lập EO" vaiTro="Người lập"
        moTa={busy ? "Đang lưu…" : err ? <span style={{ color: "var(--danger-ink)" }}>{err}</span>
          : thieu.length ? `Còn thiếu để gửi trình: ${thieu.join(", ")}` : "Đủ thông tin — gửi trình để chuyển thẩm định / duyệt mua"}
        chinh={{ label: busy ? "Đang lưu…" : "Gửi trình duyệt ›", onClick: () => submit(true), tat: busy }}
        phu={[{ label: "Lưu nháp", onClick: () => submit(false) }, { label: "Hủy", onClick: () => nav(-1) }]} />

      {xacNhanPq !== null && pq && (
        <Modal title="⛔ Xác nhận: PO có thể SAI PHÂN QUYỀN" onClose={() => setXacNhanPq(null)}
          footer={<><button className="btn" onClick={() => setXacNhanPq(null)}>Quay lại sửa người duyệt</button>
            <button className="btn danger" style={{ background: "var(--danger)", color: "#fff", opacity: chacChan ? 1 : 0.45 }} disabled={!chacChan}
              onClick={() => { const s0 = xacNhanPq; setXacNhanPq(null); submit(s0, true); }}>{xacNhanPq ? "Vẫn gửi trình" : "Vẫn tạo PO"}</button></>}>
          <div role="alert" style={{ fontSize: 13, padding: "10px 14px", borderRadius: 12, background: "var(--danger-bg)", color: "var(--danger-ink)", border: "1.5px solid var(--danger)" }}>
            <b>Người thẩm định / duyệt mua bạn chọn KHÔNG khớp bảng phân quyền{pq.ten_nhom ? ` nhóm ${pq.ten_nhom}` : ""}:</b>
            <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{pq.canh_bao.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          {pq.yeu_cau && <div style={{ fontSize: 12.5, marginTop: 10 }}><b>Đúng quy định:</b> Thẩm định: {pq.yeu_cau.tham_dinh.join(" + ")} · Duyệt: {pq.yeu_cau.duyet}</div>}
          <div style={{ fontSize: 12.5, marginTop: 10 }}>Nếu vẫn tiếp tục, PO sẽ mang <b style={{ color: "var(--danger-ink)" }}>cảnh báo đỏ "Có thể sai phân quyền"</b> cho mọi người xem PO và được ghi vào nhật ký.</div>
          <label style={{ display: "flex", gap: 8, alignItems: "flex-start", marginTop: 12, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
            <input type="checkbox" checked={chacChan} onChange={(e) => setChacChan(e.target.checked)} style={{ marginTop: 2 }} />
            Tôi đã kiểm tra và chắc chắn không sai phân quyền (hoặc đây là trường hợp ngoại lệ đã được đồng ý).
          </label>
        </Modal>
      )}
      {copyId && (
        <div className="note blue" style={{ marginBottom: 12 }}>
          {copyQ.isLoading ? "Đang lấy thông tin EO nguồn…" : copyQ.isError ? "Không lấy được EO nguồn — nhập thông tin như tạo mới." : <>
            Copy từ <b>{copyQ.data?.eo?.approval_code || copyQ.data?.eo?.eo_code}</b>: đã điền sẵn tiêu đề, nội dung, loại hình, phòng ban, người thẩm định &amp; người duyệt mua — sửa lại nếu cần.
            Danh sách linh kiện <b>không được chép</b>: nhập hoặc import Excel ở mục 2.
          </>}
        </div>
      )}
      {noReviewer && (
        <div className="note" style={{ marginBottom: 16 }}>
          Không chọn thẩm định → gửi thẳng người duyệt mua.
        </div>
      )}
      {err && <div style={{ color: "var(--danger)", marginBottom: 12, fontSize: 13 }}>{err}</div>}

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="card card-pad">
          <h3>1. Thông tin chung</h3>
          <div className="eo-form-info">
          <div style={{ gridColumn: "span 2" }}>
          <label className="field-label">Tiêu đề <span className="req">*</span></label>
          <input className="input" placeholder="Nhập tiêu đề..." value={tieuDe} onChange={(e) => setTieuDe(e.target.value)} />
          </div>
          <div>
          <label className="field-label"><Hoi k="LOAI_HINH" req /></label>
          <select className="select" value={loaiHinh} onChange={(e) => setLoaiHinh(e.target.value)}>
            <option value="">Chọn loại hình</option>
            {loaiHinh && !(cats.data ?? []).some((c) => c.code === loaiHinh) && <option value={loaiHinh}>{loaiHinh}</option>}
            {(cats.data ?? []).map((c) => <option key={c.code} value={c.code}>{c.ten && c.ten !== c.code ? `${c.code} — ${c.ten}` : c.code}{c.cap2 ? ` · ${c.cap2}` : ""}</option>)}
          </select>
          {/* y nghia loai hinh = loai hinh cap 2 trong Cai dat - nhac chon dung loai hinh */}
          {(() => { const c = (cats.data ?? []).find((x) => x.code === loaiHinh); return c?.cap2 ? <div style={{ fontSize: 12, marginTop: 4, color: "var(--link-amber)" }}>Ý nghĩa: <b>{c.cap2}</b></div> : null; })()}
          {cats.data && cats.data.length === 0 && (
            <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>Chưa có danh mục Loại hình — Admin thêm ở Cài đặt › Danh mục.</div>
          )}
          </div>
          <div>
          <label className="field-label"><Hoi k="PHONG_BAN" req /></label>
          <select className="select" value={phongBan} onChange={(e) => setPhongBan(e.target.value)}>
            <option value="">Chọn phòng ban</option>
            {[...new Set([...PHONG_BAN, ...(phongBan ? [phongBan] : [])])].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          {khoMacDinh && <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>Dòng linh kiện mới tự đặt kho <b>{khoMacDinh}</b> — không cần chọn kho.</div>}
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
          <label className="field-label"><Hoi k="NOI_DUNG" req /></label>
          <textarea className="textarea" style={{ minHeight: 64 }} placeholder="Nhập nội dung / lý do trình..." value={noiDung} onChange={(e) => setNoiDung(e.target.value)} />
          </div>
          </div>
        </div>

        <div>
          <div className="card card-pad">
            <h3>2. Danh sách linh kiện</h3>
            {mode === "create" && items.some((r) => r.reason === "Phát sinh") && (
              <p className="muted" style={{ fontSize: 12, marginTop: 0 }}>Dòng có lý do “Phát sinh” cần ID CRM hoặc ID đặt hàng.</p>
            )}
            {mode === "edit" && (
              <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
                Dòng đã lưu chỉ sửa được số lượng / tên linh kiện / đối tác / ghi chú (mã linh kiện và kho không đổi được sau khi tạo).
              </div>
            )}
            <GoiYDatalists data={goiY.data} />
            <div className="tbl-wrap">
              <table className="tbl tbl-dense eo-lines">
                <colgroup>{itemCols.map((c) => <col key={c.key} style={{ width: c.width }} />)}</colgroup>
                <thead><tr>{itemCols.map((c) => <th key={c.key} style={{ textAlign: c.align ?? "left" }}>{c.header}</th>)}</tr></thead>
                <tbody>
                  {items.map((r, i) => {
                    const existing = r.id != null;
                    return (
                      <tr key={r.id ?? `new-${i}`}>
                        <td style={{ textAlign: "center" }}>{i + 1}</td>
                        <td>{existing ? <b>{r.part_code}</b> : (
                          <input className="input" list={DL.lk} placeholder="Nhập / chọn mã LK" value={r.part_code} onChange={(e) => setPartCode(i, e.target.value)} />
                        )}</td>
                        <td><input className="input" placeholder="Nhập tên linh kiện" value={r.part_name} onChange={(e) => setItem(i, "part_name", e.target.value)} /></td>
                        <td>{existing ? <span className="clip" style={{ display: "block" }} title={r.warehouse}>{khoGon(r.warehouse)}</span> : khoMacDinh ? (
                          <span className="clip" style={{ display: "block", fontSize: 12.5 }} title={`Theo phòng ban ${phongBan}: ${khoMacDinh}`}>{khoMacDinh}</span>
                        ) : (
                          <select className="select" title={r.warehouse} value={r.warehouse} onChange={(e) => setItem(i, "warehouse", e.target.value)}>
                            <option value="">Chọn kho</option>
                            {(khos.data ?? []).filter((k: any) => k.active !== 0 || k.ten_kho === r.warehouse).map((k) => <option key={k.ten_kho} value={k.ten_kho}>{k.ten_kho}{k.active === 0 ? " (đã ngừng dùng)" : ""}</option>)}
                          </select>
                        )}</td>
                        <td><input className="input" list={DL.doiTac} placeholder="Nhập / chọn đối tác" value={r.supplier} onChange={(e) => setItem(i, "supplier", e.target.value)} /></td>
                        <td><input className="input right" placeholder="Nhập SL" value={r.current_qty} onChange={(e) => setItem(i, "current_qty", e.target.value)} /></td>
                        <td>{existing ? <span className="clip" style={{ display: "block" }} title={r.reason}>{r.reason || "—"}</span> : (
                          <ChonLyDo data={goiY.data} value={r.reason} onChange={(v) => setItem(i, "reason", v)} />
                        )}</td>
                        <td><input className="input" placeholder="Nhập ghi chú..." value={r.ghi_chu} onChange={(e) => setItem(i, "ghi_chu", e.target.value)} /></td>
                        <td><input className="input" placeholder="Mã ca" value={r.crm_id} onChange={(e) => setItem(i, "crm_id", e.target.value)} /></td>
                        <td><input className="input" placeholder="TLK-..." value={r.order_id} onChange={(e) => setItem(i, "order_id", e.target.value)} /></td>
                        <td style={{ textAlign: "center" }}>
                          <button className="btn ghost sm danger" onClick={() => setItems((rs) => rs.filter((_, j) => j !== i))}><I.trash width={15} height={15} /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 12, flexWrap: "wrap" }}>
              <button className="btn primary" onClick={() => setItems((rs) => [...rs, emptyItem()])}><I.plus width={14} height={14} /> Thêm dòng</button>
              <button className="btn" onClick={() => importRef.current?.click()}><I.upload width={14} height={14} /> Import Excel</button>
              <button className="btn ghost" onClick={downloadTemplate}><I.download width={14} height={14} /> Tải file mẫu</button>
              <input ref={importRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onImportFile(f); }} />
              <span className="badge nhap" style={{ fontSize: 13, marginLeft: "auto" }}>{items.filter((r) => r.part_code.trim()).length} dòng · Tổng SL: {soLuong(tongSL)}</span>
            </div>
            {importMsg && (
              <div style={{ marginTop: 10, fontSize: 12.5, padding: "8px 12px", borderRadius: 10, background: importMsg.errs.length || importMsg.canhBao?.length ? "#fff1dc" : "#e2f6e7" }}>
                Đã thêm <b>{importMsg.ok}</b> dòng từ Excel{importMsg.errs.length ? `, bỏ qua ${importMsg.errs.length} dòng lỗi:` : "."}
                {importMsg.errs.length > 0 && (
                  <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
                    {importMsg.errs.slice(0, 15).map((e) => <li key={e}>{e}</li>)}
                    {importMsg.errs.length > 15 && <li>… và {importMsg.errs.length - 15} dòng khác</li>}
                  </ul>
                )}
                {(importMsg.canhBao ?? []).map((x) => <div key={x} style={{ marginTop: 6, fontWeight: 600, color: x.startsWith("⚠") ? "var(--danger-ink)" : undefined }}>{x}</div>)}
              </div>
            )}
          </div>

          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: 16 }}>
          <div className="card card-pad">
            <h3>3. Thẩm định & phê duyệt</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label className="field-label">Người thẩm định <span className="muted">(có thể để trống)</span></label>
                <select className="select" value="" onChange={(e) => { const v = e.target.value; if (v && !reviewers.includes(v)) setReviewers([...reviewers, v]); }}>
                  <option value="">Chọn người thẩm định</option>
                  {pq?.hop_le_tham_dinh.length ? <>
                    <optgroup label="✓ Đúng vai trò thẩm định">{userOpts.filter((u) => !reviewers.includes(u) && hopTD(u)).map((u) => <option key={u} value={u}>✓ {tenNguoi(u)}</option>)}</optgroup>
                    <optgroup label="Khác (sẽ cảnh báo sai phân quyền)">{userOpts.filter((u) => !reviewers.includes(u) && !hopTD(u)).map((u) => <option key={u} value={u}>{tenNguoi(u)}</option>)}</optgroup>
                  </> : userOpts.filter((u) => !reviewers.includes(u)).map((u) => <option key={u} value={u}>{tenNguoi(u)}</option>)}
                </select>
                {reviewers.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                    {reviewers.map((r) => (
                      <span key={r} className="badge nhap" style={{ gap: 6 }}>
                        {ten(r)}
                        <span onClick={() => setReviewers(reviewers.filter((x) => x !== r))} style={{ cursor: "pointer", fontWeight: 700 }}>×</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className="field-label" title="Bước duyệt mua trên hệ thống (trước đây gọi là duyệt cuối)">Người duyệt mua <span className="req">*</span></label>
                <select className="select" value={finalApprover} onChange={(e) => setFinalApprover(e.target.value)}>
                  <option value="">Chọn người duyệt mua</option>
                  {pq?.hop_le_duyet.length ? <>
                    <optgroup label="✓ Đúng vai trò duyệt">{userOpts.filter(hopDuyet).map((u) => <option key={u} value={u}>✓ {tenNguoi(u)}</option>)}</optgroup>
                    <optgroup label="Khác (sẽ cảnh báo sai phân quyền)">{userOpts.filter((u) => !hopDuyet(u)).map((u) => <option key={u} value={u}>{tenNguoi(u)}</option>)}</optgroup>
                  </> : userOpts.map((u) => <option key={u} value={u}>{tenNguoi(u)}</option>)}
                </select>
              </div>
            </div>
            {pq?.yeu_cau && (
              <div style={{ marginTop: 12, fontSize: 12.5, padding: "8px 12px", borderRadius: 10, background: "#f5f5f7" }}>
                <b>Bảng phân quyền — nhóm {pq.ten_nhom}:</b> Thẩm định: {pq.yeu_cau.tham_dinh.join(" + ")} · Duyệt: {pq.yeu_cau.duyet}
              </div>
            )}
            {!!pq?.canh_bao.length && (
              <div role="alert" style={{ marginTop: 8, fontSize: 13, padding: "10px 14px", borderRadius: 12, background: "var(--danger-bg)", color: "var(--danger-ink)", border: "1.5px solid var(--danger)" }}>
                <b style={{ fontSize: 13.5 }}>⛔ NGUY HIỂM — CÓ THỂ SAI PHÂN QUYỀN</b> <span>(gửi trình sẽ phải xác nhận lần nữa; PO lưu cảnh báo đỏ):</span>
                <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{pq.canh_bao.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            )}
          </div>

          <div className="card card-pad">
            <h3>4. Tài liệu đính kèm <span className="muted" style={{ fontWeight: 400, fontSize: 12.5 }}>(Excel, ảnh, PDF, Word — tối đa 20MB/tệp)</span></h3>
            {mode === "edit" && (eoQ.data?.files ?? []).length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                {(eoQ.data.files as any[]).filter((f) => !deletedFileIds.includes(f.id)).map((f) => (
                  <span key={f.id} className="badge issued" style={{ gap: 6 }}>
                    <a href={f.drive_url || undefined} target="_blank" rel="noopener" style={{ textDecoration: "none", color: "inherit", display: "inline-flex", gap: 4, alignItems: "center" }} title={`${ten(f.uploaded_by)} · ${f.uploaded_at}`}>
                      <I.file width={12} height={12} /> {f.file_name}
                    </a>
                    <span role="button" title="Xóa tệp đính kèm" onClick={() => deleteSavedFile(f)} style={{ cursor: "pointer", fontWeight: 700, color: "var(--danger)" }}>×</span>
                  </span>
                ))}
              </div>
            )}
            {pendingFiles.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                {pendingFiles.map((f, i) => (
                  <span key={`${f.name}-${i}`} className="badge nhap" style={{ gap: 6 }}>
                    <I.file width={12} height={12} /> {f.name} <span className="muted">{fileSize(f.size)}</span>
                    <span role="button" title="Bỏ tệp này" onClick={() => setPendingFiles((fs) => fs.filter((_, j) => j !== i))} style={{ cursor: "pointer", fontWeight: 700, color: "var(--danger)" }}>×</span>
                  </span>
                ))}
              </div>
            )}
            <button className="btn sm" onClick={() => fileRef.current?.click()}><I.upload width={14} height={14} /> Chọn tệp đính kèm</button>
            <input ref={fileRef} type="file" multiple accept={FILE_ACCEPT} hidden onChange={(e) => { onPickFiles(e.target.files); e.target.value = ""; }} />
            <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
              Tệp được tải lên khi bấm Lưu nháp / Gửi trình duyệt và ghi vào lịch sử EO. Người thẩm định, duyệt mua xem ở tab "Tài liệu đính kèm".
            </div>
            {fileErrs.length > 0 && <div style={{ color: "var(--danger)", fontSize: 12.5, marginTop: 6 }}>{fileErrs.join(" · ")}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

/** v0.182 (dot 6 "giong 100% demo", man "eo-new"): tieu de + nut quay lai tren thanh tren (thay PageHeader trong trang) */
function TieuDeForm({ tieuDe, back }: { tieuDe: string; back: () => void }) {
  useThanhTren({ tieuDe, back }, [tieuDe]);
  return null;
}

