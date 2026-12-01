import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { Spinner } from "../components/ui";
import { ThanhViec } from "../components/ThanhViec";
import { BangDemo } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { useThanhTren, useToast } from "../gd/ThanhTren";
import { cotYc } from "../gd/CotYc";
import { TEN_YC, YeuCauChiTiet, type LoaiYc } from "../components/YeuCau";

/**
 * /yeu-cau — Don PO › Yeu cau thay doi (v0.181 DUNG man "yc" cua demo, dot 5): "Lien quan toi / Tat ca" (+ ?xem=cho_toi tu link) · 4 o so theo loai
 * (dang cho · tong) · bang phieu (tick nhieu -> duyet / tu choi hang loat) · thanh viec "Duyet yeu cau" khi co phieu cho toi. Bam phieu = chi tiet (duyet / tu choi / rut).
 * Tao phieu: tu trang PO (tab Yeu cau thay doi / tam don dat).
 */
const MAU: Record<string, "" | "red" | "cam" | "tim"> = { HUY_PO: "red", HUY_DONG: "cam", DOI_MA: "", DOI_SL: "tim" };

export default function YeuCau() {
  const [sp, setSp] = useSearchParams();
  const qc = useQueryClient();
  const toast = useToast();
  const xem = (["cho_toi", "toi", "tat_ca"] as const).find((x) => x === sp.get("xem")) ?? "toi";
  const q = useQuery({ queryKey: ["yeu-cau", 0, xem], queryFn: () => api.get<{ rows: any[] }>(`/yeu-cau?xem=${xem}`) });
  const choToiQ = useQuery({ queryKey: ["yeu-cau", 0, "cho_toi"], queryFn: () => api.get<{ rows: any[] }>("/yeu-cau?xem=cho_toi") });
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [mo, setMo] = useState<any | null>(null);
  useThanhTren({ phu: "hủy PO / hủy dòng / đổi mã — người duyệt mua phê duyệt" }, []);
  if (q.isLoading) return <Spinner />;
  const rows = q.data?.rows ?? [];
  const choToi = (choToiQ.data?.rows ?? []).filter((y) => y.co_the_duyet);
  const daChon = rows.filter((y) => chon.has(y.id) && y.co_the_duyet);
  const xuLy = async (kq: "duyet" | "tu-choi") => {
    let y_kien: string | undefined;
    if (kq === "tu-choi") { y_kien = prompt(`Ý kiến từ chối ${daChon.length} phiếu:`) ?? undefined; if (!y_kien?.trim()) return; }
    else if (!confirm(`Duyệt ${daChon.length} phiếu — hệ thống áp dụng thay đổi ngay?`)) return;
    let ok = 0;
    for (const y of daChon) { try { await api.post(`/yeu-cau/${y.id}/${kq}`, { y_kien }); ok++; } catch { /* phieu da xu ly / khong co quyen */ } }
    toast(`Đã ${kq === "duyet" ? "duyệt" : "từ chối"} ${ok}/${daChon.length} phiếu`); setChon(new Set()); qc.invalidateQueries();
  };
  return (
    <div className="gd-p">
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 14 }}>
        <span className="seg"><button className={xem !== "tat_ca" ? "on" : ""} onClick={() => setSp({}, { replace: true })}>Liên quan tôi</button>
          <button className={xem === "tat_ca" ? "on" : ""} onClick={() => setSp({ xem: "tat_ca" }, { replace: true })}>Tất cả</button></span>
        <span className="muted" style={{ fontSize: 13 }}>Đơn đã gửi trình trở đi: hủy / đổi mã phải qua người duyệt mua · hạn 8h làm việc</span>
      </div>
      <div className="g4">
        {(Object.keys(TEN_YC) as LoaiYc[]).map((k) => <Kpi key={k} l={TEN_YC[k]} v={rows.filter((y) => y.loai === k && y.trang_thai === "CHO_DUYET").length}
          s={`đang chờ · tổng ${rows.filter((y) => y.loai === k).length} phiếu`} cls={MAU[k]} />)}
      </div>
      <BangDemo id="yc" tieuDe="Phiếu yêu cầu" cot={cotYc((y) => y.approval_code || y.eo_code)} dong={rows} chon={chon} onChon={setChon} bam={setMo} trong="Không có phiếu." tenFile="phieu_yeu_cau" />
      {daChon.length ? (
        <ThanhViec buoc={`Đã chọn ${daChon.length}`} buocXanh vaiTro="Phiếu yêu cầu" moTa="Thao tác áp cho mọi mục đã chọn" chinh={{ label: `Duyệt ${daChon.length} phiếu ›`, onClick: () => xuLy("duyet") }}
          phu={[{ label: `Từ chối ${daChon.length} phiếu`, nguyHiem: true, onClick: () => xuLy("tu-choi") }, { label: "Bỏ chọn", onClick: () => setChon(new Set()) }]} />
      ) : choToi.length > 0 && (
        <ThanhViec buoc="Duyệt yêu cầu" vaiTro="Người duyệt mua — bạn" moTa={`${choToi.length} phiếu chờ bạn duyệt — quá 8h làm việc thành lỗi chậm duyệt (005)`}
          chinh={{ label: "Mở phiếu đầu tiên ›", onClick: () => setMo(choToi[0]) }}
          phu={[{ label: "+ Tạo yêu cầu mới", onClick: () => toast("Mở PO cần thay đổi → tab Yêu cầu thay đổi → + Tạo yêu cầu") }]} />
      )}
      {mo && <YeuCauChiTiet y={mo} onClose={() => { setMo(null); qc.invalidateQueries({ queryKey: ["yeu-cau"] }); }} />}
    </div>
  );
}
