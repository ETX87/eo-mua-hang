# SRS tổng hợp — App EO Mua hàng

> Đặc tả yêu cầu **đã chốt** (theo code + `CLAUDE.md`, cập nhật tới v0.185 — 02/12/2026). Logic chi tiết: `TONG_HOP_LOGIC.md`; quyền:
> `../PERMISSION_SPEC.md`; quy tắc theo dõi: `../THEO_DOI_LINH_KIEN_DAT.md`.

## 1. Mục tiêu

Thay Google Sheet đặt hàng bằng app: mỗi đơn mua linh kiện đi qua luồng duyệt có kiểm soát, có mã phê duyệt, có kế hoạch hàng về,
đối chiếu tự động với phiếu nhập AMIS, và tự phát hiện vi phạm (thiếu ngày dự kiến, không cập nhật NCC, trễ hàng) để giải trình.

## 2. Người dùng

Admin, KH cung ứng (người đặt hàng), Kế toán, Kho, Theo dõi tiến độ, Chỉ xem (chi tiết `TONG_HOP_LOGIC.md` §2). Đăng nhập Google.
Ai cũng xem được mọi dữ liệu; quyền chỉ áp lên thao tác.

## 3. Màn hình

> **Khung (v0.173)**: 3 cột kiểu Đối soát B2B — thanh icon vàng thương hiệu (menu gốc) · cột menu phụ chia nhóm (thu gọn được) · nội dung; nút chính vàng `#F5B400` chữ mực.
> Điện thoại: thanh ứng dụng vàng + hàng viên thuốc menu phụ / giai đoạn + bảng lưới chuyển mục. Chi tiết: `../PHUONG_AN_GIAO_DIEN_3_COT.md`.
> **v0.174**: chi tiết PO là trang riêng + thanh việc ghim đáy; **phiếu yêu cầu thay đổi đơn** (Hủy PO / Hủy dòng / Đổi mã tương đương / Giảm SL) — người tạo /
> KH cung ứng gửi (lý do + ảnh), người duyệt mua duyệt, hệ thống tự áp dụng; chờ duyệt tạm dừng tính lỗi; menu Đơn PO › Yêu cầu thay đổi.

> **Giống 100% bản demo đã duyệt (v0.177–v0.183, chủ hệ thống 01–02/12/2026 "giao diện sau chỉnh sửa phải giống 100% mẫu demo")**: demo `demo-full-eo-mua-hang.html`
> là bản gốc duy nhất — CSS + cấu trúc HTML chép từ demo (`frontend/src/gd/`), mọi màn dựng từ thành phần dùng chung (bảng Excel, thẻ số, luồng mốc, thẻ tổng hợp, tấm trượt,
> thanh việc ghim đáy). Nghiệm thu bằng so ảnh với dữ liệu mẫu ở 3 khổ 1440 · 1280 · 390 (≤ 1% điểm ảnh khác, trừ phần đã chấp nhận: form có trường thật khác demo,
> ma trận quyền thật, nút demo chưa có chức năng). Chức năng app có mà demo không có → ≡ BỘ LỌC, thanh việc, ⋯ hoặc "▾ Xem chi tiết" / `?cu=1` (bản đầy đủ cũ).
> Phần chi tiết các màn ở bảng dưới là yêu cầu nghiệp vụ (vẫn đúng); vị trí menu / nút theo khung mới.

(menu hiện hành, v0.177: **Tổng quan** › [Tổng quan · Điều hành (8 tab) · Báo cáo đặt LK: Giai đoạn đơn hàng · Tiến độ tuần (KH KRF) · Lũy kế năm] · **Việc tôi** › [Tất cả việc ·
theo loại việc] · **Lỗi PO** › [Theo PO / giai đoạn / linh kiện / mã lỗi / ai lỗi · Lỗi đối tác · Lỗi nội bộ · Cần giải trình · Sắp hết hạn GT · Tính vi phạm · Giải trình & nhắc ·
Đã xử lý · Sổ giải trình · Bảng mã lỗi] · **Đơn PO** › [PO tồn · LK tồn · LK đã đặt (v0.216) · PO chờ tôi · Yêu cầu thay đổi · PO tổng (v0.190, mọi PO; v0.192 cuối nhóm) · PO tồn CEO · PO chờ giải trình · PO sắp hết hạn GT · PO tính vi phạm ·
PO cần chú ý · Kế hoạch tuần KRF · + Tạo EO mới] · **AMIS** › [Nhập & đối chiếu · Chứng từ chưa khớp · Lô đã nhập] · **Cài đặt** (Admin) › [Người dùng · Phân quyền · Danh mục ·
Cấu hình hệ thống · ETX nhân sự])

