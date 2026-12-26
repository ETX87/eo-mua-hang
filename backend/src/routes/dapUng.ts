import { Hono } from "hono";
import type { Env, AppVariables } from "../types";
import { cachedReport } from "../lib/reportCache";
import { danhSachKy, gocDapUng, kyHienTai, kyHopLe, tinhDapUng, type KieuKy } from "../lib/dapUng";
import { dsThamSo } from "../lib/thamSo";

/**
 * Tach khoi routes/reports.ts: lib/theoDoi.ts import reports.ts -> reports.ts KHONG duoc import (truc tiep / gian tiep) theoDoi.ts,
 * neu khong esbuild goi ma sai cu phap ("Unexpected reserved word"), Worker khong khoi dong duoc du typecheck van qua.
 */
const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

// ============================================================================ TDH-063 dap ung theo doi tac
// GET /api/reports/dap-ung-doi-tac?kieu=tuan|thang|quy|khoang&ky=Y26-W50|Y26-W51&tu=&den=&doi_tac=A|B&kho=X|Y&thieu=1
//   ky: ma tuan / thang (2026-12) / quy (2026-Q4), nhieu gia tri noi "|"; bo trong = ky hien tai. khoang: dung tu, den. gan=N: N ky gan nhat khi khong co ky.
//   thieu=1: kem danh sach dot con thieu (tong cot thieu = con_thieu) + chua (moi dong chua len KH, trong_ky = thuoc ky dang chon).
const NGAY_ISO = /^\d{4}-\d{2}-\d{2}$/;
const ngayDung = (s: string) => NGAY_ISO.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
app.get("/", async (c) => {
  const q = (k: string) => c.req.query(k)?.trim() ?? "";
  const kieu = (q("kieu") || "thang") as KieuKy;
  if (!["tuan", "thang", "quy", "khoang"].includes(kieu)) return c.json({ error: "BAD_KIEU" }, 400);
  const tu = q("tu"), den = q("den");
  if (kieu === "khoang" && (!ngayDung(tu) || !ngayDung(den) || tu > den)) return c.json({ error: "BAD_PERIOD" }, 400);
  const goc = await cachedReport(c.env.DB, "rep:dap-ung-goc:v1", ["eo", "amis", "theo_doi"], () => gocDapUng(c.env.DB));
  const moi = [...goc.dot, ...goc.chua];
  const ngayDau = moi.reduce((m, x) => (x.ngay < m ? x.ngay : m), goc.hom_nay);
  let ky: string[] = [];
  if (kieu !== "khoang") {
    ky = [...new Set(dsThamSo(q("ky")))];
    // gan=N: N ky gan nhat (bao cao Tien do ve hang mac dinh 10 tuan gan nhat)
    const gan = Math.min(60, Math.max(0, Math.floor(Number(q("gan")) || 0)));
    if (!ky.length) ky = gan ? danhSachKy(ngayDau, goc.hom_nay)[kieu].slice(0, gan).map((k) => k.ma) : [kyHienTai(kieu, goc.hom_nay)];
    if (ky.some((k) => !kyHopLe(kieu, k))) return c.json({ error: "BAD_KY" }, 400);
  }
  const { thieu, chua, ...kq } = tinhDapUng(goc, { kieu, ky, tu, den, doi_tac: dsThamSo(q("doi_tac")), kho: dsThamSo(q("kho")) });
  return c.json({
    kieu, ky, ...(kieu === "khoang" ? { tu, den } : {}), ...kq, ...(q("thieu") === "1" ? { thieu, chua } : {}),
    ds_ky: danhSachKy(ngayDau, goc.hom_nay),
    ds_doi_tac: [...new Set(moi.map((x) => x.doi_tac))].sort((a, b) => a.localeCompare(b, "vi")),
    ds_kho: [...new Set(moi.map((x) => x.kho ?? ""))].filter(Boolean).sort((a, b) => a.localeCompare(b, "vi")),
  });
});

export default app;
