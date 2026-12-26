import type { AppUser } from "../types";
import { canEditPlan } from "./eoAccess";
import { bumpVersions } from "./dataVersions";
import { nowVN } from "./vnTime";

/**
 * v0.217 (TDH-067) IMPORT NGAY DU KIEN hang loat bang Excel 4 cot: Ma PO · Ma LK · Kho · Ngay du kien (BRD thiet-ke/import-ngay-dk.html ban 4).
 * kiemNgayDk = CHI DOC: doi chieu tung dong file voi dong don, tra ket qua DAT / CANH_BAO / LOI / BO_QUA + viec se lam (chua ghi).
 *  - Tim dong bang DUNG 3 cot PO + ma LK (ma dang dung hoac ma goc) + kho; khop nhieu dong don -> sua tat ca (canh bao).
 *  - Ngay moi ap cho CA phan chua ve cua dong don: dot NGAY chua ve du (hang ve tru dan dot som truoc) doi ngay; SL chua len ke hoach -> them dot.
 *    Dot da ve du giu nguyen. KHONG doc / sua ke hoach TUAN (chi lay thu Bay cua tuan lam "ngay cu" tam de hien).
 */
export interface DongFile { _row?: number; ma_po?: unknown; part_code?: unknown; warehouse?: unknown; planned_date?: unknown }
export type KetQuaKiem = "DAT" | "CANH_BAO" | "LOI" | "BO_QUA";
/** Viec se lam tren 1 dong don: doi ngay cac dot cu + them 1 dot cho phan chua len ke hoach (them_sl = 0: khong them). */
export interface ViecNgayDk { eo_item_id: number; eo_id: number; part_code: string; doi: { id: number; ngay_cu: string; sl: number }[]; them_sl: number; sl_chua_ve: number }
export interface DongKiem {
  _row: number; ma_po: string; part_code: string; warehouse: string;
  ket_qua: KetQuaKiem; ma: string[]; ly_do: string;
  eo_id?: number; part_name?: string; doi_tac?: string | null;
  /** cac ngay du kien dang co cua phan chua ve; tam_tuan = ngay dang lay tam theo ke hoach tuan */
  ngay_cu: string[]; tam_tuan: string | null; ngay_moi: string | null;
  sl_chua_ve: number; viec: ViecNgayDk[];
  /** THEM = truoc do chua co ngay thuc te (trong / ngay tam theo tuan) · DOI = doi ngay dang co; lui = ngay moi muon hon ngay muon nhat dang co */
  kieu?: "THEM" | "DOI"; lui?: boolean;
}

export const MAX_DONG_NGAY_DK = 5000;
const CHUNK = 400;
const tron = (n: number) => Math.round(n * 1000) / 1000;
const chu = (s: unknown) => String(s ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
const khoa = (s: unknown) => chu(s).toUpperCase();
const dmy = (s: string) => s.slice(0, 10).split("-").reverse().join("/");
const lech = (a: string, b: string) => Math.round((Date.parse(`${b.slice(0, 10)}T00:00:00Z`) - Date.parse(`${a.slice(0, 10)}T00:00:00Z`)) / 86400_000);
/** 'YYYY-MM-DD' co that (31/02 -> sai) va nam hop ly (go nham 2062, o so le doc thanh 1900). */
function ngayHopLe(s: string, namNay: number): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s && +m[1] >= 2020 && +m[1] <= namNay + 2;
}

interface DongDon {
  id: number; eo_id: number; part_code: string; part_code_goc: string | null; part_name: string | null; warehouse: string; supplier: string | null;
  current_qty: number; line_status: string; da_ve: number;
}
interface Eo { id: number; c1: string; c2: string; trang_thai: string; created_by: string }
interface Dot { id: number; eo_item_id: number; planned_date: string; planned_qty: number; loai: string; tuan: string | null }

async function theoLo<T>(db: D1Database, sql: string, ds: (string | number)[]): Promise<T[]> {
  const st: D1PreparedStatement[] = [];
  for (let i = 0; i < ds.length; i += CHUNK) st.push(db.prepare(sql).bind(JSON.stringify(ds.slice(i, i + CHUNK))));
  return st.length ? (await db.batch<T>(st)).flatMap((r) => r.results) : [];
}