- **Tìm nhanh toàn hệ thống** (v0.184, chủ hệ thống 02/12/2026 "nút tìm kiếm ở góc trên bên phải sẽ hỗ trợ tìm kiếm nhanh toàn hệ thống và trả về kết quả như mã linh kiện,
  mã PO, mã id.... theo danh sách để người dùng chọn"): ô tìm trên thanh trên (mọi màn) gõ ≥ 2 ký tự → danh sách chia nhóm PO · Mã linh kiện · ID CRM · ID đặt hàng (kể cả id dòng
  "EOI-n") · NCC · Chứng từ AMIS; chọn bằng chuột / chạm hoặc ↑ ↓ + Enter → mở trang PO / popup mã LK / popup dòng đơn hàng / Đơn PO lọc NCC. Ô tìm vẫn lọc bảng trang đang mở.
  Chứng từ AMIS đã hủy vẫn phải tìm thấy, có chữ "Đã hủy" (v0.214, chủ hệ thống 25/12/2026 "bị hủy cũng phải tìm thấy chứ").
- **Trang PO — bấm mốc để lọc** (v0.185, "cho phép ấn vào ô tròn trên thanh quy trình để tạo filter cho danh sách bên dưới"): bấm ô tròn G1…G8 = lọc tab Linh kiện (dòng đang ở
  bước đó + dòng có lỗi ở bước đó) / tab Lỗi (lỗi của bước đó); dải "Đang lọc … · Bỏ lọc ×"; bấm lại = bỏ lọc.
- **Thẻ tổng hợp không tràn dòng** (v0.185, "mục tiền và mốc bị lỗi tràn"): nhãn bên trái luôn 1 dòng, giá trị dài xuống dòng bên phải; nhiều kho → kho đầu + "+n".
- **Việc của tôi** (v0.186, "sao tôi không thấy danh sách"): người xem toàn bộ (Admin / Theo dõi tiến độ…) mặc định thấy **Toàn bộ** việc hệ thống, có nút Toàn bộ / Của tôi
  và cột Người đặt; số trên menu Việc tôi phải khớp số dòng trên màn. 4 thẻ việc gọn 2 dòng (tiết kiệm diện tích), thẻ đang chọn viền vàng trên chính thẻ.
- **Kế hoạch tuần KRF — phân trang + xem theo mã LK** (v0.197): chọn 10 / 20 / 50 / 100 / 200 dòng mỗi trang (mặc định 20); chế độ xem theo mã LK hiện kế hoạch từng tuần
  và thực tế về (AMIS), SL chưa lên kế hoạch, tỷ lệ về / KH đến hạn.
- **PO — kế hoạch** (v0.197): danh sách PO + trang PO hiện SL đã lên KH, SL chưa lên KH, tỷ lệ về theo KH đến hạn.
- **Kế hoạch tuần KRF** (v0.196): 1 lưới mọi dòng chưa về đủ (lọc NCC / PO / kho) nhập SL theo tuần, lưu ở thanh việc đáy, nhập / tải mẫu Excel. Nhật ký xử lý trang PO mặc định đóng.
- **Vị trí công cụ** (v0.195; v0.198 áp cả màn có tab): công cụ tìm / lọc / xem (tên bảng, số dòng, Bộ lọc, lưu bộ lọc, Cột, Excel, ô tìm, BỘ LỌC) ở thanh trên — màn có tab trên thanh trên dùng dải thứ 2 ngay dưới; công cụ tác động / xác nhận ở thanh việc đáy.
  Thẻ số thu gọn, ưu tiên diện tích cho bảng danh sách.
- **Việc tôi** (v0.195): nhóm Chờ tôi duyệt đứng đầu (PO chờ tôi duyệt, PO chờ thẩm định, Chờ duyệt thêm LK, Duyệt yêu cầu). Đơn PO › "Tất cả" (thay "PO tổng").
- **Kế hoạch về** (v0.195): trang PO có tab xem kế hoạch theo ngày + theo tuần (đơn KH tháng KRF) và chỉ cách nhập.
- **Hàng loạt ở danh sách PO** (v0.195): giải trình hàng loạt, nhập ngày DK hàng loạt, import kế hoạch Excel cho PO đã tick hoặc mọi PO đang lọc (như bản cũ).
- **Mọi bảng có tải Excel** (v0.199, "bổ sung thêm chức năng tải cho các bảng này"): cả bảng kiểu cũ (báo cáo chi tiết, AMIS, Điều hành bản cũ…) có nút ↓ Excel đúng dòng đang lọc.
- **Excel đủ cột** (v0.194, "file excel tải về thiếu các cột"): nút ↓ Excel của mọi bảng xuất mọi cột thông tin (kể cả cột đang ẩn), theo đúng các dòng đang lọc.
- **Tấm đơn hàng — thông tin cơ bản** (v0.193, "mở UI chi tiết lên vẫn hiện thiếu thông tin cơ bản để đọc"): luôn có PO + tiêu đề, người đặt, ngày tạo / ban hành, lý do PS, ID CRM, ID đặt hàng, đơn giá · thành tiền, ghi chú.
- **Cột thông tin** (v0.191, "thiếu các cột thông tin như ghi chú trong thông tin PO hơn đơn LK"): bảng dòng LK (trang PO, LK tồn) hiện sẵn Ghi chú, ID CRM, ID đặt hàng; danh sách PO hiện sẵn Kho, Ghi chú.
- **Tấm đơn hàng — xem giải trình** (v0.189): lỗi đã giải trình có tóm tắt nội dung + nút "Xem giải trình chi tiết" (tấm GT đầy đủ có ảnh); hệ thống tự đóng hiện đủ nội dung tại chỗ.
- **Ô tìm trên cùng không được làm bảng trống âm thầm** (v0.189, "nhân viên vào xem lk tồn nhưng lại ko nhìn thấy gì cả"): bảng đang bị ô tìm lọc phải hiện chip "Ô tìm: … ×";
  bảng trống vì ô tìm có nút Xoá ô tìm; gõ mã PO trên trang PO đó vẫn thấy đủ dòng.
