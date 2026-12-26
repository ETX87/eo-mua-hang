# Tổng hợp logic — App EO Mua hàng (`muahang`)

> Mô tả logic **đang chạy thật** (theo code + `CLAUDE.md` tới 18/11/2026). `CLAUDE.md` giữ chi tiết kỹ thuật (tên hàm, bảng,
> lý do từng quyết định); file này là bản tóm tắt nghiệp vụ. Logic đổi thì sửa đè đúng mục; lịch sử ở `nhat_ky_lam_viec.md`.
> Không ghi tài khoản, mật khẩu, khoá. Quyền chi tiết: `../PERMISSION_SPEC.md`; quy tắc theo dõi: `../THEO_DOI_LINH_KIEN_DAT.md`.

## 1. Hệ thống là gì

- Quản lý **đơn đặt mua linh kiện (EO / PO)** của 3T từ lúc lập tới khi hàng về đủ: lập EO → thẩm định → duyệt cuối → ban hành
  (cấp mã phê duyệt `3TDO-…`) → kế hoạch hàng về → đối chiếu phiếu nhập AMIS → báo cáo, theo dõi vi phạm.
- Worker `muahang` (Hono) + D1 `eo-mua-hang-db` + giao diện React; Google OAuth. Không cron, không R2 — việc nền chạy sau request
  (`waitUntil`). Đính kèm lưu Google Drive.
- Giao diện (v0.140): phong cách Apple cho toàn app — token ở `frontend/src/theme.css` (giữ tên biến cũ, đổi giá trị), lớp dùng chung `.btn .input .select .card .badge .tbl .seg .ptabs .qv-*`.

## 2. Vai trò & quyền (tóm tắt — đủ ở `../PERMISSION_SPEC.md`)

| Vai trò / cờ | Việc chính |
|---|---|
| Admin | Toàn quyền, hủy EO đã ban hành, mở lại EO đã hủy (có mã PO → Đã ban hành, chưa ban hành → Nháp; bắt buộc lý do, log `REOPEN_EO`), cấu hình |
| KH cung ứng (`la_nv_dat_hang`) | Lập EO, sửa / thu hồi EO của mình, kế hoạch hàng về, giải trình |
| Kế toán (`la_ke_toan`) | Nhập / sửa dữ liệu AMIS (hủy dòng sai, đồng bộ lại kỳ) |
| Kho (`la_nv_kho`) | Theo dõi hàng về kho phụ trách |
| Theo dõi tiến độ (`la_theo_doi_td`) | Xem toàn bộ, nhắc nhở vi phạm |
| View (`la_view`) | Chỉ xem |

- **Xem không giới hạn**, quyền chỉ áp lên thao tác. Người thẩm định / người duyệt cuối gán theo từng EO.

## 3. Luồng duyệt EO

`DRAFT` → gửi trình → `IN_REVIEW` (các phiếu thẩm định REVIEW) → hết phiếu chờ → `WAITING_FINAL_APPROVAL` (phiếu FINAL) →
duyệt cuối → `ISSUED` (cấp mã `3TDO-NNNNNN`). Từ chối → về người lập.

- Mỗi thao tác "giữ chỗ" phiếu bằng 1 UPDATE có điều kiện → bấm đúp / 2 người duyệt cùng lúc không cấp 2 mã, không mở 2 phiếu FINAL.
- Sửa dòng chỉ khi EO `DRAFT` hoặc `ISSUED`; người lập thu hồi EO đang trình (`recall`) để sửa.
- **Hủy PO bị từ chối (v0.215)**: người lập / KH cung ứng / Admin hủy thẳng, bắt buộc lý do, không cần phiếu (PO chưa từng ban hành). Admin mở lại → về "Từ chối", không về Nháp.
- Mã EO mới tiền tố `MH-` (mã `EO-` cũ giữ nguyên).
- Sau ban hành: thêm dòng (người duyệt cuối / Admin duyệt hoặc từ chối), hủy 1 dòng (bắt buộc lý do — dòng hủy không tính SL đã về),
  **kết thúc sớm** (0 < đã về < SL đặt → SL đặt = SL đã về, cắt kế hoạch), giảm SL đặt (tự cắt đợt kế hoạch xa nhất), thay mã tương đương
  (`part_code` = mã đang dùng, `part_code_goc` = mã duyệt gốc).

### 3a. Bảng phân quyền thẩm định / duyệt theo loại hình (v0.201)

Ma trận khoá cứng trong `backend/src/lib/phanQuyenDuyet.ts` (nơi định nghĩa duy nhất). Nhóm lấy từ số `D…` trong mã loại hình (vd `PO.D101.KRF` → D101).
Admin gán **vai trò duyệt** cho từng người ở Cài đặt › Người dùng (TP, GĐ Khối, Trợ lý vận hành, Kế toán kho, Kho, TP/TN vận hành, KTT = Kế toán trưởng, GĐ Công ty; 1 người nhiều vai trò).

| Nhóm (loại hình) | Thẩm định (mỗi ô = bắt buộc có ≥ 1 người) | Duyệt mua |
|---|---|---|
| D2, D3 (mọi `D2xx`, `D3xx`) | TP + GĐ Khối | GĐ Công ty |
| D101, 102, 103 | Kế toán kho | TP/TN vận hành hoặc Trợ lý vận hành |
| D401 – Hạn mức tồn kho | TP + GĐ Khối + Trợ lý vận hành | GĐ Công ty |
| D6 – Trả hàng (`D6xx`) | Kho + Kế toán kho | GĐ Công ty |
| D402 – Đơn bổ sung theo hạn mức D401 | Kế toán kho + TP/TN vận hành (phải ghi mã PD D401 `3TDO-…` trong tiêu đề / nội dung) | KTT |
| D501, 502 | Kế toán kho + TP/TN vận hành + Kho | KTT |
| Mã đơn XXX/C (mã có `/C`, ưu tiên trước số D) | Kế toán kho + KTT + Kho | GĐ Công ty |
| D7 (`D7xx`) | TP + GĐ Khối | GĐ Công ty |

- **Không chặn gửi trình.** Lệch bảng (thiếu vai trò thẩm định, người thẩm định / duyệt không đúng vai trò, người chưa gán vai trò, 1 người vừa thẩm định vừa duyệt,
  D402 thiếu mã D401, loại hình không thuộc nhóm nào) → form hiện **khung ĐỎ "NGUY HIỂM — CÓ THỂ SAI PHÂN QUYỀN"**; bấm Gửi trình (hoặc Lưu nháp khi tạo mới) → hộp xác nhận đỏ
  lần nữa, phải tick "Tôi đã kiểm tra và chắc chắn không sai phân quyền" mới bấm được "Vẫn gửi trình / Vẫn tạo PO" (v0.202). Gửi xong lưu `eo.canh_bao_pq` (JSON) + ghi vào `event_log` SUBMIT_EO.
- PO có cảnh báo: chi tiết PO hiện badge đỏ "⛔ Có thể sai phân quyền" + khung đỏ liệt kê; danh sách PO cột "Phân quyền" (Đúng / Có thể sai / Chưa kiểm = PO gửi trước v0.201). Gửi lại thì tính lại.

## 4. Kế hoạch hàng về & 3 loại ngày

- **Đáp ứng theo đối tác, Tiến độ về hàng (v0.218)**: tỷ lệ = SL về trong kỳ ÷ SL kế hoạch đến hạn, không quá 100%. Hàng về trừ dần cho đợt hẹn sớm nhất. Tuần chốt SL về ở Thứ Bảy; tháng, quý cộng các tuần
  (tuần thuộc tháng theo Thứ Bảy); khoảng ngày chốt ở ngày cuối khoảng, khớp số gửi App Mục tiêu. Dòng có kế hoạch tuần lấy theo tuần, không có thì theo ngày. Dưới 80% đỏ, từ 80% xanh.
  **Chưa lên kế hoạch** = SL đặt − max(SL đã lên KH, SL đã về), tính theo hiện tại, xếp vào kỳ ban hành PO (dòng thêm sau: ngày duyệt; đang chờ duyệt thì chưa tính), không cộng vào tỷ lệ.
- `item_plan`: `NGAY` (ngày về cụ thể) hoặc `TUAN` (đơn KH tháng KRF theo tuần). Tổng SL kế hoạch ≤ SL đặt. Import Excel tất cả-hoặc-không.
- **Ngày đặt hàng** của 1 dòng = ngày PO được duyệt mua (ban hành); dòng thêm sau ban hành = ngày dòng đó được duyệt. Có trong file Excel danh sách linh kiện (popup PO, LK đặt).
- **Đối chiếu kế hoạch ↔ MISA** (v0.165, `frontend/src/lib/keHoachMisa.ts`): phiếu nhập AMIS khớp dòng (MATCHED_EO, chưa hủy) xếp theo ngày CT, đổ lần lượt (FIFO)
  vào các đợt kế hoạch còn hiệu lực xếp theo ngày dự kiến; 1 phiếu có thể chia nhiều đợt; phần vượt tổng SL kế hoạch = "về ngoài kế hoạch". Trạng thái đợt: về đủ ·
  về một phần · quá ngày chưa thấy phiếu MISA (ngày DK < hôm nay, chưa về gì) · chưa tới ngày · đã hủy (đợt xoá mềm, chỉ tra cứu).
  Trạng thái phiếu (tab Hàng về MISA của popup PO): khớp chuẩn · về ngoài kế hoạch · về vượt SL đặt (luỹ kế theo ngày CT vượt SL đặt) · dòng đã hủy vẫn nhập ·
  không khớp dòng (mang mã PO nhưng kho / mã lệch, hoặc chưa khớp) · đã hủy đồng bộ. Mọi trạng thái khác "khớp chuẩn" = có vấn đề, hiện sẵn.
  Nguồn: `GET /api/xem/eo/:id/bo-sung` → `phieu_amis` (phiếu khớp dòng của PO + phiếu mang mã PO, kể cả đã hủy) và `ke_hoach_huy`.
- 3 loại ngày của 1 dòng: **Ngày hàng về** (thực tế, chỉ từ phiếu AMIS — không có đường nhập tay), **Ngày dự kiến** (ước tính, dùng
  cho quy tắc vi phạm), **Ngày nhà máy cam kết** (NCC xác nhận; trống thì lấy theo ngày dự kiến).
- **Ngày KRF từ mail**: app Thư ký mua hàng đọc mail NCC theo mã 3TDO + mã LK, gửi sự kiện sang; dòng khớp chắc (đúng 1 dòng mang
  mã LK đó, chưa về đủ, 0/1 đợt) được tự điền ngày; còn lại vào danh sách gợi ý để người dùng áp dụng.

## 5. Đối chiếu AMIS

- Kế toán nhập file phiếu nhập kho AMIS; dòng khớp EO theo mã phê duyệt + mã LK (cả mã gốc lẫn mã thay thế).
- **Nguồn phiếu nhập (v0.213)**: tự đồng bộ từ hệ thống kho (API App 3T Tồn Kho, phiếu 45 ngày gần nhất), nút "Đồng bộ ngay", hoặc tải file (có xem trước).
  Tự đồng bộ: 30 phút kiểm 1 lần; có phiên bản mới thì lấy và nhập; bản kế toán nạp TRONG NGÀY đã lấy xong → dừng đến hôm sau (nạp thêm sau đó: bấm tay, hoặc hôm sau tự lấy).
  Lỗi thì ghi lại và thử tiếp ở lượt sau. Người ghi trong nhật ký = Hệ thống.
  Dòng từ API bị tách sang "Cần xem lại", không nhập, khi: chứng từ đã đổi sang mã PO khác (bản cũ), dòng đã hủy trong app, hoặc app đang ghi khác SL / mã PO / ngày.
  Mã PO gõ `3TD0-` (số 0) đọc là `3TDO-`. Nguồn API không được dùng "Đồng bộ lại kỳ" vì API thiếu một số dòng so với AMIS.
