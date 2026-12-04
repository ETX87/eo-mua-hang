import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient, useIsFetching } from "@tanstack/react-query";
import { xoaCacheTrinhDuyet } from "../lib/cacheTrinhDuyet";
import { api } from "../api/client";
import { NAV, type NavItem, type NavCon, type NavCap2 } from "../lib/nav";
import { I } from "../lib/icons";
import { PageTitleCtx } from "./ui";
import { BangGiaiThich } from "../lib/thuatNgu";
import { APP_VERSION } from "../version";
import { ten, tuBayGio } from "../lib/format";
import { NutThongBaoDay } from "./NhacGiaiTrinhPopup";
import { KhungCtx, TamTruot, type CauHinhTren, type TabTren } from "../gd/ThanhTren";
import { laMau } from "../gd/mau/mau";
import { DsTimNhanh } from "./TimNhanh";

interface Me { email: string; ho_ten: string; vai_tro: string | null; trang_thai_duyet: string; }
interface NotifRow { id: number; loai: string; noi_dung: string; eo_id: number; da_doc: number; created_at: string; eo_code: string; }
interface ViecItem { key?: string; to: string; count: number; label?: string; loi?: number; sap?: number; chi_tiet?: { label: string; count: number }[] }

const MOBILE_MQ = "(max-width: 979px)";
/** Dien thoai (< 980px - DUNG nguong demo): khung 1 cot, thanh ung dung vang, hang vien thuoc menu phu, tam day. */
const laMobile = () => window.matchMedia(MOBILE_MQ).matches;
export function useIsMobile() {
  const [m, setM] = useState(() => typeof window !== "undefined" && laMobile());
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const h = () => setM(laMobile());
    h(); mq.addEventListener("change", h); window.addEventListener("resize", h);
    return () => { mq.removeEventListener("change", h); window.removeEventListener("resize", h); };
  }, []);
  return m;
}

const ROLE_VI: Record<string, string> = {
  Admin: "Quản trị hệ thống", "KH cung ung": "KH cung ứng", "Ke toan": "Kế toán",
  Kho: "Bộ phận kho", "Theo doi tien do": "Theo dõi tiến độ", View: "Chỉ xem",
};
export function roleLabel(v?: string | null): string { return !v ? "Nhân viên" : ROLE_VI[v] ?? v; }
const chuDau = (n: string) => n.split(" ").filter(Boolean).slice(-2).map((x) => x[0]).join("").toUpperCase();
const so = (v: number) => (v > 999 ? "999+" : String(v));

