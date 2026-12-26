# CLAUDE-full.md — hệ EO Mua hàng (bản CHI TIẾT ĐẦY ĐỦ)

> Bản rút gọn (luật chính, < 10 KB, app chủ trên đám mây đọc) nằm ở [`CLAUDE.md`](CLAUDE.md). File này KHÔNG tự nạp vào phiên — mở khi cần chi tiết.
> Từ 24/11/2026 mọi tính năng / quyết định mới ghi chi tiết TẠI ĐÂY; CLAUDE.md chỉ giữ luật chung.

Ứng dụng web nội bộ quản lý **EO mua hàng** (yêu cầu mua linh kiện) của 3T: tạo EO → thẩm định →
duyệt cuối → ban hành → theo dõi kế hoạch hàng về → đối chiếu với AMIS (MISA) → 4 báo cáo.
Thay cho hệ no-code trên Google Sheets. Chuỗi tài liệu thiết kế ở thư mục cha
(`../TARGET_ARCHITECTURE.md`, `../TARGET_DATABASE.md`, `../WORKFLOW_SPEC.md`, `../PERMISSION_SPEC.md`,
`../REPORT_SPEC.md`, `../MIGRATION_PLAN.md`, `../CHOT_OPEN_QUESTIONS.md`, `../REPORT_LOGIC_EXTRACT.md`).

## Stack

Cloudflare Workers (Hono) phục vụ cả API lẫn frontend tĩnh từ 1 Worker · D1 (SQLite) · React + Vite +
Tailwind. Google OAuth tự cài trong Worker, session JWT cookie. **Không R2.** Từ v0.105 có **1 cron mỗi giờ** (`scheduled()` ở `index.ts` → `danhGiaQuyTac`); phần còn lại vẫn chạy sau request API. Quy ước kỹ
thuật giống `../linh-kien-app` (đọc `CLAUDE.md` repo đó nếu cần đối chiếu).

## Commands

```bash
npm install
npm run dev:worker        # wrangler dev backend, port 8790  (.dev.vars: đặt LOCAL_DEV_BYPASS_AUTH=true)
npm run dev:frontend      # vite, port 5176, proxy /api -> 8790
npm run build             # tsc + vite build (frontend)
npm run typecheck         # backend + frontend
npm run db:migrate:local  # áp migrations/ vào .wrangler/state (an toàn)
npm run db:migrate:remote # áp vào D1 THẬT (chỉ sau khi điền database_id trong wrangler.jsonc)
npm run deploy            # build + wrangler deploy
```

`.dev.vars` (copy từ `.dev.vars.example`) — local đặt `LOCAL_DEV_BYPASS_AUTH=true` để bỏ OAuth,
đăng nhập như `BOOTSTRAP_ADMIN_EMAIL`.

## wrangler.jsonc

