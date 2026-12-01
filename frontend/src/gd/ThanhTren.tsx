/**
 * v0.177 THANH TREN + TAM TRUOT + THONG BAO NHANH dung chung cho khung moi (dot 1 "giong 100% demo").
 * Trang da chuyen goi useThanhTren({...}) de day tieu de / tab chu / o tim / bo loc len thanh tren cua khung (giong demo: tabs nam tren thanh tren).
 * Tim kiem: o tim tren thanh tren -> useTimKiem() tra chuoi dang go (BangDemo tu loc theo chuoi nay).
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export interface TabTren { k: string; l: ReactNode; c?: number | string | null; red?: boolean }
export interface CauHinhTren {
  tieuDe?: string; phu?: string;
  tabs?: TabTren[]; tab?: string; onTab?: (k: string) => void;
  /** nut quay lai (trang chi tiet) */
  back?: () => void;
  /** nut them giua tieu de va nut tai lai (vd ‹ › chuyen PO, ☰ Nhat ky) */
  truoc?: ReactNode;
  /** bam ≡ BO LOC -> mo tam truot bo loc cua trang; khong co = an nut */
  boLoc?: () => void;
  /** go o tim + Enter khi trang khong tu loc (mac dinh: tim PO o Don PO) */
  timEnter?: (q: string) => void;
  /** to dam muc menu nay (duong dan menu) thay cho duong dan that - trang thu / trang con khong co tren menu */
  dangO?: string;
}

interface KhungCtx {
  datTren: (c: CauHinhTren | null) => void;
  q: string; datQ: (s: string) => void;
  datDock: (d: number) => void;
  toast: (s: string) => void;
}
export const KhungCtx = createContext<KhungCtx>({ datTren: () => {}, q: "", datQ: () => {}, datDock: () => {}, toast: () => {} });

/** trang dang ky thanh tren; deps = gia tri lam doi cau hinh (tab dang chon, so dem...) */
export function useThanhTren(cfg: CauHinhTren, deps: unknown[]) {
  const { datTren } = useContext(KhungCtx);
  const ref = useRef(cfg); ref.current = cfg;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { datTren({ ...ref.current }); }, deps);
  useEffect(() => () => datTren(null), [datTren]);
}
export const useTimKiem = () => useContext(KhungCtx).q;
export const useToast = () => useContext(KhungCtx).toast;

/** dem so ThanhViec dang hien -> .main.nodock khi khong co (scroll chua day 30px thay 110px nhu demo) */
export function useDangKyDock() {
  const { datDock } = useContext(KhungCtx);
  useEffect(() => { datDock(1); return () => datDock(-1); }, [datDock]);
}

/** goc portal = div.gd (de tam truot / popover ve ngoai .scroll ma van an CSS khung) */
export const gocGd = () => document.getElementById("gd-goc") ?? document.body;

/** TAM TRUOT (demo sheet(): phai tren may tinh, day tren dien thoai) - markup .rsheet + .scrim cua demo */
export function TamTruot({ tieuDe, onClose, children, chan, nutOk, onOk, okCls = "pri", huy = "Đóng" }: {
  tieuDe: ReactNode; onClose: () => void; children: ReactNode;
  /** noi dung chan trai (truoc nut Dong) */ chan?: ReactNode;
  nutOk?: ReactNode; onOk?: () => void; okCls?: string; huy?: string;
}) {
  const [mo, setMo] = useState(false);
  useEffect(() => { const t = requestAnimationFrame(() => setMo(true)); return () => cancelAnimationFrame(t); }, []);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return createPortal(<>
    <div className="scrim open" onClick={onClose} />
    <div className={`rsheet gd-p${mo ? " open" : ""}`} role="dialog" aria-label={typeof tieuDe === "string" ? tieuDe : undefined}>
      <div className="hd" style={{ position: "relative" }}><b>{tieuDe}</b><button className="xb" onClick={onClose} aria-label="Đóng">×</button></div>
      <div className="bd">{children}</div>
      <div className="ft">{chan}<button className="btn" onClick={onClose}>{huy}</button><span style={{ flex: 1 }} />
        {nutOk && <button className={`btn ${okCls}`} onClick={onOk}>{nutOk}</button>}</div>
    </div>
  </>, gocGd());
}