- Chống trùng bằng khoá dòng (`khoa_trung`: số CT | kho | mã hàng | SL | ngày CT | mã phê duyệt) vì MISA không có ID dòng.
- Không xoá: dòng sai **đánh dấu hủy** (bắt buộc lý do); đồng bộ lại cả kỳ (dòng không còn trong file → hủy, có xem trước);
  import lại đúng chứng từ đã hủy → tự khôi phục. Bảng "Tra cứu & hủy chứng từ AMIS" mặc định hiện cả phiếu đã hủy kèm lý do (v0.214); phiếu hủy vẫn không tính vào EO / báo cáo.

## 6. Theo dõi linh kiện đặt & vi phạm

- Quy tắc: **R1** — dòng mới phải có ngày dự kiến trong 16 giờ làm việc (Karofi / Livotec / Korihome: 8 giờ); **R3** — thứ 2/4 phải có mail cập nhật với NCC; **R4** —
  quá ngày dự kiến chưa về → nhập ngày mới trong 8 giờ làm việc từ 00:00 ngày sau; lùi ngày nhiều lần → **cấp CEO**.
- **Giờ làm việc** (v0.103, mọi SLA / hạn — `lib/gioLamViec.ts`): T2–T6 8:00–12:00 + 13:00–17:00 (8h) · T7 8:00–12:00 (4h) · CN nghỉ; 24h cũ = 8h làm việc (48h → 16h, 7 ngày → 56h).
  Hạn luôn rơi vào trong / cuối 1 ca. Ngày lễ chưa tính. Lỗi ghi trước khi đổi (mốc `GIO_LV_TU`) giữ nguyên hạn cũ, không tự tính lại / tự xoá.
- Lỗi ghi vào `tl_loi` (chạy nền tối đa 10 phút/lần, idempotent); hết vi phạm thì tự xoá lỗi R1. Lỗi R3 đang chờ tự xoá khi dòng có mail /
  gọi-Zalo ghi nhận trong kỳ của nó (kể cả mail đồng bộ muộn hoặc lỗi ghi trước khi R3 tính mail), có ghi nhật ký. Mail chỉ được tính khi đã
  đồng bộ qua hộp thư theo dõi (khớp dòng hoặc mã push); tạo đợt / tải Excel / bản nháp chưa tính.
- **Nút "Tạo mail nhắc" đang tạm tắt** (v0.088, cờ `BAT_TAO_MAIL_NHAC` ở `pages/theodoi/shared.tsx`): người mua tự soạn mail cho NCC, CC
  hộp theo dõi + ghi mã 3TDO / mã LK. API tạo đợt push và luồng đồng bộ mail giữ nguyên.
- **Việc của tôi** (v0.104, `/viec-cua-toi`, `routes/viecCuaToi.ts`): dòng LK của tôi (người đặt / kho phụ trách; người xem toàn bộ có nút "Toàn bộ")
  chia 4 việc có hạn giờ làm việc + 1 nút: ① chưa có ngày DK (hạn R1) · ② thứ 2/4 chưa nhắc NCC trong kỳ (hạn 23:59; nút soạn mail Gmail có CC hộp
  theo dõi + mã 3TDO + mã LK, hoặc 📞 Đã nhắc) · ③ quá ngày DK (hạn R4) · ④ có lỗi chờ giải trình (hạn tự đóng = lỗi sớm nhất + 56h LV).
  Số đỏ menu = mục "Linh kiện đặt cần xử lý" của Việc cần xử lý (trỏ về màn này).
  Bảng mỗi mục: Hạn · PO · Linh kiện · Kho · Nhà cung cấp · Ngày dự kiến (đợt gần nhất, dòng phụ "NCC dd/mm" nếu ngày NCC cam kết khác) · SL đặt · Còn thiếu.
  Mỗi mục có nút ⬇ Xuất Excel (v0.107) — xuất đúng các dòng của mục đó (kho tên đầy đủ, ngày ban hành, ngày DK, ngày NCC cam kết, SL đặt / đã về / còn thiếu, lỗi chờ).
- **Cột Vi phạm ở Đơn PO** (v0.104): đếm vi phạm gộp của PO giống màn Vi phạm (kể cả dòng đã đóng) → trạng thái Cấp CEO (có dòng đang cấp CEO) >
  Chờ giải trình > Đã xử lý (đã giải trình / tự đóng hết) > Không vi phạm; kèm số vi phạm / chờ / đã GT / tự đóng. Chip "PO cấp CEO".
- Mức độ: CEO / CAO (lặp ≥ 3 hoặc chờ giải trình ≥ 56 giờ làm việc) / TB (lặp 2 hoặc chờ ≥ 24 giờ làm việc) / THẤP. Giải trình: từng lỗi, cả PO, hoặc nhiều lỗi cùng loại 1 lần.
- Nhắc nhở: hệ thống tự nhắc khi ghi lỗi mới; quản lý nhắc tay.
- **Nút Giải trình sáng lên** (v0.154): mở popup PO / đơn hàng / mã LK mà người đang mở là người phải giải trình (`ai_email`, trống thì người đặt) của lỗi
  còn **chờ giải trình** → nút Giải trình đỏ đặc + nhịp sáng ("⚠ Bạn cần giải trình (n)"); người khác mở thấy nút thường. Chỉ đổi hiển thị, không đổi quyền giải trình.
- **Quét mỗi giờ + nhắc sắp hết hạn + thông báo đẩy + popup** (v0.105): ngoài lúc có người dùng app, cron mỗi giờ chạy lại việc ghi lỗi. Người phải
  giải trình = người vi phạm của lỗi (`ai_email`, mặc định người đặt). Lỗi mới → chuông + thông báo đẩy. Còn ≤ 6 giờ làm việc tới hạn giải trình
  (hạn lỗi + 56h LV) mà chưa giải trình → nhắc 1 lần / lỗi (chuông + nhắc nhở hệ thống + thông báo đẩy). Thông báo đẩy chỉ tới thiết bị đã bấm
  "🔔 Bật đẩy" (ở chuông thông báo hoặc trong popup). Mở app mà còn lỗi chờ mình giải trình → popup liệt kê dòng LK, số lỗi, hạn, số giờ còn lại
  (đỏ khi ≤ 6 giờ); "Để sau" ẩn tới lần mở app sau hoặc khi có lỗi mới / dòng chuyển sắp hết hạn; bấm thông báo đẩy luôn mở lại popup.

## 7. 8 giai đoạn đơn hàng (chỉ đo)

- **Dòng thêm sau ban hành chờ duyệt (v0.124)**: chỉ tính là việc chờ duyệt khi dòng CÒN MỞ (đang hoạt động, chưa kết thúc sớm, chưa về đủ theo phiếu nhập AMIS) —
  một điều kiện chung `lib/choDuyetSauBh.ts` cho số đỏ menu, Phiếu chờ bạn duyệt, Duyệt đang treo, Tổng quan, Đơn PO, App Nhiệm vụ eOffice. Dòng đã về đủ / kết thúc:
  ẩn nút Duyệt / Từ chối, nhãn "Đã về đủ · bỏ duyệt" (dữ liệu giữ nguyên). Dòng còn chờ duyệt **chưa bắt đầu** tính giờ R1 / R3 / R4 (trễ là do người duyệt).
- **Lỗi R5 — Chậm duyệt (ER.MH-005, v0.125)**: bước thẩm định / duyệt mua của PO (phiếu duyệt đang chờ của lần trình đang chờ) hoặc dòng thêm sau ban hành
  còn chờ duyệt (dòng còn mở) quá hạn G2 / G3 (cấu hình `giai_doan_sla`, mặc định 8 giờ làm việc từ lúc được giao) → 1 lỗi cho **đúng người duyệt đang giữ**
  (Do ai = Người duyệt, bên nội bộ). Áp dụng từ 27/11/2026 08:00 (bước đã quá hạn từ trước tính hạn = mốc này). Tự đóng "đã khắc phục" khi bước đã duyệt / từ chối /
  lần trình đổi, hoặc dòng không còn chờ duyệt; hết 16 giờ làm việc không giải trình → vi phạm. **Chỉ chính người duyệt (hoặc Admin) giải trình** lỗi R5;
  "Giải trình cả PO" / giải trình chung theo dòng không đóng R5. Lỗi R5 hiện ở màn Vi phạm, popup nhắc, số đỏ "Lỗi của bạn" kể cả PO chưa ban hành; người đặt
  không bị tính lỗi R5 của người duyệt. Vi phạm gộp R5 = PO + người duyệt + ngày bắt đầu chờ.
  Màn **Việc của tôi ④ Giải trình lỗi** (v0.136): lỗi R5 chỉ hiện cho người duyệt bị ghi lỗi (cả khi người đó không theo dõi dòng / PO chưa ban hành),
  không hiện cho người đặt; dòng chỉ có R5 giải trình từng dòng. Giải trình R5 luôn giữ **Do ai = Người duyệt** + email người duyệt (không đổi được). Dòng lỗi hiện "chậm duyệt — lỗi của <tên người duyệt>" (v0.137).


G1 Lập & trình · G2 Thẩm định · G3 Duyệt cuối & ban hành · G4 Gửi đơn NCC (song song) · G5 Chờ ngày DK · G6 Chờ giao hàng ·
G7 Nhập kho & lên hệ thống · G8 Giao bù đến đủ. Hạn tính theo giờ làm việc (cấu hình được; mặc định 8h, G8 56h; G6 = ngày dự kiến lần đầu). Hiện chỉ báo cáo đúng / trễ hạn, chưa sinh lỗi.
- **Bên chịu trễ theo giai đoạn (v0.121)**: **Nội bộ** — G1 Lập & trình (người tạo EO) · G2 Thẩm định (người thẩm định) · G3 Duyệt mua (người duyệt) ·
  G4 Gửi đơn cho NCC (NV đặt hàng) · G7 Nhập kho (Kho / Kế toán). **Nhà cung cấp** — từ khi gửi mail yêu cầu đến khi hàng về: G5 Chờ ngày DK · G6 Chờ giao hàng ·
  G8 Giao bù. **Không giải trình đúng hạn** (hết 16h làm việc) là lỗi riêng của người phải giải trình, tính tách khỏi 2 bên.
  **Bảng trách nhiệm tồn đọng (v0.122)** — đầu màn Tổng quan (vai trò Admin / KH cung ứng / Theo dõi tiến độ / View) và tab mặc định của Điều hành:
  mỗi dòng LK đang tồn thuộc **bên đang giữ** — NCC khi đã ở G5 / G6 / G8 **và** đã ghi nhận gửi đơn cho NCC (G4 = DA_GUI); còn lại nội bộ (G1–G3, hoặc
  chưa ghi nhận gửi đơn → khâu "G4 chưa gửi đơn NCC"). Hàng: Lỗi nhà cung cấp (từng NCC) · Lỗi nội bộ (từng khâu) · PO chưa ban hành đang chờ thẩm định / duyệt
  (không cộng vào tổng) · Tổng cộng. Cột: số PO, số đơn đặt (dòng) + % , SL tồn / SL đặt + %, tồn > 7 / 14 / 21 / 30 ngày (từ ngày ban hành, cộng dồn),
  tồn lâu nhất, quá ngày DK, chưa có ngày DK, không thúc NCC 7 ngày, cấp CEO, ca lỗi (vi phạm gộp; tách NCC / nội bộ), % đã giải trình (thật / (thật + chưa
  + không GT), ca tự khắc phục không tính), chưa giải trình, không giải trình, ai giữ nhiều nhất. Bấm ô số → danh sách dòng (Excel, bấm dòng = popup).
  Trình bày (v0.123): tiêu đề 2 tầng theo nhóm chỉ số (Quy mô tồn · Tồn quá (ngày) · Ngày DK & thúc NCC · Lỗi & giải trình), ô xấu tô nền đỏ theo mức (so với ô lớn
  nhất cùng cột), số 0 hiện "·". **Số PO và ca lỗi KHÔNG cộng dồn**: 1 PO có dòng ở cả NCC và nội bộ được đếm ở cả 2 nhóm, Tổng chỉ đếm 1 lần (ca lỗi gộp theo PO
  nên tương tự) — bảng ghi chú số PO / ca nằm ở cả hai bên; các cột đếm theo dòng cộng khớp.
  Điều hành › Nguyên nhân & xu hướng có khối "Trách nhiệm chậm trễ theo bên": dòng đang trễ, lượt trễ bước 30 ngày, lỗi 30 ngày cho từng bên + vi phạm không giải trình theo người.