- **Nhật ký xử lý** (v0.188, "thêm công cụ filter và tìm kiếm nội dung cần tìm"): trang PO (khung phải + tab Nhật ký & trao đổi) có ô tìm không dấu, lọc nhóm chọn nhiều,
  lọc người chọn nhiều, khoảng ngày, số "x / y" và Xoá lọc.
- **Cột Kho** (v0.187, "các giao diện table bổ sung thêm cột kho sau tên LK"): mọi bảng có linh kiện có cột Kho ngay sau Tên LK (lọc / Excel như cột khác).
  Bảng trong thẻ không được tràn khỏi thẻ — rộng thì cuộn ngang trong thẻ, màn hẹp thì thẻ xếp dọc.
- **Excel Đơn PO** (v0.184): luôn có cột Mã EO, Mã PO (3TDO), Kho, ID CRM, ID đặt hàng, Ghi chú, Ngày tạo, Ngày ban hành, Ngày DK sớm nhất, Ngày về gần nhất (AMIS),
  kể cả khi cột đang ẩn trên bảng.
- **AMIS** (v0.182): 3 tab — Nhập & đối chiếu (các bước 1-2-3), Chứng từ chưa khớp (Hủy CT có lý do), Lô đã nhập (Hủy lô có lý do).

- **Lỗi theo PO** (v0.138, Giám đốc 27/11/2026 "1s phải biết ngay mắc lỗi gì… lỗi đối tác / nội bộ… lọc theo mã lỗi… đơn giản hoá"): 1 màn duy nhất,
  mỗi PO 1 dòng: giai đoạn · thiếu · đáp ứng (về / đặt) · số lần lỗi đối tác · nội bộ · lỗi gì (mã × lần) · ai lỗi (× lần) · cần GT / vi phạm. 4 cách xem
  (PO / linh kiện / mã lỗi / ai lỗi), lọc chọn nhiều, xuất Excel từng cách xem. Giao diện theo chuẩn "kiểu Apple".
  Bấm 1 PO → popup luồng ngang G1–G8 + ô số + linh kiện + "▾ Xem chi tiết" nhật ký + giải trình (v0.139). Điện thoại: thẻ + bottom-sheet.
- **Menu 3 cấp** (v0.129): menu gốc xổ / thu; menu phụ cấp 1 = nhóm / cách xem; cấp 2 = giai đoạn PO (G1…G8, Đủ hàng, Từ chối, Hủy — chỉ giai đoạn có PO),
  giai đoạn LK, mã CEO, tab Điều hành, bước / loại lỗi vi phạm. Bấm menu phụ hoặc cấp 2 → danh sách tự lọc theo lựa chọn đó; bấm lại cấp 2 đang chọn = bỏ lọc.
  Menu phụ Đơn PO có số PO cạnh tên (đỏ = việc cần làm).
- **Nguyên tắc màn danh sách**: bảng là phần chính; trên bảng chỉ 1 thanh thao tác gọn; lọc chi tiết nằm trên tiêu đề cột (kiểu Excel).


