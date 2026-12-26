import { useState } from "react";
import { NhanTam, nguonNgayDk } from "../lib/loaiKeHoach";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { Spinner } from "../components/ui";
import { ThanhViec } from "../components/ThanhViec";
import { BangDemo, ngayVN, type CotBang } from "../gd/Bang";
import { MaLoi, TheViec } from "../gd/Khoi";
import { useThanhTren, useToast } from "../gd/ThanhTren";
import { exportRowsToXlsx } from "../lib/exportXlsx";
import { usePushNotifications } from "../hooks/usePushNotifications";
import { roleLabel } from "../components/AppShell";
import { GiaiTrinhDongModal } from "./theodoi/GiaiTrinhPo";
import { TamDongPo } from "./eo/TamDongPo";
import ViecCuaToiCu from "./ViecCuaToi";
import { ten as tenNguoi } from "../lib/format";

/**
 * VIEC CUA TOI - v0.181 DUNG man "viec" cua demo (dot 5 "giong 100% demo"): (canh bao viec tre) · 4 the viec (giai trinh loi, nhap ngay DK, push NCC, qua ngay DK -
 * bam = loc, ?loai=) · bang "Tat ca viec" (viec, PO, ma / ten LK, NCC, ma loi, han, con / tre gio LV) · thanh viec "Viec gap nhat" (Lam ngay).
 * Bam dong = tam don dat (nhap ngay DK, giai trinh...). Ban day du cu (soan mail push NCC theo nha cung cap, cho NCC...) mo bang ?cu=1 (⋯ "Bản đầy đủ").
 * Du lieu GET /api/viec-cua-toi.
 */
const LOAI: { k: string; l: string; nguon: string }[] = [
  { k: "gt", l: "Giải trình lỗi", nguon: "giai_trinh" }, { k: "dk", l: "Nhập ngày dự kiến", nguon: "ndk" },
  { k: "push", l: "Push NCC hôm nay", nguon: "push" }, { k: "qdk", l: "Quá ngày DK — ngày mới", nguon: "ngay_moi" },
];
const QT_MA: Record<string, string> = { R1: "ER.MH-001", R3: "ER.MH-003", R4: "ER.MH-004", R5: "ER.MH-005" };
const MAU_LOAI: Record<string, string> = { gt: "b-err", qdk: "b-err", dk: "b-warn", push: "b-info" };

export default function ViecCuaToiDemo() {
  const [sp] = useSearchParams();
  if (sp.get("cu") === "1") return <ViecCuaToiCu />;
  return <Viec />;
}