export async function kiemNgayDk(db: D1Database, u: AppUser, vao: DongFile[]): Promise<{ rows: DongKiem[]; tong: Record<KetQuaKiem, number> & { tat_ca: number } }> {
  const homNay = nowVN().slice(0, 10), namNay = +homNay.slice(0, 4);
  const file = vao.map((r, i) => ({ _row: Number(r._row) || i + 1, ma_po: chu(r.ma_po), part_code: chu(r.part_code), warehouse: chu(r.warehouse), ngay: chu(r.planned_date) }));

  // ---- nap PO, dong don, dot ke hoach, hang da ve
  const eoBy = new Map<string, Eo>();
  const maPo = [...new Set(file.filter((r) => r.ngay && r.ma_po).map((r) => khoa(r.ma_po)))];
  for (const cot of ["eo_code", "approval_code"]) {
    for (const e of await theoLo<Eo>(db, `SELECT id, UPPER(TRIM(eo_code)) c1, UPPER(TRIM(COALESCE(approval_code, ''))) c2, trang_thai, created_by FROM eo
      WHERE UPPER(TRIM(${cot})) IN (SELECT value FROM json_each(?))`, maPo)) { eoBy.set(e.c1, e); if (e.c2) eoBy.set(e.c2, e); }
  }
  const eoIds = [...new Set([...eoBy.values()].filter((e) => e.trang_thai === "ISSUED").map((e) => e.id))];
  const [dongDon, dots] = await Promise.all([
    theoLo<DongDon>(db, `SELECT i.id, i.eo_id, i.part_code, i.part_code_goc, i.part_name, i.warehouse, i.supplier, i.current_qty, i.line_status,
        COALESCE((SELECT SUM(r.qty_in) FROM amis_receipt r WHERE r.matched_eo_item_id = i.id AND r.match_status = 'MATCHED_EO' AND r.voided_at IS NULL), 0) da_ve
      FROM eo_item i WHERE i.eo_id IN (SELECT value FROM json_each(?)) ORDER BY i.id`, eoIds),
    theoLo<Dot>(db, `SELECT p.id, p.eo_item_id, substr(p.planned_date, 1, 10) planned_date, p.planned_qty, p.loai, p.tuan FROM item_plan p
      WHERE p.deleted_at IS NULL AND p.eo_item_id IN (SELECT id FROM eo_item WHERE eo_id IN (SELECT value FROM json_each(?))) ORDER BY p.planned_date, p.id`, eoIds),
  ]);
  const dongBy = new Map<string, DongDon[]>(); // "eo|ma|kho" -> cac dong (ma hien tai va ma goc)
  for (const d of dongDon) for (const ma of new Set([khoa(d.part_code), khoa(d.part_code_goc)])) {
    if (!ma) continue;
    const k = `${d.eo_id}|${ma}|${khoa(d.warehouse)}`;
    dongBy.set(k, [...(dongBy.get(k) ?? []), d]);
  }
  const maCua = new Set(dongDon.flatMap((d) => [`${d.eo_id}|${khoa(d.part_code)}`, `${d.eo_id}|${khoa(d.part_code_goc)}`]));
  const dotBy = new Map<number, Dot[]>();
  for (const p of dots) dotBy.set(p.eo_item_id, [...(dotBy.get(p.eo_item_id) ?? []), p]);

  // ---- kiem tung dong file
  const choCua = new Map<DongKiem, number[]>(); // dong file -> cac dong don con cho hang ma no khop
  const out = file.map((r): DongKiem => {
    const kq: DongKiem = { _row: r._row, ma_po: r.ma_po, part_code: r.part_code, warehouse: r.warehouse, ket_qua: "LOI", ma: [], ly_do: "", ngay_cu: [], tam_tuan: null, ngay_moi: null, sl_chua_ve: 0, viec: [] };
    const tra = (ket_qua: KetQuaKiem, ma: string | string[], ly_do: string): DongKiem => ({ ...kq, ket_qua, ma: ([] as string[]).concat(ma), ly_do });
    if (!r.ngay) return tra("BO_QUA", "TRONG_NGAY", "Để trống ngày dự kiến");
    const thieu = [!r.ma_po && "Mã PO", !r.part_code && "Mã linh kiện", !r.warehouse && "Kho"].filter(Boolean);
    if (thieu.length) return tra("LOI", "THIEU_COT", `Thiếu ${thieu.join(", ")}`);
    if (!ngayHopLe(r.ngay, namNay)) return tra("LOI", "SAI_NGAY", `Ngày dự kiến không hợp lệ: "${r.ngay.slice(0, 30)}" (ghi dạng dd/mm/yyyy)`);
    kq.ngay_moi = r.ngay;
    const eo = eoBy.get(khoa(r.ma_po));
    if (!eo) return tra("LOI", "KHONG_CO_PO", "Không tìm thấy PO");
    kq.eo_id = eo.id;
    if (eo.trang_thai === "CANCELLED") return tra("LOI", "PO_DA_HUY", "PO đã hủy");
    if (eo.trang_thai !== "ISSUED") return tra("LOI", "CHUA_BAN_HANH", "PO chưa ban hành");
    const khop = dongBy.get(`${eo.id}|${khoa(r.part_code)}|${khoa(r.warehouse)}`) ?? [];
    if (!khop.length) return maCua.has(`${eo.id}|${khoa(r.part_code)}`) ? tra("LOI", "SAI_KHO", `PO có mã này nhưng không ở kho "${r.warehouse}"`) : tra("LOI", "KHONG_CO_MA", "PO không có mã linh kiện này");
    kq.part_name = khop[0].part_name ?? ""; kq.doi_tac = khop[0].supplier;
    const song = khop.filter((d) => d.line_status === "ACTIVE");
    if (!song.length) return tra("LOI", "DONG_DA_HUY", "Dòng linh kiện đã hủy");
    if (!canEditPlan(u, eo)) return tra("LOI", "KHONG_CO_QUYEN", "Bạn không có quyền sửa ngày dự kiến của PO này");

    const cu = new Set<string>();
    const cho: DongDon[] = [];
    let coDoi = false, laTam = false;
    for (const d of song) {
      const chuaVe = tron(d.current_qty - d.da_ve);
      if (chuaVe <= 0) continue;
      cho.push(d);
      kq.sl_chua_ve = tron(kq.sl_chua_ve + chuaVe);
      const ds = dotBy.get(d.id) ?? [];
      const ng = ds.filter((p) => p.loai !== "TUAN");
      let ve = d.da_ve, tong = 0;
      const viec: ViecNgayDk = { eo_item_id: d.id, eo_id: d.eo_id, part_code: d.part_code, doi: [], them_sl: 0, sl_chua_ve: chuaVe };
      for (const p of ng) {
        const q = Number(p.planned_qty) || 0;
        const du = ve >= q - 1e-9;
        ve = Math.max(0, ve - q); tong += q;
        if (du) continue; // dot da ve du: giu nguyen
        cu.add(p.planned_date);
        if (p.planned_date !== r.ngay) viec.doi.push({ id: p.id, ngay_cu: p.planned_date, sl: q });
      }
      // SL chua len ke hoach = SL dat - tong cac dot (KHONG tru hang da ve): sau khi ghi, tong dot = SL dat nen tru dan ra dung SL chua ve va import lai khong them nua.
      // Ngoai le: moi dot chua ve du da dung ngay nay va du cho SL chua ve -> coi la trung ngay cu.
      viec.them_sl = Math.max(0, tron(d.current_qty - tong));
      if (!viec.doi.length && ng.some((p) => p.planned_date === r.ngay) && tong >= chuaVe - 1e-9) viec.them_sl = 0;
      if (!ng.length) { // chua co ngay thuc te: ngay cu = thu Bay cua tuan muon nhat (giong ngay tam cac man dang hien)
        const t = ds[ds.length - 1];
        if (t) { cu.add(t.planned_date); kq.tam_tuan = t.tuan; laTam = true; }
      }
      if (viec.doi.length || viec.them_sl > 0) { coDoi = true; kq.viec.push(viec); }
    }
    kq.ngay_cu = [...cu].sort();
    if (!cho.length) return tra("BO_QUA", "DA_VE_DU", "Đã về đủ hàng");
    const giu = (r2: DongKiem) => { choCua.set(r2, cho.map((d) => d.id)); return r2; };
    if (!coDoi) return giu(tra("BO_QUA", "TRUNG_NGAY_CU", "Trùng ngày đang có"));

    const cb: [string, string][] = [];
    if (r.ngay < homNay) cb.push(["NGAY_DA_QUA", "ngày đã qua"]);
    if (cho.length > 1) cb.push(["KHOP_NHIEU_DONG", `khớp ${cho.length} dòng trong PO, sửa tất cả`]);
    if (kq.viec.some((v) => new Set(v.doi.map((x) => x.ngay_cu)).size + (dotBy.get(v.eo_item_id)?.some((p) => p.loai !== "TUAN" && p.planned_date === r.ngay && !v.doi.some((x) => x.id === p.id)) ? 1 : 0) > 1))
      cb.push(["GOP_DOT", "nhiều đợt sẽ về chung 1 ngày"]);
    const cuoi = kq.ngay_cu[kq.ngay_cu.length - 1];
    const n = cuoi ? lech(cuoi, r.ngay) : 0;
    const doi = !cuoi ? "thêm ngày" : laTam && kq.ngay_cu.length === 1 ? `ngày thực tế, thay ngày tạm ${dmy(cuoi)}` : n > 0 ? `lùi ${n} ngày` : n < 0 ? `sớm hơn ${-n} ngày` : "bổ sung ngày cho phần chưa lên kế hoạch";
    kq.kieu = !cuoi || laTam ? "THEM" : "DOI"; kq.lui = kq.kieu === "DOI" && n > 0;
    return giu(tra(cb.length ? "CANH_BAO" : "DAT", cb.map((x) => x[0]), [doi, ...cb.map((x) => x[1])].join(" · ")));
  });

  // ---- cung 1 DONG DON xuat hien nhieu lan trong file (ke ca 1 lan ghi ma dang dung, 1 lan ghi ma goc): khac ngay -> loi ca nhom, cung ngay -> chi lam 1 lan
  const nhom = new Map<number, DongKiem[]>();
  for (const r of out) for (const id of choCua.get(r) ?? []) nhom.set(id, [...(nhom.get(id) ?? []), r]);
  const xungDot = new Map<DongKiem, Set<DongKiem>>();
  for (const ds of nhom.values()) for (const r of ds) for (const x of ds) if (x.ngay_moi !== r.ngay_moi) xungDot.set(r, (xungDot.get(r) ?? new Set()).add(x));
  for (const [r, ds] of xungDot) Object.assign(r, { ket_qua: "LOI", ma: ["TRUNG_TRONG_FILE"], viec: [], ly_do: `Dòng ${[...ds].map((x) => x._row).slice(0, 5).join(", ")} trong file cùng PO, mã, kho nhưng ghi ngày khác` });
  const daCo = new Map<number, number>(); // dong don -> dong file dau tien lam
  for (const r of out) {
    if (!r.viec.length) continue;
    const truoc = r.viec.map((v) => daCo.get(v.eo_item_id)).find((x) => x != null);
    r.viec = r.viec.filter((v) => !daCo.has(v.eo_item_id));
    for (const v of r.viec) daCo.set(v.eo_item_id, r._row);
    if (!r.viec.length) Object.assign(r, { ket_qua: "BO_QUA", ma: ["LAP_TRONG_FILE"], ly_do: `Lặp lại dòng ${truoc} trong file` });
  }
  const tong = { DAT: 0, CANH_BAO: 0, LOI: 0, BO_QUA: 0, tat_ca: out.length };
  for (const r of out) tong[r.ket_qua]++;
  return { rows: out, tong };
}

