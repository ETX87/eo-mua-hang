import type { Env } from "../types";

/**
 * Lay phieu nhap AMIS tu API "Ton kho & Nhap hang" cua App 3T Ton Kho (chi doc) thay cho viec ke toan tai file.
 * Tra ve dong dung khoa cot MisaRow de di tiep luong cu POST /amis/import (xem truoc -> ke toan bam nhap).
 *
 * API KHONG phai ban sao day du cua AMIS (doi chieu 23/12/2026) nen KHONG duoc dung voi che do SYNC:
 *  - giu ca dong cu khi chung tu doi ma PO; gop 2 dong giong het nhau; thieu mot so chung tu.
 * Dong co the lam sai so -> tach sang `can_xem`, khong dua vao danh sach nhap.
 */
export const NGUON_KHO = "API_KHO";

export interface DongNhapApi {
  ngayCt: string; soCt: string; maKho: string; tenKho: string; maHang: string; tenHang: string; dvt: string;
  slNhap: number; soDonHang: string | null; dienGiai: string; ngayHachToan: string; capNhatLuc: string;
}
export interface DongApp { doc_no: string; warehouse_name: string; part_code: string; qty_in: number; doc_date: string; approval_code_raw: string; voided_at: string | null }
export interface DongCanXem { doc_no: string; doc_date: string; warehouse_name: string; part_code: string; part_name: string; qty_in: number; approval_code_raw: string; ly_do: string }

const up = (x: unknown) => String(x ?? "").trim().toUpperCase();
/** '3TD0-000801' (go so 0 thay chu O) -> '3TDO-000801' */
export const chuanMaPo = (x: unknown) => String(x ?? "").trim().replace(/^3TD0(?=-\d{6}$)/i, "3TDO");

/** Tach dong nhap duoc / dong can ke toan xem. Ham thuan (khong DB, khong mang) - `app` = moi dong (ca da huy) cung so CT. */
export function phanLoaiDongApi(api: DongNhapApi[], app: DongApp[]): { nhap: DongNhapApi[]; can_xem: DongCanXem[] } {
  const nhom = (ct: unknown, kho: unknown, ma: unknown) => [up(ct), String(kho ?? "").trim(), up(ma)].join("|");
  const khoa = (n: string, sl: number, ngay: string, po: string) => [n, sl, ngay, up(po)].join("|");
  const ds = api.map((x) => ({ ...x, soDonHang: chuanMaPo(x.soDonHang) }));
  const khoaApi = new Set(ds.map((x) => khoa(nhom(x.soCt, x.tenKho, x.maHang), x.slNhap, x.ngayCt, x.soDonHang)));
  const theoNhom = new Map<string, typeof ds>();
  for (const x of ds) { const k = nhom(x.soCt, x.tenKho, x.maHang); theoNhom.set(k, [...(theoNhom.get(k) ?? []), x]); }
  const appNhom = new Map<string, DongApp[]>();
  for (const r of app) { const k = nhom(r.doc_no, r.warehouse_name, r.part_code); appNhom.set(k, [...(appNhom.get(k) ?? []), r]); }

  const nhap: DongNhapApi[] = [];
  const can_xem: DongCanXem[] = [];
  for (const x of ds) {
    const n = nhom(x.soCt, x.tenKho, x.maHang);
    const k = khoa(n, x.slNhap, x.ngayCt, x.soDonHang);
    const cu = appNhom.get(n) ?? [];
    const trung = cu.filter((r) => khoa(n, r.qty_in, r.doc_date, r.approval_code_raw) === k);
    if (trung.some((r) => !r.voided_at)) { nhap.push(x); continue; } // da co -> buoc xem truoc bao "Da co"
    // cung CT + ma + SL nhung ma PO khac, duoc nap MOI hon -> chung tu da doi PO, dong nay la ban cu
    const moiHon = (theoNhom.get(n) ?? []).find((y) => y.slNhap === x.slNhap && y.soDonHang !== x.soDonHang && Date.parse(y.capNhatLuc) > Date.parse(x.capNhatLuc));
    const lech = cu.filter((r) => !r.voided_at && !khoaApi.has(khoa(n, r.qty_in, r.doc_date, r.approval_code_raw)));
    let ly = "";
    if (moiHon) ly = `Bản cũ, đã đổi sang ${moiHon.soDonHang}`;
    else if (trung.length) ly = "Đã hủy trong app";
    else if (lech.length) {
      const r = lech[0];
      const khac = [
        r.qty_in !== x.slNhap ? `SL ${r.qty_in}` : "", up(r.approval_code_raw) !== up(x.soDonHang) ? `mã PO ${r.approval_code_raw}` : "", r.doc_date !== x.ngayCt ? `ngày ${r.doc_date}` : "",
      ].filter(Boolean).join(", ");
      ly = `App ghi khác: ${khac}`;
    }
    if (!ly) { nhap.push(x); continue; }
    can_xem.push({ doc_no: x.soCt, doc_date: x.ngayCt, warehouse_name: x.tenKho, part_code: x.maHang, part_name: x.tenHang, qty_in: x.slNhap, approval_code_raw: x.soDonHang, ly_do: ly });
  }
  return { nhap, can_xem };
}

