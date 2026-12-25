import { lazy, Suspense } from "react";
import { KhungLoi } from "./components/KhungLoi";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "./api/client";
import { AppShell } from "./components/AppShell";
import { QuickViewProvider } from "./components/quickview/QuickView";
import { Spinner } from "./components/ui";
import { NhacGiaiTrinhPopup, MoiBatDay } from "./components/NhacGiaiTrinhPopup";
import { BatLaiThongBao } from "./components/BatLaiThongBao";
const Dashboard = lazy(() => import("./pages/Dashboard"));
// v0.181: Dieu hanh theo demo (ban cu mo qua ?cu=1 trong DieuHanhDemo)
const DieuHanh = lazy(() => import("./pages/DieuHanhDemo"));
const CaCeo = lazy(() => import("./pages/CaCeo"));
const LoiTheoPo = lazy(() => import("./pages/LoiTheoPo"));
const ViecCuaToi = lazy(() => import("./pages/ViecCuaToiDemo")); // v0.181 theo demo (ban cu ?cu=1)
const BangMaLoi = lazy(() => import("./pages/BangMaLoi"));
const EoList = lazy(() => import("./pages/eo/EoList"));
const EoForm = lazy(() => import("./pages/eo/EoForm"));
const KeHoachTuan = lazy(() => import("./pages/KeHoachTuan"));
const AmisImport = lazy(() => import("./pages/amis/AmisImport"));
const DonHang = lazy(() => import("./pages/DonHang"));
const LkDaDat = lazy(() => import("./pages/LkDaDat"));
const ViPham = lazy(() => import("./pages/ViPham"));
const Users = lazy(() => import("./pages/admin/Users"));
const Roles = lazy(() => import("./pages/admin/Roles"));
const DanhMuc = lazy(() => import("./pages/admin/DanhMuc"));
const SysConfig = lazy(() => import("./pages/admin/SysConfig"));
const YeuCau = lazy(() => import("./pages/YeuCau"));
const EoChiTiet = lazy(() => import("./pages/eo/EoChiTiet"));
const SoGiaiTrinh = lazy(() => import("./pages/SoGiaiTrinh"));
import Pending from "./pages/Pending";
import { laMau } from "./gd/mau/mau";
import { datTenHienThi } from "./lib/format";
import { datKho } from "./lib/kho";
import { datLoaiHinh } from "./lib/loaiHinh";

/** Duong dan cu -> man moi, giu query string (link da gui / danh dau / Viec can xu ly cu khong chet). */
function ChuyenHuong({ to, them }: { to: string; them?: string }) {
  const { search } = useLocation();
  const qs = [search.replace(/^\?/, ""), them].filter(Boolean).join("&");
  return <Navigate to={qs ? `${to}?${qs}` : to} replace />;
}

/** v0.207: duong dan la 1 ma dong (vd /EOI-9141 - link he khac / file push gui ra) -> mo PO cua dong + tam chi tiet dong; khong ra -> ve Tong quan. */
function MoTheoMa() {
  const { pathname } = useLocation();
  const ma = /^\/(EOI-\d+)\/?$/i.exec(decodeURIComponent(pathname))?.[1] ?? "";
  const q = useQuery({ queryKey: ["dong-po", ma], queryFn: () => api.get<{ item_id: number; eo_id: number }>(`/xem/dong-po?ma=${encodeURIComponent(ma)}`), enabled: !!ma, retry: false });
  if (!ma || q.isError) return <Navigate to="/" replace />;
  if (!q.data) return <div className="p-8 flex justify-center"><Spinner /></div>;
  return <Navigate to={`/eo/${q.data.eo_id}?dong=${q.data.item_id}`} replace />;
}

interface Me { email: string; ho_ten: string; vai_tro: string | null; trang_thai_duyet: string; }

