import { useState } from "react";
import { usePushNotifications } from "../hooks/usePushNotifications";

// 2026-11-30: the bao "thong bao day tren may nay da ngung" - hien khi hook tu kiem khoa thay dang ky
// tren may khong con dung (he thong doi khoa VAPID ma may khong tu dang ky lai duoc, hoac quyen thong
// bao bi thu hoi / chan). Gan 1 lan o khung app sau dang nhap -> viec kiem khoa chay ngay khi mo app.
// v0.183 (dot 7): kieu the demo (.the-noi, gd/bo-sung.css), nam tren thanh viec.
// "Để sau" chi an trong phien hien tai (sessionStorage), mo app lan sau van nhac.
const AN = "push_bat_lai_an";

export function BatLaiThongBao() {
  const push = usePushNotifications();
  const [an, setAn] = useState(() => {
    try {
      return sessionStorage.getItem(AN) === "1";
    } catch {
      return false;
    }
  });
  const [loi, setLoi] = useState("");
  if (!push.supported || !push.checked || !push.canBatLai || push.subscribed || an) return null;

  const deSau = () => {
    try {
      sessionStorage.setItem(AN, "1");
    } catch {
      /* bo qua */
    }
    setAn(true);
  };
  const batLai = () =>
    push
      .subscribe()
      .then(() => setLoi(""))
      .catch((e) => setLoi(e instanceof Error ? e.message : String(e)));

  return (
    <div className="gd-p the-noi" role="alertdialog" aria-live="polite" aria-label="Thông báo đẩy đã ngừng">
      <div className="tn-ic" aria-hidden>🔔</div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="tn-td">Thông báo trên máy này đã ngừng</div>
        <div className="muted">
          {push.biChan
            ? "Trình duyệt đang chặn thông báo của app. Bấm biểu tượng ổ khoá cạnh địa chỉ trang → Thông báo → Cho phép, rồi bấm Bật lại."
            : "Khoá bảo mật thông báo của hệ thống đã thay đổi, máy này cần bật lại để tiếp tục nhận thông báo khi có việc mới."}
        </div>
        {loi && <div className="note red">{loi}</div>}
        <div className="tn-nut">
          <button type="button" className="btn sm" onClick={deSau}>Để sau</button>
          <button type="button" className="btn sm pri" disabled={push.busy} onClick={batLai}>{push.busy ? "Đang bật…" : "Bật lại thông báo"}</button>
        </div>
      </div>
    </div>
  );
}
