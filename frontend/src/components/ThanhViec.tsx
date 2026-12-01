import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * v0.174 THANH VIEC GHIM DAY (giai doan 2 chuyen giao dien - mau Doi soat B2B, skill giao-dien-apple "Thanh hanh dong day — LUON CO DINH"):
 * trai = buoc hien tai (vien den) + vai tro phai lam (vien cam) + mo ta viec 1 dong; 1 nut chinh vang "Lam ngay ›"; phai / ⋯ = thao tac phu.
 * position: fixed; bottom: 0 - left = var(--dl) (be rong thanh icon + cot 2, AppShell dat), dien thoai left 0. Trang dung thanh nay phai
 * chua padding-bottom (class .co-thanh-viec tren khung trang).
 */
export interface ViecPhu { label: ReactNode; onClick: () => void; nguyHiem?: boolean; title?: string }
export function ThanhViec({ buoc, vaiTro, moTa, chinh, phu = [], hienPhu = 2 }: {
  buoc: ReactNode; vaiTro?: ReactNode; moTa?: ReactNode;
  chinh?: { label: ReactNode; onClick: () => void; title?: string; tat?: boolean } | null;
  phu?: ViecPhu[];
  /** so thao tac phu hien thang tren may tinh (con lai vao ⋯) */
  hienPhu?: number;
}) {
  const [mo, setMo] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!mo) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setMo(false); };
    window.addEventListener("mousedown", h);
    return () => window.removeEventListener("mousedown", h);
  }, [mo]);
  const thang = phu.slice(0, hienPhu), con = phu.slice(hienPhu);
  return (
    <div className="thanh-viec" role="region" aria-label="Việc cần làm">
      <div className="tv-info">
        <div className="tv-dong"><span className="tv-buoc">{buoc}</span>{vaiTro && <span className="tv-vai">{vaiTro}</span>}</div>
        {moTa && <span className="tv-mota">{moTa}</span>}
      </div>
      {chinh && <button className="btn primary tv-chinh" disabled={chinh.tat} onClick={chinh.onClick} title={chinh.title}>{chinh.label}</button>}
      <div className="tv-sp" />
      <div className="tv-phu">
        {thang.map((x, i) => <button key={i} className={`btn sm${x.nguyHiem ? " danger" : ""}`} title={x.title} onClick={x.onClick}>{x.label}</button>)}
      </div>
      {(con.length > 0 || phu.length > 0) && (
        <div ref={ref} className={`tv-them${con.length ? "" : " chi-dt"}`}>
          <button className="tv-ba-cham" aria-label="Thao tác khác" title="Thao tác khác" onClick={() => setMo((v) => !v)}>⋯</button>
          {mo && (
            <div className="tv-menu" role="menu">
              {/* dien thoai: moi thao tac phu; may tinh: chi phan con lai */}
              {phu.map((x, i) => (
                <button key={i} role="menuitem" className={`tv-menu-it${x.nguyHiem ? " nguy" : ""}${i < hienPhu ? " chi-dt" : ""}`} title={x.title}
                  onClick={() => { setMo(false); x.onClick(); }}>{x.label}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