- **Giai đoạn hiện tại = bước MỚI NHẤT đã bắt đầu mà chưa kết thúc** (theo thứ tự G1 → G2 → G3 → G5 → G6 → G8; không bước nào mở → bước mới nhất
  đã bắt đầu). PO đã qua nháp thì G1 luôn đóng: mốc = lần gửi trình đầu sau khi tạo dòng, không có thì lần trình đầu của PO, không có trình nào
  (PO chuyển từ hệ cũ) thì ngày ban hành.

## 7a. Phiếu yêu cầu thay đổi đơn (v0.174)

- Từ khi EO **gửi trình**: hủy PO; từ khi **ban hành**: hủy dòng / đổi mã tương đương / giảm SL → phải gửi phiếu (`POST /api/yeu-cau`), **người duyệt mua của PO** duyệt
  (v0.203: **người gửi chính là người duyệt mua của PO → tự duyệt + áp dụng ngay lúc gửi**; chỉ PO chưa có người duyệt mua → Admin). EO nháp: người tạo sửa / hủy ngay. Tăng SL: như cũ. Admin vẫn làm trực tiếp (xử lý khẩn).
- Phiếu: lý do chọn sẵn + mô tả bắt buộc, ảnh ≤ 5; 1 dòng chỉ 1 phiếu chờ; trạng thái Chờ duyệt → Đã duyệt (tự áp dụng, cùng hàm `lib/thayDoiDon.ts`) /
  Từ chối (bắt buộc ý kiến) / Rút / Lỗi áp dụng (dòng đã đổi trong lúc chờ → báo người gửi).
- Trong lúc chờ: lỗi R1 / R3 / R4 của các dòng trong phiếu có hạn rơi vào [gửi, xử lý] **không ghi**; quá 8h LV chưa duyệt → lỗi R5 (chậm duyệt) cho người duyệt,
  tự đóng khi phiếu được xử lý. Việc cần làm, Cổng nhiệm vụ eOffice, thông báo đẩy như các bước duyệt khác.
- **Ngoại lệ (chủ hệ thống chốt 01/12/2026 "Giữ sửa trực tiếp")**: "Sửa mã LK / kho / đối tác" (`POST /eo/items/:id/sua-thong-tin`, kế toán / mua hàng / người tạo — sửa NHẬP SAI,
  bắt buộc lý do, có log trước / sau) vẫn sửa trực tiếp, KHÔNG qua phiếu. Đổi sang mã tương đương (giữ mã gốc) mới phải qua phiếu `DOI_MA`.
- Chi tiết PO là trang `/eo/:id` có thanh việc ghim đáy (việc gấp nhất của người đang xem).

## 7b. Menu (v0.129) — 3 cấp, bấm là lọc

- **Khung 3 cột (v0.173)**: cột 1 thanh icon vàng = menu gốc (Tổng quan · Việc tôi · Lỗi PO · Đơn PO · AMIS · Cài đặt chỉ Admin), số đỏ / cam = việc của bạn;
  cột 2 = menu phụ của menu gốc đang chọn, chia nhóm (`nhom` trong `nav.ts`), cấp 2 xổ dưới mục đang chọn; cột 3 = trang. Điện thoại: thanh vàng + viên thuốc.
  Cách tính số đếm, mục đang chọn, đường dẫn giữ nguyên như dưới.
- **Bố cục công cụ (v0.198)**: tìm / lọc / lưu bộ lọc / tiêu đề bảng + số dòng / Cột / Excel luôn ở thanh trên (màn có tab: dải thứ 2 ngay dưới); tác động / xác nhận ở thanh việc đáy.
- **Kế hoạch & tỷ lệ về theo KH (v0.197)**: Đã lên KH = tổng SL mọi đợt kế hoạch (ngày + tuần) của dòng đang hiệu lực; Chưa lên KH = SL đặt − đã lên KH (≥ 0);
  Về / KH đến hạn = min(đã về đúng EO, KH đến hạn) / KH đến hạn, KH đến hạn = SL các đợt có ngày dự kiến ≤ hôm nay (giờ VN; cache danh sách PO đổi theo ngày).
  Xem theo mã LK (màn KRF): KH tuần = kế hoạch tuần (nhãn tuần) + kế hoạch theo ngày quy về tuần CN–T7; TT = phiếu AMIS khớp dòng theo ngày chứng từ.
- **Kế hoạch tuần KRF (v0.196)**: danh sách = dòng đang hiệu lực của PO đã ban hành chưa về đủ (hoặc 1 PO); tuần hiện có kế hoạch + 5 tuần tới; Còn lại = SL đặt − KH theo ngày − tổng tuần; lưu = thay toàn bộ kế hoạch TUAN của các dòng đã sửa.
- **Menu Việc tôi (v0.195)**: "Chờ tôi duyệt" = phiếu thẩm định / duyệt mua đang chờ bạn + dòng thêm sau ban hành của PO bạn là người duyệt mua; "PO chờ thẩm định" = phiếu REVIEW;
  "Chờ duyệt thêm LK" = PO đã ban hành có dòng thêm sau BH chờ duyệt mà bạn là người duyệt mua (`chip=sau_bh_cho_toi`).
- **Hàng loạt ở danh sách PO (v0.195)**: không tick = mọi PO đang lọc trên màn; giải trình hàng loạt chỉ lấy vi phạm CHO_GIAI_TRINH của các PO đó; nhập ngày DK hàng loạt chỉ PO đã ban hành, dòng đang hiệu lực, ≤ 40 PO / lần, lưu `/plans/bulk` loại NGAY.
- **Ngày dự kiến và kế hoạch tuần là hai loại tách riêng (v0.217, TDH-067)**, quy tắc ở `backend/src/lib/loaiKeHoach.ts`: mỗi loại tự ≤ SL đặt, không cộng chung.
  Ngày dự kiến (nhắc việc, lỗi quá ngày, số lần lùi) = ngày thực tế; chưa có thì tạm lấy thứ Bảy của tuần kế hoạch (`ndk_tam_tuan`). Báo cáo kế hoạch / thực về, số gửi DVBH và App Mục tiêu = kế hoạch tuần;
  không có tuần thì lấy theo ngày, mỗi dòng tính 1 lần. Từ ngày tạm sang ngày thực tế, hoặc đổi tuần khi đã có ngày thực tế: không tính lùi. Giảm SL / kết thúc sớm: cắt từng loại.
- **Import ngày dự kiến 4 cột (v0.217, TDH-067), bước kiểm**: tìm dòng bằng đúng Mã PO (3TDO hoặc MH) + Mã LK (đang dùng hoặc gốc) + Kho. Lỗi: thiếu cột, ngày sai, không có PO / mã / sai kho, PO hủy hoặc chưa ban hành,
  dòng hủy, không có quyền, cùng dòng ghi 2 ngày khác nhau. Cảnh báo (vẫn import được): ngày đã qua, khớp nhiều dòng, nhiều đợt gộp 1 ngày. Bỏ qua: trống ngày, trùng ngày cũ, đã về đủ, lặp lại trong file.
  Hàng về trừ dần đợt sớm trước: đợt đã về đủ giữ nguyên, đợt chưa đủ đổi ngày, phần SL chưa lên kế hoạch thì thêm 1 đợt (tổng các đợt = SL đặt). Không đụng kế hoạch tuần.
  Bước ghi: kiểm lại trên dữ liệu hiện tại, chỉ ghi dòng đã chọn còn hợp lệ, mỗi đợt 1 nhật ký kèm tên file; import lại hoặc bấm đúp không ghi thêm.
  Ngày tạm luôn có nhãn "Tạm theo tuần N" cạnh ngày + cột "Nguồn ngày dự kiến" trong Excel; PO tồn, LK tồn có dải đếm bấm để lọc. Ô nhập kế hoạch tính SL còn lại theo loại đang nhập.
  Nút "⇪ Import ngày DK (Excel)" ở thanh việc đáy PO tồn và LK tồn; tài khoản chỉ xem không thấy. File mẫu = dòng đang chờ hàng của PO đã ban hành mà người dùng được sửa.
- **Kế hoạch về trên trang PO (v0.195)**: `item_plan.loai` = NGAY (theo ngày) / TUAN (theo tuần, nhãn `tuan`); bảng tuần cộng SL kế hoạch tuần theo dòng LK; ngày về thực tế chỉ từ AMIS.
- **Xuất Excel bảng kiểu cũ (v0.199)**: `DataTable` xuất các dòng sau tìm / lọc cột (bảng phân trang phía máy chủ: chỉ trang đang hiện), mọi cột trừ thao tác.
- **Xuất Excel bảng (v0.194)**: xuất các dòng ĐANG LỌC (bộ lọc cột + ô tìm), với MỌI cột thông tin của bảng kể cả cột ẩn.
- **Tấm đơn hàng (v0.193)**: khối Thông tin đơn lấy từ EO (`tieu_de`, `created_by`, `created_at`, `issued_at`) + dòng (`reason`, `crm_id`, `order_id`, `don_gia_du_kien` × `current_qty`, `ghi_chu`).
- **Cột ghi chú / ID (v0.191)**: Ghi chú dòng = `eo_item.ghi_chu`; ghi chú ở danh sách PO = ghi chú PO (`eo.ghi_chu`) + ghi chú các dòng đang hiệu lực (nối " | "); ID CRM = `eo_item.crm_id`, ID đặt hàng = `eo_item.order_id`.
- **PO tổng (v0.190; v0.192 đứng cuối nhóm Theo dõi, PO tồn đứng đầu)**: menu Đơn PO › PO tổng = mọi PO (không lọc trạng thái), số đếm `/api/eo/dem` › `tat_ca`; PO tồn = chưa kết thúc (chưa ban hành hoặc còn dòng chưa về đủ, trừ hủy / từ chối).
- **Ô tìm trên cùng (v0.189)**: ngoài danh sách tìm nhanh, chữ đang gõ lọc các cột chữ của bảng trên trang đang mở (bảng luôn hiện chip "Ô tìm" khi đang lọc);
  bảng dòng LK trang PO coi mã PO (3TDO / EO) của chính trang là 1 cột chữ. Giải trình hệ thống tự đóng (`tl_giai_trinh.pham_vi = AUTO`) không có trong Sổ giải trình.
- **Nhật ký xử lý trang PO (v0.188)**: chỉ lọc hiển thị trên máy (không gọi lại API): nhóm = loại sự kiện (duyệt / cập nhật / kế hoạch / lỗi / mail & push / bình luận), nhiều nhóm = HOẶC;
  các bộ lọc khác nhau = VÀ; ngày theo thời điểm sự kiện (giờ VN).
- **Cột Kho (v0.187)**: mọi bảng có linh kiện hiện Kho ngay sau Tên LK = kho của dòng EO (`eo_item.warehouse`); bảng phiếu MISA / chứng từ AMIS = kho trên chứng từ (`warehouse_name`).
- **Việc của tôi — cột "SL còn thiếu" (v0.209)**: mỗi việc hiện SL còn thiếu (chưa giao) của dòng = SL đặt − SL đã về (phiếu AMIS khớp dòng), lọc / sắp như cột số; có trong cả 2 nút xuất Excel.
- **Việc của tôi (v0.186)**: phạm vi mặc định = Toàn bộ với người xem toàn bộ theo dõi (`xemToanBoTheoDoi`), Của tôi với người khác (backend quyết định). Số menu:
  Giải trình lỗi = số dòng có lỗi chờ giải trình trong phạm vi (`/viec-can-lam` theo_doi › "Lỗi chờ giải trình (dòng)"; không có thì lỗi của bạn), Nhập ngày DK / Push / Quá ngày DK
  như cũ, Tất cả việc = tổng 6 mục con (gồm duyệt yêu cầu, PO chờ duyệt).