/**
 * v0.177 KHUNG 3 COT = DUNG MARKUP + CSS CUA DEMO (dot 1 "giong 100% demo", ../KE_HOACH_GIONG_DEMO_100.md; CSS: gd/demo.css tu sinh tu demo):
 *  div.gd > div.app > nav.nav (cot 1 vang) + aside.side (cot 2) + main.main > header.top (tieu de, tab chu, ↻, ? Giai thich, o tim, ≡ BO LOC) + div.scroll
 *  Dien thoai (< 980px): CSS demo tu doi - .mbar vang, .side thanh hang vien thuoc, .top dinh, tam .sheet "Chuyen muc".
 *  Trang day tieu de / tab / bo loc len thanh tren qua useThanhTren (gd/ThanhTren.tsx). Thanh viec ghim day = components/ThanhViec (markup .dock).
 * Giu nguyen moi cach tinh so dem / quyen / muc dang chon cua ban truoc.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const [pageTitle, setPageTitle] = useState<string | null>(null);
  const [tren, setTren] = useState<CauHinhTren | null>(null);
  const [q, setQ] = useState("");
  const [soDock, setSoDock] = useState(0);
  const datDock = useCallback((d: number) => setSoDock((x) => x + d), []);
  const [toastTxt, setToastTxt] = useState<string | null>(null);
  const toastT = useRef<number>();
  const toast = useCallback((s: string) => { setToastTxt(s); clearTimeout(toastT.current); toastT.current = window.setTimeout(() => setToastTxt(null), 2000); }, []);
  const [tam, setTam] = useState<null | "thongbao" | "taikhoan" | "giaithich" | "luoi">(null);
  const [timMo, setTimMo] = useState(false);
  // v0.184 tim nhanh toan he thong (components/TimNhanh): danh sach ket qua xo duoi o tim
  const [tnMo, setTnMo] = useState(false);
  const [tnChi, setTnChi] = useState(0);
  const tnDs = useRef<{ mo: () => void }[]>([]);
  const datTnDs = useCallback((ds: { mo: () => void }[]) => { tnDs.current = ds; }, []);
  // cot 2 thu gon (nho tren may)
  const [c2An, setC2An] = useState<boolean>(() => localStorage.getItem("c2-an") === "1");
  const [moTay, setMoTay] = useState(false); // trang chi tiet tu thu cot 2 (< 1600px), nguoi dung bam » de mo lai
  const [rong, setRong] = useState(() => window.innerWidth);
  useEffect(() => { const h = () => setRong(window.innerWidth); window.addEventListener("resize", h); return () => window.removeEventListener("resize", h); }, []);
  const locThat = useLocation();
  const nav = useNavigate();
  useEffect(() => { setTam(null); setQ(""); setTimMo(false); }, [locThat.pathname, locThat.search]);
  useEffect(() => { setMoTay(false); }, [locThat.pathname]);
  const tuThu = !!tren?.thuC2 && rong < 1600 && !moTay;
  const c2Tat = c2An || tuThu;
  const doiC2 = () => { if (tuThu) { setMoTay(true); return; } if (tren?.thuC2 && rong < 1600 && moTay && !c2An) { setMoTay(false); return; }
    setC2An((v) => { localStorage.setItem("c2-an", v ? "0" : "1"); return !v; }); };
  // trang tu bao "dang o" muc menu nao (trang thu / trang con) -> to dam muc do
  const loc = tren?.dangO ? { pathname: tren.dangO.split("?")[0], search: tren.dangO.includes("?") ? "?" + tren.dangO.split("?")[1] : "" } : locThat;

  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<Me>("/users/me") });
  const daDuyet = me.data?.trang_thai_duyet === "Da duyet";
  const viec = useQuery({
    queryKey: ["inbox-count"],
    queryFn: () => api.get<{ items: ViecItem[]; tong: number }>("/viec-can-lam"),
    refetchInterval: 60000, refetchIntervalInBackground: false,
  });
  const demQ = useQuery({ queryKey: ["eo-dem"], queryFn: () => api.get<Record<string, any>>("/eo/dem"), enabled: daDuyet,
    staleTime: 60_000, refetchInterval: 180_000, refetchIntervalInBackground: false });
  const loiDemQ = useQuery({ queryKey: ["loi-po-dem"], queryFn: () => api.get<Record<string, number>>("/loi-po/dem"), enabled: daDuyet,
    staleTime: 60_000, refetchInterval: 180_000, refetchIntervalInBackground: false });
  const thongBaoQ = useQuery({ queryKey: ["notif-count"], queryFn: () => api.get<{ count: number }>("/notifications/count"), refetchInterval: 120000, refetchIntervalInBackground: false });

  const uName = (me.data?.email && ten(me.data.email) !== me.data.email.split("@")[0] ? ten(me.data.email) : null)
    ?? (me.data?.ho_ten && !me.data.ho_ten.includes("@") ? me.data.ho_ten : ten(me.data?.email)) ?? "—";

  // ---------- muc dang chon (giu nguyen cach khop cua ban truoc) ----------
  const khopCon = (to: string) => {
    const [p, qs] = to.split("?");
    if (loc.pathname !== p) return false;
    const cur = new URLSearchParams(loc.search);
    return [...new URLSearchParams(qs ?? "")].every(([k, v]) => cur.get(k) === v);
  };
  const moiMucQuery = useMemo(() => NAV.flatMap((n) => (n.children ?? []).flatMap((c) => [c.to, ...(c.con ?? []).map((x) => x.to)])).filter((t) => t.includes("?")), []);
  const conActive = (to: string, cuaMinh: string[] = []) =>
    to.includes("?") ? khopCon(to) : khopCon(to) && !moiMucQuery.some((x) => x !== to && !cuaMinh.includes(x) && khopCon(x));
  const gocActive = (n: NavItem) => (n.children?.length
    ? n.children.some((c) => conActive(c.to, (c.con ?? []).map((x) => x.to))) || (n.to !== "/" && loc.pathname.startsWith(n.to))
    : n.to === "/" ? loc.pathname === "/" : loc.pathname.startsWith(n.to));

  const dsGoc = NAV.filter((n) => !n.adminOnly || me.data?.vai_tro === "Admin");
  const goc = dsGoc.find(gocActive) ?? dsGoc[0];
  const soGtQ = useQuery({ queryKey: ["so-gt-dem"], queryFn: () => api.get<{ rows: unknown[] }>("/vi-pham/so-giai-trinh"), enabled: daDuyet && goc?.to === "/loi-po", staleTime: 120_000 });
  const loQ = useQuery({ queryKey: ["amis-batches-dem"], queryFn: () => api.get<unknown[]>("/amis/batches"), enabled: daDuyet && goc?.to === "/amis", staleTime: 120_000 });

  // ---------- so dem ----------
  const vItems = viec.data?.items ?? [];
  const vKey = (k: string) => vItems.find((x) => x.key === k);
  const vCt = (dau: string) => vKey("theo_doi")?.chi_tiet?.find((x) => x.label.startsWith(dau))?.count ?? 0;
  const demCua = (k?: string): number | null => {
    if (!k) return null;
    if (k.startsWith("viec:")) {
      if (!viec.data) return null;
      const t = k.slice(5);
      // v0.186: so menu Viec toi = CUNG nguon man Viec cua toi - gt = dong co loi cho giai trinh (theo pham vi xem, nhu bang); "Tat ca viec" = tong cac muc con
      // (truoc: tong = MOI loai viec he thong (CEO, AMIS, tai khoan...) va gt = loi cua rieng ban -> menu 437 ma bang trong)
      const gt = vKey("theo_doi") ? vCt("Lỗi chờ giải trình") : vKey("vi_pham")?.count ?? 0;
      const vDuyet = (dau: string) => vKey("duyet")?.chi_tiet?.find((x) => x.label.startsWith(dau))?.count ?? 0;
      const con = { gt, dk: vCt("Cần nhập ngày dự kiến"), push: vCt("Cần push"), qdk: vCt("Quá ngày dự kiến"), yc: vKey("yeu_cau")?.count ?? 0, duyet: vKey("duyet")?.count ?? 0 };
      if (t === "td") return vDuyet("Thẩm định");
      if (t === "sbh") return vDuyet("Dòng thêm sau ban hành");
      return t === "tong" ? Object.values(con).reduce((x, y) => x + y, 0) : t in con ? con[t as keyof typeof con]
        : t === "amis_ck" ? vKey("amis_khong_eo")?.count ?? 0 : 0;
    }
    if (k === "so_gt") return soGtQ.data ? soGtQ.data.rows.length : null;
    if (k === "amis_lo") return loQ.data ? loQ.data.length : null;
    if (k.startsWith("loi:")) return loiDemQ.data ? loiDemQ.data[k.slice(4)] ?? 0 : null;
    if (!demQ.data) return null;
    if (k === "po:bd") return (demQ.data.cho_toi_duyet ?? 0) + (demQ.data.yc_cho_toi ?? 0);
    const [chip, moc] = k.split(":");
    return moc ? demQ.data.theo_moc?.[chip]?.[moc] ?? 0 : typeof demQ.data[chip] === "number" ? demQ.data[chip] : null;
  };
  /** viec: mau do chi khi da thanh loi (demo m:v.loi?'red':'') */
  const coLoiViec = (k?: string) => {
    if (!k?.startsWith("viec:")) return true;
    const t = k.slice(5);
    return t === "tong" || t === "qdk" ? true : t === "gt" ? (vKey("vi_pham")?.loi ?? 0) > 0 : t === "dk" ? vCt("Trong đó đã trễ hạn") > 0
      : t === "yc" ? (vKey("yeu_cau")?.loi ?? 0) > 0 : t === "duyet" ? (vKey("duyet")?.loi ?? 0) > 0 : false;
  };

  const conCua = goc?.children ?? [];
  const mucCon = conCua.map((c) => ({ c, on: conActive(c.to, (c.con ?? []).map((x) => x.to)) }));
  const mucDang = mucCon.find((m) => m.on)?.c;
  // tieu de thanh tren: trang tu dat > tieu de muc menu > PageHeader > theo duong dan
  const tieuDeMuc = mucDang ? mucDang.tieuDe ?? (goc.tienTo ? `${goc.tienTo} · ${mucDang.label}` : mucDang.label) : null;
  const tieuDe = tren?.tieuDe ?? tieuDeMuc ?? pageTitle ?? titleFor(loc.pathname);
  // Dieu hanh: cap 2 = tab chu tren thanh tren (demo); con lai -> dai giai doan dau noi dung (trang da chuyen - co useThanhTren - tu ve dai cua minh)
  const capTab = mucDang?.to === "/dieu-hanh" ? mucDang.con ?? [] : [];
  const tabsTren: TabTren[] | null = tren?.tabs ?? (capTab.length ? capTab.map((x) => ({ k: x.to, l: x.label })) : null);
  const tabDang = tren?.tab ?? (capTab.find((x) => khopCon(x.to))?.to ?? capTab[0]?.to);
  const dai = mucDang?.con?.length && !capTab.length && !tren ? <DaiGiaiDoan cha={mucDang} ds={mucDang.con} demCua={demCua} khopCon={khopCon} /> : null;
  const coDock = soDock > 0;

  const ctx = useMemo(() => ({ datTren: setTren, q, datQ: setQ, datDock, toast }), [q, datDock, toast]);

  const muc = (n: NavItem) => {
    const Icon = I[n.icon]; const on = n === goc; const v = demCua(n.dem) ?? 0;
    return (
      <Link key={n.to} to={n.to} className={on ? "on" : ""} title={n.label}>
        <Icon />{n.label}{v > 0 && <span className={`bd${n.dem === "loi:QUA_HAN" ? " cam" : ""}`}>{so(v)}</span>}
      </Link>
    );
  };
  const enterTim = () => {
    const s = q.trim(); if (!s) return;
    if (tren?.timEnter) tren.timEnter(s);
    else if (!tren) nav(`/eo?q=${encodeURIComponent(s)}`);
  };

  return (
    <KhungCtx.Provider value={ctx}>
    <div className="gd" id="gd-goc">
      <div className={`app${c2Tat ? " c2off" : ""}`}>
        {/* ---------- dien thoai: thanh ung dung vang ---------- */}
        <div className="mbar">
          <img className="logo" src="/icon-192.png" alt="EO Mua hàng 3T" style={{ cursor: "pointer" }} onClick={() => nav("/")} />
          <b>{goc?.label ?? "EO Mua hàng"}</b>
          <button className="ib" aria-label="Chuyển mục" onClick={() => setTam("luoi")}>
            <svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></svg>{(viec.data?.tong ?? 0) > 0 && <span className="bd">{viec.data!.tong > 99 ? "99+" : viec.data!.tong}</span>}
          </button>
          <span className="av" role="button" onClick={() => setTam("taikhoan")}>{chuDau(uName)}</span>
        </div>

        {/* ---------- cot 1: thanh icon vang ---------- */}
        <nav className="nav" aria-label="Menu chính">
          <img className="logo" src="/icon-192.png" alt="EO Mua hàng 3T" title="EO Mua hàng 3T" style={{ cursor: "pointer" }} onClick={() => nav("/")} />
          {dsGoc.filter((n) => !n.day).map(muc)}
          <div className="sp" />
          <a role="button" title="Thông báo" onClick={() => setTam("thongbao")}><I.bell />Thông báo{(thongBaoQ.data?.count ?? 0) > 0 && <span className="bd">{so(thongBaoQ.data!.count)}</span>}</a>
          <a href="/huong-dan/index.html" target="_blank" rel="noopener" title="Hướng dẫn"><I.help />Hướng dẫn</a>
          {dsGoc.filter((n) => n.day).map(muc)}
          <a role="button" title={uName} onClick={() => setTam("taikhoan")}><span className="av">{chuDau(uName)}</span>{uName.split(" ").slice(-1)[0]}</a>
        </nav>

        {/* ---------- cot 2: menu phu ---------- */}
        <aside className="side gd-p" aria-label={`Menu ${goc?.label ?? ""}`}>
          <div className="shd"><b>{goc?.label}</b><button className="icb c2t" onClick={doiC2} title="Thu gọn cột (rộng chỗ cho bảng)">«</button></div>
          {mucCon.map(({ c, on }, i) => {
            const CIcon = I[c.icon];
            const nhomMoi = c.nhom && c.nhom !== conCua[i - 1]?.nhom;
            const v = demCua(c.dem);
            const mau = c.mau && v && coLoiViec(c.dem) ? c.mau : "";
            return [
              nhomMoi ? <div key={`h${i}`} className="grp">{c.nhom}</div> : null,
              <Link key={c.to} to={c.to} className={`it${on ? " on" : ""}`}><CIcon /><span className="l">{c.label}</span>{v != null && <span className={`n ${mau}`}>{v}</span>}</Link>,
            ];
          })}
          {goc?.to === "/eo" && <Link to="/eo/new" className="btn pri sm new">+ Tạo EO</Link>}
        </aside>

        {/* ---------- cot 3 ---------- */}
        <main className={`main${coDock ? "" : " nodock"}`}>
          <header className={`top gd-p${timMo ? " searching" : ""}`}>
            {c2Tat && <button className="icb c2t" onClick={doiC2} title="Mở cột menu">»</button>}
            {tren?.back && <button className="icb" onClick={tren.back} aria-label="Quay lại"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M15 5l-7 7 7 7" /></svg></button>}
            <div className="ttl" title={`${tieuDe}${tren?.phu ? " · " + tren.phu : ""}`}>{tieuDe}{tren?.phu && <small>{tren.phu}</small>}</div>
            {tren?.truoc}
            {tabsTren && (
              <div className="tabs">
                {tabsTren.map((t) => (
                  <button key={t.k} className={tabDang === t.k ? "on" : ""} onClick={() => (tren?.onTab ? tren.onTab(t.k) : nav(t.k))}>
                    {t.l}{t.c !== "" && t.c != null && <span className={`c${t.red ? " red" : ""}`}>{t.c}</span>}
                  </button>
                ))}
              </div>
            )}
            <div className="sp" />
            {tren?.sau}
            {/* v0.195: o cong cu bang chinh (ten + so dong + Bo loc / Cot / Excel) - gd/ThanhTren useChiemTb */}
            {/* v0.198 (chu he thong 04/12 "day tat ca dong tieu de va loc, bo loc, luu bo loc len top banner giong ben don PO"): trang KHONG co tab -> o cong cu bang
                nam tren hang 1; trang CO tab chu (trang PO, KRF) -> hang 2 mong cua thanh tren (sau BO LOC) de khong chen tab */}
            {!tabsTren && <div className="tb-tren" id="tb-tren" />}
            <NutTaiLai />
            <button className="rl gt" title="Giải thích số liệu & cách nhập" onClick={() => setTam("giaithich")}>? Giải thích</button>
            <label className="srch"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
              <input placeholder="Tìm PO / mã LK / ID CRM / NCC…" value={q} aria-autocomplete="list"
                onChange={(e) => { setQ(e.target.value); setTnMo(true); setTnChi(0); }} onFocus={() => setTnMo(true)} onBlur={() => setTnMo(false)}
                onKeyDown={(e) => {
                  // v0.184 tim nhanh toan he thong: ↑ ↓ chon ket qua, Enter mo ket qua dang chon (khong co ket qua -> hanh vi cu), Esc dong danh sach
                  const n = tnDs.current.length;
                  if (e.key === "ArrowDown" && n) { e.preventDefault(); setTnMo(true); setTnChi((tnChi + 1) % n); }
                  else if (e.key === "ArrowUp" && n) { e.preventDefault(); setTnChi((tnChi - 1 + n) % n); }
                  else if (e.key === "Escape") { setTnMo(false); }
                  else if (e.key === "Enter") { const m = tnMo && q.trim().length >= 2 ? tnDs.current[tnChi] : undefined; if (m) { m.mo(); setTnMo(false); (e.target as HTMLInputElement).blur(); } else enterTim(); }
                }} />
              <DsTimNhanh q={q} mo={tnMo} chiSo={tnChi} setChiSo={setTnChi} onXong={() => { setTnMo(false); (document.activeElement as HTMLElement | null)?.blur?.(); }}
                onMuc={datTnDs} /></label>
            <button className="sbtn" aria-label="Tìm" onClick={() => setTimMo((v) => !v)}><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg></button>
            <button className="fbtn" aria-label="Bộ lọc" onClick={() => (tren?.boLoc ? tren.boLoc() : toast("Màn này lọc ngay trên tiêu đề cột của bảng"))}>≡<span>BỘ LỌC</span></button>
          </header>
          {/* v0.198: trang co tab chu -> o cong cu bang chinh = dai mong ngay duoi thanh tren (cung nen / vien), khong chen hang tab */}
          {tabsTren && <div className="tb-tren hang2 gd-p" id="tb-tren" />}
          <div className="scroll">
            {dai}
            <PageTitleCtx.Provider value={setPageTitle}>{children}</PageTitleCtx.Provider>
          </div>
        </main>
      </div>

      {/* ---------- tam: chuyen muc (dien thoai), thong bao, tai khoan, giai thich ---------- */}
      {tam === "luoi" && <>
        <div className="scrim open" onClick={() => setTam(null)} />
        <div className="sheet open" role="dialog" aria-label="Chuyển mục"><div className="grab" /><h5>Chuyển mục</h5>
          <div className="mgrid">
            {dsGoc.map((n) => { const Icon = I[n.icon]; const v = demCua(n.dem) ?? 0; return (
              <Link key={n.to} to={n.to} className={n === goc ? "on" : ""}><span className="ic"><Icon /></span>{n.label}{v > 0 && <span className="bd">{so(v)}</span>}</Link>); })}
          </div>
        </div>
      </>}
      {tam === "thongbao" && <ThongBao onClose={() => setTam(null)} />}
      {tam === "taikhoan" && (
        <TamTruot tieuDe="Tài khoản" onClose={() => setTam(null)} nutOk="Đăng xuất" okCls="warn"
          onOk={() => xoaCacheTrinhDuyet().finally(() => api.post("/auth/logout").then(() => (location.href = "/")))}>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <span className="av" style={{ width: 46, height: 46, fontSize: 16 }}>{chuDau(uName)}</span>
            <div><b style={{ fontSize: 16 }}>{uName}</b><div className="muted">{roleLabel(me.data?.vai_tro)}</div><div className="muted" style={{ fontSize: 12.5 }}>{me.data?.email}</div></div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
            <button className="btn sm" onClick={() => setTam("thongbao")}><I.bell width={14} height={14} /> Thông báo{thongBaoQ.data?.count ? ` (${thongBaoQ.data.count})` : ""}</button>
            <a className="btn sm" href="/huong-dan/index.html" target="_blank" rel="noopener"><I.help width={14} height={14} /> Hướng dẫn</a>
          </div>
          <div className="muted" style={{ marginTop: 14, fontSize: 12.5 }}>Phiên bản v{APP_VERSION} — Hệ thống nội bộ{laMau() ? " · đang xem DỮ LIỆU MẪU (?mau=0 để tắt)" : ""}</div>
        </TamTruot>
      )}
      {tam === "giaithich" && <BangGiaiThich onClose={() => setTam(null)} />}
      <div className={`toast${toastTxt ? " show" : ""}`}>{toastTxt}</div>
    </div>
    </KhungCtx.Provider>
  );
}