function Viec() {
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const push = usePushNotifications();
  const f = sp.get("loai") ?? "";
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<any>("/users/me") });
  // v0.186 (chu he thong 02/12 "sao toi khong thay danh sach"): mac dinh TOAN BO voi nguoi xem toan bo theo doi (Admin / Theo doi tien do...) - khop so tren menu
  // (/viec-can-lam dem toan he thong cho ho); backend tu bo qua tat_ca voi nguoi khong co quyen -> van chi viec cua minh. ?pv=toi = chi viec cua toi.
  const pv = sp.get("pv") === "toi" ? "toi" : "tat_ca";
  const q = useQuery({ queryKey: ["viec-cua-toi", pv], queryFn: () => api.get<any>(`/viec-cua-toi?pham_vi=${pv}`) });
  const doiPv = (k: string) => setSp((x) => { const y = new URLSearchParams(x); if (k === "toi") y.set("pv", "toi"); else y.delete("pv"); return y; }, { replace: true });
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [tam, setTam] = useState<{ e: number; i: number } | null>(null);
  const [gt, setGt] = useState<any[] | null>(null);
  const toanBo = !!q.data?.toan_bo;
  useThanhTren({ phu: "mỗi việc có hạn theo giờ làm việc", ...(toanBo ? { tabs: [{ k: "tat_ca", l: "Toàn bộ" }, { k: "toi", l: "Của tôi" }], tab: pv, onTab: doiPv } : {}) }, [toanBo, pv]);
  if (q.isLoading || !q.data) return <Spinner />;
  const d = q.data;
  let id = 0;
  const tatCa = LOAI.flatMap((L) => ((d[L.nguon] ?? []) as any[]).map((v) => ({
    id: ++id, lk: L.k, loai: L.l, po: v.ma_phe_duyet || v.eo_code, e: v.eo_id, i: v.item_id, ma: v.part_code, ten: v.part_name, kho: v.kho ?? "", ncc: v.doi_tac ?? "", nguoi: tenNguoi(v.nguoi_dat),
    // v0.209 (chu he thong 17/12): SL con thieu (chua giao) = SL dat - da ve AMIS khop dong
    dk: String(v.ngay_du_kien_gan_nhat ?? "").slice(0, 10), tamTuan: (v.ndk_tam_tuan ?? null) as string | null,
    thieu: v.so_luong_con_thieu == null ? null : Number(v.so_luong_con_thieu),
    ml: v.mau_ma_loi ?? (L.k === "qdk" ? "ER.MH-004" : L.k === "gt" ? QT_MA[String(v.loi_qt_cho ?? "").split(",")[0]] ?? "" : ""),
    han: v.han ? String(v.han).slice(0, 10) : "", gio: v.con_gio == null ? null : Math.round(v.con_gio),
  })));
  const rows = f ? tatCa.filter((r) => r.lk === f) : tatCa;
  const tre = rows.filter((r) => (r.gio ?? 0) < 0);
  const homNay = String(d.hom_nay ?? "").slice(0, 10);
  const the = LOAI.map((L) => { const ds = tatCa.filter((r) => r.lk === L.k); const t = ds.filter((r) => (r.gio ?? 0) < 0).length;
    return { ...L, c: ds.length, loi: L.k === "qdk" ? ds.length > 0 : t > 0,
      dong: L.k === "gt" ? [["Quá hạn GT", t], ["Chờ giải trình", ds.length - t]] : L.k === "dk" ? [["Hạn hôm nay", ds.filter((r) => r.han === homNay).length], ["Còn hạn sau", ds.filter((r) => r.han !== homNay).length]]
        : L.k === "push" ? [["Thứ 2 / thứ 4", ds.length]] : [["Đã thành lỗi 004", ds.length]] }; });
  type R = (typeof rows)[number];
  const cot: CotBang<R>[] = [
    { k: "loai", l: "Việc", t: "set", m: "badge", r: (r) => <span className={`badge ${MAU_LOAI[r.lk]}`}>{r.loai}</span> },
    { k: "po", l: "PO", t: "text", r: (r) => <span className="lk mono">{r.po}</span>, m: "title" },
    { k: "ma", l: "Mã LK", t: "text", m: "sub" }, { k: "ten", l: "Tên LK", t: "text", m: "sub" }, /* v0.187 cot Kho sau Ten LK (chu he thong 02/12) */ { k: "kho", l: "Kho", t: "set", m: "meta" }, { k: "ncc", l: "NCC", t: "set", m: "sub" }, ...(toanBo ? [{ k: "nguoi", l: "Người đặt", t: "set" as const, m: "sub" as const }] : []),
    { k: "thieu", l: "SL còn thiếu", t: "num", al: "r", m: "amt", v: (r) => r.thieu ?? 0,
      r: (r) => (r.thieu == null ? "—" : r.thieu > 0 ? <b style={{ color: "var(--amber-600)" }}>{r.thieu.toLocaleString("vi-VN")}</b> : <span style={{ color: "var(--teal-600)" }}>0</span>) },
    { k: "dk", l: "Ngày DK", t: "date", m: "meta", r: (r) => (r.dk ? <>{ngayVN(r.dk)}{r.tamTuan && <> <NhanTam tuan={r.tamTuan} /></>}</> : "—") },
    { k: "nguonDk", l: "Nguồn ngày dự kiến", t: "set", v: (r) => nguonNgayDk(r.dk, r.tamTuan) },
    { k: "ml", l: "Mã lỗi", t: "set", r: (r) => (r.ml ? <MaLoi ma={r.ml} ncc={["ER.MH-101", "ER.MH-102", "ER.MH-103"].includes(r.ml)} /> : "—"), m: "badge" },
    { k: "han", l: "Hạn", t: "date", m: "meta" },
    { k: "gio", l: "Còn / trễ (giờ LV)", t: "num", al: "r", v: (r) => r.gio ?? 0, m: "amt",
      r: (r) => (r.gio == null ? "—" : r.gio < 0 ? <b style={{ color: "var(--coral-600)" }}>trễ {-r.gio}h</b> : <span style={{ color: r.gio <= 4 ? "var(--amber-600)" : "inherit" }}>còn {r.gio}h</span>) },
  ];
  const daChon = rows.filter((r) => chon.has(r.id));
  const giaiTrinh = (ds: R[]) => setGt([...new Map(ds.map((r) => [r.i, { item_id: r.i, eo_id: r.e, ma_po: r.po, part_code: r.ma, part_name: r.ten }])).values()]);
  const lamNgay = () => { const tg = tre.filter((r) => r.lk === "gt"); if (tg.length) giaiTrinh(tg); else if (rows[0]) setTam({ e: rows[0].e, i: rows[0].i }); else toast("Không có việc"); };
  return (
    <div className="gd-p">
      {tre.length > 0 && <div className="note" style={{ background: "var(--coral-100)", color: "var(--coral-600)" }}><b>{tre.length} việc đã trễ hạn</b>, làm ngay để không bị ghi thêm lỗi.</div>}
      {/* v0.186: the gon (2 dong) + vien chon nam tren chinh the (truoc boc div ngoai -> vien lech, the cao thap khac nhau) */}
      <div className="g4 viec-the">
        {the.map((v) => <TheViec key={v.k} gon on={f === v.k} l={v.l} c={v.c} cam={!v.loi} dong={v.dong as [string, number][]}
          onClick={() => setSp((x) => { const y = new URLSearchParams(x); if (f === v.k) y.delete("loai"); else y.set("loai", v.k); return y; }, { replace: true })} />)}
      </div>
      <BangDemo id="viec" anMacDinh={["nguonDk"]} tieuDe={f ? LOAI.find((L) => L.k === f)?.l : "Tất cả việc"} cot={cot} dong={rows} chon={chon} onChon={setChon} bam={(r) => setTam({ e: r.e, i: r.i })} tenFile="viec_cua_toi" />
      {daChon.length ? (
        <ThanhViec buoc={`Đã chọn ${daChon.length}`} buocXanh vaiTro="Lỗi / việc" moTa="Thao tác áp cho mọi mục đã chọn" chinh={{ label: "Giải trình chung ›", onClick: () => giaiTrinh(daChon) }}
          phu={[{ label: "Bỏ chọn", onClick: () => setChon(new Set()) }]} />
      ) : (
        <ThanhViec buoc="Việc gấp nhất" vaiTro={`Bạn · ${roleLabel(me.data?.vai_tro)}`}
          moTa={tre.length ? `${tre.length} lỗi đã quá hạn giải trình — giải trình 1 lần cho nhiều dòng` : "Nhập ngày dự kiến trước khi bị tính lỗi"}
          chinh={{ label: "Làm ngay ›", onClick: lamNgay }}
          phu={[{ label: "↓ Xuất Excel", onClick: () => exportRowsToXlsx(rows, cot.map((c) => ({ header: c.l, get: (r: R) => (c.v ? c.v(r) : (r as any)[c.k]) as any })), "viec_cua_toi.xlsx") },
            ...(push.supported && !push.subscribed ? [{ label: "🔔 Bật nhắc trên điện thoại", onClick: () => { push.subscribe().then(() => toast("Đã bật nhắc trên máy này")).catch((e: any) => toast(String(e?.message ?? e))); } }] : []),
            { label: "Bản đầy đủ (soạn push NCC, chờ NCC…)", onClick: () => nav("/viec-cua-toi?cu=1") }]} />
      )}
      {tam && <TamDongPo eoId={tam.e} itemId={tam.i} onClose={() => { setTam(null); qc.invalidateQueries({ queryKey: ["viec-cua-toi"] }); }} />}
      {gt && <GiaiTrinhDongModal dongs={gt} onClose={() => setGt(null)} onSaved={() => { setGt(null); setChon(new Set()); qc.invalidateQueries(); }} />}
    </div>
  );
}
