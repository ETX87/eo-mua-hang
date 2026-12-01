/**
 * CHE DO DU LIEU MAU (?mau=1) - dot 0 ke hoach "giong 100% demo" (../KE_HOACH_GIONG_DEMO_100.md):
 * app dung DUNG du lieu gia cua demo (demoData.ts, hat giong co dinh) de chup anh so tung diem anh voi demo.
 * - Bat: them ?mau=1 vao duong dan (nho trong sessionStorage), tat: ?mau=0.
 * - CHI chay o may phat trien (localhost) va ban xem thu (*.workers.dev khac ban that) - ban that muahang.dichvu3t.workers.dev luon tat.
 * - API co du lieu mau -> tra du lieu mau; API chua co -> goi API that nhu thuong (man chua chuyen thi khong so anh).
 */
import * as D from "./demoData";

const BAN_THAT = "muahang.dichvu3t.workers.dev";
export function laMau(): boolean {
  if (typeof window === "undefined") return false;
  const h = window.location.hostname;
  const choPhep = h === "localhost" || h === "127.0.0.1" || (h.endsWith(".workers.dev") && h !== BAN_THAT);
  if (!choPhep) return false;
  const q = new URLSearchParams(window.location.search).get("mau");
  if (q === "1") sessionStorage.setItem("mau", "1");
  if (q === "0") sessionStorage.removeItem("mau");
  return sessionStorage.getItem("mau") === "1";
}

const VIEC = D.VIEC as { k: string; c: number; loi: number }[];
const v = (k: string) => VIEC.find((x) => x.k === k)!;
const PO = D.PO as any[];
const LOI = D.LOI as any[];

/** du lieu mau theo duong dan API (khong co = undefined -> goi API that) */
export function traMau(method: string, path: string): unknown {
  if (method !== "GET") return undefined;
  const p = path.split("?")[0];
  switch (p) {
    case "/users/me":
      return { email: "nguyen.lan@3t.vn", ho_ten: D.ME, vai_tro: "Admin", trang_thai_duyet: "Da duyet" };
    case "/users/ten":
      return { "nguyen.lan@3t.vn": D.ME };
    case "/notifications/count":
      return { count: 3 };
    case "/viec-can-lam": {
      const items = [
        { key: "vi_pham", to: "/vi-pham?xem=cua_toi&tt=cho", label: "Lỗi của bạn cần giải trình (còn hạn)", count: v("gt").c, loi: v("gt").loi },
        { key: "theo_doi", to: "/viec-cua-toi", label: "Linh kiện đặt cần xử lý", count: v("dk").c + v("push").c + v("qdk").c, loi: v("qdk").loi,
          chi_tiet: [{ label: "Cần nhập ngày dự kiến (8h/16h LV)", count: v("dk").c }, { label: "Quá ngày dự kiến — cần ngày mới", count: v("qdk").c },
            { label: "Cần push đối tác hôm nay", count: v("push").c }] },
        { key: "yeu_cau", to: "/yeu-cau", label: "Phiếu yêu cầu thay đổi chờ bạn duyệt", count: v("yc").c, loi: v("yc").loi },
        { key: "duyet", to: "/eo?chip=cho_toi_duyet", label: "Phiếu chờ bạn duyệt", count: v("duyet").c, loi: v("duyet").loi },
        { key: "amis_khong_eo", to: "/amis?tab=chua-khop", label: "Chứng từ AMIS có mã EO nhưng không khớp dòng", count: 7 },
      ];
      return { items, tong: D.VIEC_TONG };
    }
    case "/eo/dem": {
      const moc: Record<string, number> = {};
      (D.poTon as any[]).forEach((x) => { moc[x.gd] = (moc[x.gd] ?? 0) + 1; });
      return {
        tat_ca: PO.length, con_ton: (D.poTon as any[]).length, lk_ton: (D.lkTon as any[]).length,
        cho_toi_duyet: PO.filter((x) => x.choToi).length, yc_cho_toi: (D.ycChoToi as any[]).length, po_ceo: PO.filter((x) => x.ceo).length,
        po_cho_gt: D.poSet((l: any) => l.tt === "CHO").size, po_qua_han: D.poSet((l: any) => l.tt === "QUA_HAN").size,
        po_tinh_vp: D.poSet((l: any) => l.tt === "VI_PHAM").size,
        po_do: PO.filter((x) => x.gd !== "XONG" && (x.ceo || (x.ngayDK && x.ngayDK < D.iso(D.TODAY)))).length,
        theo_moc: { tat_ca: moc },
      };
    }
    case "/loi-po/dem":
      return {
        "": D.poSet(() => true).size, "#lk": new Set(LOI.map((l) => l.dongId)).size, "#ma": new Set(LOI.map((l) => l.ma)).size,
        "#ai": new Set(LOI.map((l) => l.ai)).size, NCC: D.cnt((l: any) => l.ben === "NCC"), NOI_BO: D.cnt((l: any) => l.ben === "NOI_BO"),
        CHO: D.cnt((l: any) => l.tt === "CHO"), QUA_HAN: D.cnt((l: any) => l.tt === "QUA_HAN"), VI_PHAM: D.cnt((l: any) => l.tt === "VI_PHAM"),
      };
    case "/vi-pham/so-giai-trinh":
      return { tu_ngay: "2026-11-20", rows: (D.GTS as any[]).map((g) => ({ id: g.id })) };
    case "/amis/batches":
      return Array.from({ length: 5 }, (_, i) => ({ id: i + 1 }));
  }
  return undefined;
}
