import { BangSoGiaiTrinh } from "../components/SoGiaiTrinh";
import { useThanhTren } from "../gd/ThanhTren";

/** /so-giai-trinh — Loi theo PO › Xu ly › So giai trinh (v0.180 theo demo): 4 o so + bang, moi dong 1 lan giai trinh, bam de mo. */
export default function SoGiaiTrinh() {
  useThanhTren({ phu: "mỗi dòng = 1 lần giải trình, bấm để mở" }, []);
  return <div className="gd-p"><BangSoGiaiTrinh /></div>;
}