| Màn | Yêu cầu chính |
|---|---|
| Tổng quan (`/`) | Việc cần xử lý của bạn, Bảng điều khiển quản lý, xu hướng EO (v0.133: Điều hành là menu phụ riêng). Bảng điều khiển quản lý (tỷ lệ đáp ứng tuần / tháng, tồn đọng theo 8 mốc), "Việc cần xử lý" theo vai trò, tra nhanh mã LK |
| Điều hành (`/dieu-hanh`, cấp 2 = Kết luận & sức khoẻ + 7 bảng; v0.134 chọn bảng thì chỉ hiện thanh Phạm vi + bảng) | Cho lãnh đạo: nhìn 3–5 giây biết tồn ở đâu, ai giữ, đã làm gì, vì sao còn tồn. Kết luận nhanh (câu tự sinh, bấm được) · ô sức khoẻ (đỏ / vàng / quá DK / chưa DK / im lặng / không thúc NCC / lỗi chờ GT / cấp CEO / duyệt treo) · luồng giai đoạn ngang G1→G8 · tab Điểm nóng, Theo PO (mỗi PO 1 dòng: mức nặng nhất, số dòng đỏ / quá DK / cấp CEO / lỗi chờ GT, tồn, không thúc NCC, hoạt động cuối; bấm = popup PO, bấm số = Điểm nóng của PO đó), Theo người (độ quyết liệt 7 ngày, tỷ lệ giải trình, nút Nhắc), Theo NCC, Nguyên nhân & xu hướng (độ phủ giải trình; khối **Trách nhiệm chậm trễ theo bên**: nội bộ — lên PO / duyệt / gửi mail / nhập kho, nhà cung cấp — từ khi gửi mail đến khi hàng về, và không giải trình đúng hạn tính riêng — v0.121), Duyệt đang treo. Lọc phạm vi người / NCC / kho. Chi tiết `../QUAN_TRI_DIEU_HANH.md` |
| Bảng trách nhiệm (Tổng quan cho lãnh đạo + tab mặc định Điều hành, v0.122) | Hàng: Lỗi nhà cung cấp (từng NCC) / Lỗi nội bộ (từng khâu: lập, thẩm định, duyệt, chưa gửi đơn NCC) / PO chờ duyệt / Tổng. Cột: PO, đơn đặt, SL tồn, %, tồn > 7 / 14 / 21 / 30 ngày, tồn lâu nhất, quá / chưa có ngày DK, không thúc NCC 7 ngày, cấp CEO, ca lỗi NCC / nội bộ, % đã giải trình, chưa / không giải trình, ai giữ nhiều nhất. Bấm số → danh sách chi tiết; Excel |
| PO tồn CEO (`/ca-ceo`, tên cũ Ca tồn CEO) | Menu Đơn PO › PO tồn CEO, cấp 2 = mã 201 / 202 / 203. v0.131: bảng là chính — 1 thanh (Đang theo dõi / Đã xong · mã CEO · Rất hot / Giảm hot / Không thúc NCC · tìm · Excel): dòng đang mở cấp CEO, mã ER.MH-201/202/203 + diễn giải, tồn, ngày DK (lùi), lỗi chờ, thúc NCC, NCC trả lời, giải trình, im lặng; ô lọc theo mã; Excel |
| Việc của tôi (`/viec-cua-toi`) | Menu đầu tiên. Nhân viên nhìn 1 lần biết phải làm gì: 4 mục (nhập ngày dự kiến · push NCC thứ 2/4 · quá ngày DK nhập ngày mới · giải trình lỗi), mỗi dòng có hạn "Còn / Trễ … giờ làm việc" cột Hạn · PO · Linh kiện · Kho · Nhà cung cấp · Ngày dự kiến · SL đặt · Còn thiếu (v0.106 thêm Kho; v0.107 thêm Ngày dự kiến, SL đặt + nút Xuất Excel từng mục) và 1 nút làm ngay (mở form nhập ngày, soạn mail Gmail có sẵn CC + mã, ghi nhận gọi/Zalo, giải trình). Quản lý xem "Toàn bộ". |
| Đơn PO (`/eo`) | Cột "Lỗi đối tác / nội bộ" (v0.129): số lỗi mỗi bên + số chưa xử lý, lọc / sắp xếp; nhóm "Lỗi đối tác / Lỗi nội bộ (chưa xử lý)". Cột "Vi phạm": trạng thái vi phạm của PO (Cấp CEO / Chờ giải trình / Đã xử lý / Không vi phạm) + số vi phạm, lọc + sắp xếp; chip "PO cấp CEO". Danh sách EO có chip số đếm (mặc định "Còn tồn"; thêm "PO có dòng ĐỎ", "PO im lặng ≥ 7 ngày", "PO có lỗi chờ GT"); cột Tiến trình (luồng ngang các giai đoạn, thay nhãn trạng thái) · Cảnh báo · Tồn · % về · Lỗi chờ GT · Thúc NCC · Hoạt động cuối đặt sát mã PO; lọc cột kiểu Excel, duyệt / từ chối / yêu cầu cập nhật ngay trên dòng; chi tiết EO là popup. Nút **📤 App Nhiệm vụ (n)** (v0.116): xem số PO đang chờ duyệt / số người, lần gửi cuối, bấm "Đẩy ngay" đưa toàn bộ việc chờ duyệt lên App Nhiệm vụ eOffice — mỗi người duyệt thấy PO chờ mình kèm link mở đúng PO; hệ thống cũng tự gửi khi PO đổi và mỗi giờ |
| Đơn PO › Theo LK (`/don-hang`, tên cũ LK đặt) | Mỗi dòng = 1 dòng linh kiện; mặc định nhóm "Còn chờ hàng"; xem theo dòng / theo PO / theo mã LK; nhóm nhanh (Cần xử lý, Trễ hạn chưa có ngày DK, Quá DK, Lỗi chờ giải trình, Cấp CEO, Thiếu ngày NM cam kết, Thiếu ngày dự kiến, Chưa về hàng nào, Về thiếu…); nhập ngày NM / dự kiến, giải trình chung, push đối tác (nút "Tạo mail nhắc" tạm tắt từ v0.088 — người dùng tự gửi mail, CC hộp theo dõi), ngày KRF từ mail, kế hoạch hàng về Excel, kế hoạch tuần KRF; tab Báo cáo |
| Vi phạm | v0.129: bảng là chính — 1 thanh (Của tôi / Toàn bộ · nhóm trạng thái + cảnh báo có số · cách xem · tìm · Excel · chú giải), lọc mã lỗi / mức độ / bên chịu / người / kho / đối tác / ngày trên tiêu đề cột; cột Bên chịu. Lỗi theo mức độ CEO / CAO / TB / THẤP, "Của tôi / Toàn bộ", xem theo lỗi / PO / người; giải trình (từng lỗi, cả PO, nhiều lỗi cùng loại), nhắc nhở. Mở app còn lỗi chờ mình giải trình → popup nhắc (v0.105); thông báo đẩy khi có lỗi mới / còn ≤ 6 giờ làm việc là hết hạn giải trình (thiết bị phải bật đẩy) |
| Báo cáo đặt LK › Đáp ứng theo đối tác, Tiến độ về hàng (v0.218) | Chọn tuần / tháng / quý (nhiều kỳ) hoặc khoảng ngày, lọc đối tác, kho; tỷ lệ đáp ứng từng đối tác, so sánh kỳ, dòng còn thiếu, hàng chưa lên kế hoạch theo người đặt; Excel |
| Nhập AMIS | Tự đồng bộ phiếu nhập từ hệ thống kho 30 phút / lần đến khi có dữ liệu trong ngày + nút Đồng bộ ngay (v0.213), hoặc import file (thêm / đồng bộ lại kỳ có xem trước), hủy / khôi phục dòng, tab chứng từ chưa khớp EO |
| Cài đặt | Danh mục (đối tác, lý do phát sinh…), người dùng & vai trò, cấu hình hạn giai đoạn, đồng bộ PO sang DVBH, ETX nhân sự |

