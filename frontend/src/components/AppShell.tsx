import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient, useIsFetching } from "@tanstack/react-query";
import { xoaCacheTrinhDuyet } from "../lib/cacheTrinhDuyet";
import { api } from "../api/client";
import { NAV, type NavItem, type NavCon, type NavCap2 } from "../lib/nav";
import { I } from "../lib/icons";
import { Avatar, PageTitleCtx } from "./ui";
import { NutGiaiThich } from "../lib/thuatNgu";
import { APP_VERSION } from "../version";
import { ten, tuBayGio } from "../lib/format";
import { NutThongBaoDay } from "./NhacGiaiTrinhPopup";

interface Me { email: string; ho_ten: string; vai_tro: string | null; trang_thai_duyet: string; }

interface NotifRow { id: number; loai: string; noi_dung: string; eo_id: number; da_doc: number; created_at: string; eo_code: string; }

function useClickOutside(onOutside: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOutside();
    };
    window.addEventListener("mousedown", h);
    return () => window.removeEventListener("mousedown", h);
  }, [onOutside]);
  return ref;
}

function NotificationBell({ rail }: { rail?: boolean }) {
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const qc = useQueryClient();
  const ref = useClickOutside(() => setOpen(false));
  const count = useQuery({
    queryKey: ["notif-count"],
    queryFn: () => api.get<{ count: number }>("/notifications/count"),
    refetchInterval: 120000,
    refetchIntervalInBackground: false,
  });
  const list = useQuery({
    queryKey: ["notif-list"],
    queryFn: () => api.get<NotifRow[]>("/notifications"),
    enabled: open,
    staleTime: 0,
  });
  const unread = count.data?.count ?? 0;
  const rows = list.data ?? [];

  async function markAllRead() {
    await api.post("/notifications/mark-all-read");
    qc.invalidateQueries({ queryKey: ["notif-count"] });
    qc.invalidateQueries({ queryKey: ["notif-list"] });
  }
  async function onRowClick(r: NotifRow) {
    if (!r.da_doc) {
      await api.post(`/notifications/${r.id}/read`);
      qc.invalidateQueries({ queryKey: ["notif-count"] });
      qc.invalidateQueries({ queryKey: ["notif-list"] });
    }
    setOpen(false);
    nav(`/eo/${r.eo_id}`);
  }

  return (
    <div ref={ref} style={{ position: "relative" }}>
      {rail ? (
        <button className="rail-a" aria-label="Thông báo" title="Thông báo" onClick={() => setOpen((o) => !o)}>
          <I.bell width={20} height={20} /><span>Thông báo</span>
          {unread > 0 && <span className="rail-bd">{unread > 99 ? "99+" : unread}</span>}
        </button>
      ) : (
        <button className="btn ghost sm" style={{ position: "relative" }} aria-label="Thông báo" onClick={() => setOpen((o) => !o)}>
          <I.bell />
          {unread > 0 && <span style={{ position: "absolute", top: 1, right: 1, background: "#ff3b30", color: "#fff", borderRadius: 999, fontSize: 9.5, fontWeight: 700, minWidth: 15, textAlign: "center", padding: "0 3px" }}>{unread}</span>}
        </button>
      )}
      {open && (
        <div className="notif-pop" style={{ ...(rail ? { position: "fixed" as const, left: 84, bottom: 16 } : { position: "absolute" as const, right: 0, top: 42 }), width: 360, maxWidth: "calc(100vw - 24px)", background: "rgba(255,255,255,.96)", WebkitBackdropFilter: "saturate(180%) blur(20px)", backdropFilter: "saturate(180%) blur(20px)", border: 0, borderRadius: 14, boxShadow: "var(--shadow-pop)", zIndex: 50, overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 14px", borderBottom: "1px solid var(--border)" }}>
            <strong style={{ fontSize: 13.5 }}>Thông báo</strong>
            <span style={{ display: "flex", gap: 4 }}>
              <NutThongBaoDay />
              {unread > 0 && <button className="btn ghost sm" style={{ fontSize: 12 }} onClick={markAllRead}>Đánh dấu đã đọc hết</button>}
            </span>
          </div>
          <div style={{ maxHeight: 380, overflowY: "auto" }}>
            {list.isLoading && <div className="muted" style={{ padding: 20, textAlign: "center", fontSize: 12.5 }}>Đang tải…</div>}
            {!list.isLoading && rows.length === 0 && <div className="muted" style={{ padding: 24, textAlign: "center", fontSize: 12.5 }}>Chưa có thông báo.</div>}
            {rows.map((r) => (
              <div key={r.id} onClick={() => onRowClick(r)} style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)", cursor: "pointer", background: r.da_doc ? "transparent" : "#FFF8E1", display: "flex", gap: 8 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: r.da_doc ? 500 : 700 }}>{r.noi_dung}</div>
                  <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>{tuBayGio(r.created_at)}</div>
                </div>
                {!r.da_doc && <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--brand-yellow)", marginTop: 4, flexShrink: 0 }} />}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AccountMenu({ uName, email, sub, subColor, nameColor, dropUp, compact, rail }: { uName: string; email?: string | null; sub: string; subColor?: string; nameColor?: string; dropUp?: boolean; compact?: boolean; rail?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(() => setOpen(false));
  const logout = () => xoaCacheTrinhDuyet().finally(() => api.post("/auth/logout").then(() => (location.href = "/")));
  return (
    <div ref={ref} style={{ position: "relative", minWidth: 0 }}>
      {rail ? (
        <button className="rail-a" title={`${uName} — ${sub}`} onClick={() => setOpen((o) => !o)}>
          <Avatar name={uName} size={30} /><span>{uName.split(" ").slice(-1)[0]}</span>
        </button>
      ) : (
      <div style={{ display: "flex", alignItems: "center", gap: 9, cursor: "pointer" }} onClick={() => setOpen((o) => !o)}>
        <Avatar name={uName} size={compact ? 30 : 34} />
        {!compact && (
          <div style={{ lineHeight: 1.25, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: nameColor, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{uName}</div>
            <div style={{ fontSize: 11, color: subColor ?? "var(--text-faint)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{sub}</div>
          </div>
        )}
        {!compact && <I.chevronDown width={16} height={16} color={nameColor} />}
      </div>
      )}
      {open && (
        <div style={{
          // v0.173: o thanh icon (rail) -> hop noi co dinh canh thanh icon; o cuoi sidebar cu -> mo len tren
          position: rail ? "fixed" : "absolute",
          ...(rail ? { left: 84, bottom: 16, width: 250 } : dropUp ? { left: 0, right: 0, bottom: 48 } : { right: 0, top: 46, width: 220 }),
          background: "rgba(255,255,255,.96)", WebkitBackdropFilter: "saturate(180%) blur(20px)", backdropFilter: "saturate(180%) blur(20px)", border: 0, borderRadius: 14, boxShadow: "0 0 0 .5px rgba(0,0,0,.12), 0 18px 44px rgba(0,0,0,.18)", zIndex: 50, overflow: "hidden" }}>
          {email && (
            <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--border)" }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{uName}</div>
              <div className="muted" style={{ fontSize: 11.5, wordBreak: "break-all" }}>{email}</div>
            </div>
          )}
          <button className="btn ghost sm" style={{ width: "100%", justifyContent: "flex-start", borderRadius: 0, padding: "11px 14px", color: "var(--danger-ink)" }} onClick={logout}>
            <I.logout width={16} height={16} /> Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}

function CartLogo({ size = 34 }: { size?: number }) {
  return <img src="/icon-192.png" width={size} height={size} alt="" style={{ borderRadius: size * 0.22 }} />;
}

const MOBILE_MQ = "(max-width: 767px)";
/** Man hinh dien thoai (< 768px): sidebar thanh ngan keo truot, thanh tren thu gon. */
// + screen.width: dang bo cuc desktop (sidebar 246px) ma thu hep (xoay doc dien thoai) -> trang rong hon man hinh,
// trinh duyet tu thu nho -> media query khong con khop; be ngang man hinh thiet bi thi khong doi theo noi dung.
const laMobile = () => window.matchMedia(MOBILE_MQ).matches || window.screen.width < 768;
export function useIsMobile() {
  const [m, setM] = useState(() => typeof window !== "undefined" && laMobile());
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const h = () => setM(laMobile());
    h();
    mq.addEventListener("change", h);
    window.addEventListener("resize", h); // du phong: xoay man hinh / trinh duyet khong ban su kien change
    return () => { mq.removeEventListener("change", h); window.removeEventListener("resize", h); };
  }, []);
  return m;
}

/**
 * v0.173 KHUNG 3 COT (giai doan 1 - phuong an C, ../PHUONG_AN_GIAO_DIEN_3_COT.md; chu he thong 01/12/2026 "trien khai giai doan 1"):
 *  cot 1 = thanh icon VANG thuong hieu (menu goc NAV, icon lib/icons + logo app, so viec do/cam tren icon; day: thong bao, huong dan, tai khoan)
 *  cot 2 = menu phu cua menu goc dang chon (NavCon, chia nhom theo `nhom`), cap 2 xo duoi muc dang chon (nhu cu - giai doan 3 chuyen thanh dai giai doan ngang)
 *  cot 3 = thanh tren (tieu de + tai lai + giai thich) + noi dung trang.
 * Dien thoai (< 768px): thanh ung dung vang 1 dong (logo, ten muc, nut luoi muc, thong bao, tai khoan) + hang vien thuoc menu phu (+ cap 2).
 * Giu nguyen moi tinh toan so dem / quyen / muc dang chon cua ban truoc (chi doi phan ve).
 */
export function AppShell({ children }: { children: ReactNode }) {
  const [pageTitle, setPageTitle] = useState<string | null>(null);
  const mobile = useIsMobile();
  const [luoi, setLuoi] = useState(false); // dien thoai: bang luoi chon menu goc
  // cot 2 thu gon (nho tren may; man hep < 1100px mac dinh thu gon de rong cho bang)
  const [c2An, setC2An] = useState<boolean>(() => { const v = localStorage.getItem("c2-an"); return v == null ? window.innerWidth < 1100 : v === "1"; });
  const doiC2 = () => setC2An((v) => { localStorage.setItem("c2-an", v ? "0" : "1"); return !v; });
  const loc = useLocation();
  useEffect(() => { setLuoi(false); }, [loc.pathname, loc.search]);
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<Me>("/users/me") });
  // "Viec can xu ly" theo vai tro (backend routes/viecCanLam.ts) -> so do tren icon. Giu queryKey "inbox-count" vi nhieu man da invalidate key nay.
  const viec = useQuery({
    queryKey: ["inbox-count"],
    queryFn: () => api.get<{ items: { to: string; count: number; label?: string; loi?: number; sap?: number }[]; tong: number }>("/viec-can-lam"),
    refetchInterval: 60000,
    refetchIntervalInBackground: false,
  });
  const badgeOf = (to: string) => (viec.data?.items ?? []).filter((x) => x.to.split("?")[0] === to).reduce((s, x) => s + x.count, 0);
  // v0.160: tach DA LOI (do) / SAP LOI (cam) - backend viec-can-lam loi / sap
  const loiSapOf = (dsTo: string[]) => (viec.data?.items ?? []).filter((x) => dsTo.includes(x.to.split("?")[0]))
    .reduce((s, x) => ({ loi: s.loi + (x.loi ?? 0), sap: s.sap + (x.sap ?? x.count - (x.loi ?? 0)) }), { loi: 0, sap: 0 });
  const uName = (me.data?.email && ten(me.data.email) !== me.data.email.split("@")[0] ? ten(me.data.email) : null)
    ?? (me.data?.ho_ten && !me.data.ho_ten.includes("@") ? me.data.ho_ten : ten(me.data?.email)) ?? "—";
  // muc con: khop duong dan DUNG + moi ?tham so cua muc
  const khopCon = (to: string) => {
    const [p, qs] = to.split("?");
    if (loc.pathname !== p) return false;
    const cur = new URLSearchParams(loc.search);
    return [...new URLSearchParams(qs ?? "")].every(([k, v]) => cur.get(k) === v);
  };
  // v0.129: muc KHONG co ?query chi active khi khong muc co query nao KHAC (o moi nhom, tru cap 2 cua chinh no) khop URL
  const moiMucQuery = NAV.flatMap((n) => (n.children ?? []).flatMap((c) => [c.to, ...(c.con ?? []).map((x) => x.to)])).filter((t) => t.includes("?"));
  const conActive = (to: string, cuaMinh: string[] = []) =>
    to.includes("?") ? khopCon(to) : khopCon(to) && !moiMucQuery.some((x) => x !== to && !cuaMinh.includes(x) && khopCon(x));
  const gocActive = (n: NavItem) => (n.children?.length
    ? n.children.some((c) => conActive(c.to, (c.con ?? []).map((x) => x.to))) || (n.to !== "/" && loc.pathname.startsWith(n.to))
    : n.to === "/" ? loc.pathname === "/" : loc.pathname.startsWith(n.to));
  const demQ = useQuery({ queryKey: ["eo-dem"], queryFn: () => api.get<Record<string, any>>("/eo/dem"), enabled: me.data?.trang_thai_duyet === "Da duyet",
    staleTime: 60_000, refetchInterval: 180_000, refetchIntervalInBackground: false });
  const loiDemQ = useQuery({ queryKey: ["loi-po-dem"], queryFn: () => api.get<Record<string, number>>("/loi-po/dem"), enabled: me.data?.trang_thai_duyet === "Da duyet",
    staleTime: 60_000, refetchInterval: 180_000, refetchIntervalInBackground: false });
  const demCua = (k?: string): number | null => {
    if (k?.startsWith("loi:")) return loiDemQ.data ? loiDemQ.data[k.slice(4)] ?? 0 : null;
    if (!k || !demQ.data) return null;
    const [chip, moc] = k.split(":");
    return moc ? demQ.data.theo_moc?.[chip]?.[moc] ?? 0 : typeof demQ.data[chip] === "number" ? demQ.data[chip] : null;
  };
  const duongGoc = (n: NavItem) => [...new Set([n.to, ...(n.children ?? []).map((c) => c.to.split("?")[0])])];
  const chiTietGoc = (n: NavItem) => (viec.data?.items ?? []).filter((x) => duongGoc(n).includes(x.to.split("?")[0]) && x.count > 0)
    .map((x) => `${x.label}: ${x.count}${x.loi ? ` (đã lỗi ${x.loi})` : ""}`).join(" · ");
  // v0.169: mau so dem theo trang thai loi (cam cho GT / do sap het han / tim tinh vi pham) - nav MauDem
  const MAU_SO: Record<string, string> = { cam: "#ff9500", do: "#ff3b30", tim: "#af52de" };
  const SoDem = ({ v, doDam, tren, mau }: { v: number | null; doDam?: boolean; tren?: boolean; mau?: string }) => v == null ? null : mau && v > 0 ? (
    <span className="so-dem" style={{ background: MAU_SO[mau], color: "#fff", fontWeight: 700 }}>{v > 999 ? "999+" : v}</span>) : (
    <span className="so-dem" style={{ background: doDam && v > 0 ? "#ff3b30" : tren ? "#fff" : "rgba(0,0,0,.06)", color: doDam && v > 0 ? "#fff" : tren ? "var(--brand-ink)" : "var(--text-muted)",
      boxShadow: tren && !(doDam && v > 0) ? "0 0 0 1px var(--brand-ring)" : undefined }}>{v > 999 ? "999+" : v}</span>);

  const dsGoc = NAV.filter((n) => !n.adminOnly || me.data?.vai_tro === "Admin");
  const goc = dsGoc.find(gocActive) ?? dsGoc[0];
  const conCua = goc?.children ?? [];
  const coC2 = conCua.length > 0;
  // so viec cua ban tren icon menu goc: do = da thanh loi, cam = sap loi
  const SoGoc = ({ n }: { n: NavItem }) => {
    const ls = loiSapOf(duongGoc(n));
    const v = ls.loi > 0 ? ls.loi : ls.sap;
    if (!v) return null;
    return <span className={`rail-bd${ls.loi > 0 ? "" : " cam"}`} title={`Việc cần bạn xử lý — đỏ: đã thành lỗi, cam: sắp thành lỗi:\n${chiTietGoc(n)}`}>{v > 99 ? "99+" : v}</span>;
  };
  // menu phu (cot 2 / hang vien thuoc) + cap 2 cua muc dang chon
  const mucCon = conCua.map((c) => {
    const conTo = (c.con ?? []).map((x) => x.to);
    const on = conActive(c.to, conTo);
    const cap2 = on ? (c.con ?? []).filter((x) => !x.anRong || (demCua(x.dem) ?? 0) > 0) : [];
    return { c, on, cap2 };
  });
  const cap2Dang = mucCon.find((m) => m.on)?.cap2 ?? [];
  // v0.175 (giai doan 3): cap 2 cua menu ra khoi cot 2 -> DAI GIAI DOAN NGANG dau noi dung (cung duong dan / so dem nhu menu cu)
  const mucDang = mucCon.find((m) => m.on)?.c;
  const dai = mucDang?.con?.length ? <DaiGiaiDoan cha={mucDang} ds={mucDang.con} demCua={demCua} khopCon={khopCon} /> : null;
  const tieuDe = pageTitle ?? titleFor(loc.pathname);

  if (mobile) {
    return (
      <div className="shell-m">
        <header className="mbar">
          <Link to="/" className="mbar-logo" aria-label="Trang chủ"><CartLogo size={34} /></Link>
          <b className="mbar-ten">{goc?.label ?? "EO Mua hàng"}</b>
          <button className="mbar-ib" aria-label="Chuyển mục" onClick={() => setLuoi(true)}>
            <I.grid width={18} height={18} />{(viec.data?.tong ?? 0) > 0 && <span className="rail-bd">{viec.data!.tong > 99 ? "99+" : viec.data!.tong}</span>}
          </button>
          <NotificationBell />
          <AccountMenu uName={uName} email={me.data?.email} sub={roleLabel(me.data?.vai_tro)} compact />
        </header>
        {coC2 && (
          <nav className="m-pills" aria-label="Menu phụ">
            {mucCon.map(({ c, on }) => (
              <Link key={c.to} to={c.to} className={`m-pill${on ? " on" : ""}`}>{c.label}<SoDem v={demCua(c.dem)} doDam={c.demDo} tren={on} mau={c.mau} /></Link>
            ))}
          </nav>
        )}
        <div className="m-title"><span>{tieuDe}</span><NutTaiLai /><NutGiaiThich /></div>
        <main className="app-main" style={{ padding: 10, minWidth: 0 }}>
          {dai}
          <PageTitleCtx.Provider value={setPageTitle}>{children}</PageTitleCtx.Provider>
        </main>
        {luoi && <div className="nav-backdrop" onClick={() => setLuoi(false)} />}
        {luoi && (
          <div className="m-sheet" role="dialog" aria-label="Chuyển mục">
            <div className="m-grab" />
            <div className="m-sheet-tt">Chuyển mục</div>
            <div className="m-grid">
              {dsGoc.map((n) => { const Icon = I[n.icon]; const on = n === goc; return (
                <Link key={n.to} to={n.to} className={`m-grid-a${on ? " on" : ""}`}>
                  <span className="m-grid-ic"><Icon width={24} height={24} /><SoGoc n={n} /></span>{n.ngan ?? n.label}
                </Link>); })}
              <a className="m-grid-a" href="/huong-dan/index.html" target="_blank" rel="noopener"><span className="m-grid-ic"><I.help width={24} height={24} /></span>Hướng dẫn</a>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="shell3" style={{ ["--dl" as string]: coC2 && !c2An ? "304px" : "76px" } as React.CSSProperties}>
      {/* ---------------- Cot 1: thanh icon vang ---------------- */}
      <nav className="rail" aria-label="Menu chính">
        <Link to="/" className="rail-logo" title="EO Mua hàng 3T — Hệ thống đặt mua hàng nội bộ"><CartLogo size={46} /></Link>
        {dsGoc.map((n) => { const Icon = I[n.icon]; const on = n === goc; return (
          <Link key={n.to} to={n.to} className={`rail-a${on ? " on" : ""}`} title={n.label}>
            <Icon width={20} height={20} /><span>{n.ngan ?? n.label}</span><SoGoc n={n} />
          </Link>); })}
        <div style={{ flex: 1 }} />
        <NotificationBell rail />
        <a className="rail-a" href="/huong-dan/index.html" target="_blank" rel="noopener" title="Hướng dẫn sử dụng theo vai trò (mở tab mới)"><I.help width={20} height={20} /><span>Hướng dẫn</span></a>
        <AccountMenu uName={uName} email={me.data?.email} sub={roleLabel(me.data?.vai_tro)} rail />
        <div className="rail-ver" title={`Phiên bản v${APP_VERSION} — Hệ thống nội bộ`}>v{APP_VERSION}</div>
      </nav>

      {/* ---------------- Cot 2: menu phu ---------------- */}
      {coC2 && !c2An && (
        <aside className="c2" aria-label={`Menu ${goc.label}`}>
          <div className="c2-hd"><b>{goc.label}</b><button className="c2-thu" onClick={doiC2} title="Thu gọn cột menu (rộng chỗ cho bảng)" aria-label="Thu gọn cột menu">«</button></div>
          {mucCon.map(({ c, on }, i) => {
            const CIcon = I[c.icon];
            const nhomMoi = c.nhom && c.nhom !== conCua[i - 1]?.nhom;
            return (
              <div key={c.to}>
                {nhomMoi && <div className="c2-nhom">{c.nhom}</div>}
                <Link to={c.to} className={`c2-it${on ? " on" : ""}`}>
                  <CIcon width={15} height={15} strokeWidth={1.8} /><span className="c2-l">{c.label}</span>
                  <SoDem v={demCua(c.dem)} doDam={c.demDo} tren={on} mau={c.mau} />
                </Link>
              </div>
            );
          })}
        </aside>
      )}

      {/* ---------------- Cot 3: thanh tren + noi dung ---------------- */}
      <div className="col3">
        <header className="app-top top3">
          {coC2 && c2An && <button className="c2-thu" onClick={doiC2} title="Mở cột menu" aria-label="Mở cột menu">»</button>}
          <div className="top3-tt" title={tieuDe}>{tieuDe}</div>
          <NutTaiLai />
          <NutGiaiThich />
        </header>
        <main className="app-main" style={{ flex: 1, padding: 24, maxWidth: 1640, width: "100%", margin: "0 auto", minWidth: 0 }}>
          {dai}
          <PageTitleCtx.Provider value={setPageTitle}>{children}</PageTitleCtx.Provider>
        </main>
      </div>
    </div>
  );
}

/**
 * v0.175 DAI GIAI DOAN NGANG (giai doan 3, phuong an C muc 3.3): cap 2 cua muc menu dang chon (NavCap2 - moc PO G1..G8, giai doan LK, giai doan loi,
 * ma loi, ma CEO, quy tac, tab Dieu hanh / bao cao) hien thanh 1 dai ngang dau noi dung. Bam 1 moc = mo duong dan loc (nhu menu cu), bam lai = bo loc.
 * Moc giai doan (nhan bat dau G1.. / ✓ / Tu choi / Da huy) -> LUONG co duong noi, hien ca moc 0 (xam); con lai -> hang chip (an muc anRong = 0).
 */
function DaiGiaiDoan({ cha, ds, demCua, khopCon }: { cha: NavCon; ds: NavCap2[]; demCua: (k?: string) => number | null; khopCon: (to: string) => boolean }) {
  const laLuong = ds.every((x) => /^(G\d|✓|Từ chối|Đã hủy)/.test(x.label));
  const dang = ds.find((x) => khopCon(x.to));
  const tach = (l: string) => { const i = l.indexOf(" · "); return i > 0 ? [l.slice(0, i), l.slice(i + 3)] : [l, ""]; };
  const hien = laLuong ? ds : ds.filter((x) => !x.anRong || (demCua(x.dem) ?? 0) > 0 || khopCon(x.to));
  if (!hien.length) return null;
  return (
    <div className={`dai-gd${laLuong ? " luong" : ""}`}>
      <div className="dai-hd">
        <b>{laLuong ? "Theo giai đoạn" : "Lọc nhanh"}</b>
        <span className="dai-tt">{dang ? <>Đang lọc: <b>{dang.label}</b></> : "Bấm 1 mục để lọc"}</span>
        {dang && <Link to={cha.to} className="dai-bo">Bỏ lọc ×</Link>}
      </div>
      <div className="dai-ds">
        {hien.map((x) => {
          const on = khopCon(x.to);
          const n = demCua(x.dem);
          const [k, ten] = tach(x.label);
          return laLuong ? (
            <Link key={x.to} to={on ? cha.to : x.to} className={`dai-moc${on ? " on" : n ? " co" : " khong"}`} title={on ? "Bấm lần nữa để bỏ lọc" : `Lọc: ${x.label}`}>
              <span className="dai-cham">{n ?? "–"}</span><span className="dai-k">{k}</span>{ten && <span className="dai-ten">{ten}</span>}
            </Link>
          ) : (
            <Link key={x.to} to={on ? cha.to : x.to} className={`dai-chip${on ? " on" : ""}`} title={on ? "Bấm lần nữa để bỏ lọc" : `Lọc: ${x.label}`}>
              {x.label}{n != null && <span className="dai-n">{n}</span>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function titleFor(path: string): string {
  if (path === "/") return "Tổng quan";
  if (path.startsWith("/dieu-hanh")) return "Điều hành";
  if (/^\/eo\/new/.test(path)) return "Tạo mới EO";
  if (/^\/eo\/\d+\/edit/.test(path)) return "Sửa EO";
  if (/^\/eo\/\d+/.test(path)) return "Chi tiết EO";
  if (path.startsWith("/don-hang/ke-hoach-tuan")) return "Kế hoạch tuần KRF";
  if (path.startsWith("/ca-ceo")) return "PO tồn CEO";
  if (path.startsWith("/don-hang")) return "Đơn PO · LK tồn";
  if (path.startsWith("/ma-loi")) return "Lỗi theo PO · Bảng mã lỗi";
  if (path.startsWith("/so-giai-trinh")) return "Lỗi theo PO · Sổ giải trình";
  if (path.startsWith("/vi-pham")) return "Lỗi theo PO · Giải trình & nhắc"; // v0.164: menu Vi pham & GT gop vao Loi theo PO
  // khop dai nhat
  const con = NAV.flatMap((n) => n.children ?? []).find((c) => c.to.split("?")[0] === path);
  if (con) return con.label;
  const hit = NAV.filter((n) => n.to !== "/" && path.startsWith(n.to)).sort((a, b) => b.to.length - a.to.length)[0];
  return hit?.label ?? "EO Mua hàng";
}

const ROLE_VI: Record<string, string> = {
  Admin: "Quản trị hệ thống", "KH cung ung": "KH cung ứng", "Ke toan": "Kế toán",
  Kho: "Bộ phận kho", "Theo doi tien do": "Theo dõi tiến độ", View: "Chỉ xem",
};
export function roleLabel(v?: string | null): string {
  if (!v) return "Nhân viên";
  return ROLE_VI[v] ?? v;
}

/**
 * Nut "Tai lai du lieu" (v0.097): app mo bang du lieu cache (trinh duyet + server) va tu cap nhat o nen; nut nay ep tai lai NGAY moi du lieu
 * dang hien (xoa cache trinh duyet, refetch moi query dang dung). Hien gio lan cap nhat moi nhat cua cac du lieu dang hien.
 */
function NutTaiLai() {
  const qc = useQueryClient();
  const [dang, setDang] = useState(false);
  const dangTaiNen = useIsFetching(); // ve lai khi tai nen xong -> gio moi
  const moiNhat = Math.max(0, ...qc.getQueryCache().getAll().filter((q) => q.getObserversCount() > 0).map((q) => q.state.dataUpdatedAt));
  const taiLai = async () => {
    setDang(true);
    try { await xoaCacheTrinhDuyet(); await qc.refetchQueries({ type: "active" }); } finally { setDang(false); }
  };
  const gio = moiNhat ? new Date(moiNhat).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "";
  return (
    <button className="btn ghost sm" onClick={taiLai} disabled={dang} title={`Tải lại dữ liệu mới nhất từ máy chủ${gio ? ` (đang hiện dữ liệu lúc ${gio})` : ""}`}>
      <I.refresh width={14} height={14} style={dang ? { animation: "quay 0.8s linear infinite" } : undefined} /> {dang ? "Đang tải…" : dangTaiNen ? "Đang cập nhật…" : gio || "Tải lại"}
    </button>
  );
}