export default function App() {
  const location = useLocation();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<Me>("/users/me") });
  // ten hien thi (uu tien ten ETX) cho moi Gmail - lib/format ten(); nap truoc khi ve man de khong nhay Gmail -> ten
  const daDuyet = me.data?.trang_thai_duyet === "Da duyet";
  const tenQ = useQuery({ queryKey: ["users-ten"], queryFn: () => api.get<Record<string, string>>("/users/ten"), enabled: daDuyet, staleTime: 5 * 60_000 });
  if (tenQ.data) datTenHienThi(tenQ.data);
  // ten kho rut gon theo ma kho (lib/kho)
  const khoQ = useQuery({ queryKey: ["dm-kho"], queryFn: () => api.get<any[]>("/danh-muc/kho"), enabled: daDuyet, staleTime: 5 * 60_000 });
  if (khoQ.data) datKho(khoQ.data);
  // y nghia loai hinh EO = loai hinh cap 2 (lib/loaiHinh)
  const lhQ = useQuery({ queryKey: ["dm-loaihinh"], queryFn: () => api.get<any[]>("/danh-muc/loai-hinh"), enabled: daDuyet, staleTime: 5 * 60_000 });
  if (lhQ.data) datLoaiHinh(lhQ.data);

  if (me.isLoading || (daDuyet && tenQ.isLoading)) return <Spinner text="Đang tải hệ thống…" />;
  if (me.data && me.data.trang_thai_duyet !== "Da duyet") return <Pending me={me.data} />;

  return (
    <QuickViewProvider>
    <AppShell>
      {/* v0.097: moi man tai code rieng khi mo (React.lazy) - lan mo dau khong phai tai code cua moi man */}
      <KhungLoi key={location.pathname}>
      <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        {/* v0.133: Dieu hanh tach lai thanh menu phu rieng (cap 2 = tab ?tab=) */}
        <Route path="/dieu-hanh" element={<DieuHanh />} />
        <Route path="/ca-ceo" element={<CaCeo />} />
        <Route path="/loi-po" element={<LoiTheoPo />} />
        <Route path="/viec-cua-toi" element={<ViecCuaToi />} />
        <Route path="/ma-loi" element={<BangMaLoi />} />
        <Route path="/eo" element={<EoList />} />
        <Route path="/eo/new" element={<EoForm key="create" mode="create" />} />
        {/* chi tiet EO = popup tren man Quan ly EO; /approvals -> chip "Cho toi duyet" (v0.051) */}
        {/* v0.174 (giai doan 2): chi tiet PO = trang rieng + thanh viec ghim day (truoc: popup tren man Quan ly EO) */}
        <Route path="/eo/:id" element={<EoChiTiet />} />
        <Route path="/eo/:id/edit" element={<EoForm key="edit" mode="edit" />} />
        <Route path="/approvals" element={<ChuyenHuong to="/eo" them="chip=cho_toi_duyet" />} />
        {/* Quan ly don hang (v0.050) gop Theo doi / So don hang / Canh bao CEO / Ke hoach / 3 bao cao - duong dan cu chuyen huong */}
        <Route path="/don-hang" element={<DonHang />} />
        <Route path="/lk-da-dat" element={<LkDaDat />} />
        <Route path="/don-hang/ke-hoach-tuan" element={<KeHoachTuan />} />
        <Route path="/theo-doi" element={<ChuyenHuong to="/don-hang" />} />
        <Route path="/so-don-hang" element={<ChuyenHuong to="/don-hang" />} />
        <Route path="/reports/tien-do-don-hang" element={<ChuyenHuong to="/don-hang" />} />
        <Route path="/canh-bao-ceo" element={<ChuyenHuong to="/ca-ceo" />} />
        <Route path="/plans" element={<ChuyenHuong to="/don-hang" them="nhom=VE_TUAN" />} />
        <Route path="/plans/tuan" element={<ChuyenHuong to="/don-hang/ke-hoach-tuan" />} />
        <Route path="/reports/giai-doan" element={<ChuyenHuong to="/don-hang" them="tab=bao-cao&bc=giai-doan" />} />
        <Route path="/reports/tien-do-tuan" element={<ChuyenHuong to="/don-hang" them="tab=bao-cao&bc=tien-do-tuan" />} />
        <Route path="/reports/luy-ke-nam" element={<ChuyenHuong to="/don-hang" them="tab=bao-cao&bc=luy-ke-nam" />} />
        <Route path="/vi-pham" element={<ViPham />} />
        {/* v0.174 phieu yeu cau thay doi don (huy / doi ma / giam SL) */}
        <Route path="/yeu-cau" element={<YeuCau />} />
        {/* v0.175 so giai trinh */}
        <Route path="/so-giai-trinh" element={<SoGiaiTrinh />} />
        <Route path="/amis" element={<AmisImport />} />
        <Route path="/reports/amis-khong-eo" element={<ChuyenHuong to="/amis" them="tab=chua-khop" />} />
        <Route path="/admin/users" element={<Users />} />
        <Route path="/admin/roles" element={<Roles />} />
        <Route path="/admin/danh-muc" element={<DanhMuc />} />
        <Route path="/admin/cau-hinh" element={<SysConfig />} />
        <Route path="/admin/xem-cho-duyet" element={<Pending me={{ email: me.data?.email ?? "", trang_thai_duyet: "Cho duyet" }} />} />
        <Route path="*" element={<MoTheoMa />} />
      </Routes>
      </Suspense>
      </KhungLoi>
      {/* v0.105: popup nhac giai trinh khi mo app */}
      {/* che do du lieu mau (so anh voi demo): khong hien popup nhac / moi bat thong bao */}
      {!laMau() && <><NhacGiaiTrinhPopup /><MoiBatDay /><BatLaiThongBao /></>}
    </AppShell>
    </QuickViewProvider>
  );
}