- **Popup xem nhanh 95% màn hình** (mọi lớp, v0.131): EO, đơn hàng (1 dòng LK), mã linh kiện — mở chồng nhau, Esc đóng popup trên cùng; thao tác trong popup dùng chung
  code với trang. Bố cục 2 khu: **Theo dõi chính** (trái: luồng tiến trình 8 giai đoạn 1 dòng + tab + bảng) và **Tiến độ · lịch sử** (phải: số liệu, cảnh báo, chờ duyệt,
  nhật ký — thu gọn được). Không có tab lặp lại nội dung nhật ký (PO: Linh kiện · Hàng về MISA · Lỗi & giải trình · Tài liệu).
  **v0.168** — cột Lọc popup PO có nhóm **Cần quan tâm**: nút lọc nhanh tự dựng theo tình hình PO (Đơn chờ duyệt, Dòng thêm chờ duyệt, Lỗi chờ giải trình,
  Quá ngày DK chưa có MISA, Chưa có kế hoạch, từng bước đang có dòng dừng + số trễ), chỉ hiện nút có số, chọn nhiều = gộp.
  **v0.167** — khung xổ kế hoạch gọn (1 dòng tiêu đề, bấm dòng đợt để sửa), thêm đợt ở menu ⋯ của dòng LK; luồng quy trình thu gọn cao ~1/2.
  **v0.166** — tiêu đề popup đơn đặt: "Đặt LK: <mã LK> của PO <mã PO>"; popup PO: "Đơn PO: <mã PO>" (mã PO tô đậm).
  **v0.165** — bỏ tab "Kế hoạch & hàng về": kế hoạch xem ở **nút ▾ cạnh ⋯** từng dòng tab Linh kiện (các đợt: ngày NM, ngày DK, SL, kết quả so MISA "đã về x/y · thiếu z",
  trạng thái MISA — khớp đủ / về một phần / quá ngày chưa thấy phiếu MISA / chưa tới ngày / đã hủy, phiếu MISA, ghi chú, ngày tạo, ngày sửa / hủy + người); tab **Hàng về MISA**
  = mọi phiếu MISA liên quan PO, hiện sẵn phiếu có vấn đề, ẩn phiếu khớp chuẩn (nút "Xem thêm"), lọc / sắp xếp kiểu Excel từng cột, tìm chung, tải Excel.
  Đơn hàng (v0.149): KHÔNG tab — kế hoạch hàng về + phiếu nhập luôn thấy; bảng "Danh sách vi phạm" (cột: giai đoạn lỗi, loại lỗi, số lần lỗi, người vi phạm, ngày ghi nhận,
  ngày giải trình, trạng thái giải trình, chốt vi phạm, thông tin giải trình; gộp lỗi giống nhau 1 dòng; không lỗi thì không hiện); khu phụ "Nhật ký xử lý" gọn như popup PO.
  Bảng trong popup đơn hàng (v0.150): vừa khung (cột theo %), chữ dài cắt "…" (rê chuột xem đủ), không kéo ngang; tối đa 10 dòng/trang, thanh phân trang ghim đáy.
  Từ v0.151 áp cho mọi bảng trong popup PO (Linh kiện, Kế hoạch & hàng về, Lỗi & giải trình) và popup mã LK (4 tab — dùng bảng chung có lọc / sắp xếp kiểu Excel).