export const sangMisaRow = (x: DongNhapApi) => ({
  "Mã kho": x.maKho, "Tên kho": x.tenKho, "Mã hàng": x.maHang, "Tên hàng": x.tenHang, "Ngày hạch toán": x.ngayHachToan, "Ngày chứng từ": x.ngayCt,
  "Số chứng từ": x.soCt, "ĐVT": x.dvt, "Diễn giải": x.dienGiai, "Số lượng Nhập": x.slNhap, "Mã phê duyệt": x.soDonHang,
});

export class LoiNguonKho extends Error {
  constructor(public ma: string, public thongBao: string) { super(ma); }
}

/** Tai het phieu nhap co ngay CT trong [tu, den]. Ke toan nap file giua chung (409) -> tai lai tu dau 1 lan. */
export async function taiPhieuNhap(env: Env, tu: string, den: string): Promise<{ dong: DongNhapApi[]; duLieuDen: any }> {
  if (!env.KHO_API_KEY || !env.KHO_API_BASE_URL) throw new LoiNguonKho("CHUA_CAU_HINH", "Chưa cấu hình khóa kết nối hệ thống kho.");
  for (let lan = 0; lan < 2; lan++) {
    const dong: DongNhapApi[] = [];
    let conTro = "", duLieuDen: any = null, lamLai = false;
    for (let trang = 0; trang < 30; trang++) {
      const p = new URLSearchParams({ tu_ngay: tu, den_ngay: den, gioi_han: "1000", ...(conTro ? { con_tro: conTro } : {}) });
      let r: Response;
      try {
        r = await fetch(`${env.KHO_API_BASE_URL}/nhap-hang?${p}`, { headers: { "X-Api-Key": env.KHO_API_KEY }, signal: AbortSignal.timeout(20000) });
      } catch { throw new LoiNguonKho("KHONG_KET_NOI", "Không kết nối được hệ thống kho. Thử lại sau hoặc tải file."); }
      if (r.status === 409) { lamLai = true; break; }
      const j = (await r.json().catch(() => null)) as any;
      if (!r.ok || !j?.ok || !Array.isArray(j.duLieu)) throw new LoiNguonKho(j?.loi ?? `HTTP_${r.status}`, j?.thongBao ?? "Hệ thống kho trả lỗi. Thử lại sau hoặc tải file.");
      dong.push(...j.duLieu);
      duLieuDen = j.duLieuDen;
      if (!j.conTiep) return { dong, duLieuDen };
      conTro = j.conTro;
    }
    if (!lamLai) throw new LoiNguonKho("QUA_NHIEU", "Quá nhiều dữ liệu trong kỳ — chọn kỳ ngắn hơn.");
  }
  throw new LoiNguonKho("DU_LIEU_DANG_DOI", "Kế toán đang nạp dữ liệu bên hệ thống kho. Thử lại sau ít phút.");
}

/** Phien ban phieu nhap moi nhat ben he thong kho (1 luot goi nhe, de biet co can tai lai khong). */
export async function tinhTrangNhap(env: Env): Promise<{ phienBan: string; napLuc: string }> {
  if (!env.KHO_API_KEY || !env.KHO_API_BASE_URL) throw new LoiNguonKho("CHUA_CAU_HINH", "Chưa cấu hình khóa kết nối hệ thống kho.");
  let r: Response;
  try {
    r = await fetch(`${env.KHO_API_BASE_URL}/tinh-trang`, { headers: { "X-Api-Key": env.KHO_API_KEY }, signal: AbortSignal.timeout(20000) });
  } catch { throw new LoiNguonKho("KHONG_KET_NOI", "Không kết nối được hệ thống kho."); }
  const j = (await r.json().catch(() => null)) as any;
  if (!r.ok || !j?.ok || !j.nhapHang?.napLuc) throw new LoiNguonKho(j?.loi ?? `HTTP_${r.status}`, j?.thongBao ?? "Hệ thống kho trả lỗi.");
  return { phienBan: j.nhapHang.phienBan, napLuc: j.nhapHang.napLuc };
}