- **Lọc theo mốc trên trang PO (v0.185)**: bấm mốc Gx = dòng LK có giai đoạn hiện tại = Gx hoặc có lỗi gắn bước Gx; tab Lỗi = lỗi gắn bước Gx. Chỉ lọc hiển thị.
- **Tìm nhanh (v0.184)**: `GET /api/xem/tim-nhanh?q=` (tài khoản đã duyệt, ≥ 2 ký tự, mỗi nhóm ≤ 6): PO theo eo_code / approval_code / tiêu đề / id; mã LK theo part_code / part_code_goc / part_name;
  ID CRM (`eo_item.crm_id`); ID đặt hàng (`eo_item.order_id` hoặc id dòng); NCC (dòng đang hiệu lực); chứng từ AMIS theo doc_no, kể cả đã hủy (v0.214: phiếu đang tính xếp trước, phiếu hủy ghi "Đã hủy"). So khớp LIKE (không bỏ dấu).
- **Excel Đơn PO (v0.184)**: ID CRM / ID đặt hàng / ghi chú dòng lấy từ dòng đang hiệu lực, không trùng; ngày về gần nhất = ngày chứng từ AMIS khớp mới nhất.
- **Giao diện (v0.183)**: thẻ mời bật / bật lại thông báo đẩy nằm trên thanh việc (không che nút). Hướng dẫn sử dụng `/huong-dan/` theo giao diện 3 cột (ảnh = dữ liệu mẫu).
- **Cài đặt & AMIS (v0.182)**: "Chứng từ chưa khớp" = chứng từ AMIS có mã phê duyệt nhưng không khớp dòng EO nào (cùng nguồn báo cáo AMIS không EO), Hủy CT cần lý do
  (Admin / Kế toán). Lô đã nhập: Hủy lô chỉ khi lô chưa hủy và có dòng. Người dùng: duyệt hàng loạt = duyệt từng tài khoản đã tick. ETX nhân sự tải đủ danh sách rồi lọc trên máy.
- **Tổng quan / Điều hành / báo cáo (v0.181)**: tỷ lệ đáp ứng = tổng SL về (không vượt SL đặt) / tổng SL đặt mọi PO; PO đúng hạn = PO tồn không có lỗi chờ GT;
  điểm nóng = PO tồn có ≥ 2 lỗi chờ GT hoặc cấp CEO; duyệt đang treo = PO ở G2 / G3. Báo cáo giai đoạn: trễ = dòng trễ hạn giai đoạn hiện tại, TB giờ LV = trung bình
  giờ làm việc đã ở giai đoạn hiện tại. Tiến độ về hàng: xem mục Đáp ứng theo đối tác (v0.218). Lũy kế năm = EO tạo theo tháng (trừ đã hủy) cộng dồn.
- **Màn lỗi (v0.180)**: Lỗi theo PO đếm theo lỗi tính từ 20/11/2026 (`/loi-po`); giai đoạn PO = giai đoạn sớm nhất của các dòng; "Hạn GT gần nhất" = hạn sớm nhất
  của lỗi chờ / sắp hết hạn. Giải trình chung từ màn lỗi = 1 nội dung cho các dòng LK có lỗi được chọn (như giải trình nhiều dòng). Giải trình & nhắc mặc định "Lỗi của tôi".
- **Danh sách (v0.179)**: Đơn PO tải đủ danh sách theo nhóm (`/eo?chip=&limit=5000`), lọc / sắp xếp trên máy; tiến trình PO = mốc tồn lâu nhất (như cột Tiến trình cũ);
  "Lỗi chờ GT" = lỗi cần giải trình (gồm sắp hết hạn). LK tồn mặc định = dòng chưa về đủ của PO còn tồn kể cả chưa ban hành (= số menu `lk_ton`). PO tồn CEO: 1 dòng = 1 ca
  (PO + mã CEO), mặc định ca đang theo dõi. Duyệt hàng loạt ở PO chờ tôi = gọi duyệt từng phiếu (`/approvals/:id/act`), báo số thành công.
- **Chi tiết PO (v0.178)** `/eo/:id`: giai đoạn PO = bước chậm nhất của các dòng còn sống (nháp G1, thẩm định G2, chờ duyệt mua G3, mọi dòng xong = Đủ hàng);
  luồng 8 mốc: G1–G3 hiện kết quả duyệt của lần trình hiện tại (Đã gửi trình / Đạt / Bỏ qua thẩm định / Đã duyệt / Bị yêu cầu sửa / Bị trả lại + giờ + người); thẩm định Từ chối (không dừng PO, người duyệt mua quyết) → mốc G2 đỏ ✕ "Từ chối" + ý kiến, PO chờ duyệt mua có khung đỏ báo ý kiến từ chối; G4–G8 ngày xong = mốc kết thúc muộn nhất của các dòng, hạn bước hiện tại = hạn sớm nhất; số lỗi theo bước = lỗi tính thống kê (từ 20/11/2026).
  TỔNG HỢP: SL đặt / về / thiếu / đáp ứng; lỗi NCC / nội bộ / đã GT + tự khắc phục / chờ GT; tiền DK, ngày BH, ngày DK sớm nhất, duyệt mua, người đặt · kho.
  Tấm "đơn đặt" lưu ngày DK: còn chỗ trong SL đặt → thêm 1 đợt (`POST /plans`); đã lên đủ SL → lùi ngày = sửa đợt đang giữ ngày DK hiện tại (`PATCH /plans/:id`, SL đợt cắt theo phần còn được lên). Mọi hộp thoại hiện dạng tấm trượt.
- **Khung giao diện (v0.177, giống demo đã duyệt)**: menu = đúng menu demo — Tổng quan (Tổng quan, Điều hành, Báo cáo đặt LK: 3 báo cáo);
  Việc tôi (Tất cả việc + theo loại: giải trình lỗi, nhập ngày DK, push NCC, quá ngày DK, duyệt yêu cầu, PO chờ duyệt — số từ "Việc cần xử lý", đỏ khi đã
  thành lỗi); Lỗi PO; Đơn PO (+ nhóm Công cụ); AMIS (Nhập & đối chiếu, Chứng từ chưa khớp, Lô đã nhập); Cài đặt (chỉ Admin, + ETX nhân sự, xem màn chờ duyệt).
  Số trên icon: Việc tôi = tổng việc (đỏ), Lỗi PO = số PO có lỗi sắp hết hạn GT (cam), Đơn PO = PO chờ tôi duyệt + phiếu yêu cầu chờ tôi (đỏ).
  Tiêu đề thanh trên = "Nhóm · Mục". Chế độ dữ liệu mẫu `?mau=1` chỉ ở máy phát triển / bản xem thử, không bao giờ ở bản thật.
- **Thanh việc ghim đáy (v0.174–0.176)**: trang PO, form tạo / sửa EO (còn thiếu gì để gửi trình), Nhập AMIS (nút theo bước 1–3), Việc của tôi
  (việc gấp nhất: giải trình lỗi → việc trễ → nhập ngày DK → quá ngày DK → push NCC). Tổng quan / Điều hành / báo cáo không có thanh việc.
- **Dải giai đoạn (v0.175)**: cấp 2 không còn nằm trong menu — hiện thành dải ngang đầu nội dung (mốc giai đoạn = luồng có số, mã lỗi / CEO / quy tắc / tab = chip);
  bấm = mở cùng đường dẫn lọc như menu cấp 2 cũ, bấm lại = bỏ lọc.
- **Sổ giải trình (v0.175)** `/so-giai-trinh`: 1 dòng = 1 lần giải trình (bản ghi cùng `nhom`), từ mốc tính lỗi 20/11/2026, không gồm AUTO; sớm / trễ = giờ LV so với hạn GT
  sớm nhất của các lỗi được đóng. Mở 1 lần (cả lần trước mốc) từ sổ hoặc nút "Mở giải trình ›" ở các bảng lỗi.

- Menu gốc → menu phụ → cấp 2 (giai đoạn / nhóm con), định nghĩa ở `frontend/src/lib/nav.ts`. Bấm menu = mở danh sách đã lọc theo URL:
  Đơn PO `/eo?chip=<nhóm>&moc=<giai đoạn>` (lọc cột Tiến trình), Theo LK `/don-hang?gd=G…`, PO tồn CEO `/ca-ceo?ma=ER.MH-20x`, Điều hành `/dieu-hanh?tab=…`,
  Vi phạm `/vi-pham?tt=cho|vi_pham|xl|mo&ben=NCC|NOI_BO&qt=R1|R3|R4|R5|TAY`.
- Nhóm PO: Theo PO (mặc định "còn tồn"; cấp 2 dùng mọi PO) · PO chờ tôi · PO tồn CEO (PO có dòng cấp CEO) · PO cảnh báo (có dòng ĐỎ) ·
  Lỗi đối tác / Lỗi nội bộ = PO có vi phạm gộp CHƯA xử lý (cần giải trình còn hạn + vi phạm hết hạn không giải trình) mà bên chịu là NCC / nội bộ.
- Bên chịu 1 lỗi (`benLoi` = `BEN_SQL`): đã giải trình thật → theo "Do ai" (Đối tác = NCC, còn lại nội bộ); chưa / tự đóng → R1, R4 = NCC; R3, R5 = nội bộ;
  lỗi ghi tay theo "Do ai". 1 vi phạm gộp lấy bên của dòng đại diện (dòng còn chờ, không có thì dòng mới nhất).
- **Giai đoạn của 1 PO** (v0.132) = giai đoạn TỒN LÂU NHẤT = mốc sớm nhất trong quy trình còn dòng (vd 1 đơn giao bù G8 + 1 đơn thêm sau BH chờ duyệt G3 → PO tính G3).
  Dùng cho lọc cột Tiến trình và số đếm menu cấp 2 (`GET /api/eo/dem` `theo_moc[nhóm][giai đoạn]`, mỗi PO đếm 1 lần). Theo LK lọc theo giai đoạn riêng từng dòng.

## 7c. Màn "Lỗi theo PO" (v0.138) — 1 màn trả lời: PO nào, lỗi gì, ai lỗi, đối tác hay nội bộ

- Menu gốc **Lỗi theo PO** (`/loi-po`, ngay dưới Việc của tôi), API `GET /api/loi-po` (`routes/loiPo.ts`): danh sách phẳng dòng LK + từng LẦN lỗi; màn tự lọc / gom.
- **Menu phụ** (v0.142): Theo PO (cấp 2 = giai đoạn phát sinh lỗi G1–G8) · Theo linh kiện · Theo mã lỗi · Theo ai lỗi · Lỗi đối tác (cấp 2 = mã lỗi bên NCC) ·
  Lỗi nội bộ (cấp 2 = mã lỗi bên nội bộ) · Cần giải trình · Vi phạm (hết hạn). Bấm = `/loi-po?xem|ben|ma|gd|tt=…` (màn tự lọc theo URL). Số cạnh menu = **số PO** có lỗi
  khớp nhóm đó (v0.162, trước là số lần; `GET /api/loi-po/dem`, cùng phạm vi xem); cấp 2 bằng 0 thì ẩn. Ô số và bảng trên màn vẫn đếm số lần lỗi.
- **Đếm theo số lần lỗi**: mỗi bản ghi `tl_loi` = 1 lần (khác màn Vi phạm đếm "vi phạm gộp"). Bỏ lỗi "vi phạm cũ" đã tự bỏ (AUTO:CU).
- Mỗi lần lỗi có: mã ER.MH, **giai đoạn** của mã (buoc), **bên** (`benLoi`: đối tác / nội bộ), **ai lỗi** (bên đối tác = tên NCC, nội bộ = người phải giải trình — `ai_email`,
  mặc định người đặt; R5 = người duyệt), **trạng thái**: Cần giải trình (còn hạn) · Vi phạm (hết hạn không giải trình) · Đã giải trình · Tự khắc phục.