- **Thao tác trên popup đơn hàng phải đủ như menu ⋯ của dòng ở popup PO** (v0.138): Ngày NM / dự kiến / hàng về · Đã nhắc đối tác · Kết thúc sớm ·
  **✎ Sửa đơn ▾** (Sửa SL đặt / ghi chú / ID CRM · Sửa mã LK / kho / đối tác · Thay mã linh kiện tương đương) · Hủy đơn · Giải trình ·
  Duyệt dòng / Từ chối dòng (dòng thêm sau ban hành đang chờ, chỉ người duyệt mua / Admin). Mỗi nút chỉ hiện khi có quyền (khớp backend).
- **ID case / ID đặt hàng luôn nhìn thấy** (v0.108): mở 1 đơn phải biết đơn đặt cho ca / đơn nào — popup EO có 2 cột riêng "ID case", "ID đặt hàng"
  (không cắt chữ, lọc được, tách khỏi Ghi chú); popup đơn hàng ghi "ID case … · ID đặt hàng …" ngay đầu dòng thông tin; popup mã LK có cột "ID case · ID đặt hàng".
- **Trả kết quả cho app linh kiện** (v0.108): app linh kiện hỏi theo mã đơn / ticket / case → thấy PO nào, đã về bao nhiêu, ngày dự kiến (API đọc `theo-id`).
- Đường dẫn cũ (`/theo-doi`, `/so-don-hang`, `/approvals`, `/reports/*`…) tự chuyển sang màn mới, giữ bộ lọc.

## 4. Quy tắc nhập liệu

- Ngày hàng về thực tế KHÔNG nhập tay (chỉ từ AMIS); import Excel kế hoạch chặn cả file nếu có cột mang nghĩa thực tế.
- Tổng SL kế hoạch ≤ SL đặt; giảm SL đặt thì tự cắt đợt xa nhất (có log).
- Import ngày dự kiến bằng Excel 4 cột (v0.217, TDH-067, BRD `thiet-ke/import-ngay-dk.html`): Mã PO, Mã linh kiện, Kho, Ngày dự kiến; tải file lên báo ngay từng dòng đạt / cảnh báo / lỗi / bỏ qua, người dùng tick dòng muốn import;
  tải được file mẫu và file dòng lỗi. Ngày dự kiến tách riêng kế hoạch tuần. Ngày hệ thống tự lấy theo kế hoạch tuần phải có nhãn "Tạm theo tuần N" (chủ hệ thống 26/12/2026
  "cần ghi rõ để người đọc biết ngày dự kiến đó là hệ thống tự xác định theo kế hoạch tuần chứ chưa có ngày dự kiến thực tế").
- Danh sách LK đã đặt (v0.216, chủ hệ thống 25/12/2026 "muốn kiểm tra tháng 11 đã đặt những linh kiện nào, cho kho nào, số lượng bao nhiêu"): menu Đơn PO › LK đã đặt; lọc tháng chọn nhiều, khoảng ngày,
  kho, đối tác, tình trạng; xem từng dòng hoặc gộp theo mã + kho; dòng tổng, phân trang, lưu bộ lọc, chọn cột, tải Excel như các danh sách khác.
- PO bị từ chối duyệt: người lập / KH cung ứng / Admin hủy được ngay, bắt buộc lý do, không cần phiếu (v0.215).
- Hủy dòng, kết thúc sớm, hủy dữ liệu AMIS, từ chối dòng thêm sau ban hành: bắt buộc lý do. Người duyệt chậm (thẩm định / duyệt mua / dòng sau BH quá 8 giờ làm việc) bị ghi lỗi R5 và tự giải trình (v0.125). Giải trình: bắt buộc chọn **Do ai** (gợi ý theo giai đoạn — chờ ngày DK / quá ngày DK = nhà cung cấp, không thúc NCC = nội bộ) + lỗi gì + nội dung; ảnh / thư bằng chứng tuỳ chọn (v0.121).
- Đính kèm: Excel / ảnh / PDF / Word ≤ 20MB; xoá là xoá mềm.

- **Phân quyền thẩm định / duyệt theo loại hình PO (v0.201, chủ hệ thống 07/12/2026)**: hệ thống khoá cứng bảng phân quyền (D2–D3, D101–103, D401, D402, D501–502, D6, D7, XXX/C;
  KTT = Kế toán trưởng). Người tạo chọn sai → KHÔNG chặn, PO hiện cảnh báo "có thể sai phân quyền" cho mọi người xem PO. Cảnh báo màu ĐỎ (nguy hiểm); bấm tạo / gửi phải xác nhận lần 2 bằng tick "chắc chắn không sai phân quyền" (v0.202). D402 phải ghi mã phê duyệt D401 tham chiếu.
  Chi tiết bảng: `TONG_HOP_LOGIC.md` mục 3a.

## 5. Yêu cầu chung / phi chức năng

