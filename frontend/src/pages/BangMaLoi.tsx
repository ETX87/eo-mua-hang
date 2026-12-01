import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { Spinner } from "../components/ui";
import { BangDemo, type CotBang } from "../gd/Bang";
import { MaLoi } from "../gd/Khoi";

/**
 * BANG MA LOI - v0.180 DUNG man "ma-loi" cua demo (dot 4 "giong 100% demo"): ghi chu + bang Excel dung chung
 * (ma, ten, ben chiu, giai doan, han GT, so lan tu 20/11/2026; cot an: nhom, dien giai, yeu cau giai trinh, tu dong khi nao, cho GT, da GT, tu dong).
 * Bam 1 ma = danh sach loi cua ma do (Loi doi tac / noi bo) hoac PO ton CEO (ma 2xx). Du lieu GET /api/vi-pham/ma-loi.
 */
interface Def { ma: string; ten: string; nhom: string; buoc: string | null; giai_trinh: boolean; mo_ta: string; yeu_cau_gt?: string; tu_dong?: string }
interface Th { ma: string; so_loi: number; cho: number; da_gt: number; tu_khac_phuc: number; tu_qua_han: number; so_po: number; so_dong: number }
interface Data { bang: Def[]; tong_hop: Th[]; dem_ceo: Record<string, number>; dem_gd: Record<string, { dang_tre: number }>; so_ngay_tu_dong: number }
const NHOM: Record<string, string> = { HE_THONG: "Hệ thống ghi · phải GT", TAY: "Ghi khi giải trình", CEO: "Cấp CEO", GIAI_DOAN: "Trễ hạn bước · chỉ đo" };
/** ma loi doi tac (NCC): 101 khong phan hoi, 102 bao tre, 103 het hang */
const laNcc = (ma: string) => ["ER.MH-101", "ER.MH-102", "ER.MH-103"].includes(ma);

export default function BangMaLoi() {
  const nav = useNavigate();
  const q = useQuery({ queryKey: ["vi-pham-ma-loi"], queryFn: () => api.get<Data>("/vi-pham/ma-loi") });
  if (q.isLoading || !q.data) return <Spinner />;
  const d = q.data;
  const thBy = new Map(d.tong_hop.map((t) => [t.ma, t]));
  const rows = d.bang.map((b) => {
    const th = thBy.get(b.ma);
    const n = b.nhom === "CEO" ? d.dem_ceo[b.ma] ?? 0 : b.nhom === "GIAI_DOAN" ? (b.buoc ? d.dem_gd[b.buoc]?.dang_tre ?? 0 : 0) : th?.so_loi ?? 0;
    return { ...b, n, ben: laNcc(b.ma) ? "Đối tác" : "Nội bộ", han: b.giai_trinh ? "16h LV" : "—", nhomTen: NHOM[b.nhom] ?? b.nhom,
      cho: th?.cho ?? 0, da: th?.da_gt ?? 0, kp: th?.tu_khac_phuc ?? 0, qh: th?.tu_qua_han ?? 0 };
  });
  type R = (typeof rows)[number];
  const cot: CotBang<R>[] = [
    { k: "ma", l: "Mã", t: "text", r: (r) => <><MaLoi ma={r.ma} ncc={laNcc(r.ma)} /> <b>{r.ma}</b></>, m: "title" },
    { k: "ten", l: "Tên lỗi", t: "text", m: "sub" },
    { k: "ben", l: "Bên chịu", t: "set", m: "badge" },
    { k: "buoc", l: "Giai đoạn", t: "set", v: (r) => r.buoc ?? "", m: "meta" },
    { k: "han", l: "Hạn GT", t: "set", m: "meta" },
    { k: "n", l: "Số lần (từ 20/11)", t: "num", al: "r", m: "amt" },
    { k: "nhomTen", l: "Nhóm", t: "set" },
    { k: "mo_ta", l: "Lỗi gì (diễn giải)", t: "text", v: (r) => r.mo_ta ?? "" },
    { k: "yeu_cau_gt", l: "Yêu cầu giải trình", t: "text", v: (r) => r.yeu_cau_gt ?? "" },
    { k: "tu_dong", l: "Tự giải trình khi", t: "text", v: (r) => r.tu_dong ?? "" },
    { k: "cho", l: "Chờ giải trình", t: "num", al: "r" },
    { k: "da", l: "Đã giải trình", t: "num", al: "r" },
    { k: "kp", l: "Tự đóng · đã khắc phục", t: "num", al: "r" },
    { k: "qh", l: "Tự đóng · quá hạn (vi phạm)", t: "num", al: "r" },
  ];
  return (
    <div className="gd-p">
      <div className="note blue">Mã lỗi hệ thống tự ghi (ER.MH-0xx), lỗi đối tác (1xx), cấp CEO (2xx). Hạn giải trình tính theo giờ làm việc.</div>
      <BangDemo id="maloi" tieuDe="Bảng mã lỗi" cot={cot} dong={rows} khoa={(r) => r.ma} tenFile="bang_ma_loi"
        anMacDinh={["nhomTen", "mo_ta", "yeu_cau_gt", "tu_dong", "cho", "da", "kp", "qh"]}
        bam={(r) => (r.nhom === "CEO" ? nav(`/ca-ceo?ma=${encodeURIComponent(r.ma)}`) : r.nhom === "GIAI_DOAN" ? undefined
          : nav(`/loi-po?ben=${laNcc(r.ma) ? "NCC" : "NOI_BO"}&ma=${encodeURIComponent(r.ma)}`))} />
    </div>
  );
}
