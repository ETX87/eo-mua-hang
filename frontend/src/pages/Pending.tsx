import { api } from "../api/client";

/** Man cho duyet tai khoan - v0.179 DUNG man "pending" cua demo (the giua man: logo, tieu de, loi nhan, Dang xuat). Admin xem truoc o Cai dat. */
export default function Pending({ me }: { me: { email: string; trang_thai_duyet: string } }) {
  const rejected = me.trang_thai_duyet === "Tu choi";
  return (
    <div className="gd-p">
      <div className="card" style={{ maxWidth: 520, margin: "40px auto", textAlign: "center", padding: 36 }}>
        <img src="/icon-192.png" alt="EO Mua hàng 3T" style={{ width: 72, height: 72, borderRadius: 18 }} />
        <h2 style={{ margin: "16px 0 6px" }}>{rejected ? "Tài khoản bị từ chối" : "Tài khoản đang chờ duyệt"}</h2>
        <div className="muted">{rejected ? "Liên hệ quản trị viên nếu cần hỗ trợ." : "Bạn đã đăng nhập bằng Google. Admin sẽ duyệt và gán vai trò — bạn nhận thông báo khi được duyệt."}</div>
        <button className="btn" style={{ marginTop: 18 }} onClick={() => api.post("/auth/logout").then(() => (location.href = "/"))}>Đăng xuất</button>
      </div>
    </div>
  );
}