- **Giao diện kiểu Apple** (v0.140, chủ hệ thống 27/11/2026 "chuyển đổi toàn bộ giao diện app sang skill apple đang lưu"): toàn app theo skill `giao-dien-apple` —
  nền `#f5f5f7`, thẻ trắng không viền + bóng mềm bo 20, nút viên thuốc (nút chính xanh `#0071e3`), ô nhập nền xám không viền, segmented iOS / tab viên thuốc,
  menu bên + thanh trên + tiêu đề popup kính mờ, màu có nghĩa (xanh lá xong · cam đang xử lý / đang lọc · đỏ lỗi · tím giải trình), font hệ thống (không tải font web),
  điện thoại: Modal thành bottom-sheet. Chỉ đổi vẻ ngoài — luật bảng Excel, lọc chọn nhiều, luồng ngang + Xem chi tiết giữ nguyên.

- Mọi bộ lọc theo danh sách giá trị cho tick chọn nhiều (checkbox, tìm không dấu, chọn tất cả / bỏ chọn); nhiều giá trị cùng bộ lọc = HOẶC,
  nhóm nhanh chọn nhiều = hợp các nhóm. Ô chế độ / bộ lọc 2 giá trị đối lập giữ chọn 1.
- Bảng kiểu Excel (lọc + sắp xếp trên tiêu đề, nhãn "đang lọc n cột · x / y dòng"; cột ngày / số có thêm "Chưa có ngày (ô trống) / Đã có ngày"), thanh thao tác 1 dòng, bộ lọc ít dùng giấu sau "Bộ lọc khác".
- Bảng có phân trang: ô chọn **số dòng / trang** (4 · 8 · 16 · 32 · 64 · 128, cạnh nút chuyển trang; v0.117). LK đặt mặc định 8 dòng, nhớ lựa chọn trên máy,
  thanh cuộn ngang hiện cả ở TRÊN đầu bảng (không phải cuộn xuống cuối mới kéo ngang được). Xem theo nhóm: nhóm không bị cắt giữa 2 trang.
- Mọi nhãn số lượng có giải thích (nút "?" và tooltip thuật ngữ chung).
- Chống bấm đúp / duyệt đồng thời ở luồng duyệt (không cấp 2 mã 3TDO).
- Mọi thời gian theo giờ Việt Nam. Mọi SLA / hạn (R1, R4, giai đoạn, hạn giải trình, mức độ vi phạm) tính theo GIỜ LÀM VIỆC: T2–T6 8:00–12:00 + 13:00–17:00 (8h) · T7 8:00–12:00 (4h) · CN nghỉ;
  quy đổi 24h = 8h làm việc. Chỉ áp dụng từ 19/11/2026 — lỗi ghi trước giữ hạn cũ. Chỉ số hoạt động (im lặng, thúc NCC 7 ngày) vẫn theo ngày lịch.
- Số trên Tổng quan phải khớp danh sách khi bấm vào.
- Bộ lọc cá nhân lưu trên máy người dùng (Đơn PO: ★ Đã lưu, đặt 1 bộ làm mặc định khi mở).
- Hướng dẫn sử dụng HTML theo vai trò ở `/huong-dan/` (nút 📘 Hướng dẫn), có ảnh minh hoạ thao tác — ảnh chụp từ giao diện mới bằng dữ liệu mẫu (không lộ dữ liệu thật),
  có mục "Giao diện mới" (5W1H + bảng chỗ cũ → chỗ mới) (v0.183).
- **Điện thoại** (v0.183): mọi màn không tràn ngang; bảng thành thẻ có tick chọn; thanh việc chỉ hiện nút chính, nút khác ở ⋯; tấm trượt từ dưới lên; ô lọc cột đóng bằng Esc / nền mờ.
- Thẻ mời bật / bật lại thông báo đẩy nằm trên thanh việc (không che nút), ẩn khi đang gõ ô tìm.
- Đơn PO có cột Đối tác (1 tên / "Nhiều đối tác") và nút Giải trình hàng loạt cho các PO đang lọc (tick vi phạm cùng loại → giải trình chung).
- R1 chưa có ngày dự kiến được ghi lại mỗi thứ 3 / thứ 6 tới khi có ngày dự kiến. Tên giai đoạn: G5 "Chờ ngày DK", G6 "Chờ giao hàng".
- Ca CEO chia 3 mức độ hot (rất hot / giảm hot / đã xong, gồm cả ca đã về đủ) có màu, số đếm, lọc; API đọc trả kèm mức.
- Ca CEO gộp theo PO + mã CEO (1 ca dù nhiều dòng), bảng nhóm theo ca (tiêu đề ca: mức, mã, PO, NCC, người đặt, số dòng, tồn, lỗi chờ, thúc NCC); ca đã xong ở tab riêng.
- Hiệu năng: mở lại app hiện ngay dữ liệu lần trước (cache trình duyệt), tự cập nhật nền; mã tải theo màn; có nút Tải lại dữ liệu thủ công.
- Số lỗi / vi phạm luôn đếm theo **vi phạm gộp** (cùng lỗi, cùng PO, cùng kỳ), kèm số dòng bị ảnh hưởng; giải trình 1 lần cho cả vi phạm.
- Bảng mã lỗi (`/ma-loi`): mỗi mã có tên, diễn giải lỗi gì, yêu cầu giải trình, khi nào tự giải trình, số lượng đang đếm.
- Lỗi đang chờ không cần giải trình nữa khi đã khắc phục sau đó hoặc quá hạn giải trình 56 giờ làm việc → hệ thống tự giải trình (vẫn tính vi phạm, tách khỏi "đã giải trình").
- Lỗi phân biệt rõ **Cần giải trình** (còn hạn **16 giờ làm việc**, hiện hạn + số giờ còn lại) với **Vi phạm** (hết hạn không giải trình); mỗi lỗi có "Vì sao có lỗi" + "Kết luận".
  Chỉ vi phạm mới được đếm là vi phạm (màn Vi phạm, Đơn PO, Điều hành); giải trình / khắc phục trong hạn không tính vi phạm.
  Cảnh báo cấp CEO tự tính theo số liệu, không có hạn giải trình. Lịch sử theo dõi của đơn hàng: mỗi mục 1 dòng (thông tin chính), bấm để mở chi tiết, nút "Xem chi tiết" mở tất cả,
  dòng thời gian Hoạt động lọc theo loại (chọn nhiều), 8 nhóm mới nhất + "Xem thêm"; các mục giống nhau liền nhau (1 lần giải trình chung, 1 lần hệ thống tự đóng nhiều lỗi…)
  gộp 1 dòng "×n", bấm xem từng lần, có nút "Hiện từng mục".
