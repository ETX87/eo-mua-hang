# Nhật ký làm việc — App EO mua hàng

> Mỗi đợt làm việc 1 mục, **mới nhất ở trên**: ngày, phiên bản, yêu cầu, đã làm gì, kiểm thử gì, việc còn dở. Chỉ ghi thêm, không xoá mục cũ.
> Không ghi tài khoản, mật khẩu, khoá hay mô tả lỗ hổng bảo mật vào file này (repo có thể công khai).


## 26/12/2026 — TDH-063 · 3TNV-2601357 · v0.218: phần 5, 6 / 6 — báo cáo Tiến độ về hàng, đối chiếu toàn bộ

- Đã làm: "Tiến độ tuần (KH KRF)" đổi thành **Tiến độ về hàng**: chọn Tuần / Tháng (mặc định 10 tuần gần nhất), thêm cột Chưa lên KH, tỷ lệ trừ dần theo đợt hẹn như báo cáo đối tác nên không quá 100%.
  Số các tuần cũ vì vậy khác trước. Bảng từng dòng cũ vẫn mở được ở cuối trang, ghi rõ là cách tính cũ.
- Đối chiếu trên dữ liệu thật (chỉ đọc, bản chép đã xóa): khớp số gửi App Mục tiêu ở 18 cặp đối tác × khoảng ngày; tháng 12 = đúng 4 tuần cộng lại ở cả hai báo cáo; thêm phiếu về muộn thì tỷ lệ tuần cũ không đổi,
  "Về đến nay" tăng đúng số đó; cộng các kho = tổng; Excel 3 bảng đủ cột, đúng số. Màn 1440 / 1280 / 1024 / 375px không tràn. Typecheck, build, gói Worker đúng cú pháp.
- 5W1H: **Who** mọi vai đang xem được Báo cáo đặt LK · **When** họp tuần, họp tháng, trước khi làm việc với đối tác · **Where** Tổng quan › Báo cáo đặt LK · **What** tỷ lệ đáp ứng từng đối tác, so sánh kỳ, dòng còn thiếu,
- **Đã lên bản thật** 26/12/2026 12:34 · v0.218 · version 7823e519 · commit 7d7cf63. Kiểm lại: bản thật trả v0.218, API mới có kiểm đăng nhập. Chưa bấm thử trên bản thật vì cần đăng nhập. Xong cả 6 phần của TDH-063.
  hàng chưa lên kế hoạch · **Why** số chung cũ không tách đối tác và có thể vượt 100% · **How** chọn kỳ trên thanh trên, bấm đối tác hoặc ô số để ra danh sách dòng, ↓ Excel.

## 26/12/2026 — TDH-063 · 3TNV-2601357: phần 3, 4 / 6 — màn Đáp ứng theo đối tác (chưa lên bản thật)

- Đã làm: Tổng quan › Báo cáo đặt LK › Đáp ứng theo đối tác. Chọn Tuần / Tháng / Quý (nhiều kỳ) hoặc Khoảng ngày trên thanh trên, lọc đối tác và kho ở ≡ Bộ lọc, lựa chọn nằm trên đường link.
  5 thẻ số, biểu đồ có số, bảng đối tác, bảng so sánh các kỳ (từ 2 kỳ), khối chưa lên kế hoạch theo người đặt. Bấm đối tác / ô kỳ → dòng còn thiếu; bấm số chưa lên KH hoặc người đặt → danh sách dòng; mã có nút sao chép; mọi bảng có Excel.
- So với BRD: tỷ lệ làm tròn xuống 1 số lẻ, để 79,96% không hiện thành 80,0% mà vẫn đỏ. Bộ lọc đối tác, kho nằm trong ≡ Bộ lọc vì thanh trên không đủ chỗ.
- Kiểm thử bằng bản chép dữ liệu thật ở máy: số trên màn, trong tấm và dòng Cộng khớp API; ngày ngược báo lỗi tại ô; 1440 / 1280 / 1024 / 375px không tràn. Typecheck.
- Còn dở: phần 5, 6.

## 26/12/2026 — TDH-063 · 3TNV-2601357: phần 2 / 6 — hàng chưa lên kế hoạch (chưa lên bản thật)

- Yêu cầu (nguyên văn): "Làm hết các phần".
- Đã làm: API đáp ứng trả thêm SL và số dòng chưa lên kế hoạch theo đối tác, theo kỳ (xếp vào ngày ban hành PO, dòng thêm sau ban hành theo ngày duyệt), khối theo người đặt (quá 7 ngày, đã hỏi đối tác, chưa làm)
  và danh sách dòng. Dòng thêm sau ban hành còn chờ duyệt chưa tính, vì người đặt chưa được đặt.
- Đối chiếu trên dữ liệu thật (chỉ đọc): khớp phép tính viết riêng từng dòng; cộng đối tác = cộng tuần = tháng = danh sách dòng; lên kế hoạch cho 1 dòng thì giảm đúng SL, tỷ lệ kỳ cũ không đổi.
- Còn dở: phần 3 – 6.

## 26/12/2026 — TDH-063 · 3TNV-2601357: phần 1 / 6 — tính tỷ lệ đáp ứng theo đối tác (chưa lên bản thật)

- Yêu cầu (nguyên văn): "tiếp tục việc đang dở". Đã duyệt, không cần mã MAY (chủ hệ thống 26/12).
- Đã làm: API `GET /api/reports/dap-ung-doi-tac` tính theo tuần, tháng, quý (cộng từ các tuần) hoặc khoảng ngày; chọn nhiều kỳ, lọc đối tác và kho; trả số từng đối tác, từng kỳ, dòng Tổng, danh sách đợt còn thiếu,
  danh sách kỳ để chọn. Chưa có màn hình (phần 3).
- Đối chiếu trên dữ liệu thật (chỉ đọc, đã xóa bản chép): 77 ô đối tác × tuần của 37 tuần khớp phép tính viết riêng; 9 tháng, 3 quý bằng đúng tổng các tuần; tổng các đối tác = dòng Tổng; tổng dòng còn thiếu khớp;
  không ô nào quá 100%; khớp số gửi App Mục tiêu ở 4 khoảng ngày và 1 tuần; tuần 27/12 – 02/01 thuộc tháng 1/2027. Tham số sai báo lỗi 400.
- Lỗi gặp khi thử: đặt API trong `reports.ts` làm Worker không khởi động được dù typecheck đạt (import vòng). Đã tách ra `routes/dapUng.ts`, gói mã kiểm lại đúng cú pháp.
- Còn dở: phần 2 – 6.

## 26/12/2026 — TDH-063 · 3TNV-2601357: báo cáo đáp ứng theo đối tác — chia phần (chưa sửa code)

- Mã liên kết: `TDH-063` · `3TNV-2601357` (trên Mây "Đang làm", hạn 31/12). Đã duyệt, không cần mã MAY (chủ hệ thống 26/12).
- Làm theo BRD bản 6, chia 6 phần, mỗi phần 1 commit. Nên làm sau phần 1 của TDH-067 vì dùng chung quy tắc ngày dự kiến / kế hoạch tuần:
  1. Backend: tính đáp ứng theo đối tác, theo tuần; tháng, quý cộng từ các tuần.
  2. Backend: hàng chưa lên kế hoạch, theo đối tác và theo nhân viên.
  3. Giao diện: chọn kỳ, thẻ số, biểu đồ, bảng đối tác.
  4. Giao diện: so sánh nhiều kỳ, danh sách dòng còn thiếu, khối chưa lên kế hoạch.
  5. Báo cáo Tiến độ tuần đổi thành Tiến độ về hàng: chọn tuần / tháng, cột Chưa lên KH, cách tính mới.
  6. Tính tay đối chiếu, khớp số gửi App Mục tiêu; thử toàn bộ rồi đưa lên bản thật.

## 26/12/2026 — TDH-067 · 3TNV-2601359 · v0.217: phần 6 / 6 — thử toàn bộ, đối chiếu, đưa lên bản thật

- Yêu cầu (nguyên văn): "Do step 6, then stop: Thử toàn bộ, đối chiếu báo cáo và số gửi DVBH, linh kiện, Mục tiêu, đưa v0.217 lên bản thật".
- Đối chiếu v0.216 và v0.217 trên cùng bản chép dữ liệu thật: 10.270 dòng đơn, 50 báo cáo / danh sách / số trả App linh kiện và App Mục tiêu, 10.270 dòng gửi DVBH giống hệt nhau (chỉ khác giờ gọi).
  Số gửi DVBH hứng bằng máy chủ giả ở máy, không gửi ra ngoài.
- Thử dòng có cả hai loại: ngày từ mail KRF chỉ sửa ngày dự kiến, để nguyên kế hoạch tuần; dòng chỉ có kế hoạch tuần vẫn phải sửa tay như trước; lỗi quá ngày không tự đóng nhờ kế hoạch tuần về sau, chỉ đóng khi có ngày dự kiến mới;
  DVBH nhận 1 loại kế hoạch mỗi dòng. Hộp nhập hàng loạt, thêm / sửa đợt tính đúng từng loại, chặn vượt SL đặt; kéo thả file được.
- 5W1H: **Who** Admin, KH cung ứng, Kho, Theo dõi tiến độ, nhân viên đặt hàng, người lập PO (PO của mình) · **When** đối tác báo ngày cho nhiều mã, hoặc nhiều dòng thiếu / quá ngày · **Where** Đơn PO › PO tồn, LK tồn › "⇪ Import ngày DK (Excel)" ·
  **What** cập nhật ngày dự kiến cho nhiều dòng bằng file 4 cột; ngày hệ thống tự lấy theo tuần có nhãn "Tạm theo tuần N" · **Why** trước đây nhập từng dòng, file phải có số lượng, 74 dòng kế hoạch tháng không ghi được ngày thực tế ·
  **How** tải file mẫu → điền ngày → tải lên → xem dòng lỗi / cảnh báo → Import → tải dòng lỗi sửa lại.
- **Đã lên bản thật** 26/12/2026 11:43 · v0.217 · Version ID 4f6270a5 · commit 2667d86. Kiểm lại: bản thật trả v0.217, 2 API mới có kiểm đăng nhập, bộ nhớ đệm đã dựng theo mã mới, 74 dòng ngày tạm, số đợt kế hoạch và số lỗi không đổi
  (4.127 đợt, 3.455 lỗi), đồng bộ DVBH không lỗi. Chưa bấm thử trên bản thật vì cần đăng nhập.
- Xong cả 6 phần của TDH-067.

## 26/12/2026 — TDH-067 · 3TNV-2601359: phần 5 / 6 — nhãn ngày tạm, ô nhập tính riêng từng loại (chưa lên bản thật)

- Yêu cầu (nguyên văn): "Do step 5, then stop: Giao diện: nhãn "Tạm theo tuần", dải đếm, cột nguồn ngày trong Excel, ô nhập tính SL theo từng loại".
- Đã làm: nhãn tím "Tạm theo tuần N" cạnh ngày dự kiến ở PO tồn, LK tồn, trang PO, tấm chi tiết dòng, Việc của tôi (thêm cột Ngày DK), Điều hành, LK đã đặt, ngày KRF từ mail; rê chuột hoặc chạm để xem giải thích.
  Dải đếm đầu bảng ở PO tồn và LK tồn, bấm để lọc hoặc mở import. Cột "Nguồn ngày dự kiến" trong mọi file Excel có ngày dự kiến.
- Ô nhập: thêm đợt, sửa đợt, nhập hàng loạt, lưu ngày ở tấm chi tiết và Kế hoạch tuần đều tính SL còn lại theo đúng loại đang nhập. Giảm SL đặt xem trước phần cắt của từng loại. Trang PO, Kế hoạch tuần xem theo mã LK
  và đối chiếu phiếu nhập không cộng đôi. Dòng đang dùng ngày tạm thì ô ngày để trống, không điền sẵn ngày tạm.
- Kiểm thử trên bản chép dữ liệu thật (đã xóa): 74 dòng có nhãn ở LK tồn và trong Excel; nhập ngày thực tế bằng 2 cách thì nhãn mất, dải đếm giảm 74 → 73 → 72; PO kế hoạch tháng vẫn 30.869 đã lên kế hoạch, không cộng đôi;
  giảm SL 100 → 80 cắt cả 2 loại về 80. Máy tính 1280px và điện thoại 375px không tràn. Typecheck, build.
- Sửa kèm: hộp "Ngày hàng về" trên điện thoại bị đẩy ô Số lượng ra ngoài màn, nay xếp 2 cột; câu nhắc trong hộp cập nhật ngay sau khi lưu ngày mới.
- Có sẵn từ trước, chưa sửa: cửa sổ rộng 1024px bị tràn ngang thanh trên ở nhiều màn (vd Lỗi PO).
- Còn dở: phần 6.

## 26/12/2026 — TDH-067 · 3TNV-2601359: phần 4 / 6 — giao diện import ngày dự kiến (chưa lên bản thật)

- Yêu cầu (nguyên văn): "Do step 4, then stop: Giao diện: nút import, tải file mẫu, cửa sổ kiểm tra, kết quả, tải dòng lỗi".
- Đã làm: nút "⇪ Import ngày DK (Excel)" ở thanh việc đáy màn PO tồn và LK tồn (tài khoản chỉ xem không thấy); import kế hoạch có số lượng chuyển vào ⋯. Tấm trượt 3 màn: chọn hoặc kéo file + tải file mẫu theo nhóm
  (chưa có ngày, ngày tạm theo tuần, đã quá ngày); bảng kiểm tra có 4 ô số bấm để lọc, tick dòng muốn import, dòng lỗi không tick được; kết quả + tải file dòng lỗi kèm lý do.
- So với BRD: file mẫu có 4 cột đầu như BRD, thêm 4 cột tham khảo bên phải (tên linh kiện, đối tác, SL chưa về, ngày đang có), import không đọc các cột này. Cột ngày để trống cho mọi dòng và định dạng chữ để Excel không đảo ngày với tháng.
- Sửa kèm: trên điện thoại các tấm trượt rộng bị hụt 24px bên phải, nay phủ hết bề ngang.
- Kiểm thử trên bản chép dữ liệu thật (đã xóa): tải file mẫu 351 dòng → điền → kiểm (53 đạt, 2 cảnh báo, 5 lỗi, 292 bỏ qua) → bỏ tick 1 → lưu 54 dòng → import lại chỉ còn dòng bỏ tick → sửa file dòng lỗi, import tiếp 3 dòng.
  File thiếu cột báo đúng tên cột. Màn 1280 / 1024 / 375px không tràn. Typecheck, build.
- Còn dở: phần 5 – 6.

## 26/12/2026 — TDH-067 · 3TNV-2601359: phần 3 / 6 — ghi ngày dự kiến các dòng đã chọn (chưa lên bản thật)

- Yêu cầu (nguyên văn): "Do step 3, then stop: Backend: import các dòng đã chọn, nhật ký từng dòng, import lại không nhân đôi".
- Đã làm: API `POST /api/plans/ngay-dk/import` kiểm lại cả file trên dữ liệu hiện tại rồi chỉ ghi dòng đã chọn và còn hợp lệ. Mỗi đợt đổi hoặc thêm có 1 dòng nhật ký: người, giờ, ngày cũ → ngày mới, tên file, số dòng trong file.
  Trả về số dòng đã lưu, thêm ngày, đổi ngày, lùi ngày và danh sách dòng không lưu kèm lý do.
- Sửa lỗi của phần 2 phát hiện khi thử: dòng đã về một phần mà chưa đủ kế hoạch, import lại sẽ thêm trùng 1 đợt (32 dòng). Nay SL thêm = SL đặt trừ tổng các đợt, nên tổng các đợt luôn bằng SL đặt.
  Cùng 1 dòng đơn ghi hai lần bằng mã đang dùng và mã gốc cũng được nhận ra.
- Kiểm thử trên bản chép dữ liệu thật (đã xóa): import 348 dòng file rồi so với sửa tay từng dòng ở bản thứ hai: 10.270 dòng giống nhau, chỉ khác giờ thao tác; số lần lùi bằng nhau; kế hoạch tuần không đổi;
  import lại không ghi gì; 6 lệnh cùng lúc chỉ ghi 1 lần; dòng bỏ tick không bị ghi; file 5.000 dòng ghi 0,2 giây. 36 ca của phần 2 vẫn đúng.
- Lưu ý: dòng có nhiều đợt cùng bị dời muộn hơn thì mỗi đợt tính 1 lần lùi, giống sửa tay (theo BRD).
- Còn dở: phần 4 – 6.

## 26/12/2026 — TDH-067 · 3TNV-2601359: phần 2 / 6 — đọc và kiểm file 4 cột (chưa ghi dữ liệu, chưa lên bản thật)

- Yêu cầu (nguyên văn): "Do step 2, then stop: Backend: đọc và kiểm file 4 cột, báo đạt / cảnh báo / lỗi / bỏ qua, chưa ghi dữ liệu".
- Đã làm: đọc file Excel / CSV theo tên cột gần giống, thiếu cột thì báo tên cột; API `POST /api/plans/ngay-dk/kiem` trả từng dòng Đạt / Cảnh báo / Lỗi / Bỏ qua kèm lý do, ngày cũ, ngày mới, SL chưa về và việc sẽ làm.
- Bổ sung ngoài BRD: năm ngoài khoảng 2020 đến 2 năm tới báo lỗi (gõ nhầm 2072); PO đã hủy và sai kho có câu báo riêng; cùng dòng lặp lại cùng ngày trong file thì bỏ qua dòng sau.
- Kiểm thử trên bản chép dữ liệu thật (chỉ đọc, đã xóa sau khi thử): 36 ca, 0 sai; 355 dòng đang chờ hàng khớp phép tính riêng về đợt đổi ngày và SL thêm; file 5.000 dòng đọc 0,3 giây, kiểm 0,4 giây;
  tài khoản kế toán bị báo không có quyền. Bước kiểm không ghi dữ liệu.
- Còn dở: phần 3 – 6. Chưa có nút trên màn hình (phần 4).

## 26/12/2026 — TDH-067 · 3TNV-2601359: phần 1 / 6 — backend tách ngày dự kiến và kế hoạch tuần (chưa lên bản thật)

- Duyệt: chủ hệ thống 26/12 "các dự án này đã được duyệt, ko cần mã MAY" (áp cho TDH-063 và TDH-067).
- Đã làm: mỗi loại kế hoạch tự so với SL đặt, không cộng chung. Ngày dự kiến lấy ngày thực tế, chưa có thì tạm lấy thứ Bảy của tuần và trả thêm `ndk_tam_tuan` để màn hình ghi nhãn.
  Báo cáo, số gửi DVBH và App Mục tiêu lấy theo tuần, không có tuần thì theo ngày. Đổi từ ngày tạm sang ngày thực tế, hoặc đổi tuần khi đã có ngày thực tế, không tính là lùi ngày.
  Giảm SL đặt / kết thúc sớm thì cắt từng loại riêng.
- Kiểm thử trên bản chép dữ liệu thật (chỉ đọc, đã xóa sau khi thử), chạy song song mã cũ và mã mới: 10.270 dòng và 8 báo cáo / số gửi đi giống hệt nhau; nhận đúng 74 dòng đang chờ hàng dùng ngày tạm.
  Dòng có cả hai loại: thêm ngày dự kiến đủ SL (mã cũ báo lỗi), thêm quá SL bị chặn, đổi ngày, đổi tuần, import thay thế từng loại, giảm SL, xóa ngày: đúng quy tắc.
- Chưa thử riêng: áp ngày từ mail KRF và tự giải trình lỗi quá ngày cho dòng có cả hai loại.
- Còn dở: phần 2 – 6. Ô nhập trên màn hình vẫn đang cộng chung hai loại khi báo "còn được lên kế hoạch", sửa ở phần 5.

## 26/12/2026 — TDH-067 · 3TNV-2601359: import ngày dự kiến — chia phần

- Mã liên kết: `TDH-067` · `3TNV-2601359` (trên Mây "Đang làm", hạn 31/12). Đã duyệt, không cần mã MAY (chủ hệ thống 26/12).
- Làm theo BRD bản 4, chia 6 phần, mỗi phần 1 commit:
  1. Backend: tách ngày dự kiến và kế hoạch tuần (kiểm số lượng riêng, ngày tạm theo tuần, không tính lùi khi đổi từ ngày tạm).
  2. Backend: đọc và kiểm file 4 cột (đạt / cảnh báo / lỗi / bỏ qua), chưa ghi dữ liệu.
  3. Backend: import các dòng đã chọn, nhật ký từng dòng, import lại không nhân đôi.
  4. Giao diện: nút import, tải file mẫu, cửa sổ kiểm tra, kết quả, tải dòng lỗi.
  5. Giao diện: nhãn "Tạm theo tuần", dải đếm, cột nguồn ngày dự kiến trong Excel; các ô nhập kế hoạch tính SL còn lại theo từng loại.
  6. Đối chiếu báo cáo và số gửi DVBH, linh kiện, Mục tiêu; thử toàn bộ rồi đưa lên bản thật.

## 26/12/2026 — TDH-067: BRD import ngày dự kiến, bản 4 — ghi rõ ngày tạm theo kế hoạch tuần (chờ mã MAY, chưa sửa code)

- Mã liên kết: `TDH-067` (chưa có mã MAY). BRD `thiet-ke/import-ngay-dk.html`; bản 3 giữ ở `-v3.html`.
- Yêu cầu (nguyên văn): "đồng ý nhưng cần ghi rõ để người đọc biết ngày dự kiến đó là hệ thống tự xác định theo kế hoạch tuần chứ chưa có ngày dự kiến thực tế".
- Đã làm: thêm nhãn "Tạm theo tuần N" cạnh ngày ở mọi màn, dải đếm số dòng dùng ngày tạm, cột "Nguồn ngày dự kiến" trong Excel; nhập ngày thực tế thì mất nhãn, không tính là lùi ngày.
  Viết lại phần tách ngày dự kiến / kế hoạch tuần cho dễ hiểu. Các điểm đã chốt ở bản 3 giữ nguyên.

## 25/12/2026 — TDH-068 · 3TNV-2601362 · v0.216: menu LK đã đặt

- Mã liên kết: `TDH-068` · `3TNV-2601362` (26/12: trên Mây chuyển "Đang làm", hạn 31/12). Miễn mã Mây: không đổi luồng, quy trình. BRD `thiet-ke/lk-da-dat.html` bản 1 ↔ TDH-068. Chỉ thêm màn xem, không đổi luồng, quy trình, cách tính, phân quyền.
- Yêu cầu (nguyên văn): "Tôi cần thêm 1 menu danh sách chi tiết linh kiện đặt hàng (hiện tại chỉ thấy danh sách chi tiết theo PO) ví dụ muốn kiểm tra tháng 11 đã đặt những linh kiện nào, cho kho nào,
  số lượng bao nhiêu... thì không tìm được. kiểm tra xem có danh sách đang có sẵn không? các chức năng cần có như các danh sách khác + tải excel".
- Kiểm tra: chưa có menu nào làm được. "LK tồn" chỉ hiện dòng chưa về đủ; dữ liệu mọi dòng đã có sẵn ở `/api/so-don-hang`.
- Đã làm (5W1H): **Who** mọi người xem được Đơn PO · **When** cần biết đã đặt gì trong 1 tháng / nhiều tháng / khoảng ngày · **Where** Đơn PO › LK đã đặt (`/lk-da-dat`), ngay dưới LK tồn ·
  **What** danh sách mọi dòng đã đặt, kể cả đã về đủ; 2 cách xem: Từng dòng, Gộp mã LK (cộng theo mã + kho) · **Why** không tra được hàng đã đặt theo tháng, kho ·
  **How** chọn Tháng trên thanh trên, đổi cách xem, lọc / sắp xếp trên tiêu đề cột, bấm dòng gộp xem từng lần đặt, bấm ↓ Excel.
- Quy ước: tháng tính theo ngày đặt hàng (ngày ban hành PO; dòng thêm sau ban hành = ngày dòng được duyệt). Dòng đã hủy ẩn, bật lại ở ≡ Bộ lọc.
- Kiểm thử ở máy với dữ liệu thật tháng 9 – 12 (chỉ đọc, đã xóa sau khi thử), đối chiếu với phép tính riêng: tháng 11 = 638 dòng, 519 nhóm mã + kho, đặt 39.049, về 36.185, thiếu 3.160; tháng 11 + 12 = 959 dòng;
  khoảng 10 – 20/11 = 111 dòng; kho 6804 = 211 dòng, 9.548. File Excel đủ dòng và tổng SL. Màn 1920 / 1440 / 1280 / 1024 / 375px không tràn. Typecheck, build.
- **Đã lên bản thật** 26/12/2026 · v0.216 · Version ID 5230c9b9 · commit 42f37c7. Kiểm lại: bản thật trả đúng v0.216 và file màn mới; số tháng 11 trên dữ liệu thật vẫn 638 dòng, SL 39.049. Chưa bấm thử trên bản thật vì cần đăng nhập.

## 25/12/2026 — TDH-067: BRD import ngày dự kiến hàng loạt bằng Excel 4 cột, bản 3 (đã chốt, chờ mã MAY, chưa sửa code)

- Mã liên kết: `TDH-067` (chưa có mã MAY; trên Mây đang "Chờ Giám đốc duyệt"). BRD `thiet-ke/import-ngay-dk.html` ↔ TDH-067.
- Yêu cầu (nguyên văn): "ngày dự kiến là dùng chung cho đơn (không liên quan đến kế hoạch tuần). kế hoạch tuần sẽ là file import khác" → "Đúng ý. Giữ cả hai quy tắc trong BRD".
- Đã chốt: (1) tìm dòng bằng Mã PO + Mã LK + Kho, ngày mới áp cho cả dòng đơn · (2) tải file lên báo ngay dòng đạt / lỗi và lý do, người dùng chọn import hay không · (3) ngày đã qua vẫn import được, có cảnh báo ·
  (4) dòng trùng trong PO thì sửa tất cả · (5) ngày dự kiến tách khỏi kế hoạch tuần · (6) dòng có cả hai loại: nhắc việc và lỗi quá hạn theo ngày dự kiến của đơn, báo cáo kế hoạch và thực về theo kế hoạch tuần.
- Hiện trạng (chỉ đọc bản thật): 355 dòng của 50 PO đang chờ hàng, 148 dòng chưa có ngày, 119 dòng quá ngày; app đang cộng chung số lượng hai loại nên 74 dòng không ghi thêm ngày được.
- Đã làm: BRD bản 3; bản 1, bản 2 giữ ở `thiet-ke/import-ngay-dk-v1.html`, `-v2.html`. Mã PO, mã LK trong hình là minh hoạ.
- Kiểm: dựng lại trang bằng mẫu BRD chuẩn. Chưa có code nên chưa kiểm thử tính năng.
- Còn dở: có mã MAY được duyệt thì làm code theo bản 3 (phần import, phần tách hai loại kế hoạch).

## 25/12/2026 — v0.215: cho hủy PO đã bị từ chối duyệt

- Mã việc: không có — chủ hệ thống xác nhận 25/12: "Sửa lỗi, không mã" (sửa lỗi cũ).
- Yêu cầu (nguyên văn): "CPMH-8e8e6573 tại sao mã PO này lại không hủy được? và không xuất hiện trong danh sách PO tồn" → "Cho hủy PO từ chối".
- Kiểm tra bản thật (chỉ đọc): PO bị từ chối ở bước duyệt mua 10/08/2026, chưa từng ban hành. Luật cũ coi "Từ chối" là đã đóng nên không cho hủy; PO tồn không tính PO từ chối / đã hủy (giữ nguyên).
- Đã làm (5W1H): **Who** người lập, KH cung ứng, Admin · **When** PO ở trạng thái Từ chối · **Where** trang PO và cửa sổ xem nhanh, nút "Hủy EO" · **What** chuyển sang "Đã hủy", kết quả từ chối vẫn giữ ·
  **Why** đơn bị từ chối không dọn được · **How** bấm "Hủy EO", nhập lý do (bắt buộc), xác nhận. Không cần gửi phiếu vì PO chưa ban hành.
- Admin mở lại PO loại này thì về đúng "Từ chối", không về Nháp. Bỏ nút "+ Tạo yêu cầu" ở PO từ chối vì trước đây gửi luôn báo lỗi.
- Kiểm thử ở máy: thiếu lý do 400; không có quyền 403; hủy lần 2 409; mở lại về Từ chối; PO nháp hủy rồi mở lại vẫn về Nháp; PO đang duyệt vẫn phải gửi phiếu; bấm trên màn thành công. Typecheck, build.
- **Đã lên bản thật** 25/12/2026 · v0.215 · version 86a76903 · commit 34045a0. PO CPMH-8e8e6573 chưa hủy, để người phụ trách tự bấm và ghi lý do.

## 25/12/2026 — v0.214: tìm được phiếu AMIS đã hủy + khôi phục lô import #68, #69

- Mã việc: không có — chủ hệ thống xác nhận 25/12: "không có mã, vì là fix lỗi" (sửa lỗi cũ, không đổi luồng, quy trình, cách tính).
- Yêu cầu (nguyên văn): "mã misa này "PNK4692BN" tôi tìm không thấy trong menu AMIS, nhưng trong chi tiết thì vẫn nhìn thấy là sao?" → "Khôi phục cả 2 lô. Đã đối chiếu MISA: em khôi phục đủ 43 dòng"
  → "bị hủy cũng phải tìm thấy chứ".
- Nguyên nhân: 2 lô bị hủy ngày 24/12 với lý do "trùng" nhưng không có bản trùng nào đang tính; tìm nhanh và bảng tra cứu AMIS mặc định bỏ qua phiếu đã hủy.
- Dữ liệu bản thật (25/12, 11:21): khôi phục 43 dòng (lô #68: 17 dòng, SL 5.447; lô #69: 26 dòng, SL 3.645), bỏ dấu hủy của 2 lô, tính lại khớp EO, ghi nhật ký `RESTORE_AMIS_RECEIPT` từng dòng (người ghi: Hệ thống).
  Có sao lưu trước ở máy. Kiểm lại: 43 / 43 dòng khớp EO.
- Code: tìm nhanh trả cả phiếu đã hủy, xếp sau phiếu đang tính, ghi "Đã hủy"; bảng "Tra cứu & hủy chứng từ AMIS" mặc định "Tất cả (cả đã hủy)". Cách tính hàng về không đổi.
- Đã lên bản thật 25/12/2026 (commit `afdd767`, Version ID `030fe16e`).
- Còn dở: 6 dòng có số về nhiều hơn số đặt sau khôi phục (PO 3TDO-000896: 3 dòng, 3TDO-000858: 2 dòng, 3TDO-000908: 1 dòng đã hủy), chờ kế toán / mua hàng kiểm số đặt hoặc mã PO trên phiếu.

## 24/12/2026 — TDH-063: BRD bản 6 — chủ hệ thống chốt cả 5 câu (chờ mã MAY, chưa sửa code)

- Mã liên kết: `TDH-063` (chưa có mã MAY).
- Yêu cầu (nguyên văn): "Chốt cả 5 câu. Ghi cả 5 câu vào mục Đã chốt của BRD; chưa làm code, chờ mã MAY".
- Đã chốt: (1) SL về trừ dần theo đợt hẹn · (2) đối tác lùi ngày: tính theo ngày mới, kèm số lần lùi · (3) một mức cảnh báo 80% · (4) báo cáo Tiến độ về hàng dùng cùng cách tính câu 1 ·
  (5) hàng chưa lên kế hoạch xếp vào tuần ban hành PO.
- Đã làm: chuyển 5 câu sang mục "Đã chốt", bỏ mục "Còn cần chốt", nhãn "Đã chốt · chờ mã MAY". Bản 5 (có so sánh A / B) giữ ở `thiet-ke/dap-ung-doi-tac-v5.html`.
- Còn dở: có mã MAY được duyệt thì làm code theo bản 6.

## 24/12/2026 — TDH-063: BRD bản 5 — tỷ lệ tháng = tổng về ÷ tổng kế hoạch của các tuần (chờ chốt, chưa sửa code)

- Mã liên kết: `TDH-063` (chưa có mã MAY).
- Yêu cầu (nguyên văn): "tỷ lệ về cả tháng là tổng về/tổng kế hoạch của các tuần trong tháng".
- Đã làm: SL về của tháng = cộng SL về đã chốt theo từng tuần (trước: chốt 1 lần ở cuối tháng nên cao hơn). Áp cho cả báo cáo đối tác và Tiến độ về hàng; quý cộng tương tự. Hàng về trễ tuần xem ở cột "Về đến nay".
  Bản 4 giữ ở `thiet-ke/dap-ung-doi-tac-v4.html`.
- Lưu ý: API gửi App Mục tiêu vẫn chốt ở cuối khoảng ngày, hỏi cả tháng có thể ra số cao hơn tỷ lệ tháng của báo cáo → đã ghi vào mục Ảnh hưởng.
- Kiểm: tính trên dữ liệu thật (chỉ đọc), 5 tuần 48 – 52 khớp bản 4; cộng các đối tác = cộng các tuần = số tháng 12 ở cả hai báo cáo.
- Còn dở: chủ hệ thống chốt 5 câu cuối BRD, có mã MAY được duyệt rồi mới làm code.

## 24/12/2026 — TDH-063: BRD bản 4 — thêm cột "Chưa lên KH" vào 2 báo cáo + khối theo nhân viên (chờ chốt, chưa sửa code)

- Mã liên kết: `TDH-063` (chưa có mã MAY).
- Yêu cầu (nguyên văn): "trường hợp nhân viên không lên kế hoạch tuần thì sao?" → "đã có báo cáo riêng cho vấn đề có chưa?" → "ok, nhưng báo cáo tỷ lệ về hàng thực tế theo tuần, tháng cũng phải bổ sung thêm cột này, số hàng chưa lên kế hoạch tuần về".
- Hiện trạng: chưa có báo cáo riêng; số liệu rải ở cột "Chưa lên KH" (danh sách PO, Kế hoạch tuần), Điều hành, lỗi 001 / 002.
- Đã làm: bản 4 có 6 bước. Cột "Chưa lên KH" ở báo cáo đối tác (đứng riêng, không vào mẫu số tỷ lệ); bước 5 khối theo nhân viên, tách "đã hỏi, đối tác chưa báo ngày" và "chưa làm";
  bước 6 báo cáo Tiến độ tuần đổi tên Tiến độ về hàng, chọn Tuần / Tháng, thêm cột. Câu 5 cũ đã chốt; câu 5 mới: hàng chưa lên KH xếp vào tuần nào (đề xuất tuần ban hành PO).
  Bản 3 giữ ở `thiet-ke/dap-ung-doi-tac-v3.html`.
- Kiểm: số lấy từ dữ liệu thật (chỉ đọc); cộng đối tác = cộng các tuần = số tháng 12; trang xem ở 1280px và 375px.
- Còn dở: chủ hệ thống chốt 5 câu cuối BRD, có mã MAY được duyệt rồi mới làm code.

## 24/12/2026 — TDH-063: BRD bản 3 — tháng tính theo ngày cuối tuần (chờ chốt, chưa sửa code)

- Mã liên kết: `TDH-063` (chưa có mã MAY). Thay quy tắc tháng của bản 2.
- Yêu cầu (nguyên văn): "sửa lại lấy ngày cuối cùng của tuần tính cho tháng".
- Đã làm: tuần thuộc tháng nào theo Thứ Bảy cuối tuần. Tháng 11/2026 = 01/11 – 28/11 (tuần 45 – 48), tháng 12/2026 = 29/11 – 26/12 (tuần 49 – 52), tuần 27/12 – 02/01 thuộc tháng 1/2027.
  Trùng cách xếp tháng của báo cáo Tiến độ tuần (`ky` trong `backend/src/lib/week.ts`) → bỏ câu 6 của bản 2, còn 5 câu. Bản 2 giữ ở `thiet-ke/dap-ung-doi-tac-v2.html`.
- Kiểm: tính lại trên dữ liệu thật (chỉ đọc), số bản 2 và 4 tuần 48 – 51 khớp trước khi đổi sang kỳ mới; mốc tuần đối chiếu theo `week.ts`.
- Còn dở: chủ hệ thống chốt 5 câu cuối BRD, có mã MAY được duyệt rồi mới làm code.

## 24/12/2026 — TDH-063: BRD bản 2 — Báo cáo tỷ lệ đáp ứng theo đối tác, thêm bộ lọc tháng (chờ chốt, chưa sửa code)

- Mã liên kết: `TDH-063` (chưa có mã MAY). BRD `thiet-ke/dap-ung-doi-tac.html` ↔ TDH-063.
- Yêu cầu (nguyên văn): "Báo cáo tỷ lệ đáp ứng theo đối tác => thêm fitler theo tháng: tháng tính theo ngày đầu tiên của tuần có thuộc tháng đó không."
- Đã làm: ghi quy tắc vào mục "Đã chốt": tháng = các tuần trọn vẹn có ngày đầu tuần (Chủ nhật) nằm trong tháng. Tháng 11/2026 = 01/11 – 05/12, tháng 12/2026 = 06/12 – 02/01/2027.
  Thêm màn chọn tháng, bảng "Tuần nào thuộc tháng nào", tiêu chí nghiệm thu; tính lại số minh hoạ trong bản số thật (ngoài repo). Bản 1 giữ ở `thiet-ke/dap-ung-doi-tac-v1.html`.
- Phát hiện: báo cáo Tiến độ tuần đang xếp tháng theo Thứ Bảy (`ky` trong `backend/src/lib/week.ts`), khác quy tắc mới → thêm câu 6 xin chốt có đổi theo không.
- Kiểm: tính lại theo công thức bản 1 trên dữ liệu thật (chỉ đọc), SL kế hoạch tháng và tỷ lệ 4 tuần 48 – 51 khớp bản 1; trang BRD xem ở máy tính và 375px.
- Còn dở: chủ hệ thống chốt 6 câu cuối BRD, có mã MAY được duyệt rồi mới làm code.

## 23/12/2026 — BRD bản 1: Báo cáo tỷ lệ đáp ứng theo đối tác (chờ duyệt, chưa sửa code)

- Yêu cầu (nguyên văn): "bổ sung thêm báo cáo tỷ lệ % đáp ứng theo đối tác (tương tự theo tuần nhưng là theo đối tác ) cho phép chọn tuần, tháng... cần xem... phân tích lập kế hoạch rồi tạo BRD để xin".
- Mã việc: chưa có mã MAY.
- Đã làm: đối chiếu cách tính của báo cáo Tiến độ tuần (có thể vượt 100% vì hàng bù tuần trước cộng vào tuần này) với cách trừ dần theo đợt hẹn (`lib/keHoachVe.ts`); đề xuất dùng cách sau.
  BRD: `thiet-ke/dap-ung-doi-tac.html` (dựng từ `.spec.py`). Kho công khai nên bản trong repo dùng số và tên đối tác minh hoạ; bản số thật lưu trên máy, ngoài repo.
- Còn dở: khai báo trên Mây, Giám đốc chốt 5 câu ở cuối BRD, sau đó mới làm.

## 23/12/2026 — v0.213: Tự đồng bộ phiếu nhập từ hệ thống kho + nút Đồng bộ ngay

- Mã việc: `3TTA-261213-219755` (tiếp v0.212).
- Yêu cầu (nguyên văn): "mỗi ngày sẽ kéo 1 tự động kho 1 lần cách nhau nửa tiếng đến khi nào load được dữ liệu mới nhất thì dừng lại + thêm 1 nút đồng bộ thủ công".
- Đã làm (5W1H): **Who** hệ thống tự chạy; kế toán / Admin bấm tay · **When** mỗi 30 phút, có bản nạp trong ngày thì dừng đến hôm sau · **Where** AMIS › Nhập & đối chiếu ·
  **What** tự thêm dòng mới, dòng "Cần xem lại" vẫn không nhập; hiện trạng thái, giờ lấy gần nhất, số dòng, lỗi · **Why** không phụ thuộc người nhớ tải file ·
  **How** để tự chạy, hoặc bấm "Đồng bộ ngay"; "Xem trước" để xem dòng cần xem lại. Nhập nhầm thì hủy lô như cũ (dòng đã hủy không tự nhập lại).
- Lời nhắc "Chưa nhập AMIS hôm nay" không hiện khi đã đồng bộ xong trong ngày, kể cả khi không có dòng mới.
- Kiểm thử local: lịch nhập 406 dòng; chạy lại cùng ngày thì dừng; cùng phiên bản không tải lại; khoá sai → ghi lỗi, không đánh dấu xong; bấm tay 0 dòng mới không tạo lô rỗng. Typecheck, build.
- **Đã lên bản thật** 23/12/2026 · v0.213 · version b2801f43 · commit 652f9a3. Lượt tự động đầu tiên 11:30: lô #70 thêm 104 dòng (96 khớp dòng PO, 4 có PO nhưng không có dòng, 4 không có PO), 15 dòng cần xem lại, không lỗi.

## 23/12/2026 — v0.212: Nhập AMIS lấy phiếu nhập từ hệ thống kho (API) thay vì tải file

- Mã việc: `3TTA-261213-219755` (yêu cầu có từ trước khi dùng mã MAY).
- Yêu cầu (nguyên văn): "kiểm tra dữ liệu amis hiện tại sẽ load từ hệ thống này về => phân tích" → "đây là cập nhật theo yêu cầu cũ từ Ms Hoa, ko phải tính năng mới cần bổ sung".
- Đối chiếu API ↔ bản thật (chỉ đọc, ngày CT 07/11–22/12): khớp 967 dòng; app thiếu 104 dòng (SL 5.403) từ 11/12; API giữ cả bản cũ khi chứng từ đổi mã PO,
  gộp 2 dòng giống hệt nhau, thiếu một số chứng từ (vd ngày 20/11) → API chỉ dùng để THÊM, không dùng đồng bộ lại kỳ.
- Đã làm (5W1H): **Who** kế toán / Admin · **When** hằng ngày, thay bước tải file · **Where** AMIS › Nhập & đối chiếu · **What** lấy phiếu 45 ngày gần nhất, tách dòng "Cần xem lại" ·
  **Why** file hơn 20.000 dòng, bỏ sót ngày thì PO báo thiếu oan · **How** "Lấy từ hệ thống kho" → xem trước → "Nhập dữ liệu". Tải file vẫn dùng được.
- Kiểm thử: dữ liệu API thật + D1 thật (chỉ đọc) ra 104 dòng mới, 15 dòng cần xem lại; local: ghi 3 dòng, nhập lại = trùng 3, hủy lô → không tự khôi phục; không phải kế toán → 403;
  SYNC với nguồn này → 400; khoá sai / thiếu khoá có câu báo; 375px không tràn. Typecheck.
- **Đã lên bản thật** 23/12/2026 · v0.212 · version 23bd9b88 · commit 68eeb98 (khoá đặt bằng `dat-khoa`). Chưa thử nút lấy dữ liệu trên bản thật (cần đăng nhập kế toán).
- Việc còn dở: bên hệ thống kho sửa 3 lỗi dữ liệu nêu trên; kế toán bấm nhập 104 dòng và đối chiếu các dòng lệch SL.

## 17/12/2026 — v0.211: Tiến trình PO — thẩm định "Từ chối" hiện đỏ + cảnh báo cho người duyệt mua

- Yêu cầu (nguyên văn): "nhân viên báo họ ấn từ chối chứ không phải duyệt, kiểm tra xem?" (PO MH-000133).
- Kiểm tra bản thật (chỉ đọc): phiếu thẩm định lần trình hiện tại = `REJECTED` 17/12 21:07 kèm ý kiến hủy 3 mã; PO đã sang `WAITING_FINAL_APPROVAL`, phiếu duyệt mua đang chờ.
  Đây là **luật đã chốt** (WORKFLOW_SPEC mục 4, câu B6): thẩm định Từ chối không dừng PO — người duyệt mua quyết. Dữ liệu ghi đúng; lỗi ở hiển thị:
  G2 vẫn hiện ✓ xanh "Xong" như đã đạt.
- Đã làm: luồng ngang dùng chung `LuongMoc` thêm kiểu mốc `tc` (chấm đỏ ✕ + nhãn "Từ chối"); `TrangPo` G2/G3 có phiếu REJECTED → "✕ Từ chối" (hoặc "Từ chối x/y") + giờ + người + ý kiến
  (rê chuột mốc / danh sách "Xem chi tiết"); PO đang chờ duyệt mua mà thẩm định từ chối → khung đỏ đầu thẻ "Người thẩm định đã TỪ CHỐI…" + ý kiến để người duyệt mua đọc trước khi quyết.
  Bỏ `nowrap` cột trạng thái (v0.210) vì đè lên tên người.
- Kiểm tra thêm "PO đã ban hành vẫn ghi Đang ở G3" (PO thử #13): KHÔNG phải lỗi — PO có dòng thêm sau ban hành đang chờ duyệt dòng, giai đoạn PO = dòng chậm nhất.
- Kiểm thử local: PO thử #2 bấm Từ chối thẩm định → sang G3, G2 đỏ ✕ "Từ chối 17/12 21:24" + ý kiến, khung đỏ cảnh báo; typecheck.
- **Đã lên bản thật** 17/12/2026 · v0.211 · version 864015b5 · commit 33acc5c.

## 17/12/2026 — v0.210: Tiến trình PO — G1–G3 ghi rõ kết quả duyệt thay chữ "Xong"

- Yêu cầu (nguyên văn): "trạng xong ở đây là đồng ý hay từ chối?" (ảnh MH-000133 đang G3, G1/G2 hiện "Xong —") → "Sửa luôn".
- Nguyên nhân: cột trạng thái chỉ dựa vào thứ tự giai đoạn ("Xong") và ngày lấy từ dữ liệu hàng về — PO chưa ban hành nên trống ngày, không biết đồng ý hay từ chối.
- Đã làm (`TrangPo.tsx`, luồng ngang + danh sách "Xem chi tiết"): lấy lần trình hiện tại (`submissions` + `approvals`):
  G1 "✓ Đã gửi trình" + giờ + người gửi; PO về nháp / bị trả do có người "Yêu cầu sửa" / "Từ chối" → "✕ Bị yêu cầu sửa / Bị trả lại" + giờ + người;
  G2 "✓ Đạt" (mọi người thẩm định đạt) / "Đang xử lý · x/y đạt" / "Bỏ qua thẩm định"; G3 "✓ Đã duyệt" + giờ + người duyệt. G4–G8 giữ như cũ.
- Kiểm thử local: PO #13 (G1 Đã gửi trình, G2 Đạt + giờ + người), #11 (Bỏ qua thẩm định), #4 (Bị yêu cầu sửa); typecheck.
- **Đã lên bản thật** 17/12/2026 · v0.210 · version 0185a0d5 · commit 93ec85d.

## 17/12/2026 — v0.209: Việc của tôi — thêm cột "SL còn thiếu" (cả file Excel)

- Yêu cầu (nguyên văn, kèm ảnh màn Việc của tôi): "Thêm cột SL còn thiếu (chưa giao) cho phép tải excel về có thêm cột đó".
- Đã làm: `ViecCuaToiDemo.tsx` thêm cột số "SL còn thiếu" (sau Người đặt, trước Mã lỗi) lấy `so_luong_con_thieu` backend đã trả sẵn (SL đặt − SL về AMIS khớp dòng);
  > 0 tô cam, 0 tô xanh. Hai nút Excel (thanh trên "↓ Excel" và thanh đáy "↓ Xuất Excel") đều xuất theo danh sách cột nên có cột mới, giá trị dạng số.
- **Đã lên bản thật** 17/12/2026 · v0.209 · commit ec6783c.
- Kiểm thử local: cột hiện đúng (vd CAM-A52-TRUOC 5 / 3), lọc khoảng số + sắp xếp như cột số. Typecheck.

## 16/12/2026 — Cất bản gốc khoá TAO_PO_* vào kho etx87-khoa

- Yêu cầu: Trợ lý Mây báo "3 khoá trên Cloudflare CHƯA có bản gốc trong kho khoá Google (etx87-khoa)" (muahang: TAO_PO_API_KEY, TAO_PO_KEY_LINHKIEN; linhkien: MUAHANG_TAO_PO_KEY).
- Đã làm: `dat-khoa muahang TAO_PO_API_KEY --chi-kho`, `dat-khoa muahang TAO_PO_KEY_LINHKIEN --chi-kho --dung-chung=linhkien_muahang` (+ linhkien MUAHANG_TAO_PO_KEY) — giá trị lấy từ
  bản lưu máy, trước đó kiểm khoá còn được API nhận. Đối chiếu mã băm kho ↔ khoá đang chạy: khớp. Không đổi khoá trên Cloudflare.
- Sau đó (chủ hệ thống "Xoá đi"): đối chiếu lại kho ↔ 3 tệp bản lưu máy (DOC_API_KEY, TAO_PO_API_KEY, TAO_PO_KEY_LINHKIEN) — khớp, rồi xoá 3 tệp. Bản gốc duy nhất giờ ở `etx87-khoa`.

## 15/12/2026 — v0.208: Khoá riêng app linh kiện + "chỉ thêm vào PO Nháp" cho API tạo PO

- Yêu cầu (nguyên văn, phiên app linh kiện): "Khi mua hàng xác nhận đồng ý chuyển sang mua hàng của một đơn thiếu linh kiện thì tự động trên hệ thống EO MUA HÀNG sẽ tạo ra
  một EO đơn chờ đặt với đầy đủ thông tin của đơn đặt hàng đó. Sau đó bên mua hàng sẽ vào hệ thống Eco để gửi cái đơn EO đặt mua đó. (1 PO có thể có nhiều yc) => sử dụng
  API tạo EO bên EO mua hàng". Phương án duyệt: app linh kiện gom ticket vào PO Nháp theo người Mua hàng × nhóm phân loại; bên EO thêm khoá riêng + cờ chỉ thêm vào PO Nháp.
- Đã làm: `routes/nhanPo.ts` — khoá `TAO_PO_KEY_LINHKIEN` (chỉ nguồn `linhkien`), cờ `chi_them_neu_nhap` (PO không còn Nháp → 409 `PO_KHONG_CON_NHAP`). eOffice không đổi.
- Kiểm thử local: khoá riêng gửi nguồn khác → 403; tạo Nháp 201; thêm vào Nháp đó; thêm vào PO đã ban hành có cờ → 409; sai khoá → 401; nối thử với app linh kiện local
  (2 nhóm → 2 PO Nháp, gom thêm, PO đã gửi trình → tạo PO mới). Typecheck.
- **Đã lên bản thật** 15/12/2026 · v0.208 · version 27359048 · commit 074999a. Còn dở: nạp khoá `TAO_PO_KEY_LINHKIEN` (chủ hệ thống tự nạp, cùng giá trị với `MUAHANG_TAO_PO_KEY` bên app linh kiện).
- 15/12/2026: đã tạo + nạp khoá `TAO_PO_KEY_LINHKIEN` theo quy ước ETX87 (Worker thật + secret GitHub ETX87/eo-mua-hang; cùng giá trị `MUAHANG_TAO_PO_KEY` bên app linh kiện; bản lưu máy ở thư mục cha, ngoài git). Kiểm thật: nguồn linhkien được nhận, nguồn khác 403.

## 14/12/2026 — v0.207: Link `/EOI-<id>` mở thẳng chi tiết đơn

- Yêu cầu (nguyên văn): "sao mở ca ko dẫn đến thông tin ca chi tiết ví dụ link : https://muahang.dichvu3t.workers.dev/EOI-9141".
- Nguyên nhân: app không có đường dẫn dạng `/EOI-<id>` → rơi vào nhánh "không khớp" của bộ định tuyến, chuyển về Tổng quan.
- Đã làm: FE `App.tsx` thay nhánh `*` bằng `MoTheoMa` (đường dẫn `/EOI-<số>` → gọi `GET /api/xem/dong-po?ma=` → chuyển `/eo/<eo_id>?dong=<item_id>`);
  `TrangPo` đọc `?dong=` mở sẵn tấm chi tiết dòng rồi bỏ tham số khỏi URL. BE `routes/xemNhanh.ts` thêm `/dong-po` (EOI-n theo id dòng, mã khác theo `legacy_id`).
- **Đã lên bản thật** 14/12/2026 · v0.207 · version d60f8cc0 · commit 6da3329.
- Kiểm thử local: `/EOI-25` → `/eo/13` mở tấm CAM-A52-TRUOC của PO 3TDO-000003; `/EOI-999999` → về Tổng quan. Typecheck.

## 13/12/2026 — v0.206: API nhận đơn hàng từ hệ ngoài → tạo PO / thêm đơn vào PO (`POST /api/partner/po`)

- Yêu cầu (nguyên văn): "Giám đốc yêu cầu: cần API tạo đơn hàng trên po mua hàng (gồm cả trạng thái mới tạo và đã đv duyệt rồi). Truyền đơn hàng sang => xác định nhu cầu của giám đóc".
- Chốt nhu cầu (hỏi lại người dùng): hệ gửi = eOffice / hệ ngoài; làm cả tạo PO mới lẫn thêm dòng vào PO có sẵn; "đã duyệt" = ban hành luôn (cấp 3TDO, ghi duyệt ngoài);
  "mới tạo" = lưu Nháp để người tạo kiểm rồi gửi trình.
- Đã làm: `backend/src/routes/nhanPo.ts` (mount `/api/partner/po` trước session, khoá riêng `TAO_PO_API_KEY` vì là API GHI), migration `0032_nhan_po_ngoai.sql`
  (bảng chống trùng theo `nguon` + `ma_ngoai`, lưu nguyên văn gói nhận). Logic chi tiết ở `TONG_HOP_LOGIC.md` mục 9.
- Kiểm thử local (khoá thử): tạo Nháp 201; gửi lại cùng mã → trả kết quả cũ `trung: true`; tạo đã duyệt → ISSUED + 3TDO, 1 lần trình APPROVED "Duyệt ngoài", cảnh báo phân quyền lưu đúng;
  thiếu loại hình → 400; người không tồn tại → 400; thêm dòng vào PO đã BH (mới tạo → chờ duyệt, đã duyệt → APPROVED); thêm vào PO Nháp; PO không có → 404; sai khoá → 401. Typecheck.
- **Đã lên bản thật** 13/12/2026 · v0.206 · version 2ae3d1af · commit a888f3b (migration 0032 đã chạy). Kiểm thật: chưa nạp khoá → 503 NOT_CONFIGURED.
- 13/12/2026: đã tạo + nạp khoá `TAO_PO_API_KEY` (Worker thật + secret GitHub ETX87/eo-mua-hang; bản lưu máy ở thư mục cha, ngoài git). Kiểm thật: đúng khoá → API chạy, sai khoá → 401.
- Còn dở: gửi khoá cho bên eOffice qua kênh riêng.

## 11/12/2026 — v0.205: Sửa lỗi "PLAN_EXCEEDS_QTY" khi nhập ngày dự kiến mới ở tấm đơn đặt

- Yêu cầu: ảnh chụp tấm đơn đặt 2013100254 (Bình tản nhiệt KAD-X58 V2) — nhập ngày DK 15/12, SL đợt 2, lý do "NCC lùi ngày…" → bấm Lưu ngày DK hiện mã thô `PLAN_EXCEEDS_QTY`.
- Nguyên nhân: ô "Nhập ngày dự kiến mới" ở tấm đơn đặt LUÔN thêm 1 đợt kế hoạch mới; dòng đã lên kế hoạch đủ SL đặt nên backend chặn vượt SL, màn hiện nguyên mã lỗi.
- Đã làm (`TamDongPo.tsx`): còn chỗ trong SL đặt → thêm đợt như cũ; đã lên đủ → coi là **lùi ngày**: sửa đợt đang giữ ngày DK hiện tại (không có thì đợt thường muộn nhất),
  SL đợt = min(SL nhập, phần còn được lên), lý do ghi vào ghi chú đợt. Chỉ có đợt theo tuần → báo dùng 📅 Kế hoạch nhiều đợt. Lỗi hiện tiếng Việt (vượt SL / không quyền / đợt tuần khoá ngày), không lộ mã.
- Kiểm thử: typecheck.
- **Đã lên bản thật** 11/12/2026 · v0.205 · version f43b3ee4 · commit c9e7cb7.

## 07/12/2026 — v0.204: API full danh sách Sổ đơn hàng cho hệ thống Giám đốc (`GET /api/partner/so-don-hang`)

- Yêu cầu (nguyên văn): "giám đốc cần api mua hàng, tiếp nhận khiếu nại để lấy full danh sách như thể tải dữ liệu về => vẫn dùng key đó, thêm 1 cách gọi cả danh sách
  theo khoảng ngày hoặc trạng thái ở 2 hệ thống".
- Đã làm: route `/so-don-hang` ở `routes/partner.ts` (khoá `DOC_API_KEY`): mỗi dòng LK của Sổ đơn hàng (cùng dữ liệu màn Quản lý đơn hàng tải Excel, đọc `dong_cache`
  sau `damBaoDongCache`). Lọc `tu` / `den` theo `theo` = tao | dat_hang | ve | cap_nhat; `trang_thai` (hang_chua_ve, chua_du_hang, ket_thuc, ket_thuc_som, chua_ban_hanh,
  huy, ton, dong); `gd` (G1–G8, XONG, HUY); `po`; chia trang `trang` / `so_dong` (≤ 2.000). Không truyền gì → đầu tháng hôm qua → hôm qua theo ngày tạo.
- Kiểm thử local (khoá thử): thiếu khoá 401; năm 2026 = 20 dòng; `trang_thai=ton` 18; `gd=G6,G7` 2; `dong` 2; `po=3TDO-000001` 5; ngày / gd sai → 400; 72 cột / dòng. Typecheck.
- **Đã lên bản thật** 07/12/2026 · v0.204 · version 0560f7b2 · commit f7c44f8 (code ở e163766). Kiểm thật: thiếu khoá → 401.

## 07/12/2026 — v0.203: Phiếu yêu cầu thay đổi — người gửi là người duyệt PO thì tự duyệt luôn

- Yêu cầu (nguyên văn): "YC-00002 — Hủy dòng LK · 3TDO-000883 — mã yêu cầu hủy này tại sao lại đẩy sang cho admin? đẩy cho chính người duyệt PO duyệt.
  nếu người đề xuất chính là người duyệt PO thì tự duyệt luôn".
- Nguyên nhân: quy tắc cũ cấm tự duyệt — người gửi trùng người duyệt mua của PO thì phiếu để trống người duyệt → rơi về Admin (YC-00002 do chính người duyệt PO gửi).
- Đã làm: phiếu luôn giao **người duyệt mua của PO**; người gửi trùng người duyệt PO → **tự duyệt + áp dụng ngay khi gửi** (không thông báo / đẩy cho chính mình).
  Chỉ PO chưa có người duyệt mua mới về Admin. Bỏ lọc "người gửi ≠ người duyệt" ở danh sách chờ tôi, số đếm menu, Việc cần làm. Form gửi phiếu báo trước "sẽ tự duyệt".
  Phiếu cũ đang chờ (gửi trước v0.203, đang ở Admin) được gán lại cho người duyệt PO để họ bấm Duyệt.
- Kiểm thử: typecheck. Bản thật: `/api/yeu-cau/dem` chưa đăng nhập → 401 (route chạy); 5 phiếu cũ (YC-00001, 00002, 00004, 00005, 00006) đã gán lại người duyệt PO trên D1 thật.
- **Đã lên bản thật** 07/12/2026 · version f3ca50b1 · commit d0855a4.

## 07/12/2026 — v0.202: Cảnh báo sai phân quyền màu đỏ + hộp xác nhận lần 2

- Yêu cầu (nguyên văn): "hiện cảnh báo đỏ, nguy hiểm khi chọn sai phân quyền, khi ấn tạo lại hiện 1 cảnh báo nữa xác nhận chắc chắn không sai phân quyền chứ".
- Đã làm: form tạo / sửa PO hiện khung ĐỎ "⛔ NGUY HIỂM — CÓ THỂ SAI PHÂN QUYỀN" ngay khi chọn lệch bảng; bấm Gửi trình (hoặc Lưu nháp khi tạo mới) → hộp xác nhận đỏ liệt kê sai phạm
  + quy định đúng, phải tick "Tôi đã kiểm tra và chắc chắn không sai phân quyền" mới bấm được "Vẫn gửi trình / Vẫn tạo PO" (hoặc "Quay lại sửa người duyệt").
  Chi tiết PO + danh sách PO đổi cảnh báo sang đỏ.
- Kiểm thử local: khung đỏ hiện; hộp xác nhận khoá nút tới khi tick; tick → gửi được, PO mới hiện khung đỏ; typecheck.
- **Đã lên bản thật** 07/12/2026 08:59 · version 5b4a39b1 · commit 25b744f.

## 07/12/2026 — v0.201: Bảng phân quyền thẩm định / duyệt theo loại hình PO + cảnh báo "có thể sai phân quyền"

- Yêu cầu (nguyên văn, kèm ảnh bảng Phân loại / Thẩm định / Duyệt): "dựa vào phân quyền này. khi tạo PO khóa cứng các phân quyền này. nếu người tạo chọn sai phân quyền,
  PO đó sẽ hiện cảnh báo có thể sai phân quyền. cần lưu ý. KTT = Kế toán trưởng".
- Đã làm: khoá cứng ma trận 8 nhóm (D2–D3, D101–103, D401, D6, D402, D501–502, XXX/C, D7) trong `lib/phanQuyenDuyet.ts`; Admin gán **vai trò duyệt** cho từng người
  (Cài đặt › Người dùng › bấm người › "Vai trò duyệt PO", cột "Vai trò duyệt" trong bảng). Form tạo / sửa PO: hiện yêu cầu của nhóm, đánh dấu ✓ người đúng vai trò, cảnh báo trực tiếp,
  hỏi xác nhận trước khi gửi. Gửi lệch bảng vẫn được — PO lưu cảnh báo, hiện badge + khung ở chi tiết PO, cột "Phân quyền" ở danh sách PO. D402 thiếu mã PD D401 cũng cảnh báo.
- Kiểm thử local: các tình huống đúng / sai / D402 / XXX/C / loại hình lạ trả đúng cảnh báo; gửi trình PO nháp lưu cảnh báo, hiện đúng ở chi tiết + danh sách; typecheck.
- Còn dở: Admin cần **gán vai trò duyệt** cho người thật trên bản thật (chưa gán thì mọi PO gửi mới sẽ cảnh báo "chưa được gán vai trò duyệt"). PO gửi trước v0.201 hiện "Chưa kiểm".
- **Đã lên bản thật** 07/12/2026 08:49 · version 878aa462 · commit cfe00d3 · migration 0031 đã chạy trên D1 thật. Kiểm thật: `POST /api/eo/kiem-tra-phan-quyen` chưa đăng nhập → 401 (route có).

## 06/12/2026 — v0.200: Cổng hàng về theo kế hoạch cho App Mục tiêu (`GET /api/partner/ke-hoach-ve`)

- Yêu cầu (nguyên văn, từ phiên DVBH): "https://muctieu.web.app/thiet-ke/viec-nho-anh-thai.html triển khai api cho giám đốc theo yêu cầu này" → "Làm tiếp 2 cổng"
  (việc 4: cổng hàng về so với kế hoạch theo nhãn — mục tiêu BS-12 "Tiến độ cấp hàng đơn kế hoạch nhãn hàng").
- Đã làm: `lib/keHoachVe.ts` + route `/ke-hoach-ve` ở `routes/partner.ts` (khoá `DOC_API_KEY`, cùng khoá cổng `/ca-ceo`). Trả `tinh_luc`, `nhan[]` (Karofi / Livotec / Korihome:
  `so_po`, `sl_kh_den_han`, `sl_da_ve`, `dot_qua_ngay`) và `dot_tre[]` (≤ 50, trễ lâu nhất lên đầu, `so_lan_lui` dùng lại bộ đếm lùi ngày `demLui`). Hàng về phân bổ cho đợt
  sớm nhất trước; số kỳ tính phiếu tới hết ngày `den` (tháng cũ không đổi), đợt trễ tính mọi phiếu tới hiện tại. Cache theo version eo + amis + ngày.
- Kiểm thử local (khoá thử; tạm gán nhãn cho 7 dòng mẫu rồi trả lại): thiếu khoá 401, 2026-02-30 → 400, tu > den → 400; tháng 10: Karofi 2 PO · KH 139 · về 75 · 6 đợt trễ,
  Livotec 1 PO · KH 115 · về 5 · 4 đợt trễ — khớp tính tay; typecheck.
- **Đã lên bản thật** 06/12/2026 · version 5083a750 · commit 4a96bf4. Kiểm thật: thiếu / sai khoá → 401.

## 04/12/2026 — v0.199: Nút ↓ Excel cho mọi bảng kiểu cũ (báo cáo Tiến độ tuần, AMIS, Điều hành…)

- Yêu cầu (nguyên văn): "bổ sung thêm chức năng tải cho các bảng này" (ảnh Báo cáo · Tiến độ tuần (KH KRF) › "▾ Xem chi tiết": bảng "Chỉ tiêu / Giá trị" + bảng chi tiết theo tuần).
- Bảng dùng chung kiểu cũ (`components/DataTable`, còn dùng ở 15 màn: báo cáo chi tiết, AMIS lịch sử import / chưa ghép, Điều hành bảng cũ, popup xem nhanh…) thêm nút **↓ Excel**
  cạnh ô "Tìm nhanh trong bảng": xuất MỌI dòng sau tìm / lọc cột (mọi trang), mọi cột thông tin (bỏ cột thao tác). Giá trị lấy từ giá trị gốc của cột nếu có, không thì chữ đang hiện;
  số dạng "31.331" chuyển thành số thật. Màn đã có nút Excel riêng (Điểm nóng Điều hành, kế hoạch / MISA popup, AMIS không EO, danh sách EO cũ, trách nhiệm) giữ nút cũ, không nhân đôi.
- Báo cáo Tiến độ tuần: bảng "Tóm tắt 7 ngày gần nhất" thêm ↓ Excel; bảng chi tiết đặt tên file theo mã PO / kỳ, cột số xuất số thật.
- Kiểm thử: typecheck; tải thật (local, PO 3TDO-000002): `tien_do_tuan_3TDO-000002.xlsx` 17 cột (Kho "Kho Đà Nẵng", SL 40 / 15, tỷ lệ 0.375), `tom_tat_7_ngay.xlsx` 5 dòng.
- **Đã lên bản thật** 04/12/2026 17:05 · version 2d182712 · commit de39576.

## 04/12/2026 — v0.198: Mọi màn đưa dòng tiêu đề bảng + lọc / lưu bộ lọc lên thanh trên (kể cả trang có tab) + lưu nguyên tắc vào skill

- Yêu cầu (nguyên văn): "1. lưu nguyên tắc toàn bộ nút filter, tìm kiếm đẩy hết lên button cho skill giao diện apple 2. => đẩy tất cả dòng tiêu đề và lọc, bộ lọc, lưu bộ lọc lên
  top banner giống bên đơn PO".
- Trước: màn có tab chữ trên thanh trên (trang PO 7 tab, Kế hoạch tuần KRF 2 chế độ) để tiêu đề bảng + ☆ Bộ lọc / Cột / Excel ngay trên bảng (ưu tiên tab).
  Nay: các màn này có **dải mỏng thứ 2 ngay dưới thanh trên** (cùng nền kính mờ, viền) chứa tên bảng + "x / y dòng" + ☆ Bộ lọc + Cột ▾ + ↓ Excel — giống Đơn PO; hàng tab giữ nguyên 1 dòng.
  Màn không có tab giữ như v0.195 (ngay trên hàng 1). Điện thoại không đổi (hàng nút lọc trên thẻ).
- Lưu nguyên tắc "tìm / lọc / lưu bộ lọc / tiêu đề bảng ở thanh trên — tác động / xác nhận ở thanh đáy — thẻ số gọn" vào skill `giao-dien-apple` (mục mới đầu file),
  skill `khung-giao-dien-3t` (kit + mẫu AppShell) và CLAUDE.md toàn cục.
- Kiểm thử: typecheck; trang PO (4 tab) + KRF (2 chế độ) ở 1440 / 1280: thanh trên 57px + dải công cụ 42px, không còn thanh công cụ giữa trang, không tràn ngang;
  Lỗi theo PO / Đơn PO vẫn ở hàng 1; rà điện thoại không lỗi.
- **Đã lên bản thật** 04/12/2026 08:11 · version 3f65b5b6 · commit 8198a66.

## 04/12/2026 — v0.197: Kế hoạch tuần KRF — phân trang + xem theo mã LK (KH / thực tế từng tuần); PO hiện SL đã / chưa lên KH + tỷ lệ về theo KH

- Yêu cầu (nguyên văn): "1. màn kế hoạch cho phép chọn số dòng hiện thị, 20,50,10,200... mặc định 20 2. giao diện xem theo mã lk, hiện cả kế hoạch theo từng tuần đã lên và kết quả
  thực tế, số lượng còn chưa lên kế hoạch về" · "3. PO chung hiện sl đã lên kế hoạch, sl chưa lên kế hoạch, tỷ lệ về theo kế hoach".
- **1. Phân trang**: bảng dùng chung có tuỳ chọn `soDongTrang` — chọn 10 / 20 / 50 / 100 / 200 dòng mỗi trang (mặc định 20, máy nhớ theo bảng), « ‹ Trang x / y › », đổi lọc về trang 1.
  Bật cho 2 bảng màn Kế hoạch tuần KRF.
- **2. Xem theo mã LK** (thanh trên màn KRF: "Nhập theo dòng" | "Xem theo mã LK", `?xem=ma`): mỗi mã LK 1 dòng gộp các PO — Số PO, SL đặt, Đã về, Đã lên KH, **Chưa lên KH**,
  **Về / KH đến hạn** (%), và từng tuần ô **KH** (kế hoạch tuần + kế hoạch theo ngày rơi vào tuần) / **TT** (thực tế về theo phiếu AMIS khớp dòng, theo ngày chứng từ; xanh = đủ,
  đỏ = tuần đã qua về thiếu). Excel xuất "KH x / TT y". Backend `/plans/lines?kem_ve=1` trả thêm phiếu nhập đã khớp (ngày CT, SL) + mọi kế hoạch của các dòng.
- **3. PO**: danh sách PO thêm cột **Đã lên KH**, **Chưa lên KH**, **Về / KH đến hạn** (%; rê chuột xem số); trang PO › thẻ "1. Số lượng" thêm 3 dòng tương ứng.
  Tỷ lệ về theo KH = min(đã về, KH đến hạn) / KH đến hạn; KH đến hạn = tổng SL các đợt kế hoạch có ngày dự kiến ≤ hôm nay (dòng đang hiệu lực). Màn Điều hành ẩn 3 cột này.
- Kiểm thử: typecheck; local: KRF có tab 2 chế độ + thanh phân trang; theo mã LK PIN-A52-3T-NEW: đặt 40 · về 15 · KH 40 · chưa 0 · 38% · tuần "KH 15 / TT 15", "KH 25 / TT 0";
  danh sách PO 3TDO-000002: Đã lên KH 72 · Chưa 0 · 21%; trang PO #9 thẻ số lượng: Đã lên KH 72 · Chưa 0 · Về / KH đến hạn 21% (15/72).
- **Đã lên bản thật** 04/12/2026 08:01 · version 36478856 · commit 278da64.

## 04/12/2026 — v0.196: Dựng lại màn Kế hoạch tuần KRF theo demo + khung Nhật ký trang PO mặc định đóng

- Yêu cầu (nguyên văn): "Sửa lại giao diện Kế hoạch tuần KRF" · "2. Mặc định nhật ký chung sẽ ở chế độ tắt, ai cần mới mở ra xem".
- **Kế hoạch tuần KRF** (Đơn PO › Công cụ › Kế hoạch tuần KRF): bỏ bước "chọn EO ở cột trái" + thẻ hướng dẫn to; nay là **1 lưới duy nhất** như demo — mọi dòng LK chưa về đủ
  (hoặc 1 PO khi mở từ trang PO `?eo=`, có nút "Xem mọi PO ×"): PO · Mã LK (+ tên) · Kho · NCC · SL đặt · Đã về · ô nhập từng tuần ("Tuần 49" / ngày CN–T7) · Tổng tuần · Còn lại.
  Dùng bảng Excel chung (lọc NCC / PO / kho, sắp xếp, ↓ Excel lên thanh trên, dòng cộng). Ô vàng = đã sửa, ô đỏ = vượt SL đặt (không lưu). Thanh việc đáy: **Lưu kế hoạch (n)** ·
  ⇪ Nhập từ Excel · ↓ Tải mẫu Excel (đúng các dòng + tuần đang thấy) · + Thêm tuần · Hoàn tác. Hướng dẫn gọn trong ghi chú "▾ Cách nhập". Điện thoại: nhập qua Excel.
  Backend: `/plans/lines?kem_ke_hoach=1` trả thêm `tuan`, `loai` của kế hoạch.
- **Nhật ký trang PO**: khung "Nhật ký xử lý" bên phải mặc định ĐÓNG cho mọi người; bấm "☰ Nhật ký" trên thanh trên để mở (máy nhớ lựa chọn của người đã mở). Tab Nhật ký & trao đổi vẫn như cũ.
- Sửa kèm: ô tìm thanh trên thu 170px ở màn ≤ 1600px (thanh trên màn KRF lố 12px); tiêu đề cột bảng cho phép xuống dòng có chủ đích ("\n").
- Kiểm thử: typecheck; dữ liệu mẫu + local: lưới 7 dòng × 7 tuần, PO #9 (`?eo=9`) 3 dòng; gõ 3 → ô vàng + "Lưu kế hoạch (1)"; gõ 99999 + Lưu → 5 ô đỏ, không gửi; 7 màn × 1280 / 1440 / 1600 không tràn ngang.
- **Đã lên bản thật** 04/12/2026 07:34 · version 5bdfb68e · commit 6f97576.

## 03/12/2026 — v0.195: Công cụ lọc lên thanh trên, thẻ số gọn, menu Chờ tôi duyệt, tab Kế hoạch về, giải trình / nhập ngày DK hàng loạt ở danh sách PO

- Yêu cầu (nguyên văn): "1. PO chờ tôi duyệt ưu tiên lên trên, thêm PO chờ thẩm định, chờ duyệt thêm lk 2. các công cụ tìm kiếm. filter đang hiện ở giữa giao diện, nút dẩy lên header
  trên cùng (các công cụ tác động, xác nhận... hiện ở bottom, công cụ tìm kiếm, lọc... hiện ở top baner => lưu và skill giao diện chung 3. Các ô thông tin số card thu gọn lại, ưu tiên
  hiện thị các table danh sách=> lưu và skill giao diện chung 4. vùng 1 +2 đẩy lên top banner 5. po tổng => đổi tên thành "Tất cả" 6. kiểm tra mảng dữ liệu "đơn kế hoạch show kế hoạch
  theo tuần như thế nào? cách nhập như thế nào" trên giao diện mới? hiện tại tôi chỉ thấy dự kiến và kế hoạch về lần đầu 7. ở màn hình danh sách PO thiếu các button và chức năng
  giải trình hàng loạt, nhập ngày dự kiến hàng loạt... (đang có ở bản cũ)".
- **1. Menu Việc tôi**: nhóm **Chờ tôi duyệt** đứng đầu — PO chờ tôi duyệt · **PO chờ thẩm định** (mốc G2) · **Chờ duyệt thêm LK** (dòng thêm sau ban hành chờ chính bạn, nhóm PO mới
  `sau_bh_cho_toi`) · Duyệt yêu cầu hủy / đổi mã; sau đó nhóm Theo loại việc. Số đếm tách từ `/viec-can-lam` (Thẩm định / Duyệt mua / Dòng thêm sau ban hành).
- **2 + 4. Công cụ lọc lên thanh trên**: bảng chính của mỗi màn đưa tên bảng + "x / y dòng" + ☆ Bộ lọc · Cột ▾ · ↓ Excel lên thanh trên (máy tính); chip đang lọc + nút tác động
  (Thêm, Đồng bộ…) ở lại ngay trên bảng; bảng nhảy lên sát thẻ số. Trang PO (7 tab trên thanh trên) giữ công cụ ngay trên bảng để không mất tab; tiêu đề co trước tab.
  Quy tắc chung: tìm / lọc ở trên, tác động / xác nhận ở thanh việc đáy — đã ghi vào skill `khung-giao-dien-3t`.
- **3. Thẻ số gọn** (mọi màn): đệm 9×14px, số 21px, khoảng cách 10px — dành chỗ cho bảng. Ghi vào skill.
- **5.** Menu Đơn PO "PO tổng" → **"Tất cả"** (tiêu đề "Tất cả PO").
- **6. Kế hoạch theo tuần**: trang PO thêm tab **Kế hoạch về**: ghi chú 2 loại kế hoạch + cách nhập (Theo ngày: tấm dòng LK › Kế hoạch nhiều đợt / Kế hoạch theo ngày nhiều dòng /
  Import Excel · Theo tuần (đơn KH tháng KRF): "Kế hoạch tuần KRF" lưới tuần × LK, mẫu Excel theo tuần); bảng **Kế hoạch theo tuần** (mỗi LK 1 dòng, mỗi tuần 1 cột SL, dòng cộng)
  khi PO có kế hoạch tuần; bảng **Các đợt kế hoạch** (loại, tuần, ngày dự kiến, SL, ngày NCC cam kết, ghi chú, người / lúc nhập); nút mở thẳng Kế hoạch tuần KRF của PO (`?eo=`).
- **7. Danh sách PO**: mọi danh sách cho tick; thanh việc: không tick = áp mọi PO đang lọc, có tick = PO đã tick — **✎ Giải trình hàng loạt** (mở bảng vi phạm chờ GT của các PO đó),
  **📅 Nhập ngày DK hàng loạt** (gộp dòng đang hiệu lực của tối đa 40 PO đã ban hành vào bảng nhập kế hoạch hàng loạt), ⇪ Import kế hoạch Excel, 📅 Kế hoạch tuần KRF.
- Kiểm thử: typecheck; local: thanh trên 6 màn × 1440 / 1280 không tràn; Lỗi theo PO (mẫu) thẻ gọn + công cụ trên thanh trên; trang PO 7 tab hiện lại đủ; menu Việc tôi đúng thứ tự;
  tab Kế hoạch về (PO #9: 5 đợt); danh sách PO tick 1 PO → Nhập ngày DK hàng loạt mở đúng dòng, Giải trình hàng loạt đúng phạm vi; rà điện thoại không lỗi; kit skill biên dịch 0 lỗi.
- **Đã lên bản thật** 03/12/2026 21:14 · version 39a02ca1 · commit 180e553.

## 03/12/2026 — (không đổi mã app): tách bộ giao diện thành skill dùng chung `khung-giao-dien-3t`

- Yêu cầu (nguyên văn): "tạo skill cho giao diện này để dùng chung cho tất cả các dự án claude sau này".
- Tạo skill máy cá nhân `~/.claude/skills/khung-giao-dien-3t/` (ngoài repo): `kit/` = `gd/` (demo.css, bo-sung.css, Bang, Khoi, ThanhTren, BoLoc) + ThanhViec, ChonNhieu, exportXlsx, icons
  (đã kiểm biên dịch độc lập — 0 lỗi); `mau-app/` = mẫu AppShell, nav, TimNhanh, mau.ts; `cong-cu/` = các script so ảnh / rà điện thoại / chụp hướng dẫn;
  SKILL.md ghi cách cài, API, luật đã chốt (bảng, Excel đủ cột, ô tìm có chip, phạm vi Toàn bộ, thông tin đơn, điện thoại…), cách kiểm tra, quy trình bàn giao, bẫy đã gặp.
- Nối skill `giao-dien-apple` (phong cách) ↔ `khung-giao-dien-3t` (mã), thêm 1 dòng vào CLAUDE.md toàn cục để mọi dự án React sau dùng bộ này.
- Sửa giao diện ở app này về sau nên cập nhật lại kit trong skill (chép `frontend/src/gd/*` + các luật mới) để các dự án khác dùng bản mới nhất.

## 02/12/2026 — v0.194: Nút ↓ Excel của mọi bảng xuất ĐỦ cột (kể cả cột đang ẩn)

- Yêu cầu (nguyên văn): "file excel tải về thiếu các cột" (ảnh file Excel bảng dòng LK của trang PO: chỉ Mã LK, Tên LK, Lý do PS, Giai đoạn, SL đặt, Đã về, Thiếu, Ngày DK, Lỗi, Đơn giá).
- Nguyên nhân: nút ↓ Excel của bảng dùng chung chỉ xuất các cột đang HIỆN trên màn (cột ẩn ở "Cột ▾" bị bỏ).
- Sửa: ↓ Excel luôn xuất mọi cột thông tin của bảng (hiện hay ẩn), chỉ bỏ cột chỉ có nút. Áp cho mọi bảng dùng chung (trang PO, LK tồn, danh sách PO, lỗi, việc, AMIS…).
- Kiểm thử: typecheck; tải file thật bằng trình duyệt tự động (dữ liệu local): trang PO tab Linh kiện 19 cột (thêm PO, Kho, Ghi chú, ID CRM, ID đặt hàng, Đối tác, Ngày NM cam kết,
  Lùi ngày DK, Cấp CEO), LK tồn 59 cột, PO tổng 29 cột.
- **Đã lên bản thật** 02/12/2026 22:46 · version 82746835 · commit f612e86.

## 02/12/2026 — v0.193: Tấm đơn hàng (chi tiết 1 dòng LK) thêm khối "Thông tin đơn"

- Yêu cầu (nguyên văn): "2. mở UI chi tiết lên vẫn hiện thiếu thông tin cơ bản để đọc" (ảnh tấm đơn hàng 3003030299 — chỉ có 3 ô số, 3 loại ngày, lỗi, công cụ).
- Thêm khối **Thông tin đơn** ngay dưới 3 ô số: PO (mã + tiêu đề), Người đặt, Ngày tạo · ban hành, Lý do phát sinh, ID CRM, ID đặt hàng, Đơn giá · thành tiền, Ghi chú.
- Thẻ "Trình duyệt đang chặn thông báo" ẩn khi đang mở tấm trượt (trước đè lên nội dung tấm).
- Kiểm thử: typecheck; local PO #9 dòng đầu: khối hiện "PO 3TDO-000002 · Mua linh kiện bảo hành tháng 10/2026 - Kho Đà Nẵng · Người đặt · Ngày tạo · ban hành 13/10/2026 · 13/10/2026…".
- **Đã lên bản thật** 02/12/2026 18:43 · version a9be08ec · commit 54a9338.

## 02/12/2026 — v0.192: Menu Đơn PO — PO tồn trên cùng, PO tổng cuối nhóm

- Yêu cầu (nguyên văn): "PO tồn ưu tiên ở trên, PO tổng dưới cùng ds".
- Đơn PO › Theo dõi: PO tồn · LK tồn · PO chờ tôi · Yêu cầu thay đổi · **PO tổng** (trước: PO tổng đứng đầu nhóm). Điện thoại (hàng viên thuốc) theo cùng thứ tự.
- Kiểm thử: typecheck; local: menu "THEO DÕI | PO tồn 9 | LK tồn 18 | PO chờ tôi 1 | Yêu cầu thay đổi 0 | PO tổng 9 | CẢNH BÁO…".
- **Đã lên bản thật** 02/12/2026 18:40 · version 79c195d7 · commit eb3c8d1.

## 02/12/2026 — v0.191: Hiện sẵn cột Ghi chú / ID CRM / ID đặt hàng ở bảng PO và đơn LK

- Yêu cầu (nguyên văn): "thiếu các cột thông tin như ghi chú trong thông tin PO hơn đơn LK".
- **Trang PO › Linh kiện** và **Đơn PO › LK tồn**: hiện sẵn 3 cột **Ghi chú** (ghi chú dòng, dài thì "…" rê chuột xem đủ), **ID CRM**, **ID đặt hàng** (trước: ẩn trong "Cột ▾" hoặc không có).
- **Danh sách PO** (PO tổng / PO tồn / PO chờ tôi / cảnh báo): hiện sẵn **Kho** + **Ghi chú** (ghi chú PO + ghi chú các dòng); Mã EO, 3TDO, ID CRM, ID đặt hàng, ngày về vẫn ẩn (bật ở Cột ▾, luôn có trong Excel).
- Sửa kèm: bảng PO ở **Điều hành** (Điểm nóng / Theo PO / Duyệt treo) từ v0.184 lỡ hiện thêm 7 cột Excel → ẩn lại cho gọn như demo.
- Dùng khoá cột mới nên người đã lưu "Cột ▾" trước đây vẫn thấy cột mới.
- Kiểm thử: typecheck; local: tiêu đề cột trang PO "… Đơn giá · Ghi chú · ID CRM · ID đặt hàng", LK tồn "… Lỗi · Ghi chú · ID CRM · ID đặt hàng", PO tổng "… Tiền DK · Kho · Ghi chú",
  Điều hành Theo PO trở lại 11 cột gốc.
- **Đã lên bản thật** 02/12/2026 18:28 · version 9894a15e · commit 0802a5c (commit + push trước, deploy là bước riêng sau khi thấy hash commit).

## 02/12/2026 — v0.190: Menu Đơn PO thêm "PO tổng"

- Yêu cầu (nguyên văn): "Menu đơn PO thiếu thẻ PO tổng".
- Đơn PO › Theo dõi thêm mục đầu **PO tổng** (`/eo?chip=tat_ca`): mọi PO kể cả đã đủ hàng, từ chối, đã hủy; số đếm cạnh tên = tổng PO; menu cấp 2 = các mốc tiến trình
  đang có PO (gồm Đủ hàng / Từ chối / Đã hủy); tiêu đề "Đơn PO · PO tổng". PO tồn giữ nguyên (chỉ PO còn tồn).
- Kiểm thử: typecheck; local: menu "PO tổng 9 · PO tồn 9 · LK tồn 18…", bấm PO tổng → đúng mục được chọn, bảng 9/9, dải Tiến trình PO lọc theo mốc.
- **Đã lên bản thật** 02/12/2026 18:2x · version 18249257 · commit bù 9328e7a. **Sai quy trình**: script tài liệu lỗi ở bước SRS nhưng lệnh vẫn chạy tiếp build + deploy TRƯỚC khi commit;
  mã đã deploy = đúng cây làm việc lúc đó (nav.ts, DsPo.tsx, version 0.190) → commit bù ngay sau (commit này), không có thay đổi mã nào khác giữa deploy và commit.
  Từ nay lệnh deploy chỉ chạy khi bước commit thành công (nối bằng `&&`, kiểm tra commit có hash).

## 02/12/2026 — v0.189: Xem giải trình chi tiết từ tấm đơn hàng + ô tìm trên cùng không còn "giấu" dòng âm thầm

- Yêu cầu (nguyên văn): "ở đây thêm nút xem giải trình chi tiết để có thể nhanh chóng xem đủ nội dung giải trình chi tiết" (ảnh tấm đơn hàng, khối Lỗi của dòng) ·
  "2. nhân viên vào xem lk tồn nhưng lại ko nhìn thấy gì cả?" (ảnh trang PO 3TDO-000873: tab Linh kiện "0 / 2 dòng", ô tìm trên cùng đang có "3TDO-000873").
- **Tấm đơn hàng › Lỗi của dòng**: lỗi đã có giải trình hiện thêm khung tóm tắt — nội dung (2 dòng), mã GT-…, người, ngày + nút **Xem giải trình chi tiết ›** mở tấm
  giải trình đầy đủ (nội dung, Do ai, lỗi gì, ảnh, các lỗi / PO được đóng) chồng lên. Hệ thống tự đóng (hết hạn → vi phạm, tự khắc phục…) không có trong Sổ giải trình →
  hiện đủ nội dung tại chỗ, ghi "Hệ thống tự đóng", không có nút.
- **Nguyên nhân "không thấy gì"**: chữ gõ ở ô tìm trên cùng cũng lọc bảng của trang đang mở; trên trang PO các dòng LK không chứa chữ mã PO → 0 dòng, không có dấu hiệu.
  Sửa: (1) bảng dòng LK trang PO có cột ẩn "PO" → gõ mã PO của chính trang vẫn thấy đủ dòng; (2) mọi bảng dùng chung hiện chip **"Ô tìm: “…” ×"** khi ô tìm đang lọc,
  bấm × xoá; (3) bảng trống vì ô tìm → "Không có dòng nào khớp ô tìm “…” · Xoá ô tìm ×".
- Kiểm thử: typecheck; local dữ liệu thật PO #9: gõ mã PO của trang → 3/3 dòng + chip; gõ chữ lạ → 0/3 + thông báo + nút xoá; bấm × → 3/3, ô tìm trống;
  tấm đơn hàng hiện khung giải trình (hệ thống tự đóng: đủ nội dung, không nút); dữ liệu mẫu: nút Xem giải trình chi tiết mở tấm GT chồng lên đúng lớp.
- **Đã lên bản thật** 02/12/2026 18:11 · version 1b98bec8 · commit be1ce2f (tự deploy theo yêu cầu chủ hệ thống).

## 02/12/2026 — v0.188: Nhật ký xử lý — ô tìm + bộ lọc

- Yêu cầu (nguyên văn): "trong nhật ký xử lý, thêm công cụ filter và tìm kiếm nội dung cần tìm".
- Trang PO — khung **Nhật ký xử lý** (cột phải, màn ≥ 1500px) và tab **Nhật ký & trao đổi** dùng chung 1 bộ lọc: ô tìm không dấu (nội dung, người, mã LK, nhiều từ = phải có đủ),
  nhóm **chọn nhiều** có màu + số (Duyệt · Cập nhật · Kế hoạch · Lỗi · Mail & push · Bình luận; trước chỉ chọn 1 và thiếu "Cập nhật"), người thực hiện (chọn nhiều, có số),
  khoảng ngày từ – đến, "x / y" + "Xoá lọc ×"; không khớp → "Không có mục nào khớp bộ lọc / ô tìm".
- Kiểm thử: typecheck; dữ liệu mẫu 1680px: khung phải tìm "push" 1/9, "tran minh" (không dấu) 4/9; tab nhật ký chọn Kế hoạch 2/9, thêm Lỗi 3/9; điện thoại 390 không tràn ngang.
- Câu hỏi kèm "đã xem được ảnh giải trình chưa? gửi tôi 1 mã giải trình có ảnh": phiên làm việc không được phép đọc CSDL bản thật nên chưa lấy được mã GT có ảnh —
  hướng dẫn tự tra: Lỗi PO › Sổ giải trình › cột "Ảnh" sắp giảm dần / lọc từ 1 → bấm dòng → khối "Ảnh minh họa".
- **Đã lên bản thật** 02/12/2026 15:26 · version ce22668e · commit 6ed34d6. Từ đây chủ hệ thống cho phép tự commit + push + deploy, không chờ duyệt bản xem thử ("tự động commit push deploy cho tôi").

## 02/12/2026 — v0.187: Cột Kho sau Tên LK ở mọi bảng linh kiện + sửa tràn bảng màn Nhập AMIS

- Yêu cầu (nguyên văn): "1. các giao diện table bổ sung thêm cột kho sau tên LK." · "bug giao diện:" (ảnh màn Nhập AMIS: bảng "AMIS chưa ghép được EO" tràn ra ngoài thẻ).
- **Cột Kho** ngay sau Tên LK / Linh kiện (lọc chọn nhiều, có trong Excel): trang PO tab Linh kiện (trước là cột ẩn ở cuối), tab Lỗi & giải trình, tab Hàng về MISA
  (thêm cả Tên LK), Đơn PO › LK tồn (chuyển lên sau Tên LK), mọi màn Lỗi PO / Giải trình & nhắc / Đã xử lý (bảng lỗi dùng chung), Việc của tôi, AMIS › Chứng từ chưa khớp.
- **Bug Nhập AMIS**: 2 thẻ "Lịch sử import" + "AMIS chưa ghép được EO" xếp lưới "1fr 1fr" → cột lưới không co nhỏ hơn bảng nên bảng rộng đẩy thẻ phải tràn khỏi màn.
  Sửa: cột co được + bảng cuộn ngang trong thẻ + màn hẹp (< ~1180px vùng nội dung) tự xếp dọc.
- Kiểm thử: typecheck; trình duyệt tự động: Nhập AMIS 1440 / 1280 không tràn ngang (bề rộng trang = màn), 2 thẻ xếp dọc ở 1280; trang PO + LK tồn (dữ liệu mẫu) tiêu đề
  cột "Mã LK · Tên LK · Kho · …". So ảnh demo các màn có bảng linh kiện lệch thêm do cột Kho mới theo yêu cầu (chấp nhận).
- **Đã lên bản thật** 02/12/2026 15:11 · version 8ec03216 · commit fefab1d (chủ hệ thống duyệt "Deploy v0.187").

## 02/12/2026 — Ghi nhận đưa lên bản thật (deploy) v0.182 → v0.186

- Yêu cầu (nguyên văn): "luôn tạo file md theo nguyên tắc push git + deploy đầy đủ".
- Rà lại: các mục v0.177–v0.186 đã ghi nội dung + kiểm thử + bản xem thử, nhưng **chưa ghi lần đưa lên bản thật** sau khi chủ hệ thống duyệt → bổ sung bảng dưới
  (giờ Việt Nam, `wrangler versions deploy <version>@100%`, commit đều đã đẩy `origin` + `etx87` trước khi deploy):

| Phiên bản | Commit | Version Worker | Lên bản thật | Ghi chú |
|---|---|---|---|---|
| v0.182 | 133a9dc | 9d8b0ac8 | 02/12 08:33 | Đợt 6 form & cài đặt |
| v0.183 | 42fedaf | c17879f0 | 02/12 09:30 | Đợt 7 rà toàn bộ + hướng dẫn |
| v0.184 + v0.185 | 68f254e, d36da1e | d7181a43 | 02/12 10:09 | v0.184 (tìm nhanh, Excel PO) chỉ có bản xem thử, lên thật cùng v0.185 |
| v0.186 | d024e35 | 9d7b62a9 | 02/12 10:40 | Việc của tôi toàn bộ |

- Từ nay mỗi lần deploy: ghi ngay 1 dòng "Đã lên bản thật <giờ> · version <id>" vào mục của phiên bản đó (commit + đẩy etx87 / origin).

## 02/12/2026 — v0.186: Việc của tôi — hiện đủ danh sách cho quản lý, thẻ gọn, sửa lỗi khung thẻ

- Yêu cầu (nguyên văn): "1. giao diện bị bug, 2. Thu gọn các ô thông tin này lại để tiết kiệm diện tích. đẩy cao lên 1 chút ben trên trống hơi nhiều" ·
  "3. sao tôi không thấy danh sách" (ảnh: menu Tất cả việc 437, Nhập ngày DK 42, Quá ngày DK 15 nhưng 4 thẻ = 0, bảng trống).
- **Nguyên nhân không thấy danh sách**: từ v0.181 màn mới chỉ gọi `/viec-cua-toi?pham_vi=toi` (dòng CHÍNH MÌNH đặt) trong khi số trên menu (`/viec-can-lam`) với người xem
  toàn bộ (Admin / Theo dõi tiến độ…) đếm TOÀN HỆ THỐNG; ngoài ra "Tất cả việc" cộng mọi loại việc (CEO, AMIS, tài khoản…) và "Giải trình lỗi" = lỗi của riêng mình.
- **Sửa**: màn mặc định **Toàn bộ** với người có quyền xem toàn bộ (người khác backend vẫn chỉ trả việc của mình) + nút **Toàn bộ / Của tôi** trên thanh trên (`?pv=toi`)
  + cột **Người đặt** khi xem toàn bộ. Số menu Việc tôi lấy cùng nguồn với màn: Giải trình lỗi = dòng có lỗi chờ giải trình (theo phạm vi xem), Tất cả việc = tổng các mục con
  (CEO, AMIS, tài khoản chờ duyệt… vẫn ở Tổng quan · Việc của bạn).
- **Bug giao diện**: viền vàng thẻ đang chọn nằm ở khung bọc ngoài nên lệch khỏi thẻ và các thẻ cao thấp khác nhau → viền nằm trên chính thẻ, thẻ bằng nhau.
- **Thẻ gọn**: mỗi thẻ 2 dòng (tên + số · các số phụ nối trên 1 dòng), bỏ khoảng trống trên; điện thoại số phụ tự xuống dòng, không tràn ngang.
- Kiểm thử: typecheck; local dữ liệu thật: nút Toàn bộ / Của tôi gọi đúng `pham_vi`, cột Người đặt, menu Tất cả việc = tổng mục con; dữ liệu mẫu 1440 / 1280 / 390 (ảnh);
  so ảnh demo: Tổng quan không đổi, màn Việc lệch demo 6–8% do thu gọn thẻ theo yêu cầu (chấp nhận).

## 02/12/2026 — (tài liệu, không đổi code): bổ sung SRS_tong_hop.md cho v0.177–v0.185

- Yêu cầu (nguyên văn): "nhớ theo logic tạo các file md rồi push lên etx87".
- Rà bộ tài liệu: nhật ký / TONG_HOP_LOGIC / CLAUDE-full đã cập nhật đủ từng đợt v0.177–v0.185; **SRS_tong_hop.md còn dừng ở 01/12** → bổ sung: yêu cầu "giống 100% demo"
  và tiêu chí nghiệm thu so ảnh, menu hiện hành, tìm nhanh toàn hệ thống, bấm mốc lọc trên trang PO, thẻ tổng hợp không tràn, cột Excel Đơn PO, AMIS 3 tab,
  yêu cầu điện thoại, hướng dẫn sử dụng theo giao diện mới, thẻ thông báo đẩy.
- Đẩy `origin` + `etx87` (ghi rõ etx87).

## 02/12/2026 — v0.185: Bấm mốc luồng PO để lọc + thẻ "Tiền & mốc" không tràn dòng

- Yêu cầu (nguyên văn): "3. cho phép ấn vào ô tròn trên thanh quy trình để tạo filter cho danh sách bên dưới, mục tiền và mốc bị lỗi tràn xong => fix lại tên cho gọn
  hoặc không cho tràn dòng xuống"
- **Trang PO › Tiến trình PO**: bấm 1 ô tròn (G1…G8) = lọc danh sách bên dưới theo bước đó — tab Linh kiện: dòng đang ở bước đó + dòng có lỗi phát sinh ở bước đó;
  tab Lỗi & giải trình: lỗi của bước đó; đang ở tab khác thì chuyển sang Linh kiện. Hiện dải "Đang lọc: Gx · … — n dòng · Bỏ lọc ×"; bấm lại ô tròn = bỏ lọc; đổi PO tự bỏ lọc.
- **Thẻ tổng hợp** (Số lượng / Lỗi / Tiền & mốc — mọi thẻ `.box`): nhãn bên trái không xuống dòng, giá trị dài xuống dòng gọn bên phải (trước: lưới "1fr auto" để giá trị
  dài ép nhãn thành 3–4 dòng). "Người đặt · kho" nhiều kho → kho đầu + "+n" (rê chuột xem đủ).
- Kiểm thử: typecheck; trang PO dữ liệu mẫu: bấm G4 → 2 dòng có lỗi G4, dải lọc + Bỏ lọc; thẻ Tiền & mốc 1440px với giá trị dài như ảnh báo lỗi → nhãn 1 dòng;
  so ảnh demo trang PO / Tổng quan / báo cáo không đổi đáng kể (PO tab Linh kiện 1440: 1,14 → 1,19%, phần lệch đã chấp nhận).

## 02/12/2026 — v0.184: Tìm nhanh toàn hệ thống + thêm cột Excel Đơn PO

- Yêu cầu (nguyên văn): "1. nút tìm kiếm ở góc trên bên phải sẽ hỗ trợ tìm kiếm nhanh toàn hệ thống và trả về kết quả như mã linh kiện, mã PO, mã id.... theo danh sách
  để người dùng chọn 2. đơn PO: file excel tải về anh thêm cột mã PO, Kho, ID CRM, ID Đặt hàng, ghi chú, ngày tạo, ngày..."
- **Tìm nhanh**: gõ ≥ 2 ký tự vào ô tìm trên thanh trên → danh sách xổ xuống chia nhóm: PO (mã EO / 3TDO / tiêu đề / số id PO), Mã linh kiện (mã, mã gốc, tên — kèm số PO / dòng),
  ID CRM, ID đặt hàng (kể cả id dòng "EOI-n"), NCC (số PO), Chứng từ AMIS (số CT). Chọn bằng chuột / chạm hoặc ↑ ↓ + Enter: PO → trang PO; mã LK → popup mã linh kiện (mọi PO
  đã đặt); ID CRM / ID đặt hàng / chứng từ đã khớp → popup dòng đơn hàng; NCC → Đơn PO lọc sẵn NCC đó (`?ncc=`). Ô tìm vẫn lọc bảng của trang hiện tại như cũ.
  Giới hạn: tên / tiêu đề có dấu phải gõ có dấu mới khớp (mã thì không phân biệt hoa thường).
- **Excel Đơn PO** (mọi danh sách PO + bảng PO ở Điều hành): luôn có thêm cột Mã EO, Mã PO (3TDO), Kho, ID CRM, ID đặt hàng, Ghi chú (ghi chú PO + ghi chú dòng),
  Ngày tạo, Ngày ban hành, Ngày DK sớm nhất, Ngày về gần nhất (AMIS) — kể cả khi cột đang ẩn trên bảng (bật hiện được ở "Cột ▾"). Nhiều giá trị trong 1 PO nối bằng ", ".
- Bảng dùng chung: cờ cột `xls` (luôn xuất Excel); cột mới thêm sau lần người dùng lưu "Cột ▾" giữ ẩn theo mặc định.
- Kiểm thử: typecheck; local dữ liệu thật: tìm "lcd" (5 mã LK), "EOI-5" (PO #5 + dòng 5), "minh" (2 PO + NCC → Đơn PO 6 PO đúng NCC), ↓ Enter mở popup, điện thoại chạm mở được;
  tải Excel Đơn PO bằng trình duyệt tự động → đủ 20 cột gồm các cột mới.

## 02/12/2026 — v0.183: "Giống 100% demo" — đợt 7: rà toàn bộ, điện thoại, hướng dẫn sử dụng

- Yêu cầu (nguyên văn): "Deploy and do phase 7". v0.182 (form & cài đặt) đã đưa lên bản thật trước khi làm.
- **So ảnh toàn bộ** 53 cặp màn / tab × 3 khổ (1440 · 1280 · 390) với dữ liệu mẫu: 45 màn ≤ 1% ở cả 3 khổ (đa số 0,00–0,2%). Còn lệch là các phần đã chấp nhận:
  form (Tạo EO, KRF, Nhập AMIS, Cấu hình 4–12%: trường / trạng thái thật khác demo), Phân quyền (ma trận thật nhiều quyền hơn), Danh mục, AMIS chưa khớp / lô
  (demo có nút "Gán vào EO" / "Khôi phục lô" — app chưa có chức năng), trang PO tab Linh kiện 1440 (cột "Lý do PS" thay "Sản phẩm"), Sổ giải trình ("Nhiều PO").
- **Điện thoại (390px)** — kịch bản tự động `_doi_chieu/cong_cu/thu_dien_thoai.py`: không màn nào tràn ngang, thanh việc không che dòng cuối; 9 thao tác chạm
  (mở / đóng BỘ LỌC, lọc cột, chạm thẻ PO → trang PO, đổi tab, tick thẻ LK → thanh việc, ⋯ → Giải trình chung, chuyển menu gốc, menu phụ dạng viên thuốc) đều chạy.
  Sửa: hàng nút lọc nhật ký PO (6 nút) và dòng tệp đính kèm tên dài làm trang rộng ra (kéo thanh việc lệch) → cuộn ngang / xuống dòng; 3 ô Do ai / Người cụ thể /
  Lỗi gì trong giải trình xếp dọc trên điện thoại; chân tấm trượt nhiều nút (tấm đơn hàng) xuống dòng thay vì tràn mép phải; ô lọc cột đóng được bằng Esc.
- **Thẻ "Bật / bật lại thông báo"** (kể cả "Trình duyệt đang chặn thông báo"): đổi sang kiểu thẻ demo và nằm **trên** thanh việc (trước đây che nút ở đáy).
- **Hướng dẫn sử dụng** (`/huong-dan/`): chụp lại 36 ảnh + 8 ảnh mới từ giao diện mới bằng dữ liệu mẫu (công cụ `_doi_chieu/cong_cu/chup_huong_dan.py`);
  thêm mục "Giao diện mới" (5W1H, bảng chỗ cũ → chỗ mới, ảnh điện thoại); viết lại bảng "Vào đâu để…?" và "Màn hình chung"; sửa đường dẫn menu ở 6 trang vai trò
  (LK đặt → Đơn PO › LK tồn, Vi phạm & giải trình → Lỗi PO, popup PO → trang PO, Ca tồn CEO → PO tồn CEO, Nhập AMIS → AMIS…), thêm Lô đã nhập, Danh mục, Sổ giải trình, Yêu cầu thay đổi.
- Kiểm thử: typecheck + build; so ảnh lại các màn bị ảnh hưởng (không đổi); xem hướng dẫn trên trình duyệt (ảnh tải đủ).

## 02/12/2026 — v0.182: "Giống 100% demo" — đợt 6: Form & Cài đặt (Tạo EO, KRF, AMIS, Người dùng, Phân quyền, Danh mục, Cấu hình, ETX)

- Yêu cầu (nguyên văn): "Duyệt, làm đợt 6". v0.181 (Tổng quan, Điều hành, báo cáo) đã đưa lên bản thật trước khi làm.
- **Nhập AMIS**: 3 tab theo demo — Nhập & đối chiếu (thẻ "Các bước" 1-2-3 + ô kéo thả file), **Chứng từ chưa khớp** (bảng chứng từ AMIS có mã phê duyệt nhưng
  không khớp dòng EO + nút Hủy CT), **Lô đã nhập** (bảng lô: tệp, ngày, người nhập, số dòng, trạng thái + Hủy lô). Màn cũ giữ trong mã (`AmisCu`).
- **Người dùng**: bảng Excel dùng chung (Họ tên, Email, Vai trò, Phòng ban, Trạng thái + nút Gán nhân sự ETX / Gmail đăng nhập); bấm dòng = tấm trượt sửa vai trò,
  duyệt, khoá; tick nhiều → duyệt hàng loạt; thanh việc "Duyệt tài khoản" khi có tài khoản chờ duyệt. Tab ETX nhân sự = ghi chú + bảng + nút "↻ Đồng bộ ETX".
- **Phân quyền**: ma trận quyền kiểu demo (✓ / theo giao / —) + ghi chú. **Danh mục**: tab chữ trên thanh trên (Kho · Loại hình EO · Ngưỡng tốc độ · Đối tác & lý do PS),
  mỗi tab 1 bảng Excel + nút "+ Thêm"; bấm dòng = sửa.
- **Tạo / sửa EO, Kế hoạch tuần KRF, Cấu hình hệ thống**: tiêu đề + nút quay lại lên thanh trên, ô nhập / nhãn / thẻ / ghi chú theo kiểu demo (giữ nguyên trường và cách lưu).
- Backend (chỉ đọc): `/etx-nhan-su` cho tải tới 5000 dòng/trang (lọc trên máy), `/reports/amis-khong-eo` trả thêm `id` để hủy chứng từ.
- Kiểm thử: typecheck + build; so ảnh dữ liệu mẫu 10 màn × 3 khổ: Người dùng 0,09–0,29%, ETX 0,01–0,02%, Lô đã nhập 0,35–1,83%, Chưa khớp 0,20–2,58%, Danh mục 1,00–3,12%,
  Phân quyền 1,86–5,25% (ma trận thật nhiều quyền hơn demo). Form (Tạo EO, KRF, Nhập AMIS, Cấu hình) 4–11%: cùng kiểu nhưng trường / trạng thái thật khác demo (đã chấp nhận
  khi duyệt kế hoạch). Demo có "Gán vào EO…" (chứng từ chưa khớp) và "Khôi phục" lô đã hủy — app chưa có API nên không làm nút giả. Dữ liệu thật local: 13 đường dẫn mở đúng,
  không lỗi trình duyệt (403 ở màn Admin khi tài khoản thử không phải Admin là đúng).
- Còn dở (đợt 7): rà toàn bộ khổ điện thoại, đổi kiểu popup "Trình duyệt đang chặn thông báo", cập nhật hướng dẫn người dùng.

## 01/12/2026 — v0.181: "Giống 100% demo" — đợt 5: Tổng quan, Điều hành, 3 báo cáo, Việc của tôi, Yêu cầu thay đổi

- Yêu cầu (nguyên văn): "Duyệt, làm đợt 5". v0.180 (màn lỗi) đã đưa lên bản thật trước khi làm.
- **Tổng quan**: thẻ việc của bạn (giải trình lỗi, nhập ngày DK, push NCC, quá ngày DK, duyệt yêu cầu, PO chờ duyệt + việc khác theo vai trò), 4 ô bảng điều khiển
  (đáp ứng, PO tồn, LK tồn, lỗi chờ GT — bấm mở danh sách), thẻ "PO tồn theo giai đoạn", biểu đồ cột có số "Xu hướng EO 12 tuần / tháng", thanh "Lỗi theo bên".
  "▾ Xem bảng điều khiển chi tiết" = biểu đồ đáp ứng / tồn / xu hướng cũ.
- **Điều hành** (8 tab chữ trên thanh trên): kết luận nhanh + sức khoẻ + luồng PO tồn · trách nhiệm theo giai đoạn · điểm nóng · theo PO · theo người (🔔 nhắc) ·
  theo NCC · nguyên nhân + xu hướng lỗi 8 tuần · duyệt đang treo. Bảng điều hành chi tiết cũ (phạm vi người / NCC / kho, mức ĐỎ / VÀNG) mở từ ≡ BỘ LỌC (`?cu=1`).
- **Báo cáo đặt LK**: Giai đoạn đơn hàng (4 ô + bảng 8 giai đoạn: PO, dòng, SL, trễ hạn, TB giờ LV), Tiến độ tuần (cột kế hoạch vs thực về + bảng theo tuần),
  Lũy kế năm (cột EO lũy kế + bảng theo tháng). Mỗi báo cáo "▾ Xem chi tiết" = báo cáo đầy đủ cũ.
- **Việc của tôi**: cảnh báo việc trễ, 4 thẻ việc (bấm = lọc `?loai=`), bảng mọi việc (việc, PO, LK, NCC, mã lỗi, hạn, còn / trễ giờ LV), tick → giải trình chung,
  thanh việc "Việc gấp nhất · Làm ngay"; bản đầy đủ cũ (soạn push NCC theo nhà cung cấp, chờ NCC…) ở ⋯ (`?cu=1`).
- **Yêu cầu thay đổi**: "Liên quan tôi / Tất cả" (link `?xem=cho_toi` vẫn chạy), 4 ô theo loại (đang chờ · tổng), bảng phiếu (tick → duyệt / từ chối hàng loạt),
  thanh việc "Duyệt yêu cầu" khi có phiếu chờ bạn.
- API mới (chỉ đọc): `/dashboard/xu-huong` (EO tạo mới theo tuần / tháng), `/loi-po/xu-huong` (lỗi nội bộ / đối tác 8 tuần), `/reports/luy-ke-thang?nam=`.
- Kiểm thử: typecheck + build; so ảnh dữ liệu mẫu 14 cặp màn / tab × 3 khổ: 0,00–0,88% (Việc của tôi 0,47–0,88% — số dòng phụ trong thẻ tính từ dữ liệu thật,
  demo ghi số cố định); dữ liệu thật local: 13 đường dẫn (gồm bản cũ `?cu=1`) mở đúng, không lỗi trình duyệt.

## 01/12/2026 — v0.180: "Giống 100% demo" — đợt 4: 14 màn Lỗi & giải trình

- Yêu cầu (nguyên văn): "Duyệt, làm đợt 4". v0.179 (danh sách) đã đưa lên bản thật trước khi làm.
- **Lỗi theo PO** (`pages/LoiTheoPo.tsx` viết lại, 10 menu phụ, đường dẫn như cũ): 4 ô số (PO có lỗi, LK có lỗi, lỗi đối tác, lỗi nội bộ) · dải "PO có lỗi theo giai đoạn
  phát sinh" (Theo giai đoạn, Cần giải trình) · thẻ mã lỗi bấm lọc (Lỗi đối tác / nội bộ) · bảng: Theo PO / giai đoạn = gom PO (tiêu đề, NCC, giai đoạn PO, lỗi gì,
  bên, số lần, chờ GT, hạn GT gần nhất; bấm = trang PO tab Lỗi), Theo LK / mã / ai = bảng tổng hợp (bấm mã → danh sách lỗi mã đó, ai → lỗi người đó, LK → tấm đơn đặt),
  các menu còn lại = danh sách từng lỗi (cột lỗi chung). Cần GT / sắp hết hạn: tick → thanh việc Giải trình (1 nội dung chung theo dòng LK) / Nhắc người chịu lỗi.
- **Giải trình & nhắc / Đã xử lý** (`/vi-pham`, `?tt=xl`): "Lỗi của tôi / Tất cả" + quy tắc + bảng lỗi (cột Bị nhắc / Nội dung giải trình), tick → giải trình chung / nhắc.
  Màn cũ (3 cách xem, mức độ, chi tiết vi phạm) thay bằng bảng + tấm đơn đặt; link cũ `?tt= ?qt= ?ma= ?nguoi=` vẫn lọc.
- **Sổ giải trình**: 4 ô số + bảng (mã, ngày, người, phạm vi, PO, mã lỗi, số lỗi, nguyên nhân, nội dung, ảnh, sớm / trễ); mở 1 lần = tấm theo demo (3 ô số, nguyên nhân,
  nội dung, ảnh, các lỗi được đóng → mở PO). **Bảng mã lỗi**: ghi chú + bảng (mã, tên, bên chịu, giai đoạn, hạn GT, số lần; cột cũ ẩn), bấm mã → danh sách lỗi.
- Dùng chung: `gd/CotLoi.tsx` (cột bảng lỗi). API `/loi-po` thêm `han_gt`, `gt_id`, `gt_nd` mỗi lỗi + `td_eo` (tiêu đề PO).
- CSS `gd/bo-sung.css`: nút / ô nhập `letter-spacing: normal` (Tailwind đặt inherit), `.seg>button` bỏ min-height của theme cũ.
- Kiểm thử: typecheck + build; so ảnh dữ liệu mẫu 14 màn × 3 khổ ≤ 0,8% trừ Sổ giải trình 1,07–1,38% (nhãn phạm vi thật "Nhiều PO" khác demo "Nhóm nhiều PO"); chạy lại
  toàn bộ 87 cặp đã chuyển: lớn nhất 1,38%. Dữ liệu thật local: 8 đường dẫn mở đúng tiêu đề / số dòng, mở 1 lần giải trình được; không lỗi trình duyệt.
- Bảng mã lỗi: hạn GT ghi theo luật thật (16 giờ LV mọi lỗi phải giải trình; mã CEO "—"), demo ghi 24h cho lỗi đối tác.

## 01/12/2026 — v0.179: "Giống 100% demo" — đợt 3: danh sách PO, LK tồn, PO tồn CEO, màn chờ duyệt

- Yêu cầu (nguyên văn): "Duyệt, làm đợt 3". v0.178 (chi tiết PO) đã đưa lên bản thật trước khi làm.
- **Đơn PO** (`/eo?chip=…`, `pages/eo/DsPo.tsx` thay EoListInner ở màn này): PO tồn, PO chờ tôi, PO chờ giải trình, sắp hết hạn GT, tính vi phạm, cần chú ý (+ mọi nhóm cũ
  qua `?chip=`). Thẻ "Tiến trình PO" (bấm mốc = lọc, chấm đỏ = số PO có lỗi chờ GT) + bảng Excel dùng chung, tải đủ danh sách 1 lần. Cột như demo (mã PO, tiêu đề, tiến
  trình, NCC, người đặt, dòng, về / đặt, ngày DK sớm nhất, lỗi chờ GT, cảnh báo CEO, tiền DK) + 11 cột cũ ẩn (bật ở Cột ▾). ≡ BỘ LỌC: kho, đối tác, lý do PS, khoảng ngày,
  chỉ đơn của tôi. PO chờ tôi: tick nhiều → "Duyệt n PO" / Từ chối (1 lý do chung); nút App Nhiệm vụ. PO chờ / sắp hết hạn GT: Giải trình hàng loạt.
- **LK tồn** (`/don-hang`): thẻ "Dòng LK theo 8 giai đoạn" + bảng (PO, mã, tên, giai đoạn + nhãn chờ đổi mã / hủy / thêm sau BH, NCC, kho, người đặt, SL đặt, còn thiếu,
  ngày DK (đỏ quá hạn, ↻ lùi ≥ 3 lần, "Chưa có"), mã lỗi) + mọi cột cũ ẩn. Mặc định = dòng chưa về đủ của PO còn tồn **kể cả PO chưa ban hành** (khớp số menu "LK tồn";
  trước chỉ dòng đã ban hành). Link cũ `?nhom= ?gd= ?ton= …` vẫn lọc (chip "Lọc từ liên kết"). Thanh việc: tick → đã nhắc đối tác / push, giải trình chung, yêu cầu hủy dòng
  (cùng 1 PO); không tick → kế hoạch tuần KRF, import kế hoạch Excel, ngày KRF từ mail. Bấm dòng = tấm "đơn đặt" (dùng chung với trang PO).
- **PO tồn CEO** (`/ca-ceo`): 3 thẻ mã 201 / 202 / 203 (số ca, bấm = lọc) + bảng 1 dòng = 1 ca (PO · mã CEO): lý do, NCC, người đặt, số lần lùi, im lặng, thúc NCC 7 ngày,
  lỗi chờ GT (+ cột ẩn: mức, số dòng, tồn, NCC trả lời, giải trình gần nhất, bị nhắc). ≡ BỘ LỌC: trạng thái ca, mức xử lý, không thúc NCC 7 ngày. Bấm = trang PO.
- **Màn chờ duyệt tài khoản**: thẻ giữa màn theo demo (logo, tiêu đề, lời nhắn, Đăng xuất).
- API `GET /eo`: thêm `tien_dk`, `ndk_som`, `moc_po`, `ceo_ma` (`?ceo=1`); `limit` tối đa 5000. Bỏ trang thử `/thu-giao-dien`.
- Kiểm thử: typecheck + build; so ảnh dữ liệu mẫu 9 màn × 3 khổ: 0,10–0,80% (LK tồn 0,40–0,68%); dữ liệu thật local: Đơn PO, LK tồn (18 dòng = số menu), PO tồn CEO,
  ≡ BỘ LỌC mở, bấm PO → trang PO có ‹ ›, bấm dòng LK → tấm đơn đặt; không lỗi trình duyệt.

## 01/12/2026 — v0.178: "Giống 100% demo" — đợt 2: trang chi tiết PO dựng lại theo demo

- Yêu cầu (nguyên văn): "Duyệt, làm đợt 2" (đợt 2 kế hoạch `../KE_HOACH_GIONG_DEMO_100.md` = chi tiết PO). v0.177 đã đưa lên bản thật trước khi làm.
- **Trang `/eo/:id` viết mới** (`pages/eo/TrangPo.tsx`, bỏ popup cũ EoQuickView ở trang này): thanh trên = nút quay lại · mã PO · ‹ › · 6 tab chữ có số
  (Linh kiện, Hàng về MISA, Lỗi & giải trình, Yêu cầu thay đổi, Tài liệu, Nhật ký & trao đổi; tab đỏ khi có lỗi chờ GT / phiếu chờ duyệt); màn < 1600px
  tự thu cột menu. Thân: thẻ "Tiến trình PO" (luồng 8 mốc: xong xanh + ngày, đang xử lý cam + hạn, chấm đỏ số lỗi; ▾ Xem chi tiết = bảng mốc dọc + người
  phụ trách) → TỔNG HỢP 3 thẻ (Số lượng · Lỗi từ 20/11 · Tiền & mốc) → nội dung tab (bảng Excel dùng chung) → cột Nhật ký xử lý bên phải (≥ 1500px, ẩn / ☰ hiện).
- **Bấm 1 dòng LK** = tấm trượt "đơn đặt": nhãn, 3 ô số, 3 loại ngày, lỗi của dòng, công cụ dòng (kế hoạch nhiều đợt, đã nhắc đối tác, lịch sử, mã LK ở
  các PO, kết thúc sớm, sửa kho / đối tác, sửa SL, thay mã, hủy), nhập ngày dự kiến mới (lưu 1 đợt kế hoạch), duyệt / từ chối dòng thêm sau BH.
- **Thanh việc**: việc gấp nhất của bạn ở PO (phiếu yêu cầu chờ duyệt → duyệt PO → giải trình → nhập ngày DK → đủ hàng / nháp / push NCC); tick nhiều dòng
  → "Đã chọn n" (yêu cầu đổi mã / hủy dòng / đã nhắc đối tác). Mọi thao tác cũ nằm ở ⋯.
- **Mọi hộp thoại** (`ui.tsx Modal`) đổi sang tấm trượt của demo (phải trên máy tính, đáy trên điện thoại); nội dung form giữ nguyên.
- Dữ liệu mẫu (`?mau=1`) thêm chi tiết PO (tái tạo đúng dữ liệu demo vẽ lúc mở PO). Công cụ so ảnh: cố định hạt giống ngẫu nhiên + tắt chuyển động khi chụp.
- Kiểm thử: typecheck + build; so ảnh PO số 2 demo, 6 tab × 3 khổ: 0,46–1,0% (tab Linh kiện 1440: 1,58% — cột "Sản phẩm" của demo đổi thành "Lý do PS"
  vì dòng LK thật không có trường sản phẩm); dữ liệu thật local: PO 1 mở được, bấm dòng mở tấm đơn đặt, hộp sửa SL mở chồng lên đúng lớp.
- Còn dở: ‹ › chuyển PO cần danh sách PO lưu từ màn danh sách (đợt 3); bảng thông báo "Trình duyệt đang chặn thông báo" kiểu cũ còn che thanh việc.

## 01/12/2026 — v0.177: "Giống 100% demo" — đợt 0 (chuẩn bị so ảnh) + đợt 1 (khung + thành phần dùng chung)

- Yêu cầu (nguyên văn): "chưa ok. hãy tự đánh giá từng màn giao diện giữa bản demo và bản thực…" → "lập kế hoạch để giao diện sau chỉnh sửa phải giống 100%
  mẫu demo" → "Duyệt, làm đợt 0+1". Kế hoạch: `../KE_HOACH_GIONG_DEMO_100.md`.
- **Đợt 0 (công cụ, ngoài repo `../_doi_chieu/`)**: ảnh chuẩn 41 màn demo × 3 khổ (1440 / 1280 / 390, 174 ảnh); script sinh `gd/demo.css` từ demo;
  script sinh `gd/mau/demoData.ts` (dữ liệu giả của demo); script so ảnh (chụp app chế độ dữ liệu mẫu, ghép demo | app | vùng khác, % điểm ảnh lệch);
  script đo style 1 phần tử ở cả 2 bên.
- **Chế độ dữ liệu mẫu** `?mau=1` (tắt `?mau=0`): chỉ chạy ở localhost và bản xem thử (*.workers.dev khác bản thật); API có mẫu trả dữ liệu demo,
  không nạp / lưu cache trình duyệt, không hiện popup nhắc / mời bật thông báo / cửa sổ thông tin.
- **Đợt 1 — khung**: `AppShell` viết lại theo ĐÚNG markup demo (`.gd > .app > .nav / .side / .main > .top + .scroll`), CSS = `gd/demo.css` chép nguyên
  từ demo (khung áp toàn app, thành phần chỉ áp trong vùng `.gd-p` = trang đã chuyển). Menu (`nav.ts`) = đúng menu demo: Việc tôi có cột 2 theo loại việc,
  Báo cáo đặt LK thành 3 mục, Đơn PO thêm nhóm Công cụ (Kế hoạch tuần KRF, + Tạo EO mới), AMIS 3 mục, Cài đặt thêm ETX nhân sự + Màn chờ duyệt TK (xem).
  Thanh trên: tiêu đề "Nhóm · Mục", tab chữ (Điều hành), ↻ giờ, ? Giải thích, ô tìm, ≡ BỘ LỌC. Thông báo / tài khoản = tấm trượt phải. Điện thoại
  (< 980px như demo): thanh vàng, hàng viên thuốc, tấm "Chuyển mục". Bỏ CSS khung cũ (shell3 / rail / c2 / thanh-viec / dai-gd).
- **Đợt 1 — thành phần dùng chung** (`frontend/src/gd/`): `Bang.tsx` (bảng Excel của demo: lọc / sắp xếp tiêu đề, chip lọc, ☆ Bộ lọc lưu máy,
  Cột ▾, ↓ Excel, thẻ điện thoại), `Khoi.tsx` (KPI, thẻ việc, biểu đồ cột có số, thanh ngang, thẻ tổng hợp, dải giai đoạn, luồng mốc, nhãn),
  `ThanhTren.tsx` (trang đẩy tiêu đề / tab / bộ lọc lên thanh trên, tấm trượt, thông báo nhanh), `ThanhViec` = markup `.dock` của demo.
- Trang thử `/thu-giao-dien` dựng lại màn "Đơn PO · PO tồn" của demo bằng các thành phần trên.
- Kiểm thử: typecheck + build; so ảnh (chế độ dữ liệu mẫu): trang thử khớp demo 0,10% (1440) / 0,13% (1280) / 0,36% (390) điểm ảnh lệch;
  khung (cột 1 + cột 2 + thanh trên) của 40 màn 0,07–1% (phần lệch còn lại = tab / số đếm của trang chưa chuyển). Trang cũ (Đơn PO, form EO có
  thanh việc) vẫn chạy trong khung mới, máy tính + điện thoại.
- Còn dở (đợt 2–7): nội dung từng trang (chi tiết PO, danh sách, lỗi, tổng quan / điều hành / báo cáo, form / AMIS / cài đặt); trang Việc tôi chưa lọc
  theo `?loai=`; AMIS "Lô đã nhập" (`?tab=lo`) chưa có màn riêng.

## 01/12/2026 — v0.176: Giai đoạn 4 — form EO, Nhập AMIS, Việc của tôi có thanh việc ghim đáy

- Yêu cầu (nguyên văn): "Làm giai đoạn 4" (phương án C: form tạo / sửa EO, Nhập AMIS, Việc của tôi chuyển sang khung mới có thanh việc ghim đáy).
- **Form tạo / sửa EO**: nút Lưu nháp / Gửi trình / Hủy chuyển xuống thanh việc (bước "G1 · Lập EO", vai "Người lập"); thanh ghi luôn **còn thiếu gì để gửi trình**
  (tiêu đề, dòng LK, người duyệt mua, loại hình, phòng ban, nội dung) và hiện lỗi lưu ngay trên thanh.
- **Nhập AMIS**: thêm luồng ngang 3 bước (Tải file → Xem trước & kiểm tra → Ghi nhận hàng về); thanh việc đổi nút chính theo bước: Chọn file › / Nhập dữ liệu ›
  (hoặc Kiểm tra thay đổi › → Xác nhận đồng bộ › khi đồng bộ lại kỳ) / Nhập file khác ›; người không có quyền nhập thấy "Chỉ xem", không có nút chính.
- **Việc của tôi**: thanh việc = việc gấp nhất (giải trình lỗi → việc đã trễ → nhập ngày DK → quá ngày DK → push NCC hôm nay), bấm "Làm ngay" mở đúng việc
  (1 lỗi → form giải trình, nhiều → cuộn tới mục; dòng gấp nhất → form ngày dự kiến); nút / ⋯ nhảy tới từng mục ①–④, ⏳.
- `components/ThanhViec.tsx`: nút chính có trạng thái tắt (`tat`).
- Kiểm thử (local): typecheck + build; form EO trống → thanh liệt kê đủ 6 mục thiếu, bấm Gửi trình → lỗi hiện trên thanh; AMIS bước 1 + luồng 3 bước, tài khoản
  không có quyền nhập → không nút chính (đã sửa); Việc của tôi: không việc → "✓ Không có việc gấp"; giả lập dữ liệu (chỉ trong trình duyệt) 2 lỗi + 1 dòng trễ →
  thanh chọn "④ Giải trình lỗi", nút nhảy "① Nhập ngày DK (2)", "② Push NCC (1)".

## 01/12/2026 — v0.175: Giai đoạn 3 — dải giai đoạn ngang thay cấp 2 menu + Sổ giải trình

- Yêu cầu (nguyên văn): "Làm giai đoạn 3" — theo phương án đã chốt: cấp 2 (giai đoạn / mã lỗi) ra khỏi menu thành dải ngang đầu nội dung; "Các thông tin giải trình,
  tôi cũng cần có giao diện để mở được".
- **Dải giai đoạn** (`AppShell` `DaiGiaiDoan`): cấp 2 của mục menu đang chọn hiện thành dải ngang đầu trang (máy tính + điện thoại), cột 2 / hàng viên thuốc không còn cấp 2.
  Mốc giai đoạn (G1…G8, ✓ Đủ hàng, Từ chối, Đã hủy) = luồng có đường nối, hiện cả mốc 0 (xám), mốc có số vàng nhạt, mốc đang lọc vàng đậm; mã lỗi / mã CEO /
  quy tắc / tab Điều hành / báo cáo = hàng chip (ẩn mục 0 như cũ). Bấm = lọc, bấm lại = bỏ lọc; đường dẫn + số đếm giữ nguyên menu cũ.
- **Sổ giải trình** (`/so-giai-trinh`, menu Lỗi PO › Xử lý; API `GET /vi-pham/so-giai-trinh`, `/so-giai-trinh/:id`): mỗi dòng = 1 lần giải trình (gom bản ghi cùng nhóm:
  cả PO / nhiều lỗi / nhiều dòng), từ mốc 20/11/2026, bỏ hệ thống tự đóng; cột thời điểm, người, phạm vi, PO, Do ai, Lỗi gì, mã lỗi đã đóng, số lỗi, nội dung,
  ảnh, sớm / trễ so với hạn (giờ LV). Mở 1 lần: nội dung đầy đủ, ảnh bằng chứng, bảng các lỗi / PO / LK được đóng. Nút "Mở giải trình ›" ở tab Lỗi trang PO,
  bảng vi phạm popup dòng, màn Giải trình & nhắc (mở được cả lần giải trình trước mốc).
- Kiểm thử (local): typecheck + build; dải giai đoạn ở Đơn PO (lọc G6 / G3, bỏ lọc), Lỗi theo giai đoạn (G1…G8), Lỗi nội bộ (chip mã lỗi); Sổ giải trình gom 3 bản ghi
  cùng nhóm thành 1 lần (2 PO, 3 lỗi, có ảnh); mở từ tab Lỗi trang PO; điện thoại 390px không tràn. (Dữ liệu local: tạm đưa 3 giải trình thử về hôm nay để kiểm.)

## 01/12/2026 — (không đổi code) Chốt: "Sửa mã LK / kho / đối tác" giữ sửa trực tiếp

- Câu hỏi sau v0.174: nút "Sửa mã LK / kho / đối tác" (kế toán sửa nhập sai) có phải qua phiếu duyệt không. Chủ hệ thống (nguyên văn): "Giữ sửa trực tiếp".
- Ghi ngoại lệ vào `TONG_HOP_LOGIC.md` mục 7a và `CLAUDE-full.md`; code giữ nguyên (route `sua-thong-tin` không kiểm `CAN_PHIEU`).

## 01/12/2026 — v0.174: Giai đoạn 2 — phiếu yêu cầu thay đổi đơn + chi tiết PO thành trang + thanh việc ghim đáy

- Yêu cầu (nguyên văn): "Làm giai đoạn 2"; luật đã chốt trước đó: "Giờ đơn hủy PO hoặc hủy LK cần phải thêm bước duyệt của người phê duyệt",
  "Cho phép người tạo đơn LK đổi mã tương đương … yêu cầu thay đổi, hủy... cần lý do, ảnh minh họa nếu có", "Chốt theo đề xuất" (duyệt từ khi gửi trình,
  làm thêm Giảm SL, chờ duyệt thì tạm dừng tính lỗi).
- **Phiếu yêu cầu thay đổi đơn** (migration `0030_yeu_cau_thay_doi.sql`, bảng `eo_yeu_cau`; `routes/yeuCau.ts`; logic áp dụng duy nhất `lib/thayDoiDon.ts`):
  4 loại Hủy PO · Hủy dòng · Đổi mã tương đương · Giảm SL; lý do chọn sẵn + mô tả bắt buộc, ảnh minh họa ≤ 5 (Google Drive); người duyệt = người duyệt mua
  của PO (tự duyệt / chưa có → Admin). Duyệt → hệ thống tự áp dụng; từ chối bắt buộc ý kiến; người gửi rút được khi còn chờ; 1 dòng chỉ 1 phiếu chờ.
  Đường cũ (hủy EO đã gửi trình, hủy dòng, thay mã, giảm SL sau ban hành) chỉ còn cho Admin xử lý khẩn — người khác nhận `CAN_PHIEU` và giao diện tự mở form phiếu.
  EO nháp vẫn sửa / hủy ngay như cũ; tăng SL giữ như cũ.
- **Tạm dừng tính lỗi**: lỗi R1 / R3 / R4 có hạn rơi vào khoảng [gửi phiếu, xử lý phiếu] không ghi; phiếu chờ quá 8h LV → lỗi R5 cho người duyệt (khoá `R5:Y:<id>`),
  phiếu xử lý xong thì lỗi tự đóng như các lỗi chậm duyệt khác.
- **Báo việc**: Việc của tôi / số đỏ menu ("Phiếu yêu cầu thay đổi chờ bạn duyệt", đỏ khi quá 8h), Cổng nhiệm vụ eOffice (loại YC), thông báo + thông báo đẩy
  cho người duyệt khi gửi và cho người gửi khi duyệt / từ chối.
- **Giao diện**: menu Đơn PO › Yêu cầu thay đổi (`/yeu-cau`: Chờ tôi duyệt / Liên quan tôi / Tất cả); chi tiết phiếu có luồng Gửi → Người duyệt mua → Áp dụng,
  trước → sau, lý do, ảnh; tab "Yêu cầu thay đổi" trong chi tiết PO.
- **Chi tiết PO thành trang** `/eo/:id` (`pages/eo/EoChiTiet.tsx`, nội dung giữ `EoQuickView`): mọi chỗ mở PO chuyển sang trang (không còn popup đè danh sách);
  **thanh việc ghim đáy** (`components/ThanhViec.tsx`): bước hiện tại + việc gấp nhất của bạn (duyệt → phiếu chờ duyệt → giải trình → nhập ngày DK → sửa nháp)
  + nút chính vàng; thao tác phụ (Gửi yêu cầu, Copy, Rút về, Kết thúc sớm, Mở lại, Hủy) vào ⋯.
- Kiểm thử (local): typecheck + build; migration local; API: hủy dòng / thay mã / giảm SL trực tiếp → `CAN_PHIEU`; gửi phiếu, trùng dòng → `DANG_CO_PHIEU`,
  thiếu lý do → chặn, tự duyệt → `KHONG_TU_DUYET`; (tạm đổi vai trò local Admin) duyệt đổi mã → mã đổi + giữ mã gốc + nhật ký `YEU_CAU_DUYET` / `REPLACE_PART`,
  duyệt lần 2 → `DA_XU_LY`, từ chối cần ý kiến, rút phiếu; phiếu lùi 3 ngày → lỗi `R5:Y:4` cho người duyệt, rút phiếu → lỗi tự đóng `AUTO:KHAC_PHUC`;
  giao diện 1440 / 1280 / 390px: trang PO, tab phiếu, form phiếu, trang danh sách, thanh việc đúng vị trí, điện thoại không tràn ngang. Trả lại vai trò local.

## 01/12/2026 — v0.173: Giai đoạn 1 chuyển giao diện — khung 3 cột vàng thương hiệu

- Yêu cầu (nguyên văn): "triển khai giai đoạn 1" — theo phương án C đã chốt (`../PHUONG_AN_GIAO_DIEN_3_COT.md`, demo `../demo-full-eo-mua-hang.html`):
  khung 3 cột kiểu Đối soát B2B, menu vàng chủ đạo của app, icon của app, nút bấm vàng hạ tông cho nổi.
- Đã làm (`components/AppShell.tsx` viết lại phần vẽ, giữ nguyên tính số đếm / quyền / mục đang chọn):
  - **Cột 1 thanh icon vàng** (`#FFD43B → #F5B400`): logo app, 5 menu gốc + Cài đặt (Admin) bằng icon của app + nhãn ngắn, số việc của bạn (đỏ đã lỗi / cam sắp lỗi)
    trên icon; đáy: Thông báo, Hướng dẫn, tài khoản, số phiên bản. Popup thông báo / tài khoản mở cạnh thanh icon.
  - **Cột 2 menu phụ** của menu gốc đang chọn, chia nhóm (Lỗi PO: Cách xem · Theo bên · Trạng thái · Xử lý; Đơn PO: Theo dõi · Cảnh báo; Tổng quan: Báo cáo),
    số đếm 3 màu giữ nguyên, cấp 2 (giai đoạn / mã lỗi) vẫn xổ dưới mục đang chọn (giai đoạn 3 chuyển thành dải ngang). Nút « thu gọn / » mở (nhớ trên máy;
    màn < 1100px mặc định thu gọn). Menu không có mục con (Việc của tôi, Nhập AMIS) ẩn cột 2.
  - **Cột 3**: thanh trên chỉ còn tiêu đề + Tải lại + Giải thích số liệu.
  - **Điện thoại (< 768px)**: thanh ứng dụng vàng 1 dòng (logo, tên mục, nút lưới chuyển mục, thông báo, tài khoản) + hàng viên thuốc menu phụ + hàng viên thuốc cấp 2;
    bấm nút lưới mở bảng trượt đáy 6 ô mục (có số việc).
  - `lib/nav.ts`: thêm `ngan` (nhãn dưới icon), `nhom` (nhóm cột 2); 4 menu Cài đặt gộp thành 1 menu gốc "Cài đặt" (vẫn chỉ Admin). Đường dẫn / quyền không đổi.
  - `theme.css`: token `--brand*` (vàng `#F5B400`, chữ mực `#1F2430`); nút chính vàng chữ mực, nút ghost chữ nâu-vàng, vòng focus / ô tick / nút lọc nhanh đang chọn vàng.
    Màu viết thẳng trong từng màn (xanh) đổi dần ở các giai đoạn sau.
- Kiểm thử: typecheck + build qua; chạy local 1440 / 1024 / 390px: đủ mục đúng quyền (KH cung ứng không thấy Cài đặt), nhóm cột 2, mục đang chọn, nút chính vàng
  `rgb(245,180,0)`, cột 2 tự thu ở 1024 + nút mở lại, popup thông báo / tài khoản nằm trong màn hình, điện thoại không tràn ngang, lưới chuyển mục chạy.
- Việc tiếp theo: giai đoạn 2 — chi tiết PO thành trang + thanh việc ghim đáy + phiếu yêu cầu thay đổi đơn.

## 01/12/2026 — v0.172: Hiện ảnh bằng chứng giải trình ở mọi chỗ có giải trình

- Yêu cầu (nguyên văn): "giải trình vi phạm, tôi nhớ là có cả ảnh bằng chứng, sao không thấy hiện ở đâu cả?" → "Sửa ngay"
- Nguyên nhân: ảnh vẫn được tải lên Google Drive và lưu ở cột `hinh_anh` (`tl_giai_trinh`, `tl_lien_he`), nhưng giao diện gần như không hiện:
  chỉ có link chữ nhỏ "📷 tên tệp" trong lịch sử của popup dòng (phải mở rộng mới thấy); màn Vi phạm & giải trình chỉ có ký hiệu "· 📷" không bấm được
  (server chỉ trả cờ `co_anh`); bảng lỗi trong popup PO và bảng vi phạm của popup dòng không hiện ảnh.
- Đã làm: component dùng chung `frontend/src/components/AnhGt.tsx` — ô ảnh thu nhỏ (ảnh Drive công khai qua `drive.google.com/thumbnail`), bấm mở ảnh gốc
  tab mới, nhiều ảnh thì "+N", ảnh không tải được thì giữ ô 📷 bấm được; không làm mở dòng khi bấm trong bảng. `lib/baoCaoLoi.ts` trả thêm `gt_hinh_anh`.
  Gắn vào: Vi phạm & giải trình (cột "Giải trình / lý do", ô thông tin dòng, bảng các lần lỗi) · popup PO tab "Lỗi & giải trình" · popup dòng bảng vi phạm
  · lịch sử dòng (giải trình + liên hệ NCC, thay link chữ).
- Kiểm thử: typecheck + build qua; chạy local (D1 local có 3 giải trình kèm ảnh): API `/api/vi-pham` trả `gt_hinh_anh`, ô ảnh hiện ở màn Đã xử lý và
  tab Lỗi & giải trình của popup PO, thay ảnh thật vào ô hiển thị đúng. Chưa xem được trên dữ liệu thật (cần đăng nhập) — người dùng kiểm sau deploy.

## 30/11/2026 — v0.171: Kết quả đổi khoá VAPID trên production

- Thứ tự đã chạy: khoá bí mật mới vào kho etx87-khoa (`dat-khoa --chi-kho`) → commit + đẩy origin/etx87 → deploy (khoá công khai mới) → cài
  `VAPID_SERVER_PRIVATE_KEY` đọc thẳng từ kho → xoá 2 dòng đăng ký thông báo cũ trong D1 (id ≤ id lớn nhất trước deploy).
- Kiểm thử: khoá bí mật trong kho ký thử 1 thông báo bằng đúng thư viện app dùng → chữ ký JWT hợp lệ với khoá công khai mới; trang chủ 200 và
  bundle đang chạy có đoạn tự kiểm khoá. Chưa thử nhận thông báo thật trên máy người dùng — xác nhận khi người dùng mở app và tự đăng ký lại.

## 30/11/2026 — v0.171: Đổi khoá thông báo đẩy (VAPID) + app tự kiểm khoá, báo người dùng bật lại

- Yêu cầu (nguyên văn): "Làm, đổi cả 4 app" + "sửa code để các app liên quan tự kiểm tra lại 1 mã sai để báo lại người dùng bật cấp quyền lại"
- Lý do: khoá bí mật VAPID đang chạy trên Cloudflare không có bản gốc trong kho khoá etx87-khoa (Trợ lý Mây báo 30/11), Cloudflare không cho đọc lại →
  sinh cặp khoá mới: bản gốc vào kho trước (`dat-khoa`), rồi mới cài lên Cloudflare. Khoá công khai mới ghi trong `wrangler.jsonc`.
- Đã làm: `frontend/src/hooks/usePushNotifications.ts` mỗi lần mở app tự KIỂM KHOÁ: đăng ký trên máy gắn khoá công khai khác khoá server
  (`/api/push/vapid-public-key`) → tự huỷ đăng ký cũ + đăng ký lại bằng khoá mới (đã có quyền thì không hỏi lại). Không tự sửa được (quyền bị thu hồi /
  bị chặn, đăng ký lỗi) → `components/BatLaiThongBao.tsx`: thẻ đáy màn hình "Thông báo trên máy này đã ngừng" + nút "Bật lại thông báo" / "Để sau"
  (ẩn trong phiên; mở app lần sau vẫn nhắc tới khi bật lại hoặc tự tắt). Bấm bật khi máy còn đăng ký khoá cũ → huỷ trước rồi đăng ký mới (trước đây
  trình duyệt từ chối hoặc dùng lại đăng ký cũ). Nhiều chỗ dùng hook chỉ kiểm 1 lần / trang và đồng bộ trạng thái cho nhau.
- Dọn dữ liệu: sau deploy xoá các dòng đăng ký thông báo tạo trước lần đổi khoá trong D1 (đã vô hiệu, gửi tới đều bị từ chối).
- Kiểm thử: build + typecheck frontend qua; khoá bí mật đọc lại từ kho suy ra đúng khoá công khai mới. Kết quả sau deploy ghi ở mục kế tiếp.
- Ảnh hưởng người dùng: ai mở app sau khi đổi sẽ tự đăng ký lại; người chưa mở app sẽ không nhận thông báo đẩy cho tới lần mở kế tiếp.

## 30/11/2026 — v0.170: Mốc cam / đỏ theo giờ làm việc — đỏ = nửa sau của hạn, tối đa 8 giờ; tím = quá hạn

- Yêu cầu (nguyên văn): "tính theo giờ làm việc, chia cam và đỏ thành 2 mốc bằng nhau, nhưng mốc đỏ ko quá 8h. (chỉ cảnh báo trước tối đa 1 ngày)"
- Đã làm: lỗi chờ giải trình chia theo giờ làm việc còn lại tới hạn: còn > min(½ hạn, 8 giờ LV) = **cam "Cần giải trình"**; còn ≤ mốc đó = **đỏ "Sắp hết hạn GT"**;
  đã quá hạn (kể cả lúc hệ thống chưa kịp chốt) = **tím "Tính vi phạm"**. Hạn 16 giờ → đỏ khi còn ≤ 8 giờ; hạn 56 giờ (lỗi trước 24/11) → đỏ khi còn ≤ 8 giờ.
  Backend `nguongDo(moc)` (lib/theoDoi), `dsLoiDayDu` thêm `sap_het`; `ttLoi` QUA_HAN = sắp hết hạn; VpPo `qua_han` = vi phạm gộp đang chờ có lỗi sắp hết hạn, `chot` = mọi quá hạn;
  chip po_cho_gt = còn chờ mà chưa tới mốc đỏ. FE `nguongDo` (lib/giaiTrinh) + trangThaiGt; BangLoiTheoBuoc, ViPham (`sap_het`), tên menu / ô số / chip: "Sắp hết hạn GT",
  "PO sắp hết hạn GT". Bấm dòng cam / đỏ mở giải trình (tím đã chốt thì không).
- 5W1H: Who — người giải trình, quản lý. When — trong hạn giải trình. Where — bảng lỗi các popup, màn Giải trình & nhắc, menu Lỗi theo PO / Đơn PO. What — đỏ là cảnh báo
  trước hạn tối đa 1 ngày làm việc (8 giờ); cam là còn thong thả; tím là đã quá hạn. Why — bản trước đỏ = "quá hạn chưa chốt" chỉ tồn tại ≤ 1 giờ nên vô nghĩa.
  How — thấy đỏ thì giải trình ngay trong ngày; bấm dòng để mở giải trình.
- Kiểm thử: typecheck; local thêm tạm 2 lỗi R3 (mốc vừa xong → cam; mốc 13:00 thứ 6 → còn < 8 giờ LV → đỏ): /api/loi-po/dem CHO 1, QUA_HAN 1, VI_PHAM 6; ô số Cần GT 1 cam,
  Sắp hết hạn GT 1 đỏ, Tính vi phạm 10 tím; popup đơn hàng CAM-A52-TRUOC: dòng G4 đỏ "Sắp hết hạn", G3 / G6 tím. Đã xoá 2 lỗi thử. Số menu Đơn PO dùng bộ đệm tóm tắt PO
  (làm mới khi có thao tác ghi) nên chưa kiểm được trên local bằng dữ liệu chèn tay.

## 30/11/2026 — v0.169: Ba màu trạng thái lỗi — cam chờ giải trình · đỏ quá hạn giải trình · tím tính vi phạm

- Yêu cầu (nguyên văn): "vậy thì đổi thành 3 màu: chờ giải trình: cam, quá hạn giải trình: đỏ. tính vi phạm: tím" — chốt áp ở menu Đơn PO, trạng thái trong bảng lỗi, menu Lỗi theo PO.
- Đã làm:
  - Tách trạng thái: CẦN GT (còn hạn, cam) · QUÁ HẠN GT (đã quá hạn, hệ thống chưa chốt — vẫn giải trình được, đỏ) · TÍNH VI PHẠM (đã chốt AUTO:QUA_HAN, tím).
    FE `lib/giaiTrinh` TrangThaiGt thêm `QUA_HAN`, `MAU_LOI`; huy hiệu `.badge.tim`; dòng bảng `r-qua` (đỏ) / `r-vp` (tím).
  - Bảng lỗi: bảng vi phạm popup đơn hàng (cột Trạng thái + Chốt: Chưa chốt / Quá hạn / Tính VP), tab Lỗi popup PO, lịch sử dòng, màn Giải trình & nhắc
    (huy hiệu, ô số "Quá hạn GT" + "Tính vi phạm", bộ lọc trạng thái). Bấm dòng Cần GT / Quá hạn GT → mở giải trình.
  - Lỗi theo PO: backend `ttLoi` thêm QUA_HAN; ô số Cần GT (cam) · Quá hạn GT (đỏ) · Tính vi phạm (tím); menu Cần giải trình (cam) · **Quá hạn giải trình** (mới, đỏ) ·
    **Tính vi phạm** (đổi tên từ "Vi phạm (hết hạn)", tím). Số menu có màu (`NavCon.mau`).
  - Đơn PO: thay "Lỗi đối tác / Lỗi nội bộ" (đã có ở Lỗi theo PO) bằng **PO chờ giải trình** (cam) · **PO quá hạn giải trình** (đỏ) · **PO tính vi phạm** (tím)
    (`/api/eo/dem` chip po_cho_gt / po_qua_han / po_tinh_vp, VpPo thêm qua_han / chot); "PO đang vi phạm" (cách tính dòng đỏ: quá ngày DK, trễ nhập ngày DK, im lặng,
    CEO…) đổi tên **PO cần chú ý**, số xám.
- Lưu ý: hệ thống tự chốt tính vi phạm ở lần quét kế tiếp sau khi hết hạn (mỗi giờ + khi mở màn lỗi) → trạng thái ĐỎ "quá hạn chưa chốt" thực tế chỉ kéo dài ≤ ~1 giờ,
  số đỏ thường = 0. Muốn đỏ có ý nghĩa hơn cần đổi luật (cho giải trình muộn N giờ trước khi chốt) — chưa làm, chờ chủ hệ thống quyết.
- 5W1H: Who — người giải trình, quản lý. When — xem lỗi / PO. Where — bảng lỗi các popup, màn Giải trình & nhắc, menu Lỗi theo PO, menu Đơn PO. What — 3 màu cho 3 mức:
  còn kịp (cam), trễ chưa chốt (đỏ), đã thành vi phạm (tím). Why — "PO đang vi phạm" trộn cảnh báo với lỗi thật, số không khớp đối tác + nội bộ. How — nhìn màu; cam / đỏ thì
  bấm dòng để giải trình; tím là đã chốt, không giải trình được nữa.
- Ghi chú phiên bản: code đã deploy trong commit "v0.165: 3 mau…" (trùng số với phiên song song đã lên v0.168) → đánh lại số v0.169.
- Kiểm thử: typecheck; local: /api/loi-po/dem VI_PHAM 6; /api/eo/dem po_tinh_vp 6, po_cho_gt 0, po_qua_han 0, po_do 2; màn Lỗi theo PO ô Cần GT cam 0 · Quá hạn đỏ 0 ·
  Tính vi phạm tím 10, menu "Tính vi phạm 6" tím, cột Giải trình "Tính vi phạm · 3" tím; menu Đơn PO "PO tính vi phạm 6" tím, "PO cần chú ý 2" xám.
  Chưa thấy trạng thái đỏ trên local (không có lỗi trong khoảng quá hạn chưa chốt).

## 30/11/2026 — v0.168: Lọc nhanh "Cần quan tâm" trong popup PO

- Yêu cầu (nguyên văn): "ở mục bên trái, mỗi PO sẽ có 1 fiter cần quan tâm, để sẵn filter đó để người dùng click vào để lọc nhanh (nếu 9 đơn chờ duyệt - tạo sẵn filter "Đơn chờ duyệt")"
- Đã làm: cột Lọc bên trái tab Linh kiện thêm nhóm **Cần quan tâm** — hệ thống tự tạo sẵn nút lọc theo tình hình từng PO, mỗi nút có số dòng (và số trễ):
  Đơn chờ duyệt · Dòng thêm chờ duyệt · Lỗi chờ giải trình · Quá ngày DK, chưa có MISA · Chưa có kế hoạch · Chờ gửi đơn NCC / Chờ NCC báo ngày DK / Chờ giao hàng / Chờ nhập kho /
  Giao bù đến đủ… Chỉ hiện nút có số > 0. Bấm 1 nút = lọc; bấm thêm nút khác = gộp (HOẶC); bấm lại / × = bỏ. Bộ lọc cũ chuyển xuống nhóm "Khác".
- 5W1H: Who — mọi người mở popup PO (người duyệt, NV đặt hàng, theo dõi, kho). When — mở PO để xử lý việc. Where — popup PO › tab Linh kiện › cột Lọc bên trái, nhóm "Cần quan tâm".
  What — 1 bấm ra ngay các dòng cần xử lý theo từng tình huống. Why — PO nhiều dòng (vd 123 LK), phải tự dò cột giai đoạn / ngày mới thấy dòng cần xử lý.
  How — bấm nút (vd "Đơn chờ duyệt 9"); bấm thêm nút khác để gộp; × hoặc "Xoá lọc" để bỏ; rê chuột nút xem giải thích.
- Kiểm thử: typecheck; local 3TDO-000001 hiện 5 nút (Đơn chờ duyệt 1 · 1 trễ, Dòng thêm chờ duyệt 1, Quá ngày DK chưa có MISA 4, Chờ giao hàng 1, Giao bù đến đủ 2);
  bấm "Đơn chờ duyệt" còn 1 dòng, thêm "Quá ngày DK…" ra 4 dòng (gộp).

## 30/11/2026 — v0.167: Xổ kế hoạch gọn, bấm dòng để sửa; luồng quy trình thấp một nửa

- Yêu cầu (nguyên văn): "1. rút gọn lại tiêu đề + dòng kế hoạch. gọn, dễ nhìn. ấn vào dòng để sửa. trong nút chức năng "..." thêm chức năng thêm đợt kế hoạch 2. rút gọn luồng quy trình => trên ảnh. rút ngắn lại 1 nửa độ cao như hiện tại. => tự căn chỉnh, đến khi nào hợp lý thì thôi"
- Đã làm: (1) khung xổ kế hoạch ở tab Linh kiện: tiêu đề còn 1 dòng ngắn; bảng đợt gọn (NM → Dự kiến · SL · So MISA · Trạng thái ngắn · Phiếu MISA · Ghi chú · Cập nhật),
  dòng thấp; bấm 1 đợt = mở sửa đợt đó; menu ⋯ của dòng LK có "Thêm đợt kế hoạch". (2) luồng quy trình 8 bước thu gọn: mốc nhỏ, tên bước 1 dòng, nút "Xem chi tiết"
  sang phải — cao ~64px thay ~125px.
- 5W1H: Who — người lập / sửa kế hoạch hàng về, người xem PO. When — theo dõi PO sau ban hành. Where — popup PO › tab Linh kiện (nút ▾, nút ⋯) và luồng quy trình đầu popup.
  What — xem kế hoạch gọn, sửa bằng 1 cú bấm; luồng quy trình chiếm ít chỗ hơn để bảng dài hơn. Why — khung cũ nhiều chữ, nút sửa không trỏ đúng đợt; luồng quy trình quá cao.
  How — bấm ▾ xem đợt, bấm dòng đợt để sửa; ⋯ › Thêm đợt kế hoạch (chỉ hiện khi tổng SL kế hoạch còn nhỏ hơn SL đặt); rê chuột mốc quy trình để xem tên bước đầy đủ.
- Kiểm thử: typecheck; local 3TDO-000002 bấm đợt mở "Sửa đợt hàng về"; 3TDO-000001 menu ⋯ chỉ dòng MIC-IP12 (chưa có KH) có "Thêm đợt kế hoạch"; luồng quy trình đo 64px.

## 30/11/2026 — v0.166: Tiêu đề popup "Đặt LK: … của PO …" và "Đơn PO: …"

- Yêu cầu (nguyên văn): "1. sửa tên Đơn hàng xxxxx = Đặt LK: xxxxx của PO xxxxxx 2. UI PO: tô đậm mã PO "Đơn PO: xxxxx"."
- Đã làm: popup đơn đặt (1 dòng LK) đổi tiêu đề "Đơn hàng <mã LK>" → "Đặt LK: <mã LK> của PO <mã PO>" (mã PO bấm mở popup PO); popup PO thêm nhãn "Đơn PO:" trước mã PO, mã PO đậm hơn.
- 5W1H: Who — mọi người mở popup. When — xem chi tiết đơn đặt / PO. Where — tiêu đề 2 popup. What — nhìn tiêu đề biết ngay đang xem đặt LK nào thuộc PO nào. Why — chữ "Đơn hàng" dễ nhầm với PO.
  How — mở popup như cũ; bấm mã PO trên tiêu đề đơn đặt để mở PO.
- Kiểm thử: typecheck; local 3TDO-000002 — popup PO "Đơn PO: 3TDO-000002", popup đơn đặt "Đặt LK: PIN-A52-3T của PO 3TDO-000002".

## 30/11/2026 — v0.165: Tách kế hoạch và hàng về trong popup PO

- Yêu cầu (nguyên văn): "1. tách kế hoạch và hàng về ra. Tab linh kiện, thêm 1 nút sổ xuống bên cạnh nút "...". ấn sổ xuống để xem các kế hoạch về đang có, kết quả so với
  misa, trạng thái misa khớp, đã về x/y thiếu z. chưa thấy đơn misa. đã hủy, ghi chú, ngày tạo, ngày sửa. 2. bỏ tab kế hoạch. tab hàng về hiện danh sách misa liên quan đến PO
  này. hiện sẵn ds có vấn đề. ẩn ds chuẩn có khớp. muốn xem thì ấn xem thêm. đầy đủ công cụ filter, tìm kiến. lọc..."
- Đã làm:
  1. Tab Linh kiện: nút **▾ (số đợt)** cạnh ⋯ mỗi dòng → xổ bảng các đợt kế hoạch: ngày NM, ngày dự kiến, SL KH, kết quả so MISA "đã về x/y · thiếu z",
     trạng thái MISA (khớp đủ / về một phần / quá ngày chưa thấy phiếu MISA / chưa tới ngày / đã hủy), phiếu MISA tính cho đợt, ghi chú, ngày tạo, ngày sửa / hủy + người;
     dòng "Về ngoài kế hoạch" nếu về vượt tổng KH; nút Sửa ngày / đợt, Thêm đợt. Import KH Excel / Mẫu KH lên thanh công cụ tab Linh kiện.
  2. Bỏ tab "Kế hoạch & hàng về" → tab **Hàng về MISA**: mọi phiếu MISA liên quan PO, hiện sẵn phiếu có vấn đề (ngoài kế hoạch, vượt SL đặt, dòng đã hủy vẫn nhập,
     không khớp dòng, đã hủy đồng bộ), ẩn phiếu khớp chuẩn (nút "Xem thêm n phiếu khớp chuẩn"); lọc / sắp xếp kiểu Excel từng cột, ô tìm chung, tải Excel;
     nút "⏰ n đợt KH quá ngày chưa thấy phiếu MISA" mở tab Linh kiện lọc + xổ sẵn các dòng đó.
- 5W1H: Who — NV đặt hàng, theo dõi tiến độ, kho, kế toán, lãnh đạo xem PO. When — theo dõi hàng về sau ban hành. Where — popup PO › tab Linh kiện (nút ▾) và tab Hàng về MISA.
  What — xem kế hoạch từng dòng đối chiếu MISA ngay tại dòng; danh sách phiếu MISA lọc sẵn phiếu lỗi. Why — tab cũ trộn kế hoạch với hàng về, khó thấy đợt nào chưa về /
  phiếu nào sai. How — bấm ▾ ở dòng LK; vào tab Hàng về MISA xem phiếu có vấn đề, bấm "Xem thêm" để thấy phiếu chuẩn, lọc cột bằng icon phễu.
- Kiểm thử: typecheck; local PO 3TDO-000001 (4 phiếu: 1 không khớp dòng, 3 khớp; 6 đợt quá ngày chưa thấy MISA → bấm lọc 4 dòng, xổ sẵn) và 3TDO-000002
  (dòng có 2 đợt đã hủy hiện mờ "Hủy dd/mm · người"; đợt chia phiếu FIFO đúng); không lỗi console.

## 30/11/2026 — v0.164: Gộp menu "Vi phạm & GT" vào "Lỗi theo PO"

- Yêu cầu (nguyên văn): "Có, gộp lại" (gộp menu Vi phạm & GT vào Lỗi theo PO).
- Đã làm: bỏ menu gốc "Vi phạm & GT". Mục trùng (Cần giải trình, Vi phạm hết hạn, Lỗi đối tác / nội bộ, Tổng hợp theo mã lỗi) dùng bản của Lỗi theo PO.
  Phần chỉ màn `/vi-pham` có chuyển vào Lỗi theo PO: **Giải trình & nhắc** (`/vi-pham` — giải trình hàng loạt, nhắc nhở, mức độ, chốt vi phạm; cấp 2 = loại lỗi),
  **Đã xử lý** (`/vi-pham?tt=xl`), **Bảng mã lỗi** (`/ma-loi`). Trang `/vi-pham` đổi tiêu đề "Giải trình & nhắc lỗi"; popup nhắc giải trình nút "Mở danh sách giải trình".
  Số đỏ "lỗi của bạn cần giải trình" giờ gắn vào menu gốc Lỗi theo PO. Không đổi dữ liệu / quyền / API.
- 5W1H: Who — mọi người dùng. When — xem / xử lý lỗi. Where — menu trái › Lỗi theo PO. What — 1 chỗ duy nhất cho lỗi: xem theo PO / LK / mã / người / giai đoạn và
  giải trình, nhắc, xem đã xử lý. Why — 2 menu cùng dữ liệu, trùng mục, người dùng không biết vào đâu. How — Lỗi theo PO › Giải trình & nhắc để giải trình hàng loạt / nhắc;
  link cũ `/vi-pham…` vẫn mở được.
- Kiểm thử: typecheck; local /vi-pham: menu không còn "Vi phạm & GT", Lỗi theo PO có Giải trình & nhắc (sáng, cấp 2 G2–G3 / G4 / G5 / G6 / Lỗi ghi tay), Đã xử lý, Bảng mã lỗi;
  tiêu đề "Giải trình & nhắc lỗi".

## 30/11/2026 — v0.163: Menu — Tổng quan lên đầu, đếm đủ menu Lỗi theo PO, Đơn PO đổi tên PO tồn / LK tồn / PO đang vi phạm

- Yêu cầu (nguyên văn): "1. lỗi theo PO sao không hiện đếm ca 2. Tổng quan đẩy lên trên cùng. 3. Theo PO => đơn PO => đổi tên "PO tồn (x13)" - "Theo lk" => "LK tồn (x24)"
  => PO tồn CEO (x3) đếm theo PO. PO cảnh báo nghĩa là gì => PO đang vi phạm 4. Vi phạm và giải trình có phải đang trùng với ds trong Lỗi theo PO không?"
- Đã làm:
  1. Lỗi theo PO: menu gốc hiện số PO khi thu gọn; Theo giai đoạn = số PO, Theo linh kiện = số LK có lỗi, Theo mã lỗi = số mã lỗi, Theo ai lỗi = số người / NCC lỗi
     (`/api/loi-po/dem` khoá `#lk`, `#ma`, `#ai`).
  2. Menu Tổng quan lên trên cùng.
  3. Đơn PO: "Theo PO" → **PO tồn** (số PO còn tồn), "Theo LK" → **LK tồn** (số dòng LK chưa về đủ của PO còn tồn, `/api/eo/dem` `lk_ton`); **PO tồn CEO** đếm số PO có ca CEO
     đang mở (trước: PO có `vp.tt = CEO`; Việc cần làm trước đếm số ca = PO × loại lý do); "PO cảnh báo" → **PO đang vi phạm** (cùng định nghĩa: PO có dòng đỏ — quá ngày DK,
     trễ nhập ngày DK, lỗi chờ giải trình quá lâu, im lặng ≥ 7 ngày, cấp CEO). Tiêu đề trang Đơn hàng → "Đơn PO · LK tồn".
  4. Trả lời (không đổi code): Vi phạm & GT và Lỗi theo PO dùng chung dữ liệu lỗi (`tl_loi`) nên có trùng menu (Cần giải trình, Vi phạm, Lỗi đối tác / nội bộ).
     Khác: Vi phạm & GT là nơi XỬ LÝ (giải trình hàng loạt, nhắc, mức độ, chốt vi phạm, mục Đã xử lý); Lỗi theo PO là nơi XEM / PHÂN TÍCH (theo PO, LK, mã, người, giai đoạn).
- 5W1H: Who — mọi người dùng. When — mở menu. Where — menu trái. What — số đếm đủ cho từng mục, tên mục nói đúng nội dung (tồn / đang vi phạm), CEO đếm theo PO.
  Why — mục không có số khó biết có gì; tên "Theo PO / PO cảnh báo" không rõ nghĩa; CEO đếm theo ca làm số lớn hơn số PO thật. How — đọc số cạnh menu, bấm để mở danh sách.
- Kiểm thử: typecheck; local: menu Tổng quan đầu tiên; Lỗi theo PO 6 (thu gọn), Theo giai đoạn 6, Theo linh kiện 8, Theo mã lỗi 2, Theo ai lỗi 6;
  Đơn PO: PO tồn 9, LK tồn 18, PO tồn CEO 0, PO đang vi phạm 2.

## 30/11/2026 — v0.162: Bấm dòng lỗi chờ → mở giải trình · menu Lỗi theo PO đếm số PO

- Yêu cầu (nguyên văn): "1. dòng chưa lỗi cần giải trình, ấn vào mở UI giải trình luôn 2. Lỗi theo PO thì đếm PO, không đếm đơn đặt LK"
- Đã làm: (1) Bảng Danh sách vi phạm (popup đơn hàng) + tab Lỗi & giải trình (popup PO): bấm dòng Cần GT / vi phạm hết hạn → mở hộp giải trình ngay
  (popup PO: lỗi nhiều dòng → giải trình chung cả PO); dòng chờ tô cam. (2) `GET /api/loi-po/dem` đếm SỐ PO khác nhau cho mọi khoá menu (tổng, đối tác / nội bộ,
  mã lỗi, giai đoạn, Cần giải trình, Vi phạm) — trước đếm số lần lỗi. Ô số trên màn Lỗi theo PO vẫn là số lần (kèm số PO).
- 5W1H: Who — người phải giải trình; người xem menu Lỗi theo PO. When — thấy lỗi cần giải trình; nhìn menu để biết bao nhiêu PO vướng. Where — popup đơn hàng / PO; menu trái
  Lỗi theo PO. What — 1 cú bấm vào dòng là giải trình; số menu = số PO, khớp tên "Lỗi theo PO". Why — phải tìm nút Giải trình ở góc; số menu trước đếm từng lần lỗi của
  từng dòng LK nên rất lớn (498) và không khớp số PO. How — bấm dòng tô cam → nhập giải trình → Lưu.
- Kiểm thử: typecheck; local: /api/loi-po/dem tổng 6 (= 6 PO, ô trên màn "10 lần · 6 PO"), CHO 6, CHO|gd|G6 2; EO 9 › CAM-A52-TRUOC bấm dòng Cần GT → mở
  "Giải trình — CAM-A52-TRUOC (3TDO-000002)".

## 30/11/2026 — v0.161: Số trên mốc = lỗi chờ giải trình · bấm mốc lọc bảng · gộp lỗi đã xử lý · hộp Ngày hàng về gọn

- Yêu cầu (nguyên văn): "trong luồng hiện số trên đầu này là cái gì vậy? tôi thấy nó báo đỏ, click vào thì chẳng hiểu báo đỏ cái gì, cần giải trình cái gì?" → "Có, sửa đi";
  "các vi phạm đã bỏ, hoặc đã giải trình xong, gộp lại (cần thì người dùng mở rộng ra xem cho gọn => tập trung vào các vấn đề còn vướng mắc";
  "sửa lại UI giao diện này: đơn giản hóa nó đi cho dễ nhìn và tập trung vào cái người dùng quan tâm. hiện tại khó tập trung vào cái tôi muốn biết tôi phải làm gì quá" (hộp Ngày hàng về).
- Đã làm:
  - Luồng quy trình (`TienTrinh` QuyTrinh): số đỏ trên mốc CHỈ đếm lỗi CHỜ giải trình (trước: tổng mọi lỗi kể cả đã GT / tự khắc phục / lỗi cũ trước 20/11 bị bỏ);
    rê chuột ghi "n lỗi CHỜ GIẢI TRÌNH · m lỗi đã xử lý"; popup PO bấm mốc ưu tiên lọc dòng có lỗi chờ.
  - Popup đơn hàng: bấm mốc → bảng Danh sách vi phạm lọc theo giai đoạn đó (chip "Giai đoạn Gx ×", bấm lại / × để bỏ), dòng Cần GT / Vi phạm tô cam.
  - Bảng vi phạm (popup đơn hàng) + tab Lỗi & giải trình (popup PO): mặc định chỉ hiện lỗi CÒN VƯỚNG (cần GT, vi phạm hết hạn, cấp CEO, đang trễ);
    lỗi đã GT / tự khắc phục / bỏ cũ / trễ đã xong gộp sau nút "▾ Xem n lỗi đã xử lý".
  - Hộp Ngày hàng về (`NgayHangVeModal`): 1 dòng "bạn cần làm gì" (đỏ đã trễ / cam còn hạn + hạn / xanh không cần làm) → ô nhập ngay dưới (ẩn khi đủ kế hoạch,
    QUÁ NGÀY DK thì mở sẵn ô sửa đúng đợt quá hạn "Nhập ngày dự kiến MỚI cho đợt n") → hàng tóm tắt 3 loại ngày (giải thích trong ⓘ) → bảng đợt (chỉ khi có)
    → phiếu nhập AMIS gộp sau nút. Mail KRF: "NCC đã báo qua mail … — Dùng ngày này". Logic lưu / sửa / xoá không đổi.
- 5W1H: Who — người đặt, người giải trình, người theo dõi. When — mở popup đơn hàng / PO, nhập ngày dự kiến. Where — luồng quy trình, Danh sách vi phạm, tab Lỗi & giải trình,
  hộp Ngày hàng về. What — chỉ thấy cái còn phải làm, bấm mốc thấy đúng lỗi của bước, hộp ngày nói rõ việc + hạn. Why — số đỏ đếm cả lỗi đã xong, bấm không ra gì,
  hộp ngày dàn trải 3 thẻ + 2 bảng rỗng khó biết phải làm gì. How — bấm mốc đỏ → xem lỗi Cần GT → Giải trình; mở hộp ngày → làm theo dòng màu → Lưu.
- Kiểm thử: typecheck; local EO 9 / CAM-A52-TRUOC: mốc G3 1, G6 1 (lỗi đã xử lý không còn đếm); bảng vi phạm 2 dòng còn vướng + "Xem 1 lỗi đã xử lý"; bấm G6 → 1 dòng Cần GT
  + chip "Giai đoạn G6 ×"; hộp ngày: dòng cam "Đã quá ngày dự kiến 27/10/2026…", ô "Nhập ngày dự kiến MỚI cho đợt 2 (cũ 27/10/2026)" mở sẵn.

## 30/11/2026 — v0.160: Hai màu nhắc việc — ĐỎ = đã thành lỗi, CAM = sắp thành lỗi

- Yêu cầu (nguyên văn): "vậy thì cần có 2 màu, lỗi rồi cần giải trình (1) màu đỏ, đang chờ giải trình (1) màu cam". Chốt khi hỏi lại:
  đỏ = lỗi (đã ghi lỗi, cần giải trình), cam = sắp lỗi (việc còn hạn); áp ở menu trái, nút Giải trình, Việc của tôi.
- Đã làm:
  - Backend `viec-can-lam`: mỗi mục thêm `loi` / `sap` (loi + sap = count). Đỏ: lỗi của bạn cần giải trình, ca PO tồn CEO, dòng LK có lỗi chờ giải trình
    hoặc đã trễ hạn nhập ngày DK (R1 đã ghi lỗi). Cam: dòng còn hạn nhập / cập nhật ngày DK, cần push NCC, phiếu chờ duyệt, EO nháp, việc AMIS / cấu hình.
  - Menu trái: menu gốc hiện 2 số (đỏ + cam) khi nhóm thu gọn; chấm khi thu nhỏ menu đỏ nếu có lỗi, cam nếu chỉ sắp lỗi; rê chuột ghi thành phần.
  - Việc của tôi: chip "Đã lỗi n" (đỏ) / "Sắp lỗi n" (cam); ô + mục ①②③ cam, ④ Giải trình lỗi đỏ; ô hạn: trễ đỏ, còn hạn cam (đậm khi ≤ 4 giờ LV).
  - Popup PO: nút đỏ "⚠ Bạn cần giải trình (n)" như v0.154 + nút cam "⏳ Sắp lỗi (n)" (dòng của bạn còn hạn nhập / cập nhật ngày DK, bấm = lọc các dòng đó).
    Popup đơn hàng: nút ngày DK đổi cam "Sắp lỗi — nhập ngày DK" / đỏ "Trễ — nhập ngày DK" khi là dòng của bạn.
- 5W1H: Who — người đặt / người phải giải trình / người duyệt. When — mỗi lần mở app, menu, popup. Where — menu trái, Việc của tôi, popup PO, popup đơn hàng.
  What — nhìn màu biết việc nào đã thành lỗi (đỏ, phải giải trình) và việc nào còn kịp làm (cam). Why — một màu đỏ cho mọi việc khiến không biết việc nào gấp,
  việc nào đã muộn. How — làm việc cam trước khi hết hạn để không thành đỏ; việc đỏ thì giải trình / nhập ngày ngay. Chỉ tính dòng đang áp dụng quy tắc (ap_dung).
- Kiểm thử: typecheck; local: /api/viec-can-lam trả loi 9 / sap 4 (eo_nhap 2 sap, duyet 1 sap, theo_doi 4 loi, vi_pham 5 loi, amis 1 sap); menu: Việc của tôi 4 đỏ,
  Đơn PO 3 cam, Vi phạm 5 đỏ, Nhập AMIS 1 cam; Việc của tôi chip "Đã lỗi 5", ô Giải trình đỏ; class `.nhac-sap` cam không nhấp nháy. Nút "Sắp lỗi" ở popup chưa thấy
  trên local vì dữ liệu local không có dòng áp dụng quy tắc còn hạn ngày DK.

## 30/11/2026 — v0.159: Mã PO nổi bật · popup LK 95% · cột Lý do PS · số đếm menu Đơn PO / PO tồn CEO

- Yêu cầu (nguyên văn): "giao diện UI ưu tiên hiện nổi bật mã PO, ID PO hệ thống tự sinh chỉ là thông tin phụ để tra cứu, không cần quá nổi bật";
  "2. UI chi tiết linh kiện trong PO => kích thước thu lại 95%"; "3. thêm cột lý do phát sinh ở các UI có table chi tiết";
  "4. sang trên đếm 22, bên dưới lại đếm số khác?"; "5. hiện thị thiếu số phiếu sau" (menu PO tồn CEO › 201/202/203);
  "6. xác định vấn đề, nếu xử lý hết việc của tôi, thì bên dưới sẽ không còn cảnh báo nữa, hay vẫn còn? tại sao?"
- Đã làm:
  1. Mã PO (3TDO) chữ to / in đậm, mã EO- nhỏ mờ: tiêu đề popup PO, danh sách EO (cột "Mã PO · ID EO", lọc / sắp theo mã PO), popup mã LK (tab Lịch sử EO,
     Phiếu nhập AMIS, Lỗi theo dõi, nhật ký), danh sách chờ nhập AMIS, tiêu đề hộp Hủy EO, tên file mẫu kế hoạch. Chưa ban hành → vẫn hiện EO- + "chưa ban hành".
     Backend `xemNhanh` (phiếu nhập / nhật ký / lỗi của mã) + `dashboard` danh sách chờ nhập trả thêm `approval_code`.
  2. Popup đơn hàng (chi tiết 1 LK trong PO) 95vw × 95vh (`.qv-panel.nho`), popup PO giữ 98%; điện thoại vẫn toàn màn hình.
  3. Cột "Lý do PS" (`eo_item.reason`, lọc chọn nhiều): popup PO tab Linh kiện + tab Kế hoạch & hàng về; popup mã LK tách riêng khỏi Ghi chú;
     màn Lỗi theo PO cách xem Theo linh kiện (backend `loiPo` thêm `ly`).
  4. Số đỏ ở menu gốc = VIỆC CẦN BẠN LÀM (EO nháp, phiếu chờ duyệt, ca PO tồn CEO) — không phải tổng menu con: nhóm đang xổ thì ẩn số đỏ (menu con đã có số riêng),
     rê chuột vào số đỏ ghi rõ thành phần.
  5. Menu PO tồn CEO › 201 / 202 / 203 có số = số ca đang mở theo mã (khớp tab "Đang theo dõi" màn PO tồn CEO); `GET /api/eo/dem` thêm `theo_moc.ceo_ma`.
  6. Trả lời (không đổi code): menu Đơn PO (PO cảnh báo / PO tồn CEO / Lỗi…) đếm TOÀN HỆ THỐNG, "Việc của tôi" chỉ đếm dòng của mình; CEO là ngưỡng lịch sử
     (lùi ≥ 3 lần, ngày DK cách ngày đặt ≥ 30 ngày, ≥ 3 lỗi — kể cả lỗi đã giải trình) nên chỉ hết khi dòng về đủ / kết thúc sớm / hủy.
- 5W1H: Who — mọi người dùng app. When — mở popup / danh sách / menu. Where — popup PO, popup đơn hàng, popup mã LK, danh sách EO, menu Đơn PO.
  What — nhận PO bằng mã 3TDO quen dùng; popup chồng thấy rõ lớp; biết lý do đặt từng dòng; số đếm menu không gây hiểu nhầm. Why — người dùng tra theo mã 3TDO,
  mã EO- chỉ để tra cứu; số đỏ cha khác số con làm tưởng đếm sai. How — xem trực tiếp; rê chuột số đỏ menu gốc để biết gồm việc gì.
- Kiểm thử: typecheck; local 1600×900: tiêu đề popup PO "3TDO-000001" to + "EO-000001" nhỏ; bảng LK có cột Lý do PS; popup đơn hàng 1520×855 (95%) trên popup PO 1568×882;
  danh sách EO cột "Mã PO · ID EO"; menu Đơn PO xổ không còn số đỏ, 201/202/203 hiện số (local 0 ca); /api/eo/dem có `theo_moc.ceo_ma`.

## 28/11/2026 — v0.158: Bỏ dải biểu đồ "Lỗi theo giai đoạn"

- Yêu cầu (nguyên văn): "bỏ chỗ này vì đã filter ở menu rồi" (chỉ khối "Lỗi theo giai đoạn" trên màn Lỗi theo PO → Theo giai đoạn).
- Đã làm: xoá khối biểu đồ giai đoạn ở `pages/LoiTheoPo.tsx` (và biến tính riêng cho nó). Menu "Theo giai đoạn" giữ nguyên, cấp 2 G1–G8 vẫn lọc bảng Theo PO.
- 5W1H: Who — người xem màn Lỗi theo PO. When — xem lỗi theo giai đoạn. Where — menu Lỗi theo PO → Theo giai đoạn → G1…G8, hoặc ô lọc "Mọi giai đoạn".
  What — màn chỉ còn 6 ô số + bảng, bảng lên ngay dưới ô số. Why — biểu đồ trùng chức năng với menu cấp 2 (đã có số lần từng giai đoạn), tốn chỗ.
  How — bấm giai đoạn ở menu để lọc; bỏ lọc bằng × ở ô lọc hoặc "Xoá lọc".
- Kiểm thử: typecheck; local /loi-po?xem=gd&gd=G3: không còn khối biểu đồ, ô lọc "G3 · Duyệt mua" + bảng PO hiện ngay dưới ô số, menu G3 sáng.

## 28/11/2026 — v0.157: Bảng gọn trong popup có độ rộng tối thiểu đủ đọc (không khoá chết vừa khung)

- Yêu cầu (nguyên văn): "chỉ là hạn chế cột quá dài thôi, không phải là khóa chết độ dài table chỉ có vậy, vẫn phải có độ dài tối thiểu để đọc được thông tin ghi chú, trạng thái..."
- Đã làm: `DataTable` thêm tham số `coSo` (px): cột đặt % có tối thiểu % × coSo px, bảng tối thiểu = tổng px các cột; khung rộng hơn → cột giãn theo tỷ lệ,
  khung hẹp hơn → kéo ngang. Chữ quá dài vẫn cắt "…" (rê chuột xem đủ). Áp cho: popup PO tab Linh kiện (coSo 1500; cột Thao tác có nút Duyệt / Từ chối 212px),
  Kế hoạch & hàng về (1100), Lỗi & giải trình (1200); popup đơn hàng bảng vi phạm (1200); popup mã LK 4 bảng (1000 / 1500 / 900 / 1000).
- 5W1H: Who — mọi người xem popup PO / đơn hàng / mã LK. When — đọc bảng linh kiện, kế hoạch, lỗi. Where — các bảng trong popup. What — mỗi cột luôn đủ rộng để đọc
  (Ghi chú ~180px, Giai đoạn ~150px, Mã LK ~240px…), không bị bóp còn "6…", "Kar…". Why — bản v0.150–0.153 ép cả bảng vừa khung nên cột bị cắt mất thông tin.
  How — khung hẹp thì kéo ngang bảng (cột Thao tác ghim trái); ô còn "…" thì rê chuột xem đủ.
- Kiểm thử: typecheck; local 1600×900 EO 9 (mở khu nhật ký): bảng LK 1353px trong khung 868px → kéo ngang, Ghi chú 180, Giai đoạn 150, Mã LK 240;
  tab Kế hoạch 1176px / khung 1072; tab Lỗi 1292px / khung 1062.

## 28/11/2026 — v0.156: Menu "Cần giải trình" có cấp 2 theo giai đoạn

- Yêu cầu (nguyên văn): "dưới menu phụ cần giải trình => menu phụ cấp 2: theo giai đoạn"
- Đã làm: backend `GET /api/loi-po/dem` thêm khoá `<trạng thái>|gd|<Gx>` (vd `CHO|gd|G3`). Menu Lỗi theo PO → Cần giải trình có cấp 2 G1–G8,
  mỗi mục = số lần lỗi đang chờ giải trình ở giai đoạn đó (ẩn khi 0), bấm → `/loi-po?tt=CHO&gd=Gx` (bảng Theo PO lọc sẵn 2 bộ lọc).
- 5W1H: Who — người phải giải trình, quản lý theo dõi. When — muốn biết lỗi chờ giải trình đang dồn ở bước nào. Where — menu trái: Lỗi theo PO → Cần giải trình → G1…G8.
  What — số lỗi chờ giải trình theo từng giai đoạn + bảng PO lọc sẵn. Why — trước chỉ có 1 con số tổng, phải tự lọc giai đoạn. How — bấm giai đoạn ở menu;
  bỏ lọc bằng × ở ô lọc hoặc "Xoá lọc".
- Kiểm thử: typecheck; local: /dem trả CHO 10 = G3 6 + G6 4; menu hiện "G3 · Duyệt mua 6", "G6 · Chờ giao hàng 4"; bấm G3 → ?tt=CHO&gd=G3, 6 lỗi chờ, G3 sáng ở menu.

## 28/11/2026 — v0.155: "Lỗi theo giai đoạn" thành menu phụ riêng

- Yêu cầu (nguyên văn): "vùng lỗi theo giai đoạn đẩy nó thành menu phụ phụ"
- Đã làm: menu Lỗi theo PO thêm menu phụ **Theo giai đoạn** (`/loi-po?xem=gd`), cấp 2 = G1–G8 kèm số lần lỗi (ẩn khi 0) — trước nằm dưới "Theo PO".
  Dải biểu đồ "Lỗi theo giai đoạn" chỉ hiện ở menu này; các menu phụ khác bỏ dải để bảng lên cao. Bảng dưới biểu đồ = bảng Theo PO, bấm G3 → lọc PO có lỗi G3.
- 5W1H: Who — người xem màn Lỗi theo PO (lãnh đạo, kế hoạch cung ứng, người đặt). When — muốn xem lỗi dồn ở bước nào. Where — menu trái: Lỗi theo PO → Theo giai đoạn
  → G1…G8. What — biểu đồ giai đoạn + bảng PO lọc theo giai đoạn; các màn khác gọn hơn. Why — dải biểu đồ chiếm nửa màn hình ở mọi cách xem, đẩy bảng xuống.
  How — bấm "Theo giai đoạn" xem biểu đồ; bấm 1 giai đoạn (menu hoặc biểu đồ) để lọc; bấm "Theo PO" về bảng không có biểu đồ.
- Kiểm thử: typecheck; local 1600×900: /loi-po không còn dải; menu Theo giai đoạn hiện dải + cấp 2 G3 (6), G6 (4); bấm G3 → URL ?xem=gd&gd=G3, 6 dòng, G3 sáng ở menu và biểu đồ.

## 28/11/2026 — v0.154: Nút Giải trình sáng lên nhắc đúng người cần giải trình

- Yêu cầu (nguyên văn): "nếu mở UI PO hoặc UI linh kiện đang cần giải trình, nút giải trình sẽ sáng lên để nhắc người cần giải trình"
- Đã làm: `lib/giaiTrinh` `loiCuaToi(loi, email, nguoiDat)` — lỗi CHO_GIAI_TRINH có người phải giải trình (`ai_email`, trống thì người đặt) = người đang mở.
  CSS `.btn.nhac-gt` (đỏ đặc + nhịp `ap-nhip-do` dùng lại của luồng quy trình; tắt nhịp khi máy bật giảm chuyển động). Áp ở:
  popup PO (nút tiêu đề đổi thành "⚠ Bạn cần giải trình (n)" + nút Giải trình từng dòng trong tab Lỗi & giải trình), popup đơn hàng (nút tiêu đề
  "Bạn cần giải trình (n)" + nút trong bảng vi phạm), popup mã LK (nút "!" ở tab Lịch sử EO + nút Giải trình ở tab Lỗi theo dõi).
- 5W1H: Who — người phải giải trình (người vi phạm của lỗi, mặc định người đặt); người khác mở vẫn thấy nút thường. When — lỗi đang chờ giải trình (còn hạn).
  Where — popup PO, popup đơn hàng (1 dòng LK), popup mã LK. What — nút đỏ nhịp sáng kèm số lỗi của chính mình; không đổi quyền, không đổi số liệu.
  Why — trước đây nút giống nhau với mọi người, người phải giải trình dễ bỏ sót, để quá hạn thành vi phạm. How — mở popup → thấy nút đỏ → bấm để giải trình;
  giải trình xong nút về bình thường.
- Kiểm thử: typecheck; local 1600×900: EO 2 (lỗi của mình) nút tiêu đề + nút tab Lỗi sáng; EO 7 (lỗi người khác) nút thường "Giải trình cả PO (1 vi phạm)";
  popup đơn hàng SAC-TYPEC-25W 2 nút sáng; popup mã LK nút "!" + nút Giải trình tab Lỗi theo dõi sáng.

## 28/11/2026 — v0.153: Popup PO — cột Ghi chú rộng hơn + nhật ký lỗi hiện nội dung giải trình

- Yêu cầu (nguyên văn): "phần ghi chú này sao lại ngắn 1 đoạn không thấy thông tin gì cả mặc định cho khoảng cách lớn ra";
  "nội dung giải trình ghi đã giải trình, nhưng giải trình thế nào thì xem ở đâu"
- Đã làm: bảng Linh kiện popup PO — cột Ghi chú 6% → 12% (bớt CEO 6 → 4%, Giai đoạn 11 → 10%, Mã LK 17 → 16%, Đối tác 8 → 7%).
  Nhật ký xử lý (khu phải popup PO) — mục "Lỗi: …" đã giải trình thêm dòng "Nội dung: “…” — người giải trình, giờ" (lấy theo `tl_loi.giai_trinh_id`,
  gộp nội dung trùng, tối đa 3 nội dung + "+n nội dung khác"); mô tả nhật ký cho xuống dòng (`white-space: pre-line`).
- 5W1H: Who — mọi người xem popup PO. When — xem chi tiết PO, đọc lịch sử lỗi. Where — popup PO: bảng tab Linh kiện (cột Ghi chú) và khu Nhật ký xử lý
  (chip Lỗi & giải trình / Tất cả). What — ghi chú đọc được nhiều chữ hơn (rê chuột xem đủ); lỗi đã giải trình hiện luôn nội dung, ai, khi nào.
  Why — cột cũ chỉ còn "có…", nhật ký chỉ ghi "Đã giải trình" nên không biết giải trình gì. How — mở PO → đọc ở nhật ký bên phải; lỗi không lưu nội dung
  (dữ liệu cũ) ghi "không có nội dung lưu — xem tab Lỗi & giải trình".
- Kiểm thử: typecheck; local 1600×900 EO 9: cột Ghi chú 36px → 85px; nhật ký hiện "Nội dung: “NCC báo trễ cả đơn” — …", nhóm 3 lần hiện đủ 3 nội dung.

## 28/11/2026 — v0.152: Admin mở lại EO/PO đã hủy + mở lại 3TDO-000858, 3TDO-000714

- Yêu cầu (nguyên văn): "thêm quyền mở lại PO bị hủy cho admin: 3TDO-000858 3TDO-000714 mở lại PO bị hủy này"
- Đã làm: API `POST /api/eo/:id/reopen` (chỉ Admin, bắt buộc lý do, giữ chỗ bằng UPDATE có điều kiện `trang_thai = 'CANCELLED'`).
  EO có mã PO (đã ban hành) → về **Đã ban hành**, chạy lại khớp AMIS; hủy trước ban hành → về **Nháp** (người tạo gửi trình lại).
  Xoá `cancelled_*` trên EO, ghi `event_log` `REOPEN_EO` (before = thông tin hủy cũ, metadata = lý do mở lại); dòng `CANCEL_EO` cũ giữ nguyên.
  FE: nút "Mở lại EO" ở popup PO (chỉ Admin, chỉ khi Đã hủy) + popup nhập lý do; nhãn lịch sử "Mở lại EO đã hủy".
  Dữ liệu: mở lại 3TDO-000858 (EO id 1079) và 3TDO-000714 (EO id 713) — cả 2 bị hủy sau ban hành ngày 27/11 → về Đã ban hành.
- 5W1H: Who — Admin thao tác; mọi người theo dõi PO thấy PO hoạt động lại. When — PO bị hủy nhầm / hủy rồi cần chạy tiếp. Where — popup chi tiết PO,
  nút "Mở lại EO" trên thanh thao tác. What — trả PO về trạng thái trước khi hủy (Đã ban hành hoặc Nháp), dòng LK / kế hoạch giữ nguyên như lúc hủy.
  Why — trước đây hủy là một chiều, hủy nhầm thì không cứu được. How — mở PO đã hủy → "Mở lại EO" → nhập lý do → Xác nhận; báo lỗi khi không phải Admin,
  thiếu lý do, hoặc PO đã được người khác mở lại.
- Kiểm thử: typecheck + build; deploy v0.152. 2 PO mở lại bằng SQL trên D1 thật làm đúng như API (đổi trạng thái, log `REOPEN_EO` ghi thông tin hủy cũ,
  khớp lại AMIS, bump eo/amis) vì phiên trình duyệt chưa đăng nhập Admin; tra lại: cả 2 `ISSUED`, có 1 log mở lại, phiếu AMIS vẫn `MATCHED_EO`.
  Nút "Mở lại EO" trên giao diện chưa bấm thử thật bằng tài khoản Admin.

## 28/11/2026 — v0.151: Áp bảng gọn (cắt "…", 10 dòng/trang, phân trang ghim đáy) cho popup PO và popup mã LK

- Yêu cầu (nguyên văn): "Áp luôn" (áp kiểu bảng gọn của v0.150 cho popup PO và popup mã LK).
- Đã làm: CSS `.qv-bang` (khung tab: nội dung phụ ở trên, bảng cuộn trong khung, phân trang ghim đáy) + `.qv-gon` (lề ô 7px).
  Popup PO: tab Linh kiện cột theo px (ngày/số) + % (chữ), ngày dd/mm/yy (rê chuột ra đủ); tab Kế hoạch (`TabKeHoach gon`) và tab Lỗi
  (`BangLoiTheoBuoc gon`) 10 dòng/trang, ghim đáy. Popup mã LK: 4 bảng HTML (Theo kho, Lịch sử EO, Phiếu nhập AMIS, Lỗi theo dõi) chuyển sang
  DataTable dùng chung → thêm lọc + sắp xếp kiểu Excel trên tiêu đề, 10 dòng/trang, ghim đáy. Tab Tài liệu (dạng thẻ) giữ nguyên.
- 5W1H: Who — mọi người mở popup PO / mã LK. When — xem chi tiết PO, xem mọi đơn của 1 mã. Where — popup PO (Linh kiện, Kế hoạch & hàng về,
  Lỗi & giải trình), popup mã LK (4 tab). What — bảng vừa khung, chữ dài cắt "…", tối đa 10 dòng/trang, thanh trang luôn ở đáy; popup mã LK có thêm
  lọc / sắp xếp cột. Why — bảng tràn ngang phải kéo trái phải, bảng dài phải cuộn tìm thanh trang. How — rê chuột ô có "…" xem đủ; bấm tiêu đề cột để
  sắp xếp, biểu tượng phễu để lọc; chuyển trang ở thanh dưới cùng. Màn hẹp hơn mức tối thiểu (bảng LK 860px, bảng EO của mã 1000px) mới kéo ngang.
- Kiểm thử: typecheck; local 1600×900 khu Nhật ký mở: popup PO tab Linh kiện / Kế hoạch / Lỗi (13 dòng → 2 trang, thanh ghim đáy) vừa khung;
  popup mã LK tab Lịch sử EO bề rộng nội dung = bề rộng khung (không kéo ngang), Theo kho vừa khung; không lỗi console.

## 28/11/2026 — v0.150: Popup đơn hàng — bảng vừa khung (cắt "…"), 10 dòng/trang, phân trang ghim đáy

- Yêu cầu (nguyên văn): "UI chi tiết table, nếu text qua dài thì hiện .... để tối ưu hiện thị đủ cột cho giao diện người dùng. hạn chế việc phải kéo trái kéo phải. trang chia tối đa 10 dòng.
  thanh dưới cố định bên dưới"
- Đã làm: CSS dùng chung `.qv-gon` (bảng `table-layout: fixed` 100% — cột chia theo %, ô 1 dòng, chữ dài cắt "…", tiêu đề xuống dòng được) cho bảng Danh sách vi phạm + Kế hoạch hàng về +
  Phiếu nhập AMIS; bảng vi phạm nằm trong `.qv-lk` (cuộn trong khung, thanh phân trang 10 dòng ghim đáy như tab Linh kiện popup PO), khối kế hoạch cao tối đa 38% tự cuộn.
  Ngày rút gọn dd/mm HH:mm, nhãn trạng thái ngắn (Cần GT / Đã GT / Không VP…); rê chuột ra đủ chữ (năm, kết luận, nội dung giải trình).
- 5W1H: Who — người xem chi tiết 1 LK. When — mở popup đơn hàng. Where — popup đơn hàng (web). What — đủ 9 cột trong khung kể cả khi khu Nhật ký mở, không phải kéo ngang; giới hạn: chữ
  bị cắt phải rê chuột mới đọc hết. Why — bảng cũ tràn ngang, phải kéo trái phải. How — rê chuột vào ô có "…" để xem đủ; chuyển trang ở thanh dưới cùng.
- Kiểm thử: typecheck; local 1600×900 khu phụ mở: 9 cột vừa khung; nhân bản tạm 15 dòng (đã gỡ) → "Hiển thị 1–10 / 15" ghim đáy, 2 trang.

## 28/11/2026 — v0.149: Popup đơn hàng (1 LK trong PO) gọn lại — bỏ tab, kế hoạch hàng về cố định, bảng vi phạm

- Yêu cầu (nguyên văn): "giao diện UI chi tiết của LK (trong PO nhất định) đang hiện các thông tin không cần thiết: 1. bỏ tab chi tiết giai đoạn (nó có trên luồng thanh quy trình rồi)
  2. Tiến độ và lịch sử thu gọn lại như UI chi tiết PO 3. bỏ tab kế hoạch hàng về đẩy nó thành thông tin cố định phải thấy. 4. Danh sách vi phạm thành dạng table, cột: giai đoạn lỗi,
  loại lỗi, số lần lỗi, người vi phạm, ngày ghi nhận, ngày giải trình, trạng thái giải trình, chốt vi phạm. thông tin giải trình. (gộp các lỗi giống nhau lại trên cùng 1 dòng). không lỗi thì không hiện."
- Đã làm (`DongQuickView.tsx`, component mới `BangViPhamDong.tsx`): bỏ thanh tab + ô tìm chung; khu chính = luồng 8 giai đoạn → khối cố định "Kế hoạch hàng về · Phiếu nhập AMIS"
  (2 bảng cạnh nhau) → "Danh sách vi phạm" (DataTable lọc/sắp xếp kiểu Excel). Gộp theo giai đoạn + mã lỗi + người chịu; số lần = số kỳ lỗi; trạng thái GT hiện số đếm từng loại;
  chốt vi phạm = nặng nhất (Vi phạm > Chưa chốt · còn hạn GT > Không vi phạm). Lỗi bỏ qua (mốc trước 20/11) không hiện, chỉ 1 dòng chữ nhỏ; không lỗi → không hiện bảng.
  Khu phụ đổi như popup PO: tiêu đề "Nhật ký xử lý", chip Tổng quát (9 ô số liệu) / Nhật ký (mặc định).
- 5W1H: Who — NV đặt hàng, KH cung ứng, quản lý mở chi tiết 1 LK. When — khi bấm mã LK trong PO / danh sách đơn. Where — popup đơn hàng (web). What — 1 màn nhìn hết: tiến độ,
  kế hoạch hàng về, vi phạm gộp; giới hạn: bảng vi phạm không gồm cảnh báo CEO / trễ hạn chỉ đo (CEO vẫn ở huy hiệu tiêu đề + "Xem chi tiết" luồng). Why — tab lặp thông tin luồng,
  kế hoạch hàng về bị giấu sau tab, lỗi lặp nhiều dòng khó đọc. How — mở LK → nhìn luồng + kế hoạch; vi phạm còn hạn bấm "Giải trình" trên bảng hoặc tiêu đề; lọc cột trên tiêu đề bảng.
- Kiểm thử: typecheck BE + FE (thêm --noUnusedLocals cho 2 file); local: LK CAM-A52-TRUOC — 3 loại · 4 lần, G6 gộp 2 lần (Cần GT 1 · Đã GT 1), chip Tổng quát / Nhật ký, thu gọn khu phụ
  thấy đủ 9 cột, không lỗi console.

## 28/11/2026 — v0.148: Bỏ hẳn lỗi trước 20/11 (tính đã giải trình + log) + bỏ ô "Đang lọc" ở popup PO

- Yêu cầu (nguyên văn): "dòng "Đang lọc: LK có lỗi..." cái đó bỏ đi. chúng ta chốt bỏ lỗi từ trước 20/11 thì bỏ hết lỗi, thêm log auto bỏ lỗi vào rồi tính đã giải trình".
- Đã làm: bỏ ô "Đang lọc: …" ở cột lọc trái popup PO; `LOI_TINH_TU = 2026-11-20` chuyển về `lib/theoDoi` — `tuGiaiTrinh` tự đóng lỗi chờ có mốc trước 20/11 thành `AUTO:CU`
  (trước là mốc 01/11), nhắc sắp hết hạn + tính vi phạm (`baoCaoLoi`) theo mốc 20/11; migration `0029_bo_loi_truoc_20_11.sql`: vi phạm (AUTO:QUA_HAN) có mốc lỗi trước 20/11 → AUTO:CU
  + event `BO_LOI_TRUOC_20_11` (nhãn FE). Logic ghi lỗi R4 "tồn" vẫn dùng mốc 01/11 (đổi sẽ sinh lỗi mới hàng loạt).
- Dữ liệu thật trước khi chạy (chỉ đọc): 1 vi phạm có mốc trước 20/11 (chốt 20/11 10:52, mốc 09/11 — v0.128 đã giữ lại), 0 lỗi trước 20/11 còn chờ.
- 5W1H: Who — người bị gán lỗi, quản lý xem vi phạm / điều hành. When — áp ngay + mỗi lần quét. Where — mọi màn lỗi / vi phạm / nhật ký PO. What — lỗi trước 20/11 không còn chờ / vi phạm,
  có dòng nhật ký "tự bỏ lỗi". Why — chủ hệ thống đã chốt bỏ lỗi trước đào tạo 20/11. How — không cần thao tác; nhật ký PO hiện "Tự bỏ lỗi trước đào tạo 20/11/2026".
- Kiểm thử: typecheck BE + FE; migration chạy D1 local OK.

## 28/11/2026 — v0.147: Hiện rõ dòng cấp CEO trong popup PO

- Yêu cầu (nguyên văn): "po này có báo lỗi CEO mà mở UI lên tôi không biết phải tìm cái lỗi CEO đó ở đâu" (PO 3TDO-000864).
- Nguyên nhân: v0.144 làm gọn bảng LK đã bỏ cột "Theo dõi" (chỗ có huy hiệu CEO); CEO chỉ còn trong chữ "⚠ n cảnh báo" (rê chuột) / tab Tổng quát, và câu cảnh báo còn trỏ sang
  tab "Mã lỗi & giải trình" đã đổi tên, không chứa lý do CEO.
- Đã làm: EoQuickView `dongCeo` / `chiCeo`: huy hiệu "🚩 CEO · n dòng" trên tiêu đề, cột "CEO" (lý do, rê chuột diễn giải ceoTxt), nút lọc CEO cột trái, cảnh báo CEO bấm = lọc,
  "⚠ n cảnh báo" bấm = mở Tổng quát; backend xemNhanh câu cảnh báo CEO sửa thành "Bấm để lọc các dòng cấp CEO…" + `loai: "CEO"`; `ceoTxt` chịu dữ liệu thiếu `dong`.
- 5W1H: Who — Giám đốc, quản lý, KH cung ứng. When — mở PO có dòng cấp CEO. Where — popup chi tiết PO: tiêu đề, cột lọc trái, cột CEO, tab Tổng quát. What — nhìn thấy ngay PO có CEO,
  bấm 1 lần ra đúng dòng + lý do. Why — trước không tìm được lỗi CEO nằm ở đâu. How — bấm huy hiệu đỏ "🚩 CEO · n dòng" → bảng chỉ dòng CEO, cột CEO ghi lý do; bấm × để bỏ lọc.
- Kiểm thử: typecheck; local không có dòng CEO → giả lập phản hồi API trên trình duyệt (không đổi dữ liệu): huy hiệu "CEO · 1 dòng", lọc còn 1 dòng, cột CEO đúng lý do, nút lọc trái.

## 28/11/2026 — v0.146: Lỗi theo PO — tô màu dòng theo trạng thái PO, cột Trạng thái PO + Giải trình

- Yêu cầu (nguyên văn): "1. PO đã hủy tô màu tô cả nền và viền để dễ phân biệt, PO đã xong màu xanh lá, đang tồn quá hạn màu cam... 2. ở table danh sách lỗi theo PO, bổ sung thêm cột
  trạng thái PO + Chờ giải trình = đang chờ/không cần/đã giải trình"
- Đã làm: API `/api/loi-po` trả `tt_eo` (trạng thái EO) + `dong.tre`; `lib/loiPo` `ttPoCua` / `ttDong` / `TT_PO`; DataTable thêm prop dùng chung `rowClass`; CSS `r-huy` (nền + viền đỏ),
  `r-xong` (xanh lá), `r-tre` (cam); cột Trạng thái PO / Trạng thái (LK); cột "Giải trình" (Đang chờ · n / Vi phạm · n / Đã giải trình / Không cần) thay "Cần GT / VP".
- 5W1H: Who — Giám đốc, quản lý, KH cung ứng. When — rà lỗi theo PO / LK. Where — Lỗi theo PO (Theo PO, Theo linh kiện). What — nhìn màu dòng biết PO hủy / xong / tồn quá hạn;
  cột giải trình nói rõ còn phải làm gì. Why — trước chỉ có số, khó phân biệt PO nào xong / hủy. How — lọc cột "Trạng thái PO" hoặc "Giải trình" (chọn nhiều) trên tiêu đề cột.
- Kiểm thử: typecheck BE + FE; local: Theo PO 2 PO "Tồn quá hạn" (cam) + 4 "Đang duyệt", cột Giải trình "Đang chờ · n"; Theo LK có cam / không tô / xanh lá; kiểu "đã hủy" xem thử bằng gắn lớp tạm.

## 27/11/2026 — v0.145: Popup PO — bấm mốc ra đúng LK, bộ lọc cột trái, sắp xếp tồn, phân trang ghim đáy, tab Tổng quát

- Yêu cầu (nguyên văn): "1. sao trong luồng quy trình hiện số, ấn vào lại không có gì. 2. chuyển các filter sang góc trái vùng tôi tô đỏ. 3. sort ưu tiên đơn còn tồn lên - đơn tồn lâu lên trước,
  rồi đến đơn tồn sl nhiều - đơn đã xong - đơn hủy 4. thanh hiện số trang trong table cố định ở góc dưới. chỉ kéo bên trong danh sách chi tiết thôi. 5. Tô màu UI chi tiết PO tiêu đề nền màu <>
  với tiêu đề UI chi tiết đơn bên trong PO (tăng kích thước lên 98%) 6. Mục tiên độ lịch sử, gom tất cả các vấn đề đang hiện bên trên vào 1 tab "Tổng quát" + bỏ tiêu đề Tiến độ lịch sử =>
  đẩy Nhật ký xử lý lên làm tiêu đề 7. Sau cột SL vi phạm thêm cột tỷ lệ hàng về % = SL về/SL đặt"
- Nguyên nhân (1): số dưới mốc là số dòng ĐÃ QUA bước (vd 285/293) nhưng bấm lại lọc dòng ĐANG DỪNG ở bước (0) → bảng trống.
- Đã làm: QuyTrinh — số dưới mốc "n đang ở" / "x/y đã qua", bấm mốc trả (ids, kieu) đang dừng → có lỗi → đã qua (KIEU_TXT); popup PO dùng lỗi tính từ 20/11 cho chấm lỗi;
  bộ lọc cột dọc trái (.qv-loc) + nút Xoá lọc; sắp xếp tồn lâu (giờ ở giai đoạn hiện tại) → tạo sớm → thiếu nhiều → xong → hủy; cột Tỷ lệ về; `.qv-scroll.lk-mode` + `.qv-lk > .tbl-wrap` cuộn,
  `.dt-trang` ghim đáy; `.qv-head.po / .don / .lk` 3 màu; `.qv-panel` 98vw × 98vh; cột phải tiêu đề Nhật ký + tab Tổng quát.
- 5W1H: Who — mọi người mở chi tiết PO. When — xem / xử lý PO. Where — popup chi tiết PO (và popup đơn đặt / mã LK cho màu tiêu đề, kích thước).
  What — bấm mốc luôn ra LK, lọc gọn bên trái, đơn tồn lên đầu, phân trang cố định, tổng quát gom 1 tab. Why — bấm số không ra gì gây hiểu lầm, popup còn rối.
  How — bấm mốc (vd G3) → cột lọc trái hiện "Bước G3 … — đang dừng / có lỗi / đã qua (n)", bảng lọc theo; bấm × hoặc "Xoá lọc" để bỏ; cột phải bấm "Tổng quát" xem ô số + cảnh báo.
- Kiểm thử: typecheck; local 1600×900: popup 98%; G3 → "đang dừng (1)" 1 LK, G2 → "đã qua (4)" 4 LK; thứ tự G8 → G6 → G3 → XONG; 13 cột có Tỷ lệ về; tiêu đề PO xanh / đơn cam; tab Tổng quát 9 ô + 3 cảnh báo.

## 27/11/2026 — v0.144: Làm gọn popup chi tiết PO

- Yêu cầu (nguyên văn): "nó rối quá. 1. fix lỗi mất chữ ở luồng quy trình 2. tiêu đề bỏ hiện thị thanh luồng quy trình. 3. UI chỉnh kích thước chiếm 95% diện tích 4. Bỏ dòng "theo dõi chính"
  5. Cho phép ấn trực tiếp vào các nút quy trình để filter trực tiếp các LK đang dừng ở bước đó. 6. bỏ note 6 bước có vấn đề về xxx/yyy đi. chỉ hiện nút xem chi tiết ở góc trên (không chiếm
  diện tích hiện thị của thanh quy trình) => thanh quy trình cũng sửa lại theo logic giao diện mới (apple) 7. Vùng table danh sách tách 3 ngày đang gộp thành 3 cột riêng, giảm khoảng cao
  hiện thị xuống cho phù hợp (text dài thì "...") => hiện tối đa 10 dòng trên 1 trang, hiện: giai đoạn: Mã lk +tên lk + SL vi phạm+ sl về/sl thiếu/sl đặt+ ngày tạo + ngày nm + ngày dk +
  ngày hàng về + kho + đối tác + ghi chú 8. ở khung table, chuyển các nút filter sang góc trái. ấn vào thì table sẽ filter theo."
- Đã làm: `QuyTrinh` (TienTrinh.tsx) bản thu gọn = chỉ đường quy trình kiểu Apple (.ttq-gon.ap) + "Xem chi tiết" nổi góc phải, tên bước 2 dòng, `onChonNut(k, ids)` trả dòng đang dừng + prop `chon`;
  EoQuickView: bỏ TienTrinhPo ở tiêu đề, bỏ "Theo dõi chính" (cả Dong / Part QuickView), lọc bảng theo mốc, cột bảng mới, 10 dòng / trang, dòng 34px 1 dòng chữ (.qv-lk), thanh bảng lọc trái /
  thao tác phải; popup mở bằng hiện dần (không co giãn) → luôn đúng 95% × 95%.
- 5W1H: Who — mọi người mở chi tiết PO. When — xem / xử lý 1 PO. Where — popup chi tiết PO (Đơn PO, Lỗi theo PO, mọi link PO). What — popup gọn, bấm mốc lọc LK, bảng đủ cột cần, 10 dòng / trang.
  Why — popup cũ rối, mất chữ, nhiều thông tin trùng. How — bấm mốc (vd G6) → bảng chỉ LK đang ở G6 → bấm chip "Bước … ×" hoặc bấm lại mốc để bỏ; rê chuột Mã LK / SL vi phạm xem thêm.
- Kiểm thử: typecheck; local 1600×900: popup 95% × 95%, 8 tên bước không bị cắt, không còn "Theo dõi chính" / thanh luồng tiêu đề; bấm G6 → 1 LK + chip, bấm lại → 5; popup đơn đặt vẫn chạy.

## 27/11/2026 — v0.143: Lỗi theo PO — mốc 20/11, số không nhảy, dải giai đoạn thẳng hàng, gộp popup PO

- Yêu cầu (nguyên văn): "1. bug hiện thị 2. khi ấn vào các nút bên trên thì số bị thay đổi lung tung. 3. Đã chốt bỏ lỗi từ trước 20/11 rồi mà? sao lại thấy lỗi hết lại rồi?
  không lưu nguyên tắc à? 4. Khi đang xem lỗi G4, click vào PO bên dưới thì UI chi tiết đang hiện toàn bộ lk trong PO => Thực hiện nguyên tắc tất cả các table danh sách phải có
  công cụ filter. => khi đang xem lỗi giai đoạn nào => ấn vào PO có lỗi => thì chỉ hiện ds lk bị lỗi đó thôi (filter sẵn)" và "4. chúng ta đã có giao diện UI chi tiết theo PO rồi,
  sao lại sinh ra 1 giao diện chi tiết PO nữa => xem xét có thể gộp 2 UI này lại với nhau. thông tin nào chưa có ở UI cũ thì bổ sung."
- Nguyên nhân: (1) cột giai đoạn có lỗi có thêm 1 dòng số → cao hơn, căn đáy làm vòng tròn lệch khỏi đường nối; (2) ô số tính theo mọi bộ lọc kể cả của chính nó → bấm "Nội bộ" thì "Đối tác" = 0;
  (3) luật v0.128 chỉ bỏ VI PHẠM chốt trước 20/11 (AUTO:CU) — màn mới vẫn đếm ~840 lần lỗi trước 20/11 đã tự khắc phục / đã giải trình (dữ liệu thật: 679 + ~160 + 1).
- Đã làm: `LOI_TINH_TU = 2026-11-20` (routes/loiPo.ts) cho màn + `/dem` + popup PO (bo-sung trả `ben`, `nguoi_vp`, `tinh`); luật 15 CLAUDE.md + bộ nhớ;
  ô số / dải giai đoạn bỏ qua bộ lọc của chính mình; mỗi cột giai đoạn luôn đủ dòng → thẳng hàng, giai đoạn chọn = vòng + nhãn xanh;
  XOÁ popup PO riêng (PopupPo) — bấm PO / LK mở popup PO chung lọc sẵn LK dính lỗi đang lọc (`openEo(id, { loi: [ids], moTa })`), popup chung thêm ô Đáp ứng / Lỗi đối tác / Lỗi nội bộ
  + cột Lỗi gì / Ai lỗi (bảng dùng chung có lọc cột).
- 5W1H: Who — Giám đốc, quản lý, KH cung ứng. When — xem lỗi theo giai đoạn / bên / mã rồi mở PO. Where — menu Lỗi theo PO; popup PO (mọi nơi mở PO).
  What — số ổn định khi bấm lọc, chỉ lỗi từ 20/11, 1 popup PO duy nhất lọc sẵn LK dính lỗi đang xem. Why — số nhảy gây hiểu sai; lỗi cũ trước đào tạo đã chốt bỏ; 2 popup trùng gây rối.
  How — chọn G4 (dải giai đoạn / menu cấp 2) → bấm PO → popup chỉ hiện LK có lỗi G4, dòng "Đang lọc"; bấm "LK dính lỗi đang xem" để xem cả PO.
- Kiểm thử: typecheck BE + FE; local: chỉ còn lỗi mốc ≥ 20/11 (10 lần, menu khớp); bấm Nội bộ: Tổng / Đối tác / Nội bộ giữ số; ?gd=G6 → PO 3TDO-000001 mở popup chung 2/5 LK,
  có dòng "Đang lọc", 3 ô số + 2 cột mới; 8 vòng giai đoạn cùng toạ độ.

## 27/11/2026 — v0.142: Menu "Lỗi theo PO" chia menu phụ + cấp 2

- Yêu cầu (nguyên văn): "lỗi theo PO cũng chia theo các menu phụ".
- Đã làm: `nav.ts` menu gốc Lỗi theo PO có 8 menu phụ — Theo PO (cấp 2 G1–G8) · Theo linh kiện · Theo mã lỗi · Theo ai lỗi · Lỗi đối tác (cấp 2 mã 001/002/003/004/101–103…) ·
  Lỗi nội bộ (cấp 2 mã 003/005/102/104…) · Cần giải trình · Vi phạm; API `GET /api/loi-po/dem` đếm số lần lỗi cho menu (AppShell khoá "loi:…"); cấp 2 = 0 lần thì ẩn.
- 5W1H: Who — Giám đốc, quản lý, KH cung ứng. When — xem lỗi theo nhóm. Where — menu bên › Lỗi theo PO › menu phụ / cấp 2. What — bấm menu là màn đã lọc sẵn, số đếm cạnh menu.
  Why — đồng bộ cách dùng với Đơn PO / Vi phạm (menu 3 cấp, bấm là lọc). How — bấm "Lỗi đối tác" → bấm "004 · Quá ngày DK" → bảng PO chỉ còn PO dính lỗi 004; bấm lại cấp 2 để bỏ lọc.
- Kiểm thử: typecheck backend + frontend; local: /loi-po/dem khớp màn (29 / 16 / 13); Lỗi đối tác → 004 = 6 lần / 2 PO, menu sáng 2 cấp; Theo mã lỗi sáng 1 mục; Theo PO › G6 = 14 lần.

## 27/11/2026 — v0.141: Sửa nút thao tác popup PO không hiện + lọc sẵn LK có lỗi + dọn nốt giao diện Apple

- Yêu cầu (nguyên văn): "1. fix nốt các vấn đền còn sót 2. các nút thao tác trong UI chi tiết PO ấn vào không hiện nút nào" · "3. danh sách lỗi, ấn vào sẽ filter sẵn các lk có lỗi trong PO đó".
- Nguyên nhân (2): v0.140 thêm kính mờ (`backdrop-filter`) cho tiêu đề popup PO / tiêu đề bảng → phần tử cha có backdrop-filter thành "khung chứa" của `position: fixed`
  → menu "⋯" (MenuXo) và hộp lọc cột (DataTable) bị đặt lệch và bị khung cuộn popup cắt → bấm không thấy gì.
- Đã làm:
  - (2) MenuXo + hộp lọc cột render qua `createPortal(document.body)`; menu kiểu kính trắng.
  - (3) `openEo(id, { loi: true })` + nút "⚠ Chỉ LK có lỗi (n)" trong popup PO; tự bật từ cột lỗi Đơn PO / "Mở PO đầy đủ"; ô "Lỗi chờ GT", cảnh báo lỗi, tab Lỗi → nút "Xem các LK có lỗi".
  - (1) bỏ viền 1px / 2px quanh khối (khối có nền → bỏ viền; khối không nền → nền xám #f5f5f7; khung bảng → vòng 0 0 0 1px; ô đang chọn → vòng cam), bo góc nhỏ 6–8 → 8–10 (24 file),
    chữ đậm 800–900 → 700 (24 file), ô số Việc của tôi thành ô KPI, màu cột lỗi Đơn PO đồng bộ (đối tác cam, nội bộ tím).
- 5W1H: Who — mọi người dùng popup PO / Đơn PO. When — mở chi tiết PO, xử lý lỗi. Where — Đơn PO (cột Vi phạm, Lỗi đối tác / nội bộ), popup PO (nút ⋯, thanh tab Linh kiện, ô Lỗi chờ GT, tab Lỗi), Lỗi theo PO.
  What — nút thao tác dòng hiện lại; bấm vào lỗi là thấy ngay các LK có lỗi. Why — thao tác dòng bị chặn hoàn toàn; tìm LK có lỗi trong PO nhiều dòng mất thời gian.
  How — bấm ô lỗi ở Đơn PO → popup đã lọc; bấm nút "⚠ Chỉ LK có lỗi" (có ×) để bật / tắt.
- Kiểm thử: typecheck; local 1440px: bấm ô lỗi Đơn PO → popup lọc 3/3, menu ⋯ hiện 9 mục đúng vị trí, bấm "Lịch sử theo dõi" mở hộp thoại; tab Lỗi → "Xem các LK có lỗi" → tab Linh kiện đã lọc;
  PO 5 dòng: lọc 4 / tắt 5; 375px Việc của tôi không tràn ngang.

## 27/11/2026 — v0.140: Chuyển toàn bộ giao diện app sang phong cách Apple (skill giao-dien-apple)

- Yêu cầu (nguyên văn): "chuyển đổi toàn bộ giao diện app sang skill apple đang lưu".
- Đã làm (đổi chỗ dùng chung để cả app đổi theo, không vá từng màn):
  - `theme.css`: token mới (nền #f5f5f7, chữ #1d1d1f, màu hệ thống iOS, bóng mềm, bo 20) giữ tên biến cũ; vàng thương hiệu → cam "đang chọn / đang lọc", link → xanh #0071e3.
    Nút viên thuốc, ô nhập nền xám không viền + vòng xanh khi focus, thẻ không viền, bảng tiêu đề kính mờ + dòng kẻ mảnh + cột đang lọc nền cam nhạt,
    tab popup PO thành tab viên thuốc (đang chọn nền đen), hộp lọc cột kính mờ, segmented `.seg` + `.ptabs`, chuyển động mở popup, điện thoại Modal → bottom-sheet.
  - Font: bỏ font web Be Vietnam Pro, dùng font hệ thống (-apple-system / SF / Inter / Segoe UI).
  - `AppShell`: menu bên kính mờ sáng (mục chọn nền xanh chữ trắng, icon xanh nét mảnh), thanh trên kính mờ. `ui.tsx`: Modal (phủ mờ, bo 22, tiêu đề kính mờ, nút đóng tròn),
    Popover, WidgetCard, KpiCard (ô biểu tượng kiểu icon iOS), StatTile, Avatar. `ChonNhieu` + lọc cột `DataTable`: kính mờ, đang lọc vòng cam.
  - 332 mã màu Tailwind gắn cứng trong 36 file → màu hệ thống iOS cùng nghĩa; bỏ 4 viền màu dày (Tổng quan, Điều hành, Quản lý); 2 nhóm "tab vàng" (PO tồn CEO, Vi phạm) → segmented iOS.
- 5W1H: Who — mọi người dùng. When — từ bản v0.140. Where — toàn bộ app web + điện thoại. What — đổi vẻ ngoài, không đổi chức năng / dữ liệu / quyền.
  Why — Giám đốc chốt phong cách Apple cho mọi giao diện. How — dùng như cũ; ô lọc đang lọc có vòng cam + nút × cam, nút chính màu xanh.
- Kiểm thử: typecheck + build; local 1440px: Tổng quan, Đơn PO, popup PO, form giải trình cả PO, Vi phạm; 375px: Tổng quan, menu bên, không tràn ngang.
- Còn dở: các màn còn kẻ viền 1px quanh ô con trong trang (style viết tay từng màn) — sửa dần khi đụng tới từng màn.

## 27/11/2026 — v0.139: "Lỗi theo PO" theo demo đã duyệt — popup PO luồng ngang + thẻ trên điện thoại

- Yêu cầu (nguyên văn): "tạo 1 fiel html giao diện để tôi đánh giá trước" → đã tạo demo `../demo-loi-theo-po.html` (ngoài repo, dữ liệu giả lập) → "Giữ như demo".
- Đã làm: bấm PO / linh kiện ở màn Lỗi theo PO mở popup mới (`pages/loiPo/PopupPo.tsx`): luồng ngang G1–G8, 6 ô số, bảng linh kiện, "▾ Xem chi tiết" nhật ký,
  nút "Mở PO đầy đủ" + "✍ Giải trình lỗi của PO" (GiaiTrinhDongModal). Điện thoại: bảng → thẻ, popup → bottom-sheet. Hằng số / component nhỏ tách ra `lib/loiPo.tsx`.
- 5W1H: Who — Giám đốc, quản lý, KH cung ứng. When — xem 1 PO cụ thể từ màn Lỗi theo PO. Where — menu Lỗi theo PO › bấm 1 dòng (web + điện thoại).
  What — 1 popup nhìn ngay PO đang ở giai đoạn nào, lỗi ở giai đoạn nào, từng linh kiện lỗi gì / ai lỗi; giải trình ngay tại đó. Why — Giám đốc duyệt bản demo, popup PO cũ nhiều tab khó đọc.
  How — bấm 1 PO → xem luồng ngang (đỏ "!" = giai đoạn có lỗi) → "▾ Xem chi tiết" xem nhật ký → "✍ Giải trình lỗi của PO" (nếu còn lỗi chờ) hoặc "Mở PO đầy đủ".
- Kiểm thử: typecheck + build; local 1440px: mở popup 3TDO-000001, xổ nhật ký, mở form giải trình chung (đè lên popup), đóng; 375px: thẻ, bottom-sheet, không tràn ngang.

## 27/11/2026 — v0.138: Popup đơn hàng có lại đủ thao tác (Sửa SL đặt…) — nút "✎ Sửa đơn ▾"

- Yêu cầu (nguyên văn): "phiên gần đây tôi có yêu cầu sửa UI chi tiết, nhưng AI đã làm mất hết các chức năng trên UI. ví dụ chức năng sửa lại số lượng đặt không thấy đâu cả. check lại toàn bộ"
- Rà toàn bộ thay đổi giao diện v0.129 → v0.137: không thao tác nào bị xoá. v0.131 chỉ bỏ 3 tab trùng nhật ký (PO: Quy trình duyệt, Mail & push; đơn hàng: Trao đổi NCC) —
  nội dung vẫn ở khu "Tiến độ · lịch sử" bên phải. Thiếu thật: popup **đơn hàng** không có Sửa SL đặt / ghi chú / ID CRM, Thay mã tương đương, Duyệt / Từ chối dòng thêm sau BH
  (chỉ có trong nút ⋯ của dòng ở popup PO).
- Đã làm: thêm nút **✎ Sửa đơn ▾** trên thanh công cụ popup đơn hàng (Sửa SL đặt / ghi chú / ID CRM · Sửa mã LK / kho / đối tác — chuyển từ nút cũ vào đây · Thay mã tương đương);
  thêm Duyệt dòng / Từ chối dòng khi dòng thêm sau BH đang chờ. API `GET /theo-doi/dong/:id` trả thêm các trường cần cho form sửa và quyền.
- 5W1H: Who — người tạo EO / KH cung ứng / Admin (sửa SL, thay mã), kế toán / NV đặt hàng (sửa mã-kho-NCC), người duyệt mua (duyệt dòng). When — đơn đang mở cần đổi SL,
  ghi chú, ID CRM, nhập sai mã, NCC giao mã tương đương. Where — popup Đơn hàng (bấm mã LK ở bất kỳ đâu) › nút "✎ Sửa đơn ▾". What — mở đúng hộp sửa như ở popup PO,
  lưu xong số liệu popup tự cập nhật. Why — mở chi tiết đơn không thấy nút sửa SL, phải quay về popup PO tìm nút ⋯. How — bấm "✎ Sửa đơn ▾" → chọn việc → nhập SL mới
  + lý do (EO đã ban hành bắt buộc; SL nhỏ hơn tổng kế hoạch thì tick "Tự giảm kế hoạch") → Lưu. Không có quyền → mục đó không hiện.
- Kiểm thử: typecheck xanh; chạy local, mở đơn SAC-TYPEC-25W → Sửa đơn ▾ → Sửa SL 100 → 90 + lý do → lưu được, kế hoạch tự giảm 50 → 40, popup cập nhật SL đặt 90.

## 27/11/2026 — v0.138: Màn "Lỗi theo PO" — 1 màn trả lời PO nào, lỗi gì, ai lỗi, đối tác hay nội bộ

- Yêu cầu (nguyên văn, nhận xét của Giám đốc): "Ko đạt. Lỗi đối tác vẫn ko thể dễ sử dụng 1 tí nào. 1/Thống kê theo đơn hàng --, 1s phải biết ngay mắc lỗi gì.
  Lại đi tìm mỏi mắt, xong rồi vào mục nào để biết lỗi nào lỗi đối tác, lỗi nào lỗi nội bộ? 2/Thống kê.lọc theo mã lỗi => chúng ta cần làm mọi người đơn giản hóa đi,
  hiện tại nó phức tạp quá. hãy xác định lại toàn bộ hệ thống => vấn đề cần quan tâm làm gì, tập trung nhữn gạch đầu dòng đó ra. PO đặt hàng - LK trong PO - các giai đoạn
  của PO - Lỗi theo từng giai đoạn - Ai lỗi - là lỗi Nội bộ/đối tác - số lượng đặt, số lượng về, số lượng thiếu, tỷ lệ đáp ứng - ai vi phạm, vi phạm lỗi gì, bao nhiêu lần."
- Nguyên nhân: thông tin lỗi nằm rải ở 6–7 nơi (Đơn PO › Lỗi đối tác / nội bộ, Vi phạm › theo bên / theo mã, Điều hành 8 tab), mỗi nơi đếm 1 kiểu (vi phạm gộp / dòng / PO).
- Đã làm: API `GET /api/loi-po` + màn `/loi-po` (menu gốc ngay dưới Việc của tôi): 6 ô số · dải lỗi theo giai đoạn G1–G8 (đối tác cam / nội bộ tím) · 1 bộ lọc chọn nhiều
  (bên, mã lỗi, giai đoạn, NCC, ai lỗi, trạng thái) · 4 cách xem PO / linh kiện / mã lỗi / ai lỗi · xuất Excel. Đếm theo số lần lỗi. Giao diện theo skill "giao-dien-apple".
  Các màn cũ giữ nguyên (chưa gỡ).
- 5W1H: Who — Giám đốc, quản lý, KH cung ứng (nhân viên chỉ thấy PO / lỗi của mình). When — xem tình hình lỗi bất kỳ lúc nào, họp giao ban.
  Where — menu "Lỗi theo PO". What — mỗi PO 1 dòng: giai đoạn, thiếu, đáp ứng, lỗi đối tác / nội bộ, lỗi gì, ai lỗi, cần GT / vi phạm. Why — trước phải đi 6–7 màn mới biết.
  How — nhìn 6 ô số; bấm "Lỗi đối tác" / "Lỗi nội bộ" hoặc 1 giai đoạn để lọc; đổi cách xem "Theo mã lỗi" / "Theo ai lỗi", bấm 1 dòng → các PO bị lỗi đó; bấm PO → popup chi tiết LK.
- Kiểm thử: typecheck + build; local 1440px: bảng PO, theo mã lỗi, bấm mã 004 → còn 2 PO, ô số / dải giai đoạn tính lại; điện thoại 375px: ô số 2 cột, dải giai đoạn cuộn ngang; không lỗi console.
- Còn dở: gỡ / gộp các màn trùng (Đơn PO › Lỗi đối tác / nội bộ, Vi phạm › Lỗi đối tác / nội bộ / theo mã) — chờ Giám đốc xem màn mới rồi chốt.

## 27/11/2026 — v0.137: Hiện tên người duyệt chịu lỗi chậm duyệt ở Việc của tôi ④

- Yêu cầu (nguyên văn): "sao tôi không lỗi người duyệt mua? Nguyễn Thị Phương Hoa" (dòng lỗi chỉ ghi "chậm duyệt (người duyệt)", không rõ ai chịu).
- Đã làm: API `/viec-cua-toi` trả `nguoi_duyet_r5` (họ tên người duyệt bị ghi lỗi R5); cột "Lỗi chờ" hiện "chậm duyệt — lỗi của <tên>"; Excel mục ④ thêm cột
  "Người duyệt chịu lỗi chậm duyệt". Lỗi vẫn tính cho người duyệt như v0.136 — chỉ bổ sung hiển thị.
- 5W1H: Who — người xem phạm vi tất cả / người duyệt. When — có lỗi chậm duyệt chờ giải trình. Where — Việc của tôi › ④. What — thấy tên người chịu lỗi.
  Why — trước chỉ ghi "người duyệt", nhìn như lỗi của người đặt. How — xem dòng tím dưới số lỗi; xuất Excel có cột riêng.
- Kiểm thử: typecheck + build xanh.

## 27/11/2026 — v0.136: Lỗi chậm duyệt chỉ giao cho người duyệt giải trình, tính lỗi cho người duyệt

- Yêu cầu (nguyên văn): "vi phạm cần giải trình, lỗi phê duyệt chậm thì là do người được yêu cầu phê duyệt giải trình. và tính lỗi cho người cần phê duyệt."
- Nguyên nhân: lỗi R5 lúc ghi đã gán đúng người duyệt, nhưng mục ④ "Giải trình lỗi" ở Việc của tôi lọc theo **người đặt** của dòng và đếm cả R5 →
  người đặt (KH cung ứng) thấy "chậm duyệt" và bấm giải trình bị chặn; người duyệt lại không thấy ở mục này. Dữ liệu thật: 13 lỗi R5 đang chờ đều gán đúng người duyệt — không phải sửa dữ liệu.
- Đã làm: `routes/viecCuaToi.ts` (`giaiTrinhCuaToi`): R1/R3/R4/TAY theo dòng của mình như cũ; R5 chỉ của người duyệt bị ghi lỗi (kể cả không theo dõi dòng, PO đang duyệt);
  `viecCanLam` không đếm dòng chỉ có R5 cho người đặt; giải trình R5 (`/theo-doi/giai-trinh`, `/vi-pham/giai-trinh-nhieu`) ép Do ai = NGUOI_DUYET + email người duyệt;
  form giải trình ẩn lỗi R5 của người khác, khoá "Do ai" khi giải trình R5; mục ④ dòng chỉ có R5 không tick giải trình chung (API chung không đóng R5).
- 5W1H: Who — người duyệt (thẩm định / duyệt mua / duyệt dòng thêm sau BH) giải trình và chịu lỗi; người đặt không còn thấy. When — bước duyệt quá hạn G2/G3 (mặc định 8h LV).
  Where — Việc của tôi › ④ Giải trình lỗi, Vi phạm & GT. What — lỗi chậm duyệt về đúng người duyệt. Why — người đặt không duyệt được nên không thể giải trình / chịu lỗi thay.
  How — người duyệt mở Việc của tôi → ④ → ✍ Giải trình từng dòng → chọn Lỗi gì + nội dung → Gửi (Do ai tự khoá "Người duyệt").
- Kiểm thử: typecheck + build xanh; tra D1 thật (chỉ đọc) phân bổ lỗi R5 theo người.

## 27/11/2026 — v0.135: Thu gọn giao diện các bảng Điều hành

- Yêu cầu (nguyên văn): "thu gọn giao diện" (màn Điều hành › Điểm nóng: thanh Phạm vi, hàng chip tab, dòng hướng dẫn, nút Excel, ô tìm mỗi thứ 1 hàng).
- Đã làm: bỏ hàng chip tab trên bảng → ô chọn "Bảng" đặt đầu thanh Phạm vi (menu cấp 2 vẫn chọn được); dòng hướng dẫn chuyển vào ⓘ; nút Excel nằm cùng hàng ô tìm của bảng
  (`DataTable` thêm prop `congCu`); khung bảng bớt lề. Còn 2 hàng trên bảng (Phạm vi · tìm / Excel).
- 5W1H: Who — lãnh đạo, KH cung ứng. When — xem các bảng Điều hành. Where — Tổng quan › Điều hành. What — bảng lên gần đầu màn. Why — 5 hàng công cụ chiếm chỗ trước khi thấy dữ liệu.
  How — đổi bảng ở ô chọn đầu thanh / menu cấp 2; rê chuột ⓘ xem cách sắp / cách tính.
- Kiểm thử: typecheck + build; local Điểm nóng 1600×800: 2 hàng công cụ rồi tới bảng.

## 27/11/2026 — v0.134: Điều hành — phần tổng hợp thành menu cấp 2 riêng, các mục khác hiện thẳng bảng

- Yêu cầu (nguyên văn): "mục đầu của điều hành tách menu phụ => các filter dưới sẽ bỏ đoạn đầu này và hiện luôn table liên quan đang filter".
- Đã làm: cấp 2 mới **Kết luận & sức khoẻ** (`/dieu-hanh?tab=tong`, mặc định khi mở Điều hành) = Kết luận nhanh + ô số + luồng giai đoạn. 7 cấp 2 còn lại (Trách nhiệm, Điểm nóng,
  Theo PO / người / NCC, Nguyên nhân, Duyệt treo) chỉ còn thanh Phạm vi + bảng. Bấm ô số / câu kết luận / mốc giai đoạn → mở thẳng bảng tương ứng đã lọc (chip lọc hiện trên thanh Phạm vi).
- 5W1H: Who — lãnh đạo, KH cung ứng. When — xem điều hành. Where — Tổng quan › Điều hành › cấp 2. What — tổng hợp 1 màn, mỗi bảng 1 màn. Why — trước mỗi tab vẫn phải cuộn qua
  phần tổng hợp mới tới bảng. How — mở Kết luận & sức khoẻ, bấm ô / câu cần xem → bảng đã lọc; đổi bảng ở menu cấp 2 hoặc hàng chip trên bảng.
- Kiểm thử: typecheck; local `/dieu-hanh?tab=po` không còn Kết luận nhanh, có 1 bảng; `/dieu-hanh` hiện tổng hợp; bấm "Mức ĐỎ" → `?tab=nong` lọc "Mức ĐỎ", menu sáng Điểm nóng.

## 27/11/2026 — v0.133: Tách lại Tổng quan / Điều hành thành 2 menu phụ

- Yêu cầu (nguyên văn): "chọn menu phụ nhưng báo cáo không thay đổi, nếu không thay đổi thì tách báo cáo không liên quan riêng ra menu phụ riêng".
- Nguyên nhân: ở bản gộp v0.130, menu cấp 2 (tab Điều hành) chỉ đổi phần Điều hành nằm cuối trang; phần đầu (Việc cần xử lý, Bảng điều khiển) không đổi nên nhìn như không có gì.
- Đã làm: menu Tổng quan › **Tổng quan** (`/`: việc của bạn + bảng điều khiển + xu hướng EO, không có cấp 2) · **Điều hành** (`/dieu-hanh`, cấp 2 = 7 tab, mỗi tab đổi đúng
  nội dung chính) · Báo cáo đặt LK. Tab "Xu hướng EO" về lại trang Tổng quan. Link `/?tab=…` của bản gộp tự chuyển sang `/dieu-hanh?tab=…`.
- 5W1H: Who — mọi vai trò. When — mở app (Tổng quan) / cần truy trách nhiệm (Điều hành). Where — menu Tổng quan. What — mỗi menu phụ là 1 màn, bấm là thấy đổi.
  Why — menu phụ không đổi nội dung chính gây khó hiểu. How — bấm Tổng quan › Điều hành › tab cần xem.
- Kiểm thử: typecheck + build; local `/?tab=po` → `/dieu-hanh?tab=po`, tab Theo PO sáng ở menu + trang; `/` hiện việc của bạn + bảng điều khiển + biểu đồ.

## 27/11/2026 — v0.132: Popup chi tiết vi phạm dễ nhìn · thu gọn thanh công cụ popup PO · PO tính theo giai đoạn tồn lâu nhất

- Yêu cầu (nguyên văn): "giao diện này khó nhìn quá, tiêu đề đừng tô đậm lên, tìm phương án khác dễ nhìn hơn" (popup chi tiết lỗi ở màn Vi phạm) · "thu gọn" (thanh công cụ
  tab Linh kiện của popup PO) · "1 PO có nhiều trạng thái đơn, thì khi filter theo trạng thái tồn lâu nhất, ví dụ PO có 3 đơn đặt thì 1 đơn đang đặt bù, 1 đơn chờ duyệt
  => tính theo đơn chờ duyệt. Khi lọc theo linh kiện thì mới tính đúng theo trạng thái của lk đó."
- Đã làm:
  - Chi tiết lỗi / vi phạm (`ViPham.tsx ChiTietViPham`): bỏ Modal 70% cũ (tiêu đề đậm, khung đỏ / xanh, bảng dài); dùng bố cục popup chi tiết 95% 2 khu. Đầu: tên lỗi + mức · trạng thái
    · bên chịu + nút thao tác; dòng phụ PO · LK · mã lỗi · người chịu. Khu chính: **luồng ngang của lỗi** Phát sinh lỗi → Nhắc nhở ×n → Hạn giải trình → Giải trình / Đã khắc phục /
    Vi phạm (mốc đang chờ tô cam nổi, vi phạm đỏ, chưa tới xám, bỏ qua nét đứt; rê chuột xem chi tiết), kết luận 1 câu nền nhạt, "Vì sao có lỗi" / "Cần làm gì" 2 cột,
    thông tin dòng (nhãn nhạt, giá trị chữ thường), "▾ Xem chi tiết" = các lần lỗi + lỗi khác trên LK. Khu phụ: nhắc nhở + lịch sử LK (bỏ mục giải trình trùng).
    Tiêu đề mục trong Lịch sử theo dõi chuyển chữ nhạt, không đậm.
  - Popup PO, tab Linh kiện: thanh công cụ + ô "Xem cả đơn hủy" + dòng hướng dẫn gộp 1 hàng (hướng dẫn vào ⓘ); bảng cao thêm.
  - Đơn PO: lọc cột Tiến trình + số đếm menu cấp 2 tính **mỗi PO 1 giai đoạn = giai đoạn tồn lâu nhất** (mốc sớm nhất còn dòng, `mocPo(r)[0]`). Luồng Tiến trình trên dòng
    vẫn vẽ mọi mốc. Theo LK vẫn lọc theo giai đoạn riêng từng dòng.
- 5W1H: Who — người xem lỗi / vi phạm; người lọc Đơn PO theo giai đoạn. When — bấm 1 lỗi ở màn Vi phạm; bấm menu cấp 2 giai đoạn. Where — màn Vi phạm & GT, popup PO,
  menu Đơn PO. What — nhìn 1 giây biết lỗi đang ở mốc nào; PO không bị đếm lặp ở nhiều giai đoạn. Why — popup cũ chữ đậm dày đặc, khó tìm ý chính; PO nằm ở nhiều giai đoạn
  làm số menu cộng lại lớn hơn số PO và PO chờ duyệt bị lẫn vào nhóm giao bù. How — mở lỗi xem luồng ngang + kết luận, cần thêm thì "▾ Xem chi tiết"; lọc giai đoạn bằng menu
  cấp 2 hoặc phễu cột Tiến trình; muốn theo từng dòng thì dùng Đơn PO › Theo LK.
- Kiểm thử: typecheck; local: `/api/eo/dem` tổng theo giai đoạn = 9 = số PO (trước đếm lặp); "PO cảnh báo" G3 = 2, G6 / G8 = 0, danh sách lọc khớp; popup lỗi R5 hiện luồng 4 mốc
  (Hạn giải trình đang chờ), 2 khu; popup PO thanh công cụ 1 hàng.

## 27/11/2026 — v0.131: PO tồn CEO bảng là chính · popup chi tiết chia 2 khu, bỏ tab trùng nhật ký

- Yêu cầu (nguyên văn): "1. Po tồn CEO cũng cần làm lại giao diện, ưu tiên table danh sách 2. Các giao diện UI chi tiết mở lên đang rất rối. tôi không biết phải xem
  cái gì, tăng kích thước toàn lên 95% diện tích làm việc. chia các khu vực thành các 2 khu vực, thông tin log, lịch sử, tiến độ... khu vực công theo dõi chính cần xem
  chính. 3. UI chi tiết hiện tại có nhưng tab trung với log đã có sẵn => kiểm soát và giảm bớt".
- Đã làm:
  - PO tồn CEO (`pages/CaCeo.tsx`): bỏ 2 thẻ lớn Rất hot / Giảm hot + hàng ô số + dòng giải thích dài; còn 1 thanh: Đang theo dõi / Đã xong · ô Mã CEO (có số ca) ·
    nút Rất hot / Giảm hot / Không thúc NCC 7 ngày (có số, bấm lại = bỏ) · ô tìm · Xóa lọc · số ca / PO / dòng · tải lại · Excel · chú giải ⓘ — rồi BẢNG (gộp theo ca,
    lọc / sắp xếp tiêu đề cột như cũ).
  - 3 popup chi tiết (PO, đơn hàng, mã linh kiện): mọi lớp popup = 95% màn hình (lớp chồng trước là 93%). Đầu popup chỉ còn tên + nút thao tác + 1 dòng thông tin.
    Thân chia 2 khu: **📌 Theo dõi chính** (trái, rộng) = luồng tiến trình 1 dòng (▾ Xem chi tiết) + tab + bảng; **🕘 Tiến độ · lịch sử** (phải) = số liệu, cảnh báo,
    phiếu đang chờ duyệt, nhật ký / lịch sử. Khu phải bấm "Thu gọn ⟩" thành 1 thanh dọc (nhớ trên máy) → khu chính rộng gần hết popup.
  - Bỏ tab trùng nhật ký: popup PO bỏ "Quy trình duyệt" (nhật ký nhóm Duyệt + khối "Đang chờ duyệt" ở khu phải) và "Mail & push" (nhật ký nhóm Mail & push) — còn
    Linh kiện · Kế hoạch & hàng về · Lỗi & giải trình · Tài liệu. Popup đơn hàng bỏ "Trao đổi NCC" (Lịch sử theo dõi đã có mail gửi / nhận, push, gọi / Zalo, ngày DK)
    và bỏ mục "Giải trình & vi phạm" trong Lịch sử theo dõi (trùng tab Lỗi & giải trình) — còn Chi tiết giai đoạn · Kế hoạch & hàng về · Lỗi & giải trình.
- 5W1H: Who — mọi người mở chi tiết PO / đơn hàng / mã LK; lãnh đạo + KH cung ứng xem PO tồn CEO. When — bấm 1 dòng ở bất kỳ danh sách nào; mở menu Đơn PO › PO tồn CEO.
  Where — popup xem nhanh (web, điện thoại: 2 khu xếp dọc), màn `/ca-ceo`. What — biết ngay phải xem đâu: trái = việc theo dõi, phải = diễn biến; ít tab hơn.
  Why — popup cũ đầu quá cao, 6 tab trong đó 2–3 tab lặp lại nhật ký; PO tồn CEO chiếm nửa màn bằng thẻ số. How — mở popup, xem luồng tiến trình rồi bảng ở khu trái;
  cần lịch sử thì xem khu phải (lọc nhóm / ô tìm); muốn rộng thì "Thu gọn ⟩", mở lại bằng thanh dọc "⟨ Tiến độ · lịch sử".
- Kiểm thử: typecheck + build; local 1440×900: popup PO 4 tab + 2 khu, thu gọn khu phải → khu chính 1290px, mở lại được; popup đơn hàng chồng lên = 1368×855 (95%), 3 tab,
  không còn mục Giải trình & vi phạm ở khu phải; PO tồn CEO hiện thanh + bảng.

## 27/11/2026 — v0.130: Gộp Tổng quan + Điều hành thành 1 màn "Tổng quan & điều hành"

- Yêu cầu (nguyên văn): "Gộp thành 2 màn" — trả lời câu hỏi v0.129 về 3 báo cáo Tổng quan / Báo cáo đặt LK / Điều hành (phương án: gộp Tổng quan + Điều hành, giữ Báo cáo đặt LK riêng).
- Đã làm: `/` = màn "Tổng quan & điều hành" (`pages/Dashboard.tsx`): trên cùng Việc cần xử lý của bạn + Bảng điều khiển mua hàng (tỷ lệ đáp ứng, tồn, giai đoạn),
  dưới là toàn bộ Điều hành (`DieuHanh nhung`: phạm vi người / NCC / kho, kết luận nhanh, ô sức khoẻ, luồng giai đoạn, các tab). Bỏ khối "bảng trách nhiệm lãnh đạo"
  trùng lặp (đã là tab Trách nhiệm NCC / nội bộ). Biểu đồ xu hướng EO + tỷ lệ theo trạng thái thành tab mới "📈 Xu hướng EO" (`pages/dieuhanh/XuHuongEo.tsx`).
  `/dieu-hanh` (giữ `?tab=`) tự chuyển về `/`. Menu Tổng quan còn 2 mục: Tổng quan & điều hành (cấp 2 = 8 tab `/?tab=`) · Báo cáo đặt LK.
- 5W1H: Who — mọi vai trò (lãnh đạo xem tab Trách nhiệm / Theo người; nhân viên xem việc của mình ở đầu trang). When — mở app (màn mặc định). Where — menu Tổng quan ›
  Tổng quan & điều hành. What — 1 màn thay 2: số tổng + truy trách nhiệm + xu hướng; Báo cáo đặt LK vẫn riêng để chốt số theo kỳ. Why — 2 màn cũ trùng bảng trách nhiệm,
  phải chuyển qua lại. How — cuộn xuống phần Điều hành, chọn phạm vi / bấm ô số / bấm tab (hoặc bấm tab ở menu cấp 2); link cũ tới Điều hành vẫn mở đúng tab.
- Kiểm thử: typecheck + build; local: `/dieu-hanh?tab=xu_huong` → `/?tab=xu_huong`, menu cấp 2 "Xu hướng EO" sáng, 2 biểu đồ hiện trong tab, không lỗi console.

## 27/11/2026 — v0.129: Menu 3 cấp (Tổng quan · Đơn PO · Vi phạm & GT), trang Vi phạm lấy bảng làm chính, cột Lỗi đối tác / nội bộ

- Yêu cầu (nguyên văn, rút gọn dòng): "thêm menu ở mục "Đơn PO" làm menu gốc, tách các menu phụ - Theo PO (trang hiện tại), Theo LK (gộp menu lk đặt vào đây),
  PO chờ tôi, PO tồn CEO, PO cảnh báo, Lỗi đối tác, Lỗi nội bộ, Báo cáo đẩy lên menu phụ của tổng quan "báo cáo đặt LK", Điều hành cùng thành menu phụ của
  tổng quan … trong các menu phụ cấp 1 - thêm menu phụ cấp 2 (là các giai đoạn của PO hoặc LK đó). Khi ấn và menu phụ hoặc menu phụ 2, danh sách sẽ tự filter
  theo lựa chọn đó." · "vi phạm sửa lại giao diện theo nguyên tắc table giao diện chính luôn là ưu tiên. các công cụ filter, lọc đẩy xuống table (tham khảo
  menu Đơn PO)" · "tách thành menu ở mục vi phạm & GT => logic giống đơn PO, chia nhỏ menu phụ theo các logic chính - menu phụ 2" · "Đổi tên Ca tồn CEO => PO tồn CEO"
  · "thêm menu Đơn PO => G1, G2" · "1 cột lỗi đối tác/nội bộ trong table danh sách".
- Đã làm:
  - Sidebar 3 cấp (`lib/nav.ts` + `AppShell`): menu gốc có mũi tên xổ / thu (nhớ trên máy); cấp 2 chỉ hiện dưới menu phụ đang chọn; số đếm cạnh menu phụ
    Đơn PO lấy từ `GET /api/eo/dem` (đỏ = cần làm); bấm lại mục cấp 2 đang chọn = bỏ lọc giai đoạn.
  - Tổng quan › Tổng quan · Báo cáo đặt LK (cấp 2: 3 báo cáo) · Điều hành (cấp 2: 7 tab, tab nằm trên URL `?tab=`).
  - Đơn PO › Theo PO (cấp 2: G1…G8, Đủ hàng, Từ chối, Đã hủy) · Theo LK (cấp 2: G1…G8 `?gd=`) · PO chờ tôi · PO tồn CEO (đổi tên từ "Ca tồn CEO", cấp 2: mã 201/202/203 `?ma=`)
    · PO cảnh báo (= PO có dòng ĐỎ) · Lỗi đối tác · Lỗi nội bộ. Cấp 2 các nhóm PO = giai đoạn tiến trình, chỉ hiện giai đoạn có PO; bấm → `/eo?chip=…&moc=G…` tự lọc cột Tiến trình.
  - 2 nhóm mới ở Đơn PO: "Lỗi đối tác (chưa xử lý)" / "Lỗi nội bộ (chưa xử lý)" = PO có vi phạm gộp CHƯA xử lý (cần giải trình + vi phạm hết hạn) theo bên chịu.
    Cột mới "Lỗi đối tác / nội bộ" (sau cột Vi phạm): số lỗi mỗi bên + số chưa xử lý, lọc / sắp xếp được; Excel thêm 2 cột.
  - Bên chịu tính trong JS bằng `benLoi` (`lib/maLoi.ts`, cùng luật `BEN_SQL`), gắn vào mỗi lỗi (`dsLoiDayDu` → `ben`) và đếm theo PO (`VpPo.ncc/nb/ncc_mo/nb_mo`).
  - Vi phạm & GT › Cần giải trình · Vi phạm (hết hạn) · Đã xử lý · Lỗi đối tác · Lỗi nội bộ (cấp 2 = bước / loại lỗi: G2–G3 chậm duyệt R5, G4 không thúc NCC R3,
    G5 chưa có ngày DK R1, G6 quá ngày DK R4, lỗi ghi tay) · Tổng hợp theo mã lỗi · Bảng mã lỗi.
  - Trang Vi phạm làm lại: bỏ dải thông báo, 7 thẻ số và khung lọc riêng; còn 1 thanh gọn như Đơn PO (Của tôi / Toàn bộ · ô nhóm trạng thái + cảnh báo có số đếm ·
    cách xem · ô tìm · chip lọc từ menu · số dòng · thao tác · Excel · chú giải ?) rồi BẢNG. Lọc mã lỗi / mức độ / bên chịu / người / kho / đối tác / ngày chuyển xuống
    tiêu đề cột (kiểu Excel) ở cả 4 cách xem; thêm cột Bên chịu, Kho, Đối tác.
  - `vite.config.ts`: cổng API proxy đọc biến `API_PORT` (mặc định 8790) để chạy local song song app khác.
- 5W1H: Who — mọi vai trò (nhân viên mua hàng, người duyệt, KH cung ứng, lãnh đạo). When — mỗi lần mở app tìm việc theo nhóm / giai đoạn.
  Where — thanh menu trái (web + điện thoại), màn Đơn PO, Theo LK, PO tồn CEO, Điều hành, Vi phạm. What — 1 cú bấm menu ra đúng danh sách đã lọc; cột Lỗi đối tác / nội bộ
  cho biết lỗi của PO do bên nào. Why — trước phải chọn nhóm + lọc cột tay, menu rời rạc (LK đặt, Ca tồn CEO, Điều hành nằm riêng), trang Vi phạm chiếm nửa màn bằng thẻ số
  trước khi thấy bảng. How — bấm menu gốc → menu phụ → giai đoạn; bấm lại giai đoạn để bỏ lọc; trong bảng bấm phễu tiêu đề cột để lọc thêm, "Xóa lọc" để về mặc định.
- Kiểm thử: typecheck BE + FE; chạy local (worker cổng 8791): `/api/eo/dem` trả `loi_doi_tac`, `loi_noi_bo`, `theo_moc`; Đơn PO › Lỗi nội bộ › G3 ra 4 PO = số trên menu;
  cột Lỗi đối tác / nội bộ hiện đúng; Vi phạm › Lỗi đối tác › G6 lọc đúng; Điều hành `?tab=ncc` mở đúng tab; Theo LK `?gd=G6`; không lỗi console.
- Còn dở: menu Vi phạm chưa có số đếm từng mục (dữ liệu vi phạm nặng, chỉ tải khi mở màn). Câu hỏi gộp 3 báo cáo Tổng quan / Báo cáo LK / Điều hành: đã giải thích, chờ chủ hệ thống chốt.

## 26/11/2026 — v0.128: Rà soát vi phạm bị chốt của NV KH cung ứng + bỏ toàn bộ vi phạm chốt trước đào tạo 20/11

- Yêu cầu: "1. kiểm tra xem vai trò của nhân viên tuyết có nhìn thấy các công việc bản thân cần giải trình không? các lỗi bị chốt là do tuyết không giải trình
  hay do hệ thống không đẩy sang cho tuyết giải trình." và "2. Bỏ toàn bộ vi phạm bị chốt từ trước 20/11 => tính là bỏ qua trước thời điểm đào tạo 20/11".
- Rà soát (D1 thật, chỉ đọc): tài khoản vai trò "KH cung ứng" — `canEditPlan` + `xemToanBoTheoDoi` + `duocGiaiTrinh` đều cho phép → thấy và giải trình được lỗi của mình
  (Việc của tôi, Vi phạm "Của tôi", số đỏ menu, popup nhắc). Hệ thống CÓ đẩy: từ 04/11 đến trước lúc chốt có 59 thông báo chuông (đã đọc cả 59) + 335 nhắc nhở
  "Hệ thống ghi lỗi — cần giải trình"; người dùng hoạt động thường xuyên nhưng 0 giải trình trước 18/11. Tuy nhiên 311/312 vi phạm bị chốt CÙNG LÚC 18/11 14:38:30 —
  đúng lúc tính năng tự chốt quá hạn (v0.092) lên production và áp HỒI TỐ cho lỗi mốc 01–11/11: trước đó chưa có hạn giải trình, chưa có nhắc "sắp hết hạn",
  popup nhắc (có từ v0.105, 19/11) hay thông báo đẩy (tài khoản chưa bật đẩy). Kết luận: lỗi được đẩy sang, người dùng chưa giải trình; nhưng việc "chốt" là do
  luật mới áp hồi tố, không có cảnh báo trước. Từ 18/11 16:04 đã giải trình 548 lần, hiện 0 lỗi chờ.
- Đã làm: migration `0028_bo_vi_pham_truoc_dao_tao.sql` — vi phạm `AUTO:QUA_HAN` chốt trước 2026-11-20 → `AUTO:CU` (bỏ qua, không tính vi phạm), nội dung ghi
  "chốt trước thời điểm đào tạo 20/11/2026" + giữ nội dung cũ; event `BO_VI_PHAM_CU`; tăng version `theo_doi`. Toàn hệ thống: 347 vi phạm / 3 người (311 · 28 · 8), chốt 18/11 14:38;
  giữ nguyên 1 vi phạm chốt 20/11 10:52 (mốc lỗi 09/11) vì không thuộc "trước 20/11". Lỗi mốc trước 20/11 còn chờ: 0 → không cần đổi luật tự chốt. Nhãn FE "Bỏ qua · lỗi cũ"
  nêu thêm "chốt trước đào tạo 20/11/2026".
- 5W1H: Who — người bị gán lỗi + quản lý xem màn Vi phạm / Điều hành / Ca CEO. When — áp 1 lần cho vi phạm đã chốt trước 20/11; vi phạm chốt từ 20/11 tính bình thường.
  Where — màn Vi phạm & giải trình (cột Trạng thái "Bỏ qua · lỗi cũ"), Đơn PO cột Vi phạm, Điều hành, bảng mã lỗi, API đọc. What — 347 vi phạm thành "bỏ qua",
  không tính vào số vi phạm / % / CEO; lịch sử lỗi vẫn giữ. Why — nhân viên chưa được đào tạo và luật chốt áp hồi tố không báo trước. How — tự động khi deploy, người
  dùng không phải thao tác; mở lỗi cũ thấy dòng giải thích.
- Kiểm thử: typecheck; migration chạy trên D1 local; production: 347 bản ghi ghi "đào tạo 20/11/2026", còn 0 vi phạm `AUTO:QUA_HAN` chốt trước 20/11, 1 vi phạm chốt 20/11 giữ nguyên.

## 26/11/2026 — v0.126: `POST /api/partner/theo-id` cho app Linh kiện đồng bộ ngày dự kiến sang ticket thiếu hàng

- Báo lỗi (nguyên văn): "Nhân viên báo bug: 3004022213 linh kiện này nhân viên đã cập nhật trên EO Mua hàng ngày dự kiến hàng về rồi. Nhưng trên app đặt hàng vẫn chưa có
  thông tin => kiểm tra các app liên kết xem logic nhận thông tin ngày dự kiến có bị bug không". Chốt cách sửa: "Có, EO ghi đè luôn".
- Tra D1 thật (chỉ đọc): dòng EO 9154 (PO 3TDO-000847, ID CRM `THB-000147`) có ngày dự kiến 07/12 từ 20/11; ticket THB-000147 bên app Linh kiện chỉ có ngày từ 26/11
  14:04 do Mua hàng gõ tay lại. Nguyên nhân: app Linh kiện không có đường nhận ngày từ EO (chỉ hiện khung xem). Phía EO trả dữ liệu đúng.
  Ảnh hưởng: 3 ticket THB + 39 ticket TLK đang mở trống / lệch ngày so với EO.
- Đã làm (bên này): tách lõi `GET /theo-id` thành `traTheoId`, thêm `POST /theo-id` { ids[], po_lk[] } tối đa 1000 mã / 1000 cặp. Phần ghi đè nằm ở app Linh kiện
  (v1.568, `lib/dongBoNgayEo.ts`, cron mỗi giờ).
- Kiểm thử: typecheck.

## 26/11/2026 — v0.127: Cửa sổ mở sau luôn nằm trên

- Yêu cầu (nguyên văn): "UI mở lên lại bị hiện phía sau UI cũ" (bấm 1 dòng trong danh sách chi tiết của Bảng trách nhiệm → popup đơn hàng nằm dưới danh sách).
- Nguyên nhân: cửa sổ (Modal) cố định lớp 200, popup xem nhanh cố định lớp 80+ → popup mở từ trong cửa sổ luôn bị che.
- Đã làm: lớp hiển thị theo thứ tự mở cho mọi cửa sổ và popup xem nhanh (cái mở sau nằm trên), Esc chỉ đóng lớp trên cùng; bộ lọc cột và menu ⋯ luôn nổi trên cùng.
- Kiểm thử local: Tổng quan → bảng → "> 30 ngày" → bấm dòng: danh sách lớp 210, popup 220, popup nằm trên; Esc lần 1 đóng popup, lần 2 đóng danh sách;
  chiều ngược: popup PO (210) → ⋯ → Lịch sử theo dõi (220) nằm trên; typecheck + build.

## 26/11/2026 — v0.125: Lỗi R5 "Chậm duyệt" — người duyệt trễ phải giải trình

- Yêu cầu: "Có, làm luôn" (đề xuất: thẩm định / duyệt mua / duyệt dòng sau ban hành quá 8 giờ làm việc → ghi 1 lỗi "Chậm duyệt" cho người duyệt, giải trình 16 giờ).
- Đã làm: migration 0027 (thêm quy tắc R5 vào bảng lỗi, dựng lại kèm 2 bảng con, giữ nguyên dữ liệu); ghi lỗi R5 cho đúng người đang giữ bước duyệt / dòng chờ duyệt,
  từ 27/11/2026 08:00, không ghi lùi; tự đóng khi đã duyệt / từ chối; chỉ người duyệt (hoặc Admin) giải trình; hiện ở Vi phạm / popup nhắc / số đỏ kể cả PO chưa ban hành;
  người đặt không bị tính; giải trình cả PO không đóng R5.
- Kiểm thử local (tạm dời mốc về 20/11 rồi trả lại, đã xoá dữ liệu thử): migration giữ nguyên 22 lỗi / 20 giải trình / 11 nhắc; quét ra 6 lỗi R5 (4 bước + 2 dòng sau BH)
  đúng người duyệt; màn Vi phạm hiện đủ 6 (mã ER.MH-005); giải trình lỗi người khác → READ_ONLY, lỗi của mình → lưu; PO view không gồm R5; duyệt bước → lỗi tự đóng
  "đã khắc phục"; typecheck + build.
- Ước tính production (chỉ đọc): 1 bước duyệt mua + 1 bước thẩm định đang chờ, 12 dòng sau BH chờ duyệt (1 người duyệt, cũ nhất từ 29/09) → khoảng 14 lỗi R5 từ 27/11.

## 26/11/2026 — v0.124: Bỏ duyệt dòng đã kết thúc, gom thao tác dòng vào nút ⋯, dòng chờ duyệt chưa tính lỗi

- Yêu cầu (nguyên văn): "1. đơn đã kết thúc, bỏ việc duyệt hoặc từ chối 2. hiện quá nhiều thao tác, rút gọn lại 1 nút xổ xuống hoặc click vào để mở UI đơn chi
  tiết rồi thao tác trên đó. 3. Các đơn bị quá hạn do người duyệt không duyệt này có hiện trong danh sách cần giải trình không?"
- D1 thật (chỉ đọc): 64 dòng sau BH đang "chờ duyệt", 52 dòng đã về đủ / kết thúc / hủy → chỉ 12 dòng thật sự còn cần duyệt (11 PO). 7 lỗi R1 bị ghi
  lên dòng còn chờ duyệt (PO 3TDO-000858, 24/11) — NV đã giải trình, giữ nguyên dữ liệu.
- Đã làm: điều kiện chờ duyệt chung (dòng còn mở) cho mọi nơi đếm / liệt kê + App Nhiệm vụ; popup PO ẩn Duyệt / Từ chối ở dòng đã kết thúc, nhãn "Đã về đủ · bỏ duyệt";
  cột Thao tác thành 1 nút ⋯ (xem chi tiết, ngày DK, giải trình, lịch sử, sửa, sửa mã, thay mã, kết thúc sớm, hủy), bấm dòng mở chi tiết đơn đặt; sửa lỗi máy:
  dòng chờ duyệt chưa bắt đầu tính giờ R1/R3/R4.
- Trả lời câu 3: trễ do người duyệt hiện KHÔNG vào danh sách cần giải trình — chỉ hiện ở Duyệt đang treo, Bảng trách nhiệm, App Nhiệm vụ.
- Kiểm thử local: typecheck + build; popup PO có 5 nút ⋯, menu 8 mục có chữ; API approvals/count, post-issue, viec-can-lam, eo, dieu-hanh, dashboard/quan-ly, xem bổ sung 200.

## 26/11/2026 — v0.123: Bảng trách nhiệm dễ nhìn hơn + giải thích tổng PO

- Yêu cầu (nguyên văn): "1. thiết kế hơn khó nhìn => xem lại cách thiết kế để người dùng dễ nhìn, dễ quan sát số liệu hơn 2. Tại sao tổng lại không bằng PO lỗi
  lẻ cộng lại ví dụ 26 + 12 tổng lại là 30?"
- Giải thích: 1 PO có thể có dòng ở cả 2 bên (một phần đã gửi đơn NCC, một phần chưa) → tính ở cả nhóm NCC và nhóm nội bộ, Tổng chỉ đếm 1 lần (26 + 12 − 8 = 30).
  Ca lỗi gộp theo PO nên cũng vậy. Các cột đếm theo dòng (đơn đặt, SL, tồn > n ngày) cộng khớp.
- Đã làm: tiêu đề 2 tầng theo nhóm chỉ số có màu nền; mỗi ô 1 số (căn phải, chữ số đều), phụ chỉ còn % ở Đơn đặt / SL tồn / > 30; ô xấu tô nền đỏ đậm dần theo
  mức; số 0 hiện "·"; bỏ gạch chân, rê chuột vào số có viền xanh; hàng nhóm có vạch màu (xanh NCC, cam nội bộ), hàng con thụt lề; "Đã GT" thành nhãn % màu;
  "Ai giữ" chỉ tên đầu + số (+n, rê xem đủ); cột tên cố định khi cuộn ngang; ghi chú dưới bảng số PO / ca lỗi nằm ở cả hai bên.
- Kiểm thử local: typecheck + build; đọc DOM bảng: 4 nhóm tiêu đề, 17 cột, các hàng đúng số như trước (ô trống "·").
  Chưa chụp được màn hình (khung trình duyệt đang ẩn) — xem bằng mắt trên production.

## 26/11/2026 — v0.122: Bảng trách nhiệm tồn đọng NCC / nội bộ cho CEO

- Yêu cầu (nguyên văn): "với các vấn đề CEO quan tâm, có thể tạo 1 bảng table danh sách lỗi NCC, lỗi nội bộ rồi các tính số ca PO, số đơn đặt, số linh kiện tồn,
  tỷ lệ %, số đơn tồn trên 7 ngày, 14 ngày, 21 ngày, trên 30 ngày, tỷ lệ đã giải trình, số ca còn chưa giải trình + các chỉ số nếu bạn cảm thấy CEO cần quan tâm ...
  nhìn nhanh là thấy vấn đề. có thể click vào để xem danh sách chi tiết".
- Đã làm: bảng ở đầu Tổng quan (lãnh đạo) + tab mặc định Điều hành. Hàng Lỗi NCC (từng NCC), Lỗi nội bộ (từng khâu), PO chờ thẩm định / duyệt (không cộng tổng), Tổng.
  Thêm chỉ số: quá / chưa có ngày DK, không thúc NCC 7 ngày, cấp CEO, tồn lâu nhất, ca lỗi tách NCC / nội bộ, không giải trình, ai giữ nhiều nhất. Bấm ô số →
  danh sách dòng (lọc / sắp xếp kiểu Excel, xuất Excel, bấm dòng mở popup). Backend thêm bên đang giữ + lỗi theo dòng vào /api/dieu-hanh.
- Kiểm thử local: typecheck + build; Tổng quan và Điều hành hiện bảng; bấm "> 30 ngày" ra 7 dòng; bấm hàng PO chờ duyệt ra 6 PO; console không lỗi.
- Lưu ý: dòng ở G5 / G6 / G8 nhưng hệ thống chưa ghi nhận thư gửi đơn cho NCC (thư không CC hộp theo dõi / không gắn được dòng) được tính là nội bộ
  "chưa gửi đơn NCC" — đúng luật "gửi mail chậm là lỗi nội bộ", nhưng nếu thư thật có gửi mà không đồng bộ thì cần soát cách gửi.

## 26/11/2026 — v0.121: Giải trình chọn "Do ai" theo giai đoạn, bằng chứng tuỳ chọn, báo cáo trách nhiệm Nội bộ / NCC

- Yêu cầu (nguyên văn): "Giải trình sẽ thêm mục lựa chọn do ai, thêm bằng chứng không bắt buộc. các giai đoạn sẽ đều có người chịu trách nhiệm: chờ duyệt lỗi do người
  duyệt, chờ hàng lỗi do nhà nCC, gửi hàng muộn lỗi do ncc... còn việc chậm giải trình là lỗi do không giải trình tính riêng. => chia ra việc lên PO, duyệt, gửi mail
  chậm.. là lỗi nội bộ, còn từ khi gửi mail yc đến khi hàng về chậm thì là do nhà cc".
- Bối cảnh (D1 thật, chỉ đọc): 554 giải trình thật từ 01/11 đều để Ai = Người đặt, 0 giải trình chọn nguyên nhân NCC → báo cáo "do ai" không dùng được.
- Đã làm: bên chịu theo giai đoạn (G1–G4, G7 nội bộ; G5, G6, G8 NCC; G5 đổi từ "NV đặt hàng" sang NCC); ô "Do ai" ở 4 form giải trình chia nhóm NCC / Nội bộ,
  tự gợi ý theo giai đoạn của lỗi (R1/R4 → NCC, R3 → người đặt), đổi được; ảnh / thư bằng chứng tuỳ chọn cho mọi lỗi; lỗi hệ thống mới ghi sẵn Do ai theo gợi ý;
  Điều hành › Nguyên nhân & xu hướng thêm khối "Trách nhiệm chậm trễ theo bên" (Nội bộ / NCC / Không giải trình đúng hạn tính riêng theo người); sửa chữ hướng dẫn cũ
  "bắt buộc ảnh" ở Việc của tôi, Vi phạm, Giải trình hàng loạt, Bảng mã lỗi.
- Kiểm thử local: typecheck + build; Điều hành hiện khối 3 bên; tạo lỗi R1 thử → form tự điền "Đối tác / NCC" + nhãn "Nhà cung cấp" + "G5 Chờ ngày DK — NCC chịu",
  gửi không ảnh → lỗi "Đã giải trình", ai_ma DOI_TAC, hinh_anh rỗng; đã xoá dữ liệu thử.
- Lưu ý: lỗi / giải trình cũ giữ nguyên dữ liệu; báo cáo bên chịu tính lỗi chưa giải trình theo giai đoạn nên số NCC sẽ tăng ngay cả với lỗi cũ.

## 26/11/2026 — v0.120: Đơn tồn của PO ban hành trước 21/10 cũng bị nhắc giải trình R4

- Yêu cầu (nguyên văn): "tại sao ca này chậm ngày dự kiến lâu như vậy rồi mà chưa bị tính lỗi?" (dòng 2013080056, PO 3TDO-000714) → "Có, làm luôn".
- Nguyên nhân: PO ban hành 22/09, trước mốc áp dụng quy tắc `theo_doi_ap_dung_tu` = 21/10 → dòng chỉ được theo dõi, không sinh lỗi R1/R3/R4. Bản v0.115
  ("tồn thì vẫn tiếp tục đẩy giải trình") đặt trong vòng lặp đã lọc `ap_dung` nên sót các PO 01/07 – 20/10.
- Đã làm: `danhGiaQuyTac` ghi R4 cho dòng đó từ 27/11/2026 08:00 (không ghi lùi) — quá ngày DK trước mốc → 1 lỗi `…:TON`, sau mốc → R4 thường; chỉ R4.
  Việc của tôi (mục giải trình) + số đỏ menu "Linh kiện đặt cần xử lý" tính cả dòng này khi có lỗi chờ.
- Ước tính D1 thật (chỉ đọc) trước khi làm: ~54 dòng / 10 PO / 3 người đặt, ngày DK 04/08 – 15/11 (gồm 2 dòng 2013080056).
- Kiểm thử local (tạm dời mốc sang 26/11 08:00 rồi trả lại, đã xoá dữ liệu thử): 4 dòng cũ quá ngày DK → 4 lỗi R4 `:TON`, quét lại không trùng; Việc của tôi
  hiện 4 dòng ở mục giải trình, hạn 16h LV; typecheck + build qua.
- Còn để ý: sáng 27/11 sau 08:00 kiểm số lỗi `:TON` mới trên production.

## 24/11/2026 — Tách CLAUDE.md thành bản rút gọn + CLAUDE-full.md (không đổi code)

- Yêu cầu (Trợ lý Mây theo lời Giám đốc): CLAUDE.md ~64 KB làm phiên Claude đám mây nặng bộ nhớ → rút dưới ~10 KB, chi tiết sang tệp riêng.
  Anh Thái: *"tạo riêng 1 file claude.md rút gọn cho đối tác, 1 file claude-full.md để dành cho việc lưu chi tiết các công việc sau này"*.
- Đã làm: `git mv CLAUDE.md CLAUDE-full.md` (giữ nguyên nội dung, thêm đầu đề); `CLAUDE.md` mới ~8 KB: hệ thống, lệnh, 14 luật, nguồn định nghĩa
  duy nhất, kết nối, tài liệu, mục Trợ lý Mây. Từ nay chi tiết ghi vào `CLAUDE-full.md`.
- Kiểm thử: `wc -c CLAUDE.md` = 7.978 byte. Không đổi mã nguồn, không deploy.

## 24/11/2026 — v0.119: Cửa sổ thông tin eOffice (popup Giám đốc)

**Yêu cầu (nguyên văn):** "làm luôn cho toàn bộ hệ thống app dvbh: đặt lk, đổi trả, ông thợ, vi phạm, tiếp nhận..." (+ "thêm cả muahang", "cả ccdc") — tài liệu "API Cửa sổ thông tin — dành cho app ngoài (ETX87)".

**Đã làm:** chép nguyên bộ mã mẫu từ linh-kien-app v1.556: `backend/src/lib/cuaSoThongTin.ts` + `GET /api/cua-so` (không cần đăng nhập; Worker gọi `csApi` eOffice bằng secret `CUA_SO_KHOA`, đệm 60 giây, kèm tranh SVG) và `frontend/src/components/CuaSoThongTin.tsx` (gắn ở điểm render gốc, ngoài App → hiện cả màn đăng nhập, phủ trên mọi popup). Hiện mỗi lần mở app + khi quay lại sau ≥ 10 phút ẩn; nút "Vào app" khoá `khoaNutGiay` giây; Esc / Back chỉ đóng sau khi hết khoá. API lỗi / chậm / chưa đặt khoá → không hiện, vào app bình thường.

**Kiểm thử:** build 0 lỗi; sau deploy gọi `/api/cua-so` trên production trả đúng cửa sổ đang bật. Giao diện đã xem trên linh-kien-app (cùng 1 component).

**Còn dở:** đang dùng chung mã khoá với các app khác — nên xin mã riêng cho app này ở eOffice › Quản trị › Cửa sổ thông tin › Kết nối app ngoài rồi đặt lại secret `CUA_SO_KHOA`.

## 23/11/2026 — v0.118: Điều hành — thêm tab "Theo PO"

- Yêu cầu (kèm ảnh thanh tab màn Điều hành): "bổ sung tab theo PO".
- `pages/DieuHanh.tsx`: tab "📦 Theo PO (n)" ngay sau Điểm nóng — `gomPo` gom dòng đang mở theo PO (cùng phạm vi lọc người / NCC / kho), `BangPo` bảng kiểu Excel:
  PO · Mức (nặng nhất) · Người phụ trách · NCC · Kho · Dòng mở (thiếu) · Đỏ · Quá DK · Cấp CEO · Lỗi chờ GT · Tồn max (lùi DK) · Dòng không thúc 7 ng · Hoạt động cuối.
  Bấm dòng → popup PO; bấm số → Điểm nóng lọc theo PO + tiêu chí (bộ lọc `poChon`, nhãn "PO … ×", nút Xóa lọc bỏ luôn).
- Kiểm thử local (dữ liệu demo): tab hiện 2 PO, sắp đỏ trước; bấm số Đỏ của PO 3TDO-000001 → Điểm nóng còn 4 dòng của PO đó + nhãn "PO 3TDO-000001 ×".

## 23/11/2026 — v0.117: Chọn số dòng / trang cho bảng; LK đặt mặc định 8 dòng + thanh cuộn ngang trên đầu

- Yêu cầu (kèm ảnh màn LK đặt xem nhóm theo PO): "thêm lựa chọn số dòng hiện thị, 4, 8, 16..." → "ở màn hình này, mặc định cho xem 8 dòng, thanh kéo hiện top".
- `components/DataTable.tsx`: thanh phân trang có ô "n dòng / trang" (4, 8, 16, 32, 64, 128 + số mặc định riêng của bảng) cho MỌI bảng phân trang phía máy;
  hiện cả khi chỉ có 1 trang (để tăng / giảm); prop `luuSoDong` nhớ lựa chọn, `thanhTren` thêm thanh cuộn ngang trên đầu bảng (đồng bộ với thanh dưới).
- `pages/DonHang.tsx` (LK đặt): mặc định 8 dòng (trước 20), nhớ ở `sdh-so-dong`, bật `thanhTren`.
- Kiểm thử local (dữ liệu demo 7 dòng): mặc định 8 → "Hiển thị 1–7 / 7"; chọn 4 → "1–4 / 7", 2 trang; xem nhóm theo PO vẫn chia theo nhóm; tải lại vẫn giữ lựa chọn;
  kéo thanh trên → bảng cuộn ngang theo.

## 23/11/2026 — v0.116: Đẩy PO đang chờ duyệt lên App Nhiệm vụ eOffice (Cổng nhiệm vụ)

- Yêu cầu: "phân tích 2 file "api-cong-nhiem-vu" và "ket-noi-app-nhiem-vu" => xác định xem có thể thêm nút đẩy việc PO đang chờ duyệt lên hệ thống này không?
  PO tạo xong sẽ chờ duyệt, ấn nút thì việc tồn sẽ được đẩy lên kèm link của PO cần duyệt" → "Làm luôn".
- Đã làm: `lib/congNhiemVu.ts` gom việc chờ duyệt (thẩm định, duyệt mua, dòng thêm sau BH gộp theo PO) theo từng người, gửi ảnh chụp đủ lên cổng; route
  `GET/POST /api/cong-nhiem-vu`; tự gửi sau request khi hàng chờ đổi + cron mỗi giờ; nút "📤 App Nhiệm vụ (n)" ở thanh công cụ Đơn PO; đăng nhập quay lại đúng
  đường dẫn đang mở (`?next=`) để link `/eo/<id>` từ App Nhiệm vụ mở đúng PO. Khoá app nạp bằng `wrangler secret put TASK_FEED_KEY`.
- Kiểm tra D1 thật (chỉ đọc) trước khi làm: đang chờ 2 phiếu thẩm định, 1 phiếu duyệt mua, 57 dòng thêm sau BH (người duyệt mua có chức danh Tổng Giám đốc → cần
  dấu `gd`, đã gắn cho duyệt mua / dòng thêm).
- Kiểm thử: typecheck; local (dữ liệu demo, chưa có khoá) nút hiện "(6)" = 2 thẩm định + 2 duyệt mua + 2 PO có dòng thêm / 3 người, popup báo chưa nạp khoá;
  production (sau deploy, khoá đã nạp): lần gửi đầu `ok` — 3 người / 13 việc (2 thẩm định, 1 duyệt mua, 10 PO có tổng 57 dòng thêm sau BH), không người nào
  "không tra ra"; hỏi lại cổng: người duyệt mua giữ 11 dòng, đúng tag / link `/eo/<id>` / `gd` / `count`; đăng nhập `?next=/eo/288` lưu đường dẫn, `?next=//…` bị bỏ.
  Lần đầu cổng không bắn thông báo (đúng đặc tả) — thông báo đẩy sẽ có từ PO trình / chuyển bước tiếp theo.
- Còn để ý: 10 PO có dòng thêm sau BH chờ duyệt từ tháng 6–8/2026 → hiện đỏ (quá hạn) ở App Nhiệm vụ của người duyệt mua; cần người duyệt xử lý hoặc từ chối.

## 23/11/2026 — v0.115: Bỏ lỗi cũ trước 01/11 nhưng đơn tồn vẫn tiếp tục bị nhắc giải trình

- Yêu cầu: "trước 1/11 bỏ lỗi thôi, chứ tồn thì vẫn tiếp tục đẩy giải trình vi phạm và theo dõi tiếp".
- Kiểm tra D1 thật (chỉ đọc), dòng mở từ trước 01/11: chưa có ngày DK 14 dòng — 14/14 vẫn có lỗi mới từ 01/11 (R1 lặp thứ 3/6, R3 thứ 2/4) ✓; quá ngày DK 13 dòng — chỉ 9/13 có lỗi
  mới: R4 chỉ ghi 1 lần cho mỗi ngày DK, ngày DK quá từ tháng 10 → lỗi đó vừa bị bỏ (vi phạm cũ) → 4 dòng tồn không còn bị nhắc giải trình.
- Sửa `danhGiaQuyTac`: dòng quá ngày DK có hạn cập nhật trước 01/11 mà vẫn tồn → ghi thêm 1 lỗi R4 mốc `R4_TON_TU` = 24/11/2026 08:00 (khoá `…:TON`), hạn giải trình 16h LV → 25/11 17:00.
- Kiểm thử local (tạm dời mốc sang 23/11 trong code + mở mốc áp dụng ở DB local, chạy quét rồi trả lại, đã xoá dữ liệu thử): 3 dòng quá ngày DK từ tháng 10 sinh lỗi R4 `:TON` chờ giải trình.

## 23/11/2026 — v0.114: Việc của tôi — nhóm lỗi cần giải trình theo PO / mã LK + giải trình hàng loạt; sửa "dùng thư làm bằng chứng" bị server chặn

- Yêu cầu: "ở mục việc của tôi, có phép nhóm các vần đề cần giải trình theo PO hoặc mã linh kiện, vì chúng ta có chức năng giải trình hàng loạt => tận dụng tối đa".
- `pages/ViecCuaToi.tsx` `BangGiaiTrinh`: mục ④ xem Theo PO / Theo mã linh kiện / Từng dòng (nhớ lựa chọn), dòng tiêu đề nhóm (hạn sớm nhất, số dòng, số lỗi,
  nút "Giải trình cả nhóm"), ô tick từng dòng / cả nhóm / tất cả → "Giải trình chung (n dòng · n lỗi)" = `GiaiTrinhDongModal` (cùng chức năng LK đặt).
- LỖI phát hiện khi thử: v0.113 thêm ô "dùng thư NCC làm bằng chứng" nhưng 4 API giải trình ở server vẫn bắt buộc ảnh R1/R4 → luôn báo "Bắt buộc có ảnh".
  Sửa: `kiemBangChung` — nhận `dung_mail`, kiểm từng dòng có thư đồng bộ / liên hệ NCC; không có → `THIEU_THU` + thông báo rõ.
- Kiểm thử local (lỗi thử R4 trên 2 PO, mở tạm mốc áp dụng rồi trả lại, đã xoá dữ liệu thử): nhóm theo PO hiện 2 nhóm; tick tất cả → giải trình chung 2 dòng;
  dòng không có thư → báo THIEU_THU; thêm thư thử cho 1 dòng → lưu được (Ai = Đối tác / NCC, phạm vi NHIEU, nội dung kèm "[Bằng chứng: thư …]"), dòng rời mục ④.

## 23/11/2026 — v0.113: Sửa các vấn đề khi đứng vai NV đặt hàng (chờ NCC báo ngày, form giải trình, mời bật push) + bỏ vi phạm cũ trước 01/11

- Yêu cầu: "tôi kiểm tra thì công việc của tôi của đồng thị tuyết rất nhiều và bị quá hạn rất xa, nhưng không thấy nv giải trình, hãy check lại có bị bug không? …
  thử đứng với vai trò nv đó" → sau báo cáo: "fix các lỗi tìm thấy, tuy nhiên các lỗi vi phạm cũ trước tháng 11 thì bỏ qua (auto bỏ vi phạm do vi phạm cũ)".
- Kiểm tra D1 thật (chỉ đọc): NV có ~200 giải trình 18–21/11, 0 lỗi đang chờ; việc tồn = 30 dòng chưa có ngày DK + 24 dòng quá ngày DK, gần như toàn Karofi; thư Karofi
  trả lời không có ngày (trống / "CCTT" / "chờ mua hàng phản hồi" / "đang xin hình ảnh bên 3T" / "MOQ = 400"); mọi giải trình để Ai = Người đặt (mặc định form);
  898 lỗi (mốc 07/10–11/11) bị đóng "quá hạn" cùng lúc 18/11 14:00 (lần chạy đầu tự đóng, trước khi có popup / push); 0 thiết bị bật push toàn hệ thống.
  Không có bug chặn giải trình (quyền KH cung ứng đủ).
- Đã sửa: (1) "Chờ NCC báo ngày" — nút "⏳ NCC chưa có ngày" ở Việc của tôi + ô tick trong form "Ghi nhận nhắc đối tác" (thêm kênh Mail), hẹn hỏi lại ≤ 7 ngày,
  tạm dừng lỗi lặp R1 / R3, mục riêng ở Việc của tôi, không tính số đỏ / push; (2) form giải trình: Ai chịu bắt buộc chọn, gợi ý Đối tác / NCC từ thư không có ngày,
  dùng thư đã lưu thay ảnh (4 form); nhãn lỗi "trong 48h" → "đúng hạn (8h / 16h làm việc)"; (3) vi phạm cũ: mốc trước 01/11/2026 → `AUTO:CU` "Bỏ qua · lỗi cũ"
  (601 lỗi / 9 PO / 2 người trên production; 348 vi phạm từ 01/11 giữ nguyên), event `BO_VI_PHAM_CU`; (4) thẻ mời bật thông báo đẩy / hướng dẫn mở chặn.
- Migration 0026 dựng lại `tl_lien_he` (CHECK kênh có MAIL + cột hen_lai; production 0 dòng lúc chạy).
- Kiểm thử local: lỗi cũ → TU_CU (vi phạm còn 1); Việc của tôi (toàn bộ, mở tạm mốc áp dụng ở DB local rồi trả lại) bấm "⏳ NCC chưa có ngày" → form sẵn Mail + hẹn 25/11 →
  lưu → dòng sang "Đang chờ NCC báo ngày" (còn 2.7 ngày LV), ③ từ 7 còn 6 (lần đầu lỗi CHECK kênh MAIL → sửa migration dựng lại bảng); form giải trình: Ai trống, thư NCC thử
  "CCTT" → gợi ý 1 bấm điền Đối tác / NCC + NCC không phản hồi + nội dung; thẻ push hiện hướng dẫn mở chặn (trình duyệt thử đang chặn). Chưa thử được: R1 lặp / R3 bị bỏ qua
  đúng ngày thứ 2-6 thật (cần chờ lịch), bật push trên điện thoại thật. Đã xoá dữ liệu thử local.

## 23/11/2026 — v0.112: Ô tìm chung trên thanh tab cho mọi tab của popup PO / đơn hàng

- Yêu cầu: "7. chuyển công cụ tìm kiếm lên chung và dùng cho tất cả các tab có thể tìm kiếm" (ảnh: popup đơn hàng, ô trống bên phải thanh tab).
- `O_TIM` (`components/quickview/QuickView.tsx`): ô tìm ở cuối thanh tab, viền màu khi đang tìm, nút × xoá; giữ chữ khi đổi tab.
  Popup đơn hàng: Chi tiết giai đoạn (tên / vai trò / mã lỗi), Kế hoạch & hàng về (đợt + phiếu AMIS), Mã lỗi & giải trình, Trao đổi NCC (mở bảng chi tiết, "Tìm …: x / y mục").
  Popup PO: thêm Kế hoạch & hàng về, Quy trình duyệt (người duyệt / ghi chú), Tài liệu, Mã lỗi & giải trình (trước chỉ Linh kiện + Mail & push; trước đổi tab thì xoá chữ).
  `DataTable` prop `q` (ô tìm ngoài, ẩn ô tìm riêng của bảng).
- Kiểm thử: typecheck; local — popup đơn hàng MIC-IP12: gõ "push" ở tab Mã lỗi còn 3 lỗi R3, đổi sang Trao đổi NCC vẫn giữ chữ, 3 / 4 mục; popup PO 3TDO-000001:
  "cam" lọc Linh kiện còn 1 dòng, sang Kế hoạch vẫn lọc 1 dòng.

## 23/11/2026 — v0.111: Cảnh báo cấp CEO ở popup PO gọn lại

- Yêu cầu: "6. diễn giải này đang quá rối, đọc không hiểu gì" (ảnh: khung đỏ "76 dòng ở cấp CEO: Ngày dự kiến cách ngày đặt 44 ngày, chưa có hàng; 4 lỗi; …" ở popup PO).
- `routes/xemNhanh.ts` (`GET /xem/eo/:id/bo-sung`, `canh_bao`): trước nối mọi lý do của mọi dòng; nay 1 câu tóm tắt theo 3 tiêu chí CEO (từ `ceo_chi_tiet`):
  "n dòng cấp CEO (hệ thống tự tính): x dòng ngày dự kiến cách ngày đặt ≥ 30 ngày (xa nhất … ngày) · y dòng lùi ngày dự kiến ≥ 3 lần (nhiều nhất …) · z dòng có ≥ 3 lỗi
  (nhiều nhất … lỗi). Chi tiết từng dòng ở tab "Mã lỗi & giải trình"." Cảnh báo lỗi chờ đổi thành "n lỗi cần giải trình (còn hạn — quá hạn sẽ thành vi phạm)".
- Kiểm thử: typecheck; local gọi API popup PO (dữ liệu demo không có dòng cấp CEO nên chưa thấy câu mới trên dữ liệu thật — kiểm tra trên production sau deploy).

## 23/11/2026 — v0.110: Chỉ hết hạn không giải trình mới tính vi phạm, hạn giải trình 16h LV, gộp bước giống nhau, bảng PO cuộn trong khung

- Yêu cầu: chọn "Yes, change counting" (chỉ tính vi phạm khi hết hạn không giải trình) + "5. thời gian giải trình là 16h làm việc trước khi bị tính lỗi)"
  + "trong log gải trình chung thì cũng nhóm các bước giống nhau lại (tham khảo app dvbh)" + "4. table này hiện 4 dòng => hiện thanh kéo trái phải, lên xuống luôn hiện trên cùng"
  (bảng linh kiện popup PO). Giữ yêu cầu 3 (cấp CEO tự tính như logic cũ).
- Đếm vi phạm: `lib/baoCaoLoi.ts` `dsLoiDayDu` thêm `vi_pham` / `han_gt` / `con_gio_gt` / `so_lan_xau` (mức độ "lặp" chỉ đếm lần chưa xử lý / vi phạm), `trangThaiViPham`
  ưu tiên TU_QUA_HAN; `lib/dieuHanh.ts` VpPo thêm `vi_pham` + trạng thái VI_PHAM, `loi30.vp`; màn Vi phạm: ô "Cần giải trình" + ô mới "Vi phạm", lọc trạng thái "Vi phạm",
  cột Hạn giải trình, kết luận trong chi tiết, cột Vi phạm ở theo PO / người / mã; Đơn PO cột Vi phạm; Điều hành cột "Vi phạm 30 ng". Chữ "Người vi phạm" → "Người chịu lỗi".
  Nội dung tự đóng mới: "Tự đóng lỗi … không tính vi phạm" / "Hết hạn giải trình … → ghi nhận VI PHẠM" (bản ghi cũ giữ chữ cũ). Cấp CEO KHÔNG đổi.
- Hạn giải trình 16h LV (`hanGiaiTrinh`, `HAN_GT_16_TU` = 24/11/2026): lỗi có mốc trước đó giữ 56h — không biến lỗi đang chờ (đã hứa 56h) thành vi phạm hàng loạt.
  Lọc thô SQL tự đóng / nhắc sắp hết hạn đổi -6/-5 ngày → -1 ngày. Ngưỡng: quá lâu 24→8h, rất lâu 56→12h, Điều hành đỏ 56→12h. Văn bản 56h → 16h (màn Vi phạm, bảng mã lỗi, LK đặt, Ca CEO).
- Lịch sử theo dõi: mục Hoạt động liền nhau cùng bước (cùng người + cùng nội dung giải trình, cùng lần hệ thống tự đóng, cùng tiêu đề mail, cùng đợt push, cùng người sửa ngày DK)
  gộp 1 dòng "×n" (mới nhất đầy đủ, bấm xem các lần trước), "Hiện từng mục" / "Gộp bước giống nhau" — theo mẫu app DVBH `GiaiTrinhLichSu`.
- `DataTable` prop `khungCao`: bảng cuộn trong khung, tiêu đề dính, thanh kéo ngang thêm ở trên đầu (đồng bộ 2 chiều); popup PO tab Linh kiện dùng `max(300px, calc(95vh - 420px))`.
- Kiểm thử: typecheck + build; local: lỗi thử mốc 24/11 08:00 → hạn GT 25/11 17:00 (16h LV), "Cần giải trình", popup nhắc ghi 16 giờ; lỗi R4 cũ hết hạn → `vi_pham`;
  màn Vi phạm: 1 cần GT / 3 vi phạm; popup PO: thanh ngang trên đầu kéo bảng, cuộn dọc trong khung, tiêu đề đứng yên; Hoạt động 11 mục gộp còn 6 nhóm (×4 tự đóng, ×3 push).
  Đã xoá lỗi thử khỏi DB local. Chưa thử với PO thật nhiều dòng (327 dòng) trên production.

## 23/11/2026 — v0.109: Lịch sử theo dõi gọn + phân biệt "Cần giải trình" với "Vi phạm"

- Yêu cầu: "1. các thông tin diễn giải lịch sử đang rất rối, rút gọn lại chỉ lấy thông tin chính + nút mở rộng nếu người dùng có nhu cầu đọc chi tiết.
  2. Cần phân biệt rõ là giai đoạn cần giải trình (có hạn giải trình) - hết hạn không giải trình thì mới tính là vi phạm lỗi. => trong các log, mô tả cũng cần làm rõ
  được quan điểm này để người đọc, người bị vi phạm hiểu rõ tại sao tôi bị lỗi này" và "3. tuy nhiên các lỗi gửi sang CEO sẽ có lỗi không cần thời gian giải trình
  mà là tự tính như quá 30 ngày từ ngày tạo, hoặc mắc quá x lần lỗi... như logic cũ".
- `pages/theodoi/shared.tsx` `LichSuDong` (panel "Lịch sử theo dõi" popup đơn hàng + modal lịch sử): 2 khối — **Giải trình & vi phạm** (1 dòng / nhóm lỗi: trạng thái + quy tắc
  + ngày + hạn GT; bấm mở "Vì sao có lỗi" / "Kết luận" / người chịu / mã lỗi / nội dung giải trình) và **Hoạt động** (mail, giải trình, gọi/Zalo, push, ngày DK gộp 1 dòng thời
  gian, mỗi mục 1 dòng cắt "…", bấm mở chi tiết; lọc loại chọn nhiều; 8 mục mới nhất + "Xem thêm"). Nút "▾ Xem chi tiết / ▴ Thu gọn" mở hết.
- `lib/giaiTrinh.tsx` (mới): trạng thái Cần giải trình / Đã giải trình / Đã khắc phục / VI PHẠM / Ghi khi giải trình, hạn GT = mốc + 56 giờ LV (bản sao `congGioLV`), câu
  "Vì sao" theo R1/R3/R4, câu "Kết luận". Dùng ở bảng giai đoạn (cột "Giải trình / vi phạm": n vi phạm · n cần GT · n đã xử lý, rê chuột xem lý do) và tab
  "Mã lỗi & giải trình" (cột mới "Hạn giải trình", "Hạn" đổi tên "Mốc lỗi"; cấp CEO ghi "tự tính — không cần" hạn GT).
- KHÔNG đổi cách đếm: số lỗi, ngưỡng CEO "≥ 3 lỗi", mức độ, màn Vi phạm vẫn đếm mọi lỗi như trước. Cấp CEO giữ logic cũ (yêu cầu 3).
- Kiểm thử: typecheck + build; local (dữ liệu demo) popup MIC-IP12: VI PHẠM 1 / Đã khắc phục 4 / Ghi khi giải trình 2, mở dòng R4 hiện đúng "Vì sao… 31/10/2026 đã qua…"
  + "Hết hạn giải trình 11/11/2026 12:00 (56 giờ làm việc)… → ghi nhận VI PHẠM"; tab Mã lỗi hiện cột Hạn giải trình; console không lỗi. Chưa có dữ liệu demo lỗi đang trong hạn.
- Còn mở: có đổi cách ĐẾM (chỉ tính vi phạm khi hết hạn không giải trình — màn Vi phạm, ngưỡng CEO "≥ 3 lỗi", mức độ, Điều hành) hay không — chờ chủ hệ thống chốt.

## 20/11/2026 — v0.108: Hiện rõ ID case / ID đặt hàng ở chi tiết đơn + API trả kết quả mua hàng cho app linh kiện

- Yêu cầu: "việc dở liên quan đến việc dựa vào ID case và ID đơn hàng để trả kết quả về bên app linh kiện" và "2. là UI chi tiết đơn hiện thị thiếu
  thông tin ví dụ ID case, ID đơn hàng => khi mở 1 đơn đặt linh kiện A không biết đơn đó đặt cho ID nào".
- Dữ liệu thật (đọc D1): 9.205 dòng EO, 882 dòng có ID CRM, 852 dòng có ID đặt hàng; ô ID đặt hàng lẫn 3 kiểu (`DDH-…` mã đơn app linh kiện, `TLK-00…`
  ticket thiếu hàng, `TLK-<hex>` mã cũ từ Sheet — không còn tồn tại bên app linh kiện); có dòng ghi ticket `TLK-…` vào ô ID CRM; 67 ô có dấu nháy / 2 mã 1 ô.
  App linh kiện: 321 ticket đã ghi mã EO `3TDO-…`.
- UI: popup EO tách cột "Ca / ghi chú" (cắt 120px) thành 3 cột **ID case**, **ID đặt hàng** (không cắt, lọc được) và **Ghi chú**; popup đơn hàng thêm
  "ID case … · ID đặt hàng …" ở đầu dòng thông tin; popup mã LK thêm cột "ID case · ID đặt hàng" (bỏ "Ca …" khỏi cột ghi chú).
- API `GET /api/partner/theo-id?ids=&po_lk=` (khoá `DOC_API_KEY`) — xem TONG_HOP_LOGIC mục 9. App linh kiện v1.543 gọi API này (khung "Mua hàng (EO)").
- Công cụ: `scripts/do-sql-api.mjs` đo số dòng D1 từng câu SQL của API trên fixture demo; tách fixture `scripts/demo-d1-seed.mjs` dùng chung với
  `scripts/demo-d1.mjs` (bộ đo sức tải 19/11, nay đưa vào Git cùng `bao-cao-demo-d1.mjs`; thêm `external: node:*` để build được sau khi có Web Push).
  Đo nhanh polling `/api/viec-can-lam` (năm 5): ~10.300 dòng / lượt, chủ yếu 4 câu đếm (AMIS chưa khớp, EO nháp theo người tạo, dòng chờ duyệt sau BH,
  lỗi chờ GT) — CHƯA tối ưu, để đợt sau.
- Kiểm thử: typecheck + build; local (Miniflare, fixture 1 năm + dữ liệu thử): ticket `TLK-001254` khớp 2 dòng (1 dòng ghi đúng ô, 1 dòng ghi nhầm ô ID CRM),
  case `b1467882` khớp không phân biệt hoa thường, ô `" DDH-008172 TLK-001254"` tách đúng, cặp `3TDO-000002~LK-0017` khớp, mã lạ vào `khong_khop`,
  thiếu tham số → 400; lần gọi thứ 2 đọc 28 dòng D1. Sau deploy gọi thử API thật bằng mã có sẵn trong dữ liệu.

## 20/11/2026 — v0.107: Việc của tôi thêm Ngày dự kiến, SL đặt, Xuất Excel từng mục

- Yêu cầu: "chỗ này thêm cột kho, và ngày dự kiến đã điền (nếu có), số lượng đặt + xuất file excel của mỗi 1 phân loại" và "Tiếp nhận việc đang dở và thực hiện nốt (đóng và bỏ lỗi từ trước tháng 4/2026)".
- `pages/ViecCuaToi.tsx`: bảng 4 mục thêm cột **Ngày dự kiến** (đợt gần nhất; "chưa có" nếu chưa điền; dòng phụ "NCC dd/mm" khi ngày NCC cam kết khác) và **SL đặt**
  (cột Kho đã có từ v0.106 — bản đang chạy thật trước đó là v0.105 nên chưa thấy). Mỗi mục có nút **⬇ Xuất Excel** xuất đúng các dòng của mục.
  Mục ③ bỏ dòng phụ "ngày DK cũ" (trùng cột mới). API `/viec-cua-toi` đã trả sẵn các trường, không đổi backend.
- Việc dở (đóng PO trước 04/2026): kiểm lại D1 thật — 0 dòng còn mở, 0 lỗi `tl_loi` của PO ban hành trước 04/2026; commit kèm script SQL đã chạy.
- Kiểm thử: typecheck + build; local với 2 dòng giả: cột Kho "KHN", Ngày DK "chưa có" / "15/11/2026" + "NCC 14/11/2026", SL đặt 30, nút Xuất Excel chỉ hiện ở mục có dòng.
  Chưa bấm tải file Excel thật.

## 20/11/2026 — Dữ liệu: đóng toàn bộ PO tồn ban hành trước 04/2026 (không đổi code, không deploy)

- Yêu cầu: "check trên mua hàng, các mã PO , đơn hàng tồn từ trước tháng 4/2026 => đóng kết thúc toàn bộ" và "2. các lỗi, vi phạm liên quan đến các PO đơn hàng tồn trước tháng 4/2026 cũng loại bỏ".
- Phạm vi: PO `ISSUED` có `issued_at < 2026-04-01` (403 PO / 3.752 dòng). Còn mở 272 dòng / 98 PO: 11 dòng về 1 phần, 261 dòng chưa về; không dòng nào chờ duyệt sau BH.
- Đã làm: chạy `scripts/dong_po_truoc_2026-04_2026-11-20.sql` lên D1 thật — đúng quy tắc **Kết thúc sớm cả PO** (`POST /eo/:id/ket-thuc-som`): về 1 phần → SL đặt = SL đã về,
  cắt kế hoạch từ đợt xa nhất (xoá 5 đợt, giảm 5 đợt); chưa về → SL 0 + `CANCELLED_LINE`; đánh dấu `ket_thuc_som_*` (lý do "Đóng PO tồn ban hành trước 04/2026…"), ghi event_log
  `KET_THUC_SOM` ×272, `KET_THUC_SOM_PO` ×98, `DELETE_PLAN`/`UPDATE_PLAN` ×5; tính lại khớp AMIS cho các mã phê duyệt có dòng bị huỷ; tăng version `eo`, `amis` (cache + đồng bộ DVBH tự chạy lại).
  Người thực hiện ghi là tài khoản quản trị bootstrap. Sao lưu `eo_item` / `item_plan` trước khi chạy ở thư mục cha `_backup_dong_po_truoc_t4/` (không đưa lên Git).
- Lỗi / vi phạm: `tl_loi`, `tl_nhac_nho`, `tl_giai_trinh` của các PO này = 0 bản ghi (mốc `theo_doi_bo_qua_truoc` = 2026-07-01 đã loại PO ban hành trước 07/2026 khỏi theo dõi) → không cần xoá gì; dòng đã đóng cũng không phát sinh lỗi mới.
- Kiểm thử (D1 thật): còn 0 dòng mở của PO trước 04/2026; 272 dòng có SL đặt = SL đã về theo AMIS (lệch 0); 0 lỗi vi phạm.

## 20/11/2026 — v0.106: Thêm cột "Kho" ở màn Việc của tôi

- Yêu cầu: "ở màn hình việc của tôi, bổ sung thêm cột “kho”".
- `pages/ViecCuaToi.tsx`: bảng của cả 4 mục (nhập ngày DK, push NCC, quá ngày DK, giải trình) thêm cột **Kho** giữa Linh kiện và Nhà cung cấp, hiện mã kho rút gọn
  (`<Kho>` — rê chuột xem tên đầy đủ) như các màn khác. API `/viec-cua-toi` đã trả sẵn `kho`, không đổi backend.
- Kiểm thử: typecheck; local với 1 dòng giả: cột Kho hiện "KHN" đúng vị trí.

## 19/11/2026 — v0.105: Quét mỗi giờ, nhắc sắp hết hạn giải trình, thông báo đẩy, popup khi mở app

- Yêu cầu: làm tương tự app linh kiện — *"Hệ thống tự quét mỗi giờ. Ca quá hạn sẽ báo đích danh người phải giải trình, và nhắc lại khi còn 6 giờ là hết
  hạn giải trình. đẩy qua thông báo, khi mở sẽ hiện popup nhắc nhở."* Chủ hệ thống chọn làm cả thông báo đẩy (app này trước chỉ có chuông trong app).
- Đã làm: cron mỗi giờ gọi `danhGiaQuyTac`; nhắc 1 lần / lỗi khi còn ≤ 6 giờ làm việc tới hạn giải trình (56h LV) — chuông + nhắc nhở hệ thống + đẩy;
  lỗi mới cũng đẩy; dựng Web Push (bảng `push_subscriptions`, khoá VAPID riêng, service worker, nút Bật/Tắt đẩy ở chuông); popup khi mở app
  (`GET /api/vi-pham/nhac-cua-toi`). Migration 0025 (`tl_loi.nhac_het_han_luc`, `push_subscriptions`). Thêm `viewport-fit=cover` ở `index.html`.
- Kiểm thử (local): typecheck 0 lỗi; popup hiện 2 lỗi / 1 dòng sắp hết hạn (khung đỏ, hạn + giờ còn lại); hàm nhắc chỉ nhắc lỗi còn ~4 giờ LV (không nhắc
  lỗi còn 30 giờ), gọi lần 2 không nhắc lại, chuông + nhắc nhở đúng nội dung. Chưa thử: cron thật, nhận thông báo đẩy trên điện thoại (cần deploy + bấm bật đẩy).

## 19/11/2026 — v0.104: Cột Vi phạm ở Đơn PO + màn "Việc của tôi"

- Yêu cầu: "trong danh sách đơn PO, thêm cột trạng thái vi phạm của PO (CEO hay mấy vi phạm, đang chờ giải trình...)" và "2. Với vai trò 1 nhân viên,
  làm sao tôi xác định được việc cần làm, như vào đâu để thêm ngày dự kiến trước khi bị tính lỗi, vào đâu để push mail nhắc nhở? đơn giản dễ hiểu,
  nhìn cái hiểu phải làm gì luôn".
- Cột **Vi phạm** (Đơn PO): `lib/dieuHanh.ts` `viPhamTheoPo` (trong `tomTatTheoPo`, ghi nhớ ≤ 5 phút) dùng `dsLoiDayDu` + khoá `vp_khoa` như màn Vi phạm
  (cả dòng đã đóng) + số dòng đang cấp CEO → `vp { tt, tong, cho, da_gt, tu_dong, ceo, cao }`. `routes/eo.ts`: cột lọc / sắp `vi_pham`, chip `po_ceo`.
  FE thay cột "Lỗi chờ GT" (chỉ dòng mở) bằng cột Vi phạm; Excel thêm 6 cột vi phạm.
- Màn **Việc của tôi** (`/viec-cua-toi`, menu đầu tiên, số đỏ = việc LK cần xử lý): `routes/viecCuaToi.ts` + `pages/ViecCuaToi.tsx` — 4 mục có hạn
  "Còn / Trễ … giờ làm việc" và 1 nút: ① nhập ngày dự kiến (mở form NgayHangVeModal) · ② push NCC thứ 2/4 gom theo NCC (✉ Soạn mail Gmail điền sẵn
  CC theodoimuahang@gmail.com + tiêu đề mã PO + bảng mã LK, 📋 chép nội dung cho Outlook, 📞 Đã nhắc gọi/Zalo) · ③ quá ngày DK nhập ngày mới ·
  ④ giải trình (hạn tự đóng). Việc cần xử lý "Linh kiện đặt cần xử lý" trỏ về màn này. Hướng dẫn HTML người đặt hàng thêm hộp "Mỗi sáng mở Việc của tôi".
- Kiểm thử: typecheck + build; local: cột Vi phạm EO-000001 = 8, EO-000008 = 7 (khớp màn Vi phạm), giả lập 1 lỗi chờ → "Chờ giải trình", lọc chọn đúng 1 PO,
  sắp `vi_pham:desc`, chip `po_ceo` (0) chạy, trả lại dữ liệu; Việc của tôi (tạm mở phạm vi theo dõi local) → 7 dòng quá ngày DK xếp theo hạn
  ("Trễ 29 ngày LV"), nút mở đúng form nhập ngày, menu số đỏ 7; trả lại cài đặt, không phát sinh lỗi / nhắc nhở. Chưa thử mục push với dữ liệu
  (hôm nay thứ 5 — chỉ hiện thứ 2/4).

## 19/11/2026 — v0.103: Mọi SLA / hạn giải trình theo giờ làm việc

- Yêu cầu: "chuyển đổi toàn bộ sla, hạn giải trình theo mốc giờ làm việc. 24h = 8h làm việc. bỏ qua CN + nửa thứ 7 = 8h + 4h".
  Chốt thêm: khung giờ T2–T6 8:00–12:00 + 13:00–17:00 (8h) · T7 8:00–12:00 (4h) · CN nghỉ; chỉ áp dụng từ nay (lỗi đã ghi giữ hạn cũ).
- Thêm `backend/src/lib/gioLamViec.ts` (`congGioLV` cộng giờ làm việc, `demGioLV` đếm giờ làm việc — tuần tròn 44h; mốc `GIO_LV_TU`).
  `congGioLamViec` (theoDoi) và `gioLamViec` (giaiDoan) chuyển sang lịch này.
- Quy đổi: R1 48h → 16h LV, nhóm Karofi/Livotec/Korihome 24h → 8h LV; R4 24h → 8h LV; SLA giai đoạn 24h → 8h, G8 168h → 56h;
  hạn giải trình (tự đóng `AUTO:QUA_HAN`) 7 ngày → 56h LV (`GIO_TU_DONG`); mức độ vi phạm chờ ≥ 3 / 7 ngày → ≥ 24 / 56h LV (`tuoi_gio`);
  Điều hành "lỗi chờ giải trình" đỏ 7 ngày → 56h LV; ca CEO rất hot / giảm hot theo hạn giải trình. Giữ theo ngày lịch: im lặng, thúc NCC 7 ngày, R3 (thứ 2/4), R1 lặp (thứ 3/6), mốc tồn.
- Chỉ áp dụng từ nay: khối đồng bộ lỗi R1 đang chờ (tính lại hạn / tự xoá) chỉ xét lỗi ghi từ `GIO_LV_TU`; lỗi cũ giữ nguyên hạn.
- Nhãn UI đổi theo (8h/16h LV, 56h LV, "giờ làm việc T2–T6 8h, T7 4h"); `gioTxt` FE quy 1 ngày làm việc = 8 giờ. Cache: `tl:goc-theo-doi:v8`,
  `rep:giai-doan:v3`, tag dòng `|gd4`; Cài đặt › SLA giai đoạn mặc định 8 / 56.
- Kiểm thử: typecheck; 13 ca thử hàm lịch (T2 10h + 8h = T3 10h; T6 16h + 8h = T2 11h; T7 tối + 8h = T2 17h; trưa 12:30 + 1h = 14:00;
  56h từ T2 8h = T3 tuần sau 12h; đếm 1 tuần = 44h; 46 tuần = 2.024h); local: dòng bắt đầu T7 18:09 → hạn R1 16h = T3 17:00, G5 8h = T2 17:00,
  R4 ngày DK T6 → T2 12:00; `/api/vi-pham` ngưỡng 24 / 56h LV, mức độ theo `tuoi_gio`; màn Vi phạm hiện nhãn giờ làm việc, không lỗi server.
- Còn mở: ngày lễ chưa trừ.

## 19/11/2026 — v0.101: Ô "Cấp CEO" ở màn Vi phạm đếm theo ca (khớp màn Ca tồn CEO)

- Báo: màn Vi phạm ô "Cấp CEO" = 57, màn Ca tồn CEO = 15 ca — "2 số vẫn khác nhau gây khó hiểu".
- Nguyên nhân: 2 đơn vị khác nhau — màn Vi phạm đếm VI PHẠM (chưa đóng) trên dòng cấp CEO, màn CEO đếm CA (PO + mã CEO).
- Sửa: ô đổi tên "Ca CEO đang theo dõi", số lớn = số ca đang theo dõi (cùng hàm gộp `gomCa` chuyển sang `frontend/src/lib/caCeo.ts`, dùng chung 2 màn; "Của tôi" = ca có dòng
  mình đặt); dòng phụ "n vi phạm trên các ca này" + link "Mở Ca tồn CEO →"; bấm ô vẫn lọc vi phạm như cũ. Dải tóm tắt: "x ca CEO (n vi phạm trên các ca này)".
- Kiểm thử: typecheck; local với dữ liệu giả: màn CEO "Đang theo dõi (3 ca)" = ô màn Vi phạm 3.

## 19/11/2026 — v0.100: Gộp ca CEO theo PO + mã CEO, tab riêng "Đã xong"

- Yêu cầu: "1. cảnh báo cấp CEO cũng gom vi phạm 2. Các ca lỗi CEO đã xong, tab riêng tab nhỏ trong tab CEO để tránh loãng."
- 1 ca CEO = 1 PO + 1 mã CEO (ER.MH-201 / 202 / 203) — giống gộp vi phạm (PO + quy tắc). Độ hot ca: mọi dòng đã xong → Đã xong; có dòng rất hot → Rất hot; còn lại Giảm hot.
- Backend: `lib/caCeo.ts` `khoaCa` / `gomCaCeo`, `demTheoMuc` đếm `{ ca, dong, po }`; API đọc `/api/partner/ca-ceo` thêm `so_ca`, `ca` (kèm `item_ids`);
  Bảng mã lỗi đếm 2xx theo ca; số đỏ menu "Ca tồn CEO" = số ca (PO × loại lý do).
- Màn Ca tồn CEO: tab "🔥 Đang theo dõi" + tab nhỏ "⚪ Đã xong"; ô số theo ca (kèm số PO / dòng LK); bảng nhóm theo ca (tiêu đề ca bấm thu gọn), dòng có nhiều mã
  ghi "dòng này còn ở ca …"; Excel thêm cột Ca / Mức của ca.
- Số liệu thật (trước deploy, tính từ API đọc): 364 dòng → 18 ca = 3 rất hot · 12 giảm hot · 3 đã xong (nhiều dòng đã về đủ nằm trong PO còn dòng thiếu nên ca vẫn mở).
- Kiểm thử: typecheck; local với dữ liệu giả (7 dòng → 4 ca, đổi tab, nhóm, ghi chú dòng nhiều mã); API local 200.

## 19/11/2026 — v0.099: Sửa bug màn Ca tồn CEO trắng trang

- Báo lỗi: "bug: vào màn ceo bị trắng xóa".
- Nguyên nhân: cache trình duyệt (v0.097) còn dữ liệu Ca CEO của bản trước (mức TON_DONG / BO_QUA_GT / DA_XU_LY); v0.098 đổi mức thành RAT_HOT / GIAM_HOT / DA_XONG
  → `MUC[r.muc_xu_ly]` undefined → lỗi "reading 'nen'" → React gỡ cả cây → trắng trang. Tái hiện được ở local bằng cách ghi cache kiểu cũ.
- Sửa: (1) cache trình duyệt gắn phiên bản app (`pb`), khác phiên bản → bỏ; (2) màn Ca CEO chịu giá trị mức lạ (`mucCua`); (3) khung bắt lỗi `components/KhungLoi.tsx`
  bọc mọi màn — lỗi hiển thị → thông báo + nút "Xoá cache & tải lại", menu vẫn dùng được.
- Kiểm thử: typecheck + build; local: cache kiểu cũ → màn hiện bình thường; cache hỏng hẳn → hiện khung lỗi thay vì trắng trang.

## 19/11/2026 — v0.098: Ca CEO theo độ hot (rất hot / giảm hot / đã xong)

- Yêu cầu: "cấp CEO: 1. Đơn đã xong (không còn tồn hàng chờ) => bị tính lỗi CEO nhưng hàng đã về nên không còn hot 2. Đơn chưa xong (vẫn còn tồn hàng chờ và lỗi
  ghi nhận > 7 ngày hoặc đã giải trình bù) => … đang giảm hot 3. Đơn chưa xử lý (vẫn còn tồn hàng chờ và lỗi ghi nhận <=7 ngày vẫn chưa giải trình bù) => … đang
  rất hot. vì 7 ngày là ngày chúng ta chốt việc tự động bỏ qua việc giải trình các ca cũ".
- `lib/caCeo.ts`: thay 3 mức v0.097 bằng RAT_HOT (còn thiếu + lỗi chờ giải trình — luôn ≤ 7 ngày vì quá 7 ngày hệ thống tự đóng) · GIAM_HOT (còn thiếu + lỗi
  > 7 ngày tự đóng / đã giải trình bù) · DA_XONG (về đủ / kết thúc sớm). Thêm ca ĐÃ ĐÓNG từng chạm ngưỡng CEO (tính lại 3 ngưỡng: lùi ≥ 3, ngày DK cách ngày đặt
  ≥ 30, ≥ 3 lỗi; chỉ dòng áp dụng quy tắc; bỏ dòng hủy). Màn Ca tồn CEO + API đọc theo 3 mức mới.
- Kiểm thử: typecheck + build; API local trả đủ 3 mức; số liệu thật kiểm tra sau deploy qua API đọc.

## 19/11/2026 — v0.097: Ca tồn CEO chia 3 mức xử lý + tăng tốc mở app (cache trình duyệt / server, tách mã, nút Tải lại)

- Yêu cầu: "với đơn vi phạm CEO, tôi cần tách được đơn CEO nhưng các vi phạm vẫn chưa được xử lý => … trong 150 ca này bao nhiêu ca vẫn đang tồn đọng, bao nhiêu
  ca đã xử lý xong hoặc được giải trình rồi => nó sẽ có độ hot khác nhau dễ phân biệt" + "2. khi mở app muahang lên tốc độ load rất chậm. => xem lại logic load dữ liệu,
  nếu dữ liệu không có gì thay đổi thì hạn chế việc phải load lại mỗi lần mở web. có thể tìm phương án lưu cache không? + thêm nút load báo cáo thủ công nếu cần".
- Ca tồn CEO (`lib/caCeo.ts` `dsCaCeoXuLy`, dùng chung `/api/ca-ceo` + API đọc `/api/partner/ca-ceo` thêm `muc_xu_ly`, `ly_do_xu_ly`, `dem`): 🔴 TỒN ĐỌNG (còn lỗi chờ GT /
  quá ngày DK / trễ chưa có ngày DK / ≥ 7 ngày không tác động) · 🟠 BỎ QUA GIẢI TRÌNH (hết vi phạm đang chạy nhưng lỗi bị tự đóng do quá 7 ngày, chưa từng giải trình
  thật) · 🟢 ĐÃ XỬ LÝ (đã giải trình / khắc phục, chỉ chờ hàng). Màn: 3 ô lớn (số ca, PO, %) bấm lọc, cột "Mức xử lý" + lý do, sắp nóng trước, Excel.
- Tốc độ: đo D1 (`wrangler d1 insights` 1 ngày) — truy vấn nhanh, chậm do file JS 1,5MB + ~9 API lúc mở, mỗi API giải nén / tính lại báo cáo.
  · Cache trình duyệt `lib/cacheTrinhDuyet.ts`: lưu query đọc vào IndexedDB (theo tài khoản, ≤ 3 ngày), nạp TRƯỚC khi vẽ → hiện ngay, tải mới ở nền.
  · Tách mã từng màn (`React.lazy`): JS ban đầu 1.530KB → 255KB (gzip 461 → 83KB); thư viện Excel chỉ tải khi cần.
  · Server: `cachedReport` nhớ chuỗi JSON đã giải nén trong isolate theo tag (không đọc lại payload D1 / gunzip); `/dashboard/quan-ly` cache theo giờ (`dash:quan-ly:v1`).
  · Nút **⟳ giờ dữ liệu** trên thanh trên cùng: xoá cache trình duyệt + tải lại ngay mọi dữ liệu đang hiện. Đăng xuất xoá cache.
- Kiểm thử: typecheck + build; local mở Tổng quan lần 1 2,5 giây → lần 2 (có cache) 0,4 giây; màn Ca tồn CEO 3 mức + nút Tải lại không lỗi trang.

## 18/11/2026 — v0.096: Chụp lại ảnh hướng dẫn HTML theo tên giai đoạn mới

- Yêu cầu: "Chụp lại" (ảnh hướng dẫn sau khi đổi tên G5 "Chờ ngày DK", G6 "Chờ giao hàng").
- Chụp lại toàn bộ ảnh `frontend/public/huong-dan/img` bằng `../huong-dan/_build/shots-v086.mjs` (dữ liệu demo, Gmail che bằng địa chỉ mẫu); sửa kịch bản ảnh 12 bấm mốc "Chờ giao hàng".
- Kiểm thử: soát ảnh Điều hành (khung G6 Chờ giao hàng) và popup đơn hàng (bảng giai đoạn G5 Chờ ngày DK / G6 Chờ giao hàng).

## 18/11/2026 — v0.095: Đối tác của PO, giải trình hàng loạt, R1 lặp thứ 3 / thứ 6, đổi tên giai đoạn

- Yêu cầu: "1. 1 đơn PO sẽ thêm 1 cột đánh giá đặt hàng cho đối tác nào… nhiều đối tác khác nhau => Nhiều đối tác… 2. Cho phép giải trình PO hàng loạt cho riêng
  đối tác Karofi… filter danh sách đối tác karofi => ấn nút giải trình hàng loạt => hiện UI các lỗi cần giải trình => tích chọn để giải trình hàng loạt. 3. Mốc giải
  trình 24h/48h chưa có ngày dự kiến sẽ đẩy lại vào mỗi thứ 3 thứ 6 hàng tuần. (nếu đã có ngày dự kiến thì thôi… thêm giải trình tự động đã có ngày dự kiến)"
  + "4. đổi tên Giai đoạn "Có ngày dự kiến" => "Chờ ngày DK", "Chờ sản xuất & giao" => "Chờ giao hàng"".
- (1) Đơn PO: cột **Đối tác** (`doi_tac_po` ở `routes/eo.ts`, cache `eo:ds-v3`): mọi dòng hiệu lực cùng 1 đối tác → tên, khác nhau → "Nhiều đối tác"; lọc chọn nhiều, Excel.
- (2) Nút **Giải trình hàng loạt** ở Đơn PO (`pages/eo/GiaiTrinhHangLoat.tsx`): lấy MỌI PO đang lọc (mọi trang) → vi phạm chờ giải trình (gộp) → tab theo loại lỗi →
  tick → `GiaiTrinhNhieuModal` (giải trình chung cùng loại).
- (3) **R1 lặp lại**: đã trễ 24h/48h mà vẫn chưa có ngày DK → mỗi thứ 3 / thứ 6 sau hạn ghi lại 1 lỗi R1 (khoá `R1:<dòng>:<ngày>`, vi phạm gộp = PO + ngày),
  tính từ `app_settings.r1_lap_tu` (mặc định 2026-11-18, không hồi tố). Có ngày DK → dừng ghi + lỗi đang chờ tự giải trình "đã có ngày dự kiến" (đã có từ v0.092).
  Đồng bộ R1 theo mốc hiện tại chỉ áp lỗi R1 đầu tiên. Production lúc làm: 105 dòng / 14 PO đang trễ chưa có ngày DK.
- (4) Đổi tên giai đoạn G5 "Chờ ngày DK", G6 "Chờ giao hàng" (backend `lib/giaiDoan`, mã lỗi, FE, cấu hình hạn, hướng dẫn — ảnh hướng dẫn cũ còn tên cũ).
- Kiểm thử: typecheck + build; local: dòng thử không có kế hoạch → R1 ghi lại 03/06/10/13/17-11 (thứ 3/6), cũ > 7 ngày tự đóng; nhập ngày DK → 2 lỗi chờ tự giải trình
  "đã có ngày dự kiến"; Đơn PO cột Đối tác (1 tên / Nhiều đối tác), Giải trình hàng loạt hiện vi phạm của PO đang lọc; dọn dữ liệu thử.

## 18/11/2026 — v0.094: Cột "Ngày đặt hàng" trong file Excel danh sách linh kiện

- Yêu cầu: "file tải excel trong danh sách linh kiện mua hàng thêm ngày đặt hàng" + "ngày đặt hàng chính là ngày PO được duyệt".
- Định nghĩa: Ngày đặt hàng = ngày PO được duyệt mua (ban hành, `eo.issued_at`); dòng thêm sau ban hành = ngày dòng đó được duyệt (`post_issue_approved_at`);
  chưa duyệt / PO chưa ban hành → trống.
- Popup PO › "Tải danh sách linh kiện" (`xuatDongEo`): thêm cột cạnh "Ngày ban hành". LK đặt: trường `ngay_dat_hang` (backend `xayDongSdh`, đổi hậu tố
  cache theo dòng `|gd3` để dựng lại), cột chọn được "Ngày đặt hàng" (lọc từ – đến), file Excel luôn có cột này (chèn sau Mã phê duyệt nếu đang ẩn).
- Kiểm thử: typecheck; local tải 2 file thật (bắt nội dung file) — EO-000008: 2 dòng trước BH = 13/10/2026 (ngày duyệt mua), dòng sau BH chờ duyệt = trống;
  LK_dat.xlsx có cột ở vị trí 2.

## 18/11/2026 — v0.093: Gộp vi phạm theo PO + loại lỗi + kỳ

- Yêu cầu (kèm ảnh popup EO-000014 "Mã lỗi & giải trình (1332)"): "tại sao 1 ca lại có nhiều lỗi như vậy? có hợp lý không? nếu cùng 1 lỗi, trên cùng 1 PO thì
  gộp nó lại thành 1 vi phạm lỗi chung. ví dụ chưa có ngày DK của 3 / 6 đơn trên PO đó, tính 1 lần vi phạm".
- Nguyên nhân: lỗi ghi theo DÒNG × mỗi lần kiểm tra — PO 327 dòng: R1 326 bản ghi (2 mốc), R3 960 (7 ngày kiểm tra), R4 46 (12 mốc) = 1.332.
  Toàn hệ thống 1.731 bản ghi = 113 vi phạm nếu gộp (R1 27, R3 55, R4 31).
- Quy tắc gộp (`lib/maLoi.ts` `khoaViPham` / `VP_SQL`): R1 = 1 PO · R3 = PO + ngày kiểm tra · R4 = PO + ngày DK bị quá · TAY = PO + lỗi gì + ngày ghi.
  `tl_loi` vẫn ghi theo dòng; đếm / hiển thị / giải trình theo vi phạm. Trạng thái vi phạm: còn dòng chờ → chờ; có giải trình thật → đã giải trình; còn lại tự đóng.
- Áp dụng: `lib/baoCaoLoi` (`vp_khoa`, `gomViPham`, `trangThaiViPham`; `tongHopTheoMa` đếm vi phạm + `so_ban_ghi`), Bảng mã lỗi, Vi phạm (1 hàng = 1 vi phạm,
  cột "Số dòng", nút Giải trình của vi phạm nhiều dòng = giải trình chung; thẻ số / theo PO / theo người / theo mã đếm vi phạm), popup PO + đơn hàng (bảng mã lỗi
  gộp; 2xx gộp theo mã, 3xx gộp theo bước; tab ghi "n vi phạm"; nút Giải trình cả PO đếm vi phạm), Điều hành (`vp_cho` theo dòng → ô "Vi phạm chờ giải trình",
  theo người, theo PO, lỗi 30 ngày, độ phủ giải trình; cache `dh:goc:v2`), API (`tong_vi_pham`, `vi_pham` mỗi lỗi).
- Kiểm thử: typecheck + build; local: 3 dòng R3 cùng PO cùng ngày → 1 vi phạm (3 dòng), 2 dòng R1 cùng PO khác hạn → 1 vi phạm; popup PO 12 bản ghi → 4 vi phạm;
  màn Vi phạm / popup / Điều hành không lỗi trang.

## 18/11/2026 — v0.092: Bảng mã lỗi + hệ thống tự giải trình lỗi đã khắc phục / quá 7 ngày

- Yêu cầu: "1. tôi cần 1 bảng mã lỗi chi tiết, có giải trình, diễn giải và số lượng lỗi đang đếm. 2. Việc giải trình sẽ không cần thiết nữa nếu lỗi đó đã bị
  ghi nhận và quá 7 ngày không giải trình (tính vi phạm rồi) hoặc cùng lỗi đó, đã có giải trình gần nhất rồi. ví dụ không push mail tuần 1 - tuần 2, tuần 3
  đã push mail hoặc giải trình => tuần 1,2 không cần giải trình nữa cho đỡ rách => tự động giải trình luôn (dạng "auto giải trình vi phạm do lý do...)";
  làm rõ: "mục 1. ý là mô tả mã lỗi đó tên là gì, lỗi gì.. chứ không phải thông tin giải trình chi tiết của từng lỗi".
- (1) Màn **Bảng mã lỗi** (`/ma-loi`, menu con của Vi phạm, `pages/BangMaLoi.tsx`): mỗi mã ER.MH — nhóm, bước, tên + lỗi gì, yêu cầu giải trình, tự giải trình khi nào,
  số đang đếm (0xx/1xx: tổng · chờ · đã giải trình · tự đóng do khắc phục · tự đóng do quá 7 ngày; 2xx: dòng đang cấp CEO; 3xx: dòng đang trễ bước), "Xem lỗi", Excel.
  `lib/maLoi.ts` thêm `yeu_cau_gt` / `tu_dong`; `GET /vi-pham/ma-loi` trả thêm `dem_ceo`, `dem_gd`.
- (2) **Tự giải trình** (`tuGiaiTrinh` cuối `danhGiaQuyTac`, ≤ 10 phút/lần): lỗi R1/R3/R4 đang chờ → `tl_giai_trinh` pham_vi `AUTO`, nhóm `AUTO:KHAC_PHUC` (R3 có mail /
  push / gọi-Zalo sau ngày kiểm tra · R1 dòng đã có ngày DK · R4 đã nhập ngày DK mới > ngày bị quá · đã có giải trình thật cùng lỗi sau hạn) hoặc `AUTO:QUA_HAN`
  (quá 7 ngày từ hạn — ghi nhận vi phạm); nội dung "Auto giải trình vi phạm do …", người ghi = tài khoản hệ thống, event `AUTO_GIAI_TRINH`.
  Vẫn tính vi phạm (số lỗi, ngưỡng CEO) nhưng KHÔNG tính là giải trình thật: Điều hành (độ phủ, hoạt động cuối, giải trình gần nhất, xu hướng, nguyên nhân),
  Vi phạm (% giải trình, thẻ "Đã giải trình 7 ngày", trạng thái mới "Tự đóng"), tổng hợp theo mã, API (`giai_trinh.tu_dong`); lịch sử dòng hiện "Hệ thống · Tự giải trình".
- Đo trước trên production (chỉ đọc): 1.707 lỗi chờ → 642 đã khắc phục (R3 408, R1 234) + 948 quá 7 ngày (R3 652, R1 248, R4 48) → còn ~117 lỗi phải giải trình.
- Kiểm thử: typecheck + build; local: R3 có push sau đó → tự đóng "đã khắc phục", R3 cũ không ai xử lý → "quá 7 ngày", R3 hôm qua → vẫn chờ; event ghi "Hệ thống";
  màn Bảng mã lỗi / Vi phạm / popup không lỗi trang.

## 18/11/2026 — Bật API đọc (không đổi code)

- Yêu cầu: "Tạo khoá ngay" (khoá cho API đọc v0.091).
- Tạo khoá ngẫu nhiên, lưu ở file ngoài repo (thư mục cha, không đưa vào git), đặt secret `DOC_API_KEY` cho Worker `muahang` (`wrangler secret put`).
- Kiểm thử production: khoá sai 401; `/api/partner/ma-loi` 21 mã; `/ca-ceo` 154 dòng; `/loi/tong-hop` 1.731 lỗi (1.707 chờ giải trình) — 001: 113, 002: 433, 003: 1.116, 004: 69 — 0,36 giây;
  `/loi?ma=ER.MH-004` 69 lỗi.
- Còn mở: chủ hệ thống chọn hệ thống sẽ gọi API và chuyển khoá cho bên đó.

## 18/11/2026 — v0.091: 6 yêu cầu quản trị của lãnh đạo (mã lỗi theo bước, theo mã, Ca tồn CEO, API, trạng thái gắn bước, trao đổi NCC)

- Yêu cầu: rà 6 yêu cầu của lãnh đạo ("1. Trạng thái phải ghi rõ gắn với bước nào 2. Chưa rõ luồng trao đổi và push đối tác 3. Bảng mã lỗi từng bước đâu?
  Trong từng đơn hàng phải có bảng mã lỗi từng bước - Giải trình 4. Tổng hợp lỗi - giải trình ở 1 khu vực - theo mã lỗi - chi tiết 5. Ca tồn CEO tách riêng menu
  6. API app mua hàng có ca tồn CEO, tổng hợp lỗi - giải trình theo mã lỗi và chi tiết") → đánh giá đạt / chưa → "Làm theo đề xuất".
- Mã lỗi ER.MH trong app (theo `../MA_LOI_HE_THONG.md`): `lib/maLoi.ts` (bảng mã 001–004, 101–199 theo danh mục LOI, 201–203, 301–308; tính lúc đọc từ
  `tl_loi` — R1 tách 001/002 theo đối tác nhóm 24h + hạn sau 08/11). `lib/baoCaoLoi.ts` (danh sách lỗi đầy đủ + tổng hợp theo mã + ca CEO) dùng chung
  màn Vi phạm, Ca tồn CEO, API đọc; `/theo-doi/dong/:id` và `/xem/eo/:id/bo-sung` trả thêm `ma_loi` / `ten_ma` / `buoc`.
- (3) Tab **Mã lỗi & giải trình** ở popup đơn hàng + popup PO (`components/BangLoiTheoBuoc.tsx`): Bước · Mã · Lỗi · (Mã LK) · Hạn · Trạng thái · Giải trình,
  gồm lỗi phải giải trình, cảnh báo CEO 2xx, trễ hạn bước 3xx; nút Giải trình trên dòng.
- (4) Vi phạm: cách xem **Theo mã lỗi** (mọi trạng thái, % giải trình, nguyên nhân theo giải trình) → "Xem chi tiết"; bộ lọc Mã lỗi (chọn nhiều); cột Mã lỗi · bước.
- (5) Menu **Ca tồn CEO** (`/ca-ceo`, `routes/caCeo.ts`, `pages/CaCeo.tsx`): mã 201/202/203 + diễn giải, thúc NCC, NCC trả lời, giải trình, im lặng;
  `/canh-bao-ceo` chuyển về đây, số đỏ "Ca tồn CEO" ở menu.
- (6) API đọc `/api/partner/ma-loi`, `/ca-ceo`, `/loi/tong-hop`, `/loi?ma=&po=&trang_thai=&tu=&den=` — khoá secret `DOC_API_KEY` (chưa đặt → 503).
- (1) Đầu popup PO = luồng tiến trình (thay "Đã ban hành"), đầu popup đơn hàng = giai đoạn hiện tại (G6 · Chờ SX & giao, trễ hạn), cột "Tình trạng đơn" ở LK đặt
  có tiền tố bước (G6 · Hàng chưa về). (2) Tab **Trao đổi NCC** ở popup đơn hàng (`components/LuongTraoDoiNcc.tsx`): đường ngang 3T thúc / NCC trả lời /
  cập nhật ngày DK, tóm tắt "NCC chưa trả lời n ngày", Xem chi tiết.
- Hướng dẫn HTML: bảng mã lỗi, Vào đâu để… (4 dòng mới), người đặt hàng (trao đổi NCC, mã lỗi trong đơn), lãnh đạo (Ca tồn CEO, Theo mã lỗi, API); 4 ảnh mới.
- Kiểm thử: typecheck + build; local: bảng mã 21 mã, lỗi R1 → 002/G5, R3 → 003/G4, ghi tay NCC báo trễ → 102/G6; API đọc: khoá sai 401, chưa đặt 503,
  tổng hợp + chi tiết lọc nhiều mã đúng; 5 màn mới / tab mới mở không lỗi trang.
- Còn mở: đặt secret `DOC_API_KEY` trên production + báo hệ thống nào dùng; dữ liệu demo chưa có ca CEO nên màn Ca tồn CEO mới thử trạng thái rỗng.

## 18/11/2026 — v0.090: Bộ lọc mặc định cho chọn nhiều

- Yêu cầu: "các công vụ filter mặc định luôn cho phép tích chọn nhiều lựa chọn khi tìm kiếm. => fix lại và lưu nguyên tắc chung này lại"
  (ảnh: Đơn PO › Lọc khác › ô "ở kho…" chỉ chọn 1).
- Thêm component dùng chung `components/ChonNhieu.tsx` (checkbox, tìm không dấu, Chọn tất cả / Bỏ chọn, số đếm, viền vàng + × khi đang lọc).
- Đổi sang chọn nhiều: Đơn PO › Lọc khác (kho, đối tác, lý do PS — trước là ô chọn 1 / ô gõ tự do), LK đặt (nhóm nhanh = hợp các nhóm, giai đoạn),
  Điều hành (người phụ trách, NCC, kho), Vi phạm (mức độ, loại lỗi, người, kho, đối tác), Nhập AMIS (kho, trạng thái khớp), Báo cáo giai đoạn (kho, NCC, loại hình).
  Backend `GET /eo` và `GET /amis/receipts` nhận nhiều giá trị nối "|" (`lib/thamSo.ts`); link và bộ lọc đã lưu 1 giá trị cũ vẫn dùng được.
- Giữ chọn 1 (không phải lọc giá trị): ô Xem, khoảng ngày theo…, đúng / trễ hạn, EO áp dụng quy tắc, chờ / đã giải trình, chứng từ đã hủy,
  ETX đang làm / nghỉ, ô nhập trong form.
- Lưu nguyên tắc chung vào hướng dẫn toàn cục của chủ hệ thống (mục "Bộ lọc: mặc định cho tick CHỌN NHIỀU") + CLAUDE.md dự án.
- Kiểm thử: typecheck + build; local: `/api/eo` kho HN 5 + HCM 2 = 7 khi chọn cả hai (khớp màn Đơn PO 7 PO), AMIS khớp 4 + không khớp 0 = 4;
  LK đặt nhóm Thiếu NM + Chưa về = 4 dòng, thêm Về thiếu = 7; giai đoạn G8 = 3, G8 + G6 = 5; mở Điều hành / Vi phạm / Nhập AMIS / Báo cáo giai đoạn
  đều hiện ô chọn nhiều, mọi API trả 200.

## 18/11/2026 — v0.089: Giai đoạn hiện tại theo bước mới nhất + lọc đơn thiếu ngày / thiếu hàng

- Yêu cầu: "1. các lk này đều đã qua bước G1 rồi, fix lại lấy theo bước mới nhất. 2. Tôi muốn lọc danh sách các đơn thiếu ngày Nhà máy cam kết
  hoặc thiếu ngày dự kiến, hoặc thiếu hàng về... thì làm thế nào?"
- Nguyên nhân G1: `lib/giaiDoan.ts` đóng G1 bằng lần gửi trình ĐẦU TIÊN SAU ngày tạo dòng; production có ~2.950 dòng của PO đã ban hành không có lần
  trình nào như vậy (~2.075 dòng PO chuyển từ hệ cũ không có `eo_submission`, ~875 dòng tạo sau lần trình) → G1 không bao giờ đóng, và giai đoạn hiện
  tại lấy "bước ĐẦU TIÊN chưa đóng" nên kẹt ở G1 (trễ hạn hàng trăm ngày).
- Sửa: PO đã qua nháp thì G1 luôn đóng (lần trình đầu sau tạo dòng → lần trình đầu của PO → ngày ban hành); giai đoạn hiện tại = bước MỚI NHẤT đang
  mở. Đổi khoá cache `rep:giai-doan:v2` + hậu tố `|gd2` ở tag `dong_cache` để dựng lại mọi dòng.
- Lọc: LK đặt thêm 4 nhóm nhanh "Thiếu ngày NM cam kết", "Thiếu ngày dự kiến", "Chưa về hàng nào", "Về thiếu (chờ giao bù)" (đơn còn chờ hàng;
  link `?nhom=THIEU_NM|THIEU_DK|CHUA_VE|VE_THIEU`). Bảng dùng chung `DataTable`: phễu cột ngày / số có "Tất cả / Chưa có ngày (ô trống) / Đã có ngày"
  (`GiaTriLoc.rong`), backend `routes/eo.ts` (lọc Đơn PO phía server) khớp cùng quy ước.
- Kiểm thử: typecheck; local giả lập dòng tạo sau lần trình → trước kẹt G1, nay G8 (G1 đóng), trả lại dữ liệu; 4 nhóm mới có số đếm, lọc đúng;
  phễu "Ngày dự kiến gần nhất" Đã có 7/7 · Chưa có 0/7 (khớp nhóm Thiếu ngày DK = 0); `/api/eo` lọc `issued` trống 7 + có 2 = 9 PO.

## 18/11/2026 — v0.088: Tạm tắt "Tạo mail nhắc", chỉ tính push khi mail đã đồng bộ

- Yêu cầu: "tiếp nhận lại các công việc đang dang dở" → "hãy phân tích xem hướng nào phù hợp, nếu máy người dùng không có outlook thì sao?"
  → "tạm thời tắt tính năng này đi. để người dùng tự gửi mail thủ công".
- Phân tích: người dùng đăng nhập bằng Gmail cá nhân, nhiều máy có thể không có Outlook → bản nháp `.eml` không mở được (Gmail web không nhận .eml
  thành nháp), trình hỗ trợ cài máy cũng cần Outlook. Tạo nháp Gmail qua API cần quyền Gmail bị Google hạn chế (thẩm định bảo mật). Hướng khả thi
  khi mở lại: liên kết soạn thư Gmail (To/CC/tiêu đề/nội dung, Excel tải kèm để kéo vào) + `.eml` cho máy có Outlook; hoặc hệ thống tự gửi.
- Đã làm (gồm phần dở từ phiên trước): một đợt push gộp mọi dòng chọn + 1 Excel, popup To/CC theo đối tác (`localStorage`), bản nháp `.eml`;
  backend chỉ tính đợt push là "đã thúc" khi có mail đồng bộ khớp mã push (`lib/mailNhacDongBo.ts`, R3 / Việc cần làm / Điều hành).
  Rồi **ẩn nút "Tạo mail nhắc"** ở Đơn hàng (thanh chọn + menu Công cụ), popup PO, popup LK bằng cờ `BAT_TAO_MAIL_NHAC = false`. Nút "📞 Đã nhắc
  đối tác" giữ nguyên. Hướng dẫn HTML (người đặt hàng mục 6) đổi sang cách tự gửi mail: CC theodoimuahang@gmail.com + mã 3TDO / mã LK.
- Kiểm thử: typecheck + build; local: tick 2 dòng ở Đơn hàng chỉ còn "Giải trình chung" / "📞 Đã nhắc đối tác", menu Công cụ không còn
  "Tạo mail nhắc", không lỗi console.
- Còn mở: chọn hướng khi bật lại tính năng; repo chưa có remote `etx87`.

## 18/11/2026 — v0.087: Sửa thanh trên của hướng dẫn HTML

- Production phục vụ `/huong-dan/dat-hang.html` thành `/huong-dan/dat-hang` (Cloudflare bỏ đuôi .html) → thanh trên không gạch chân trang đang xem. `hd.js` so tên trang không đuôi.
- Kiểm thử: các trang /huong-dan/* trả 200 trên production (sau chuyển hướng), ảnh + CSS tải được.

## 18/11/2026 — v0.086: Cột Tiến trình ở Đơn PO, bộ lọc cá nhân, hướng dẫn HTML theo vai trò

- Yêu cầu: "1. Trạng thái của PO "Đã ban hành" chỉ là 1 giai đoạn => thay bằng luồng tiến trình. 2. Cho phép lưu bộ lọc cá nhân trên máy cache
  người dùng ở trạng PO => với từng vai trò, tạo tài liệu hướng dẫn chi tiết dạng html, đầy đủ hình ảnh hướng dẫn, thao tác. tạo, theo dõi, tìm kiếm,
  giải trình, xác định vấn đề tồn, vào đâu để giải trình, vào đâu để push?"
- Trước đó cùng ngày (theo yêu cầu "Chạy lại luôn"): sao lưu DB app Thư ký (`../_backup/`, ngoài repo), chạy lại xử lý 99 thư thô + đẩy lại sự kiện sang EO →
  EO thêm 306 bản ghi mail, số dòng có mail 571 → 614, lỗi R3 chờ 1.106 → 1.102 (ít hơn ước tính ~20 vì thư bảng không cột PO chạm trần 100 dòng / thư).
- Cột **Tiến trình** (`components/TienTrinhPo.tsx`): luồng ngang Lập → Thẩm định → Duyệt mua → Có ngày DK → Chờ hàng → Giao bù → ✓ Đủ hàng; PO đã ban hành
  theo số dòng đang ở từng giai đoạn (backend `tomTatTheoPo` trả thêm `gd`, `routes/eo.ts` gắn `gd` vào dòng); lọc / sắp vẫn theo trạng thái duyệt.
- **Bộ lọc đã lưu cá nhân** ở Đơn PO: nút "★ Đã lưu" (localStorage `eo-loc-luu`), ☆ đặt mặc định khi mở (`eo-loc-mac-dinh`, chỉ áp khi URL không có `?chip`).
- **Hướng dẫn HTML** `frontend/public/huong-dan/` (index + người đặt hàng / người duyệt / lãnh đạo / kho / kế toán / admin, 32 ảnh dữ liệu demo có khoanh nút),
  nút "📘 Hướng dẫn" trên thanh trên cùng. Script chụp ảnh: `../huong-dan/_build/shots-v086.mjs` (Puppeteer, local dev).
- Kiểm thử: typecheck + build; local: cột Tiến trình đúng với PO nháp / thẩm định / duyệt mua / đã ban hành có dòng sau BH chờ duyệt; bộ lọc mặc định tự áp;
  7 trang hướng dẫn tải đủ ảnh, không lỗi tải.

## 18/11/2026 — v0.085: Soát mail chưa gắn dòng + tự bỏ lỗi R3 oan

- Yêu cầu: "Soát mail chưa gắn dòng" → sau khi báo kết quả: "Sửa và xoá luôn".
- Soát (chỉ đọc, chi tiết `../QUAN_TRI_DIEU_HANH.md` mục 4): EO không mất thư nào; hộp theo dõi chỉ nhận 99 thư / tháng (19 thư bỏ đều là quảng cáo);
  11 thư thật chưa đẩy (3 thư bảng không cột PO xử lý trước tính năng quét mã LK 08/11, 8 thư chỉ ghi tên linh kiện); vài NCC lớn không có mail nào.
  141 lỗi R3 đang chờ (02/11, 04/11) là oan: dòng có mail trong kỳ nhưng lỗi ghi trước khi R3 tính mail (05/11).
- Sửa `lib/theoDoi.ts` `danhGiaQuyTac`: lỗi R3 đang chờ có `tl_mail` / `tl_lien_he` trong kỳ (`kyR3Tu`) hoặc `tl_push_item` đúng ngày → xoá + xoá nhắc nhở
  gắn lỗi + event `XOA_LOI_THEO_DOI` (lý do ghi rõ). Chạy ở lần đánh giá kế tiếp sau deploy → bỏ 141 lỗi trên production.
- Kiểm thử: typecheck; câu chọn chạy chỉ đọc trên production ra đúng 141 (46 + 95), ~3ms; local: lỗi có mail trong kỳ bị xoá + có event, lỗi không mail giữ nguyên.
- Còn mở: chạy lại xử lý thư trước 08/11 ở app Thư ký (gắn ~63 dòng, bỏ thêm tối đa ~20 lỗi R3 ngày 09/11); quy trình CC hộp theo dõi + ghi mã;
  lãnh đạo quyết 672 lỗi R3 26–28/10 (khi đó chưa có dữ liệu mail để chứng minh).

## 18/11/2026 — v0.084: Màn Điều hành cho lãnh đạo + cột cảnh báo ở Đơn PO

- Yêu cầu (nguyên văn, rút gọn): "Lãnh đạo của tôi không hài lòng với các thông tin quản trị trên app mua hàng hiện tại. rất khó quản lý và đánh giá
  nhanh kết quả mong muốn: 1. Cần xác định app mua hàng có mục đích là gì … kiểm soát được luồng tồn đọng đang ở đâu, do ai, ai đã làm gì, đã thực
  hiện quyết liệt chưa, tồn bao lâu … đã push đối tác bao nhiêu lần, tại sao vẫn tồn … 2. Các vấn đề cần quan tâm chỉ cần 3-5s là phải nhìn thấy …
  3. Các trạng thái chung của PO, linh kiện cần hiện thị ở các cột bên ngoài … 4. Các nhắc nhở, vi phạm, lỗi cần xác định theo giai đoạn … => với vai
  trò 1 vị quản lý khó tính … phân tích => đưa yêu cầu => phản biện lại … đến khi nào 1 vị CEO khó tính … cũng phải hài lòng thì báo cáo kết quả."
- Phân tích 6 vòng yêu cầu ↔ phản biện, số liệu thật (chỉ đọc) và đặc tả chốt: `../QUAN_TRI_DIEU_HANH.md`. Phát hiện chính: ~1,3% lỗi đã được
  giải trình; lỗi dồn gần hết về người lập PO do gán mặc định; form push chuẩn gần như không dùng (thúc NCC thực tế qua mail).
- Backend: `lib/dieuHanh.ts` (mức ĐỎ/VÀNG/XANH + lý do; tác động / im lặng / thúc NCC / phản hồi NCC / giải trình gần nhất theo dòng; thống kê
  giai đoạn 30 ngày theo người chịu; xu hướng tuần; tóm tắt theo PO ghi nhớ ≤ 5 phút), `routes/dieuHanh.ts` (`GET /api/dieu-hanh`,
  `POST /api/dieu-hanh/nhac-nguoi`), tách `ghiNhacNho` ở `routes/viPham.ts` dùng chung; `routes/eo.ts` gắn `dh` vào danh sách, chip
  `po_do` / `po_im_lang` / `po_loi_cho`, cột lọc / sắp `canh_bao` / `loi_cho` / `thuc` / `im_lang`.
- Frontend: `pages/DieuHanh.tsx` (menu "Điều hành" ngay dưới Tổng quan), `pages/eo/EoListInner.tsx` (4 cột mới, sắp lại cột: trạng thái / cảnh báo
  đứng ngay sau mã PO, 3 nhóm nhanh mới, xuất Excel kèm cột cảnh báo).
- Kiểm thử: typecheck + build; chạy local (dữ liệu demo) — màn Điều hành đủ khối, bấm ô / mốc / tab lọc đúng, không lỗi console; API `/eo` chip
  `po_do`, sắp `canh_bao:desc`, lọc `im_lang` ≥ 10 trả đúng; `nhac-nguoi` với người không có lỗi trả 0.
- Còn mở (cần chủ hệ thống quyết): chuyển lỗi sang người chịu thật theo giải trình; soát mail NCC không gắn được dòng (ảnh hưởng R3); báo cáo
  điều hành tự gửi mỗi sáng (app không có cron); ngày lễ trong giờ làm việc.

## 17/11/2026 — Tạo bộ tài liệu tổng hợp

- Yêu cầu: "dựa theo nguyên tắc tạo 3 file bắt buộc, rà soát toàn bộ các repo và tạo 3 file rồi đẩy lên repo etx87".
- Tạo `nhat_ky_lam_viec.md` (file này), `TONG_HOP_LOGIC.md`, `SRS_tong_hop.md`.
- Phần "Lịch sử dựng lại từ Git" bên dưới sinh tự động từ commit (bỏ commit gộp nhánh + commit tự động Workflow Mây). Từ nay ghi tay mục mới ở trên.

## Lịch sử dựng lại từ Git (98 commit, 2026-09-09 → 2026-11-17)

### 2026-11-14
- v0.083: doi khoa cache goi y dong (dm:goi-y-dong:v3) - ly do PS "Het hang" (migration 0024) hien trong o chon (`50940e6`)
- v0.082: them ly do phat sinh chuan "Het hang" (migration 0024) (`d669dc7`)

### 2026-11-13
- v0.081: dem lui ngay du kien theo tung dot - them dot giao bu khong con bi tinh la lui (`3c98e20`)
- v0.080: ghi nhan nhac doi tac khong qua mail (goi dien/Zalo/tin nhan) tinh nhu da push R3; hien so lan lui ngay DK + tung lan lui o popup don hang/PO/ma LK (`ff86222`)
- v0.079: ket thuc som (theo ma LK / ca PO) ap dung ca dong them sau BH dang cho duyet (`fa1435b`)

### 2026-11-12
- v0.078: icon app tran vien (bo vien trang + nen trong suot), them manifest + icon maskable Android (`80d0aaa`)

### 2026-11-09
- v0.077: bat buoc ly do khi huy EO va khi dat SL = 0 (huy dong) (`27e597a`)
- v0.076: ket thuc som theo ma linh kien (moi PO dang mo) - doi tac bao ngung san xuat (`4cd10d8`)

### 2026-11-08
- v0.075: dung cache theo dong chia lo theo do dai (<=45k ky tu/cau lenh, <=40 cau/batch) - lan dung dau tren production vuot gioi han D1; ghi loi dung cache (migration 0022) (`b1628cc`)
- v0.074: nhat ky gon - gop muc lien tiep cung loai/cung nguoi (x n) co mo rong, o popup PO va popup ma LK (`8d0794d`)
- v0.073: cache theo tung dong (dong_cache) - popup PO / ma LK chi doc dong can, LK dat tai tang dan (IndexedDB + seq); UI ma LK loc theo PO; bang LK popup PO loc kieu Excel, an don huy, uu tien con thieu (`1e3a1be`)
- v0.072: 2 giao dien theo ma LK - dong nhom mo UI chung (moi don cua ma), dong le mo UI le (ma trong 1 PO), chuyen qua lai 2 chieu; chung tu chua khop co link ma LK (`222a822`)
- v0.071: popup PO / don hang thu gon chi 1 dong quy trinh (~80% cho danh sach), so lieu + canh bao + van de theo buoc vao Xem chi tiet (`a1ceac3`)
- v0.070: man MISA - bam ma hang mo popup don hang (cung giao dien LK dat), bo popup ma LK rieng va link '· dong' (`063272c`)
- v0.069: quy trinh gon + hang ve nhieu dot + van de theo buoc o popup PO/don hang, bo loi giai doan truoc khi don sang giai doan sau, man AMIS lien ket nhanh + loc, sua ma LK/kho/doi tac co log, ket thuc som ca PO, trang thai DONE, sua o loc bi cat chu (`caaffa5`)
- v0.068: moc G4 bo qua mail 'van de chung' (theodoimuahang gan theo ma LK khi thu khong co ma PO) (`6731e99`)
- v0.067: doi ten Duyet cuoi -> Duyet mua, kho hien thi theo ma kho, y nghia loai hinh (cap 2), bo qua loi phat sinh sau khi hang ve, sheet Huong dan + canh bao doi tac/ly do khi import (`622c07e`)
- v0.066: ten hien thi theo ETX, Gmail phu (nhieu Gmail / 1 tai khoan), R1 24h nhom Karofi/Livotec/Korihome, chuan hoa Doi tac + 4 Ly do PS (migration 0020) (`319ca87`)
- v0.065: tang so phien ban cho ban LK dat (3 che do xem + giai trinh chung) - v0.064 da dung cho giao dien mobile (`50d3336`)
- v0.064: LK dat 20 dong/trang, 3 che do xem (tung dong / nhom theo PO / nhom theo LK), tick dong/ca nhom -> giai trinh chung (POST /vi-pham/giai-trinh-dong); sidebar 'Danh sach' (`c4dac5b`)

### 2026-11-07
- v0.064: giao dien mobile - sidebar thanh ngan keo truot, thanh tren thu gon, luoi tu gap cot, popup/modal full man hinh (`31b970b`)
- v0.063: thanh thao tac gon 1 dong cho LK dat va Don PO (doi ten Quan ly EO); Danh sach / Bao cao LK dat thanh muc con o sidebar (`837e9c5`)
- v0.062: bang kieu Excel (loc + sap xep tren tieu de cot) cho Quan ly EO va LK dat; mac dinh EO con ton / Con cho hang (`cfa5045`)

### 2026-11-06
- v0.061: chong tinh lai bao cao dong thoi (khoa computing_until trong report_cache) + dong bo DVBH cach nhau 2 phut thay 20s (`c9c3774`)

### 2026-11-05
- v0.060: Ket thuc som don dat (SL dat = SL da ve, trang thai 'Kết thúc sớm') + Huy don khong tinh SL da ve (`f15232d`)
- v0.059: R1 khong co ngay du kien 24h -> 48h lam viec + giai trinh chung nhieu loi cung loai (`cf3180f`)
- v0.058: nhan su kien XOA_LOI_THEO_DOI (Bo loi theo doi) trong lich su EO (`7879b03`)
- v0.057: R3 khong push - co mail voi doi tac cua dong (tl_mail) trong ky = da push, khong ghi loi (`ee3380a`)

### 2026-11-04
- v0.056: bo qua PO ban hanh truoc moc theo_doi_bo_qua_truoc (1/7/2026) - tinh theo ngay ban hanh PO, khong tinh vi pham (`46b70d9`)
- v0.055: man Vi pham & giai trinh + giai trinh chung ca PO + nhac nho + tien to ma EO moi MH- (`d6e972d`)

### 2026-10-31
- v0.054: dien giai ly do cap CEO + tien trinh thu gon cho tung dong linh kien (`a1cdcd4`)
- v0.053: hieu nang + nhan mail theo lo + giai trinh gop loi cung loai (`baba8f2`)
- v0.052: duong tien trinh 8 giai doan (popup EO + popup don hang moi); gom log trung khi hien thi (`bb5e1a7`)
- v0.051: man Quan ly EO gop Viec can duyet + chi tiet EO; Tong quan gon; AMIS khong EO thanh tab (`ad37bf5`)
- v0.050: man Quan ly don hang gop Theo doi LK / So don hang / Canh bao CEO / Ke hoach / 3 bao cao (`ee2ebb6`)
- v0.049: goi y ma LK / doi tac / ly do PS khi tao dong EO + bo loc theo dong (`27c338b`)

### 2026-10-30
- chore: .gitignore scripts/migrate.mjs (co email nhan vien, chi giu tren may) (`cbc866f`)
- chore: bo du lieu AMIS that (scripts/amis_rows.json) khoi git, them vao .gitignore (`0394054`)

### 2026-10-29
- v0.048: tu dong dien ngay NM cam ket tu ngay KRF dap ung khi nhan mail (dong khop chac) (`7b01a22`)
- CLAUDE.md: ghi chu Ngay KRF tu mail (v0.047) (`0b211f8`)
- v0.047: goi y Ngay nha may cam ket tu ngay "KRF dap ung" trong mail (app theodoimuahang) (`32dec06`)
- v0.046: o chon kho chi hien kho dang dung; khop AMIS uu tien dong dang hieu luc (`715760c`)
- v0.045: bao cao Giai doan don hang + khoi giai doan tren Tong quan + sua han giai doan (Cau hinh) (`c91e9f7`)
- v0.044: 8 giai doan don hang + So don hang (chon cot, bo loc day du, loc luu san), loc them Danh sach EO (`cd9b2c9`)

### 2026-10-26
- v0.043: nut Copy EO - tao EO moi tu thong tin phieu (khong chep dong linh kien) (`7d18b8f`)
- v0.042: nut Tai danh sach linh kien cua EO (Excel 37 cot) (`2f371d3`)
- v0.041: tab Ke hoach & hang ve thanh bang THEO DONG linh kien (`97fd852`)
- v0.040: o tim nhanh trong popup EO va popup ma linh kien (tung tab + nhat ky) (`d12c627`)
- v0.039: bang dieu khien quan ly - ty le dap ung thang/tuan, tra linh kien, ton dong theo moc thoi gian, tim nhanh moi danh sach (`bba3d82`)
- v0.038: lam gon import ke hoach hang ve - 3 buoc, file mau ghi ro cot can dien, dien san dot dang co (`982e637`)

### 2026-10-22
- v0.037: Nhap AMIS doc thang bao cao MISA 'So chi tiet vat tu hang hoa' (`eecce6d`)
- v0.036: dong them sau BH tu duyet khi nguoi them la nguoi duyet cuoi; huy dong sau ban hanh (ke ca da duyet) (`b7c7fa9`)
- v0.035: cot thao tac dua len dau bang + ghim trai (khong bi day ra ngoai khi nhieu cot) (`ff2279d`)
- v0.034: giai thich ro so lieu & cach nhap; sua SL dat tu giam ke hoach; tu choi dong them sau ban hanh (`251b4b9`)
- v0.033: Nhap AMIS - nut Tai file mau + huong dan cot bat buoc (`20d04fc`)

### 2026-10-21
- v0.032: khoa nhap tay ngay hang ve - chi lay tu phieu nhap AMIS (`2dda889`)
- v0.031: bo dong tieu de lap o moi trang - tieu de len thanh tren cung, nut thao tac vao thanh loc (`400a350`)
- v0.030: Danh sach EO bo dong tieu de lap (da co o thanh tren), nut Tao EO vao cuoi thanh loc (`ace2a17`)
- v0.029: chuan hoa 3 loai ngay (hang ve / du kien / nha may cam ket) + 1 man cap nhat chung cho moi dong (`acfe627`)
- v0.028: thao tac xu ly ngay trong popup EO & ma linh kien (duyet, sua dong, thay ma, ke hoach, ngay DK, giai trinh, push, tai lieu) (`c172c62`)
- v0.027: popup xem nhanh EO & ma linh kien 95% man hinh, cai tao form EO, bang gon (cot co dinh + cat ...) (`92a8cad`)
- Ordered-parts tracking: ignore lines ordered before 2026-07-01 (setting theo_doi_bo_qua_truoc) (`337daf5`)
- Ordered-parts rules: exempt only fully received lines (by AMIS document date) (`6891e3f`)
- Role-based to-do counts: red badges after menu titles and a 'Việc cần xử lý' panel on the dashboard (`c58c100`)
- Ordered-parts tracking: expected-date rules, auto errors, explanations, partner push, CEO escalation (`fc92384`)

### 2026-10-20
- EO attachments: delete button in create/edit form and attachments tab (`3136115`)
- EO form: department Kho van Mien Bac/Nam auto-assigns the order warehouse (6804 / 6803), no manual pick (`f5f0267`)
- Push PO lines to the DVBH app; add CRM case ID and order ID to EO lines (`cf7d152`)

### 2026-10-19
- Let the creator edit an EO that is still awaiting approval (`05c7129`)
- EO item lines: add Ghi chu column to form, Excel import and all item views (`29785b5`)

### 2026-10-16
- AMIS re-import dedup: normalized text key, ISO dates, per-row preview (`2d11656`)

### 2026-10-13
- Let accounting correct AMIS data: period re-sync, batch void, per-receipt void/restore (`5cb8f2d`)
- Bulk arrival plans, weekly KRF plans, equivalent-part swap, Excel import and EO attachments (`7ae38e3`)

### 2026-10-12
- chore: bump app version to 0.014 (`ab85e40`)
- Approvals: only offer "Yeu cau cap nhat" on review tasks; readable errors; block double submit (`a3cd38b`)
- Harden approval flow against double-clicks and concurrent reviewers; add OAuth state (`4c6865f`)

### 2026-10-03
- Hide admin-only settings menu for non-admins; replace fake week dropdown in weekly report (`81dbe78`)
- Add manual ETX HR directory sync with Gmail-based account linking (`67b0273`)
- Open sidebar account menu upward so it is not clipped at the bottom of the screen (`49ee659`)
- Wire up dead UI found in screen audit: post-issue line approval, plan editing, catalog CRUD (`c062f96`)

### 2026-09-10
- Fix "Sua EO" silently creating a duplicate EO instead of editing (`c62ea9a`)
- Add one-off backfill script for legacy EOs missing item lines (`f8e178c`)
- Use real app icon for sidebar logo instead of hand-drawn placeholder (`4edeceb`)
- Add app icon, wire up header notification bell + account menu (logout), remove dead search box (`5ed9e31`)
- feat: EO file attachments via Google Drive (ported from linh-kien-app) (`f106846`)

### 2026-09-09
- feat: real Excel export + manual user add; remove undecided dots menu (`8c59ded`)
- fix: wire up dead UI found in audit + fix EO creation for non-admins (`6f47498`)
- chore: bump app version to 0.003 (`a739d38`)
- fix: chunk recomputeMatch scope to avoid D1 too-many-variables error (`1ef1fa8`)
- chore: rename worker eomua -> muahang (`8f88eb4`)
- chore: set real D1 database_id after wrangler d1 create (`677d35f`)
- chore: initial deployable snapshot (EO Mua hang) (`0188361`)
