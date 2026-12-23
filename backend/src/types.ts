export interface Env {
  // Ma khoa API "Cua so thong tin" eOffice (popup Giam doc) - lib/cuaSoThongTin.ts. Chua dat -> khong hien popup.
  CUA_SO_KHOA?: string;
  DB: D1Database;
  ASSETS: Fetcher;

  SESSION_SECRET: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_REDIRECT_URI: string;
  FRONTEND_URL: string;
  BOOTSTRAP_ADMIN_EMAIL: string;
  LOCAL_DEV_BYPASS_AUTH?: string;
  // Danh ba "ETX nhan su" (lib/etxNhanSu.ts). Base URL de trong vars, key qua "wrangler secret put".
  ETX_HR_BASE_URL: string;
  ETX_HR_API_KEY: string;
  // Day PO sang app DVBH (lib/dvbhSync.ts). Base URL de trong vars, key do DVBH cap (wrangler secret put
  // DVBH_API_KEY). DVBH = Service Binding toi Worker "dvbh" (thieu binding -> fetch URL, chi dung local).
  DVBH_BASE_URL?: string;
  DVBH_API_KEY?: string;
  DVBH?: Fetcher;
  // App "theo-doi-mua-hang" day luong mail ve POST /api/partner/mail-events (routes/partner.ts).
  THEODOI_MUAHANG_API_KEY?: string;
  /** v0.091: API DOC cho he khac (ca CEO, tong hop / chi tiet loi theo ma) - header X-API-Key; chua dat -> 503 */
  DOC_API_KEY?: string;
  /** v0.206 API NHAN DON tao PO tu he ngoai (routes/nhanPo.ts) - header X-API-Key; chua dat -> 503 */
  TAO_PO_API_KEY?: string;
  TAO_PO_KEY_LINHKIEN?: string; // v0.208 khoa rieng App Dat linh kien (chi nguon "linhkien")
  /** v0.105 Web Push (lib/webPush.ts): public key + subject o vars, private key qua "wrangler secret put VAPID_SERVER_PRIVATE_KEY". */
  VAPID_SUBJECT: string;
  VAPID_SERVER_PUBLIC_KEY: string;
  VAPID_SERVER_PRIVATE_KEY?: string;
  /** v0.116 Cong nhiem vu eOffice (lib/congNhiemVu.ts) - khoa app "mua-hang", "wrangler secret put TASK_FEED_KEY"; thieu -> khong gui, khong loi. */
  TASK_FEED_KEY?: string;
  /** v0.212 API phieu nhap cua App 3T Ton Kho (lib/amisNguon.ts): base o vars, khoa "wrangler secret put KHO_API_KEY". */
  KHO_API_BASE_URL?: string;
  KHO_API_KEY?: string;
}

export type VaiTro = "Admin" | "KH cung ung" | "Ke toan" | "Kho" | "Theo doi tien do" | "View";

export interface AppUser {
  email: string;
  ho_ten: string;
  vai_tro: VaiTro | null;
  la_nv_dat_hang: number;
  la_nv_kho: number;
  la_ke_toan: number;
  la_theo_doi_td: number;
  la_view: number;
  khu_vuc_kho: string | null;
  trang_thai_duyet: "Cho duyet" | "Da duyet" | "Tu choi";
  active: number;
  ma_nhan_su: string | null;
  chuc_danh: string | null;
}

// Bien Hono context dung xuyen suot middleware/route
export type AppVariables = {
  requestId: string;
  email: string;
  user: AppUser;
};