- Cảnh báo cấp CEO ở popup PO = 1 dòng tóm tắt theo 3 tiêu chí (số dòng + mức nặng nhất: xa nhất bao nhiêu ngày, lùi nhiều nhất bao nhiêu lần, nhiều nhất bao nhiêu lỗi),
  không liệt kê lý do từng dòng; chi tiết từng dòng ở tab "Mã lỗi & giải trình".
- Vi phạm hệ thống chốt trước thời điểm đào tạo 20/11/2026 không tính ("Bỏ qua · lỗi cũ", v0.128).
- Lỗi có mốc trước 01/11/2026 không tính vi phạm ("Bỏ qua · lỗi cũ") — nhưng đơn còn tồn vẫn tiếp tục theo dõi và nhắc giải trình (dòng quá ngày DK từ trước 01/11
  được ghi 1 lỗi mới từ 24/11/2026).
- "Chờ NCC báo ngày": ghi nhận NCC chưa có ngày + hẹn hỏi lại (≤ 7 ngày) → không bị ghi lỗi lặp tới ngày hẹn, dòng nằm ở mục riêng của Việc của tôi (nút "⏳ NCC chưa có ngày").
- Form giải trình: bắt buộc chọn "Ai chịu" (không mặc định); gợi ý "Đối tác / NCC" khi NCC trả lời không kèm ngày; thư với NCC đã lưu thay được ảnh bằng chứng.
- Việc của tôi, mục Giải trình: nhóm theo PO / mã linh kiện / từng dòng, tick nhiều dòng hoặc cả nhóm → giải trình chung 1 lần.
- Dùng thư với NCC thay ảnh bằng chứng: hệ thống kiểm tra mỗi dòng có thư / ghi nhận liên hệ đã lưu, thiếu thì báo phải thêm ảnh.
- Sau đăng nhập, mời bật thông báo đẩy trên thiết bị (hướng dẫn mở chặn nếu trình duyệt đang chặn).
- Popup PO và popup đơn hàng: 1 ô tìm CHUNG ở cuối thanh tab (không dấu, nút × xoá), dùng cho mọi tab tìm được (linh kiện, kế hoạch & hàng về, quy trình duyệt,
  tài liệu, mail & push, mã lỗi & giải trình, chi tiết giai đoạn, trao đổi NCC); giữ chữ khi đổi tab; bảng trong tab không còn ô tìm riêng.
- Bảng linh kiện trong popup PO cuộn trong khung: tiêu đề cột luôn ở trên, thanh kéo dọc + ngang luôn thấy, thêm thanh kéo ngang ở trên đầu bảng.
- Mọi lỗi / cảnh báo hiển thị mã ER.MH và bước; mỗi đơn hàng / PO có tab "Mã lỗi & giải trình"; Vi phạm có cách xem "Theo mã lỗi" → chi tiết.
- Popup đơn hàng: trao đổi NCC (3T thúc / NCC trả lời / cập nhật ngày DK) nằm ở khu "Tiến độ · lịch sử" (v0.131 bỏ tab riêng). Trạng thái luôn ghi kèm bước.
- **Nhận đơn hàng từ hệ ngoài (v0.206)**: eOffice / hệ khác gọi API có khoá để tạo PO mới hoặc thêm đơn vào PO có sẵn; đơn "mới tạo" vào Nháp, đơn "đã duyệt" ban hành luôn (cấp 3TDO); gửi lại cùng mã đơn không tạo trùng.
- API đọc có khoá cho hệ khác: ca tồn CEO, tổng hợp lỗi theo mã, chi tiết lỗi + giải trình, bảng mã.
- Thông tin quản trị đọc được trong 3–5 giây: mọi màu cảnh báo có lý do bằng chữ; mọi tỷ lệ nguyên nhân hiện kèm độ phủ giải trình.
