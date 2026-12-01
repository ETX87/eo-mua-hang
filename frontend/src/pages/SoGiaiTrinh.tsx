import { PageHeader, Card } from "../components/ui";
import { BangSoGiaiTrinh } from "../components/SoGiaiTrinh";

/** v0.175 /so-giai-trinh — Loi theo PO › Xu ly › So giai trinh: moi dong 1 lan giai trinh, bam de mo (noi dung, anh, loi / PO da dong). */
export default function SoGiaiTrinh() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <PageHeader title="Sổ giải trình" />
      <Card>
        <div className="muted" style={{ fontSize: 12.5, marginBottom: 12 }}>
          Mỗi dòng là 1 lần giải trình (giải trình cả PO / nhiều lỗi / nhiều dòng tính 1 lần), chỉ lỗi từ mốc tính lỗi 20/11/2026, không gồm hệ thống tự đóng.
          Bấm 1 dòng để xem đủ nội dung, ảnh bằng chứng và các lỗi / PO đã được đóng.
        </div>
        <BangSoGiaiTrinh />
      </Card>
    </div>
  );
}
