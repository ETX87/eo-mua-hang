import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import EoQuickView from "../../components/quickview/EoQuickView";

/**
 * v0.174 (giai doan 2 chuyen giao dien, chu he thong 01/12/2026 "Lam giai doan 2"): CHI TIET PO LA TRANG /eo/:id - noi dung giu nguyen popup PO cu
 * (EoQuickView: luong tien trinh, tab Linh kien / Hang ve / Loi / Yeu cau thay doi / Tai lieu, nhat ky) + THANH VIEC GHIM DAY (viec gap nhat cua ban,
 * thao tac phu vao ⋯). Moi cho mo PO (qv.openEo, EoLink, link thong bao / App Nhiem vu) chuyen den trang nay; loc loi truyen qua location.state.
 * Quay lai = lui lich su (giu bo loc danh sach tren URL); vao thang link -> ve /eo.
 */
export default function EoChiTiet() {
  const { id } = useParams();
  const nav = useNavigate();
  const loc = useLocation();
  const st = (loc.state ?? {}) as { loi?: boolean | number[]; moTa?: string };
  if (!Number(id)) return <Navigate to="/eo" replace />;
  const ve = () => ((window.history.state?.idx ?? 0) > 0 ? nav(-1) : nav("/eo"));
  return (
    <div className="eo-trang co-thanh-viec">
      <div className="qv-panel trang">
        <EoQuickView key={id} id={Number(id)} locLoi={st.loi} moTaLoc={st.moTa} onClose={ve} onCloseAll={ve} coTruoc={false} trang />
      </div>
    </div>
  );
}