/** Thong bao (demo tool 'thongbao'): tam truot, moi thong bao 1 the; chua doc = nen vang nhat. Bam = mo PO. */
function ThongBao({ onClose }: { onClose: () => void }) {
  const nav = useNavigate();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["notif-list"], queryFn: () => api.get<NotifRow[]>("/notifications"), staleTime: 0 });
  const rows = list.data ?? [];
  const lamMoi = () => { qc.invalidateQueries({ queryKey: ["notif-count"] }); qc.invalidateQueries({ queryKey: ["notif-list"] }); };
  return (
    <TamTruot tieuDe="Thông báo" onClose={onClose}>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 6, marginBottom: 8 }}>
        <NutThongBaoDay />
        <button className="btn sm" onClick={() => api.post("/notifications/mark-all-read").then(lamMoi)}>Đánh dấu đã đọc hết</button>
      </div>
      {list.isLoading && <div className="empty">Đang tải…</div>}
      {!list.isLoading && !rows.length && <div className="empty">Chưa có thông báo.</div>}
      {rows.map((r) => (
        <div key={r.id} className="card" style={{ padding: "10px 14px", marginBottom: 8, cursor: "pointer", ...(r.da_doc ? {} : { background: "#FFF8DC" }) }}
          onClick={async () => { if (!r.da_doc) { await api.post(`/notifications/${r.id}/read`); lamMoi(); } onClose(); nav(`/eo/${r.eo_id}`); }}>
          <b style={{ fontWeight: r.da_doc ? 500 : 700 }}>{r.noi_dung}</b>
          <div className="muted" style={{ fontSize: 12 }}>{tuBayGio(r.created_at)}</div>
        </div>
      ))}
    </TamTruot>
  );
}