- `assets.run_worker_first: ["/api/*"]` **load-bearing** — không xóa.
- Worker `muahang` (https://muahang.dichvu3t.workers.dev), D1 `eo-mua-hang-db` — `database_id` đã điền (production thật).
- Secrets (`wrangler secret put`): `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`, `ETX_HR_API_KEY`, `DVBH_API_KEY`, `DOC_API_KEY` (API đọc v0.091, chưa đặt), `TAO_PO_API_KEY` (API nhận đơn tạo PO v0.206), `TAO_PO_KEY_LINHKIEN` (khoá riêng app linh kiện cho cùng API, chỉ nguồn `linhkien`, v0.208), — bản gốc 2 khoá TAO_PO_* nằm trong kho Google `etx87-khoa` (`muahang__TAO_PO_API_KEY`, `muahang__TAO_PO_KEY_LINHKIEN`; đặt / đổi bằng `dat-khoa`, kho trước Cloudflare sau),
  `THEODOI_MUAHANG_API_KEY` (chưa đặt — khi app theo-doi-mua-hang sẵn sàng), `TASK_FEED_KEY` (v0.116 Cổng nhiệm vụ eOffice, mã app `mua-hang`;
  khoá ở skill `qlbh3t-cf-integrations` Phần 4 — nạp bằng pipe, không in).
- **Cổng nhiệm vụ (v0.116)** `lib/congNhiemVu.ts` + `routes/congNhiemVu.ts` + FE `pages/eo/NutCongNhiemVu.tsx`: ảnh chụp đủ PO chờ duyệt (cùng điều kiện
  `approvals /count`) → `taskFeedNhan` `toanBo:true`. Gọi từ middleware `/api/*` (version eo/users đổi + hash hàng chờ đổi), cron mỗi giờ (force), nút Đơn PO.
  Đổi điều kiện "chờ duyệt" ở `approvals.ts` thì sửa cả `gomViecChoDuyet`. Đăng nhập nhận `?next=/đường-dẫn` (cookie 10 phút) để link từ App Nhiệm vụ mở đúng PO.
- Service Binding `DVBH` → Worker `dvbh` (app DVBH, repo `../../cloudflare smarttrade base`).
- Bump `frontend/src/version.ts` (`+0.001`, sửa tay chuỗi) trước mỗi deploy.

## Cấu trúc

```
migrations/                  0001 schema · 0002 don_gia · 0003 report_cache · 0004 google_drive_oauth
                             · 0005 notifications · 0006 etx_nhan_su · 0007 thay mã + kế hoạch tuần
                             · 0008 hủy / đồng bộ lại AMIS · 0009 khóa chống trùng AMIS
                             · 0010 đồng bộ PO sang DVBH · 0011 xóa mềm file đính kèm
                             · 0012 theo dõi linh kiện đặt (lỗi / giải trình / push / mail) · 0013 mốc bỏ qua đơn cũ
                             · 0014 từ chối dòng sau BH · 0015 chỉ mục hiệu năng · 0016 vi phạm (nhắc nhở, giải trình PO) · 0017 R1 48h · 0018 kết thúc sớm · 0019 khoá tính báo cáo · 0020 chuẩn hoá đối tác/lý do + Gmail phụ + R1 24h · 0021 cache theo dòng · 0022 ghi lỗi dựng cache · 0023 nhắc đối tác không qua mail · 0024 lý do hết hàng · 0025 nhắc hết hạn + push · 0026 chờ NCC báo ngày + bỏ vi phạm cũ
backend/src/
  index.ts                   Hono app, mount router, middleware chain
  middleware/                session (OAuth/JWT), guards (loadUser/requireApproved/requireWrite/requireAdmin)
  lib/                       eoAccess (quyền hành động), amisMatch (khớp AMIS↔EO), reportCache + dataVersions,
                             audit (event_log), notify, googleDrive + secretBox, etxNhanSu, week, vnTime, jwt
  routes/                    auth, users, eo, approvals, plans, amis, reports (4 BC), dashboard, dieuHanh, danhMuc
                             (+ Google Drive OAuth), notifications, etxNhanSu
frontend/src/
  components/                AppShell (sidebar + topbar), DataTable (phân trang 10 dòng), ui
  lib/nav.ts                 menu sidebar  ↔ quyền ở backend lib/eoAccess.ts (đồng bộ tay)
  pages/                     Dashboard (Tổng quan), eo/ (EoList = Quản lý EO, EoForm, eoActions), DonHang (Quản lý đơn hàng)
                             + donhang/, theodoi/ (modal dùng chung), KeHoachTuan, amis/, reports/ (nhúng làm tab), admin/
scripts/                     migrate.mjs (xlsx → SQL), import_amis_history.mjs, seed_demo.mjs
../huong-dan/                tài liệu hướng dẫn .docx + _build/ (script dựng tài liệu + chụp ảnh)
```

## Luồng duyệt — chú ý khi sửa `routes/approvals.ts`

- Mỗi action trên phiếu **"giữ chỗ" bằng 1 UPDATE có điều kiện** (`WHERE status='PENDING'` + submission còn mở)
  trước mọi ghi khác; `meta.changes = 0` → 409. Đây là chốt chống bấm đúp (duyệt cuối bấm 2 lần từng có thể
  cấp 2 mã 3TDO). Batch lỗi → trả phiếu về PENDING.
- Mở phiếu FINAL / chuyển `WAITING_FINAL_APPROVAL` kiểm tra "hết phiếu REVIEW PENDING" **trong SQL** của batch,
  không tính trong JS — 2 reviewer cuối duyệt cùng lúc vẫn ra đúng 1 phiếu FINAL.
- Sửa dòng (`PATCH /eo/items/:id`) chỉ khi EO `DRAFT` hoặc `ISSUED`. Người tạo sửa EO đang `IN_REVIEW`/`WAITING_FINAL_APPROVAL`
  qua `POST /eo/:id/recall`: đóng submission (UPDATE có điều kiện, chặn duyệt muộn) → phiếu PENDING `WITHDRAWN` → EO `DRAFT`.
- Ban hành / thêm dòng sau ban hành / Admin hủy EO đã ban hành / thay mã LK → `recomputeMatch([approval_code])`.

## Kế hoạch hàng về, thay mã, đính kèm

- `item_plan.loai`: `NGAY` (ngày về cụ thể) | `TUAN` (đơn KH tháng KRF, màn `/plans/tuan`; `planned_date` = Thứ Bảy
  của tuần, `tuan` = `Yyy-Wnn`). Tổng 2 loại ≤ `current_qty`. Ghi hàng loạt/import Excel qua `POST /plans/bulk`
  (dry_run xem trước, tất cả-hoặc-không, `thay_the` = xóa mềm KH cùng loại của các dòng trong file rồi ghi lại;
  danh sách id truyền qua `json_each(?)` — không bind từng biến vì D1 giới hạn 100 biến/statement).
  File mẫu/đọc Excel ở FE `lib/planExcel.ts` + `lib/excel.ts` (đọc bằng `xlsx` phía trình duyệt, gửi JSON).
- Thay mã tương đương (`POST /eo/items/:id/replace-part`, EO ISSUED): `part_code` = mã đang dùng,
  `part_code_goc` = mã đã duyệt ban đầu; AMIS khớp theo **cả 2 mã** (`lib/amisMatch.ts`).
- Đính kèm (`POST /eo/:id/files`, Google Drive): Excel/ảnh/PDF/Word ≤ 20MB, ghi `UPLOAD_FILE` vào event_log.
  Form Tạo/Sửa EO upload sau khi lưu, trước khi gửi trình. Xóa (`DELETE /eo/:id/files/:fileId`) = xóa mềm
  (`deleted_at`, file vẫn trên Drive), ghi `DELETE_FILE`; trước ban hành: người quản lý EO / người tải lên, sau: chỉ Admin.

## Sửa dữ liệu AMIS (kế toán)

`amis_receipt` không xóa — dòng sai được **đánh dấu hủy** (`voided_at`, `void_reason`); dòng hủy luôn
`UNMATCHED` và `amisMatch` bỏ qua, nên mọi truy vấn lọc `MATCHED_EO` / `CODE_ONLY_NO_LINE` tự loại. Truy vấn
AMIS **không** lọc match_status phải thêm `voided_at IS NULL`. 3 cách (Kế toán/Admin, bắt buộc lý do):
`POST /amis/import` `mode=SYNC` (đồng bộ lại kỳ: dòng sống trong kỳ ngày CT + phạm vi kho mà không còn trong
file → hủy; có `dry_run`), `POST /amis/batches/:id/void` (hủy dòng do lô đó thêm), `POST /amis/receipts/:id/void|restore`.
Import lại đúng chứng từ đã hủy → tự khôi phục.

**Chống trùng AMIS** (MISA không có ID dòng; kế toán tải lại file chồng lấn kỳ cũ): `amis_receipt.khoa_trung`
(UNIQUE) = `SỐ_CT|Tên kho|MÃ_HÀNG|SL nhập|Ngày CT ISO|MÃ_PHÊ_DUYỆT` (in hoa a-z, + `#n` cho dòng giống hệt thứ n
trong cùng file). Hàm `khoaTrung()` ở `routes/amis.ts` phải khớp biểu thức SQL ở `migrations/0009`. FE đọc
Excel với `dateNF: "yyyy-mm-dd"` — mặc định SheetJS ra `m/d/yy` (trước 0009 đã lưu nguyên chuỗi đó vào doc_date).
`natural_key` (sha256) chỉ còn để tương thích, không dùng so trùng.

## Đồng bộ PO sang app DVBH

`lib/dvbhSync.ts`: mỗi dòng `eo_item` = 1 PO (payload = báo cáo 0.1 `computeTienDo01` + kế hoạch hàng về + phiếu nhập
AMIS + ID CRM/ID đặt hàng/link EO) đẩy sang DVBH `POST /api/partner/sync/po-dat-hang` (X-API-Key = `DVBH_API_KEY`,
key nằm ở bảng `partner_api_keys` bên DVBH, tên đối tác `muahang`). **Không cron:** middleware `index.ts` gọi
`maybeSyncDvbh` (waitUntil) sau mọi request `/api/*`; chỉ chạy khi version `eo/amis/settings` hoặc ngày VN đổi,
cách lần trước ≥ 2 phút (20s trước 2026-11-06), có khóa `running_until`; chỉ gửi dòng có hash khác lần gửi thành công (`dvbh_sync_item`).
Khóa dòng `id_dat_lk` = `legacy_id` (LK-…) hoặc `EOI-<eo_item.id>`. Admin: Cấu hình hệ thống › "Đồng bộ PO sang
app DVBH" (gửi ngay / đồng bộ toàn bộ). DVBH dùng song song với Google Sheet cũ (~1 tháng). Thêm field vào
payload = DVBH nhận nguyên JSON (`po_dat_hang_eo.payload`), map ở `frontend/src/lib/poDatHangEo.ts` bên đó.

## Theo dõi linh kiện đặt (kiểm soát ngày dự kiến)

Quy tắc R1/R3/R4, giải trình (Ai + Lỗi gì + ảnh), cấp CEO, form push chuẩn, API mail: **`../THEO_DOI_LINH_KIEN_DAT.md`**.
`lib/theoDoi.ts`: `layDongTheoDoi` (dựa trên báo cáo 0.1 + item_plan + event_log + tl_loi; phần đọc DB **cache** `tl:goc-theo-doi`
theo version eo/amis/settings/theo_doi — phần theo giờ hiện tại (trễ 24h, quá ngày DK, hạn cập nhật lại, cấp CEO) tính mỗi lần gọi), `danhGiaQuyTac` (ghi lỗi
idempotent, chạy sau request API tối đa 10 phút/lần — đọc `tl_state` trước, không ghi khóa mỗi request).
`/api/partner/*` (`routes/partner.ts`) mount TRƯỚC session middleware. `POST /partner/mail-events` ghi **theo lô** (INSERT … SELECT
json_each, tra mã LK- 1 lần) — không lặp truy vấn theo dòng: D1 giới hạn 1.000 truy vấn / request (1 thư KRF có thể 100+ dòng).
Payload > 20.000 ký tự → bỏ (không cắt chuỗi JSON). Đọc mail theo EO (`xemNhanh`) gom 1 thư = 1 dòng trong SQL (`item_ids`), dùng UNION
thay OR. Giải trình (`POST /theo-doi/giai-trinh`, `cung_loai` mặc định true) đóng MỌI lỗi cùng quy tắc đang chờ của dòng — R3 ghi mỗi
thứ 2/4 chỉ cần giải trình 1 lần; FE hiện 1 dòng "× n lần". R3 dùng mail `tl_mail` đã đồng bộ qua hộp thư theo dõi, khớp mã push hoặc dòng, và `tl_lien_he` trong kỳ (sau ngày kiểm tra trước đến hết thứ 2/4). `danhGiaQuyTac` tự xoá lỗi R3 đang chờ nếu mail hoặc liên hệ về muộn đúng kỳ (event `XOA_LOI_THEO_DOI`). Tạo đợt / tải Excel / mở bản nháp chưa tính. Domain version `theo_doi` (DVBH tag có).
**Tạo mail nhắc**: một đợt và một Excel cho toàn bộ lựa chọn, hiển thị To/CC từng đối tác trong popup. Lưu theo tài khoản và đối tác bằng `localStorage`, mặc định To từ `tl_mail.den`, luôn CC `theodoimuahang@gmail.com`. Xác nhận tạo `.eml` có sẵn file đính kèm để mở Outlook. Tự mở tùy cài đặt trình duyệt và ứng dụng mặc định của Windows. Người dùng tự bấm gửi. Luồng xác nhận và cấu hình được mô tả trong `../THEO_DOI_LINH_KIEN_DAT.md` mục 2.

### Bàn giao Tạo mail nhắc (18/11/2026)

- **v0.088: TẠM TẮT nút "Tạo mail nhắc"** theo yêu cầu chủ hệ thống (ẩn ở Đơn hàng, popup PO, popup LK qua cờ `BAT_TAO_MAIL_NHAC = false` trong `frontend/src/pages/theodoi/shared.tsx`). Người dùng tự gửi mail thủ công. Phân tích hướng mở lại ở `nhat_ky_lam_viec.md` mục v0.088. Các ghi chú dưới đây là trạng thái code khi tắt.

- **Chưa đạt yêu cầu mở Outlook từ một cú bấm.** Ở Đơn hàng, nút **Tạo mail nhắc** tạo đợt và mở popup để sửa To/CC theo từng đối tác. Nút **Xác nhận và mở Outlook** hiện chỉ lưu To/CC theo tài khoản và đối tác trong `localStorage`, sau đó tạo và tải bản nháp `.eml` bằng liên kết download. Mã dùng chung nằm trong `frontend/src/pages/theodoi/shared.tsx` (`PushKetQua`).
- **Kết quả kiểm thử:** Bấm trực tiếp trên Chrome với Worker và D1 cục bộ. Chọn hai dòng, xác nhận, Chrome tải một `.eml` có đúng To/CC và một Excel chứa đủ hai dòng. Outlook không tự mở trong lần thử. Mở tệp thử thủ công bằng **Open with → Outlook (classic)** thì hiện cửa sổ soạn thư có nút Send, đúng To/CC, tiêu đề, nội dung và tệp đính kèm. Chưa triển khai production, chưa gửi thư thật.
- **Yêu cầu cần triển khai tiếp:** Sau khi sửa To/CC và bấm xác nhận trên web, Outlook mở ngay cửa sổ soạn thư có To/CC, tiêu đề, nội dung và một Excel đính kèm, không cần người dùng tìm hoặc mở tệp tải xuống. Người dùng tự bấm Gửi. Kiểm thử từ nút trên web đến cửa sổ soạn thư Outlook thực tế. Mở thủ công tệp `.eml` chưa đạt tiêu chí này.
- **Xác nhận đã nhắc:** Luôn CC `theodoimuahang@gmail.com`. Đợt vẫn **Chưa gửi** khi tạo bản nháp hoặc mở Outlook. Luồng hộp thư theo dõi xác nhận khi mail đồng bộ qua `POST /api/partner/mail-events` khớp mã nhắc hoặc dòng. Đã thử thành công với dữ liệu mail mô phỏng gửi vào API cục bộ. Kiểm thử Outlook có thể dừng ở cửa sổ soạn thư.

**Ngày KRF từ mail** (v0.047, `lib/krfGoiY.ts`): app `theodoimuahang` (`../../thu ky mua hang`, Worker cùng tên) đọc mail
theodoimuahang@gmail.com theo **mã 3TDO + mã LK** (không dùng mẫu MH-PUSH / EO-PUSH cũ) và đẩy `tl_mail` mỗi dòng 1 bản ghi, `payload.dong` =
{ngay_can, dap_ung, ngay_dap_ung, note, ton_kho…} (cột "KRF đáp ứng" của file/bảng KRF trả lời). `GET /theo-doi/goi-y-krf` = dòng đang
mở có ngày KRF (mail NHAN mới nhất) khác ngày NM cam kết; `POST /theo-doi/ap-dung-krf` = người dùng chọn rồi áp dụng.
Cách áp dụng: 0 đợt → thêm đợt (NM = DK = ngày KRF, SL = còn thiếu); 1 đợt ngày → sửa NM, DK theo NM khi DK trống /
bằng NM cũ / sớm hơn ngày KRF; nhiều đợt / kế hoạch tuần → sửa tay. Ghi `ADD_PLAN`/`UPDATE_PLAN` metadata `nguon='mail_krf'`.
**Tự động (v0.048, yêu cầu người dùng 2026-10-30):** `POST /api/partner/mail-events` nhận thư KRF (NHAN) có `payload.dong.ngay_dap_ung`
→ `tuDongDienKrf` điền ngay cho dòng **khớp chắc**: mã 3TDO + mã LK trong mail = `approval_code` + `part_code`/`part_code_goc`, EO chỉ có
đúng 1 dòng ACTIVE mang mã LK đó, chưa về đủ, 0/1 đợt ngày. Người ghi `item_plan` = `BOOTSTRAP_ADMIN_EMAIL` (FK users), `event_log.user_email`
= NULL (FE hiện "Hệ thống"), `nguon='mail_krf_tu_dong'`, ghi chú "Tự động theo mail KRF …". Dòng không chắc vẫn ở danh sách gợi ý.
Mail đã nhận TRƯỚC v0.048 không tự chạy lại (tl_mail chống trùng) — dùng nút áp dụng ở danh sách gợi ý.
FE: nút "Ngày KRF từ mail (n)" ở `/don-hang` (`pages/theodoi/KrfGoiY.tsx`), khung "Mail KRF … Điền vào form" trong `NgayHangVeModal`,
lịch sử mail hiện dữ liệu dòng (`DongMail`).
Số đỏ sau tên menu + khung "Việc cần xử lý" ở Tổng quan: `GET /api/viec-can-lam` (`routes/viecCanLam.ts`, ma trận vai trò ở file
trên mục 4); FE dùng queryKey `inbox-count` (nhiều màn đã invalidate key này).

## Nhắc giải trình: cron mỗi giờ + Web Push + popup (v0.105, migration 0025)

Yêu cầu (19/11/2026, làm tương tự app linh kiện): *"Hệ thống tự quét mỗi giờ. Ca quá hạn sẽ báo đích danh người phải giải trình, và nhắc lại khi còn
6 giờ là hết hạn giải trình. đẩy qua thông báo, khi mở sẽ hiện popup nhắc nhở."*
- Cron `0 * * * *` (`wrangler.jsonc` `triggers`) → `danhGiaQuyTac(env)` (vẫn giới hạn 10 phút / lần như khi chạy sau request).
- `nhacSapHetHan` (cuối `danhGiaQuyTac`, `lib/theoDoi.ts`): lỗi `CHO_GIAI_TRINH` (trừ `TAY`) còn ≤ `GIO_NHAC_HET_HAN` = 6 giờ LV tới `congGioLV(han, GIO_TU_DONG)`
  → `tl_loi.nhac_het_han_luc` (1 lần / lỗi) + `tl_nhac_nho` + `notification` (gộp người × EO) + Web Push. Người nhận = `COALESCE(ai_email, eo.created_by)`.
  Lỗi mới cũng đẩy push (`dayPushLoi`, gộp 1 tin / người). Push url `/?nhac_giai_trinh=1` → popup mở lại.
- Web Push = bản sao linh-kien-app: `lib/webPush.ts` (`@block65/webcrypto-web-push`), `routes/push.ts` (`/api/push`), `frontend/public/sw.js`,
  `hooks/usePushNotifications.ts`, bảng `push_subscriptions`. Cặp khoá VAPID RIÊNG của app này: public ở `vars.VAPID_SERVER_PUBLIC_KEY`, private qua
  `wrangler secret put VAPID_SERVER_PRIVATE_KEY` (thiếu → không gửi, không lỗi). Nút "🔔 Bật đẩy / 🔕 Tắt đẩy" ở đầu popup chuông (`NutThongBaoDay`).
- Popup `components/NhacGiaiTrinhPopup.tsx` (mount ở `App.tsx`) ← `GET /api/vi-pham/nhac-cua-toi` (lỗi chờ của tôi — CÙNG điều kiện số "Vi phạm của bạn chờ
  giải trình" ở `viecCanLam`; gộp theo dòng LK, `han`, `con_gio`, `sap_het`). "Để sau" = sessionStorage, khoá = tập dòng + số lỗi + cờ sắp hết.

## Vi phạm & giải trình (v0.055, `/vi-pham`, migration 0016)

`routes/viPham.ts` + FE `pages/ViPham.tsx`: mỗi dòng = 1 lỗi `tl_loi` kèm người vi phạm (`ai_email`, mặc định người đặt), **mức độ**
(CEO = dòng cấp CEO · CAO = cùng loại lặp ≥ 3 lần / chờ ≥ 7 ngày · TB = lặp 2 / chờ ≥ 3 ngày "quá lâu" · THẤP), lần thứ / số lần,
số ngày chờ, giải trình, số lần nhắc. Phạm vi: Admin / KH cung ứng / Theo dõi TD / chỉ xem = tất cả (`xemToanBoTheoDoi`), còn lại = lỗi
của mình / đơn mình đặt / kho phụ trách. FE: "Của tôi / Toàn bộ", 6 thẻ số bấm = lọc, xem theo lỗi (gộp lỗi lặp "× n") / theo PO / theo người.
**Nhắc nhở** `tl_nhac_nho`: hệ thống tự nhắc khi `danhGiaQuyTac` ghi lỗi mới (+ `notification` loai `vi_pham`), quản lý nhắc tay
`POST /vi-pham/nhac-nho` (loai `nhac_vi_pham`, event `NHAC_NHO_VI_PHAM`). **Giải trình cả PO** (PO = 1 EO): `POST /vi-pham/giai-trinh-po`
đóng mọi lỗi chờ của các dòng được chọn (hoặc `moi: true` = ghi lỗi TAY cho mọi dòng đang theo dõi); mỗi dòng vẫn 1 bản ghi
`tl_giai_trinh` (`pham_vi='PO'`, chung `nhom`) nên các màn cũ đọc như giải trình thường. Form `pages/theodoi/GiaiTrinhPo.tsx` (cũng ở popup EO).
**Giải trình chung nhiều lỗi cùng loại** (v0.059): tick các lỗi ở màn Vi phạm → `POST /vi-pham/giai-trinh-nhieu` (`loi_ids`, bắt buộc cùng
`quy_tac` — khác loại trả `KHAC_LOAI`; quyền trên mọi EO), `pham_vi='NHIEU'`, form `GiaiTrinhNhieuModal`.
R1 = **16h làm việc** (`GIO_R1` ở `lib/theoDoi.ts`; v0.103 quy đổi từ 48h); `danhGiaQuyTac` đồng bộ lỗi R1 đang chờ với mốc hiện tại (hết vi phạm → xóa + event
`XOA_LOI_THEO_DOI`, còn → cập nhật `han`). Mã lỗi danh mục vẫn `KHONG_NDK_24H`.
Số đỏ menu: `viecCanLam` key `vi_pham` = lỗi chờ giải trình CỦA TÔI.
Tiền tố mã EO mới `MH-` (từ 2026-11-04; mã `EO-` đã cấp giữ nguyên), push `[MH-PUSH]` / `MH-PUSH_<mã>.xlsx`.

## 3 loại ngày của 1 dòng linh kiện — tên & định nghĩa CHUNG ở `frontend/src/lib/ngay.tsx`

- **Ngày hàng về**: thực tế nhập kho, từ phiếu AMIS khớp dòng — không nhập tay.
- **Ngày dự kiến** (`item_plan.planned_date`): ước tính hàng về; quy tắc R1/R4, số lần lùi, cấp CEO dựa vào ngày này.
- **Ngày nhà máy cam kết** (`item_plan.factory_committed_date`): NM/NCC xác nhận. Thường = ngày dự kiến → form / import
  Excel tự lấy ngày dự kiến theo ngày NM khi để trống.
Ngày hàng về **không có đường nhập tay nào** (không cột DB, không API ghi): import Excel kế hoạch (`parseDailyFile`) chặn cả file
nếu có cột mang nghĩa thực tế (`COT_THUC_TE`: "Ngày hàng về", "Ngày về", "Ngày nhập kho", "SL đã về"…) có dữ liệu — không thêm
alias "Ngày về" / "SL về" cho ngày dự kiến / SL kế hoạch. Không dùng chữ "ngày về" trần cho ngày dự kiến. Một màn duy nhất cho cả 3 ngày của 1 dòng: `NgayHangVeModal`
(`pages/theodoi/shared.tsx`, dữ liệu `GET /api/theo-doi/dong/:id` → `item`, `ke_hoach`, `phieu_nhap`). Ô bảng dùng `<BaNgay>`.

## Thuật ngữ số liệu — `frontend/src/lib/thuatNgu.tsx`

Mọi nhãn số lượng / ô nhập của EO & dòng linh kiện lấy từ `TN` + `<Hoi k>` (tooltip "là gì / để làm gì"); nút "?" ở thanh trên
mở bảng giải thích. Lưu ý API `/eo/:id` trả `da_dat` = **đã về theo AMIS** (không phải "đã đặt"), `chua_dat` = còn thiếu.
Giảm SL đặt < tổng kế hoạch: `PATCH /eo/items/:id` với `cat_ke_hoach: true` tự giảm/xóa đợt từ đợt xa nhất (có log).
Dòng thêm sau ban hành: người duyệt cuối của EO / Admin duyệt (`approve-post-issue`) hoặc từ chối (`reject-post-issue`,
bắt buộc lý do → dòng hủy SL 0, xóa kế hoạch; ghi ở cột `post_issue_rejected_*` vì CHECK của `post_issue_status`).
Người thêm chính là người duyệt cuối → tự duyệt (log APPROVE_POST_ISSUE_ITEM). Hủy 1 dòng sau ban hành (kể cả đã duyệt):
`POST /eo/items/:id/cancel-line` (người quản lý EO / người duyệt cuối, bắt buộc lý do) — nút "Hủy đơn" ở popup đơn hàng + popup EO;
dòng hủy **không tính SL đã về** (báo cáo 0.1 `actual_eo = 0`, `/eo/:id` `da_dat = 0`; v0.060). **Kết thúc sớm** (v0.060, migration 0018):
`POST /eo/items/:id/ket-thuc-som` (cùng quyền, bắt buộc lý do, chỉ khi 0 < đã về < SL đặt) → `current_qty` = SL đã về AMIS, cắt kế hoạch
(`catKeHoach`, dùng chung với giảm SL), lưu `ket_thuc_som_at/by/ly_do`, `sl_dat_truoc_kts`, event `KET_THUC_SOM`; báo cáo 0.1 trạng thái
**"Kết thúc sớm"**. Danh sách trạng thái đã đóng dùng chung `TRANG_THAI_DONG` (`routes/reports.ts`) — thêm trạng thái đóng thì sửa ở đó.

## Bảng điều khiển quản lý (đầu trang Tổng quan) — `frontend/src/pages/QuanLyPanel.tsx`

`GET /api/dashboard/quan-ly` gom từ báo cáo 0.1 đã cache (không cache kết quả — mốc tồn "< 1 ngày" tính theo giờ):
tỷ lệ đáp ứng tháng/tuần = Σmin(về, đặt)/Σđặt của dòng ĐẶT trong kỳ; tồn đọng + 8 mốc tồn (`MOC_TON`, khớp
`frontend/src/lib/tonDong.tsx`) dùng CÙNG mốc bỏ qua với `lib/theoDoi` (`theo_doi_bo_qua_truoc` so với **ngày ban hành PO** — PO cũ bỏ cả dòng thêm sau,
chốt 2026-11-04; vi phạm của PO cũ cũng không tính) & ngày đặt (dòng trước BH = ngày ban hành, thêm sau BH = ngày tạo) để số trên Tổng quan = số ở Quản lý đơn hàng (`/don-hang?ton=<mốc>` — lọc mốc tồn chỉ tính dòng `theo_doi`, theo `bat_dau`). `GET /api/dashboard/tim-linh-kien?q=` tra mã/tên không dấu.
`DataTable` có ô tìm nhanh mặc định (`timKiem={false}` khi trang tự tìm phía server).

**Bộ lọc chọn NHIỀU (v0.090, nguyên tắc chủ hệ thống 2026-11-18)**: mọi bộ lọc theo danh sách giá trị dùng `components/ChonNhieu.tsx`
(checkbox, tìm không dấu, Chọn tất cả / Bỏ chọn, số đếm, × xoá) — KHÔNG dùng `<select>` 1 giá trị cho bộ lọc. Cùng bộ lọc = HOẶC, khác bộ lọc = VÀ.
Gửi server: nối "|" (`noiDs` / `tachDs` FE, `dsThamSo` ở `backend/src/lib/thamSo.ts`; SQL dùng `IN (SELECT value FROM json_each(?))`).
Đang dùng: Đơn PO › Lọc khác (kho / đối tác / lý do — `GET /eo?kho=A|B`), LK đặt (nhóm nhanh = hợp các nhóm, giai đoạn), Điều hành (người / NCC / kho),
Vi phạm (mức / loại lỗi / người / kho / đối tác), Nhập AMIS (kho, trạng thái khớp — `GET /amis/receipts?kho=&khop=`), Báo cáo giai đoạn.
Giữ chọn 1: ô chế độ (Xem, khoảng ngày theo…, sắp theo), bộ lọc 2 giá trị (đúng/trễ, chờ/đã giải trình, đang làm/nghỉ), ô nhập trong form.

## 8 giai đoạn đơn hàng — `backend/src/lib/giaiDoan.ts` (FE nhãn `frontend/src/lib/giaiDoan.tsx`)

G1 Lập & trình · G2 Thẩm định · G3 Duyệt cuối & BH · G4 Gửi đơn NCC (mail GUI đầu tiên trong `tl_mail`, CC theodoimuahang —
luồng SONG SONG, không chặn giai đoạn hiện tại) · G5 Có ngày dự kiến · G6 Chờ SX & giao (hạn = ngày DK lần đầu) ·
G7 Nhập kho & lên hệ thống (ngày CT AMIS → `amis_receipt.created_at`, chỉ đo) · G8 Giao bù đến đủ. Giờ & hạn = giờ LÀM VIỆC
(lịch chung `lib/gioLamViec.ts`); hạn `app_settings.giai_doan_sla` (JSON giờ LÀM VIỆC, mặc định 8/…/G8 56). Chốt 2026-10-29: CHỈ đo + báo cáo
đúng/trễ hạn, chưa sinh lỗi giải trình (bật sau 2–4 tuần). `layGiaiDoan(env)` cache mốc, phần "bây giờ" tính lúc request.
Báo cáo giai đoạn = tab Báo cáo của Quản lý đơn hàng (`/don-hang?tab=bao-cao&bc=giai-doan`).
**v0.089**: giai đoạn hiện tại = bước MỚI NHẤT đang mở (`ketQuaGd`); EO qua nháp thì G1 luôn đóng (PO cũ không có `eo_submission`). Đổi cách tính
giai đoạn / theo dõi → đổi khoá `rep:giai-doan:vN` VÀ hậu tố tag ở `lib/dongCache.ts` (`|gdN`), nếu không `dong_cache` giữ kết quả cũ tới hết ngày.

## 2 màn chính (v0.050–0.051, `../UI_GOP_2_MAN_HINH.md`) — menu: Tổng quan · Đơn PO (Quản lý EO) · LK đặt · Vi phạm · Nhập AMIS · Cài đặt

**Bảng kiểu Excel (v0.062, `components/DataTable.tsx`)**: cột khai báo `loc` (`chu` tìm không dấu · `chon` tick giá trị · `ngay` từ–đến ·
`so` từ–đến) + `gt` (giá trị thô) [+ `gtSap`, `nhanChon`] → phễu lọc + bấm tiêu đề sắp xếp, nhãn "Đang lọc n cột · x / y dòng".
Tự quản lý state, hoặc điều khiển ngoài `loc/onLoc/sap/onSap` + `ngoai` (rows đã lọc sẵn: server, hoặc trang dùng `locVaSap`).
Thanh trên mỗi màn chỉ còn bộ lọc **thường dùng** (ô tìm + nhóm nhanh); bộ lọc **ít dùng** ẩn sau nút "Bộ lọc khác".
**Thanh thao tác 1 dòng (v0.063)**: nhóm nhanh = ô chọn (có số đếm), bộ lọc ít dùng / bộ lọc đã lưu / công cụ / chú giải = bảng xổ
`Popover` + `MenuItem` (`components/ui.tsx`), Chọn cột / Xuất Excel = nút icon; ô nhập/chọn trên thanh dùng class `.tb` (cao 32px).
Menu "Quản lý EO" đổi tên **"Đơn PO"** (đường dẫn vẫn `/eo`). "LK đặt" có 2 mục con ở sidebar (`NavItem.children` trong `lib/nav.ts`):
Danh sách (`/don-hang`) · Báo cáo (`/don-hang?tab=bao-cao`).
**LK đặt v0.065**: 20 dòng / trang; ô "Xem" 3 chế độ (localStorage `sdh-xem`): từng dòng · nhóm theo PO (`eo_id`) · nhóm theo mã LK —
`DataTable` prop `nhom={ khoa, dau }` (dòng tiêu đề nhóm bấm thu gọn/mở, phân trang theo nhóm trọn vẹn ~pageSize dòng, ẩn cột đã ở tiêu đề nhóm).
Tick 1 / nhiều dòng / cả nhóm (ô tick ở tiêu đề nhóm; dòng `theo_doi`) → **Giải trình chung** (`GiaiTrinhDongModal` → `POST /vi-pham/giai-trinh-dong`:
`xem` = xem trước lỗi chờ theo dòng; mặc định đóng MỌI lỗi chờ của các dòng (nhiều PO, nhiều loại; R1/R4 bắt buộc ảnh); `moi` = ghi lỗi TAY
đã giải trình cho dòng đang mở; `pham_vi='NHIEU'`, nhom `D:…`) hoặc Push (chỉ dòng còn mở).

- **Quản lý EO** `/eo` (`pages/eo/EoList.tsx` + `EoListInner.tsx`): chip có số đếm (`GET /eo/dem`, lọc `GET /eo?chip=`, định nghĩa
  `CHIP_EO` ở `routes/eo.ts`: **mặc định `con_ton`** = không hủy / từ chối và (chưa ban hành hoặc còn dòng chưa về đủ); cho_toi_duyet = phiếu PENDING
  của tôi ở lần trình mở + EO tôi duyệt cuối có dòng sau BH chờ duyệt, …). `GET /eo` (v0.062): toàn bộ EO dựng 1 lần vào cache `eo:ds-v1`
  (eo/amis) → lọc chip / `q` (không dấu) / `kho` `doi_tac` `ly_do` / `loc` (JSON lọc cột, `COT_EO`) / `sap=cot:asc|desc` + phân trang trong JS;
  trả `tuy_chon` (giá trị lọc "chọn"), `tong_truoc_loc`;
  nút Đồng ý / Từ chối / Yêu cầu cập nhật ngay trên dòng (`phieu_cho_toi_id/buoc` trong list). **Chi tiết EO = popup** — `/eo/:id`
  mở màn này + bật popup rồi đổi URL về `/eo`. Đã bỏ trang EoDetail và Approvals (`/approvals` → `/eo?chip=cho_toi_duyet`).
- **LK đặt** `/don-hang` (`pages/DonHang.tsx`, trước tên "Quản lý đơn hàng"; mỗi dòng = 1 dòng linh kiện mọi trạng thái; **mặc định nhóm
  "Còn chờ hàng"** khi vào không kèm bộ lọc; lọc cột `LOC_COT`; bộ lọc cũ trùng lọc cột đã bỏ khỏi thanh trên nhưng vẫn nhận từ link
  `?gd= ?ton= ?tinhTrang=…` — hiện nhãn "×" `LOC_LIEN_KET`): `GET /api/so-don-hang` =
  báo cáo 0.1 + EO + giai đoạn + **chỉ số theo dõi** (`layDongTheoDoi`: `theo_doi`, `tinh_trang`, `ap_dung`, `han_*`, `so_lan_lui`,
  `ceo_ly_do`…; gọi `danhGiaQuyTac` trước). Nhóm nhanh `NHOM` (Cần xử lý, Trễ 24h, Quá DK, Lỗi chờ GT, Cấp CEO, Về tuần này…), cột
  Thao tác (ngày NM/DK, giải trình, lịch sử), tick → push đối tác, Ngày KRF từ mail, KH hàng về Excel (`donhang/KeHoachExcelModal`),
  KH tuần KRF = trang con `/don-hang/ke-hoach-tuan`, Bảng lỗi (Admin, `theodoi/BangLoi`), tab Báo cáo (Giai đoạn, Tiến độ tuần, Lũy kế
  năm — component báo cáo nhận `nhung`). Chọn cột / lọc / lưu bộ lọc ở FE (localStorage `sdh-cot`, `sdh-loc-luu`). Trang remount theo
  query string (link nội bộ đổi `?nhom=`/`?gd=`… áp lọc mới).
- Đường dẫn cũ chuyển hướng giữ query (`ChuyenHuong` trong `App.tsx`): `/theo-doi`, `/so-don-hang`, `/canh-bao-ceo`, `/plans`,
  `/plans/tuan`, `/reports/*`. "AMIS không EO" = tab **Chứng từ chưa khớp** ở `/amis?tab=chua-khop`.
- Số đỏ menu: `badgeOf` so theo đường dẫn bỏ `?query` — `viecCanLam` trỏ `/eo?chip=…`, `/don-hang?nhom=…` vẫn cộng vào mục menu.

## Popup xem nhanh (95% màn hình)

**3 loại popup** (v0.052): EO (`openEo`), **đơn hàng = 1 dòng linh kiện** (`openDong(itemId)`, `DongQuickView` — mở khi bấm dòng ở
Quản lý đơn hàng / nút tiến trình trong popup EO), mã linh kiện (`openPart`). **Đường tiến trình 8 giai đoạn** `components/TienTrinh.tsx`
(dữ liệu `GET /so-don-hang?eo_id=` — `gd_moc/gd_gio_tung/gd_tre_tung`; EO = gộp các dòng, thời gian = dòng chậm nhất; lỗi gắn giai đoạn
R3→G4, R1→G5, R4→G6). **Gom log trùng khi hiển thị** `lib/gopTrung.ts`: `tl_mail` lưu 1 bản ghi / dòng cho cùng 1 thư (gom theo
hướng + tiêu đề + thời gian); lỗi R3/R4 nhiều ngày cùng loại → "× n lần"; event_log kế hoạch chuyển từ Sheet cũ trùng giây → "(×n)".
Dữ liệu gốc không sửa.
**Tiến trình thu gọn** `TienTrinhGon` (8 chấm, 1 ô bảng; bấm → popup đơn hàng): cột Tiến trình ở popup EO (tab Linh kiện), popup mã LK
(tab Lịch sử EO / đặt hàng — `GET /xem/linh-kien` trả `giai_doan` theo item), cột chọn được ở Quản lý đơn hàng.
**Diễn giải cấp CEO**: `layDongTheoDoi` trả `ceo_chi_tiet` (LUI: từng lần lùi — lúc, ai, từ → đến; XA: ngày đặt → ngày DK; LOI: số lỗi
theo quy tắc, đếm từng lần) + `lui_ds`, `loi_qt`; FE `GiaiThichCeo` / `ceoTxt`. **Không đổi chuỗi `ceo_ly_do`** (viecCanLam lọc theo chữ).
Khóa cache `tl:goc-theo-doi:v4` (đổi hậu tố khi đổi định dạng dữ liệu cache).

`components/quickview/QuickView.tsx`: `QuickViewProvider` (bọc trong App) giữ **ngăn xếp** popup EO / mã linh kiện,
Esc đóng popup trên cùng. Mở từ bất kỳ đâu bằng `useQuickView().openEo/openPart`, `<EoLink id>`, `<PartLink ma>`.
Dữ liệu bổ sung: `routes/xemNhanh.ts` mount `/api/xem` — `GET /eo/:id/bo-sung` (theo dõi, lỗi, giải trình, push, mail,
phiếu AMIS, cảnh báo) và `GET /linh-kien?ma=` (lịch sử EO/đặt hàng, AMIS, log, lỗi theo mã). Nhãn sự kiện dùng chung
`lib/eventLabels.ts`. Thao tác trong popup dùng chung code với trang: `pages/eo/eoActions.tsx` (`quyenEo()` = quyền
khớp backend, tab Kế hoạch/Tài liệu, modal sửa dòng/thay mã/thêm dòng/hủy/rút về, modal duyệt) và `pages/theodoi/shared.tsx`
(ngày DK, giải trình, lịch sử, `taoPushDoiTac` + `PushKetQua`) — sửa 1 chỗ, cả trang lẫn popup cùng đổi. `Modal` zIndex 200
(trên popup 80+) và có `data-modal` để Esc chỉ đóng modal. Bảng: `DataTable` cột có `maxW` → `<Clip>` cắt "…" + title khi bị cắt; form EO `table.eo-lines`
table-layout fixed + colgroup (cuộn ngang trong khung, không tràn trang).

## Quy ước

- Cột & comment DB/code **không dấu**; chuỗi UI có dấu.
- Thời gian: **giờ tường Asia/Ho_Chi_Minh** (`nowVN()`, `datetime('now','+7 hours')`), không UTC.
- `users` khóa chính = `email` (bất biến). Mọi FK người dùng tham chiếu email.
- Mọi thay đổi nghiệp vụ có ý nghĩa audit → 1 dòng `event_log`. Thảo luận → `eo_comment`.
- Không hard-delete `eo_item` / `item_plan` / `eo_approval` / `eo_file` / `amis_receipt`.
- Mọi write path gọi `bumpVersions(db, [...domains])`.
- `lib/nav.ts` (FE) ↔ quyền ở BE đồng bộ tay khi thêm.
- **Luôn commit trước khi deploy.** Không chạy `npm run deploy` khi cây làm việc còn thay đổi
  chưa commit — commit (hoặc stash) hết, rồi mới deploy, để mỗi bản deploy khớp đúng 1 commit.

## Chuẩn hoá Đối tác / Lý do PS, tên hiển thị, Gmail phụ, R1 24h (v0.066, migration 0020)

- **Đối tác / Lý do PS chuẩn** `lib/chuanHoa.ts`: danh mục `dm_chuan` + bí danh `dm_bi_danh` (khoá = chữ thường không dấu, bỏ ký tự
  khác a-z0-9 — `khoa()` phải khớp `scripts/gen_0020_chuan_hoa.py`). Mọi đường ghi `eo_item` (tạo EO, thêm dòng, sửa dòng) gọi
  `chuanHoaDong`: bí danh tự quy đổi (KRF/KAROFI → Karofi), giá trị lạ → 400 `GIA_TRI_KHONG_CHUAN` (FE `loiChuanTxt`). Lý do PS chỉ 5 giá
  trị: Ký gửi · Đặt lần đầu · Kế hoạch tháng · Phát sinh · Hết hàng (v0.082, migration 0024; FE `ChonLyDo`). PATCH dòng: `b.reason` là lý do đổi SL — chỉ chuẩn hoá supplier.
  Dữ liệu cũ chuyển 1 lần bằng `scripts/_data/0020_chuyen_du_lieu.sql` (sinh bởi `scripts/gen_0020_chuan_hoa.py`, chứa giá trị thật — gitignore, repo công khai) (chốt với người dùng 2026-11-08: cảnh báo hết hàng → Phát sinh; lý do lạ → Phát sinh + chép
  "Lý do cũ: …" vào ghi chú; Media/MM → Media Mart; LKDH, NCC, Lọc tổng giữ riêng), bản gốc ở `supplier_goc` / `reason_goc`.
  Gợi ý ô chọn `GET /danh-muc/goi-y-dong` cache `dm:goi-y-dong:v3` theo version eo/amis/settings — thêm / sửa `dm_chuan` bằng **migration** (không bump
  version) thì phải đổi hậu tố khoá, nếu không ô chọn vẫn danh sách cũ (v0.083: "Hết hàng" của 0024 không hiện).
  Admin: Danh mục › "Đối tác & lý do PS" (`GET/PUT /danh-muc/chuan`, `POST /danh-muc/chuan/chuyen` chuyển giá trị chưa chuẩn còn sót).
- **Tên hiển thị** `lib/tenNguoiDung.ts` → `GET /users/ten` (cache version `users`): ưu tiên họ tên ETX (tài khoản liên kết, hoặc Gmail
  chính / Gmail phụ trùng Gmail hiệu lực ETX, hoặc Gmail ETX không có tài khoản); không có → FE `ten()` cắt Gmail. App nạp 1 lần
  trước khi vẽ (`datTenHienThi`).
- **Gmail phụ** `user_alias`: 1 tài khoản đăng nhập nhiều Gmail (`loadUser` + `/auth/callback` quy về email chính). Admin: Người dùng ›
  cột Gmail đăng nhập (`POST/DELETE /users/:email/gmail-phu`); Gmail phụ không được là tài khoản đã duyệt riêng. `relinkUsers` /
  `linkOneUser` khớp ETX theo Gmail chính rồi Gmail phụ.
- **R1 24h**: đối tác nhóm Karofi/KRF, Livotec/LVT, Korihome/KRH (`laNhomR1_24h`) hạn ngày dự kiến 24h làm việc, hãng khác 48h — chỉ dòng bắt
  đầu từ `app_settings.r1_24h_tu` (2026-11-08), dòng cũ giữ 48h (không ghi lỗi hồi tố). `DongTheoDoi.gio_r1`; cache `tl:goc-theo-doi:v5`.

## v0.067 (2026-11-08)

- **"Duyệt cuối" đổi tên "Duyệt mua"** (bước "Duyệt mua trên hệ thống") ở mọi nhãn UI / thông báo; mã nội bộ vẫn `FINAL`, `final_approver_email`.
- **Kho hiển thị rút gọn** `lib/kho.tsx` (`khoGon`, `<Kho t>`): mã kho ở Danh mục › Kho, không có mã giữ tên gốc; dữ liệu / lọc / Excel vẫn tên đầy đủ.
- **Ý nghĩa loại hình** `lib/loaiHinh.ts` = `settings_eo_category.cap2`: dòng nhỏ dưới `TypeBadge`, trong ô chọn + dòng "Ý nghĩa" ở form EO.
  App nạp 1 lần (`dm-kho`, `dm-loaihinh`) như tên người dùng.
- **Lỗi sau khi hàng về bỏ qua** (`lib/theoDoi.ts`): `ngay_ve_dau` = ngày chứng từ AMIS lần về đầu tiên (kể cả về thiếu). Không ghi R1/R3/R4
  có hạn từ ngày đó; `danhGiaQuyTac` tự xoá lỗi R1/R3/R4 ĐANG CHỜ có `han` >= ngày về đầu (cả dòng đã đóng — AMIS nhập muộn), event
  `XOA_LOI_THEO_DOI`. Cache `tl:goc-theo-doi:v6`.
- **File mẫu import EO** có sheet "Huong dan" (4 lý do PS, đối tác chuẩn, loại hình + ý nghĩa). Import gọi `POST /danh-muc/chuan/kiem-tra`
  (bí danh → chuẩn, lý do sai → để trống + nhắc); đối tác chưa có → hỏi "chắc chắn thêm đối tác mới?" → `POST /danh-muc/chuan/doi-tac-moi`
  (người tạo EO, trùng bí danh trả tên sẵn có). Lưu form với đối tác gõ mới cũng hỏi như vậy rồi lưu lại.

## v0.069 (2026-11-08)

- **Quy trình gọn** `QuyTrinh` (`components/TienTrinh.tsx`) ở popup EO + popup đơn hàng: đường ngang 8 mốc (bóng đỏ = số lỗi) + nút
  "▾ Xem chi tiết" (bản đầy đủ `TienTrinh nhung`), thanh **hàng về nhiều đợt** (`gomDotVe`: phiếu AMIS gom theo ngày CT, lũy kế / SL đặt,
  thiếu → giao bù) và **Vấn đề theo bước** (lỗi gắn giai đoạn qua `LOI_GD` + trễ hạn, gom theo AI mắc: tên ETX + vai `ai_ma`; phụ trách
  từng bước truyền `phuTrach`). KPI popup = pill 1 dòng (CSS `.qv-kpi`).
  **Thu gọn = đúng 1 dòng** (v0.071, yêu cầu ~80% popup cho danh sách): nhãn | đường quy trình | tóm tắt ("⚠ n bước có vấn đề", "Về x/y") | nút;
  ô số liệu, cảnh báo, giải thích cấp CEO truyền vào `chiTiet` của QuyTrinh (chỉ hiện khi "Xem chi tiết"). Dòng tiêu đề + dòng thông tin
  popup (`.qv-meta`) không xuống dòng, số Đặt/về/thiếu nằm trên dòng thông tin.
- **Lỗi giai đoạn trước sau khi đơn sang giai đoạn sau** (`danhGiaQuyTac`): R1/R3 đang chờ có hạn >= `lan_dau_co_ndk`, R1/R3/R4 có hạn >=
  `ngay_ve_dau` → tự xoá + event `XOA_LOI_THEO_DOI`.
- **Màn AMIS**: cột chung `pages/amis/cotAmis.tsx` (mã phê duyệt → popup PO qua `po_eo_id`, mã hàng → popup ĐƠN HÀNG (cùng giao diện LK đặt) qua `dong_id` = dòng khớp hoặc dòng cùng PO + cùng mã;
  lọc kiểu Excel); `GET /amis/receipts` thêm `tu/den/kho/khop`, 1.000 dòng.
- **Sửa mã LK / kho / đối tác** `POST /eo/items/:id/sua-thong-tin` (`canSuaThongTinDong`: kế toán, KH cung ứng, NV đặt hàng, người tạo PO, Admin;
  EO DRAFT/ISSUED và PO còn dòng chưa về đủ; bắt buộc lý do; event `SUA_THONG_TIN_DONG` trước/sau; đổi mã/kho → `recomputeMatch`). Khác
  "thay mã tương đương" (không ghi `part_code_goc`). FE `SuaThongTinDongModal`.
- **Kết thúc sớm cả PO** `POST /eo/:id/ket-thuc-som` (`xem` = xem trước từng dòng): về 1 phần → SL đặt = SL đã về; chưa về → SL 0 + CANCELLED_LINE;
  đủ / đã KTS / chờ duyệt → bỏ qua; event `KET_THUC_SOM` từng dòng + `KET_THUC_SOM_PO`. FE `KetThucSomPoModal` (cảnh báo + tick xác nhận).
- **Kết thúc sớm theo mã LK** (v0.076, đối tác báo ngừng sản xuất) `POST /eo/ma-lk/ket-thuc-som` `{ ma, xem?, item_ids?, reason }` — **đăng ký TRƯỚC**
  `/:id/ket-thuc-som` (cùng 2 đoạn). Mọi dòng mở của mã (`part_code` hoặc `part_code_goc`) trên mọi PO ISSUED, cùng quy tắc KTS cả PO; quyền xét
  từng dòng (không quyền → `BO_QUA_QUYEN`), EO chưa BH → `BO_QUA_CHUA_BH`; dòng chưa về bị hủy → `recomputeMatch`. Event `KET_THUC_SOM` metadata
  `pham_vi='MA_LK'`. FE nút đỏ ở tiêu đề popup mã LK → `KetThucSomMaModal` (tick chọn dòng, mặc định tất cả).
- **Nhắc đối tác không qua mail** (v0.080, migration 0023 `tl_lien_he`): `POST /theo-doi/lien-he` `{ eo_item_ids, kenh, ngay, gio?, nguoi_lien_he?, ket_qua, hinh_anh? }`
  (quyền `canEditPlan` từng dòng, ngày ≤ hôm nay và ≥ 7 ngày trước, kết quả bắt buộc). R3 coi như mail trong kỳ (`danhGiaQuyTac` gộp vào `mailBy`);
  ghi muộn → xoá lỗi R3 ĐANG CHỜ có kỳ `(kyR3Tu(X), X]` chứa ngày liên hệ (event `XOA_LOI_THEO_DOI`). Event `LIEN_HE_DOI_TAC`. FE nút "📞 Đã nhắc đối tác"
  (LK đặt khi tick, popup PO / mã LK khi tick, popup đơn hàng) → `LienHeDoiTacModal` (`pages/theodoi/shared.tsx`); lịch sử dòng có mục riêng.
- **Số lần lùi ngày DK** (v0.080): `/so-don-hang` dòng có `lui_ds` (chỉ khi có lùi); popup đơn hàng: ô "Số lần lùi ngày DK" + bảng từng lần (Xem chi tiết),
  dòng thông tin "lùi n lần · NM …"; popup PO / mã LK: "lùi n lần" dưới cột 3 ngày. Chỉ đếm cho PO ban hành từ `theo_doi_ap_dung_tu`.
  **Cách đếm lùi theo TỪNG ĐỢT** (v0.081, `demLui` ở `lib/theoDoi.ts`): sửa 1 đợt sang ngày muộn hơn · xoá đợt rồi thêm đợt ngày muộn hơn ≤ 30 phút cùng người ·
  import thay thế có ngày muộn nhất muộn hơn. Thêm đợt giao bù / import thêm / cắt KH (metadata `ly_do`) KHÔNG tính. Cache `tl:goc-theo-doi:v7`.
- **Hủy / kết thúc sớm luôn bắt buộc lý do** (v0.077): hủy EO `POST /eo/:id/cancel` → 400 `REASON_REQUIRED` (trước đây tuỳ chọn); hộp sửa SL đặt = 0
  (hủy dòng) bắt buộc lý do cả khi EO nháp (chỉ ở FE — form sửa EO nháp xoá dòng vẫn gửi SL 0 không lý do). Thêm đường hủy mới thì cũng bắt buộc.
- **DONE** = trạng thái TÍNH (không đổi CHECK của `eo.trang_thai`): ISSUED + có dòng sống + mọi dòng sống về >= SL đặt. `GET /eo` trả `xong`,
  chip `done`, lọc cột trạng thái giá trị `DONE`; `STATUS_META.DONE`; popup EO tính `poDone`. Cache `eo:ds-v2`.

## Cần giải trình ≠ vi phạm (v0.109 hiển thị, v0.110 đếm + hạn 16h) — `frontend/src/lib/giaiTrinh.tsx`

Hiển thị lỗi theo trạng thái CAN_GT (còn hạn) / DA_GT / KHAC_PHUC / VI_PHAM (AUTO:QUA_HAN hoặc quá hạn chưa chốt) / TAY; hạn GT = `congGioLV(COALESCE(han, created_at), 56)`
— v0.110: hạn = `hanGiaiTrinh(moc)` (`lib/theoDoi.ts`): 16h LV nếu mốc ≥ `HAN_GT_16_TU` (2026-11-24), lỗi cũ 56h; FE `gioHanGt` PHẢI khớp. Dùng ở `LichSuDong`,
`BangLoiTheoBuoc`, bảng giai đoạn `DongQuickView`. Cấp CEO tự tính như cũ (≥ 3 lỗi vẫn đếm mọi lỗi), không có hạn GT.
**Vi phạm = hết hạn không giải trình** (v0.110): `dsLoiDayDu` trả `vi_pham`, `han_gt`, `con_gio_gt`, `so_lan_xau`; `trangThaiViPham` xét `TU_QUA_HAN` trước `DA_GT`;
`VpPo.vi_pham` + tt `VI_PHAM`; Điều hành `loi30.vp` (cache `dh:goc:v3`). FE ViPham: `vp(l)`, `cho(l)` = chờ & chưa quá hạn.
**v0.113** (migration 0026): `VP_CU_TRUOC` = 2026-11-01 (`lib/theoDoi.ts`, FE `lib/giaiTrinh.tsx`) — lỗi mốc trước đó = `AUTO:CU`, không tính vi phạm (`tu_dong` "CU",
FE "Bỏ qua · lỗi cũ"). `tl_lien_he` dựng lại (CHECK kênh thêm `MAIL`, cột `hen_lai`) — "Chờ NCC báo ngày": `danhGiaQuyTac` `dangChoNcc` bỏ R1 lặp / R3 trong [ngày liên hệ, hen_lai];
`viecCuaToi` nhóm `cho_ncc` + loại khỏi ndk / ngay_moi / push; `viecCanLam` không đếm. `MoiBatDay` (NhacGiaiTrinhPopup.tsx, mount App.tsx) mời bật push.
**v0.128** (chủ hệ thống 2026-11-26: "Bỏ toàn bộ vi phạm bị chốt từ trước 20/11 => tính là bỏ qua trước thời điểm đào tạo 20/11"): migration `0028` đổi
`tl_giai_trinh` AUTO `AUTO:QUA_HAN` có `created_at < 2026-11-20` → `AUTO:CU` (dùng lại nhóm "bỏ qua" của v0.113 để mọi chỗ đếm vi phạm tự loại; nhãn FE nêu cả 2 lý do).
Rà soát kèm: vai trò KH cung ứng thấy + giải trình được; 311 vi phạm của 1 NV bị chốt cùng lúc 18/11 14:38 (luật tự chốt v0.092 áp hồi tố) dù đã nhận 59 thông báo + 335 nhắc.

**v0.127** (chủ hệ thống 2026-11-26: "UI mở lên lại bị hiện phía sau UI cũ"): `lib/lop.ts` — lớp hiển thị theo thứ tự mở: `Modal` (components/ui) và mỗi lớp popup xem nhanh
(`LopXemNhanh` trong QuickView.tsx) lấy z = 200 + (số lớp đang mở + 1) × 10 lúc mở (`useLop`); Esc chỉ đóng lớp trên cùng (`laTrenCung`), không đóng khi đang mở bộ lọc cột
`.hop-loc` / ô chọn nhiều `[data-modal=""]`. Ô nổi `.hop-loc` và `MenuXo` z 2000 (trên mọi lớp). Trước: Modal cố định 200, popup 80+i → mở popup từ trong Modal bị nằm dưới.
**v0.125** (chủ hệ thống 2026-11-26 "Có, làm luôn" — ghi lỗi giải trình cho người duyệt khi duyệt trễ): migration 0027 dựng lại `tl_loi` (CHECK thêm `R5`) cùng 2 bảng con
`tl_giai_trinh` / `tl_nhac_nho` (DROP thẳng bảng cha đang bị tham chiếu → bộ đếm FK trễ không về 0, D1 rollback; `legacy_alter_table` không có tác dụng trên D1).
`danhGiaQuyTac` khối R5 (`R5_TU`, khoá `R5:A:<eo_approval.id>` neo dòng MIN(id) của PO | `R5:S:<item>`, ai_email = người duyệt); `tuGiaiTrinh` KHAC_PHUC R5 + gt_cung R5 chỉ cùng ai_email.
`lib/maLoi`: ER.MH-005, `AI_MAC_DINH.R5 = NGUOI_DUYET`, `khoaViPham` / `VP_SQL` nhánh R5 (PO|R5|email|ngày) — PHẢI khớp. `lib/eoAccess` `duocGiaiTrinh` (R5: ai_email hoặc Admin) dùng ở
`/theo-doi/giai-trinh` + `/vi-pham/giai-trinh-nhieu`; cập nhật lỗi giữ `ai_email` của R5; `/giai-trinh-po|dong` + `/vi-pham/po/:id` bỏ R5; `nhac-cua-toi` / viecCanLam vi_pham: người đặt
không nhận R5. `dsLoiDayDu` hiện R5 cả khi dòng chưa vào theo dõi. FE: nhãn R5 ở các bảng QT, `AI_MAC_DINH`, ViPham ẩn "Giải trình cả PO" với R5.
**v0.124** (chủ hệ thống 2026-11-26: "1. đơn đã kết thúc, bỏ việc duyệt hoặc từ chối 2. hiện quá nhiều thao tác, rút gọn lại 1 nút xổ xuống hoặc click vào để mở UI
đơn chi tiết 3. Các đơn bị quá hạn do người duyệt không duyệt này có hiện trong danh sách cần giải trình không?"): `lib/choDuyetSauBh.ts` `CHO_DUYET_SAU_BH_SQL(a)`
(PENDING + ACTIVE + chưa KTS + lũy kế AMIS < SL đặt) thay `post_issue_status = 'PENDING'` ở approvals /count + /post-issue, viecCanLam, routes/dieuHanh, dashboard,
eo list `so_dong_cho_duyet`, xemNhanh, congNhiemVu `gomViecChoDuyet` (giữ đồng bộ). FE `components/MenuXo.tsx` (nút ⋯, menu position fixed) thay cột Thao tác
EoQuickView; bấm dòng = `qv.openDong`; `dongKetThuc` ẩn Duyệt / Từ chối; `NhanSauBH` nhãn "Đã về đủ · bỏ duyệt". Sửa lỗi máy: `tinhGocTheoDoi` dòng sau BH
PENDING → `bat_dau` null (trước lấy created_at → ghi R1 khi chưa được đặt; 7 lỗi R1 PO 3TDO-000858 ngày 24/11, đã được NV giải trình — giữ nguyên); cache `tl:goc-theo-doi:v9`.
**v0.123** (chủ hệ thống 2026-11-26: "thiết kế hơn khó nhìn … Tại sao tổng lại không bằng PO lỗi lẻ cộng lại ví dụ 26 + 12 tổng lại là 30?"): `BangTrachNhiem` vẽ lại —
mảng `COT` (nhom / v / tc / xau / phu / r), tiêu đề 2 tầng `nhomCot`, ô `O` tô nền đỏ theo `v / maxCot` (chỉ hàng con), CSS `.bt-tbl` trong `<style>` của component;
ghi chú `poCa2` / `caCa2` (PO, ca lỗi ở cả 2 bên). Trả lời: PO / ca lỗi là đếm KHÁC NHAU (distinct) nên không cộng dồn được.
**v0.122** (chủ hệ thống 2026-11-26: "tạo 1 bảng table danh sách lỗi NCC, lỗi nội bộ rồi các tính số ca PO, số đơn đặt, số linh kiện tồn, tỷ lệ %, số đơn tồn trên 7 ngày,
14 ngày, 21 ngày, trên 30 ngày, tỷ lệ đã giải trình, số ca còn chưa giải trình … có thể click vào để xem danh sách chi tiết"): `DongDh.g4` / `ben` / `vb` (lib/dieuHanh.ts,
cache `dh:goc:v5`, `hd.vb` = GROUP_CONCAT `VP_SQL~N|B~C|V|G|T`). FE `pages/dieuhanh/BangTrachNhiem.tsx` (`BangTrachNhiem`, `DanhSachDong`, `DanhSachDuyet`) dùng ở
DieuHanh tab `bang` (mặc định) và Dashboard `TrachNhiemLanhDao` (vai trò Admin / KH cung ung / Theo doi tien do / View, query `["dieu-hanh"]` dùng chung).
**v0.121** (chủ hệ thống 2026-11-26: "Giải trình sẽ thêm mục lựa chọn do ai, thêm bằng chứng không bắt buộc. các giai đoạn sẽ đều có người chịu trách nhiệm…
từ khi gửi mail yc đến khi hàng về chậm thì là do nhà cc"): `GIAI_DOAN[].ben` (lib/giaiDoan.ts, FE `components/TienTrinh.tsx` GD_8 đồng bộ tay) — G5/G6/G8 `NCC`, còn lại `NOI_BO`;
`chiuTrachNhiem` G5 = NCC. `lib/maLoi.ts`: `AI_MAC_DINH` (R1/R4 DOI_TAC, R3 NGUOI_DAT — FE `lib/giaiTrinh.tsx` khớp), `benCuaAi`, `BEN_SQL` (bên của lỗi: giải trình thật → ai_ma, còn lại theo quy tắc).
`danhGiaQuyTac` ghi `ai_ma` = AI_MAC_DINH (ai_email vẫn người đặt). `kiemBangChung` chỉ báo khi tick dung_mail mà thiếu thư (bỏ `CAN_HINH_ANH`). Điều hành `loi30.ben` (cache `dh:goc:v4`),
`giai_doan[].ben`; FE DieuHanh `TrachNhiem` (3 khối Nội bộ / NCC / Không giải trình). FE `ChonDoAi` + `aiGoiY` (lib/giaiTrinh.tsx) dùng ở 4 form (shared GiaiTrinhModal,
GiaiTrinhPo Po/Nhieu/Dong): chưa chọn → `aiDung` = gợi ý; `AnhBangChung` bỏ prop `batBuoc`.
**v0.120**: `R4_TON_CU_TU` = 2026-11-27 08:00 (lib/theoDoi.ts) — `danhGiaQuyTac` vòng riêng cho dòng `!ap_dung` (PO trước `theo_doi_ap_dung_tu`, đã lọc ≥ `theo_doi_bo_qua_truoc`)
còn mở + quá ngày DK: `han_cap_nhat_lai` < mốc → R4 khoá `…:TON` mốc R4_TON_CU_TU, sau mốc → R4 thường; bỏ nếu `daVe`. Chỉ R4. `viecCuaToi` (giai_trinh) và
`viecCanLam` (loiCho) lấy dòng có lỗi chờ KHÔNG lọc `ap_dung`; các mục khác vẫn lọc `ap_dung`. Yêu cầu: "tại sao ca này chậm ngày dự kiến lâu như vậy rồi mà chưa bị tính lỗi?" → "Có, làm luôn".
**v0.115**: `R4_TON_TU` (lib/theoDoi.ts) — dòng quá ngày DK từ trước `VP_CU_TRUOC` vẫn tồn → thêm 1 lỗi R4 khoá `…:TON` mốc 24/11 08:00 (bỏ lỗi cũ, không bỏ theo dõi).
**v0.114**: `kiemBangChung` (lib/theoDoi.ts) — mọi API giải trình nhận `dung_mail` thay ảnh R1/R4, kiểm thư / liên hệ từng dòng (`THIEU_THU`). Việc của tôi ④ `BangGiaiTrinh`
(pages/ViecCuaToi.tsx, localStorage `vct-gt-xem`) nhóm PO / mã LK + tick → `GiaiTrinhDongModal`.
`DataTable` (v0.117): ô chọn số dòng / trang `SO_DONG` ở `SimplePager` (mọi bảng có `pageSize`), prop `luuSoDong` = khoá localStorage nhớ lựa chọn,
prop `thanhTren` = thanh cuộn ngang trên đầu bảng không cần `khungCao`; LK đặt `TRANG` = 8, `sdh-so-dong`.
`DataTable` prop `q` = ô tìm chung bên ngoài (ẩn ô tìm riêng) — popup PO / đơn hàng dùng `O_TIM` (`components/quickview/QuickView.tsx`) trên thanh tab,
truyền `tim` xuống mọi tab (BangLoiTheoBuoc, LuongTraoDoiNcc, TabKeHoach, TabTaiLieu). `DataTable` prop `khungCao` = cuộn trong khung (tiêu đề dính, thanh ngang trên đầu) — popup PO tab Linh kiện.

## Việc của tôi + cột Vi phạm Đơn PO (v0.104)

- `/viec-cua-toi` (menu đầu tiên): `routes/viecCuaToi.ts` (dòng `layDongTheoDoi('dang_mo')` lọc của tôi như viecCanLam; 4 nhóm ndk / push / ngay_moi /
  giai_trinh kèm `han` + `con_gio` giờ LV) + `pages/ViecCuaToi.tsx` (dùng lại NgayHangVeModal / GiaiTrinhModal / LienHeDoiTacModal). Mail push = link Gmail
  `mail.google.com/mail/?view=cm` (CC hộp theo dõi, tiêu đề có mã 3TDO, thân có mã LK) — người dùng tự gửi. viecCanLam `theo_doi.to` = `/viec-cua-toi`.
- Cột Vi phạm Đơn PO: `viPhamTheoPo` (lib/dieuHanh) — PHẢI cùng cách đếm với màn Vi phạm (dsLoiDayDu + vp_khoa + trangThaiViPham).

## Giờ làm việc (v0.103) — `backend/src/lib/gioLamViec.ts`

MỌI SLA / hạn (R1, R4, 8 giai đoạn, hạn giải trình tự đóng, mức độ vi phạm, Điều hành lỗi chờ, ca CEO) dùng `congGioLV` / `demGioLV`:
T2–T6 8:00–12:00 + 13:00–17:00 (8h) · T7 8:00–12:00 (4h) · CN nghỉ; 24h cũ = 8h LV. Không tự viết vòng lặp giờ / chia 24 — dùng 2 hàm này (FE `gioTxt`: 1 ngày LV = 8 giờ).
`GIO_LV_TU` = mốc đổi: khối đồng bộ lỗi R1 đang chờ (`danhGiaQuyTac`) chỉ xét lỗi ghi từ mốc này (lỗi cũ giữ hạn cũ). Hạn giải trình `GIO_TU_DONG` = 56.
Chỉ số hoạt động (im lặng, thúc NCC 7 ngày), R3 thứ 2/4, R1 lặp thứ 3/6, mốc tồn vẫn theo ngày lịch. Ngày lễ chưa trừ.

## Điều hành cho lãnh đạo (v0.084, `../QUAN_TRI_DIEU_HANH.md`) — menu "Điều hành" ngay dưới Tổng quan

- `lib/dieuHanh.ts` `layDongDieuHanh`: dòng LK đang mở (`layDongTheoDoi('dang_mo')`) + hoạt động theo dòng (cache `dh:goc:v1`, version eo/amis/theo_doi
  + ngày: kế hoạch, push, `tl_mail` GUI/NHAN, `tl_lien_he`, giải trình, lỗi, nhắc; lỗi 30 ngày theo người / NCC; giải trình theo Ai × Lỗi; lịch sử)
  → mức `DO/VANG/XANH` + `ly_do` + `diem`. Ngưỡng `IM_LANG_DO` 7 / `IM_LANG_VANG` 3 / `LOI_CHO_DO` 7 ngày. Truy vấn dùng cột "trần" SQLite (MAX + cột
  không gộp = dòng của MAX) để lấy người / nội dung lần cuối. Đổi định dạng → đổi hậu tố khoá cache.
- `GET /api/dieu-hanh` 1 payload cho FE `pages/DieuHanh.tsx` (FE tự gom theo người / NCC / kho). `POST /dieu-hanh/nhac-nguoi` (quyền `xemToanBoTheoDoi`)
  dùng `ghiNhacNho` (export từ `routes/viPham.ts`, chung với `/vi-pham/nhac-nho`).
- Đơn PO: `routes/eo.ts` `dsEoDh` gắn `dh` (`tomTatTheoPo`, ghi nhớ trong isolate ≤ 5 phút theo version tag — KHÔNG nằm trong cache `eo:ds-v2`);
  chip `po_do/po_im_lang/po_loi_cho`, `COT_EO` `canh_bao/loi_cho/thuc/im_lang`. FE sắp thứ tự cột bằng `THU_TU_COT` (cảnh báo sát mã PO).
- v0.086: `tomTatTheoPo` trả `{ dh, gd }` — `gd` = số dòng đang ở từng giai đoạn theo PO → cột **Tiến trình** (`components/TienTrinhPo.tsx`, key cột vẫn
  `trang_thai`). Bộ lọc cá nhân Đơn PO: localStorage `eo-loc-luu` / `eo-loc-mac-dinh`.
- **Hướng dẫn HTML** `frontend/public/huong-dan/*.html` (tĩnh, `hd.css` + `hd.js` dựng thanh trên / mục lục / phóng ảnh), ảnh `img/*.jpg` chụp từ local
  dữ liệu DEMO bằng `../huong-dan/_build/shots-v086.mjs` — đổi giao diện thì chụp lại (`node shots-v086.mjs [ten-anh]`, cần dev server 5176 + worker 8790).
- **v0.091 mã lỗi ER.MH** `lib/maLoi.ts` (`layBangMaLoi`, `maCuaLoi`, `ganMaLoi`; TAY theo danh mục LOI, mã mới cấp 106+ theo thứ tự) + `lib/baoCaoLoi.ts`
  (`dsLoiDayDu` = danh sách lỗi của màn Vi phạm, đã tách khỏi `routes/viPham`; `tongHopTheoMa`; `dsCaCeo`). Dùng ở `/vi-pham` (+ `/vi-pham/ma-loi`, `/bang-ma`),
  `/ca-ceo` (`routes/caCeo.ts`), `/theo-doi/dong/:id`, `/xem/eo/:id/bo-sung`, API đọc `routes/partner.ts` (secret `DOC_API_KEY`, middleware `docKey`).
- **v0.126** `POST /api/partner/theo-id` { ids[], po_lk[] } (≤1000 mỗi loại, cùng lõi `traTheoId` với GET ≤50): app Linh kiện `lib/dongBoNgayEo.ts` gọi mỗi giờ, lấy dòng EO
  ISSUED + chưa kết thúc + có `ngay_du_kien` (sớm nhất) rồi GHI ĐÈ ngày + mã PO lên ticket THB / TLK đang mở (chốt 26/11/2026 "EO ghi đè luôn" — bug LK 3004022213 /
  THB-000147: ngày nhập EO 20/11 không sang app Linh kiện). Đổi dạng trả của theo-id thì sửa cả bên đó.
- **v0.108** `GET /api/partner/theo-id` cho app linh kiện (`../../linh-kien-app` `lib/muaHangClient.ts`, Service Binding `MUAHANG_SERVICE`, secret `MUAHANG_DOC_API_KEY` = `DOC_API_KEY` bên này):
  chỉ mục mã (tách từng mã trong ô `crm_id` / `order_id`) giữ trong bộ nhớ isolate theo version `eo`, chi tiết dòng đọc `dong_cache` theo `item_id` (~30 dòng D1 / lượt).
  Đo SQL từng API trên fixture demo: `node scripts/do-sql-api.mjs <năm> <đường dẫn…>` (Git Bash cần `MSYS_NO_PATHCONV=1`; fixture chung `scripts/demo-d1-seed.mjs`).
  FE: `components/BangLoiTheoBuoc.tsx` (tab Mã lỗi & giải trình ở 2 popup), `components/LuongTraoDoiNcc.tsx` (tab Trao đổi NCC), `pages/CaCeo.tsx`.
- **v0.099** cache trình duyệt gắn `APP_VERSION` (đổi cấu trúc dữ liệu API → PHẢI tăng phiên bản để bỏ cache cũ); `KhungLoi` bọc mọi màn (App.tsx).
- **v0.097/v0.098** Ca CEO độ hot `lib/caCeo.ts` (`dsCaCeoXuLy`, `demTheoMuc`; RAT_HOT / GIAM_HOT / DA_XONG, gồm dòng đã đóng tính lại 3 ngưỡng) — dùng chung route `/ca-ceo` + partner. Hiệu năng: `lib/cacheTrinhDuyet.ts`
  (React Query dehydrate/hydrate ↔ IndexedDB `eomua-cache`/`rq-v1`, danh sách key `LUU` — thêm query đọc mới muốn mở nhanh thì thêm vào), `main.tsx` nạp trước khi
  render; `App.tsx` route `React.lazy`; `cachedReport` nhớ JSON trong isolate (`NHO`, ≤ 48MB) + `opts.tagThem`; `/dashboard/quan-ly` cache theo giờ. Nút `NutTaiLai` (AppShell).
- **v0.100** ca CEO gộp = PO + mã CEO: `gomCaCeo` (backend `lib/caCeo.ts`) ↔ `gomCa` (FE `lib/caCeo.ts`, dùng ở `pages/CaCeo.tsx` + ô Ca CEO `pages/ViPham.tsx` — v0.101) PHẢI cùng quy tắc; viPham `dem_ceo` + viecCanLam đếm theo ca.
- **v0.095** R1 lặp thứ 3/6: vòng lặp sau `add(R1)` trong `danhGiaQuyTac`, khoá `R1:<item>:<ngày>`, mốc `app_settings.r1_lap_tu` (`R1_LAP_TU_MAC_DINH`); khối đồng bộ R1
  "theo mốc hiện tại" CHỈ lấy `khoa = 'R1:' || eo_item_id` (không sửa hạn lỗi lặp). `khoaViPham` R1 có ngày → `eo|R1|ngày`. Đơn PO `doi_tac_po` (cache `eo:ds-v3`),
  Giải trình hàng loạt `pages/eo/GiaiTrinhHangLoat.tsx`. Tên G5 "Chờ ngày DK", G6 "Chờ giao hàng".
- **v0.094 Ngày đặt hàng** = ngày PO duyệt mua (`issued_at`) / dòng sau BH = `post_issue_approved_at`: `/so-don-hang` trường `ngay_dat_hang` (hậu tố cache dòng `|gd3`),
  Excel popup PO (`xuatDongEo`) + LK đặt (luôn kèm cột). Khác `ngayDatCua` FE (mốc tính tồn: dòng sau BH = ngày tạo dòng).
- **v0.093 vi phạm gộp** `khoaViPham` (JS) / `VP_SQL` (SQL) ở `lib/maLoi.ts` — PHẢI khớp nhau: R1 `eo|R1`, R3/R4 `eo|qt|ngay_tham_chieu`, TAY `eo|TAY|loi_ma|ngày`.
  Mọi số đếm lỗi hiển thị dùng khoá này (baoCaoLoi `vp_khoa`/`gomViPham`, dieuHanh `vp_cho` + loi30 + độ phủ, FE ViPham `gomLoi`/`soVp`, `BangLoiTheoBuoc`).
- **v0.092 tự giải trình** `tuGiaiTrinh` (cuối `danhGiaQuyTac`, `lib/theoDoi.ts`): `tl_giai_trinh.pham_vi = 'AUTO'`, `nhom` `AUTO:KHAC_PHUC` | `AUTO:QUA_HAN`
  (`SO_NGAY_TU_DONG` = 7), người ghi `BOOTSTRAP_ADMIN_EMAIL`, event `AUTO_GIAI_TRINH`. MỌI truy vấn "giải trình thật" phải loại `pham_vi = 'AUTO'`
  (dieuHanh hoạt động cuối / xu hướng / nguyên nhân / độ phủ, baoCaoLoi `tu_dong`). Bảng mã lỗi: `pages/BangMaLoi.tsx` (`/ma-loi`).
- **v0.118** tab Theo PO: `gomPo` / `BangPo` (`pages/DieuHanh.tsx`, gom ở FE từ `dong` như Theo NCC), lọc Điểm nóng theo PO = state `poChon`.
- `nhomLyDo` (gom lý do đỏ) có 2 bản: backend `lib/dieuHanh.ts` + FE `pages/DieuHanh.tsx` — sửa cả hai.

## 2 giao diện theo mã linh kiện (v0.072, `components/quickview/QuickView.tsx`)

- `PartLink` → UI CHUNG (popup mã LK: mọi đơn đặt / PO của mã) — dùng ở dòng NHÓM (LK đặt nhóm theo LK), ô tra mã, chứng từ không có dòng.
- `DongLink id ma` → UI LẺ (popup đơn hàng = mã LK trong 1 PO) — dùng ở dòng LẺ (LK đặt, bảng linh kiện popup EO, Vi phạm, KRF, AMIS);
  không có `id` → tự rơi về `PartLink`; Shift/Ctrl + bấm → UI chung.
- Chuyển qua lại: popup đơn hàng có nút "⇄ Tất cả đơn của mã này" (`openPart`); popup mã LK, tab Lịch sử EO / đặt hàng, nút 👁 từng dòng (`openDong`).

## Cache theo từng dòng (v0.073, migration 0021, `lib/dongCache.ts`) — tốc độ LK đặt / popup

- Đo 2026-11-08: D1 nhanh (truy vấn nặng nhất ~215ms), chậm do **giải nén blob cache toàn hệ thống** mỗi lần (`rep:tien-do-01` ~700KB gzip,
  giai đoạn / theo dõi / ds EO ~200KB) kể cả khi chỉ mở 1 PO hay 1 mã LK.
- `dong_cache` (1 dòng LK = 1 bản ghi đã gộp: báo cáo 0.1 + EO + giai đoạn + theo dõi; `sig`, `seq`, `mo`, `ma_lk/ma_goc`, `nguon_now`) +
  `dong_cache_meta` (tag, seq, epoch, sla, khoá). `damBaoDongCache`: tag (version eo/amis/settings/theo_doi + ngày VN) đổi → dựng lại bằng
  `xayDongSdh` (routes/soDonHang, pipeline cũ) và **chỉ ghi dòng có sig khác** (seq mới, ghi theo lô json_each ≤ 45.000 ký tự / câu lệnh — D1 giới hạn
  100KB / câu lệnh KỂ CẢ tham số, local không chặn; ≤ 40 câu / batch vì batch ≤ 30s). Lỗi dựng ghi `dong_cache_meta.loi` / `loi_luc` (0022).
- Phần "bây giờ" (giờ từng giai đoạn, trễ hạn, `tinh_trang` theo dõi) KHÔNG nằm trong sig: dòng `mo = 1` tính lại mỗi request từ `nguon_now`
  (`ketQuaGd` của lib/giaiDoan + `tinhTrangBayGio` của lib/theoDoi — dùng chung với đường cũ).
- `GET /so-don-hang?eo_id=` / `/xem/eo/:id/bo-sung` / `/xem/linh-kien` đọc đúng các dòng cần (`dongCacheTheo`). FE LK đặt + báo cáo giai đoạn:
  `lib/sdhCache.ts` giữ danh sách trong IndexedDB, gọi `?seq=&epoch=` → chỉ nhận dòng đổi + `now` của dòng mở. Cache lỗi → tự rơi về cách cũ.
- Thêm trường vào dòng /so-don-hang: sửa `xayDongSdh`; trường phụ thuộc thời gian: thêm vào `NOW_KEYS` + `phanBayGio`.

## v0.073 khác

- `DongLink po`: không có dòng đặt nhưng biết mã PO (chứng từ chưa khớp) → popup mã LK **lọc theo PO** (`openPart(ma, po)`, badge "trong PO",
  nút ⇄ xem tất cả). Popup mã LK, tab Lịch sử EO / đặt hàng có cột "Mã LK trong PO" (DongLink).
- Popup PO, bảng linh kiện = `DataTable` (lọc / sắp xếp kiểu Excel trên máy), mặc định ẩn dòng hủy / từ chối (tick "Xem cả đơn hủy"),
  dòng còn thiếu lên đầu, thiếu nhiều trước.

## Nhật ký gọn (v0.074, `components/NhatKyGop.tsx` + `gopLienTiep` ở `lib/gopTrung.ts`)

Nhiều nhất trên production (2026-11-08): ADD_ITEM ~7.9k, UPDATE_PLAN ~7.6k, ADD_PLAN ~3.2k — ghi theo loạt (tạo PO / cập nhật kế hoạch hàng loạt).
Hiển thị: mục LIÊN TIẾP cùng loại + cùng người (+ cùng PO ở popup mã LK), cách nhau ≤ 2 giờ → 1 dòng "×n" + khoảng thời gian + tóm tắt
(mã LK), "▾ Xem n mục" mở từng mục. Bình luận không gộp. Dùng ở popup PO (Nhật ký xử lý, tối đa 1.500 mục trước gộp) và popup mã LK.
Dữ liệu event_log không đổi. `gopTrung` (trùng hệt) vẫn chạy trước.

## ETX nhân sự

Danh bạ nhân sự kéo từ ETX (`lib/etxNhanSu.ts`, `routes/etxNhanSu.ts`, tab "ETX nhân sự" ở Cài đặt › Người dùng),
**chỉ bấm tay** (không cron). Liên kết `users` ↔ `etx_nhan_su` theo Gmail hiệu lực = `gmail_gan_tay` (Admin gán;
`''` = chủ động bỏ liên kết) nếu có, ngược lại Gmail ETX. Chỉ đồng bộ **họ tên + chức danh** — `users.vai_tro`
vẫn gán tay. Nghỉ việc (on→off) tự khoá tài khoản liên kết (trừ BOOTSTRAP_ADMIN). Secret `ETX_HR_API_KEY` dùng
chung key với `../../linh-kien-app`.

## Trạng thái

Đã lên production (xem `frontend/src/version.ts`). Phase 1–4 + UAT báo cáo xong; tài liệu hướng dẫn KH cung ứng
ở `../huong-dan/`. Còn mở: gộp chuỗi EO copy (`CPMH-`/`Copy-` → EO gốc, Phase 2b — chỉ ảnh hưởng màn chi tiết EO,
không ảnh hưởng báo cáo); nút "Rút phiếu" thẩm định (backend có, UI chưa có).
`../CHOT_OPEN_QUESTIONS.md` giữ trạng thái các quyết định nghiệp vụ.

Local dev trên Windows: `wrangler dev` mồ côi giữ cổng 8790 / khóa `.wrangler/state` — tìm tiến trình
`node … wrangler … dev` rồi `taskkill /F /T /PID <pid>` (chỉ kill `workerd.exe` thì wrangler sinh lại ngay).
`.wrangler/state` hiện là bộ dữ liệu demo cho ảnh chụp hướng dẫn; bản DB migrate gốc ở `.wrangler/state.bak-*`.

## Nhận việc từ Trợ lý Mây (tự sửa)
- Issue gắn nhãn `may:tu-sua` là việc do Trợ lý Mây chuyển sang, mã `MAY-xxxxx` ở tiêu đề. Sửa ĐÚNG phạm vi mô tả.
- Kiểm tra bắt buộc trước khi mở PR: `npm run build` (eslint chạy trước; đỏ = dừng). Flutter: `flutter analyze && flutter build web`.
- Nhánh `may/may-xxxxx`, PR vào `main`, tiêu đề bắt đầu bằng mã, mô tả tiếng Việt (nguyên nhân · cách sửa · cách thử), ghi `Closes #<issue>`.
- KHÔNG BAO GIỜ: sửa `firestore.rules`/`storage.rules`/hàm `hrLink`/secrets; chạy `firebase deploy` trần; đổi tính năng ngoài issue; xoá dữ liệu.
- Không chắc / cần người quyết: bình luận `MÂY: CẦN NGƯỜI` + lý do rồi dừng.
- Deploy do workflow `may-deploy` làm sau khi được duyệt — KHÔNG tự deploy trong lúc sửa.

<!-- may-ba-lan -->
## Ba làn xử lý của Trợ lý Mây (Giám đốc chốt 18/11/2026 — áp dụng VĨNH VIỄN cho app này)
Mỗi việc Mây giao thuộc MỘT trong ba làn. Khi viết ý tưởng / BRD, dòng đầu ghi `**Làn:** nhanh | thường | đầy đủ — <lý do 1 câu>`.
Mây xếp sai thì app ghi đúng làn: app ghi **nhanh** → Mây chuyển ngay sang làn nhanh (không đợi duyệt).
- **Làn nhanh** — xử lý trọn, KHÔNG qua duyệt, vài phút là xong (như Giám đốc chat trực tiếp với phiên này):
  lệnh của Giám đốc · cấp / sửa / thu hồi quyền cho người cụ thể · dữ liệu sai / trùng / kẹt (huỷ mềm, mở lại, đẩy lại, sửa trường có bằng chứng) ·
  thêm / sửa danh mục, cấu hình · lỗi rõ ràng sửa nhỏ không đổi luật · hỏi cách dùng (app đã làm được → hướng dẫn Cách 1 / Cách 2) · lấy số liệu.
  Cách làm: tra dữ liệu thật → ghi dữ liệu qua khối `may-thao-tac` (Mây tự ghi, lưu trước/sau) → sửa luôn nguyên nhân nếu là lỗi mã →
  kiểm → `## BÁO CÁO KẾT QUẢ` (Đã làm · Vì sao bị · Đã sửa · Không đụng tới). Cấp quyền: khai `cap_quyen` { nguoi, vai, vai_cao }.
- **Làn thường** — cải tiến nhỏ (thêm cột / bộ lọc / nút, đổi hiển thị, sắp xếp): ý tưởng + cách làm MỘT bản cụ thể, Giám đốc duyệt 1 lần là làm luôn.
- **Làn đầy đủ** — đổi luật / cách tính, tính năng lớn, đụng tiền / lương / thưởng / công nợ, phân quyền cả nhóm / chức danh, xoá thật,
  hồ sơ nhân sự, Upload Lada: đủ các bước ý tưởng → BRD → thẩm định → Giám đốc duyệt.
Phân vân giữa hai làn → chọn làn CAO hơn (an toàn hơn).

<!-- may-loi-du-lieu -->
## Máy chạy sai luật đã chốt = LỖI, sửa luôn (Giám đốc chốt 22/11/2026 — áp dụng VĨNH VIỄN)
- Dữ liệu / kết quả máy tạo ra sai so với luật Giám đốc đã chốt (đếm sai, chia sai người, lọc sai nhóm…) là **lỗi** → **làn nhanh**:
  sửa cho đúng luật đã chốt, chạy lại hoặc đếm số bản ghi bị sai, báo NGẮN (lỗi gì · vì sao · đã sửa · bao nhiêu bản ghi). Không đụng dữ liệu
  đã đẩy sang hệ thống ngoài (Lada…) — chỉ liệt kê để người điều phối xử lý.
- KHÔNG biến lỗi thành đề xuất đổi luật, KHÔNG hỏi lại Giám đốc điều luật đã chốt, KHÔNG viết dài theo khuôn làn đầy đủ.
- Người báo hỏi thêm việc khác trong cùng báo cáo → ghi 1 dòng "Tách việc riêng: …", không gộp vào bản sửa lỗi.

## Menu 3 cấp + Vi phạm bảng là chính + Lỗi đối tác / nội bộ (v0.129, 27/11/2026)

- `frontend/src/lib/nav.ts`: `NavItem.children: NavCon[]`, `NavCon.con: NavCap2[]` (cấp 2), `dem` = khoá số đếm (`"chip"` hoặc `"chip:moc"` → `GET /api/eo/dem`),
  `demDo` = số đỏ, `anRong` = ẩn cấp 2 khi 0. Cấp 2 nhóm PO sinh từ `MOC_PO_MENU` (khớp `MOC_PO` backend `routes/eo.ts`).
- `AppShell`: `conActive(to, cuaMinh)` — mục KHÔNG có `?query` chỉ sáng khi không mục có query nào khác (toàn NAV, trừ cấp 2 của chính nó) khớp URL
  (vì `/don-hang` nằm ở 2 nhóm: Theo LK và Báo cáo đặt LK `?tab=bao-cao`). Nhóm đang xổ lưu `localStorage["nav-xo"]`. Badge menu gốc = tổng `viec-can-lam` theo đường dẫn các menu phụ.
- `/api/eo/dem` thêm `theo_moc: Record<chip, Record<moc, number>>` (gồm `tat_ca`); `CHIP_EO.loi_doi_tac / loi_noi_bo` (`vp.ncc_mo / nb_mo > 0`);
  `COT_EO.ben_loi` (chọn: "Lỗi đối tác" / "Lỗi nội bộ" / "Không có lỗi"; giá trị mảng — `tuyChon` đã làm phẳng mảng).
- `lib/maLoi.ts benLoi()` = `BEN_SQL` bản JS — đổi 1 chỗ phải đổi cả 2. `dsLoiDayDu` gắn `ben` mỗi lỗi; `VpPo` thêm `ncc, nb, ncc_mo, nb_mo` (đếm vi phạm gộp, bên = dòng đại diện).
- `EoListInner`: `?moc=G1|G2` → lọc cột `trang_thai`. `DieuHanh` tab = `?tab=` (mặc định `bang` không ghi). `CaCeo` mã = `?ma=`. Đổi nhãn "Ca tồn CEO" → "PO tồn CEO" (cả `viecCanLam`).
- `ViPham`: bỏ KPI grid / banner / Card lọc; `TT_DEF` (cho, vi_pham, mo, xl, da, tu_dong) + `KPI_DEF` gộp 1 `<select>` giá trị `tt:x` / `kpi:x`; `?ben=` (mặc định tt `mo`),
  `?qt=` (nhiều, nối `|`); lọc còn lại = `locCot` của DataTable (bảng Theo lỗi điều khiển ngoài để `?ma=` / `?nguoi=` / "Xem lỗi" / "Xem chi tiết" đặt được). Excel bảng Theo lỗi
  xuất theo cả lọc cột (`locVaSap`).
- Local: cổng 8790 bị app khác chiếm → chạy worker `--port 8791` + vite với `API_PORT=8791` (`frontend/vite.config.ts`).

## Gộp Tổng quan + Điều hành (v0.130, 27/11/2026)

- `pages/Dashboard.tsx` (route `/`) = `ViecCanXuLy` + `QuanLyPanel` + `<DieuHanh nhung />`. `DieuHanh({ nhung })`: bỏ `PageHeader` khi nhúng; tab `xu_huong` render
  `pages/dieuhanh/XuHuongEo.tsx` (biểu đồ cũ của Tổng quan, query `dash-summary`). Bỏ `TrachNhiemLanhDao` (trùng tab `bang`).
- `App.tsx`: `/dieu-hanh` → `ChuyenHuong to="/"` (giữ query). Menu cấp 2 = `/?tab=…` (`lib/nav.ts`); tiêu đề `/` = "Tổng quan & điều hành".

## Popup chi tiết 2 khu + PO tồn CEO bảng là chính (v0.131, 27/11/2026)

- `components/quickview/QuickView.tsx`: `useAnPhu()` (localStorage `qv-an-phu`), `KhuTieuDe` (`.qv-khu.chinh|phu`), `CotPhu` (khu phải, thu gọn = nút dọc `.qv-phu-thu`).
  Mọi lớp `.qv-panel` 95vw × 95vh. CSS `theme.css`: `.qv-body.an-phu`, `.qv-quytrinh` (luồng tiến trình đầu khu chính, max 45vh), `.qv-phu-sec`.
- Popup: `QuyTrinh` chuyển từ `.qv-head` vào đầu khu chính; KPI + cảnh báo chuyển sang khu phải (không còn trong "Xem chi tiết").
  EO: bỏ tab `duyet` / `mail` (khối "Đang chờ duyệt" = approvals PENDING của lần trình PENDING). Đơn hàng: bỏ tab `ncc` (`LuongTraoDoiNcc` không còn dùng trong popup);
  `LichSuDong({ boLoi })` ẩn mục "Giải trình & vi phạm" (chỗ khác — Vi phạm, LichSuModal — vẫn hiện đủ).
- `pages/CaCeo.tsx`: bỏ thẻ / ô số; state `khongThuc`, `tim` (lọc tại chỗ không dấu); `muc` (Rất hot / Giảm hot) là nút; mã CEO = `?ma=` + `<select>`.

## Chi tiết vi phạm dạng popup 2 khu + PO theo giai đoạn tồn lâu nhất (v0.132, 27/11/2026)

- `ViPham.tsx ChiTietViPham`: tự dựng `.qv-overlay/.qv-panel` (z + Esc qua `lib/lop useLop / laTrenCung`), `QvHeader`, `KhuTieuDe`, `CotPhu`; luồng ngang mốc tự vẽ
  (trạng thái `qua | dang | chua | bo | xau`). `LichSuDong boLoi`. Tiêu đề mục `H` trong `LichSuDong` = chữ nhạt 500.
- `routes/eo.ts`: `COT_EO.trang_thai.gt = mocPo(r)[0]` (trước: cả mảng mốc) và `/dem theo_moc` đếm `mocPo(r)[0]` — 1 PO 1 giai đoạn. `mocPo` vẫn trả mảng (thứ tự `MOC_PO`) cho chỗ khác.
- Popup PO tab Linh kiện: ô "Xem cả đơn hủy" nằm trong `.qv-toolbar`; `khungCao` bảng `calc(95vh - 330px)`; `.qv-toolbar` padding 5px.

## Tách lại Tổng quan / Điều hành (v0.133, 27/11/2026)

- Bản gộp v0.130 bị chủ hệ thống phản hồi "chọn menu phụ nhưng báo cáo không thay đổi" → nguyên tắc: **menu phụ / cấp 2 phải đổi nội dung CHÍNH của màn**; không đặt cấp 2 cho
  phần nằm dưới cùng của 1 trang dài. `/` = `ViecCanXuLy` + `QuanLyPanel` + `XuHuongEo` (`/?tab=` → `Navigate /dieu-hanh?tab=`); `/dieu-hanh` = `DieuHanh` (bỏ tab `xu_huong`).

## Điều hành: tab "tong" (v0.134, 27/11/2026)

- `DieuHanh` Tab thêm `tong` (mặc định, luôn ghi `?tab=` lên URL): khối Kết luận nhanh / ô sức khoẻ / `LuongGiaiDoan` chỉ render khi `tab === "tong"`; Card bảng chỉ khi khác `tong`.
  `chonTc(k)` luôn đặt tiêu chí + chuyển `nong` (không bật / tắt). Menu cấp 2 đầu tiên `/dieu-hanh?tab=tong`.
- v0.135: bỏ hàng chip tab trong Card bảng → `<select>` tab đầu `FilterBar`; `DataTable` prop `congCu` (nút / ⓘ cùng hàng ô tìm) — dùng ở DiemNong, BangNguoi.

## Popup đơn hàng đủ thao tác dòng — nút "✎ Sửa đơn ▾" (v0.138, 27/11/2026)

- Yêu cầu: "phiên gần đây tôi có yêu cầu sửa UI chi tiết, nhưng AI đã làm mất hết các chức năng trên UI. ví dụ chức năng sửa lại số lượng đặt không thấy đâu cả. check lại toàn bộ".
- Rà v0.129 → v0.137: không thao tác nào bị xoá code — v0.131 chỉ bỏ 3 tab trùng nhật ký (PO: Quy trình duyệt, Mail & push; đơn hàng: Trao đổi NCC), nội dung vẫn ở khu
  "Tiến độ · lịch sử" (sự kiện duyệt kèm ý kiến, push, mail gửi / nhận). Thiếu thật: popup **đơn hàng** (`DongQuickView`) chưa từng có Sửa SL đặt / Thay mã / Duyệt–Từ chối
  dòng sau BH — các việc này chỉ nằm trong menu ⋯ của dòng ở bảng Linh kiện popup PO, nên mở đơn hàng thì không thấy.
- Sửa: `DongQuickView` thêm `MenuXo` có chữ "✎ Sửa đơn ▾" (prop mới `nhan` của `MenuXo`) gồm QtyModal / SuaThongTinDongModal / ReplacePartModal; nút Duyệt dòng / Từ chối dòng
  khi `post_issue_status = PENDING` và dòng chưa kết thúc. Quyền: `quyenEo` với `eo_trang_thai`, `final_approver_email` lấy từ `GET /theo-doi/dong/:id` (route thêm cột
  `ghi_chu, crm_id, order_id, post_issue_status, part_code_goc, e.trang_thai eo_trang_thai, e.final_approver_email`). Lưu xong `invalidateQueries()` toàn bộ (SL đổi ảnh hưởng PO, danh sách, báo cáo).
- Luật: popup đơn hàng và menu ⋯ dòng ở popup PO phải luôn cùng bộ thao tác — thêm thao tác dòng mới thì thêm ở CẢ HAI nơi.

## Lỗi R5 về đúng người duyệt ở Việc của tôi (v0.136, 27/11/2026)

- Chủ hệ thống: "lỗi phê duyệt chậm thì là do người được yêu cầu phê duyệt giải trình. và tính lỗi cho người cần phê duyệt."
- `routes/viecCuaToi.ts` `giaiTrinhCuaToi(env, email, tatCa, dongCua)`: tính lại `so_loi_cho_gt` / `loi_qt_cho` / hạn chỉ trên lỗi người xem phải giải trình —
  non-R5 thuộc dòng "của tôi", R5 khi `lower(ai_email) = me` (phạm vi tất cả: mọi R5). Dòng R5 ngoài phạm vi theo dõi lấy từ `layDongTheoDoi('tat_ca')`, PO chưa ban hành đọc thẳng `eo_item`.
  Người không `canEditPlan` (chỉ duyệt) vẫn nhận mục giải trình với R5 của mình.
- `viecCanLam` "Lỗi chờ giải trình (dòng)": bỏ dòng chỉ có R5 (trừ người xem toàn bộ). R5 của người duyệt đã tính ở mục 4b.
- Giải trình R5: `/theo-doi/giai-trinh` và `/vi-pham/giai-trinh-nhieu` ép `ai_ma = NGUOI_DUYET`, `ai_email` = của lỗi (cả `tl_giai_trinh` lẫn `tl_loi`).
- FE `GiaiTrinhModal`: ẩn R5 không phải của mình (trừ Admin), R5 khoá Do ai + người cụ thể. `ViecCuaToi` mục ④: dòng chỉ R5 không có checkbox, "Giải trình cả nhóm" bỏ dòng chỉ R5.
- v0.137: `giaiTrinhCuaToi` trả thêm `nguoi_duyet_r5` (LEFT JOIN users theo `ai_email` của R5, họ tên hoặc email); FE `loaiLoi()` hiện "chậm duyệt — lỗi của <tên>", Excel thêm cột.

## Màn "Lỗi theo PO" (v0.138, 27/11/2026)

- Giám đốc: "Ko đạt… 1s phải biết ngay mắc lỗi gì… lỗi đối tác / nội bộ… lọc theo mã lỗi… đơn giản hoá" (nguyên văn ở nhat_ky_lam_viec.md).
- BE `routes/loiPo.ts` `GET /api/loi-po`: `dsLoiDayDu` (bỏ `tu_dong = CU`) + `layDongTheoDoi('tat_ca')` + `layGiaiDoan`. Trả `dong[]` gọn (i, e, po, lk, ncc, nguoi_dat, gd, dat, ve, thieu)
  và `loi[]` gọn (ma, ten, gd = buoc, ben, ai, tt CHO/VI_PHAM/DA_GT/KHAC_PHUC, ngay). ai: bên NCC = "NCC · <doi_tac>", nội bộ = họ tên `nguoi_vp`.
  Dòng có lỗi R5 ở PO chưa ban hành (ngoài theo dõi) dựng tối thiểu từ bản ghi lỗi (gd G3). Phạm vi = màn Vi phạm (`phamVi`).
- FE `pages/LoiTheoPo.tsx`: lọc trên URL (`ben ma gd ncc ai tt xem het`, chọn nhiều nối "|"), gom phía FE. Giai đoạn PO = giai đoạn sớm nhất còn dòng.
  Đáp ứng = Σ min(về, đặt) / Σ đặt. Kiểu Apple: KPI nền #f5f5f7 r16 không viền, segmented 4 cách xem, viên thuốc, cam = đối tác, tím = nội bộ, đỏ = vi phạm.
- Menu: `nav.ts` mục gốc "Lỗi theo PO" (icon trend) ngay dưới Việc của tôi; route `/loi-po` trong `App.tsx`.
- v0.139 (Giám đốc duyệt demo `../demo-loi-theo-po.html`: "Giữ như demo"): `pages/loiPo/PopupPo.tsx` — `PopupPo` (popup chi tiết PO, z theo `useLop`, Esc đóng lớp trên cùng),
  `DsThe` (thẻ thay bảng), `useHep` (matchMedia < 980px). Hằng số + `ChipMa` / `SoBen` / `DapUng` / `gdSomNhat` chuyển sang `lib/loiPo.tsx`.
  Lưu ý: `theme.css` có luật mobile ép `grid-template-columns` inline về 1 cột (`!important`) → khối 2 cột trên điện thoại dùng flex-wrap, không dùng grid.

## Giao diện kiểu Apple toàn app (v0.140, 27/11/2026)

- Chủ hệ thống: "chuyển đổi toàn bộ giao diện app sang skill apple đang lưu" (skill `giao-dien-apple`, ~/.claude/skills).
- Nguồn duy nhất vẻ ngoài: `frontend/src/theme.css` — GIỮ tên biến cũ, đổi giá trị: `--brand-yellow-btn` = cam #ff9500 (nghĩa "đang chọn / đang lọc", vd `borderColor` inline của ô lọc
  → CSS đổi thành vòng cam), `--brand-yellow` = xanh #0071e3 (chấm / nhấn), `--link-amber` = xanh link, `--sidebar-bg` / `--glass` kính mờ, `--shadow` / `--shadow-lg`, `--font` hệ thống.
  Lớp mới: `.seg` (segmented, nút `.on`), `.ptabs`, keyframes `ap-in` / `ap-sheet`.
- Màn mới: dùng `.btn` / `.btn.primary` (1 nút chính / vùng) / `.input` / `.card` / `.seg`; KHÔNG viền 1px quanh thẻ / ô con, KHÔNG viền màu dày; màu hệ thống iOS (#ff3b30 / #2fb350 / #ff9500 / #0071e3 / #af52de).
- Mobile: `[data-modal] > .card` thành bottom-sheet (CSS); luật cũ ép lưới inline về 1–2 cột (< 768px) vẫn giữ.
- v0.141: **Bẫy `backdrop-filter`**: phần tử có backdrop-filter / transform / filter là "khung chứa" của con `position: fixed` → menu / hộp nổi phải render qua `createPortal(document.body)`
  (đã làm cho `MenuXo`, hộp lọc cột `DataTable`). Thêm popup nổi mới bên trong popup PO / thanh trên → dùng portal.
  `QuickView.openEo(id, { loi: true })` → `EoQuickView` prop `locLoi` (lọc sẵn LK có lỗi).
- v0.142: menu "Lỗi theo PO" 3 cấp (`nav.ts` GD_LOI / MA_LOI_MENU / maLoiCua); số đếm `GET /api/loi-po/dem` (khoá "" / NCC / NOI_BO / CHO / VI_PHAM / "gd|G5" / "NCC|ER.MH-004"),
  AppShell `demCua` đọc khoá "loi:…" từ query `loi-po-dem`. Thêm mã lỗi ghi tay mới → bổ sung MA_LOI_MENU.
- v0.143: **Mốc 20/11** `LOI_TINH_TU` (routes/loiPo.ts, dùng lại ở routes/xemNhanh bo-sung → trường `tinh`). Màn Lỗi theo PO: `locTru([...chiều])` = lọc trừ chiều (ô số / dải giai đoạn
  kiểu lọc chuẩn). **Gộp popup**: xoá `pages/loiPo/PopupPo.tsx`, còn `pages/loiPo/DsThe.tsx` (thẻ điện thoại); bấm PO → `qv.openEo(e, { loi: [item ids dính lỗi đang lọc], moTa })`,
  `EoQuickView` props `locLoi` (boolean | number[]) + `moTaLoc`; bo-sung lỗi có `ben` (benLoi), `nguoi_vp`, `tinh`.
- v0.144 popup PO gọn: `QuyTrinh` thu gọn = `.ttq-gon.ap` (CSS cuối theme.css), `onChonNut(k, ids)` (ids = item_id dòng đang dừng, tinhNut().dang), `chon` = mốc đang lọc;
  EoQuickView state `locGd`; bảng LK bọc `.qv-lk` (dòng 34px, nowrap); `.qv-panel` animation `ap-hien` (chỉ opacity) để kích thước luôn 95vw × 95vh.
- v0.145 popup PO: `QuyTrinh.onChonNut(k, ids, kieu)` (kieu dang | loi | qua, `KIEU_TXT`), `.qv-loc` (bộ lọc cột trái), `.qv-scroll.lk-mode` + `.dt-trang` (DataTable thanh phân trang có class) để ghim đáy,
  `.qv-head.po/.don/.lk`, `.qv-panel` 98vw × 98vh; EoQuickView state `xemTq` (tab Tổng quát ở cột phải, CotPhu tieuDe = "Nhật ký xử lý (n)").
- v0.146: DataTable prop `rowClass(row)` (tô màu dòng; lớp `r-huy` / `r-xong` / `r-tre` ở theme.css — dùng lại cho bảng khác). `lib/loiPo` `ttPoCua(ttEo, dongCuaPO)` / `ttDong` / `TT_PO`.
- v0.147: CEO trong popup PO — `dongCeo` (theo_doi.ceo_ly_do), huy hiệu tiêu đề + cột "ceo" + lọc `chiCeo`; canh_bao CEO có `loai: "CEO"` (xemNhanh). Khi làm gọn bảng đừng bỏ dấu hiệu CEO.
- v0.148: `LOI_TINH_TU` gốc ở `lib/theoDoi.ts` (routes/loiPo re-export). Dùng ở: tuGiaiTrinh (AUTO:CU), nhacSapHetHan, baoCaoLoi.laViPham, loiPo, xemNhanh `tinh`. `VP_CU_TRUOC` (01/11) chỉ còn cho ghi R4 "tồn".
  Migration 0029 (vi phạm mốc < 20/11 → AUTO:CU + event BO_LOI_TRUOC_20_11).

## v0.149 — Popup đơn hàng gọn (28/11/2026)

- `components/quickview/DongQuickView.tsx`: bỏ state `tab` / `tim` + thanh `qv-tabs`; bỏ bảng "Chi tiết giai đoạn" (luồng `QuyTrinh` đã có mốc, giờ, hạn); kế hoạch + phiếu nhập AMIS là khối cố định;
  khu phụ `CotPhu` tiêu đề "Nhật ký xử lý" + chip `xemTq` (Tổng quát = Kpi, Nhật ký = `LichSuDong boLoi`, mặc định Nhật ký) — giống EoQuickView v0.145.
- `components/BangViPhamDong.tsx` (mới, chỉ cho 1 dòng): khoá gộp `buoc|ma_loi|người`, trạng thái từng kỳ lấy nặng nhất theo `MUC_TT`, `dem_tt` hiển thị số đếm; người = `ai_ma`/`ai_email`
  → giải trình thật → `AI_MAC_DINH` (+ tên NCC / người đặt). BO_QUA bỏ khỏi bảng. Không lỗi → `null`. Popup PO vẫn dùng `BangLoiTheoBuoc` (có CEO 2xx, trễ hạn 3xx).

## v0.150 — Bảng popup đơn hàng vừa khung (28/11/2026)

- `theme.css` `.qv-gon`: `table-layout: fixed; width: 100%`, td nowrap + ellipsis, `.clip` max-width 100%, tiêu đề cho xuống dòng; `.qv-don-kh` (khối kế hoạch, max 38%) +
  `.qv-don-vp` (flex 1) trong `qv-scroll lk-mode`. Cột DataTable dùng `width` theo % (tổng 100) thay `maxW` px. Bảng vi phạm bọc `.qv-lk` → `.dt-trang` ghim đáy, pageSize 10.
  Muốn áp kiểu này cho bảng khác trong popup: bọc `.qv-gon` + đặt `width` % cho cột (bảng HTML thường dùng `<colgroup>`).

## v0.151 — Bảng gọn cho popup PO + popup mã LK (28/11/2026)

- `theme.css` `.qv-bang`: con trực tiếp `flex: none`, `.tbl-wrap` flex 1 cuộn, `.dt-trang` ở đáy → bọc tab bằng `<div className="qv-scroll lk-mode"><div className="qv-bang qv-gon">…</div></div>`.
- Quy tắc bề rộng cột trong `.qv-gon`: cột ngày / số / thao tác đặt `width` px (đủ chữ, vd ngày dd/mm/yy 66–70px), cột chữ dài đặt % — đặt toàn % thì ngày bị bóp còn "13/…".
  Thêm `minWidth` DataTable cho bảng nhiều cột (LK PO 860, EO của mã 1000) để màn hẹp kéo ngang thay vì bóp nát.
- `lib/format` `ngayNgan` (dd/mm/yy). `TabKeHoach` prop `gon` (W_KH_GON, 10 dòng), `BangLoiTheoBuoc` prop `gon` (W_GON, 10 dòng, trả fragment để `.qv-bang` thấy `.tbl-wrap`).
- `PartQuickView`: 4 bảng HTML → DataTable (`colsKho`, `colsEo`, `colsAmis`, `colsLoi`), vẫn lọc ô tìm bằng `khopTim(tim)` trước khi đưa vào bảng.

## v0.152 — Admin mở lại EO đã hủy (28/11/2026)

- `routes/eo.ts` `POST /:id/reopen`: Admin only (`ADMIN_ONLY`), `REASON_REQUIRED`, claim `UPDATE ... WHERE trang_thai = 'CANCELLED'` (0 changes → 409 `BAD_STATE`).
  Đích = `approval_code ? 'ISSUED' : 'DRAFT'` (approval_code chỉ gán lúc ban hành ở `approvals.ts`). Xoá `cancelled_by/at/cancel_reason`; event `REOPEN_EO`
  (before = thông tin hủy cũ). Có mã PO → `recomputeMatch` + bump `eo`,`amis`. Lần trình cũ (eo_submission CANCELLED) không khôi phục — EO về DRAFT thì gửi trình mới.
- FE: `quyenEo.canReopen`, `ReopenModal` (`pages/eo/eoActions.tsx`), nút ở `EoQuickView`; `eventLabels` REOPEN_EO.

## v0.153 — Ghi chú rộng + nội dung giải trình trong nhật ký popup PO (28/11/2026)

- `EoQuickView` `W_LK`: gd 10%, ma 16%, ceo 4%, ncc 7%, gc 12%.
- `tl` (nhật ký): mục lỗi DA_GIAI_TRINH ghép `b.giai_trinh` theo `tl_loi.giai_trinh_id` → "Nội dung: “…” — ten(created_by) | hệ thống, ngayGio" (unique theo noi_dung, tối đa 3).
  `theme.css` `.qv-tl .d` thêm `white-space: pre-line` (text nhật ký dùng "
" để xuống dòng).

## v0.154 — Nút Giải trình sáng lên nhắc người cần giải trình (28/11/2026)

- `lib/giaiTrinh.tsx` `loiCuaToi(loi, email, nguoiDat?)`: CHO_GIAI_TRINH và `(ai_email || nguoiDat(l) || l.nguoi_dat) === email` (khớp backend `NGUOI_LOI_SQL`).
- `theme.css` `.btn.nhac-gt` (đỏ #ff3b30 + `ap-nhip-do`, reduced-motion tắt). Dùng ở `EoQuickView` (soLoiToi, dongToi → `BangLoiTheoBuoc dongToi`),
  `DongQuickView` (soLoiToi, `BangViPhamDong nhac`), `PartQuickView` (dongToi: nút "!" colsEo + nút Giải trình colsLoi). Nút mới cần nhắc giải trình → dùng lại class này.

## v0.155 — "Lỗi theo giai đoạn" thành menu phụ (28/11/2026)

- `lib/nav.ts`: menu phụ `/loi-po?xem=gd` "Theo giai đoạn" (con: GD_LOI → `/loi-po?xem=gd&gd=Gx`); "Theo PO" bỏ con.
- `pages/LoiTheoPo.tsx`: `xemGd = xem === "gd"` → hiện Card biểu đồ giai đoạn; `xem` nội bộ coi "gd" là "po" (bảng, xuất Excel, tab Theo PO đều như Theo PO).

## v0.156 — Cấp 2 giai đoạn dưới "Cần giải trình" (28/11/2026)

- `routes/loiPo.ts` `/dem`: thêm khoá `${ttLoi}|gd|${buoc}` (dùng được cho VI_PHAM… nếu cần thêm menu tương tự).
- `lib/nav.ts`: `GD_TEN_LOI` dùng chung; `GD_LOI_CHO` (to `/loi-po?tt=CHO&gd=Gx`, dem `loi:CHO|gd|Gx`, anRong) làm `con` của "Cần giải trình".

## v0.157 — Bề rộng tối thiểu cho bảng gọn (28/11/2026)

- **Luật** (chủ hệ thống): bảng gọn chỉ HẠN CHẾ cột quá dài, KHÔNG ép bảng vừa khung; mỗi cột phải có bề rộng tối thiểu đọc được, thiếu chỗ thì kéo ngang.
- `DataTable` prop `coSo` (px): `width: "x%"` → `x% * coSo` px; minWidth bảng = tổng px (cột không width tính 80). `.qv-gon` (table-layout fixed, width 100%) giãn tỷ lệ khi khung rộng.
  Bảng gọn mới trong popup: đặt width % như cũ + truyền `coSo` (thường 1000–1500) thay vì `minWidth` cứng.
- Đang dùng: EoQuickView LK 1500 (act có nút duyệt 212px), TabKeHoach gon 1100, BangLoiTheoBuoc gon 1200, BangViPhamDong 1200, PartQuickView kho 1000 / eo 1500 / amis 900 / loi 1000.

## v0.158 — Bỏ dải biểu đồ giai đoạn ở Lỗi theo PO (28/11/2026)

- Chủ hệ thống: "bỏ chỗ này vì đã filter ở menu rồi". `pages/LoiTheoPo.tsx` bỏ Card biểu đồ + `theoGd` / `maxGd` / `loiGd` / `xemGd`; `?xem=gd` vẫn = bảng Theo PO.
  Đừng thêm lại biểu đồ giai đoạn ở màn này — lọc giai đoạn đi bằng menu cấp 2 (`GD_LOI`, `GD_LOI_CHO`).

## v0.159 — Mã PO nổi bật, popup LK 95%, cột Lý do PS, số đếm menu (30/11/2026)

- **Luật hiển thị** (chủ hệ thống): mã PO = `approval_code` (3TDO) là định danh CHÍNH (to / đậm / link); `eo_code` (EO-) chỉ là ID tra cứu (nhỏ, mờ). Chưa ban hành
  mới dùng EO- làm chính. Màn / bảng mới theo mẫu `approval_code || eo_code` + dòng phụ EO-.
- `QuickView` `LopXemNhanh nho` (loai dong) → `.qv-panel.nho` 95% (mobile vẫn 100%).
- Cột "Lý do PS" = `eo_item.reason` (FE dong theo dõi: `ly_do_ps`; loiPo: `ly`). Thêm ở EoQuickView (W_LK ly 7%), TabKeHoach (W_KH_GON ly 8%), PartQuickView colsEo (tách khỏi gc), LoiTheoPo cotLk.
- AppShell: số đỏ menu gốc = tổng `viec-can-lam` theo đường dẫn nhóm — ẩn khi nhóm đang xổ, title liệt kê `label: count`. Đừng đổi thành tổng menu con (khác nghĩa).
- `/api/eo/dem` `theo_moc.ceo_ma[ma]` = số ca (eo_id + mã) chưa DA_XONG (lib/caCeo gomCaCeo); nav khoá `ceo_ma:ER.MH-20x`.
- Phạm vi đếm: `/api/eo/dem` (menu Đơn PO) = toàn hệ thống; `viec-cua-toi` / `viec-can-lam` = phạm vi của người xem.

## v0.160 — Hai màu nhắc việc: đỏ đã lỗi / cam sắp lỗi (30/11/2026)

- **Luật màu** (chủ hệ thống): ĐỎ #ff3b30 = đã thành lỗi (cần giải trình / đã trễ); CAM #ff9500 = sắp thành lỗi (còn hạn). Màn / nút nhắc việc mới theo luật này.
- `viecCanLam.ts`: `Muc.loi` / `Muc.sap`; `MUC_DA_LOI` = vi_pham, ceo; theo_doi tách theo dòng (loiCho ∪ TRE_NDK = đỏ). Response thêm `loi`, `sap` tổng.
- `AppShell` `loiSapOf(duongGoc(n))` → 2 huy hiệu; `ViecCuaToi` hằng `DO` / `CAM`, `daLoi = giai_trinh + tre`; theme `.btn.nhac-sap` (+ `.on`).
- `EoQuickView` `dongSap` (td.ap_dung && nguoi_dat = me && CHO_NDK | QUA_HAN_NDK) + state `chiSap` lọc bảng LK; `DongQuickView` nút ngày DK theo tinh_trang dòng của mình.

## v0.161 — Mốc chỉ đếm lỗi chờ GT, gộp lỗi đã xử lý, hộp Ngày hàng về gọn (30/11/2026)

- `TienTrinh` QuyTrinh: `.ttq-loi` = `n.loiCho` (chỉ CHO_GIAI_TRINH); tieuDeMoc ghi chờ / đã xử lý; `chonCua` ưu tiên dòng có lỗi chờ.
- `DongQuickView` state `locBuoc` + `onChonNut` → `BangViPhamDong locBuoc / onBoLoc` (lọc `m.buoc`), rowClass r-tre cho CAN_GT / VI_PHAM.
- **Luật** (chủ hệ thống): bảng lỗi / vi phạm mặc định chỉ hiện lỗi CÒN VƯỚNG, lỗi đã xử lý gộp sau nút "Xem n lỗi đã xử lý". `BangViPhamDong` conVuong = CAN_GT | VI_PHAM;
  `BangLoiTheoBuoc` conVuong = CHO | TU_QH | CEO | TRE_DANG. Bảng lỗi mới làm theo mẫu này.
- `NgayHangVeModal` (pages/theodoi/shared.tsx): khối `viec` (do / cam / xanh theo tinh_trang + du hàng + tongKh), `hienForm`, `Tom` (3 loại ngày, mo_ta ở title), `moAmis`;
  QUA_HAN_NDK + đủ kế hoạch → effect mở sẵn `moForm(dot qua han)` với dk rỗng. **Luật UI chi tiết**: dòng đầu tiên phải nói "bạn cần làm gì" + hạn, thao tác chính ngay dưới.

## v0.162 — Bấm dòng lỗi chờ mở giải trình, menu Lỗi theo PO đếm số PO (30/11/2026)

- `BangViPhamDong` / `BangLoiTheoBuoc` `onRowClick` → `onGiaiTrinh` khi dòng còn chờ (CAN_GT | VI_PHAM / CHO); BangLoiTheoBuoc rowClass r-tre cho CHO | TU_QH.
- `routes/loiPo.ts` `/dem`: `Record<khoa, Set<eo_id>>` → size (số PO). **Luật**: số cạnh menu "Lỗi theo PO" = số PO, không phải số lần / số dòng LK.

## v0.163 — Menu: Tổng quan đầu, đếm đủ Lỗi theo PO, PO tồn / LK tồn / PO đang vi phạm (30/11/2026)

- `nav.ts`: Tổng quan đầu NAV; `NavItem.dem` (số xám menu gốc khi thu gọn, AppShell chỉ hiện khi không có số đỏ / cam); Lỗi theo PO dem `loi:` + menu phụ `loi:#lk|#ma|#ai`;
  Đơn PO: "PO tồn" (con_ton), "LK tồn" (`lk_ton`), "PO đang vi phạm" (chip po_do, EoListInner nhãn chip cùng tên).
- `/api/eo/dem`: `lk_ton` = Σ so_dong_chua_du của PO conTon; `po_ceo` = số eo_id có ca CEO chưa DA_XONG (ghi đè trong khối ceo_ma). `viec-can-lam` ceo count = số PO.
- `/api/loi-po/dem`: thêm `#lk` (eo_item_id), `#ma` (ma_loi), `#ai` (NCC|doi_tac hoặc nguoi_vp).
- Vi phạm & GT ↔ Lỗi theo PO: chung tl_loi, trùng một phần menu — chưa gộp (chờ chủ hệ thống quyết).

## v0.164 — Gộp menu Vi phạm & GT vào Lỗi theo PO (30/11/2026)

- `nav.ts`: xoá nhóm `/vi-pham`; Lỗi theo PO thêm "Giải trình & nhắc" (`/vi-pham`, con qtCua tt=cho), "Đã xử lý" (`/vi-pham?tt=xl`), "Bảng mã lỗi" (`/ma-loi`).
  Route `/vi-pham`, API `/api/vi-pham/*` giữ nguyên. AppShell titleFor `/vi-pham` → "Lỗi theo PO · Giải trình & nhắc". Badge `vi_pham` (viec-can-lam) gắn menu gốc Lỗi theo PO qua duongGoc.
- **Luật**: lỗi / vi phạm chỉ có 1 menu gốc "Lỗi theo PO" — mục mới về lỗi thêm vào đây, không tạo menu gốc riêng.

## v0.165 — Tách kế hoạch và hàng về trong popup PO (30/11/2026)
- Yêu cầu (nguyên văn): "1. tách kế hoạch và hàng về ra. Tab linh kiện, thêm 1 nút sổ xuống bên cạnh nút "...". ấn sổ xuống để xem các kế hoạch về đang có, kết quả so với
  misa, trạng thái misa khớp, đã về x/y thiếu z. chưa thấy đơn misa. đã hủy, ghi chú, ngày tạo, ngày sửa. 2. bỏ tab kế hoạch. tab hàng về hiện danh sách misa liên quan đến PO
  này. hiện sẵn ds có vấn đề. ẩn ds chuẩn có khớp. muốn xem thì ấn xem thêm. đầy đủ công cụ filter, tìm kiến. lọc..."
- BE `routes/xemNhanh.ts` `/eo/:id/bo-sung` thêm `phieu_amis` (UNION phiếu `matched_eo_item_id` thuộc PO + phiếu `approval_code_raw` = mã PO, kể cả `voided_at`, tối đa 2000)
  và `ke_hoach_huy` (`item_plan.deleted_at IS NOT NULL`). Giữ nguyên `phieu_nhap` / `phieu_khong_khop` (QuyTrinh, xuất Excel còn dùng).
- FE: `lib/keHoachMisa.ts` (`doiChieuDong` FIFO, `phanLoaiPhieu`) là nguồn duy nhất; `components/quickview/KeHoachMisa.tsx` (`XoKeHoach`, `TabHangVe`).
  `DataTable` thêm prop `moRong(row)` = hàng xổ dưới dòng (class `dong-xo`). Popup PO: tab `kh` → `hv`; nút ▾ (số đợt, đỏ khi 0) cạnh ⋯; dropdown có nút Sửa ngày / đợt
  (NgayHangVeModal) + Thêm đợt (PlanModal, chỉ khi tổng KH < SL đặt). Import KH Excel / Mẫu KH chuyển lên thanh công cụ tab Linh kiện (`CongCuKeHoach` tách từ TabKeHoach).
  Nút "⏰ n đợt KH quá ngày chưa thấy phiếu MISA" ở tab Hàng về → tab Linh kiện lọc (`locGd.k = "KH"`) + xổ sẵn các dòng đó.
- `TabKeHoach` vẫn giữ trong `eoActions.tsx` (không còn màn nào dùng ở popup PO).

## v0.166 — Tiêu đề popup: "Đặt LK: … của PO …", "Đơn PO: …" (30/11/2026)
- Yêu cầu (nguyên văn): "1. sửa tên Đơn hàng xxxxx = Đặt LK: xxxxx của PO xxxxxx 2. UI PO: tô đậm mã PO "Đơn PO: xxxxx"."
- `DongQuickView` tiêu đề: "Đặt LK:" + mã LK (chữ to) + "của PO" + mã PO (bấm mở popup PO; chưa ban hành thì mã EO-). `EoQuickView` tiêu đề: nhãn "Đơn PO:" + mã PO đậm 800.

## v0.167 — Xổ kế hoạch gọn, bấm dòng để sửa; luồng quy trình thấp 1/2 (30/11/2026)
- Yêu cầu (nguyên văn): "1. rút gọn lại tiêu đề + dòng kế hoạch. gọn, dễ nhìn. ấn vào dòng để sửa. trong nút chức năng "..." thêm chức năng thêm đợt kế hoạch 2. rút gọn luồng quy trình => trên ảnh. rút ngắn lại 1 nửa độ cao như hiện tại. => tự căn chỉnh, đến khi nào hợp lý thì thôi"
- `XoKeHoach`: tiêu đề 1 dòng (n đợt · KH x/y · MISA về · thiếu · ngoài KH), bỏ cột #, gộp "NM → Dự kiến", gộp ngày tạo / sửa / hủy thành cột "Cập nhật" (chi tiết trong tooltip dòng),
  nhãn trạng thái ngắn (`TT_KH` lib/keHoachMisa: Về đủ · Về 1 phần · Quá ngày · chưa có MISA · Chưa tới ngày · Đã hủy). Bấm dòng (đợt còn hiệu lực, có quyền) = `PlanModal` sửa đợt đó.
  Bỏ nút Sửa ngày / Thêm đợt trong khung xổ; menu ⋯ dòng LK thêm "Thêm đợt kế hoạch" (hiện khi tổng SL KH < SL đặt).
- Luồng quy trình thu gọn (`.ttq-gon.ap`, theme.css cuối file): mốc 20px, tên bước 1 dòng (cắt …, rê chuột xem đủ), nút "Xem chi tiết" sang phải không đè mốc;
  cao ~64px (trước ~125px). Áp cho mọi chỗ dùng `QuyTrinh` thu gọn.

## v0.168 — Lọc nhanh "Cần quan tâm" ở cột Lọc popup PO (30/11/2026)
- Yêu cầu (nguyên văn): "ở mục bên trái, mỗi PO sẽ có 1 fiter cần quan tâm, để sẵn filter đó để người dùng click vào để lọc nhanh (nếu 9 đơn chờ duyệt - tạo sẵn filter "Đơn chờ duyệt")"
- `EoQuickView`: tự dựng nút theo tình hình PO, chỉ hiện nút có số > 0, thứ tự: "Đơn chờ duyệt" (dòng đang ở G3) · "Dòng thêm chờ duyệt" (post_issue_status PENDING, chưa kết thúc) ·
  "Lỗi chờ giải trình" (lỗi tính từ 20/11, CHO_GIAI_TRINH) · "Quá ngày DK, chưa có MISA" (`doiChieuDong` có đợt QUA_NGAY, dòng còn thiếu) · "Chưa có kế hoạch" (ACTIVE, chưa kết thúc, 0 đợt) ·
  các bước còn lại có dòng đang dừng (G1 Đang lập / trình, G2 Chờ thẩm định, G4 Chờ gửi đơn NCC, G5 Chờ NCC báo ngày DK, G6 Chờ giao hàng, G7 Chờ nhập kho, G8 Giao bù đến đủ) kèm "· n trễ".
  Chọn nhiều nút = HOẶC (state `locNhanh`), VÀ với các bộ lọc khác; "Xoá lọc" bỏ cả lọc nhanh. Bộ lọc cũ (lỗi, hủy, CEO) xếp dưới nhóm "Khác".

## v0.169 — Ba màu trạng thái lỗi: cam / đỏ / tím (30/11/2026)

- **Luật màu lỗi** (chủ hệ thống, thay luật 2 màu v0.160 ở phạm vi lỗi): CAM #ff9500 = chờ giải trình (còn hạn) · ĐỎ #ff3b30 = quá hạn giải trình chưa chốt ·
  TÍM #af52de = tính vi phạm (đã chốt AUTO:QUA_HAN). FE `MAU_LOI` (lib/giaiTrinh), TrangThaiGt `QUA_HAN`, badge `.tim`, row `r-qua` / `r-vp`, nav `MauDem` (`NavCon.mau`).
  (Việc của tôi / nút "Bạn cần giải trình" vẫn theo v0.160: đỏ = đã lỗi, cam = sắp lỗi.)
- Backend: loiPo `ttLoi` QUA_HAN (vi_pham && CHO_GIAI_TRINH) / VI_PHAM (vi_pham && đã đóng); dieuHanh VpPo `qua_han`, `chot`; eo CHIP_EO po_cho_gt / po_qua_han / po_tinh_vp.
- Màn ViPham: `quaHan` / `daChot`, KPI + TT_DEF thêm `qua_han`; `tt=vi_pham` giờ = đã chốt.
- Tự chốt: `theoDoi.ts` (AUTO:QUA_HAN) chạy khi hanGiaiTrinh(moc) <= now ở lần quét kế tiếp → QUA_HAN thường ≤ 1 giờ.

## v0.170 — Mốc cam / đỏ theo giờ làm việc (30/11/2026)

- **Luật mốc màu lỗi** (chủ hệ thống, thay nghĩa đỏ của v0.169): CHO còn hạn — `con_gio_gt > nguongDo(moc)` CAM; `<= nguongDo` ĐỎ "Sắp hết hạn GT"; quá hạn (vi_pham, kể cả chưa chốt) TÍM.
  `nguongDo = min(gioHanGt(moc)/2, 8)` — backend `lib/theoDoi.ts`, FE `lib/giaiTrinh.tsx` (phải khớp). Khoá kỹ thuật `QUA_HAN` / `qua_han` / chip `po_qua_han` giữ tên cũ nhưng nghĩa = SẮP HẾT HẠN.
- `baoCaoLoi.dsLoiDayDu` row `sap_het`; `loiPo.ttLoi`; `dieuHanh` VpPo `qua_han` (trong `cho`), `chot` = `vi_pham`; `eo.ts` po_cho_gt = cho − qua_han.

## 30/11/2026 — v0.171: Đổi khoá VAPID + tự kiểm khoá thông báo đẩy

Yêu cầu: "Làm, đổi cả 4 app" + "sửa code để các app liên quan tự kiểm tra lại 1 mã sai để báo lại người dùng bật cấp quyền lại". Hook `usePushNotifications` tự so khoá đăng ký trên máy với `/api/push/vapid-public-key`, khác thì tự đăng ký lại; không được thì
`components/BatLaiThongBao.tsx` (gắn 1 lần ở khung app) nhắc người dùng bật lại. Khoá bí mật mới: bản gốc kho etx87-khoa trước, Cloudflare sau.
Muốn đổi khoá lần sau: sinh cặp mới → `dat-khoa <app> VAPID_SERVER_PRIVATE_KEY --chi-kho` → sửa `VAPID_SERVER_PUBLIC_KEY` trong `wrangler.jsonc`
→ commit → deploy → cài secret từ kho → xoá dòng đăng ký cũ (id ≤ id lớn nhất trước deploy). Người dùng mở app là tự đăng ký lại.

## 01/12/2026 — v0.172: Ảnh bằng chứng giải trình hiện ở mọi chỗ có giải trình

Yêu cầu: "giải trình vi phạm… có cả ảnh bằng chứng, sao không thấy hiện ở đâu cả?" → "Sửa ngay". Ảnh vẫn lưu đủ (`tl_giai_trinh.hinh_anh`, `tl_lien_he.hinh_anh`,
JSON `[{name, drive_file_id, url}]`, upload `POST /theo-doi/upload`, Drive chia sẻ công khai) nhưng FE chỉ hiện link chữ trong lịch sử dòng.
- `frontend/src/components/AnhGt.tsx`: `docAnh(v)` đọc chuỗi JSON / mảng; `<AnhGt v size max nhan />` ô thu nhỏ `drive.google.com/thumbnail?id=…&sz=w…`
  (lỗi tải → ẩn ảnh, giữ ô 📷), bấm mở `url`; chặn click lan (ô trong DataTable không mở dòng). CSS `.anh-gt` cuối `theme.css`.
- `lib/baoCaoLoi.dsLoiDayDu`: SELECT thêm `hinh_anh`, row thêm `gt_hinh_anh` (chỉ khi `co_anh`) — dùng ở `/vi-pham`, `/loi-po`.
- Gắn: `ViPham.tsx` (cột gt, `Tt` Giải trình, bảng các lần), `BangLoiTheoBuoc.tsx` (`gt_anh`), `BangViPhamDong.tsx` (`gt_anh`), `theodoi/shared.tsx` (`anhGt` → `AnhGt`).
- Màn mới có hiện nội dung giải trình phải dùng `AnhGt` cho ảnh (không viết lại link chữ).

## 01/12/2026 — v0.173: Giai đoạn 1 — khung 3 cột vàng thương hiệu

Yêu cầu: "triển khai giai đoạn 1" (phương án C, `../PHUONG_AN_GIAO_DIEN_3_COT.md`; demo `../demo-full-eo-mua-hang.html`; skill `giao-dien-apple` mục bố cục 3 cột).
- `components/AppShell.tsx`: CHỈ đổi phần vẽ. Giữ `khopCon` / `conActive` / `gocActive` / `demCua` / `loiSapOf` / `badgeOf` / `adminOnly`. Menu gốc đang chọn = `dsGoc.find(gocActive)`.
  Máy tính: `.shell3` = `.rail` (76px, sticky 100dvh) + `.c2` (228px, ẩn khi menu gốc không có children hoặc `localStorage c2-an = 1`; màn < 1100 mặc định ẩn) + `.col3`
  (`.top3` sticky + `main.app-main`). Trang vẫn cuộn theo cửa sổ (không đổi vùng cuộn — tránh vỡ sticky / scrollTo của các màn). Điện thoại (`useIsMobile`, < 768):
  `.shell-m` = `.mbar` + `.m-pills` (+ `.cap2`) + `.m-title` + `.m-sheet` lưới menu gốc. `NotificationBell rail` / `AccountMenu rail`: hộp nổi `position: fixed` left 84 bottom 16.
- `lib/nav.ts`: `NavItem.ngan` (nhãn dưới icon), `NavCon.nhom` (tiêu đề nhóm cột 2 — mục liền nhau cùng nhóm chung 1 tiêu đề). 4 mục Cài đặt → 1 menu gốc
  `{ to: "/admin/users", label: "Cài đặt", adminOnly, children: [...] }`. `titleFor` tìm thêm theo `children` (tiêu đề trang Cài đặt đúng tên mục).
- `theme.css`: token `--brand #F5B400 · --brand-h #E5A500 · --brand-dk #8A5A00 · --brand-soft #FFF3C4 · --brand-ink #1F2430 · --brand-ring · --rail-bg`;
  `.btn.primary` vàng chữ mực (KHÔNG chữ trắng trên vàng — 1.8:1), `.btn.ghost` chữ `--brand-dk`, focus / checkbox / `.xo-nut.on` / `.qv-loc-nhanh.on` vàng. Khối CSS khung ở cuối file.
- Màn mới / sửa giao diện: dùng `--brand*` cho nút / điều khiển, giữ màu trạng thái (xanh lá / cam / đỏ / tím). Màu xanh inline trong từng màn đổi dần theo giai đoạn 2–4.

## 01/12/2026 — v0.174: Giai đoạn 2 — phiếu yêu cầu thay đổi đơn + trang chi tiết PO + thanh việc ghim đáy

- **DB** `migrations/0030_yeu_cau_thay_doi.sql`: `eo_yeu_cau` (ma `YC-00001` gán sau INSERT, loai HUY_PO|HUY_DONG|DOI_MA|DOI_SL, trang_thai CHO_DUYET|DA_DUYET|TU_CHOI|DA_RUT|LOI_AP_DUNG,
  item_ids JSON, du_lieu JSON {truoc[], ma_moi, ten_moi, sl_moi}, ly_do_ma, ly_do, hinh_anh JSON, nguoi_tao, tao_luc, nguoi_duyet (= người duyệt mua của PO, kể cả trùng người gửi; NULL = PO chưa có người duyệt → Admin), xu_ly_boi/luc, y_kien, loi_ap_dung).
- **API** `routes/yeuCau.ts` (`/api/yeu-cau`): GET `?eo_id&xem=toi|cho_toi|tat_ca` (kèm `dong`, `co_the_duyet`, `co_the_rut`), GET `/dem`, POST `/` (kiểm quyền canManageEo | canSuaThongTinDong,
  EO nháp → `DUNG_TRUC_TIEP`, HUY_PO cần IN_REVIEW/WAITING/ISSUED, loại khác cần ISSUED, DOI_MA/DOI_SL đúng 1 dòng, trùng phiếu chờ → `DANG_CO_PHIEU`),
  POST `/:id/duyet|tu-choi|rut` — mỗi action giữ chỗ bằng `UPDATE … WHERE trang_thai = 'CHO_DUYET'` (changes 0 → `DA_XU_LY`). Duyệt: đúng `nguoi_duyet` hoặc Admin. **v0.203**: người gửi = người duyệt mua của PO → POST `/` tự gọi `duyetVaApDung` ngay (trả `tu_duyet`, `loi_ap_dung?`), bỏ chặn `KHONG_TU_DUYET`.
  Event: `YEU_CAU_TAO / _DUYET / _TU_CHOI / _RUT / _LOI_AP_DUNG` + event gốc (CANCEL_EO / CANCEL_LINE / REPLACE_PART / UPDATE_QUANTITY) có metadata `yeu_cau`.
- **Áp dụng** `lib/thayDoiDon.ts` (nơi duy nhất): `apHuyEo`, `apHuyDong`, `apDoiMa`, `apGiamSl`, `catKeHoach` (chuyển từ routes/eo.ts). Route cũ `/eo/:id/cancel`,
  `/eo/items/:id/cancel-line`, `/replace-part`, PATCH `/eo/items/:id` (giảm SL khi ISSUED) → người không phải Admin nhận 409 `CAN_PHIEU {loai}`; FE `eoActions` mở `YeuCauTuEo`.
- **Lỗi** `lib/theoDoi.ts`: `tamDung(item, han)` theo mọi phiếu (khoảng tao_luc → COALESCE(xu_ly_luc, now)) chặn trong `add()` (R1/R3/R4); R5 phiếu khoá `R5:Y:<id>`
  (hạn G3, người duyệt hoặc BOOTSTRAP_ADMIN_EMAIL), `tuGiaiTrinh` tự đóng khi phiếu ≠ CHO_DUYET.
- **Việc / cổng / đếm**: `viecCanLam` mục `yeu_cau` (to `/yeu-cau`, loi = quá 8h LV); `congNhiemVu` loại `YC`; `/eo/dem` `yc_cho_toi` (menu Đơn PO › Yêu cầu thay đổi).
- **FE**: `components/YeuCau.tsx` (`YeuCauModal`, `YeuCauTuEo`, `YeuCauChiTiet`, `BangYeuCau`), `pages/YeuCau.tsx` (`/yeu-cau`), tab "Yêu cầu thay đổi" ở `EoQuickView`.
  Trang PO `pages/eo/EoChiTiet.tsx` (`/eo/:id`) dùng `EoQuickView trang` (tiêu đề = mã PO, thao tác phụ vào ⋯); `QuickViewProvider.openEo` = đóng popup + `navigate(/eo/:id, { state: { loi, moTa } })`.
  `components/ThanhViec.tsx` (fixed, left = `--dl` do AppShell đặt theo cột 2). CSS cuối `theme.css`.
- **Chốt 01/12/2026 ("Giữ sửa trực tiếp")**: `POST /eo/items/:id/sua-thong-tin` (sửa nhập sai mã / kho / đối tác, `canSuaThongTinDong`) KHÔNG chặn `CAN_PHIEU` —
  đừng thêm chặn khi sửa luồng phiếu. Chỉ `replace-part` (mã tương đương, giữ mã gốc) mới bắt qua phiếu `DOI_MA`.

## 01/12/2026 — v0.175: Giai đoạn 3 — dải giai đoạn ngang + Sổ giải trình

- `components/AppShell.tsx` `DaiGiaiDoan({ cha, ds, demCua, khopCon })`: render ở đầu `main` (máy tính + điện thoại) cho `mucDang.con`; `laLuong` = mọi nhãn khớp
  `/^(G\d|✓|Từ chối|Đã hủy)/` → luồng (hiện cả mốc 0), còn lại chip (lọc `anRong`). Đã bỏ `.c2-cap2` ở cột 2 và `.m-pills.cap2`. CSS `.dai-*` cuối theme.css.
  Thêm cấp 2 mới trong `nav.ts` → tự hiện ở dải; nhãn giai đoạn phải bắt đầu "Gx ·" để vẽ dạng luồng.
- API `routes/viPham.ts`: `gomLanGt(env, chiKhoa?)` gom `tl_giai_trinh` (không AUTO) theo `nhom` (lẻ: `G<id>`), ghép lỗi từ `dsLoiDayDu` theo `giai_trinh_id`;
  `GET /vi-pham/so-giai-trinh` (từ `LOI_TINH_TU`), `GET /vi-pham/so-giai-trinh/:id` (id bản ghi bất kỳ của lần đó, không giới hạn mốc). `som_gio` = Math.round(demGioLV) (âm = trễ).
  `baoCaoLoi.dsLoiDayDu` thêm `gt_id` (không AUTO).
- FE `components/SoGiaiTrinh.tsx`: `GiaiTrinhChiTiet`, `NutMoGiaiTrinh` (tự giữ trạng thái — đặt được ở mọi bảng / popup), `BangSoGiaiTrinh`; `pages/SoGiaiTrinh.tsx`.
  Gắn nút ở `BangLoiTheoBuoc` (`gt_id`), `BangViPhamDong` (`gt_id`), `ViPham.tsx` (`gt_id`).

## 01/12/2026 — v0.176: Giai đoạn 4 — thanh việc ở form EO, Nhập AMIS, Việc của tôi

- `pages/eo/EoForm.tsx`: bỏ actions ở PageHeader → `ThanhViec` (chinh = submit(true), phu = Lưu nháp / Hủy); `thieu[]` kiểm nhanh (khớp điều kiện trong `submit`); `err` hiện ở moTa.
- `pages/amis/AmisImport.tsx` (`NhapAmis`): `buoc` = result ? 3 : rows ? 2 : 1; luồng 3 mốc dùng lại CSS `.yc-luong/.yc-moc`; nút chính theo bước / chế độ APPEND|SYNC
  (doImport / doCheck), `canEdit` false → không nút chính. Nút cũ trong thẻ vẫn giữ (song song).
- `pages/ViecCuaToi.tsx`: `gap` chọn theo thứ tự ưu tiên; `diToi` = nút cuộn tới id mục (`m-ndk`, `m-push`, `m-ngay-moi`, `m-gt`, `m-cho-ncc`).
- `components/ThanhViec.tsx`: `chinh.tat` (disabled). Trang có ThanhViec phải bọc `.co-thanh-viec` (chừa đáy).

## 01/12/2026 — v0.177: "Giống 100% demo" đợt 0 + 1 — khung + thành phần dùng chung theo đúng demo

- Kế hoạch: `../KE_HOACH_GIONG_DEMO_100.md`. Demo gốc `../demo-full-eo-mua-hang.html` là nguồn DUY NHẤT của giao diện; muốn đổi giao diện = sửa demo (được duyệt)
  rồi sinh lại. Công cụ ngoài repo `../_doi_chieu/cong_cu/`: `chup_demo.py` (ảnh chuẩn), `tao_demo_css.py` (→ `frontend/src/gd/demo.css`, KHÔNG sửa tay),
  `tao_du_lieu_mau.py` (→ `gd/mau/demoData.ts`), `so_anh.py` (so ảnh, `--chi=man1,man2`; bảng CAP man demo ↔ đường dẫn app, CA_TRANG = màn đã chuyển so cả trang),
  `do_kich_thuoc.py` (đo style 1 selector ở 2 bên; Git Bash cần `MSYS_NO_PATHCONV=1`).
- Phạm vi CSS: `:root` biến demo toàn cục; khung (`app nav side main top dock rsheet sheet pop…`) → `.gd X`; thành phần (`card btn badge tbl kpi…`) → `.gd-p X`.
  Trang đã chuyển bọc `<div className="gd-p">`; `.side/.top/.dock/.rsheet/.sheet/.pop` tự có `gd-p`. `gd/bo-sung.css` = chặn thuộc tính theme.css cũ lọt vào
  (`table.tbl tbody tr{height}`, `.badge line-height`), `letter-spacing:normal` cho `<a>` thay `<button>` của demo.
- `gd/ThanhTren.tsx`: `useThanhTren({tieuDe, phu, tabs, tab, onTab, back, truoc, boLoc, timEnter, dangO}, deps)`; trang có cấu hình thì khung KHÔNG vẽ dải
  giai đoạn (trang tự vẽ `DaiLuong`). `useTimKiem()` = chữ ô tìm thanh trên; `TamTruot` = tấm trượt demo; `useToast`.
- `gd/Bang.tsx` `BangDemo<R>({id, cot: CotBang[] {k,l,t,v,r,al,m,x}, dong, tieuDe, khoa, chon, onChon, bam, chan, tongTxt, congCu, max})`; lưu máy:
  `bang-cot:<id>` (cột ẩn), `bang-luu:<id>` (bộ lọc đã lưu, mặc định khi mở).
- `gd/Khoi.tsx`: `Kpi, TheViec, BieuDoCot, Thanh, TheHop, DaiLuong, LuongMoc, BadgeGd, BadgeTT, MaLoi, Sec`.
- `AppShell`: `demCua` thêm khoá `viec:<tong|gt|dk|push|qdk|yc|duyet|amis_ck>` (từ `/viec-can-lam`), `so_gt` (`/vi-pham/so-giai-trinh` khi đang ở Lỗi PO),
  `amis_lo` (`/amis/batches` khi ở AMIS), `po:bd`. Ngưỡng điện thoại 979px (như demo). `nav.ts`: `NavItem.tienTo/day`, `NavCon.tieuDe`, `MauDem` thêm `red`; bỏ `ngan/demDo`.
- Chế độ mẫu: `gd/mau/mau.ts` `laMau()` (localhost / *.workers.dev ≠ muahang.dichvu3t.workers.dev), `traMau(method, path)`; `api/client.ts` gọi trước fetch,
  401 không chuyển trang đăng nhập khi đang mẫu.

## 01/12/2026 — v0.178: "Giống 100% demo" đợt 2 — trang chi tiết PO

- `pages/eo/TrangPo.tsx` (EoChiTiet chỉ còn bọc): dữ liệu như popup cũ (`/eo/:id`, `/xem/eo/:id/bo-sung`, `/so-don-hang?eo_id`, `/yeu-cau?eo_id`); tab ở URL `?tab=lk|hv|loi|yc|file|nk`;
  `localStorage po-jr` (cột nhật ký), `sessionStorage po-ds` (mảng id PO cho ‹ › — màn danh sách sẽ ghi ở đợt 3). `location.state.loi` → mở tab Lỗi.
  Trạng thái lỗi 5 nhãn demo (`ttLoi`: CHO / QUA_HAN / VI_PHAM / DA_GT / TU) từ `lib/giaiTrinh.trangThaiGt`; `han_gt` = hạn giải trình.
  Cột ẩn mặc định bảng LK: kho, đối tác, ngày NM, lùi DK, CEO, ghi chú. `TamDong` = tấm đơn đặt; `TaiLieu` = tab tài liệu (kéo thả tải lên).
- `components/ui.tsx Modal` → `.rsheet.gd-p` (portal vào `#gd-goc`, z theo `useLop`). `gd/ThanhTren`: `CauHinhTren.sau`, `.thuC2`; `TamTruot` thêm `ft` (chân tự đặt), `rong`, `z`.
  `gd/Bang`: `chanCot` (dòng tổng theo cột), `anMacDinh`. `gd/Khoi.TheHop`: dòng `"dam"` = đậm không nền.
- Chế độ mẫu: `gd/mau/mau.ts` `eoMau / boSungMau / sdhMau / ycMau` — trường `mau_*` (mau_tt, mau_han, mau_gio, mau_nhom, mau_h) CHỈ do dữ liệu mẫu đặt, trang ưu tiên nếu có.
  Ảnh chuẩn chi tiết PO = PO số 2, `SEED=7` trước mỗi lần vẽ; chụp với `reduced_motion='reduce'`.

## 01/12/2026 — v0.179: "Giống 100% demo" đợt 3 — danh sách PO, LK tồn, PO tồn CEO, chờ duyệt

- `pages/eo/DsPo.tsx` (EoList chỉ bọc, key = search): `MAN[chip]` (tiêu đề, ghi chú, chọn nhiều, giải trình hàng loạt). Lọc máy: `bl` (gd/BoLoc `GtBoLoc`); server: kho / doi_tac / ly_do.
  Bấm dòng → `sessionStorage po-ds` = id các dòng đang hiện (‹ › ở trang PO). EoListInner cũ không còn dùng ở /eo (vẫn còn file).
- `pages/DonHang.tsx` `DanhSach` viết lại (tab ds); `NHOM` thêm `lk_ton`, `NHOM_MAC_DINH = "lk_ton"`. Cột cũ (`cotDefs`) ẩn với khoá `x_<k>`.
- `pages/eo/TamDongPo.tsx`: `TamDongPo({eoId,itemId,onClose})` tự tải PO + mở hộp thao tác dòng; `TamDong`, `ttLoi`, `tenGd`, `ngayNgan`, `homNay` (chế độ mẫu = ngày demo).
- `pages/CaCeo.tsx` viết lại (dùng `lib/caCeo gomCa`). `pages/Pending.tsx` theo demo.
- `gd/BoLoc.tsx` `NganBoLoc({gt, onApDung, onClose, nhom, ngay, co})`. `gd/Bang` `bam(r, rs)`. `gd/bo-sung.css`: h1/h2 + img inline (bỏ reset của Tailwind preflight trong `.gd-p`).
- Backend `routes/eo.ts`: `dsEo` thêm `tien_dk`, `ndk_som` (cache `eo:ds-v4`); list trả `moc_po`, `ceo_ma` (khi `?ceo=1`), limit ≤ 5000.
- Chế độ mẫu: `/eo` (theo chip), `/so-don-hang` (tất cả), `/ca-ceo` (rint theo hạt giống 7 như demo), `/yeu-cau` (tất cả), `/loi-po`; `lib/sdhCache` bỏ IndexedDB khi mẫu.
  Ảnh chuẩn `po-ceo` chụp với `SEED=7`.

## 01/12/2026 — v0.180: "Giống 100% demo" đợt 4 — màn lỗi

- `pages/LoiTheoPo.tsx` viết lại: `man` = cho / qh / vp / ben / gd / lk / ma / ai / po từ URL (?tt / ?ben / ?xem); ?gd= chọn mốc, ?ma= chip, ?ai= lọc. `TT_LOI` KHAC_PHUC → TU.
- `pages/ViPham.tsx`: default export mới (gt / xl), giữ `NhacNhoModal` (export), `ChiTietViPham`, `gomLoi`, `MUC` cũ (không còn dùng ở màn chính).
- `components/SoGiaiTrinh.tsx`: `GiaiTrinhChiTiet` = `TamTruot` theo demo; `BangSoGiaiTrinh` dùng `BangDemo`; mã lần = `GT-<id>` (mẫu: `mau_code`).
- `pages/BangMaLoi.tsx` viết lại; mã lỗi đối tác = 101 / 102 / 103 (`laNcc`).
- `gd/CotLoi.tsx` `cotLoi(moGt, them)` + kiểu `DongLoi`. Backend `routes/loiPo.ts`: `han_gt`, `gt_id`, `gt_nd`, `td_eo`.
- Chế độ mẫu: `/loi-po`, `/vi-pham`, `/vi-pham/so-giai-trinh`, `/vi-pham/ma-loi` từ dữ liệu demo.

## 01/12/2026 — v0.181: "Giống 100% demo" đợt 5 — Tổng quan, Điều hành, báo cáo, Việc của tôi, Yêu cầu

- `pages/Dashboard.tsx` viết lại (QuanLyPanel + XuHuongEo cũ trong "▾ Xem bảng điều khiển chi tiết").
- `pages/DieuHanhDemo.tsx` (route /dieu-hanh): 8 tab `?tab=`; `?cu=1` → `pages/DieuHanh.tsx` cũ. Dùng `cotDsPo()` (export từ `pages/eo/DsPo.tsx`).
- `pages/reports/BaoCaoDemo.tsx` (tab bao-cao của DonHang): `GiaiDoan` (taiSoDonHang), `Tuan` (/reports/tien-do-tuan gom theo tuần W..), `LuyKe` (/reports/luy-ke-thang);
  báo cáo cũ trong "▾ Xem chi tiết".
- `pages/ViecCuaToiDemo.tsx` (route /viec-cua-toi): `?loai=`; `?cu=1` → `pages/ViecCuaToi.tsx` cũ. `pages/YeuCau.tsx` viết lại (duyệt / từ chối hàng loạt = gọi từng phiếu).
- `gd/CotYc.tsx` `cotYc(poCua)`, `lkTxtYc`, `gioYc`, `YC_TT` (dùng ở trang PO + màn Yêu cầu).
- Backend: `GET /dashboard/xu-huong`, `GET /loi-po/xu-huong`, `GET /reports/luy-ke-thang`.
- Chế độ mẫu: tái tạo số ngẫu nhiên lúc vẽ của demo (SEED=7: tq, dh, bc-*) cho các API trên + `/dieu-hanh`, `/viec-cua-toi` (VIEC_ROWS sinh lúc tải demo, thêm vào demoData).

## 02/12/2026 — v0.182: "Giống 100% demo" đợt 6 — Form & Cài đặt

- `pages/amis/AmisImport.tsx`: default export = `.gd-p` + tab `?tab=` (nhap → `NhapAmis`, chua-khop → `ChuaKhop` dùng `/reports/amis-khong-eo` + `POST /amis/receipts/:id/void`,
  lo → `LoDaNhap` dùng `/amis/batches` + `VoidBatchModal`). Màn cũ đổi tên `AmisCu`.
- `pages/admin/Users.tsx`: `BangDemo` + `TamTruot` sửa; `?tab=etx` → `EtxTab` (`pages/admin/EtxNhanSu.tsx`, pageSize 5000). `Roles.tsx` ma trận `.tw.keep.mx`.
- `pages/admin/DanhMuc.tsx`: tab qua `useThanhTren` + `?tab=kho|loai|toc|chuan`, mỗi tab `BangDemo`.
- `EoForm.tsx` / `KeHoachTuan.tsx`: `TieuDeForm` / `TieuDeKrf` đặt tiêu đề + back lên thanh trên. `SysConfig.tsx` bọc `.gd-p`.
- `gd/bo-sung.css`: alias `.gd-p .input/.select/.textarea/.field-label/.card.card-pad` sang kiểu ô nhập demo.
- Chế độ mẫu: `usersMau`, `etxMau`, `loAmisMau`, `amisKhongEoMau`, `/users/ten`.
- Backend: `routes/etxNhanSu.ts` pageSize ≤ 5000; `routes/reports.ts` amis-khong-eo trả `id` (cache `rep:amis-khong-eo:v4`).

## 02/12/2026 — v0.183: "Giống 100% demo" đợt 7 — rà toàn bộ, điện thoại, hướng dẫn

- `gd/bo-sung.css`: `.the-noi` (thẻ nổi trên dock, bottom 84px; điện thoại full ngang), `.gd-p .seg` cuộn ngang ở ≤ 979px, `.rsheet .ft{flex-wrap:wrap}` mọi khổ.
- `components/NhacGiaiTrinhPopup.tsx` `MoiBatDay` + `components/BatLaiThongBao.tsx`: dùng `.gd-p.the-noi` + `.btn sm` / `.btn sm pri` / `.note`.
- `gd/Bang.tsx` `PopLoc`: Esc đóng. `pages/eo/TrangPo.tsx` dòng tệp: flex-wrap + tên tệp `minWidth:0`. `pages/theodoi/GiaiTrinhPo.tsx`: lưới 3 ô `repeat(auto-fit,minmax(160px,1fr))`.
- Công cụ ngoài repo (`../_doi_chieu/cong_cu/`): `so_anh.py` (thêm guard `__main__`), `thu_dien_thoai.py` (tràn ngang + dock che + 9 thao tác chạm), `chup_huong_dan.py`
  (chụp ảnh `public/huong-dan/img/` từ `?mau=1`, 1280×800; ảnh điện thoại 70–72 ở 390×844 ×2 thu về 585 rộng). Chụp lại ảnh hướng dẫn: chạy dev server rồi `python chup_huong_dan.py`.
- Hướng dẫn: `index.html` mục `#giao-dien-moi`; `hd.css` lớp `.hai` (lưới ảnh điện thoại).

## 02/12/2026 — v0.184: Tìm nhanh toàn hệ thống + cột Excel Đơn PO

- Backend `routes/xemNhanh.ts` `GET /tim-nhanh` (db.batch 6 câu, LIKE ESCAPE '!'). `routes/eo.ts` dsEo thêm `crm`, `id_dat`, `ghi_chu_dong`, `ghi_chu`, `ngay_ve_cuoi`
  (cache `eo:ds-v5`); danh sách trả lại `kho` (trước bỏ).
- FE `components/TimNhanh.tsx` (`DsTimNhanh`, dùng `useQuickView` openEo / openPart / openDong) gắn trong `AppShell` ô `.srch` (state tnMo / tnChi, phím ↑ ↓ Enter Esc).
  CSS `.srch .tn-ds` trong `gd/bo-sung.css`; ẩn `.the-noi` khi ô tìm đang focus.
- `gd/Bang.tsx`: `CotBang.xls`; khoá `bang-cot-biet:<id>` (danh sách cột lúc lưu) để cột mới vẫn ẩn mặc định. `pages/eo/DsPo.tsx`: cột maEo, ma3tdo, kho, crm, idDat, gc, veCuoi
  (ẩn, `xls`), tao / bh / ndk `xls`; `?ncc=` khởi tạo bộ lọc NCC.

## 02/12/2026 — v0.185: Bấm mốc luồng PO để lọc + thẻ tổng hợp không tràn

- `gd/Khoi.tsx` `LuongMoc({ ds, chon, onChon })`: có onChon → `.st.bam` (con trỏ tay), mốc đang lọc `.st.loc` (vòng sáng + gạch chân tên).
- `pages/eo/TrangPo.tsx`: state `locGd` (reset khi đổi PO), `lkLoc` / `loiLoc`, dải `.locmoc` (không dùng `.fsum` vì demo ẩn `.fsum` trên máy tính); `khoGon`.
- `gd/bo-sung.css`: `.gd-p .box dl{grid-template-columns:auto minmax(0,1fr)}`, `dt` nowrap, `dd` overflow-wrap:anywhere; `.flow .st.bam/.loc`; `.locmoc`.

## 02/12/2026 — v0.186: Việc của tôi — phạm vi Toàn bộ / Của tôi, thẻ gọn

- `pages/ViecCuaToiDemo.tsx`: `pv` (`?pv=toi`, mặc định `tat_ca`) → `/viec-cua-toi?pham_vi=`; tab thanh trên chỉ khi `toan_bo`; cột `nguoi` (Người đặt) khi toàn bộ;
  thẻ `TheViec gon on` trong `.g4.viec-the`; bấm thẻ giữ `pv`.
- `gd/Khoi.tsx` `TheViec` thêm `gon`, `on`. `gd/bo-sung.css`: `.vc.on`, `.vc.gon`, `.viec-the`.
- `components/AppShell.tsx` `demCua("viec:*")`: gt từ theo_doi chi_tiet "Lỗi chờ giải trình", tong = tổng gt + dk + push + qdk + yc + duyet (nút lưới điện thoại vẫn dùng tổng mọi việc).
- So ảnh `viec` lệch demo 6–8% (thẻ gọn theo yêu cầu chủ hệ thống) — không chụp lại ảnh chuẩn demo.

## 02/12/2026 — v0.187: Cột Kho sau Tên LK + sửa tràn bảng Nhập AMIS

- Cột Kho (`t:"set"`, `m:"meta"`): `pages/eo/TrangPo.tsx` (tab lk: khoá mới `khoLk` để hiện cả với người đã lưu "Cột ▾" — bỏ cột ẩn `kho` cũ; tab loi: `kho` từ itemBy.warehouse;
  tab hv: thêm `ten` + `kho` warehouse_name), `pages/DonHang.tsx` (chuyển `kho` lên sau `ten`), `gd/CotLoi.tsx` (DongLoi.kho; LoiTheoPo lấy `dong.kho`, ViPham lấy `l.kho`),
  `pages/ViecCuaToiDemo.tsx` (`v.kho`), `pages/amis/AmisImport.tsx` ChuaKhop (`warehouse_name`).
- `pages/amis/AmisImport.tsx` NhapAmis: lưới 2 thẻ `repeat(auto-fit, minmax(min(100%, 560px), 1fr))`, Card `minWidth:0; overflowX:auto`.

## 02/12/2026 — v0.188: Nhật ký xử lý — ô tìm + bộ lọc

- `pages/eo/TrangPo.tsx`: state `nkQ`, `nkNhom: Nhom[]`, `nkNguoi`, `nkTu`, `nkDen` (thay `nhomNk` chọn 1) → `nkLoc`; khối `boLocNk` dùng ở `.jr` (bọc `.nkjr`) và tab nk; `NK` không còn tham số.
  `NHOM_NK` thêm "capnhat", bỏ "all". Người = `ChonNhieu` (components/ChonNhieu) với số đếm.
- `gd/bo-sung.css`: `.nkloc`, `.nkq`, `.nkf`, `.nkc` (chấm màu nhóm), `.nkd` (ô ngày), `.jr .nkjr`.

## 02/12/2026 — v0.189: Xem giải trình chi tiết từ tấm đơn hàng + chip ô tìm

- `pages/eo/TamDongPo.tsx`: mỗi lỗi gắn `gt` (= `b.giai_trinh` theo `giai_trinh_id`); `TamDong` state `gtv` → `<GiaiTrinhChiTiet id z={60} />`; khung `.gtxem` (AUTO: `.nd.du` hiện đủ, không nút).
- `components/SoGiaiTrinh.tsx` `GiaiTrinhChiTiet` thêm prop `z`.
- `gd/Bang.tsx`: `useContext(KhungCtx).datQ`; chip `.qchip` "Ô tìm: …"; `rongTxt` (bảng trống vì ô tìm). `pages/eo/TrangPo.tsx`: cột ẩn `poMa` (xls) trong bảng dòng LK.

## 02/12/2026 — v0.190: Menu Đơn PO › PO tổng

- `lib/nav.ts`: mục `{ to: "/eo?chip=tat_ca", label: "PO tổng", icon: "file", dem: "tat_ca", con: mocCua("tat_ca", true) }` đầu nhóm "Theo dõi". `pages/eo/DsPo.tsx` MAN.tat_ca nhãn "PO tổng".

## 02/12/2026 — v0.191: Cột Ghi chú / ID CRM / ID đặt hàng hiện sẵn

- `pages/eo/TrangPo.tsx` cột `gcLk`, `crmLk`, `datLk` (bỏ `gc` ẩn cũ); `pages/DonHang.tsx` cột `gcDl`, `crmDl`, `datDl` (loại `ghi_chu`, `id_crm`, `id_dat_hang` khỏi nhóm cột cũ `x_*`);
  `pages/eo/DsPo.tsx` khoá `khoPo`, `gcPo` (hiện), `pages/DieuHanhDemo.tsx` `AN_PO` thêm các cột Đơn PO. Class `.o-gon` (cắt "…" 220px, title đầy đủ).

## 02/12/2026 — v0.192: Thứ tự menu Đơn PO

- `lib/nav.ts`: mục PO tổng chuyển xuống sau "Yêu cầu thay đổi" (cuối nhóm "Theo dõi"); PO tồn đứng đầu.

## 02/12/2026 — v0.193: Tấm đơn hàng — khối Thông tin đơn

- `pages/eo/TamDongPo.tsx` `TamDong`: `TheHop` "Thông tin đơn" trước "3 loại ngày". `gd/bo-sung.css`: ẩn `.the-noi` khi `.rsheet.open` / `.sheet.open`.

## 02/12/2026 — v0.194: Excel bảng dùng chung xuất đủ cột

- `gd/Bang.tsx` `xuat`: `cot.filter((c) => c.l && (c.t || c.v || c.x))` (trước: chỉ cột không ẩn + cột `xls`). Cờ `xls` giờ chỉ còn ý nghĩa ghi chú.

## 03/12/2026 — v0.195: Công cụ bảng lên thanh trên, thẻ số gọn, menu Chờ tôi duyệt, tab Kế hoạch về, hàng loạt ở danh sách PO

- `gd/ThanhTren.tsx`: `useMayTinh()`, `useChiemTb(id, bat)` (bảng đầu tiên đăng ký giữ ô `#tb-tren`). `gd/Bang.tsx`: prop `lenTren` (mặc định true) → portal tên + số dòng + Bộ lọc / Cột / Excel
  vào `#tb-tren`; chip + `congCu` ở `.tbar.tbar-gon`. `components/AppShell.tsx`: `<div className="tb-tren" id="tb-tren" />` trước NutTaiLai, KHÔNG render khi trang có tab chữ; nút "? Giải thích" class `rl gt`.
- `gd/bo-sung.css`: `.tb-tren`, `.tb-noi`, `.kpi` gọn, `.top .ttl{flex:0 100 auto;min-width:145px}`, `.top .tabs{flex:0 1 auto}`, ≤ 1400px ẩn tên bảng + "?" thay "? Giải thích".
- `lib/nav.ts`: nhóm "Chờ tôi duyệt" (dem `viec:duyet`, `viec:td`, `viec:sbh`, `viec:yc`); "Tất cả". `AppShell` `demCua` thêm `td`, `sbh` từ chi_tiet "duyet".
  Backend `viecCanLam.ts` tách `td` / `dm`; `routes/eo.ts` CHIP_EO `sau_bh_cho_toi`.
- `pages/eo/TrangPo.tsx` tab `kh` (BangDemo `pd-kh-tuan` pivot tuần + `pd-kh` các đợt). `pages/eo/DsPo.tsx`: tick mọi danh sách, ThanhViec hàng loạt, `NgayDkHangLoatPo` (BulkPlanModal nhiều PO),
  `KeHoachExcelModal`; `GiaiTrinhHangLoatModal` thêm prop `ids`.
- Skill `~/.claude/skills/khung-giao-dien-3t` cập nhật kit (Bang, ThanhTren, Khoi, bo-sung.css, mẫu AppShell / nav) + luật vị trí công cụ, thẻ số gọn, menu, hàng loạt.

## 04/12/2026 — v0.196: Kế hoạch tuần KRF dựng lại + Nhật ký PO mặc định đóng

- `pages/KeHoachTuan.tsx` viết lại: 1 `BangDemo` (`id` "krf" / "krf-po"), cột tuần `w_<Yyy-Wnn>` render `<input className="inp o-tuan">`, state `cells` / `orig`, `luu()` → `/plans/bulk` loai TUAN thay_the;
  `ThanhViec` (Lưu · Nhập Excel · Tải mẫu · Thêm tuần · Hoàn tác); bỏ WeekGrid / chọn EO. Backend `routes/plans.ts` `/lines` kem_ke_hoach SELECT thêm `tuan, loai`.
- `pages/eo/TrangPo.tsx`: khoá `po-jr2` (mặc định đóng). `gd/bo-sung.css`: `.o-tuan`, `.dt-only`, `.tbl th .s{white-space:pre}`, ô tìm 170px ≤ 1600px.

## 04/12/2026 — v0.197: Phân trang bảng, KRF xem theo mã LK, cột kế hoạch PO

- `gd/Bang.tsx`: prop `soDongTrang` (state `coTrang` lưu `bang-trang:<id>`, `trang`; thanh `.tpg`). Không truyền = như cũ (tối đa `max`).
- `pages/KeHoachTuan.tsx`: tab thanh trên `nhap` / `ma` (`?xem=ma`), `XemTheoMa` (gộp theo part_code, cột tuần render `.o-kt` KH / TT). Query thêm `kem_ve=1`.
- Backend `routes/plans.ts` `/lines`: `kem_ve=1` → `ve` (matched_eo_item_id, doc_date, SUM qty, bỏ phiếu hủy) + `kh_all` (mọi item_plan còn hiệu lực).
- Backend `routes/eo.ts` dsEo: CTE `kh` thêm `q`, `qh` → `sl_kh`, `sl_kh_den_han`; cache `eo:ds-v6` `dateSensitive`. FE `pages/eo/DsPo.tsx` cột `slKh`, `chuaKh`, `veKh`;
  `pages/DieuHanhDemo.tsx` AN_PO ẩn; `pages/eo/TrangPo.tsx` thẻ Số lượng thêm 3 dòng (`khTong`, `khChua`, `khDenHan`).
- Skill `khung-giao-dien-3t` cập nhật Bang.tsx + bo-sung.css + mô tả `soDongTrang`.

## 04/12/2026 — v0.198: Công cụ bảng lên thanh trên cả ở trang có tab

- `components/AppShell.tsx`: trang có `tabsTren` → `<div className="tb-tren hang2 gd-p" id="tb-tren" />` ngay SAU `</header>` (không đặt trong header: flex-wrap làm hàng tab vỡ nhiều dòng).
- `gd/bo-sung.css`: `.tb-tren.hang2` (padding 6×22, nền kính mờ như `.top`, viền dưới); hiện tên bảng ở dải này.
- Skill `giao-dien-apple` thêm mục "Vị trí công cụ"; skill `khung-giao-dien-3t` cập nhật; CLAUDE.md toàn cục thêm 1 dòng.

## 04/12/2026 — v0.199: ↓ Excel cho DataTable (bảng kiểu cũ)

- `components/DataTable.tsx`: props `tenFile`, `xuatExcel` (mặc định true); `chuText(ReactNode)` lấy chữ hiển thị (children, hoặc props t / text / ma / v / value / title của thành phần);
  số "1.234,5" → số. Nút đặt trên thanh công cụ bảng (điều kiện hiện thanh thêm `xuatExcel && rowsIn.length`).
- `xuatExcel={false}`: DieuHanh (bảng có `xuat`), KeHoachMisa, ReportAmisKhongEo, EoListInner, BangTrachNhiem (bảng chi tiết). `pages/reports/ReportTuan.tsx`: `gt` số thô, `tenFile`, Excel bảng tóm tắt.

## 06/12/2026 — v0.200: Cổng hàng về theo kế hoạch cho App Mục tiêu

- `GET /api/partner/ke-hoach-ve?tu=&den=` (docKey) → `lib/keHoachVe.ts` `tinhKeHoachVe()`; bọc `cachedReport("doi-tac:ke-hoach-ve:<tu>:<den>", ["eo","amis"], dateSensitive)`.
- Nhãn: `nhanCua(supplier)` — `khoa()` chứa karofi / livotec / korihome hoặc bằng krf / lvt / krh. Kế hoạch: `item_plan` chưa xoá (NGAY + TUAN), ngày ≤ min(den, hôm nay).
- FIFO mỗi dòng: `q_den` (phiếu `doc_date <= den`) cho số kỳ, `q_tat_ca` (mọi phiếu) cho đợt trễ; đợt trước `tu` tiêu hàng về trước. Trễ = ngày dự kiến < hôm nay và chưa đủ.
- `so_lan_lui` = `demLui()` (lib/theoDoi.ts) trên event_log ADD/UPDATE/DELETE/BULK_PLAN của các dòng trong top 50 (theo dòng LK, không theo đợt). Trả thêm `so_ngay_tre`, `tong_dot_tre`, `kh_den_han_toi`.

## 07/12/2026 — v0.201: Bảng phân quyền thẩm định / duyệt theo loại hình PO

- Yêu cầu (nguyên văn, kèm ảnh bảng Phân loại / Thẩm định / Duyệt): "dựa vào phân quyền này. khi tạo PO khóa cứng các phân quyền này. nếu người tạo chọn sai phân quyền,
  PO đó sẽ hiện cảnh báo có thể sai phân quyền. cần lưu ý. KTT = Kế toán trưởng".
- `backend/src/lib/phanQuyenDuyet.ts` = NƠI ĐỊNH NGHĨA DUY NHẤT: `VAI_TRO_DUYET` (8 mã), `MA_TRAN_PQ`, `quyTacCuaLoaiHinh` (regex `D(\d+)`; `/C` ưu tiên; 101–103, 401, 402, 501–502 riêng;
  còn lại theo chữ số đầu 2/3 → D2_D3, 6 → D6, 7 → D7), `kiemTraPhanQuyen` (thuần, không đọc DB), `docVaiTroDuyet` (users + Gmail phụ). FE KHÔNG chép ma trận.
- Cách đọc bảng (giả định đã chốt khi làm): dấu phẩy / xuống dòng trong ô Thẩm định = các nhóm đều bắt buộc; "/" = hoặc. "TP TN/Trợ lý vận hành" (duyệt D101) = TP/TN vận hành hoặc Trợ lý vận hành.
- Migration `0031_phan_quyen_duyet.sql`: `users.vai_tro_duyet` (CSV), `eo.canh_bao_pq` (JSON; NULL = chưa kiểm).
- API: `POST /api/eo/kiem-tra-phan-quyen` (form gọi trực tiếp, debounce 400ms), `GET /api/users/vai-tro-duyet`, `PUT /api/users/:email/vai-tro-duyet` (Admin, event `SET_VAI_TRO_DUYET`),
  `/users/directory` trả thêm `vai_tro_duyet`. `POST /eo/:id/submit` tính + lưu `canh_bao_pq`, metadata SUBMIT_EO có `nhom_pq`, `canh_bao_pq`; trả `canh_bao_pq`.
- Danh sách PO: `DongEo.so_cb_pq`, cột lọc `pq` (cache `eo:ds-v7`); FE `cotDsPo` cột "Phân quyền". Chi tiết PO (`TrangPo`): badge + khung cảnh báo trong thẻ Tiến trình.
- Form (`EoForm`): ô chọn người chia nhóm "✓ Đúng vai trò" / "Khác (sẽ cảnh báo)", dòng yêu cầu của nhóm, khung cảnh báo, confirm trước khi gửi nếu còn cảnh báo.
- Kiểm thử local: D101 đúng → 0 cảnh báo; sai người → 3 cảnh báo; D402 thiếu mã 3TDO → cảnh báo, có mã → hết; `PO.D302.Khác/C` → nhóm XXX/C; `PO.MISHIO` → không thuộc nhóm;
  gửi trình PO nháp → lưu 3 cảnh báo, chi tiết PO + cột danh sách hiển thị đúng.

## 07/12/2026 — v0.202: Cảnh báo sai phân quyền màu đỏ + xác nhận lần 2

- Yêu cầu (nguyên văn): "hiện cảnh báo đỏ, nguy hiểm khi chọn sai phân quyền, khi ấn tạo lại hiện 1 cảnh báo nữa xác nhận chắc chắn không sai phân quyền chứ".
- `EoForm`: khung cảnh báo đổi sang đỏ (`--danger-bg` / `--danger-ink`, viền `--danger`, `role="alert"`); `submit(send, daXacNhanPq)` — còn cảnh báo và chưa xác nhận
  (gửi trình: luôn; lưu nháp: chỉ khi tạo mới) → mở `Modal` đỏ (danh sách cảnh báo + quy định đúng + checkbox bắt buộc "Tôi đã kiểm tra và chắc chắn không sai phân quyền"),
  nút "Vẫn gửi trình / Vẫn tạo PO" khoá tới khi tick → gọi lại `submit(send, true)`. Bỏ `confirm()` trình duyệt của v0.201.
- `TrangPo`: badge `b-err` "⛔ Có thể sai phân quyền" + khung đỏ; `DsPo` cột Phân quyền badge đỏ.
- Kiểm thử local: chọn sai người → khung đỏ; bấm Gửi trình → hộp xác nhận, nút khoá; tick → gửi được, PO mở ra có khung đỏ.

## 07/12/2026 — v0.204: API full danh sách Sổ đơn hàng

- `GET /api/partner/so-don-hang` (docKey) ở `routes/partner.ts`: `damBaoDongCache(xayDongSdh)` rồi đọc toàn bộ `dong_cache` (`lamTuoi`), lọc trong JS (`TT_SDH` mã → `trang_thai_don_hang`,
  `COT_NGAY_SDH` theo → cột ngày, `gd_hien_tai`, `ma_phe_duyet` / `eo_code`), sắp theo cột ngày + item_id, cắt trang. Trả `tong`, `con_nua`, `rows` (đủ trường dòng Sổ đơn hàng).

## 11/12/2026 — v0.205: Tấm đơn đặt — Lưu ngày DK khi đã lên đủ kế hoạch

- `TamDongPo` `onLuu`: đọc `GET /plans/item/:id`; tổng + SL ≤ SL đặt → `POST /plans`; ngược lại chọn đợt `loai <> 'TUAN'` có `planned_date` = ngày DK hiện tại (dự phòng: đợt muộn nhất)
  → `PATCH /plans/:id` { planned_date, planned_qty = min(SL, SL đặt − tổng đợt khác), ghi_chu nếu có }. `TamDong.luu` map mã lỗi (`PLAN_EXCEEDS_QTY`, `READ_ONLY`, `WEEK_PLAN_DATE_LOCKED`) sang tiếng Việt.

## 13/12/2026 — v0.206: API nhận đơn hàng tạo PO / thêm dòng (`POST /api/partner/po`)

- Yêu cầu (nguyên văn): "cần API tạo đơn hàng trên po mua hàng (gồm cả trạng thái mới tạo và đã đv duyệt rồi). Truyền đơn hàng sang".
- `backend/src/routes/nhanPo.ts`, mount `app.route("/api/partner/po", …)` ở `index.ts` TRƯỚC `/api/partner` và session. Secret mới `TAO_PO_API_KEY` (tách khỏi `DOC_API_KEY` chỉ đọc).
- Body: `nguon` ([a-z0-9_-] ≤40), `ma_ngoai` (≤100), `trang_thai` MOI_TAO | DA_DUYET, `po`? (eo_code hoặc approval_code), `nguoi_tao`, `nguoi_duyet`, `nguoi_tham_dinh`[],
  `duyet_luc` (YYYY-MM-DD[ HH:MM[:SS]] giờ VN), `ghi_chu_duyet`, `tieu_de`, `noi_dung`, `loai_hinh`, `phong_ban`, `items`[{ part_code, part_name, warehouse, supplier,
  current_qty | so_luong, reason, crm_id, order_id, ghi_chu, don_gia_du_kien }].
- Chống trùng: `po_nhan_ngoai` UNIQUE(nguon, ma_ngoai) — INSERT giữ chỗ (eo_id NULL) trước khi ghi; lỗi → xoá giữ chỗ + xoá PO rỗng vừa tạo; trùng đang chạy → 409 DANG_XU_LY.
- DA_DUYET tạo mới: eo chèn DRAFT (lấy id) rồi 1 batch: dòng + eo_submission v1 APPROVED (note "Duyệt ngoài…") + eo_approval REVIEW/FINAL APPROVED (assigned_at = action_at = duyet_luc)
  + UPDATE eo ISSUED (approval_code, current_submission_id bằng subquery, canh_bao_pq, issued_by = nguoi_duyet) + event SUBMIT_EO / APPROVE_FINAL / ISSUE_EO (metadata duyet_ngoai) + notify.
  Sau batch: `recomputeMatch`, bump eo + amis.
- Thêm dòng: PO DRAFT / ISSUED; sau BH `created_after_issue = 1`, post_issue PENDING (notify người duyệt mua) hoặc APPROVED (by nguoi_duyet). Event IMPORT_ITEMS kèm `after_issue`.
- Trả: `{ ok, nguon, ma_ngoai, hanh_dong: TAO_PO|THEM_DONG, eo_id, eo_code, approval_code, trang_thai, canh_bao_pq?, dong[{id, part_code, warehouse, current_qty, post_issue_status?}] }`.
  `GET /api/partner/po?nguon=&ma_ngoai=` = kết quả đã lưu + `trang_thai_po_hien_tai`.
- Notification loại mới `api_draft` (PO Nháp nhận qua API).

## 15/12/2026 — v0.208: Khoá riêng app linh kiện + cờ `chi_them_neu_nhap` cho `POST /api/partner/po`

- Lý do: app linh kiện (v1.627) — "Khi mua hàng xác nhận đồng ý chuyển sang mua hàng của một đơn thiếu linh kiện thì tự động trên hệ thống EO MUA HÀNG sẽ tạo ra một EO
  đơn chờ đặt ... (1 PO có thể có nhiều yc)". Bên đó gom ticket vào PO Nháp đang mở theo (người Mua hàng × nhóm phân loại).
- `routes/nhanPo.ts`: Hono `Variables { chiNguon }`; middleware nhận `TAO_PO_API_KEY` (mọi nguồn) hoặc `TAO_PO_KEY_LINHKIEN` (đặt `chiNguon = "linhkien"`) — POST / GET với
  `nguon` khác → 403 `NGUON_KHONG_DUNG_KHOA`. Body thêm `chi_them_neu_nhap?: boolean`: có `po` mà PO ≠ DRAFT → 409 `PO_KHONG_CON_NHAP` (kiểm TRƯỚC 409 cũ, không giữ chỗ).
- Không đổi hành vi cho eOffice (không gửi cờ = như cũ).

## 14/12/2026 — v0.207: Link `/EOI-<id>` → chi tiết đơn

- Yêu cầu: link ngoài `https://muahang.dichvu3t.workers.dev/EOI-9141` không mở chi tiết (về Tổng quan).
- FE `App.tsx` `MoTheoMa` (route `*`): regex `^/(EOI-\d+)/?$` → `GET /api/xem/dong-po?ma=` → `Navigate /eo/<eo_id>?dong=<item_id>`; lỗi / không khớp → `/`.
  React Router v6 không hỗ trợ tiền tố trong 1 đoạn (`/EOI-:id`) nên bắt ở `*`.
- `TrangPo` effect theo `[id]`: `?dong=` → `setTamDong`, xoá `dong` khỏi URL (replace). BE `xemNhanh.ts` `GET /dong-po` { item_id, eo_id } (EOI-n = eo_item.id, khác = legacy_id).

## 17/12/2026 — v0.209: Việc của tôi — cột "SL còn thiếu"

- `frontend/src/pages/ViecCuaToiDemo.tsx`: trường `thieu` = `so_luong_con_thieu` (đã có trong mỗi phần tử `/api/viec-cua-toi` vì Viec = DongTheoDoi + han); cột `{ k: "thieu", t: "num", v }`.
  Excel: `BangDemo` (xuat theo cot có t/v) + nút đáy `exportRowsToXlsx(rows, cot…)` → tự có cột. Không đổi backend.

## 17/12/2026 — v0.210: Tiến trình PO — kết quả duyệt G1–G3

- `TrangPo` `ketQuaDuyet(k)`: từ `d.submissions` (lần trình `eo.current_submission_id`) + `d.approvals` cùng lần trình. G1: PO DRAFT/REJECTED có phiếu REJECTED/REQUEST_UPDATE → đỏ "Bị trả lại / Bị yêu cầu sửa";
  còn lại "Đã gửi trình" (`submitted_at`, `submitted_by`). G2 (REVIEW) / G3 (FINAL): tất cả APPROVED → "Đạt" / "Đã duyệt" (giờ = action_at muộn nhất); một phần → "Đang xử lý · x/y đạt";
  `skip_review` hoặc toàn SKIPPED → "Bỏ qua thẩm định". Dùng cho tooltip + ngày luồng ngang và cột trạng thái / người trong danh sách xổ.

## 17/12/2026 — v0.211: Thẩm định Từ chối — hiển thị

- Luật (WORKFLOW_SPEC §4, B6, giữ nguyên): REVIEW `REJECTED` vẫn mở FINAL (`approvals.ts` nhánh REVIEW, cùng đường với approve). Chỉ sửa hiển thị.
- `gd/Khoi.tsx` `MocLuong.tc?: string` → class `st tc` (CSS `bo-sung.css` chấm đỏ ✕), nhãn `tg late` = tc. `TrangPo.ketQuaDuyet` trả `tc` + `yk` (ý kiến từng người từ chối)
  khi có phiếu REJECTED ở REVIEW/FINAL; khung `role="alert"` khi `WAITING_FINAL_APPROVAL` và G2 có từ chối.

## 23/12/2026 — v0.212: Phiếu nhập AMIS từ API hệ thống kho (3TTA-261213-219755)

- `lib/amisNguon.ts`: `taiPhieuNhap` (phân trang 1.000, 409 → tải lại 1 lần, lỗi → `LoiNguonKho`), `phanLoaiDongApi` (hàm thuần: `nhap` / `can_xem`), `sangMisaRow` (về khoá cột MISA).
- `GET /api/amis/nguon-kho?tu=&den=` (quyền `canImportAmis`, mặc định 45 ngày, CHỈ ĐỌC). Ghi vẫn qua `POST /amis/import`; `nguon: "API_KHO"` + `SYNC` → 400 `NGUON_KHONG_DONG_BO`.
- Đặc điểm API: không báo chứng từ bị xoá / sửa; đổi mã PO thì còn cả 2 bản (bản mới có `capNhatLuc` lớn hơn); dòng giống hệt nhau bị gộp.
- Vars `KHO_API_BASE_URL`; secret `KHO_API_KEY` (đặt bằng `dat-khoa muahang KHO_API_KEY`). API còn có tồn kho công ty / KTV — chưa dùng.

## 23/12/2026 — v0.213: Tự đồng bộ phiếu nhập từ hệ thống kho

- `routes/amis.ts`: `nhapPhieu(db, body, email, eventEmail)` tách từ `POST /import` (dùng chung); `dongBoKho(env, nguoi | null)` — null = tự động (người ghi lô `BOOTSTRAP_ADMIN_EMAIL`, event `user_email` NULL).
  `GET /amis/dong-bo` trạng thái, `POST /amis/dong-bo` bấm tay (`canImportAmis`, luôn tải). Không có dòng mới → không tạo lô.
- Trạng thái JSON ở `app_settings.amis_dong_bo`: `phien_ban, nap_luc, xong_ngay, luc_kiem, luc_lay, them_moi, can_xem, kieu, loi`. Tự động: `xong_ngay` = hôm nay → thôi; so `phien_ban` bằng `/tinh-trang` trước khi tải.
- Cron `0 * * * *` (đồng bộ kho TRƯỚC, rồi quét lỗi + cổng nhiệm vụ) và `30 * * * *` (chỉ đồng bộ kho).
- `viecCanLam` mục `amis_nhap`: bỏ nhắc khi `xong_ngay` = hôm nay.

## 25/12/2026 — v0.215: Hủy PO bị từ chối

- `apHuyEo` + `POST /eo/:id/cancel` nhận `REJECTED` như `DRAFT` (`canManageEo`, không phiếu); event `CANCEL_EO` có `before.trang_thai`.
- `POST /eo/:id/reopen`: chưa có `approval_code` và lần trình hiện tại `eo_submission.status = 'REJECTED'` → về `REJECTED`, còn lại `DRAFT`.
- FE `quyenEo.canCancel` thêm REJECTED; `CancelModal` không chuyển sang phiếu; ẩn nút tạo yêu cầu ở PO REJECTED (`TrangPo`, `EoQuickView`).

## 25/12/2026 — v0.216: LK đã đặt

- `frontend/src/pages/LkDaDat.tsx` (route `/lk-da-dat`, menu `nav.ts`), nguồn `GET /so-don-hang` qua `taiSoDonHang` (chung cache với LK tồn), không sửa backend. `ngayDat()` = `ngay_dat_hang`, dự phòng `ngay_tao`.
- URL: `?thang=2026-11|2026-12` (`tat_ca` = mọi tháng, không có = tháng hiện tại), `?xem=gop`. 2 `BangDemo` id `lk-da-dat`, `lk-da-dat-gop`; bấm dòng = `TamDongPo`, bấm dòng gộp = lọc các dòng của mã + kho đó.
- Ô Tháng + cách xem nằm ở `truoc` của `useThanhTren`; thanh trên 1 hàng, rút gọn nhãn theo bề ngang bằng `@container lkd` (`bo-sung.css`, chỉ áp cho màn có `.lkd-ct`).

## 26/12/2026 — TDH-067 phần 1: tách ngày dự kiến / kế hoạch tuần (v0.217)

- `lib/loaiKeHoach.ts`: `KH_NGAY_SQL(p)` (ngày dự kiến), `KH_BAO_CAO_SQL(p)` (báo cáo, DVBH, Mục tiêu), `TONG_KH_SQL` / `tongKeHoach` (tổng lớn nhất trong 2 loại, so SL đặt). Câu SQL mới đọc `item_plan` phải dùng 1 trong 2 bộ lọc.
- Dùng `KH_NGAY_SQL`: `computeTienDo01`, `dsEo` (ndk_som), `tien-do-tomtat`, tự giải trình R4. Dùng `KH_BAO_CAO_SQL`: `planRowDataset`, `keHoachVe`, `buildDvbhRows`, `plan-tuan`, `dsEo` (sl_kh).
- `plannedSum(db, id, tuan)`; `/plans/bulk` chỉ so cùng loại; `catKeHoach(..., slMoi, ...)` nhận SL mới, tự tính phần dư từng loại; sự kiện sửa / xóa đợt có `metadata.loai`.
- `demLui`: đợt tuần có khóa bắt đầu bằng "w", BULK_PLAN thay thế chỉ so và xóa đợt cùng loại. KRF từ mail: có đợt NGAY thì bỏ qua đợt TUAN; chỉ có TUAN vẫn là sửa tay.
- Khóa cache tăng: `rep:tien-do-01:v2`, `rep:plan-rows:v2`, `tl:goc-theo-doi:v10`, `eo:ds-v8`, dong_cache `gd5`. Lên bản thật ở v0.217.

## 26/12/2026 — TDH-067 phần 2: kiểm file ngày dự kiến 4 cột (v0.217)

- `lib/importNgayDk.ts` › `kiemNgayDk(db, u, rows)` chỉ đọc; `POST /api/plans/ngay-dk/kiem` `{ rows: [{ _row, ma_po, part_code, warehouse, planned_date }] }`, tối đa 5.000 dòng → `{ rows: DongKiem[], tong }`.
- `DongKiem.viec[]` = việc phần 3 sẽ ghi: `doi` (id đợt NGAY đổi ngày), `them_sl` (đợt mới = SL đặt − tổng các đợt NGAY). Phần ghi phải gọi lại `kiemNgayDk`, không tin `viec` từ client.
- Mã kết quả: `TRONG_NGAY, THIEU_COT, SAI_NGAY, KHONG_CO_PO, PO_DA_HUY, CHUA_BAN_HANH, KHONG_CO_MA, SAI_KHO, DONG_DA_HUY, KHONG_CO_QUYEN, DA_VE_DU, TRUNG_NGAY_CU, NGAY_DA_QUA, KHOP_NHIEU_DONG, GOP_DOT, TRUNG_TRONG_FILE, LAP_TRONG_FILE`.
- FE `lib/planExcel.ts` › `docFileNgayDk(file)`: nhận tên cột gần giống, trả `thieuCot`; ô ngày sai dạng gửi nguyên văn để server báo lỗi.

## 26/12/2026 — TDH-067 phần 3: ghi ngày dự kiến 4 cột (v0.217)

- `ghiNgayDk(db, u, rows, chon, tenFile)`; `POST /api/plans/ngay-dk/import` `{ rows: cả file, chon: [_row], ten_file }` → `{ du, so_dot_ghi, da_luu, them_ngay, doi_ngay, lui, khong_luu[], tong }`. `du = false`: có người vừa sửa cùng dòng, giao diện cần kiểm lại file.
- Ghi theo lô bằng `json_each`, chung 1 batch: INSERT event_log chạy TRƯỚC UPDATE / INSERT item_plan với cùng điều kiện (đợt còn đúng ngày cũ; tổng đợt NGAY + SL thêm ≤ SL đặt) nên nhật ký và dữ liệu luôn khớp khi bấm đúp.
- Sự kiện: `UPDATE_PLAN` / `ADD_PLAN`, `metadata = { nguon: "import_ngay_dk", ten_file, dong_file, loai: "NGAY", plan_id? }`; `eventLabels.ts` hiện "import <tên file>".
- `DongKiem.kieu` THEM / DOI, `lui`.

## 26/12/2026 — TDH-067 phần 4: giao diện import ngày dự kiến (v0.217)

- `pages/donhang/ImportNgayDk.tsx` › `ImportNgayDkModal`, `coImportNgayDk(me)`; gọi ở `DsPo.tsx`, `DonHang.tsx`. Sau khi ghi: `invalidateQueries()` toàn bộ.
- `BangDemo` thêm `chonDuoc(r)`: dòng nào được tick, "chọn tất cả" bỏ qua dòng không được.
- `planExcel.ts` › `ghiFileNgayDk(ten, rows, them)` dùng cho file mẫu và file dòng lỗi; `excel.ts` `BookSheet.cotChu` = cột định dạng chữ.
- `bo-sung.css`: `.ndk-*`, `.note.red`, `.note.grn`; `.gd .rsheet{width:auto!important}` dưới 980px.

## 26/12/2026 — TDH-067 phần 5: nhãn ngày tạm + SL theo từng loại (v0.217)

- FE `lib/loaiKeHoach.tsx` = bản đối ứng của backend `lib/loaiKeHoach.ts` (đổi quy tắc phải sửa cả hai): `dotNgayDk`, `dotBaoCao`, `dotBaoCaoNhieuDong`, `tongCungLoai`, `tongLonNhat`, `tongKhBaoCao`, `ngayDkTuDot`, `nguonNgayDk`, `<NhanTam>`, `<DaiNgayTam>`.
  Màn mới hiện ngày dự kiến phải kèm `<NhanTam tuan={r.ndk_tam_tuan} />` và cột Excel `nguonNgayDk`.
- Backend: `DongTheoDoi.ndk_tam_tuan`; `GET /eo` thêm `ndk_som_tam`, `so_dong_tam`; Điều hành `ndk_tam`. Cache: `tl:goc-theo-doi:v11`, `eo:ds-v9`.
- `PlanModal` nhận `plans` thay cho `plannedOf`; `doiChieuDong` trừ dần từng loại riêng khi dòng có cả hai.

## 26/12/2026 — TDH-063 phần 1: tính đáp ứng theo đối tác

- `lib/dapUng.ts`: `gocDapUng(db)` (đợt đến hạn + phiếu về theo ngày + số lần lùi; cache `rep:dap-ung-goc:v1`, version eo / amis + ngày), `tinhDapUng(goc, { kieu, ky, tu, den, doi_tac, kho })` (hàm thuần), `danhSachKy`, `kyHienTai`, `kyHopLe`.
- `GET /api/reports/dap-ung-doi-tac?kieu=tuan|thang|quy|khoang&ky=Y26-W50|…&tu=&den=&doi_tac=&kho=&thieu=1` → `tong`, `theo_ky`, `doi_tac[]` (kèm `theo_ky`), `thieu[]`, `ds_ky`, `ds_doi_tac`, `ds_kho`. Mã tháng `2026-12`, quý `2026-Q4`.
- **Import vòng**: `lib/theoDoi.ts` import `routes/reports.ts`, nên `reports.ts` không được import thứ gì dẫn về `theoDoi.ts`. Vi phạm thì typecheck vẫn đạt nhưng Worker báo "Unexpected reserved word", không khởi động.
  Đổi import ở backend → chạy thử `wrangler dev` trước khi deploy.

## 26/12/2026 — v0.218: TDH-063 phần 2 – 6

- Backend: `gocDapUng` thêm `chua` (dòng chưa lên KH; cache thêm version theo_doi), `tinhDapUng` trả `sl_chua_kh`, `dong_chua_kh`, `theo_nguoi`, `chua[]` (`trong_ky`); route thêm `gan=N` (N kỳ gần nhất).
- FE `pages/reports/`: `kyBaoCao.tsx` (`useKyBaoCao`, `ChonKy`, `tenKy`, `phanTram` làm tròn xuống, `MaChep`), `DapUngDoiTac.tsx` (`bc=dap-ung`), `TienDoVeHang.tsx` (`bc=tien-do-tuan`, giữ khoá link cũ), `TamDapUng.tsx`.
  `DonHang` không dựng lại trang khi chỉ đổi kỳ / lọc của báo cáo. `ChonNhieu` thêm `nhanNgan`. CSS `.du-*` cuối `bo-sung.css`.
- `/reports/tien-do-tuan` (cách tính theo mốc) còn dùng cho bảng từng dòng cũ.
