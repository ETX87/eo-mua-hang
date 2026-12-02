import { Link } from "react-router-dom";

const MATRIX: { hanh_dong: string; q: Record<string, string> }[] = [
  { hanh_dong: "Xem mọi EO / báo cáo / lịch sử", q: { Admin: "✔", "KH cung ứng": "✔", "Kế toán": "✔", Kho: "✔", "Theo dõi tiến độ": "✔", View: "✔" } },
  { hanh_dong: "Tạo EO, sửa nháp, gửi trình, hủy trước ban hành", q: { Admin: "✔", "KH cung ứng": "✔", "Kế toán": "–", Kho: "✔*", "Theo dõi tiến độ": "–", View: "–" } },
  { hanh_dong: "Thẩm định (đồng ý / từ chối / yêu cầu cập nhật)", q: { Admin: "✔", "KH cung ứng": "theo giao", "Kế toán": "–", Kho: "theo giao", "Theo dõi tiến độ": "theo giao", View: "–" } },
  { hanh_dong: "Duyệt mua / ban hành", q: { Admin: "✔", "KH cung ứng": "theo giao", "Kế toán": "–", Kho: "theo giao", "Theo dõi tiến độ": "theo giao", View: "–" } },
  { hanh_dong: "Sửa số lượng dòng sau ban hành (có lý do)", q: { Admin: "✔", "KH cung ứng": "✔", "Kế toán": "–", Kho: "–", "Theo dõi tiến độ": "–", View: "–" } },
  { hanh_dong: "Cập nhật kế hoạch hàng về", q: { Admin: "✔", "KH cung ứng": "✔", "Kế toán": "–", Kho: "✔", "Theo dõi tiến độ": "✔", View: "–" } },
  { hanh_dong: "Duyệt dòng thêm sau ban hành", q: { Admin: "✔", "KH cung ứng": "người duyệt mua", "Kế toán": "–", Kho: "người duyệt mua", "Theo dõi tiến độ": "người duyệt mua", View: "–" } },
  { hanh_dong: "Import AMIS", q: { Admin: "✔", "KH cung ứng": "–", "Kế toán": "✔", Kho: "–", "Theo dõi tiến độ": "–", View: "–" } },
  { hanh_dong: "Quản lý danh mục / người dùng / cấu hình", q: { Admin: "✔", "KH cung ứng": "–", "Kế toán": "–", Kho: "–", "Theo dõi tiến độ": "–", View: "–" } },
];
const ROLES = ["Admin", "KH cung ứng", "Kế toán", "Kho", "Theo dõi tiến độ", "View"];

/** v0.182 (dot 6 "giong 100% demo", man "roles"): bang tra cuu quyen theo vai tro kieu demo (✓ xanh / — xam) + ghi chu. Quyen that o backend lib/eoAccess. */
export default function Roles() {
  return (
    <div className="gd-p">
      <div className="tw keep mx" style={{ maxHeight: "none" }}>
        <table className="tbl">
          <thead><tr><th>Quyền</th>{ROLES.map((r) => <th key={r} className="r" style={{ textAlign: "center" }}>{r}</th>)}</tr></thead>
          <tbody>
            {MATRIX.map((row) => (
              <tr key={row.hanh_dong}><td><b style={{ fontWeight: 600 }}>{row.hanh_dong}</b></td>
                {ROLES.map((r) => <td key={r} className="c">{row.q[r] === "✔" ? <span className="y">✓</span> : row.q[r] === "–" ? <span className="no">—</span> : <span className="muted" style={{ fontSize: 12 }}>{row.q[r]}</span>}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="note blue" style={{ marginTop: 12 }}>Quyền thật nằm ở backend (eoAccess.ts); bảng này để tra cứu. "Thẩm định / Duyệt mua" cấp theo từng EO.
        Đổi quyền của một người: gán vai trò ở <Link to="/admin/users" className="lnk" style={{ padding: 0 }}>Cài đặt › Người dùng</Link>.</div>
    </div>
  );
}
