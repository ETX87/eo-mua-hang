// Nhan tieng Viet cho event_log.event_type - dung chung Chi tiet EO, popup xem nhanh EO / ma linh kien.
export const EVENT_LABEL: Record<string, string> = {
  CREATE_EO: "Tạo EO", UPDATE_EO: "Sửa thông tin EO", SUBMIT_EO: "Gửi trình duyệt", RESUBMIT_EO: "Trình lại",
  APPROVE_REVIEW: "Duyệt thẩm định", REJECT_REVIEW: "Từ chối thẩm định", REQUEST_UPDATE: "Yêu cầu cập nhật",
  WITHDRAW_REVIEW: "Rút phiếu thẩm định", APPROVE_FINAL: "Duyệt mua", REJECT_FINAL: "Từ chối duyệt mua",
  ISSUE_EO: "Ban hành EO", CANCEL_EO: "Hủy EO", REOPEN_EO: "Mở lại EO đã hủy", ADD_ITEM: "Thêm dòng linh kiện", UPDATE_ITEM: "Sửa dòng linh kiện",
  UPDATE_QUANTITY: "Sửa số lượng", CANCEL_LINE: "Hủy đơn đặt (dòng)", APPROVE_POST_ISSUE_ITEM: "Duyệt dòng thêm sau ban hành", REJECT_POST_ISSUE_ITEM: "Từ chối dòng thêm sau ban hành",
  ADD_PLAN: "Thêm kế hoạch", UPDATE_PLAN: "Sửa kế hoạch", DELETE_PLAN: "Xóa kế hoạch", IMPORT_AMIS: "Import AMIS",
  YEU_CAU_TAO: "Gửi phiếu yêu cầu thay đổi", YEU_CAU_DUYET: "Duyệt phiếu yêu cầu — đã áp dụng", YEU_CAU_TU_CHOI: "Từ chối phiếu yêu cầu",
  YEU_CAU_RUT: "Rút phiếu yêu cầu", YEU_CAU_LOI_AP_DUNG: "Phiếu đã duyệt nhưng không áp dụng được",
  UPLOAD_FILE: "Đính kèm tài liệu", REPLACE_PART: "Thay mã linh kiện tương đương", BULK_PLAN: "Cập nhật kế hoạch hàng loạt",
  IMPORT_ITEMS: "Import dòng linh kiện từ Excel", DELETE_FILE: "Xóa tài liệu đính kèm", RECALL_EO: "Rút về nháp để sửa",
  GIAI_TRINH_THEO_DOI: "Giải trình theo dõi", AUTO_GIAI_TRINH: "Hệ thống tự giải trình vi phạm", BO_VI_PHAM_CU: "Bỏ vi phạm cũ (lỗi trước 01/11 / chốt trước đào tạo 20/11/2026)", BO_LOI_TRUOC_20_11: "Tự bỏ lỗi trước đào tạo 20/11/2026 (tính đã giải trình)", NHAC_NHO_VI_PHAM: "Nhắc giải trình vi phạm", XOA_LOI_THEO_DOI: "Bỏ lỗi theo dõi", LIEN_HE_DOI_TAC: "Nhắc đối tác (gọi điện / tin nhắn)", KET_THUC_SOM: "Kết thúc sớm đơn đặt", KET_THUC_SOM_PO: "Kết thúc sớm cả PO", SUA_THONG_TIN_DONG: "Sửa mã LK / kho / đối tác",
};

const sl = (v: unknown) => (v == null || v === "" ? "" : Number(v).toLocaleString("vi-VN"));
const d = (v: unknown) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v ?? "")); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(v ?? ""); };
const j = (s: string | null | undefined) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };

