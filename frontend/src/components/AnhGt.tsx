/**
 * v0.172 (chu he thong 01/12/2026 "giai trinh vi pham co ca anh bang chung, sao khong thay hien o dau ca?"):
 * anh bang chung cua giai trinh / lien he NCC = o anh thu nho, bam mo anh goc (tab moi).
 * Du lieu: cot hinh_anh (JSON [{name, drive_file_id, url}]) cua tl_giai_trinh / tl_lien_he - anh upload qua
 * POST /theo-doi/upload, Google Drive chia se cong khai theo link -> lay anh thu nho bang drive.google.com/thumbnail.
 */
export interface Anh { name?: string; drive_file_id?: string; url: string }

/** Doc cot hinh_anh (chuoi JSON hoac mang) -> danh sach anh co url; loi / rong -> [] */
export function docAnh(v: unknown): Anh[] {
  let a: unknown = v;
  if (typeof v === "string") { try { a = JSON.parse(v || "[]"); } catch { return []; } }
  return Array.isArray(a) ? (a as any[]).filter((x) => x && typeof x.url === "string" && x.url) : [];
}

const thuNho = (a: Anh, px: number) =>
  a.drive_file_id ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(a.drive_file_id)}&sz=w${Math.max(120, px * 3)}` : a.url;

/**
 * O anh thu nho. size = canh o (px); max = so o toi da (con lai hien "+N", bam mo anh ke tiep).
 * Chan click lan ra ngoai: o trong dong bang (DataTable onRowClick) bam anh khong mo dong.
 */
export function AnhGt({ v, size = 56, max, nhan }: { v: unknown; size?: number; max?: number; nhan?: boolean }) {
  const ds = docAnh(v);
  if (!ds.length) return null;
  const hien = max ? ds.slice(0, max) : ds;
  const con = ds.length - hien.length;
  return (
    <span className="anh-gt" onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
      {nhan && <span className="anh-gt-nhan">📷 {ds.length} ảnh bằng chứng</span>}
      {hien.map((a, i) => (
        <a key={a.drive_file_id ?? `${i}-${a.url}`} href={a.url} target="_blank" rel="noopener noreferrer" style={{ width: size, height: size }}
          title={`${a.name ?? "Ảnh bằng chứng"} — bấm để mở ảnh gốc`}>
          <span aria-hidden>📷</span>
          <img src={thuNho(a, size)} alt={a.name ?? "Ảnh bằng chứng"} loading="lazy" referrerPolicy="no-referrer"
            onError={(e) => { e.currentTarget.style.display = "none"; }} />
        </a>
      ))}
      {con > 0 && (
        <a href={ds[hien.length].url} target="_blank" rel="noopener noreferrer" className="anh-gt-them" style={{ width: size, height: size }}
          title={`Còn ${con} ảnh nữa — bấm để mở ảnh tiếp theo`}>+{con}</a>
      )}
    </span>
  );
}