/**
 * DAI GIAI DOAN (cap 2 cua muc menu dang chon) = DUNG khoi strip() cua demo: the "Theo giai doan" + luong moc (so o cham, bam = loc, bam lai = bo loc);
 * cap 2 khong phai giai doan (ma loi, ma CEO, quy tac) = the hang nut (demo opt.chips). Trang da chuyen giao dien tu ve khoi nay (useThanhTren tabs).
 */
function DaiGiaiDoan({ cha, ds, demCua, khopCon }: { cha: NavCon; ds: NavCap2[]; demCua: (k?: string) => number | null; khopCon: (to: string) => boolean }) {
  const laLuong = ds.every((x) => /^(G\d|✓|Từ chối|Đã hủy)/.test(x.label));
  const dang = ds.find((x) => khopCon(x.to));
  const hien = laLuong ? ds : ds.filter((x) => !x.anRong || (demCua(x.dem) ?? 0) > 0 || khopCon(x.to));
  if (!hien.length) return null;
  const k = (l: string) => l.split(" · ")[0];
  if (!laLuong) {
    const nhan = /^\d{3} · /.test(ds[0].label) ? (cha.to.startsWith("/ca-ceo") ? "Mã CEO" : "Mã lỗi") : "Quy tắc";
    return (
      <div className="gd-p" style={{ marginBottom: 16 }}><div className="card" style={{ padding: "14px 16px" }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <b style={{ fontSize: 13, marginRight: 6 }}>{nhan}</b>
          {hien.map((x) => { const on = khopCon(x.to); const n = demCua(x.dem); return (
            <Link key={x.to} to={on ? cha.to : x.to} className={`btn sm${on ? " pri" : ""}`}>{x.label}
              {n != null && <span className={`n${on ? "" : " cam"}`} style={on ? { color: "var(--brand-ink)", fontWeight: 700 } : undefined}>{n}</span>}</Link>); })}
          {dang && <Link to={cha.to} className="lnk">Bỏ lọc ×</Link>}
        </div>
      </div></div>
    );
  }
  return (
    <div className="gd-p" style={{ marginBottom: 16 }}><div className="card" style={{ padding: "16px 18px 12px" }}>
      <div className="fhead"><h3>Theo giai đoạn</h3><span className="badge">{dang ? `Đang lọc: ${dang.label}` : "Bấm 1 mốc để lọc"}</span><div className="sp" />
        {dang && <Link to={cha.to} className="lnk">Bỏ lọc ×</Link>}</div>
      <div className={`flow${hien.length > 8 ? " many" : ""}`}>
        {hien.map((x) => { const on = khopCon(x.to); const n = demCua(x.dem) ?? 0; return (
          <Link key={x.to} to={on ? cha.to : x.to} className={`st ${on ? "sel" : n ? "has" : "zero"}`} title={on ? "Bấm lần nữa để bỏ lọc" : `Lọc: ${x.label}`} style={{ textDecoration: "none" }}>
            <div className="dot">{n}</div><div className="k">{k(x.label)}</div><div className="nm">{x.label}</div>
          </Link>); })}
      </div>
      {dang && <div className="fsum blue"><b>{dang.label}</b><span>{demCua(dang.dem) ?? 0} mục</span><Link to={cha.to} className="lnk">Bỏ lọc ×</Link></div>}
    </div></div>
  );
}

function titleFor(path: string): string {
  if (path === "/") return "Tổng quan";
  if (/^\/eo\/new/.test(path)) return "Tạo mới EO";
  if (/^\/eo\/\d+\/edit/.test(path)) return "Sửa EO";
  if (/^\/eo\/\d+/.test(path)) return "Chi tiết PO";
  const con = NAV.flatMap((n) => (n.children ?? []).map((c) => ({ n, c }))).find(({ c }) => c.to.split("?")[0] === path);
  if (con) return con.c.tieuDe ?? (con.n.tienTo ? `${con.n.tienTo} · ${con.c.label}` : con.c.label);
  return "EO Mua hàng";
}

/**
 * Nut "↻ gio" (demo .rl): ep tai lai NGAY moi du lieu dang hien (xoa cache trinh duyet, refetch query dang dung); chu = gio cap nhat moi nhat.
 */
function NutTaiLai() {
  const qc = useQueryClient();
  const [dang, setDang] = useState(false);
  const dangTaiNen = useIsFetching();
  const moiNhat = Math.max(0, ...qc.getQueryCache().getAll().filter((q) => q.getObserversCount() > 0).map((q) => q.state.dataUpdatedAt));
  const taiLai = async () => {
    setDang(true);
    try { await xoaCacheTrinhDuyet(); await qc.refetchQueries({ type: "active" }); } finally { setDang(false); }
  };
  const gio = laMau() ? "16:50" : moiNhat ? new Date(moiNhat).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "";
  return (
    <button className="rl" onClick={taiLai} disabled={dang} title="Tải lại dữ liệu">
      ↻ {dang ? "Đang tải…" : dangTaiNen && !laMau() ? "Đang cập nhật…" : gio || "Tải lại"}
    </button>
  );
}
