/**
 * v0.217 (TDH-067) 2 LOAI KE HOACH cua 1 dong LK - ban FE cua backend lib/loaiKeHoach.ts (doi quy tac thi sua CA HAI):
 *  NGAY = ngay du kien thuc te · TUAN = ke hoach tuan. Moi loai tu <= SL dat, KHONG cong chung.
 *  Ngay du kien: lay NGAY, chua co thi tam lay thu Bay cua tuan (nhan "Tạm theo tuần N"). Bao cao / da len KH: lay TUAN, khong co tuan thi NGAY.
 */
import { useToast } from "../gd/ThanhTren";

type Dot = { eo_item_id?: number; id?: number; loai?: string | null; tuan?: string | null; planned_date?: string | null; planned_qty?: number | null };
export const laTuan = (p: { loai?: string | null }) => p.loai === "TUAN";
const cong = (ds: Dot[]) => ds.reduce((s, p) => s + (Number(p.planned_qty) || 0), 0);

/** Cac dot dung cho NGAY DU KIEN cua 1 dong. */
export const dotNgayDk = <T extends Dot>(ds: T[]) => { const ng = ds.filter((p) => !laTuan(p)); return ng.length ? ng : ds; };
/** Cac dot dung cho BAO CAO ke hoach / thuc ve cua 1 dong (moi dong chi tinh 1 loai). */
export const dotBaoCao = <T extends Dot>(ds: T[]) => { const t = ds.filter(laTuan); return t.length ? t : ds; };
/** Bao cao tren nhieu dong: gom theo dong roi moi chon loai. */
export function dotBaoCaoNhieuDong<T extends Dot>(ds: T[]): T[] {
  const m = new Map<number, T[]>();
  for (const p of ds) m.set(p.eo_item_id!, [...(m.get(p.eo_item_id!) ?? []), p]);
  return [...m.values()].flatMap(dotBaoCao);
}
/** Tong SL cac dot CUNG LOAI cua 1 dong (o nhap "con duoc len"); tru = dot dang sua. */
export const tongCungLoai = (plans: Dot[], itemId: number, tuan = false, tru?: number | null) =>
  cong(plans.filter((p) => p.eo_item_id === itemId && laTuan(p) === tuan && (tru == null || p.id !== tru)));
/** Tong lon nhat trong 2 loai (so voi SL dat khi giam SL). */
export const tongLonNhat = (ds: Dot[]) => Math.max(cong(ds.filter(laTuan)), cong(ds.filter((p) => !laTuan(p))));
export const tongKhBaoCao = (ds: Dot[]) => cong(dotBaoCao(ds));

/** Ngay du kien + nhan tuan (null = ngay thuc te) tinh tu cac dot cua 1 dong - khi chua co so lieu theo doi tu server. */
export function ngayDkTuDot(ds: Dot[]): { dk: string | null; tam: string | null } {
  const p = [...dotNgayDk(ds)].sort((a, b) => String(a.planned_date).localeCompare(String(b.planned_date))).pop();
  return { dk: p?.planned_date ?? null, tam: p && laTuan(p) ? p.tuan ?? null : null };
}

/** "Y26-W52" -> "tuần 52" */
export const tuanSo = (t: string) => `tuần ${Number(t.split("W")[1]) || t}`;
export const giaiTam = (t: string) => `Ngày này do hệ thống tự lấy: thứ Bảy của ${tuanSo(t)} trong kế hoạch tuần. Chưa có ngày dự kiến thực tế.`;
/** Cot Excel "Nguồn ngày dự kiến". */
export const nguonNgayDk = (dk: unknown, tam?: string | null) => (!dk ? "" : tam ? `Tạm theo ${tuanSo(tam)}, chưa có ngày thực tế` : "Thực tế");

/** Nhan tim canh ngay du kien; re chuot xem giai thich, cham / bam hien thong bao (dien thoai khong co re chuot). Khong mo dong khi bam. */
export function NhanTam({ tuan, ngan }: { tuan?: string | null; ngan?: boolean }) {
  const toast = useToast();
  if (!tuan) return null;
  return <button type="button" className="badge b-vio nhan-tam" title={giaiTam(tuan)} aria-label={giaiTam(tuan)}
    onClick={(e) => { e.stopPropagation(); toast(giaiTam(tuan)); }}>{ngan ? `Tạm · T${Number(tuan.split("W")[1])}` : `Tạm theo ${tuanSo(tuan)}`}</button>;
}

/** Dai thong bao dau bang: con bao nhieu dong / PO dang dung ngay tam; bam de loc / bo loc. */
export function DaiNgayTam({ n, donVi, loc, onLoc, onImport }: { n: number; donVi: string; loc: boolean; onLoc: () => void; onImport?: () => void }) {
  if (!n && !loc) return null;
  return (
    <div className="note dai-tam">
      <span><b>{n.toLocaleString("vi-VN")} {donVi}</b> đang dùng ngày tạm theo kế hoạch tuần, chưa có ngày dự kiến thực tế.</span>
      <button className="lnk" onClick={onLoc}>{loc ? "Bỏ lọc ×" : "Lọc ra"}</button>
      {onImport && <button className="lnk" onClick={onImport}>Nhập ngày thực tế bằng Excel</button>}
    </div>
  );
}
