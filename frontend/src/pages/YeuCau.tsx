import { useSearchParams } from "react-router-dom";
import { PageHeader, Card } from "../components/ui";
import { BangYeuCau } from "../components/YeuCau";

/**
 * v0.174 /yeu-cau — Don PO › Yeu cau thay doi: phieu huy PO / huy dong / doi ma tuong duong / giam SL (nguoi duyet mua duyet).
 * ?xem= cho_toi (mac dinh khi co phieu cho toi) | toi (lien quan toi) | tat_ca. Tao phieu: tu popup PO (nut huy / doi ma / sua SL).
 */
export default function YeuCau() {
  const [sp, setSp] = useSearchParams();
  const xem = (["cho_toi", "toi", "tat_ca"] as const).find((x) => x === sp.get("xem")) ?? "cho_toi";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <PageHeader title="Yêu cầu thay đổi đơn" />
      <Card>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
          <div className="seg-yc">
            {([["cho_toi", "Chờ tôi duyệt"], ["toi", "Liên quan tôi"], ["tat_ca", "Tất cả"]] as const).map(([k, l]) => (
              <button key={k} className={xem === k ? "on" : ""} onClick={() => setSp(k === "cho_toi" ? {} : { xem: k })}>{l}</button>
            ))}
          </div>
          <span className="muted" style={{ fontSize: 12.5 }}>
            Từ khi PO gửi trình: hủy PO / hủy dòng / đổi mã tương đương / giảm SL phải gửi phiếu cho người duyệt mua duyệt (hạn 8 giờ làm việc).
            Gửi phiếu ở popup PO (nút Hủy / Thay mã / Sửa SL).
          </span>
        </div>
        <BangYeuCau xem={xem} />
      </Card>
    </div>
  );
}
