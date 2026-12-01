import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Spinner } from "../components/ui";
import { BangDemo, type CotBang, soVN } from "../gd/Bang";
import { useThanhTren } from "../gd/ThanhTren";
import { NganBoLoc, type GtBoLoc } from "../gd/BoLoc";
import { ten } from "../lib/format";
import { MUC, gomCa, useCaCeo, type Ca } from "../lib/caCeo";

/**
 * PO TON CEO - v0.179 DUNG man "po-ceo" cua demo (dot 3 "giong 100% demo"): 3 the ma CEO (201 / 202 / 203, so ca, bam = loc) + bang Excel dung chung
 * "Ca CEO dang theo doi" - 1 dong = 1 CA (1 PO + 1 ma CEO, gop cac dong LK cung ly do - khop backend lib/caCeo gomCaCeo).
 * Cot: ca, ly do, NCC, nguoi dat, so lan lui, im lang, thuc NCC 7 ngay, loi cho GT (+ cot an: muc, so dong, ton, NCC tra loi, giai trinh, bi nhac).
 * ≡ BO LOC: trang thai ca (dang theo doi / da xong), muc, khong thuc NCC 7 ngay. Bam dong = trang PO. Du lieu GET /api/ca-ceo.
 */
const MA3: [string, string][] = [["ER.MH-201", "Lùi ngày DK ≥ 3 lần"], ["ER.MH-202", "Ngày DK ≥ 30 ngày"], ["ER.MH-203", "≥ 3 lỗi"]];
const tenMa = (m: string) => MA3.find((x) => x[0] === m)?.[1] ?? m;
const TT_CA = ["Đang theo dõi", "Đã xong"];

export default function CaCeo() {
  const nav = useNavigate();
  const q = useCaCeo();
  const [sp, setSp] = useSearchParams();
  const ma = sp.get("ma") ?? "";
  const setMa = (v: string) => setSp((s) => { const n = new URLSearchParams(s); if (v) n.set("ma", v); else n.delete("ma"); return n; }, { replace: true });
  const [bl, setBl] = useState<GtBoLoc>({ chon: { tt: ["Đang theo dõi"] }, co: {} });
  const [moBl, setMoBl] = useState(false);
  useThanhTren({ boLoc: () => setMoBl(true) }, []);
  const caAll = useMemo(() => gomCa(q.data?.rows ?? []), [q.data]);
  const ttCa = (c: Ca) => (c.muc === "DA_XONG" ? "Đã xong" : "Đang theo dõi");
  const khongThuc = (c: Ca) => c.dong.every((r) => r.muc_xu_ly === "DA_XONG" || !r.thuc7);
  const caLoc = caAll.filter((c) => (!bl.chon.tt?.length || bl.chon.tt.includes(ttCa(c))) && (!bl.chon.muc?.length || bl.chon.muc.includes(MUC[c.muc].ngan))
    && (!bl.co.khongThuc || khongThuc(c)));
  const dong = caLoc.filter((c) => !ma || c.ma === ma).map((c) => {
    const mo = c.dong.filter((r) => r.muc_xu_ly !== "DA_XONG");
    const d0 = c.dong[0];
    return { id: c.khoa, c, eo_id: c.eo_id, po: c.po, ma: c.ma, ncc: [...new Set(c.dong.map((r) => r.doi_tac).filter(Boolean))].join(", "), nguoi: ten(d0.nguoi_dat),
      lui: Math.max(0, ...c.dong.map((r) => r.so_lan_lui ?? 0)), im: Math.max(0, ...(mo.length ? mo : c.dong).map((r) => r.im_lang ?? 0)),
      thuc: Math.max(0, ...(mo.length ? mo : c.dong).map((r) => r.thuc7 ?? 0)), loiCho: c.dong.reduce((s, r) => s + (r.so_loi_cho_gt ?? 0), 0),
      muc: MUC[c.muc].ngan, soDong: c.dong.length, ton: Math.max(0, ...mo.map((r) => r.ton ?? 0)), ph: d0.phan_hoi_tt ?? "", gt: d0.gt_nd ?? "", nhac: c.dong.reduce((s, r) => s + (r.nhac ?? 0), 0) };
  });
  type D = (typeof dong)[number];
  const cot: CotBang<D>[] = [
    { k: "po", l: "Ca (PO · mã CEO)", t: "text", v: (r) => r.po, r: (r) => <><span className="lk mono">{r.po}</span> <span className="cb r">🚩 {r.ma.slice(6)}</span></>, m: "title" },
    { k: "ceoT", l: "Lý do", t: "set", v: (r) => tenMa(r.ma), m: "badge" },
    { k: "ncc", l: "NCC", t: "set", m: "sub" },
    { k: "nguoi", l: "Người đặt", t: "set", m: "sub" },
    { k: "lui", l: "Số lần lùi", t: "num", al: "r", m: "meta" },
    { k: "im", l: "Im lặng (ngày)", t: "num", al: "r", r: (r) => (r.im >= 7 ? <b style={{ color: "var(--coral-600)" }}>{r.im}</b> : r.im), m: "amt" },
    { k: "thuc", l: "Thúc NCC 7 ngày", t: "num", al: "r", m: "meta" },
    { k: "loiCho", l: "Lỗi chờ GT", t: "num", al: "r", m: "meta" },
    { k: "muc", l: "Mức xử lý", t: "set" },
    { k: "soDong", l: "Số dòng LK", t: "num", al: "r" },
    { k: "ton", l: "Tồn (ngày)", t: "num", al: "r" },
    { k: "ph", l: "NCC trả lời gần nhất", t: "text" },
    { k: "gt", l: "Giải trình gần nhất", t: "text" },
    { k: "nhac", l: "Bị nhắc", t: "num", al: "r" },
  ];
  if (q.isLoading) return <Spinner />;
  return (
    <div className="gd-p">
      <div className="g3">
        {MA3.map(([k, l]) => (
          <div key={k} className="vc" style={ma === k ? { boxShadow: "0 0 0 2px var(--brand)" } : undefined} onClick={() => setMa(ma === k ? "" : k)} role="button">
            <div className="h">{k.slice(6)} · {l}<b>{soVN(caLoc.filter((c) => c.ma === k).length)}</b></div><div className="r"><span>Bấm để lọc</span></div>
          </div>
        ))}
      </div>
      <BangDemo id="ceo" tieuDe="Ca CEO đang theo dõi" cot={cot} dong={dong} anMacDinh={["muc", "soDong", "ton", "ph", "gt", "nhac"]} tenFile="PO_ton_CEO"
        bam={(r, rs) => { sessionStorage.setItem("po-ds", JSON.stringify([...new Set(rs.map((x) => x.eo_id))])); nav(`/eo/${r.eo_id}`); }} trong="Không có ca CEO." />
      {moBl && <NganBoLoc gt={bl} onClose={() => setMoBl(false)} onApDung={(g) => { setBl(g); setMoBl(false); }}
        nhom={[["tt", "Trạng thái ca", TT_CA], ["muc", "Mức xử lý", Object.values(MUC).map((m) => m.ngan)]]} co={[["khongThuc", "Không thúc NCC 7 ngày"]]} />}
    </div>
  );
}