/** Mo ta ngan 1 dong event_log (before/after/metadata JSON). */
export function moTaSuKien(e: { event_type: string; before_json?: string | null; after_json?: string | null; metadata_json?: string | null }): string {
  const b = j(e.before_json), a = j(e.after_json), m = j(e.metadata_json);
  const p: string[] = [];
  if (b?.qty != null && a?.qty != null) p.push(`SL ${sl(b.qty)} → ${sl(a.qty)}`);
  if (e.event_type === "REPLACE_PART") p.push(`${b?.part_code} → ${a?.part_code}`);
  // sua thong tin dong (2026-11-08): moi truong doi "truoc → sau" + ly do
  if (e.event_type === "SUA_THONG_TIN_DONG") {
    const TEN: Record<string, string> = { part_code: "Mã LK", part_name: "Tên LK", warehouse: "Kho", supplier: "Đối tác" };
    for (const k of Object.keys(a ?? {})) p.push(`${TEN[k] ?? k}: ${b?.[k] ?? "—"} → ${a[k] ?? "—"}`);
    if (m?.ly_do) p.push(`Lý do: ${m.ly_do}`);
  }
  if (e.event_type === "KET_THUC_SOM_PO") p.push(`${m?.so_dong ?? ""} dòng: SL đặt = SL đã về${m?.reason ? ` · Lý do: ${m.reason}` : ""}`);
  if (e.event_type === "BULK_PLAN" && Array.isArray(a)) {
    p.push(`${m?.part_code ?? ""}: ${a.map((x: any) => `${m?.loai === "TUAN" ? x.tuan : d(x.planned_date)}: ${sl(x.planned_qty)}`).slice(0, 4).join(", ")}${a.length > 4 ? "…" : ""}`);
    if (m?.thay_the) p.push(`thay ${m.so_ke_hoach_cu} mốc cũ`);
  } else if (a?.planned_date) {
    // 3 loai ngay - xem lib/ngay.tsx; ghi ro "truoc -> sau" khi sua
    const doi = (k: string) => b && b[k] !== undefined && b[k] !== a[k] ? `${d(b[k]) || "—"} → ` : "";
    p.push(`Ngày dự kiến ${doi("planned_date")}${d(a.planned_date)}`);
    if (a.factory_committed_date || b?.factory_committed_date) p.push(`Ngày NM cam kết ${doi("factory_committed_date")}${d(a.factory_committed_date) || "—"}`);
    if (a.planned_qty) p.push(`SL ${b?.planned_qty != null && b.planned_qty !== a.planned_qty ? `${sl(b.planned_qty)} → ` : ""}${sl(a.planned_qty)}`);
  }
  if (m?.nguon === "import_ngay_dk") p.push(`import ${m.ten_file ?? "file Excel"}`); // v0.217 (TDH-067)
  if (e.event_type === "DELETE_PLAN" && b?.planned_date) p.push(`Xóa đợt — ngày dự kiến ${d(b.planned_date)} · SL ${sl(b.planned_qty)}`);
  if (e.event_type === "UPLOAD_FILE" && a?.file_name) p.push(a.file_name);
  if (e.event_type === "DELETE_FILE" && b?.file_name) p.push(b.file_name);
  if (e.event_type === "ADD_ITEM" && a?.part_code) p.push(`${a.part_code} · ${a.warehouse ?? ""} · SL ${sl(a.current_qty)}`);
  if (e.event_type === "IMPORT_ITEMS") p.push(`${m?.so_dong ?? ""} dòng`);
  if (e.event_type === "CREATE_EO" && m?.copy_tu) p.push(`Copy từ ${m.copy_tu.approval_code || m.copy_tu.eo_code}`);
  if (e.event_type === "GIAI_TRINH_THEO_DOI" && a?.pham_vi === "NHIEU") p.push(`Giải trình chung nhiều lỗi cùng loại (${a.so_dong ?? ""} dòng)`);
  if (e.event_type === "GIAI_TRINH_THEO_DOI" && a?.pham_vi === "PO") p.push(`Giải trình chung cả PO (${a.so_loi ?? a.so_dong ?? ""} ${a.so_loi != null ? "lỗi" : "dòng"})`);
  if (e.event_type === "GIAI_TRINH_THEO_DOI" && a?.noi_dung) p.push(a.noi_dung);
  if (e.event_type === "XOA_LOI_THEO_DOI" && Array.isArray(b)) p.push(`${b.length} lỗi`);
  if (e.event_type === "LIEN_HE_DOI_TAC" && a) p.push(`${KENH_LIEN_HE[a.kenh] ?? a.kenh}${a.ngay_lien_he ? ` ${String(a.ngay_lien_he).slice(8, 10)}/${String(a.ngay_lien_he).slice(5, 7)}` : ""}: ${a.ket_qua ?? ""}`);
  if (e.event_type === "NHAC_NHO_VI_PHAM") p.push(`Nhắc giải trình ${a?.so_loi ?? ""} lỗi${a?.noi_dung ? `: ${a.noi_dung}` : ""}`);
  if (e.event_type === "UPDATE_EO" && a) p.push(Object.keys(a).join(", "));
  if (m?.comment) p.push(m.comment);
  if (m?.reason) p.push(`Lý do: ${m.reason}`);
  if (m?.ly_do) p.push(m.ly_do);
  return p.filter(Boolean).join(" · ");
}

/** Kenh nhac doi tac khong qua mail (tl_lien_he, migration 0023) - khop backend routes/theoDoi.ts KENH. */
export const KENH_LIEN_HE: Record<string, string> = { DIEN_THOAI: "📞 Gọi điện", ZALO: "💬 Zalo", TIN_NHAN: "✉️ Tin nhắn SMS", MAIL: "📧 Mail", GAP: "🤝 Gặp trực tiếp", KHAC: "Khác" };