- 6 ô số trên cùng (tổng lần · đối tác · nội bộ · cần GT · vi phạm · tỷ lệ đáp ứng = về/đặt, mỗi dòng về tối đa bằng đặt); bấm ô = lọc. Không còn dải biểu đồ giai đoạn (bỏ v0.158) —
  lọc giai đoạn bằng menu phụ **Theo giai đoạn** (`/loi-po?xem=gd`, cấp 2 = G1–G8 có số lần, ẩn khi 0; bảng = Theo PO) hoặc ô lọc "Mọi giai đoạn".
  Menu phụ **Cần giải trình** có cấp 2 G1–G8 (v0.156) = số lần lỗi CHỜ giải trình ở từng giai đoạn (khoá đếm `CHO|gd|Gx`), bấm = `/loi-po?tt=CHO&gd=Gx`. Bộ lọc chọn nhiều: bên, mã lỗi, giai đoạn, NCC, người / NCC lỗi, trạng thái (lưu trên URL).
- 4 cách xem cùng bộ lọc: **Theo PO** (mặc định; chỉ PO có lỗi, tick "Cả PO không lỗi" để xem hết; giai đoạn PO = giai đoạn tồn lâu nhất như 7b) ·
  **Theo linh kiện** · **Theo mã lỗi** (số lần, số PO / LK, ai lỗi nhiều nhất) · **Theo ai lỗi** (người & NCC, lỗi gì × lần). Bấm mã / người → về Theo PO đã lọc.
- Phạm vi xem như màn Vi phạm: người xem toàn bộ / chỉ xem → tất cả; còn lại PO mình đặt, lỗi của mình, kho mình phụ trách.
- **Bấm 1 PO / linh kiện** (v0.143, gộp 2 UI): mở **popup PO chung** (Đơn PO), lọc sẵn đúng các LK dính lỗi ĐANG LỌC (vd đang xem G4 → chỉ LK có lỗi G4; bấm 1 LK → chỉ dòng đó)
  + dòng "Đang lọc: … — n/N LK"; nút "LK dính lỗi đang xem" bật / tắt. Popup PO có thêm ô Đáp ứng %, Lỗi đối tác, Lỗi nội bộ và cột "Lỗi gì (mã × lần)", "Ai lỗi (× lần)".
- **Trạng thái PO + tô màu dòng** (v0.146): cột "Trạng thái PO" (Theo PO) / "Trạng thái" (Theo linh kiện): **Đã hủy** (EO hủy hoặc mọi dòng hủy — nền hồng + viền đỏ) ·
  **Đang duyệt** (EO chưa ban hành) · **Đã xong** (mọi dòng về đủ / hủy — nền xanh lá) · **Tồn quá hạn** (có dòng trễ hạn giai đoạn / quá ngày DK / trễ nhập ngày DK — nền cam) ·
  **Đang tồn**. Tính trên MỌI dòng của PO. Cột **"Giải trình"** thay "Cần GT / VP": Đang chờ · n (còn lỗi chờ) → Vi phạm · n (hết hạn không giải trình) → Đã giải trình → Không cần (lỗi tự khắc phục).