/**
 * GHI cac dong da tick (chon = _row). Luon KIEM LAI toan file tren du lieu hien tai (khong tin ket qua kiem cua client): dong nay gio thanh loi / bo qua thi khong ghi.
 * Ghi nhu sua tay tung dot: doi -> UPDATE_PLAN, them -> ADD_PLAN (metadata.nguon = import_ngay_dk + ten file + so dong file) -> dem lui, tu giai trinh... chay nhu cu.
 * Bam dup / 2 nguoi cung import: nhat ky va du lieu ghi trong 1 batch voi CUNG dieu kien (dot van con ngay cu; tong dot NGAY + SL them <= SL dat) -> lan sau khong ghi gi.
 */
export async function ghiNgayDk(db: D1Database, u: AppUser, vao: DongFile[], chon: number[], tenFile: string) {
  const k = await kiemNgayDk(db, u, vao);
  const tick = new Set(chon.map(Number));
  const ds = k.rows.filter((r) => tick.has(r._row));
  const ghi = ds.filter((r) => r.ket_qua === "DAT" || r.ket_qua === "CANH_BAO");
  const now = nowVN();
  const nguon = tenFile.slice(0, 200) || null;
  const doi = ghi.flatMap((r) => r.viec.flatMap((v) => v.doi.map((d) => [d.id, d.ngay_cu, r.ngay_moi, r._row])));
  const them = ghi.flatMap((r) => r.viec.filter((v) => v.them_sl > 0).map((v) => [v.eo_item_id, v.eo_id, r.ngay_moi, v.them_sl, r._row]));
  const st: D1PreparedStatement[] = [];
  const laDoi: number[] = [], laThem: number[] = [];
  const J = (i: number) => `json_extract(j.value, '$[${i}]')`;
  const CON_NGAY_CU = `p.deleted_at IS NULL AND p.loai <> 'TUAN' AND substr(p.planned_date, 1, 10) = ${J(1)}`;
  const CON_CHO = `(SELECT COALESCE(SUM(p.planned_qty), 0) FROM item_plan p WHERE p.eo_item_id = i.id AND p.deleted_at IS NULL AND p.loai <> 'TUAN') + ${J(3)} <= i.current_qty + 1e-9 AND i.line_status = 'ACTIVE'`;
  for (let i = 0; i < doi.length; i += CHUNK) {
    const js = JSON.stringify(doi.slice(i, i + CHUNK));
    st.push(db.prepare(
      `INSERT INTO event_log (entity_type, entity_id, eo_id, event_type, before_json, after_json, metadata_json, user_email, created_at)
       SELECT 'eo_item', p.eo_item_id, i.eo_id, 'UPDATE_PLAN',
              json_object('planned_date', p.planned_date, 'planned_qty', p.planned_qty, 'factory_committed_date', p.factory_committed_date), json_object('planned_date', ${J(2)}),
              json_object('eo_item_id', p.eo_item_id, 'plan_id', p.id, 'loai', 'NGAY', 'nguon', 'import_ngay_dk', 'ten_file', ?, 'dong_file', ${J(3)}), ?, ?
       FROM json_each(?) j JOIN item_plan p ON p.id = ${J(0)} JOIN eo_item i ON i.id = p.eo_item_id WHERE ${CON_NGAY_CU}`,
    ).bind(nguon, u.email, now, js));
    laDoi.push(st.length);
    st.push(db.prepare(
      `UPDATE item_plan SET planned_date = j.moi, updated_by = ?, updated_at = ?
       FROM (SELECT ${J(0)} id, ${J(1)} cu, ${J(2)} moi FROM json_each(?) j) j
       WHERE item_plan.id = j.id AND item_plan.deleted_at IS NULL AND item_plan.loai <> 'TUAN' AND substr(item_plan.planned_date, 1, 10) = j.cu`,
    ).bind(u.email, now, js));
  }
  for (let i = 0; i < them.length; i += CHUNK) {
    const js = JSON.stringify(them.slice(i, i + CHUNK));
    st.push(db.prepare(
      `INSERT INTO event_log (entity_type, entity_id, eo_id, event_type, after_json, metadata_json, user_email, created_at)
       SELECT 'eo_item', i.id, i.eo_id, 'ADD_PLAN', json_object('eo_item_id', i.id, 'planned_date', ${J(2)}, 'planned_qty', ${J(3)}),
              json_object('eo_item_id', i.id, 'loai', 'NGAY', 'nguon', 'import_ngay_dk', 'ten_file', ?, 'dong_file', ${J(4)}), ?, ?
       FROM json_each(?) j JOIN eo_item i ON i.id = ${J(0)} WHERE ${CON_CHO}`,
    ).bind(nguon, u.email, now, js));
    laThem.push(st.length);
    st.push(db.prepare(
      `INSERT INTO item_plan (eo_item_id, planned_date, planned_qty, loai, created_by, created_at)
       SELECT i.id, ${J(2)}, ${J(3)}, 'NGAY', ?, ? FROM json_each(?) j JOIN eo_item i ON i.id = ${J(0)} WHERE ${CON_CHO}`,
    ).bind(u.email, now, js));
  }
  let daGhi = 0;
  if (st.length) {
    const rs = await db.batch(st);
    daGhi = [...laDoi, ...laThem].reduce((s, x) => s + (rs[x].meta.changes ?? 0), 0);
    if (daGhi) await bumpVersions(db, ["eo"]);
  }
  return {
    ok: true, ten_file: nguon,
    /** false = co nguoi vua sua cung dong (hoac bam dup) nen mot phan khong ghi -> FE bao kiem lai file */
    du: daGhi === doi.length + them.length, so_dot_ghi: daGhi, so_dot_can: doi.length + them.length,
    da_luu: ghi.length, them_ngay: ghi.filter((r) => r.kieu === "THEM").length, doi_ngay: ghi.filter((r) => r.kieu === "DOI").length, lui: ghi.filter((r) => r.lui).length,
    khong_luu: ds.filter((r) => !ghi.includes(r)), tong: k.tong,
  };
}