- **Lỗi có mốc trước 20/11/2026 = BỎ** (v0.148): mỗi lần quét, lỗi còn chờ có mốc trước 20/11 tự đóng `AUTO:CU` ("Tự bỏ lỗi: mốc lỗi trước thời điểm đào tạo 20/11/2026 — tính đã
  giải trình"), không nhắc hết hạn, không tính vi phạm; migration 0029 đổi vi phạm còn lại có mốc trước 20/11 sang `AUTO:CU` + log `BO_LOI_TRUOC_20_11`.
- **Mốc tính lỗi 20/11/2026** (v0.143, luật 15 CLAUDE.md): màn Lỗi theo PO, số đếm menu, ô số / cột lỗi / nút "LK có lỗi" của popup PO chỉ tính lỗi có mốc từ 20/11/2026 (ngày đào tạo).
- **Ô số / dải giai đoạn không bị chính bộ lọc của mình làm về 0** (v0.143): Tổng = bỏ qua lọc bên + trạng thái; Đối tác / Nội bộ = bỏ qua lọc bên; Cần GT / Vi phạm = bỏ qua lọc
  trạng thái; dải giai đoạn = bỏ qua lọc giai đoạn. Bảng bên dưới vẫn áp đủ mọi bộ lọc.
- **Điện thoại (< 980px)**: bảng thành thẻ (30 thẻ / lần + "Xem thêm"), popup thành bottom-sheet trượt từ đáy.
- **Popup chi tiết PO gọn** (v0.144): popup 95% × 95% màn hình; tiêu đề không còn thanh luồng nhỏ; bỏ dòng "Theo dõi chính" (cả popup đơn đặt / mã LK).
  Luồng quy trình kiểu Apple, tên bước tối đa 2 dòng (không mất chữ), số lỗi = chấm đỏ góc mốc; chỉ còn nút "▾ Xem chi tiết" ở góc trên phải (số vấn đề / hàng về xem trong
  chi tiết + ô số bên phải). **Bấm 1 mốc = lọc bảng LK các dòng đang dừng ở bước đó** (mốc sáng vòng xanh, chip "Bước … ×"; bấm lại = bỏ). Bảng LK: Giai đoạn · Mã LK + tên ·
  SL vi phạm (rê chuột: lỗi gì / ai lỗi) · Về / thiếu / đặt · Ngày tạo · Ngày NM · Ngày DK · Hàng về · Kho · Đối tác · Ghi chú; dòng thấp, chữ dài "…", 10 dòng / trang;
  ID case / ID đặt hàng rê chuột Mã LK. Thanh bảng: nút lọc bên trái (đang lọc, bước, LK có lỗi, cả đơn hủy), nút thao tác bên phải.
- **Popup PO v0.145**: 98% × 98%; tiêu đề PO nền xanh nhạt ≠ đơn đặt (cam nhạt) ≠ mã LK (tím nhạt). Số dưới mốc: "n đang ở" / "x/y đã qua"; bấm mốc lọc theo ưu tiên
  LK **đang dừng** ở bước → nếu không có thì LK **có lỗi** ở bước (lỗi từ 20/11) → nếu không có thì LK **đã qua** bước (chip ghi rõ loại). Bộ lọc = cột dọc bên trái bảng; danh sách
  cuộn bên trong, thanh phân trang ghim đáy. Thứ tự mặc định: còn tồn trước (tồn lâu ở giai đoạn hiện tại → tạo sớm → thiếu nhiều) → đã xong → đã hủy. Cột "Tỷ lệ về" = SL về / SL đặt
  sau "SL vi phạm". Cột phải: tiêu đề "Nhật ký xử lý (n)", tab đầu "Tổng quát" (ô số, cảnh báo, phiếu chờ duyệt) rồi các nhóm nhật ký.
- **Dòng cấp CEO trong popup PO** (v0.147): huy hiệu đỏ "🚩 CEO · n dòng" cạnh mã PO trên tiêu đề (bấm = lọc dòng CEO); cột "CEO" ghi lý do từng dòng (lùi ≥ 3 lần /
  ngày DK cách ngày đặt ≥ 30 ngày / ≥ 3 lỗi); nút lọc "🚩 Cấp CEO (n)" ở cột lọc trái; cảnh báo CEO ở tab Tổng quát bấm = lọc; "⚠ n cảnh báo" trên tiêu đề bấm = mở tab Tổng quát.
- **Lọc sẵn LK có lỗi trong popup PO** (v0.141): popup PO đầy đủ có nút "⚠ Chỉ LK có lỗi (n)" trên tab Linh kiện (dòng có lỗi = có bản ghi lỗi trên dòng hoặc theo dõi có số lỗi > 0).
  Tự bật khi mở PO từ cột "Vi phạm" / "Lỗi đối tác / nội bộ" ở Đơn PO, từ "Mở PO đầy đủ" ở Lỗi theo PO; bấm ô "Lỗi chờ GT", cảnh báo về lỗi, hoặc nút "Xem các LK có lỗi" ở tab Lỗi & giải trình
  → chuyển tab Linh kiện đã lọc. Màu cột Lỗi đối tác / nội bộ ở Đơn PO đồng bộ: đối tác cam, nội bộ tím.

## 8. Báo cáo & tổng quan

- 3 menu phụ dưới Tổng quan, mỗi menu 1 màn (v0.133 — bản gộp v0.130 tách lại vì chọn tab không đổi phần đầu trang): **Tổng quan** (`/`) = việc cần xử lý của bạn + bảng điều khiển
  (tỷ lệ đáp ứng, tồn theo mốc, giai đoạn) + xu hướng EO; **Điều hành** (`/dieu-hanh`, cấp 2 = Kết luận & sức khoẻ (mặc định: kết luận nhanh, ô số, luồng giai đoạn) + các bảng — v0.134 mỗi bảng 1 màn không kèm phần tổng hợp: Trách nhiệm / Điểm nóng / Theo PO / người / NCC / Nguyên nhân / Duyệt treo);
  **Báo cáo đặt LK** = số liệu theo kỳ của dòng linh kiện. Link `/?tab=` cũ chuyển sang `/dieu-hanh?tab=`.

- 4 báo cáo (tiến độ 0.1 là nguồn chung), báo cáo giai đoạn. Tổng quan: tỷ lệ đáp ứng tuần / tháng = Σmin(về, đặt) / Σđặt,
  tồn đọng theo 8 mốc tồn — cùng mốc bỏ qua với theo dõi nên số khớp màn Quản lý đơn hàng.
- "Việc cần xử lý" + số đỏ menu theo vai trò (`/api/viec-can-lam`).

## 8b. Điều hành cho lãnh đạo (v0.084, `../QUAN_TRI_DIEU_HANH.md`)

- Mỗi dòng LK **đang mở** trong phạm vi theo dõi có **mức cảnh báo**:
  - **ĐỎ**: cấp CEO · quá ngày dự kiến · trễ hạn chưa có ngày DK · lỗi chờ giải trình ≥ 56 giờ làm việc · im lặng ≥ 7 ngày (đơn tồn ≥ 7 ngày).
  - **VÀNG**: đang chờ ngày DK · có lỗi chờ giải trình · im lặng ≥ 3 ngày · ngày DK trong 2 ngày tới · tồn > 30 ngày.
  - **XANH**: còn lại. Mỗi mức kèm lý do bằng chữ.
- **Tác động** (việc của người mua hàng) = thêm / sửa / xoá đợt kế hoạch, đợt push, mail gửi NCC gắn dòng, ghi nhận gọi / Zalo, giải trình.
  **Im lặng** = số ngày từ tác động cuối (hoặc từ ngày bắt đầu) đến hôm nay. **Thúc NCC** = đợt push đã có mail đồng bộ + mail gửi + liên hệ; **phản hồi NCC** = mail nhận.
- **Người phụ trách**: dòng đã ban hành = người lập PO; G2 = người thẩm định; G3 = người duyệt mua; G6 / G8 = NCC; G7 = Kho / Kế toán.
  Lỗi hệ thống vẫn gán mặc định cho người lập PO; nguyên nhân thật đọc từ giải trình (Ai + Lỗi gì), luôn hiện kèm **độ phủ giải trình**.
- Màn **Điều hành** (`/dieu-hanh`): kết luận nhanh (câu tự sinh), ô sức khoẻ, luồng giai đoạn ngang (đang ở / trễ / lỗi, 30 ngày đúng hạn),
  tab Điểm nóng / Theo PO / Theo người / Theo NCC / Nguyên nhân & xu hướng / Duyệt đang treo; lọc phạm vi theo người, NCC, kho.
  **Theo PO** (v0.118): gom dòng đang mở (trong phạm vi lọc) theo PO — mức = mức nặng nhất của các dòng; đếm dòng mở / thiếu, đỏ, quá DK, cấp CEO,
  lỗi chờ GT, tồn lâu nhất (+ số lần lùi DK nhiều nhất), dòng không thúc NCC 7 ngày, hoạt động cuối (tác động mới nhất trên mọi dòng). Sắp: đỏ → vàng → xanh,
  nhiều dòng đỏ trước. Bấm dòng = popup PO; bấm 1 con số = Điểm nóng chỉ các dòng đó của PO (nhãn "PO … ×" để bỏ).
  Quản lý (Admin, KH cung ứng, Theo dõi TD) bấm **Nhắc** = nhắc giải trình mọi lỗi chờ của 1 người.
- **Đơn PO**: cột **Tiến trình** (luồng ngang thay nhãn trạng thái: PO chưa ban hành theo trạng thái duyệt, đã ban hành theo số dòng đang ở từng giai đoạn) ·
  bộ lọc cá nhân lưu trên máy (★ Đã lưu, ☆ mặc định khi mở) · cột Cảnh báo (n đỏ / n vàng + lý do), Lỗi chờ GT, Thúc NCC (7 ngày / lần cuối), Hoạt động cuối (im lặng) đặt sát mã PO; nhóm nhanh
  "PO có dòng ĐỎ", "PO im lặng ≥ 7 ngày", "PO có lỗi chờ giải trình"; lọc / sắp xếp các cột này phía server.

## 8c. Mã lỗi ER.MH, Ca tồn CEO (v0.091)

- Mọi lỗi / cảnh báo có mã (`../MA_LOI_HE_THONG.md`): **001/002** chưa có ngày DK 8h làm việc (nhóm Karofi/Livotec/Korihome) / 16h làm việc — bước G5 · **003** không thúc NCC thứ 2/4 — G4 ·
  **004** quá ngày DK không cập nhật — G6 · **101–199** lỗi ghi khi giải trình (NCC không phản hồi / báo trễ / hết hàng → G6, đặt sai → G1, chậm duyệt → G3) ·
  **201–203** cấp CEO (lùi ≥ 3 lần / DK cách ngày đặt ≥ 30 ngày / ≥ 3 lỗi) · **301–308** trễ hạn bước G1–G8 (chỉ đo). Mã tính lúc đọc, không lưu DB.
- Mỗi đơn hàng / PO có bảng mã lỗi theo bước kèm giải trình; Vi phạm tổng hợp theo mã (mọi trạng thái, % giải trình, nguyên nhân theo giải trình).
- **R1 lặp lại** (v0.095): dòng đã trễ hạn R1 (8h/16h làm việc) mà vẫn chưa có ngày dự kiến → mỗi thứ 3 và thứ 6 ghi lại 1 lỗi R1 (vi phạm = PO + ngày đó); có ngày dự kiến
  → thôi ghi, lỗi đang chờ tự giải trình "đã có ngày dự kiến".
- **Đối tác của PO**: mọi dòng hiệu lực cùng 1 đối tác → tên đối tác, khác nhau → "Nhiều đối tác". **Giải trình hàng loạt** từ Đơn PO cho mọi PO đang lọc.
- **Vi phạm gộp** (v0.093): lỗi vẫn ghi theo từng dòng nhưng đếm / hiển thị / giải trình theo **vi phạm** = cùng loại lỗi trên cùng PO cùng kỳ:
  R1 = 1 PO (dù bao nhiêu dòng thiếu ngày DK) · R3 = PO + ngày kiểm tra thứ 2/4 · R4 = PO + mốc ngày DK bị quá · lỗi ghi tay = PO + lỗi gì + ngày ghi.
- **Tự giải trình** (chạy nền ≤ 10 phút / lần): lỗi R1 / R3 / R4 đang chờ được hệ thống tự đóng ("Auto giải trình vi phạm do …") khi **đã khắc phục sau đó**
  (R3: có mail / push / gọi-Zalo với NCC sau ngày kiểm tra · R1: dòng đã có ngày dự kiến · R4: đã nhập ngày dự kiến mới · hoặc đã có giải trình thật cùng lỗi)
  hoặc **quá hạn giải trình 56 giờ làm việc** tính từ hạn lỗi (ghi nhận vi phạm). Lỗi tự đóng vẫn tính vi phạm (số lỗi, ngưỡng CEO) nhưng không tính là giải trình thật trong mọi thống kê.
- **Cần giải trình ≠ vi phạm** (v0.109 hiển thị, v0.110 cách đếm): chạm quy tắc R1/R3/R4 → lỗi **CẦN GIẢI TRÌNH**, hạn giải trình = mốc lỗi (`han`, không có thì lúc ghi)
  + **16 giờ làm việc** (lỗi có mốc từ 24/11/2026; lỗi cũ hơn giữ 56 giờ — `hanGiaiTrinh` ở `lib/theoDoi.ts`). Trạng thái hiển thị (`frontend/src/lib/giaiTrinh.tsx`, khớp `tuGiaiTrinh`): **Cần giải trình** (còn hạn, kèm "còn x giờ") · **Đã giải trình** ·
  **Đã khắc phục** (tự đóng KHAC_PHUC) · **VI PHẠM** (hết hạn không giải trình — QUA_HAN, hoặc đã quá hạn mà nền chưa kịp chốt) · Ghi khi giải trình (TAY).
  Mỗi lỗi có câu "Vì sao có lỗi" (theo quy tắc + ngày) và "Kết luận" (hạn / lúc giải trình / vì sao thành vi phạm). **Cấp CEO** (lùi ≥ 3 lần, ngày DK cách ngày đặt
  ≥ 30 ngày, ≥ 3 lỗi) hệ thống tự tính theo số liệu như cũ (ngưỡng "≥ 3 lỗi" vẫn đếm mọi lỗi), KHÔNG có hạn giải trình.
  **Đếm vi phạm (v0.110)**: CHỈ lỗi hết hạn giải trình mà không giải trình (tự đóng `AUTO:QUA_HAN`, hoặc còn chờ nhưng đã quá hạn) là **vi phạm**. Lỗi giải trình
  hoặc khắc phục trong hạn KHÔNG tính vi phạm. Áp dụng: màn Vi phạm (ô "Vi phạm", lọc trạng thái, theo PO / người / mã có cột Vi phạm), cột Vi phạm ở Đơn PO
  (Cấp CEO > Cần giải trình > Có vi phạm > Xử lý trong hạn > Không có lỗi), Điều hành (cột "Vi phạm 30 ng" theo người, nguyên nhân theo quy tắc).
  Mức độ: "lặp" chỉ đếm lần chưa xử lý / thành vi phạm; TB = chờ ≥ 8 giờ LV, CAO = chờ ≥ 12 giờ LV; Điều hành ĐỎ khi lỗi chờ ≥ 12 giờ LV. Nhắc sắp hết hạn vẫn khi còn ≤ 6 giờ LV.
- **Vi phạm cũ bỏ qua (v0.113)**: lỗi có mốc trước **01/11/2026** không tính vi phạm — đang chờ thì hệ thống tự đóng "Tự bỏ vi phạm do vi phạm cũ" (`AUTO:CU`),
  các lỗi đã bị đóng "quá hạn" trước đó đổi sang `AUTO:CU` (migration 0026, 601 lỗi / 9 PO / 2 người). Hiển thị "Bỏ qua · lỗi cũ".
- **Bỏ vi phạm chốt trước đào tạo 20/11/2026 (v0.128)**: mọi vi phạm "hết hạn giải trình" (`AUTO:QUA_HAN`) hệ thống chốt trước 20/11/2026 đổi sang `AUTO:CU`
  (migration 0028, 347 vi phạm / 3 người — luật tự chốt áp hồi tố 18/11, trước khi đào tạo). Vi phạm chốt từ 20/11 tính bình thường.
- **Bỏ LỖI cũ, KHÔNG bỏ theo dõi đơn tồn (v0.115)**: chỉ lỗi có mốc trước 01/11 bị bỏ; dòng tồn vẫn theo dõi và vẫn bị nhắc giải trình như mọi dòng.
  R1 / R3 lặp lại theo lịch nên tự tiếp tục; R4 chỉ ghi 1 lần / ngày DK → dòng quá ngày DK từ trước 01/11 mà vẫn tồn được ghi THÊM 1 lỗi R4 mốc 24/11/2026 08:00
  (khoá `R4:<dòng>:<ngày DK>:TON`, hạn giải trình 16h LV → 25/11 17:00; nhập ngày DK mới thì tự đóng "đã khắc phục").
- **Đơn tồn của PO ban hành TRƯỚC mốc áp dụng quy tắc (v0.120)**: PO ban hành 01/07 → 20/10/2026 (trước `theo_doi_ap_dung_tu`) trước đây chỉ được theo dõi, không bao giờ
  sinh lỗi. Nay dòng còn tồn + quá ngày DK + chưa về hàng lần nào bị **R4** từ 27/11/2026 08:00 (không ghi lùi): quá ngày DK trước mốc → 1 lỗi khoá `…:TON` mốc 27/11 08:00
  (hạn giải trình 16h LV → 28/11 17:00); ngày DK mới về sau lại quá → R4 thường. Chỉ R4 — R1 / R3 và ngưỡng Ca tồn CEO vẫn chỉ cho dòng từ mốc áp dụng.
  Lỗi này hiện ở màn Vi phạm, mục giải trình của Việc của tôi và số đỏ menu như mọi lỗi. Lúc làm: ~54 dòng / 10 PO / 3 người đặt.
- **Chờ NCC báo ngày (v0.113)**: NCC trả lời nhưng chưa có ngày → NV ghi nhận nhắc đối tác (kênh gọi / Zalo / tin nhắn / **mail** / gặp) và tick "NCC chưa có ngày dự kiến",
  hẹn hỏi lại (sau hôm nay, tối đa 7 ngày; `tl_lien_he.hen_lai`). Từ ngày liên hệ đến ngày hẹn: KHÔNG ghi lỗi lặp R1 (thứ 3/6) và R3 (thứ 2/4) cho dòng; lỗi R1 đầu tiên vẫn ghi.
  Việc của tôi: dòng chuyển sang mục "Đang chờ NCC báo ngày" (hạn = ngày hẹn 17:00), không còn ở ① / ③ và không vào danh sách push; số đỏ menu cũng không tính.
  Quá ngày hẹn chưa có ngày → dòng quay lại mục cần làm.
- **Form giải trình (v0.113)**: "Ai chịu" không còn mặc định "Người đặt hàng" (phải chọn); dòng có thư NCC trả lời mà không có ngày → gợi ý 1 bấm điền Ai = Đối tác / NCC,
  Lỗi = NCC không phản hồi + nội dung; lỗi R1/R4 không cần ảnh nếu tick "dùng thư với NCC đã lưu ở hộp theo dõi" (nội dung ghi kèm "[Bằng chứng: … thư …]").
- **Do ai + bằng chứng (v0.121)**: form giải trình có ô **Do ai** chia nhóm Nhà cung cấp / Nội bộ (người đặt, người duyệt, kho, kế toán, khác), tự gợi ý theo
  giai đoạn của lỗi: R1 chưa có ngày DK (G5) và R4 quá ngày DK (G6) = **Đối tác / NCC**, R3 không thúc NCC (G4) = **Người đặt**; người giải trình đổi được
  (chọn khác gợi ý thì hiện nhắc ghi rõ lý do). Lỗi hệ thống mới ghi sẵn Do ai theo gợi ý này; người phải giải trình vẫn là người đặt. **Ảnh / thư bằng chứng không
  bắt buộc** với mọi lỗi; tick "kèm thư NCC" mà dòng không có thư nào thì vẫn báo `THIEU_THU`. Báo cáo bên chịu: có giải trình thật → theo Do ai đã chọn;
  chưa giải trình / hệ thống tự đóng → theo giai đoạn (R1/R4 NCC, R3 nội bộ).
- **Hiện ảnh bằng chứng (v0.172)**: ảnh giải trình / liên hệ NCC (cột `hinh_anh`, Google Drive công khai theo link) hiện thành ô ảnh thu nhỏ, bấm mở ảnh gốc,
  ở mọi chỗ có nội dung giải trình: Vi phạm & giải trình (bảng + chi tiết dòng), popup PO tab Lỗi & giải trình, popup dòng (bảng vi phạm + lịch sử).
- **Bằng chứng R1/R4 bằng thư (v0.114; từ v0.121 bằng chứng là tuỳ chọn)**: 4 API giải trình (`/theo-doi/giai-trinh`, `/vi-pham/giai-trinh-po|nhieu|dong`) nhận `dung_mail: true` thay ảnh — server kiểm
  MỖI dòng có lỗi R1/R4 phải có ≥ 1 thư đã đồng bộ (theo dòng / theo đợt push) hoặc 1 ghi nhận liên hệ NCC; thiếu → 400 `THIEU_THU` (phải thêm ảnh). (`kiemBangChung`, lib/theoDoi.ts)
- **Việc của tôi › ④ Giải trình (v0.114)**: xem Theo PO (mặc định) / Theo mã LK / Từng dòng; tick dòng / cả nhóm → "Giải trình chung" (1 nội dung đóng mọi lỗi chờ của các dòng,
  nhiều PO, nhiều loại — cùng API `/vi-pham/giai-trinh-dong` của LK đặt); tiêu đề nhóm có nút "Giải trình cả nhóm".
- **Mời bật thông báo đẩy (v0.113)**: thẻ nhỏ góc dưới phải khi trình duyệt chưa bật (Để sau = ẩn 3 ngày); trình duyệt đang chặn → hướng dẫn mở chặn.
- **Bảng mã lỗi** (menu Vi phạm › Bảng mã lỗi): tên, lỗi gì, yêu cầu giải trình, tự giải trình khi nào, số đang đếm theo từng mã.
- **Ca CEO — độ hot** (v0.098): 🔴 Rất hot = còn thiếu hàng + có lỗi trong hạn giải trình (≤ 56h làm việc) chưa giải trình · 🟠 Giảm hot = còn thiếu hàng + lỗi quá hạn giải trình (tự đóng) hoặc đã
  giải trình bù · ⚪ Đã xong = hàng về đủ / kết thúc sớm nhưng từng chạm ngưỡng CEO. Mốc 56h làm việc = mốc tự bỏ giải trình.
- **Cache**: trình duyệt giữ dữ liệu lần mở trước (IndexedDB, theo tài khoản) và cập nhật ở nền; server nhớ báo cáo đã giải nén theo phiên bản dữ liệu,
  Tổng quan tính lại tối đa mỗi giờ khi dữ liệu không đổi; nút ⟳ trên thanh trên cùng tải lại ngay.
- Menu **Ca tồn CEO**: dòng đang mở cấp CEO + mã 201–203 + hành động (thúc NCC, NCC trả lời, giải trình, im lặng).
- **Gộp ca CEO** (v0.100, như gộp vi phạm): 1 ca = 1 PO + 1 mã CEO (201 / 202 / 203), gộp mọi dòng LK cùng lý do trên PO đó; dòng có 2–3 mã nằm ở 2–3 ca.
  Độ hot của ca: mọi dòng đã xong → Đã xong · có dòng rất hot → Rất hot · còn lại → Giảm hot. Mọi số đếm CEO (màn Ca tồn CEO, số đỏ menu, Bảng mã lỗi 2xx,
  API đọc `so_ca` / `dem.*.ca`, ô "Ca CEO đang theo dõi" ở màn Vi phạm — v0.101) tính theo ca; số vi phạm trên các ca chỉ là dòng phụ. Màn có tab **Đang theo dõi** (rất hot + giảm hot) và tab nhỏ **Đã xong**.
- Trạng thái luôn gắn bước: Đơn PO / popup PO = luồng tiến trình; popup đơn hàng = giai đoạn hiện tại; LK đặt "Tình trạng đơn" có tiền tố bước.
- Popup đơn hàng có cùng bộ thao tác dòng như menu ⋯ ở popup PO (v0.138): sửa SL đặt (`PATCH /eo/items/:id`, EO đã ban hành bắt buộc lý do; SL < tổng kế hoạch
  → tự giảm kế hoạch từ đợt xa nhất), sửa mã / kho / NCC, thay mã tương đương, duyệt / từ chối dòng thêm sau ban hành, kết thúc sớm, hủy. Quyền theo `quyenEo`
  (FE) ↔ `eoAccess.ts` (BE); `GET /theo-doi/dong/:id` trả thêm ghi chú, ID CRM, ID đặt hàng, trạng thái duyệt sau BH, mã gốc, trạng thái EO, người duyệt mua.
- Popup đơn hàng (v0.149): không tab — luồng 8 giai đoạn → kế hoạch hàng về + phiếu nhập AMIS (cố định) → "Danh sách vi phạm" (chỉ hiện khi có lỗi tính được):
  gộp theo giai đoạn + mã lỗi + người chịu (`ai_ma`/`ai_email` của lỗi, thiếu thì lấy từ giải trình, rồi mặc định theo quy tắc `AI_MAC_DINH`); số lần = số kỳ (`vp_khoa`);
  chốt vi phạm = trạng thái nặng nhất (VI_PHAM → Vi phạm, CAN_GT → Chưa chốt, còn lại → Không vi phạm); lỗi BO_QUA (trước 20/11) không vào bảng.
  Khu phụ "Nhật ký xử lý": chip Tổng quát (ô số liệu) / Nhật ký (lịch sử mail, giải trình, liên hệ, push, ngày DK).
- Luồng trao đổi NCC theo dòng: 3T thúc (mail gửi có CC hộp theo dõi, push, gọi/Zalo) ↔ NCC trả lời (mail NCC) ↔ cập nhật ngày DK.

## 9. Kết nối hệ khác

| Hệ | Chiều | Nội dung |
|---|---|---|
| DVBH | Đẩy đi | Mỗi dòng EO = 1 PO (tiến độ, kế hoạch, phiếu AMIS) — chạy sau request khi dữ liệu đổi, cách nhau ≥ 2 phút, chỉ gửi dòng đổi |
| Hệ khác (DVBH, báo cáo…) | Cho đọc | API `/api/partner/ma-loi`, `/ca-ceo`, `/loi/tong-hop`, `/loi` (khoá `DOC_API_KEY`) |
| Hệ thống Giám đốc | Cho đọc | `GET /api/partner/so-don-hang` (khoá `DOC_API_KEY`, v0.204): full danh sách dòng LK của Sổ đơn hàng (như tải Excel màn Quản lý đơn hàng), lọc `tu` / `den` theo ngày tạo / đặt hàng / về / cập nhật, `trang_thai` (mã: hang_chua_ve, chua_du_hang, ket_thuc, ket_thuc_som, chua_ban_hanh, huy, ton, dong), `gd` (G1–G8, XONG, HUY), `po`; chia trang ≤ 2.000 dòng |
| App Mục tiêu (Giám đốc) | Cho đọc | `GET /api/partner/ke-hoach-ve?tu=&den=` (khoá `DOC_API_KEY`, v0.200): hàng về so với kế hoạch theo nhãn Karofi / Livotec / Korihome (nhãn = đối tác của dòng). Dòng ACTIVE của PO đã ban hành; hàng về (phiếu AMIS khớp dòng) phân bổ cho đợt kế hoạch sớm nhất trước. `sl_kh_den_han` = đợt có ngày dự kiến trong [tu, min(den, hôm nay)]; `sl_da_ve` = phần phiếu tới hết ngày `den` rơi vào các đợt đó; `dot_qua_ngay` / `dot_tre` (≤ 50) = đợt quá ngày dự kiến mà tới hiện tại chưa về đủ, kèm số lần lùi ngày của dòng |
| App linh kiện (`linhkien`) | Cho đọc | `GET /api/partner/theo-id?ids=&po_lk=` (khoá `DOC_API_KEY`, gọi qua Service Binding): trả kết quả mua hàng (PO, trạng thái, SL đặt / về / thiếu, ngày dự kiến, ngày về) theo mã. `ids` = mã đơn `DDH-…`, ticket `TLK-…`, mã case — khớp nếu mã nằm trong ô **ID CRM** HOẶC ô **ID đặt hàng** của dòng EO (tách từng mã trong ô, bỏ dấu nháy / khoảng trắng, không phân biệt hoa thường — dữ liệu thật có nhập lẫn cột, nhiều mã 1 ô). `po_lk` = cặp `3TDO-…~MÃ_LK` (ticket đã ghi mã EO) → dòng của PO đó có mã LK đó (kể cả mã gốc trước khi thay). Mỗi dòng trả 1 lần + `khop_theo`; mã không khớp ở `khong_khop`. `POST /api/partner/theo-id` { ids[], po_lk[] } = cùng kết quả, tối đa 1000 mã / 1000 cặp — app Linh kiện gọi mỗi giờ để **ghi đè ngày dự kiến của EO lên ticket thiếu hàng THB / TLK đang mở** (EO là nguồn chuẩn, v0.126) |
| eOffice / hệ ngoài (Giám đốc) | Nhận | **Tạo PO / thêm đơn vào PO** `POST /api/partner/po` (khoá riêng `TAO_PO_API_KEY`, v0.206) — xem mục "Nhận đơn hàng từ hệ ngoài" dưới |
| App linh kiện (`linhkien`) | Nhận | **Mua hàng đồng ý ticket thiếu hàng → tạo / gom PO Nháp** qua cùng `POST /api/partner/po` (v0.208): khoá riêng `TAO_PO_KEY_LINHKIEN` chỉ gửi được `nguon = linhkien`; gom vào PO Nháp đang mở bằng `po` + `chi_them_neu_nhap` (PO đã gửi trình / ban hành → 409 `PO_KHONG_CON_NHAP`, bên kia tự tạo PO mới). Mỗi dòng: lý do "Phát sinh", ID CRM = mã case / mã ticket TLK, ID đặt hàng = mã đơn DDH. Người tạo = NV Mua hàng bấm bên app linh kiện → soát rồi Gửi trình như PO thường |
| Thư ký mua hàng (`theodoimuahang`) | Nhận | Sự kiện mail NCC theo dòng (`/api/partner/mail-events`, ghi theo lô, chống trùng) |
| ETX nhân sự | Nhận | Bấm tay đồng bộ nhân sự |
| App Nhiệm vụ eOffice (Cổng nhiệm vụ, mã app `mua-hang`) | Đẩy đi | PO đang chờ duyệt → việc của từng người duyệt (v0.116, xem dưới) |

**Nhận đơn hàng từ hệ ngoài (v0.206, `routes/nhanPo.ts`)**
- Mỗi lần gửi có `nguon` (mã hệ gửi) + `ma_ngoai` (mã đơn bên gửi), cặp này duy nhất: gửi lại cùng mã → trả lại kết quả lần đầu (`trung: true`), không tạo thêm.
  `GET /api/partner/po?nguon=&ma_ngoai=` tra kết quả + trạng thái PO hiện tại.
- Không gửi `po` → **tạo PO mới** (mã MH- như tạo tay; người tạo = `nguoi_tao`, người duyệt mua = `nguoi_duyet`, cả hai phải là tài khoản đang hoạt động):
  - `trang_thai = MOI_TAO` → PO **Nháp**; người tạo nhận thông báo để kiểm tra rồi Gửi trình như thường.
  - `trang_thai = DA_DUYET` → **ban hành ngay**, cấp mã 3TDO. Lưu 1 lần trình đã duyệt (ghi chú "Duyệt ngoài (nguồn · mã)"), phiếu thẩm định (`nguoi_tham_dinh`) và
    duyệt mua đã duyệt tại `duyet_luc` (mặc định lúc nhận) → không sinh lỗi chậm duyệt. Bắt buộc `loai_hinh`, `phong_ban`, `noi_dung`. Vẫn đối chiếu ma trận
    phân quyền và lưu cảnh báo "có thể sai phân quyền" (không chặn). Khớp lại AMIS theo mã 3TDO mới.
- `chi_them_neu_nhap: true` (v0.208) + `po` → chỉ thêm khi PO còn **Nháp**; khác → 409 `PO_KHONG_CON_NHAP` (không tạo gì).
- Khoá: `TAO_PO_API_KEY` (mọi nguồn) hoặc `TAO_PO_KEY_LINHKIEN` (chỉ `nguon = linhkien`, nguồn khác → 403 `NGUON_KHONG_DUNG_KHOA`, cả GET).
- Gửi `po` (MH- hoặc 3TDO-) → **thêm dòng vào PO đó**: PO Nháp → thêm dòng thường; PO đã ban hành → dòng "thêm sau ban hành" (`MOI_TAO` = chờ người duyệt mua
  duyệt, có thông báo + việc trên App Nhiệm vụ; `DA_DUYET` = đã duyệt luôn, người duyệt = `nguoi_duyet` hoặc người duyệt mua của PO). PO đang trình / bị từ chối / đã huỷ → 409.
- Dòng kiểm như tạo tay: mã LK, kho, SL ≥ 0 bắt buộc; đối tác / lý do phải theo danh mục chuẩn (bí danh tự quy đổi); lý do "Phát sinh" cần ID CRM hoặc ID đặt hàng; ≤ 2.000 dòng.
- Mọi lần nhận ghi nhật ký PO (CREATE_EO / SUBMIT_EO / APPROVE_FINAL / ISSUE_EO / IMPORT_ITEMS, metadata `nguon`, `ma_ngoai`, `qua_api`); nguyên văn gói nhận lưu ở bảng `po_nhan_ngoai`.
- Chưa nạp khoá → 503; sai khoá → 401.

**Đẩy việc chờ duyệt lên App Nhiệm vụ (v0.116, `lib/congNhiemVu.ts`)**
- Việc gửi = đúng hàng chờ "Chờ tôi duyệt": (1) phiếu thẩm định đang chờ → người thẩm định, tag "Thẩm định PO"; (2) phiếu duyệt mua đang chờ → người
  duyệt mua, tag "Duyệt mua PO"; (3) dòng thêm sau ban hành chờ duyệt → người duyệt mua của PO, **gộp 1 việc / PO** + số dòng (`count`), tag "Duyệt dòng thêm".
- Mỗi việc: tiêu đề có mã PO (MH-/EO- hoặc 3TDO) + tiêu đề PO; link `/eo/<id>` mở thẳng popup PO (chưa đăng nhập → đăng nhập xong quay lại đúng PO);
  hạn = thời điểm giao + hạn giai đoạn (G2 thẩm định / G3 duyệt mua, giờ làm việc, cấu hình hạn giai đoạn); quá hạn → khẩn (🔴, lên đầu).
- Mã việc ổn định: `EO<id>-L<lần trình>-THAMDINH|DUYET`, `EO<id>-THEMSAUBH` — trình lại sau khi sửa = việc mới = có thông báo lại.
- Người nhận: mã nhân sự ETX nếu tài khoản đã liên kết, không thì Gmail đăng nhập. Duyệt mua / dòng thêm luôn đánh dấu "Giám đốc quyết" (`gd`);
  thẩm định chỉ đánh dấu khi người thẩm định có chức danh Giám đốc (Giám đốc chỉ nhận việc có dấu này).
- Luôn gửi **ảnh chụp đủ** (toàn bộ việc của mọi người): PO duyệt xong / từ chối / rút về tự biến mất ở lần gửi sau. Gửi khi: dữ liệu PO / người dùng đổi
  (sau request, bỏ qua nếu hàng chờ không đổi; lần lỗi → thử lại sau 10 phút) · cron mỗi giờ (làm mới khẩn) · nút **📤 App Nhiệm vụ** ở Đơn PO (gửi ngay).
- Lần gửi đầu tiên của app không bắn thông báo (cổng chống báo dồn); từ đó mỗi việc mới có thông báo đẩy về điện thoại người duyệt (đã cài App Nhiệm vụ).
- Chưa nạp khoá → không gửi, không lỗi; trạng thái lần gửi cuối lưu ở `app_settings` `cong_nv_state`.

## 10. Tài liệu liên quan

`CLAUDE.md`, `DEPLOY.md`, `SRS_tong_hop.md`, `nhat_ky_lam_viec.md`; ngoài repo: `../PERMISSION_SPEC.md`, `../THEO_DOI_LINH_KIEN_DAT.md`,
`../UI_GOP_2_MAN_HINH.md`.

## Cửa sổ thông tin eOffice (popup Giám đốc)

`GET /api/cua-so` (không cần đăng nhập) → Worker gọi `csApi` eOffice bằng secret `CUA_SO_KHOA`, đệm 60 giây, kèm tranh SVG. Frontend `CuaSoThongTin` hiện mỗi lần mở app (và khi quay lại sau ≥ 10 phút ẩn), nút "Vào app" khoá theo `khoaNutGiay`. Lỗi / chậm / chưa có khoá → không hiện, vào app bình thường. Cùng 1 bộ mã ở mọi app hệ DVBH (bản gốc ở linh-kien-app).

## Link mở thẳng đơn (v0.207)

- `/eo/<id>` = mở PO; `/eo/<id>?dong=<id dòng>` = mở PO + tấm chi tiết đơn của dòng đó.
- `/EOI-<id dòng>` (mã ID dòng hệ khác / file push / Excel dùng, vd `/EOI-9141`) → app tìm PO của dòng (`GET /api/xem/dong-po?ma=`) rồi mở như trên.
  Mã không có → về Tổng quan. Chưa đăng nhập → đăng nhập xong quay lại đúng link.

## Hiển thị mã PO & số đếm menu (v0.159)

- Mã PO 3TDO (`approval_code`) là định danh chính trên mọi màn; mã EO- (ID hệ thống tự sinh) là thông tin phụ để tra cứu. PO chưa ban hành chưa có 3TDO → hiện EO-.
- Số đỏ ở menu gốc = việc cần chính người xem làm (EO nháp chờ gửi, phiếu chờ duyệt, ca PO tồn CEO) — ẩn khi nhóm đang xổ. Số xám ở menu con = số PO / ca theo nhóm.
- Menu Đơn PO (PO cảnh báo, PO tồn CEO, Lỗi đối tác / nội bộ) đếm toàn hệ thống; "Việc của tôi" chỉ đếm dòng của người xem. Xử lý hết "Việc của tôi" không làm mất
  cảnh báo của PO người khác, và không làm mất cấp CEO (ngưỡng lịch sử: lùi ≥ 3 lần, ngày DK ≥ 30 ngày sau ngày đặt, ≥ 3 lỗi kể cả đã giải trình) — CEO chỉ hết khi dòng
  về đủ / kết thúc sớm / hủy. PO cảnh báo (dòng ĐỎ) hết khi: có ngày DK, cập nhật ngày DK mới sau khi quá hạn, giải trình lỗi, có thao tác thúc NCC (hết "im lặng").
- **Hai màu nhắc việc** (v0.160): ĐỎ = đã thành lỗi (lỗi chờ giải trình của mình, dòng đã trễ hạn nhập ngày DK, ca PO tồn CEO); CAM = sắp thành lỗi (dòng còn hạn
  nhập / cập nhật ngày DK, cần push NCC, phiếu chờ duyệt, EO nháp, việc AMIS / cấu hình). Áp ở số menu gốc, Việc của tôi, nút trong popup PO / đơn hàng.
- Bảng lỗi / vi phạm (popup PO, popup đơn hàng): bấm vào dòng lỗi đang chờ giải trình = mở hộp giải trình (v0.162).
- Menu Đơn PO (v0.163): **PO tồn** = PO chưa xong (chưa ban hành, hoặc đã ban hành còn dòng chưa về đủ); **LK tồn** = số dòng LK chưa về đủ của các PO đó;
  **PO tồn CEO** = số PO có ca CEO đang mở; **PO đang vi phạm** = PO có dòng đỏ (quá ngày DK, trễ hạn nhập ngày DK, lỗi chờ giải trình quá lâu, im lặng ≥ 7 ngày, cấp CEO).
  Menu Lỗi theo PO: số PO; riêng Theo linh kiện = số LK, Theo mã lỗi = số mã, Theo ai lỗi = số người / NCC.
- **LK đã đặt (v0.216)**, Đơn PO › LK đã đặt (`/lk-da-dat`), chỉ để xem: mọi dòng của PO đã ban hành, kể cả đã về đủ, xếp tháng theo **ngày đặt hàng** (ngày ban hành PO; dòng thêm sau
  ban hành = ngày dòng được duyệt, thiếu ngày duyệt mà hàng đã về thì lấy ngày tạo dòng). Không tính dòng chưa ban hành / chờ duyệt; dòng đã hủy ẩn, bật ở ≡ (chỉ khi xem Từng dòng). Mặc định tháng hiện tại,
  chọn nhiều tháng; đặt khoảng ngày ở ≡ thì thay cho ô Tháng. "Gộp mã LK" cộng SL theo mã LK đang dùng + kho. SL đặt = SL hiện hành như các màn khác (kết thúc sớm = SL đã chốt lại).
- Menu lỗi (v0.164): chỉ còn 1 menu gốc **Lỗi theo PO** — xem (Theo PO / giai đoạn / LK / mã / người, đối tác / nội bộ, Cần giải trình, Vi phạm) + xử lý
  (**Giải trình & nhắc** = màn `/vi-pham`: giải trình hàng loạt, nhắc nhở, mức độ, chốt vi phạm; **Đã xử lý**; **Bảng mã lỗi**). Menu "Vi phạm & GT" đã bỏ.
- **Ba trạng thái lỗi chưa xử lý** (v0.170, tính theo giờ làm việc còn lại tới hạn giải trình): **Cần giải trình** (cam, còn > min(½ hạn, 8 giờ LV)) →
  **Sắp hết hạn GT** (đỏ, còn ≤ min(½ hạn, 8 giờ LV) — cảnh báo trước tối đa 1 ngày làm việc) → **Tính vi phạm** (tím, đã quá hạn; hệ thống chốt ở lần quét kế tiếp,
  không giải trình được nữa). Menu Đơn PO: PO chờ giải trình / PO sắp hết hạn GT /
  PO tính vi phạm (số PO) + **PO cần chú ý** (dòng đỏ: quá ngày DK, trễ nhập ngày DK, lỗi chờ lâu, im lặng ≥ 7 ngày, CEO — cảnh báo, chưa chắc có lỗi).

## Thông báo đẩy (Web Push) — khoá VAPID & tự kiểm khoá

- Cặp khoá VAPID: khoá công khai trong `wrangler.jsonc` (`VAPID_SERVER_PUBLIC_KEY`), khoá bí mật là secret `VAPID_SERVER_PRIVATE_KEY`
  (bản gốc trong kho etx87-khoa). Đổi khoá thì mọi đăng ký cũ trên máy người dùng hết hiệu lực. Đổi lần gần nhất: 30/11/2026.
- Mỗi lần mở app (sau đăng nhập), app so khoá của đăng ký trên máy với khoá server: khác → tự huỷ + đăng ký lại (không hỏi lại nếu đã có quyền).
  Không tự sửa được (quyền bị thu hồi / chặn, đăng ký lỗi) → thẻ đáy màn hình "Thông báo trên máy này đã ngừng" + nút "Bật lại thông báo";
  "Để sau" chỉ ẩn trong phiên, lần mở sau vẫn nhắc tới khi bật lại hoặc người dùng tự tắt.
- Bấm "Bật thông báo" khi máy còn đăng ký khoá cũ → huỷ đăng ký cũ trước rồi mới đăng ký khoá mới.
